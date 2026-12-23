// Malhas · natureza: árvores do cerrado e da mata, mato, pedras e tronco caído. Também abre o
// registro de objetos: `Malhas.objeto(id, variacao)`, `Malhas.objetos`, `Malhas.variacoes(id)`.
//
// Todo objeto tem a origem no chão, no centro, e a frente em +Z. A copa é feita de tufos: um miolo
// de poucas faces com pontas de folha para quebrar o contorno, normais arredondadas e a parte de
// baixo já pintada de sombra.
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, Obra = K.Obra, galho = K.galho, acaso = K.acaso;
  var REG = {};

  // registrar(id, quantas variações, fazer(o, v), acabamento (objeto ou função da variação))
  function registrar(id, variacoes, fazer, acabamento) {
    REG[id] = { n: variacoes, fazer: fazer, acabar: acabamento };
    Malhas.objetos.push(id);
  }
  function objeto(id, variacao) {
    var R = REG[id];
    if (!R) return null;
    var v = Number.isFinite(variacao) ? Math.abs(Math.floor(variacao)) % R.n : 0;
    return K.guardar('objeto|' + id + '|' + v, function () {
      var o = new Obra(), a = typeof R.acabar === 'function' ? R.acabar(v) : R.acabar;
      o.variacao = 0.04;
      R.fazer(o, v);
      if (a) K.acabar(o, a);
      return K.geometria(o);
    });
  }
  function variacoes(id) { return REG[id] ? REG[id].n : 0; }
  Malhas.objetos = [];
  Malhas.objeto = objeto;
  Malhas.variacoes = variacoes;
  K.registrar = registrar;

  // ── folhagem ─────────────────────────────────────────────────────────────────────────────
  function tri(o, a, b, c, na, nb, nc, ca, cb, cc) {
    o.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    o.n.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]);
    o.c.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]);
  }
  function misturar(a, b, t) { t = t < 0 ? 0 : (t > 1 ? 1 : t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  var longe = false;                                   // ligado enquanto se faz uma 'arvore-longe'
  // Um tufo de copa: miolo escuro de 8 faces coberto de `folhas` ramalhetes (1 triângulo cada) em
  // escama, com a ponta para fora: de qualquer lado o contorno sai recortado, não liso.
  function tufo(o, x, y, z, rx, ry, rz, cor, sombra, sem, folhas) {
    if (longe) folhas = Math.ceil(folhas * 0.22);
    var A = K.rgb(cor), B = K.rgb(sombra), i, k, V = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]], N = [];
    function em(d, f) { return [x + d[0] * rx * f, y + d[1] * ry * f, z + d[2] * rz * f]; }
    function normal(d) { var u = d[0] / rx, v = d[1] / ry + 0.45 / ry, w = d[2] / rz, l = Math.sqrt(u * u + v * v + w * w) || 1; return [u / l, v / l, w / l]; }
    function tom(d, m) { return misturar(B, A, (d[1] * 0.5 + 0.5) * 0.8 + 0.2 + m); }
    for (i = 0; i < 4; i++) {
      k = V[(i + 1) % 4];
      for (var s = -1; s <= 1; s += 2) {
        var p = em(V[i], 0.8), q = em(k, 0.8), t = em([0, s, 0], 0.84), c1 = misturar(B, A, longe ? 0.4 : 0.15), c2 = misturar(B, A, s > 0 ? (longe ? 0.95 : 0.4) : 0);
        if (s > 0) tri(o, p, t, q, normal(V[i]), normal([0, 1, 0]), normal(k), c1, c2, c1); else tri(o, p, q, t, normal(V[i]), normal(k), normal([0, -1, 0]), c1, c1, c2);
      }
    }
    for (i = 0; i < folhas; i++) {
      var h = 0.96 - 1.62 * (i + 0.5) / folhas, a = i * 2.39996 + sem, c = Math.sqrt(1 - h * h), d = [Math.cos(a) * c, h, Math.sin(a) * c];
      var ux = -Math.sin(a), uz = Math.cos(a), vx = -h * Math.cos(a), vy = c, vz = -h * Math.sin(a), g = acaso(sem * 3 + i * 7) * 1.6 - 0.8 - (h > 0.5 ? a : Math.PI * 0.5), P = [], L = [], m = (acaso(i * 5 + sem) - 0.5) * 0.5;
      for (k = 0; k < 3; k++) {
        var f = g + k * 2.094, l = (k ? 0.5 : 0.78) * (0.85 + 0.35 * acaso(sem + i * 3 + k)), r = h > 0.45 ? (k ? 0.9 : 0.98) : (k ? 0.82 : 1.12), e = [d[0] * r + (ux * Math.cos(f) + vx * Math.sin(f)) * l, d[1] * r + vy * Math.sin(f) * l, d[2] * r + (uz * Math.cos(f) + vz * Math.sin(f)) * l];
        P.push(em(e, 1)); L.push(tom(e, m + (k ? -0.22 : 0.16)));
      }
      N = normal(d);
      var ax = P[1][0] - P[0][0], ay = P[1][1] - P[0][1], az = P[1][2] - P[0][2], bx = P[2][0] - P[0][0], by = P[2][1] - P[0][1], bz = P[2][2] - P[0][2];
      if ((ay * bz - az * by) * d[0] + (az * bx - ax * bz) * d[1] + (ax * by - ay * bx) * d[2] > 0) tri(o, P[0], P[1], P[2], N, N, N, L[0], L[1], L[2]); else tri(o, P[0], P[2], P[1], N, N, N, L[0], L[2], L[1]);
    }
  }
  // Lâminas de capim: cada uma são 2 triângulos (frente e verso) com a normal quase para cima.
  function laminas(o, n, raio, altura, larg, cor, sombra, sem, tomba) {
    var A = K.rgb(cor), B = K.rgb(sombra), i;
    for (i = 0; i < n; i++) {
      var a = i * 2.399 + sem, r = raio * Math.sqrt((i + 0.5) / n), x = Math.cos(a) * r, z = Math.sin(a) * r, h = altura * (0.6 + 0.5 * acaso(sem + i * 3)), t = (tomba || 0.45) * h * (0.5 + 0.8 * acaso(sem * 2 + i)), g = a + (acaso(i * 5 + sem) - 0.5) * 1.6;
      var wx = -Math.sin(g + 0.7) * larg, wz = Math.cos(g + 0.7) * larg, N = [Math.cos(a) * 0.35, 0.9, Math.sin(a) * 0.35], c1 = misturar(B, A, 0.15), c2 = misturar(B, A, 0.75 + 0.5 * acaso(i + sem));
      var p = [x - wx, -0.03, z - wz], q = [x + wx, -0.03, z + wz], u = [x + Math.cos(g) * t, h, z + Math.sin(g) * t];
      tri(o, p, q, u, N, N, N, c1, c1, c2); tri(o, q, p, u, N, N, N, c1, c1, c2);
    }
  }
  // Galho torto de `n` trechos a partir de (x,y,z) na direção (dx,dy,dz); devolve a ponta.
  function ramo(o, x, y, z, dx, dy, dz, comp, r0, r1, n, lados, cor, sem, sobe, tortura) {
    var L = [[x, y, z, r0]], i, t = tortura === undefined ? 0.35 : tortura;
    for (i = 1; i <= n; i++) {
      dx += (acaso(sem + i * 3) - 0.5) * t * 2; dz += (acaso(sem + i * 5 + 1) - 0.5) * t * 2; dy += (sobe || 0) / n + (acaso(sem + i * 7 + 2) - 0.5) * t * 0.6;
      var l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= l; dy /= l; dz /= l;
      x += dx * comp / n; y += dy * comp / n; z += dz * comp / n;
      L.push([x, y, z, r0 + (r1 - r0) * i / n]);
    }
    if (longe) { if (r0 < 0.07) return { x: x, y: y, z: z, dx: dx, dy: dy, dz: dz, pontos: L }; lados = 3; }
    galho(o, L, lados, cor, { suave: 1.3, giro: sem });
    return { x: x, y: y, z: z, dx: dx, dy: dy, dz: dz, pontos: L };
  }
  function raizes(o, r, cor, sem, n) {
    if (longe) return;
    for (var i = 0; i < n; i++) { var a = i * Math.PI * 2 / n + sem, c = Math.cos(a), s = Math.sin(a); K.folha(o, [c * r * 0.4 - s * r * 0.55, 0.5 * r + 0.12, s * r * 0.4 + c * r * 0.55, c * r * 0.4 + s * r * 0.55, 0.5 * r + 0.12, s * r * 0.4 - c * r * 0.55, c * r * 2.3, -0.12, s * r * 2.3], cor, c, 0.9, s); }
  }

  // ── árvores ──────────────────────────────────────────────────────────────────────────────
  var CASCA = 0x5f5243, CASCA_CLARA = 0x9b917e, CASCA_MORTA = 0x7b7263;
  // Variação 0 copa larga · 1 eucalipto · 2 ipê quase sem folha · 3 morta · 4 pinheiro (raro)
  function arvore(o, v) {
    var t, i, a, p, V = 0x7a8050, S = 0x353e24;
    o.variacao = 0.05;
    if (v === 0) {
      t = ramo(o, 0, -0.15, 0, 0.12, 1, 0.05, 1.65, 0.25, 0.17, 3, 6, CASCA, 4, 0, 0.3); raizes(o, 0.24, CASCA, 0.4, 5);
      var D = [[0.95, 0.75, 0.2, 1.75], [-0.75, 0.9, 0.5, 1.7], [-0.1, 0.95, -0.85, 1.6]];
      for (i = 0; i < 3; i++) {
        p = ramo(o, t.x, t.y - 0.1, t.z, D[i][0], D[i][1], D[i][2], D[i][3], 0.13, 0.05, 2, 4, CASCA, 11 + i * 4, 0.4, 0.25);
        tufo(o, p.x * 1.1, p.y + 0.3, p.z * 1.1, 1.45, 0.8, 1.35, i === 1 ? 0x86824c : V, S, 3 + i * 7, 19);
        a = i * 2.1 - 1.2; tufo(o, t.x + Math.cos(a) * 1.9, t.y + 1.05 + i * 0.12, t.z + Math.sin(a) * 1.8, 0.95, 0.55, 0.9, i === 2 ? 0x86824c : V, S, 47 + i * 5, 12);
      }
      tufo(o, t.x + 0.1, t.y + 1.95, t.z + 0.1, 1.35, 0.8, 1.3, 0x7f8350, S, 31, 18);
    } else if (v === 1) {
      t = ramo(o, 0, -0.15, 0, 0.04, 1, 0.02, 6.2, 0.2, 0.07, 5, 6, CASCA_CLARA, 9, 0.1, 0.09); raizes(o, 0.18, 0x7d7360, 1, 4);
      var Q = [[2, 0.9, 0.7, 0.3, 1.2], [3, -0.8, 0.8, -0.4, 1.3], [4, 0.3, 0.9, 0.8, 1.1]], c;
      for (i = 0; i < 3; i++) { c = t.pontos[Q[i][0]]; p = ramo(o, c[0], c[1], c[2], Q[i][1], Q[i][2], Q[i][3], Q[i][4], 0.055, 0.02, 2, 3, CASCA_CLARA, 20 + i * 3, 0.5, 0.2); tufo(o, p.x, p.y + 0.2, p.z, 0.78, 0.7, 0.74, 0x79805c, 0x363f2d, 5 + i * 9, 15); }
      tufo(o, t.x + 0.1, t.y + 0.35, t.z, 0.78, 0.85, 0.78, 0x848b66, 0x363f2d, 41, 17); tufo(o, t.x - 0.35, t.y - 0.6, t.z + 0.3, 0.7, 0.6, 0.7, 0x79805c, 0x363f2d, 77, 13);
      // casca solta
      K.folhaDupla(o, [0.17, 1.5, 0.1, 0.05, 1.5, 0.2, 0.2, 0.75, 0.24], 0x6b5a45, 0.6, 0.1, 0.8);
    } else if (v === 2) {
      t = ramo(o, 0, -0.15, 0, -0.08, 1, 0.05, 2.0, 0.18, 0.125, 3, 6, 0x6d6152, 7, 0, 0.28); raizes(o, 0.17, 0x6d6152, 0.2, 4);
      var fl = 0;
      for (i = 0; i < 4; i++) {
        a = i * 1.62 + 0.4; p = ramo(o, t.x, t.y - 0.05, t.z, Math.cos(a) * 0.8, 0.95, Math.sin(a) * 0.8, 1.7, 0.085, 0.035, 2, 4, 0x6d6152, 31 + i * 5, 0.5, 0.35);
        for (var j = 0; j < 2; j++) {
          var q = ramo(o, p.x, p.y, p.z, p.dx + (j ? 0.6 : -0.5) * Math.sin(a), p.dy + 0.3, p.dz + (j ? -0.6 : 0.5) * Math.cos(a), 1.05, 0.033, 0.009, 2, 3, 0x6d6152, 57 + i * 7 + j * 3, 0.5, 0.45);
          if ((i + j) % 2 === 0) tufo(o, q.x, q.y, q.z, 0.36, 0.26, 0.36, 0xb8a052, 0x84683a, 3 + (++fl) * 5, 8);
        }
      }
    } else if (v === 3) {
      t = ramo(o, 0, -0.15, 0, 0.14, 1, -0.06, 3.1, 0.24, 0.1, 4, 6, CASCA_MORTA, 17, 0, 0.3); raizes(o, 0.23, CASCA_MORTA, 0.9, 5);
      galho(o, [[t.x, t.y, t.z, 0.1], [t.x + 0.08, t.y + 0.5, t.z + 0.02, 0.05], [t.x + 0.02, t.y + 0.85, t.z, 0]], 5, CASCA_MORTA);     // topo lascado
      var W = [[2, 0.95, 0.5, 0.2, 1.7], [3, -0.9, 0.55, 0.35, 1.5], [3, 0.3, 0.7, -0.9, 1.35], [4, 0.7, 0.7, 0.5, 0.9]];
      for (i = 0; i < 4; i++) { c = t.pontos[W[i][0]]; p = ramo(o, c[0], c[1], c[2], W[i][1], W[i][2], W[i][3], W[i][4], 0.075, 0.025, 3, 4, CASCA_MORTA, 80 + i * 6, 0.6, 0.45); ramo(o, p.x, p.y, p.z, p.dx + 0.4, p.dy, p.dz - 0.5, 0.6, 0.024, 0.006, 2, 3, CASCA_MORTA, 90 + i, 0.5, 0.5); ramo(o, p.x, p.y, p.z, p.dx - 0.5, p.dy + 0.4, p.dz + 0.4, 0.5, 0.024, 0.006, 1, 3, CASCA_MORTA, 95 + i, 0.5, 0.5); }
    } else {
      t = ramo(o, 0, -0.15, 0, 0.03, 1, 0, 5.6, 0.17, 0.04, 4, 6, CASCA, 3, 0, 0.05); raizes(o, 0.16, CASCA, 0.3, 4);
      for (i = 0; i < 5; i++) {
        var h = 1.7 + i * 0.85, r = 1.5 - i * 0.24, k, N = 8, C = K.rgb(0x55643f), E = K.rgb(0x242c1b), topo = [t.pontos[4][0] * h / 5.5, h + 0.75, 0];
        for (k = 0; k < N; k++) {
          var a0 = (k + i * 0.4) * Math.PI * 2 / N, a1 = (k + 1 + i * 0.4) * Math.PI * 2 / N, r0 = r * (k % 2 ? 0.68 : 1.08) * (0.9 + 0.2 * acaso(i * 9 + k)), r1 = r * (k % 2 ? 1.08 : 0.68) * (0.9 + 0.2 * acaso(i * 9 + (k + 1) % N));
          var A = [Math.cos(a0) * r0, h - (k % 2 ? 0 : 0.22), Math.sin(a0) * r0], B = [Math.cos(a1) * r1, h - (k % 2 ? 0.22 : 0), Math.sin(a1) * r1], nm = [Math.cos((a0 + a1) / 2) * 0.75, 0.66, Math.sin((a0 + a1) / 2) * 0.75], nb = [nm[0] * 0.5, -0.8, nm[2] * 0.5];
          tri(o, topo, B, A, nm, nm, nm, E, C, C); tri(o, [topo[0], h + 0.12, 0], A, B, nb, nb, nb, E, E, E);
        }
      }
    }
  }
  function cascaEChao(v) { return { tom: 0.1, escala: 1.4, umido: 0.6, forcaUmida: 0.4, oc: v === 2 || v === 3 ? 0.5 : 1.1, forca: v === 4 ? 0.35 : 0.45, chao: true }; }
  registrar('arvore', 5, arvore, cascaEChao);
  // As mesmas árvores, mesmo tamanho e silhueta parecida, com cerca de um terço dos triângulos:
  // para trocar além de uns 40 m.
  registrar('arvore-longe', 5, function (o, v) { longe = true; try { arvore(o, v); } finally { longe = false; } }, null);

  // ── mato, pedra e madeira no chão ────────────────────────────────────────────────────────
  registrar('arbusto', 2, function (o, v) {
    var i, a, C = v ? 0x857a46 : 0x5f6c3e, S = v ? 0x3f3820 : 0x262f1a;
    for (i = 0; i < 4; i++) { a = i * 1.7 + v; galho(o, [[0, -0.05, 0, 0.022], [Math.cos(a) * 0.22, 0.3, Math.sin(a) * 0.22, 0.014], [Math.cos(a) * 0.5, 0.6 + i * 0.06, Math.sin(a) * 0.5, 0]], 3, CASCA); }
    tufo(o, 0.02, 0.5, 0, 0.55, 0.46, 0.52, C, S, 5 + v * 3, 20);
    tufo(o, 0.46, 0.3, 0.24, 0.38, 0.32, 0.38, v ? 0x938849 : 0x6d7845, S, 11 + v, 13);
    tufo(o, -0.4, 0.28, 0.2, 0.36, 0.3, 0.34, C, S, 23 + v, 13);
  }, { tom: 0.1, escala: 0.5, oc: 0.45, forca: 0.55, chao: true });
  registrar('touceira', 3, function (o, v) {
    if (v === 0) laminas(o, 20, 0.2, 0.62, 0.022, 0x8d8a55, 0x3b4024, 3, 0.55);
    else if (v === 1) laminas(o, 22, 0.3, 0.95, 0.02, 0xa3925c, 0x4a4428, 8, 0.4);
    else { laminas(o, 9, 0.16, 0.42, 0.07, 0x6a7449, 0x2f3622, 5, 0.9); laminas(o, 8, 0.12, 0.7, 0.02, 0x9a8f58, 0x3b4024, 15, 0.4); }
  }, null);
  registrar('pedra', 3, function (o, v) {
    var i, R = v === 0 ? [[0, 0.24, 0, 0.78, 0.5, 0.6, 7, 2]] : (v === 1 ? [[0, 0.3, 0, 0.74, 0.55, 0.6, 7, 9], [0.62, 0.14, 0.32, 0.42, 0.3, 0.36, 6, 4]] : [[0, 0.1, 0, 0.8, 0.26, 0.66, 7, 13], [-0.5, 0.08, 0.5, 0.3, 0.2, 0.26, 5, 6]]);
    for (i = 0; i < R.length; i++) { var q = R[i]; K.bolha(o, q[0], q[1], q[2], q[3], q[4], q[5], q[6], COR.pedra, 0.26, q[7]); }
    for (i = 0; i < o.p.length; i += 3) {                 // musgo no topo e do lado da sombra
      var k = Math.max(0, o.n[i + 1] - 0.45) * 1.1 * K.ruido(o.p[i] * 3, 1, o.p[i + 2] * 3) + Math.max(0, -o.n[i + 2] - 0.5) * 0.3, m = K.rgb(0x5a6338);
      o.c[i] += (m[0] - o.c[i]) * k; o.c[i + 1] += (m[1] - o.c[i + 1]) * k; o.c[i + 2] += (m[2] - o.c[i + 2]) * k;
    }
  }, { tom: 0.14, escala: 0.5, umido: 0.22, forcaUmida: 0.6, corUmida: 0x4a4634, oc: 0.45, forca: 0.6, chao: true });
  registrar('tronco-caido', 2, function (o, v) {
    var C = v ? CASCA_MORTA : CASCA;
    galho(o, [[-1.7, 0.27, 0.06, 0.3], [-0.9, 0.25, -0.04, 0.265], [0.2, 0.24, 0.05, 0.25], [1.1, 0.21, 0, 0.21], [1.65, 0.2, 0.05, 0.17]], 8, C, { suave: 0.9, tampas: 3, corTampa: 0x9a8260 });
    ramo(o, -0.5, 0.4, 0.05, 0.3, 0.9, 0.6, 0.8, 0.085, 0.035, 2, 4, C, 3, 0, 0.4); ramo(o, 0.7, 0.35, -0.05, 0.5, 0.6, -0.8, 0.7, 0.07, 0.02, 2, 4, C, 8, 0, 0.4);
    K.folha(o, [-1.72, 0.45, 0.2, -1.72, 0.12, 0.2, -2.05, 0.3, 0.1], 0x8a7452, -0.3, 0.3, 1); K.folha(o, [-1.72, 0.5, -0.1, -1.72, 0.2, 0.15, -1.95, 0.42, 0.0], 0x8a7452, -0.3, 0.8, 0.5);
    for (var i = 0; i < o.p.length; i += 3) { var k = Math.max(0, o.n[i + 1] - 0.3) * 0.95 * K.ruido(o.p[i] * 1.8 + v * 9, 2, 3), m = K.rgb(0x5f6b36); o.c[i] += (m[0] - o.c[i]) * k; o.c[i + 1] += (m[1] - o.c[i + 1]) * k; o.c[i + 2] += (m[2] - o.c[i + 2]) * k; }
  }, { tom: 0.12, escala: 0.6, umido: 0.2, forcaUmida: 0.5, oc: 0.5, forca: 0.7, chao: true });
  registrar('toco', 2, function (o, v) {
    var h = v ? 0.62 : 0.38;
    galho(o, [[0, -0.08, 0, 0.38], [0.01, 0.12, 0, 0.27], [0.02, h, 0.01, 0.245]], 8, CASCA, { suave: 0.8 });
    galho(o, [[0.02, h - 0.02, 0.01, 0.24], [0.02, h - 0.012, 0.01, 0.235]], 8, 0xa58b63, { tampas: 2 });
    galho(o, [[0.02, h - 0.02, 0.01, 0.13], [0.02, h - 0.006, 0.01, 0.125]], 7, 0x846a47, { tampas: 2 });
    raizes(o, 0.3, CASCA, 0.5, 5);
    if (v) K.folhaDupla(o, [0.24, h - 0.02, -0.06, 0.2, h - 0.02, 0.12, 0.27, h + 0.28, 0.02], 0x8a7452, 1, 0, 0.2);      // lasca em pé
  }, { tom: 0.12, escala: 0.4, umido: 0.25, forcaUmida: 0.6, oc: 0.4, forca: 0.7, chao: true });

  K.tufo = tufo; K.laminas = laminas; K.ramo = ramo;
})();
