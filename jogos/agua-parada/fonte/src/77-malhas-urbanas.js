// Malhas · objetos das cidades: rua de Santa Aurora, veículos parados e pátios do Distrito Industrial.
// Origem no chão, no centro; a frente em +Z. O texto (placas, faixas, letras de lataria) é de 51-letreiros.js.
// Cada forma é feita duas vezes pela mesma função: a de perto e a de longe (`L` ligado), com menos lados e sem o
// miúdo. Malhas.objetoLeve(id, v) dá a de longe; Malhas.corpos[id](v) dá a colisão de quem não cabe numa caixa só:
//   ['c', x, z, meia larg., meia prof., y0, y1, tipo, { r: rumo, s: sobe, f: não para bala }]   ['o', x, z, raio, y0, y1, tipo]
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, cl = K.cl, cil = K.cil, barra = K.barra, galho = K.galho, folha = K.folha, dupla = K.folhaDupla, moldura = K.moldura, chanfrada = K.chanfrada, acaso = K.acaso, PI = Math.PI;
  var LEVES = Object.create(null), CORPOS = Object.create(null), APRUMO = Object.create(null);
  Malhas.urbanas = [];                    // [id, quantas variações], para os testes e a galeria
  function reg(id, n, fazer, acab, corpo, aprumo) {
    K.registrar(id, n, function (o, v) { fazer(o, v, false); }, acab);
    LEVES[id] = { n: n, fazer: fazer, acab: acab }; Malhas.urbanas.push([id, n]);
    if (corpo) CORPOS[id] = corpo;
    if (aprumo) APRUMO[id] = 1; // fica no prumo em chão inclinado
  }
  Malhas.corpos = CORPOS; Malhas.aprumo = APRUMO; Malhas.regUrbana = reg; // 83 (Quarentena) registra os seus do mesmo jeito
  Malhas.objetoLeve = function (id, variacao) {
    var R = LEVES[id]; if (!R) return null;
    var v = Number.isFinite(variacao) ? Math.abs(Math.floor(variacao)) % R.n : 0;
    return K.guardar('objeto-leve|' + id + '|' + v, function () {
      var o = new K.Obra(), a = typeof R.acab === 'function' ? R.acab(v) : R.acab;
      o.variacao = 0.02; R.fazer(o, v, true);
      if (a) K.acabar(o, Object.assign({}, a, { forca: (a.forca || 0.6) * 0.7 }));
      return K.geometria(o);
    });
  };

  // ── acabamentos ──────────────────────────────────────────────────────────────────────────
  var FERRO = { tom: 0.1, escala: 0.5, umido: 0.3, corUmida: COR.ferrugemEscura, forcaUmida: 0.4, ferrugem: 0.34, oc: 0.3, forca: 0.65, chao: true };
  var CONC = { tom: 0.13, escala: 0.6, umido: 0.4, forcaUmida: 0.55, oc: 0.4, forca: 0.7, chao: true };
  var PANO = { tom: 0.12, escala: 0.35, umido: 0.15, corUmida: COR.sujeira, forcaUmida: 0.45, oc: 0.25, forca: 0.65, chao: true };
  var MADEIRA = { tom: 0.13, escala: 0.4, umido: 0.2, corUmida: 0x3d3528, forcaUmida: 0.5, oc: 0.3, forca: 0.7, chao: true };
  function lata(ferrugem, alto) { return { tom: 0.09, escala: 0.7, umido: alto || 0.75, corUmida: COR.sujeira, forcaUmida: 0.7, ferrugem: ferrugem, oc: 0.5, forca: 0.75, chao: true }; }
  function grande(ferrugem, umido) { return { tom: 0.13, escala: 1.3, umido: umido || 0.9, corUmida: 0x4a4636, forcaUmida: 0.5, ferrugem: ferrugem, oc: 0.9, forca: 0.65, chao: true }; }

  // ── ferramentas daqui ────────────────────────────────────────────────────────────────────
  var ESCURO = 0x17191a, BORR = 0x2a2a2a, FERR = COR.ferrugem, M1 = 0x7a6144, M2 = 0x5c4730, M3 = 0x8f7552;
  function quad(o, a, b, c, d, cor, nx, ny, nz) { folha(o, [a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]], cor, nx, ny, nz); }
  /** Cinta de cone em volta de um eixo em pé, com a face virada para (nr: para fora ou para dentro, ny). */
  function saia(o, n, y0, r0, y1, r1, cor, nr, ny, x, z, giro) {
    x = x || 0; z = z || 0;
    for (var i = 0; i < n; i++) {
      var a = (giro || 0) + i * 2 * PI / n, b = a + 2 * PI / n, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), m = (a + b) / 2;
      folha(o, [x + ca * r0, y0, z + sa * r0, x + cb * r0, y0, z + sb * r0, x + cb * r1, y1, z + sb * r1, x + ca * r1, y1, z + sa * r1], cor, Math.cos(m) * nr, ny, Math.sin(m) * nr);
    }
  }
  function disco(o, n, x, y, z, r, cor, giro, ny) { var P = [], i; for (i = 0; i < n; i++) { var a = (giro || 0) + i * 2 * PI / n; P.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r); } folha(o, P, cor, 0, ny || 1, 0); }
  /** Barra chata de dois lados: arame, travessa ou diagonal de treliça por 4 triângulos. */
  function fita(o, x0, y0, z0, x1, y1, z1, w, cor, nx, ny, nz) {
    var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, ux = dy * nz - dz * ny, uy = dz * nx - dx * nz, uz = dx * ny - dy * nx, l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux *= w / 2 / l; uy *= w / 2 / l; uz *= w / 2 / l;
    dupla(o, [x0 - ux, y0 - uy, z0 - uz, x1 - ux, y1 - uy, z1 - uz, x1 + ux, y1 + uy, z1 + uz, x0 + ux, y0 + uy, z0 + uz], cor, nx, ny, nz);
  }
  /** Peça girada: roda `fn` com a obra transformada (pode ficar uma dentro da outra). */
  function em(o, x, y, z, rx, ry, rz, fn) {
    var antes = o.m, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')).setPosition(x, y, z);
    if (antes) m.premultiply(antes);
    o.m = m; fn(o); o.m = antes;
  }
  function saco(o, l, a, p, cor, L) { K.perfil(o, L ? [-p, 0, p, 0, p * 0.8, a, -p * 0.8, a] : [-p * 0.75, 0, p * 0.75, 0, p, a * 0.45, p * 0.7, a, -p * 0.7, a, -p, a * 0.45], -l, l, 'x', cor, cor, [false]); }
  function roda(o, x, y, z, r, l, L, cor, murcho) { // eixo em X; a calota olha para fora
    var s = x < 0 ? -1 : 1, a = x - l / 2;
    if (L) { cil(o, a, y, z, r, r, l, 6, BORR, 'x', s > 0 ? 2 : 1, PI / 6); return; }
    var i = o.p.length;
    cil(o, a, y, z, r, r, l, 10, BORR, 'x', s > 0 ? 2 : 1, 0.31, 0x353433);
    cil(o, s > 0 ? x + l / 2 - 0.01 : x - l / 2 - 0.02, y, z, r * 0.58, r * 0.5, 0.03, 7, cor || 0x7a6a5a, 'x', s > 0 ? 2 : 1);
    if (murcho && !o.m) for (i += 1; i < o.p.length; i += 3) if (o.p[i] < y - r * 0.72) o.p[i] = y - r * 0.72;
  }
  // Roda de caminhão e de ônibus, vista de perto: banda arredondada, aro fundo, cubo e porcas. `dentro`: a de trás, com o cubo para fora.
  function rodao(o, x, y, z, r, l, L, cubo) {
    if (L) { roda(o, x, y, z, r, l, L); return; }
    var s = x < 0 ? -1 : 1, h = l / 2, C = 0x6b6257, i, i0 = o.p.length, f = cubo ? 1.25 : 0.62;
    K.torno(o, 'x', 11, [[x - s * h * 0.8, z, y, r, r, 0x242424, 2], [x + s * h * 0.6, z, y, r, r, BORR, 2], [x + s * h, z, y, r * 0.92, r * 0.92, 0x343332, 2], [x + s * h * 1.03, z, y, r * 0.62, r * 0.62, C, 2], [x + s * h * 0.5, z, y, r * 0.52, r * 0.52, C, 2], [x + s * h * f, z, y, r * 0.24, r * 0.24, 0x57504a, 2]], { tampas: 2, suave: 0.6, miolo: [x - s * h * 3, y, z] });
    for (i = 0; i < 5; i++) { var a = i * PI / 2.5 + 0.3; frenteX(o, x + s * (h * 0.56 + 0.012), s, z + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4, 0.028, 0x24221f); }
    if (!o.m) for (i = i0 + 1; i < o.p.length; i += 3) if (o.p[i] < y - r * 0.76) o.p[i] = y - r * 0.76; // pneu murcho
  }
  function frenteX(o, x, s, z, y, t, cor) { folha(o, [x, y - t, z - t, x, y - t, z + t, x, y + t, z + t, x, y + t, z - t], cor, s, 0, 0); }
  function linha(T, z) { if (z <= T[0][0]) return T[0][1]; for (var i = 1; i < T.length; i++) if (z <= T[i][0]) { var d = T[i][0] - T[i - 1][0]; return d < 1e-6 ? T[i][1] : T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (z - T[i - 1][0]) / d; } return T[T.length - 1][1]; }
  function dentro(R, z) { for (var i = 0; R && i < R.length; i++) if (z > R[i][0] && z < R[i][1]) return R[i]; return null; }
  /** Lataria em fatias ao longo de Z. D: soleira, arcos [[z, raio, altura]], cinta, teto e larg em [[z, valor]], recuo (o teto é
   *  mais estreito), vidros [[z0, z1, cor?]] nos lados, para [[z0, z1, cor?]] (para-brisa e vigia), vao { lado, z0, z1 }. */
  function casco(o, D, cor, L) {
    var Z = [], i, s;
    function z(v) { for (var q = 0; q < Z.length; q++) if (Math.abs(Z[q] - v) < 0.015) return; Z.push(v); }
    D.cinta.concat(D.teto).forEach(function (p) { z(p[0]); }); (D.vidros || []).forEach(function (p) { z(p[0]); z(p[1]); });
    if (D.vao) { z(D.vao.z0); z(D.vao.z1); }
    if (!L) { D.larg.forEach(function (p) { z(p[0]); }); (D.arcos || []).forEach(function (a) { [-1, -0.72, 0.72, 1].forEach(function (f) { z(a[0] + f * a[1]); }); }); }
    Z.sort(function (a, b) { return a - b; });
    function baixo(v) { for (var q = 0; !L && D.arcos && q < D.arcos.length; q++) { var A = D.arcos[q], d = Math.abs(v - A[0]) / A[1]; if (d < 0.99) return d > 0.72 ? D.soleira + (A[2] - D.soleira) * (0.99 - d) / 0.27 : A[2]; } return D.soleira; }
    function P(v) { var w = linha(D.larg, v), c = linha(D.cinta, v), t = Math.max(c, linha(D.teto, v)), alto = D.alto || 0.55; return { z: v, w: w, b: baixo(v), c: c, t: t, wt: w - D.recuo * Math.min(1, (t - c) / alto) }; }
    var E = Z.map(P);
    for (i = 0; i + 1 < E.length; i++) {
      var a = E[i], b = E[i + 1], m = (a.z + b.z) / 2, V = dentro(D.vidros, m), F = dentro(D.para, m), tem = a.t - a.c > 0.01 || b.t - b.c > 0.01;
      for (s = -1; s <= 1; s += 2) {
        if (D.vao && s === D.vao.lado && m > D.vao.z0 && m < D.vao.z1) continue;
        folha(o, [s * (a.w - 0.05), a.b, a.z, s * (b.w - 0.05), b.b, b.z, s * b.w, b.c, b.z, s * a.w, a.c, a.z], cor, s, 0, 0);
        if (!tem) continue;
        var h = V && !L ? 0.075 : 0, ah = a.t - a.c > 0.2 ? h : 0, bh = b.t - b.c > 0.2 ? h : 0; // friso de lata acima do vidro
        folha(o, [s * a.w, a.c, a.z, s * b.w, b.c, b.z, s * b.wt, b.t - bh, b.z, s * a.wt, a.t - ah, a.z], V ? (V[2] || COR.vidro) : cor, s, 0.2, 0);
        if (ah || bh) folha(o, [s * a.wt, a.t - ah, a.z, s * b.wt, b.t - bh, b.z, s * b.wt, b.t, b.z, s * a.wt, a.t, a.z], cor, s, 0.2, 0);
      }
      if (D.semTopo) continue;
      var q = [-a.wt, a.t, a.z, a.wt, a.t, a.z, b.wt, b.t, b.z, -b.wt, b.t, b.z], ny = 1, nz = (a.t - b.t) / Math.max(0.01, b.z - a.z);
      if (F && !L) { if (i && dentro(D.para, (E[i - 1].z + a.z) / 2) === F) continue; for (var k = i + 1; k + 1 < E.length && dentro(D.para, (E[k].z + E[k + 1].z) / 2) === F; k++) b = E[k + 1]; q = [-a.wt, a.t, a.z, a.wt, a.t, a.z, b.wt, b.t, b.z, -b.wt, b.t, b.z]; } // um vidro só
      if (F && !L) moldura(o, q, [0.055, 0.1], cor, F[2] || COR.vidro, 0.015, 0, ny, nz); else folha(o, q, F ? (F[2] || COR.vidro) : cor, 0, ny, nz);
    }
    [[E[0], -1], [E[E.length - 1], 1]].forEach(function (p) {
      var e = p[0], n = p[1]; folha(o, [-e.w + 0.05, e.b, e.z, e.w - 0.05, e.b, e.z, e.w, e.c, e.z, -e.w, e.c, e.z], cor, 0, 0, n);
      if (e.t - e.c > 0.02) folha(o, [-e.w, e.c, e.z, e.w, e.c, e.z, e.wt, e.t, e.z, -e.wt, e.t, e.z], cor, 0, 0, n);
    });
    if (L) return;
    for (i = 0; D.arcos && i < D.arcos.length; i++) for (s = -1; s <= 1; s += 2) { var A = D.arcos[i], w = linha(D.larg, A[0]) - 0.26; folha(o, [s * w, D.soleira - 0.03, A[0] - A[1], s * w, D.soleira - 0.03, A[0] + A[1], s * w, A[2] + 0.02, A[0] + A[1] * 0.75, s * w, A[2] + 0.02, A[0] - A[1] * 0.75], ESCURO, s, 0, 0); folha(o, [s * w, A[2], A[0] - A[1] * 0.75, s * w, A[2], A[0] + A[1] * 0.75, s * (w + 0.27), A[2], A[0] + A[1] * 0.75, s * (w + 0.27), A[2], A[0] - A[1] * 0.75], ESCURO, 0, -1, 0); }
    folha(o, [-E[0].w + 0.1, D.soleira, E[0].z + 0.1, E[0].w - 0.1, D.soleira, E[0].z + 0.1, E[0].w - 0.1, D.soleira, E[E.length - 1].z - 0.1, -E[0].w + 0.1, D.soleira, E[E.length - 1].z - 0.1], ESCURO, 0, -1, 0);
  }
  function frente(o, z, n, x0, y0, x1, y1, cor) { folha(o, [x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z], cor, 0, 0, n); }
  function lado(o, x, n, z0, y0, z1, y1, cor) { folha(o, [x, y0, z0, x, y0, z1, x, y1, z1, x, y1, z0], cor, n, 0, 0); }
  function chanfradaOu(o, x0, y0, z0, x1, y1, z1, ch, cor, L) { if (L) cl(o, x0, y0, z0, x1, y1, z1, cor, 63 - 8); else chanfrada(o, x0, y0, z0, x1, y1, z1, ch, cor); }

  // ═══ rua ═════════════════════════════════════════════════════════════════════════════════
  // Poste de concreto. A rua (e a luminária) fica em +Z; a cruzeta corre em Z, para os fios que passam em X.
  // Isoladores em z = ±0,8 a 7,35 m e a presilha dos cabos baixos a 5,75 m. 1 = com transformador.
  reg('poste-concreto', 2, function (o, v, L) {
    var C = 0x8f8b80, i, D = 0x4c4a45;
    if (L) {
      cil(o, 0, -0.4, 0, 0.18, 0.11, 8.7, 4, C, 'y', 0, PI / 4); fita(o, 0.1, 7.2, -1.05, 0.1, 7.2, 1.05, 0.13, D, 1, 0, 0);
      fita(o, 0, 5.95, 0.1, 0, 6.5, 1.75, 0.07, D, 1, 0, 0); fita(o, 0, 6.5, 1.7, 0, 6.56, 2.25, 0.26, COR.metal, 0, 1, 0);
      if (v) cil(o, 0, 5.0, -0.44, 0.29, 0.29, 0.85, 5, 0x6a7072, 'y', 2);
      return;
    }
    galho(o, [[0, -0.5, 0, 0.19], [0, 1.1, 0, 0.175], [0, 8.3, 0, 0.11]], 8, C, { tampas: 2, giro: 0.39, suave: 0.6 });
    barra(o, 0.13, 7.2, -1.05, 0.13, 7.2, 1.05, 0.1, 0.13, D); fita(o, 0.13, 7.17, -0.55, 0.13, 6.65, -0.08, 0.05, COR.metalEscuro, 1, 0, 0); fita(o, 0.13, 7.17, 0.55, 0.13, 6.65, 0.08, 0.05, COR.metalEscuro, 1, 0, 0);
    for (i = -1; i <= 1; i++) cil(o, 0.13, 7.265, i * 0.8 + (i ? 0 : 0.24), 0.05, 0.03, 0.1, 5, 0x6b4a3a, 'y', 2);
    galho(o, [[0, 5.95, 0.1, 0.035], [0, 6.38, 0.8, 0.032], [0, 6.5, 1.75, 0.03]], 5, COR.metalEscuro, {});
    K.perfil(o, [1.65, 6.46, 2.3, 6.5, 2.24, 6.6, 1.75, 6.62], -0.13, 0.13, 'x', COR.metal); folha(o, [-0.09, 6.455, 1.8, 0.09, 6.455, 1.8, 0.09, 6.485, 2.24, -0.09, 6.485, 2.24], COR.luz, 0, -1, 0);
    cl(o, -0.16, 5.7, -0.16, 0.16, 5.78, 0.16, COR.metalEscuro, 63 - 12); cl(o, -0.14, 3.0, 0.1, 0.12, 3.45, 0.24, 0x6d7476, 63 - 32); // presilha e caixa de emenda
    if (v) {
      cil(o, 0, 5.0, -0.46, 0.29, 0.29, 0.85, 9, 0x6a7072, 'y', 3, 0, 0x5a6062); cl(o, -0.05, 5.15, -0.2, 0.05, 5.7, -0.08, COR.metalEscuro, 3);
      for (i = 0; i < 5; i++) { var a = PI + i * PI / 4; fita(o, Math.cos(a) * 0.35, 5.08, -0.46 + Math.sin(a) * 0.35, Math.cos(a) * 0.35, 5.75, -0.46 + Math.sin(a) * 0.35, 0.12, 0x565c5e, -Math.sin(a), 0, Math.cos(a)); }
      for (i = -1; i <= 1; i++) { cil(o, i * 0.15, 5.85, -0.46, 0.045, 0.03, 0.16, 5, 0x6b4a3a, 'y', 2); fita(o, i * 0.15, 6.0, -0.46, 0.13, 7.25, i * 0.8 + (i ? 0 : 0.24), 0.02, 0x26282a, 0, 0, 1); }
    }
  }, { tom: 0.12, escala: 0.8, umido: 1.1, corUmida: 0x55513f, forcaUmida: 0.55, oc: 0.35, forca: 0.6, chao: true }, function () { return [['o', 0, 0, 0.18, -1, 8.3, 'concreto']]; }, 1);

  function foco(o, L) { // caixa do semáforo, com a face em +Z e o topo na origem
    cl(o, -0.17, -1.0, -0.12, 0.17, 0, 0.12, 0x2f3331);
    if (L) { frente(o, 0.125, 1, -0.09, -0.29, 0.09, -0.11, 0x6b2b24); return; }
    frente(o, 0.03, 1, -0.29, -1.1, 0.29, 0.1, 0x262927); frente(o, 0.03, -1, -0.29, -1.1, 0.29, 0.1, 0x262927);
    for (var i = 0; i < 3; i++) { var y = -0.2 - i * 0.3; cil(o, 0, y, 0.12, 0.105, 0.105, 0.012, 7, [0x7a2f27, 0x86682c, 0x3a5a42][i], 'z', 2); dupla(o, [-0.13, y + 0.03, 0.12, 0, y + 0.13, 0.12, 0, y + 0.12, 0.34, -0.13, y + 0.02, 0.3], 0x2f3331, -0.6, 1, 0); dupla(o, [0.13, y + 0.03, 0.12, 0, y + 0.13, 0.12, 0, y + 0.12, 0.34, 0.13, y + 0.02, 0.3], 0x2f3331, 0.6, 1, 0); }
  }
  // Semáforo apagado, virado para +Z: 0 com braço de 3,4 m sobre a rua (para −X), 1 de coluna, com a caixa pendurada pelo fio.
  reg('semaforo', 2, function (o, v, L) {
    var C = 0x5f6a66, h = v ? 3.3 : 5.5;
    cil(o, 0, -0.2, 0, 0.1, 0.075, h + 0.2, L ? 4 : 8, C, 'y', 2); if (!L) { cil(o, 0, 0, 0, 0.17, 0.12, 0.28, 8, C, 'y', 2); cl(o, -0.13, 1.1, -0.2, 0.13, 1.65, -0.07, 0x6d7476, 63); }
    if (v) { em(o, 0.02, 2.75, 0.2, 0.12, 0.25, 0.42, function () { foco(o, L); }); if (!L) { galho(o, [[0, 3.2, 0.06, 0.012], [0.1, 3.05, 0.2, 0.012], [0.02, 2.75, 0.2, 0.012]], 3, COR.preto); barra(o, 0, 2.9, 0.05, 0, 2.95, 0.3, 0.05, 0.05, C); } return; }
    if (L) fita(o, 0, 5.2, 0, -3.4, 5.42, 0, 0.12, C, 0, 0, 1); else { galho(o, [[0, 5.2, 0, 0.06], [-1.6, 5.42, 0, 0.055], [-3.4, 5.45, 0, 0.045]], 6, C, { tampas: 2 }); fita(o, 0, 4.6, 0, -0.9, 5.3, 0, 0.05, C, 0, 0, 1); }
    em(o, -3.15, 5.38, 0.02, 0.06, 0, 0.05, function () { foco(o, L); }); em(o, 0.0, 3.4, 0.2, 0, -0.1, 0, function () { foco(o, L); });
  }, FERRO, function (v) { return [['o', 0, 0, 0.13, -1, v ? 3.3 : 5.5, 'metal']]; }, 1);

  // Placa com o nome da rua, ao longo de X, escrita dos dois lados. 0 a 5: o nome (veja ESQUINAS em 51-letreiros.js); 6 a 11: o mesmo, torta.
  reg('placa-esquina', 12, function (o, v, L) {
    if (v > 5) K.transformar(o, 0, 0, 0, 0.09, 0, 0.13);
    cil(o, 0, -0.2, 0, 0.035, 0.03, 2.95, L ? 3 : 6, COR.metal, 'y', L ? 0 : 2);
    if (L) { dupla(o, [-0.62, 2.4, 0.04, 0.62, 2.4, 0.04, 0.62, 2.76, 0.04, -0.62, 2.76, 0.04], 0x2f4f6e, 0, 0, 1); return; }
    cl(o, -0.62, 2.4, 0.028, 0.62, 2.76, 0.052, 0x2f4f6e); for (var s = 0; s < 2; s++) cl(o, -0.05, 2.46 + s * 0.2, -0.04, 0.05, 2.5 + s * 0.2, 0.03, COR.metalEscuro, 63 - 16); cil(o, 0, 2.74, 0, 0.045, 0.0, 0.08, 6, COR.metalEscuro, 'y', 1);
    K.semTransformar(o);
  }, FERRO, function () { return [['o', 0, 0, 0.07, -1, 2.8, 'metal']]; }, 1);

  // Placa de PARE: 0 de pé, 1 entortada por uma batida.
  reg('placa-pare', 2, function (o, v, L) {
    var n = L ? 3 : 6, P = [], i;
    if (v) { galho(o, [[0, -0.2, 0, 0.035], [0, 0.7, 0.02, 0.035], [0.12, 1.3, 0.3, 0.035], [0.2, 1.75, 0.62, 0.035]], n, COR.metal); K.transformar(o, 0.2, 1.72, 0.66, 0.6, 0.1, -0.25); }
    else { cil(o, 0, -0.2, 0, 0.035, 0.035, 2.5, n, COR.metal, 'y', L ? 0 : 2); K.transformar(o, 0, 2.05, 0.05, 0, 0, 0); }
    if (L) { for (i = 0; i < 8; i++) { var a = PI / 8 + i * PI / 4; P.push(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.01); } folha(o, P, 0x9a3a30, 0, 0, 1); folha(o, P, COR.metal, 0, 0, -1); }
    else { cil(o, 0, 0, -0.01, 0.41, 0.41, 0.02, 8, 0xc4bfb0, 'z', 3, PI / 8); cil(o, 0, 0, 0.01, 0.375, 0.375, 0.006, 8, 0x9a3a30, 'z', 2, PI / 8); cl(o, -0.03, -0.3, -0.03, 0.03, 0.3, -0.01, COR.metalEscuro, 63 - 16); }
    K.semTransformar(o);
  }, FERRO, function () { return [['o', 0, 0, 0.07, -1, 2.4, 'metal']]; }, 1);

  // Banca de jornal: 0 aberta, com o que sobrou nas prateleiras; 1 de porta baixada.
  reg('banca-jornal', 2, function (o, v, L) {
    var C = v ? 0x5f6f62 : 0x4d6a78, D = v ? 0x4a5a4c : 0x3c5563, i, k, s, R = [0x8d5a48, 0xb09a5a, 0x5f7786, 0xaaa18a, 0x6d5a72, 0x7f8f6a, 0xa8743a];
    cl(o, -1.4, -0.2, -0.85, 1.4, 0.12, 0.85, 0x86837a, 63 - 8);
    cl(o, -1.35, 0.12, -0.8, 1.35, 2.3, v ? 0.72 : -0.72, C, v ? 63 - 12 : 32 + 1 + 2);
    if (!v) for (s = -1; s <= 1; s += 2) cl(o, s * 1.32 - 0.035, 0.12, -0.72, s * 1.32 + 0.035, 2.3, 0.72, C, 1 + 2 + 16);
    K.perfil(o, L ? [-0.95, 2.3, 1.05, 2.3, 0.8, 2.6, -0.7, 2.6] : [-0.95, 2.3, 1.05, 2.3, 1.05, 2.38, 0.6, 2.58, 0, 2.66, -0.6, 2.58, -0.95, 2.38], -1.5, 1.5, 'x', D);
    if (v) { frente(o, 0.725, 1, -1.25, 0.2, 1.25, 2.2, 0x7d8587); if (!L) for (i = 0; i < 9; i++) folha(o, [-1.25, 0.24 + i * 0.22, 0.728, 1.25, 0.24 + i * 0.22, 0.728, 1.25, 0.3 + i * 0.22, 0.75, -1.25, 0.3 + i * 0.22, 0.75], 0x6b7375, 0, -0.5, 1); return; }
    if (L) { frente(o, -0.71, 1, -1.28, 0.95, 1.28, 2.28, 0x2a2e2f); cl(o, -1.28, 0.12, 0.1, 1.28, 0.95, 0.66, 0x7a6a4c, 4 + 16); fita(o, 0, 2.28, 0.75, 0, 2.18, 1.6, 2.7, D, 0, 1, 0.2); return; }
    frente(o, -0.715, 1, -1.28, 0.12, 1.28, 2.28, 0x22292b);
    for (k = 0; k < 3; k++) { cl(o, -1.28, 1.0 + k * 0.42, -0.72, 1.28, 1.02 + k * 0.42, -0.5, D, 4 + 16 + 8); for (i = 0; i < 7; i++) if (acaso(k * 9 + i) > 0.32) folha(o, [-1.2 + i * 0.35, 1.03 + k * 0.42, -0.52, -0.93 + i * 0.35, 1.03 + k * 0.42, -0.52, -0.93 + i * 0.35, 1.36 + k * 0.42, -0.62, -1.2 + i * 0.35, 1.36 + k * 0.42, -0.62], R[(i * 3 + k) % 7], 0, 0.3, 1); }
    K.perfil(o, [0.1, 0.12, 0.66, 0.12, 0.7, 0.9, 0.7, 0.96, 0.1, 0.96], -1.28, 1.28, 'x', 0x7a6a4c, D, [false]); for (i = 0; i < 6; i++) if (i !== 2) folha(o, [-1.15 + i * 0.4, 0.965, 0.2, -0.85 + i * 0.4, 0.965, 0.18, -0.83 + i * 0.4, 0.965, 0.6, -1.13 + i * 0.4, 0.965, 0.62], R[(i * 2) % 7], 0, 1, 0);
    dupla(o, [-1.35, 2.3, 0.75, 1.35, 2.3, 0.75, 1.35, 2.2, 1.65, -1.35, 2.12, 1.6], C, 0, 1, 0.1); for (s = -1; s <= 1; s += 2) fita(o, s * 1.3, 1.7, 0.72, s * 1.3, 2.17, 1.5, 0.03, COR.metalEscuro, s, 0, 0); // aba levantada
    for (s = -1; s <= 1; s += 2) for (i = 0; i < 2; i++) lado(o, s * 1.36, s, -0.55 + i * 0.6, 1.0, -0.1 + i * 0.6, 1.7, R[(i + s + 3) % 7]);
  }, lata(0.3, 0.6), function (v) { return v ? [['c', 0, 0, 1.38, 0.82, -1, 2.55, 'metal']] : [['c', 0, -0.76, 1.38, 0.08, -1, 2.6, 'metal'], ['c', -1.32, -0.05, 0.06, 0.78, -1, 2.6, 'metal'], ['c', 1.32, -0.05, 0.06, 0.78, -1, 2.6, 'metal'], ['c', 0, 0.38, 1.3, 0.3, -1, 0.96, 'metal'], ['c', 0, 0, 1.4, 0.9, 2.3, 2.6, 'metal']]; }, 1);

  // Chafariz da Matriz, seco: tanque de doze lados, duas taças e a pinha. 5 m de lado a lado.
  reg('chafariz', 1, function (o, v, L) {
    var C = 0xa09b8c, D = 0x8a8577, T = 0xaca798, G = 0x56603f, n = L ? 8 : 12, m = L ? 6 : 10, g = PI / n, i;
    saia(o, n, -0.4, 2.5, 0.12, 2.5, D, 1, 0, 0, 0, g); saia(o, n, 0.12, 2.5, 0.12, 2.36, D, 0, 1, 0, 0, g); saia(o, n, 0.12, 2.36, L ? 0.62 : 0.46, 2.36, C, 1, 0, 0, 0, g);
    if (!L) { saia(o, n, 0.46, 2.36, 0.5, 2.5, C, 1, -1, 0, 0, g); saia(o, n, 0.5, 2.5, 0.62, 2.5, C, 1, 0, 0, 0, g); }
    saia(o, n, 0.62, L ? 2.36 : 2.5, 0.62, 2.1, T, 0, 1, 0, 0, g); saia(o, n, 0.62, 2.1, 0.14, 2.06, G, -1, 0, 0, 0, g); disco(o, n, 0, 0.14, 0, 2.06, 0x4b5238, g);
    if (L) { cil(o, 0, 0.14, 0, 0.5, 0.24, 1.2, 6, D, 'y', 0); saia(o, m, 1.2, 0.3, 1.5, 1.15, C, 0.6, -1); disco(o, m, 0, 1.45, 0, 1.12, G); cil(o, 0, 1.45, 0, 0.17, 0.14, 0.7, 5, D, 'y', 0); saia(o, m, 2.05, 0.16, 2.25, 0.6, C, 0.6, -1); disco(o, m, 0, 2.22, 0, 0.58, G); cil(o, 0, 2.2, 0, 0.2, 0.04, 0.55, 5, D, 'y', 0); return; }
    K.torno(o, 'y', 8, [[0.14, 0, 0, 0.62, 0.62, D, 4], [0.36, 0, 0, 0.6, 0.6, C, 3], [0.42, 0, 0, 0.36, 0.36, C, 2], [0.75, 0, 0, 0.42, 0.42, C, 2], [1.0, 0, 0, 0.24, 0.24, D, 2], [1.2, 0, 0, 0.32, 0.32, C, 2]], { tampas: 0, suave: 0.7 });
    saia(o, m, 1.18, 0.32, 1.34, 0.85, C, 0.5, -1); saia(o, m, 1.34, 0.85, 1.44, 1.15, C, 0.8, -1); saia(o, m, 1.44, 1.15, 1.52, 1.17, T, 1, 0); saia(o, m, 1.52, 1.17, 1.5, 1.05, T, 0, 1); saia(o, m, 1.5, 1.05, 1.38, 0.8, G, -0.4, 1); disco(o, m, 0, 1.38, 0, 0.8, G);
    K.torno(o, 'y', 7, [[1.38, 0, 0, 0.26, 0.26, D, 2], [1.5, 0, 0, 0.15, 0.15, C, 2], [1.8, 0, 0, 0.19, 0.19, C, 2], [2.02, 0, 0, 0.13, 0.13, C, 2]], { tampas: 0, suave: 0.8 });
    saia(o, 8, 2.0, 0.13, 2.18, 0.58, C, 0.6, -1); saia(o, 8, 2.18, 0.58, 2.25, 0.6, T, 1, 0); saia(o, 8, 2.25, 0.6, 2.17, 0.45, G, -0.3, 1); disco(o, 8, 0, 2.17, 0, 0.45, G);
    K.torno(o, 'y', 6, [[2.17, 0, 0, 0.12, 0.12, D, 2], [2.28, 0, 0, 0.09, 0.09, D, 2], [2.38, 0, 0, 0.19, 0.19, D, 2], [2.52, 0, 0, 0.16, 0.16, D, 2], [2.74, 0, 0, 0.02, 0.02, D, 2]], { tampas: 0, suave: 0.8 });
    for (i = 0; i < 9; i++) { // limo escorrido por fora e folha seca no fundo
      var q = Math.floor(acaso(i * 7) * n), a = g + (q + 0.5) * 2 * PI / n, w = 0.05 + acaso(i * 3) * 0.05, R = 2.36 * Math.cos(PI / n) + 0.006, y = 0.14 + acaso(i * 5) * 0.12, ca = Math.cos(a), sa = Math.sin(a), t = (acaso(i * 11) - 0.5) * 0.8;
      folha(o, [ca * R - sa * (t - w), 0.46, sa * R + ca * (t - w), ca * R - sa * (t + w), 0.46, sa * R + ca * (t + w), ca * R - sa * (t + w * 0.4), y, sa * R + ca * (t + w * 0.4), ca * R - sa * (t - w * 0.3), y, sa * R + ca * (t - w * 0.3)], 0x4d5638, ca, 0, sa);
      var fr = 0.9 + acaso(i * 13) * 1.0, fa = acaso(i * 17) * 6.3, fx = Math.cos(fa) * fr, fz = Math.sin(fa) * fr; folha(o, [fx - 0.09, 0.15, fz, fx, 0.155, fz - 0.05, fx + 0.1, 0.16, fz + 0.01, fx, 0.155, fz + 0.06], i % 2 ? 0x8a6a3a : 0x7a5a34, 0, 1, 0);
    }
  }, { tom: 0.15, escala: 0.7, umido: 0.5, corUmida: 0x4d5638, forcaUmida: 0.5, oc: 0.5, forca: 0.75, chao: true }, function () {
    var P = [['o', 0, 0, 2.2, -1, 0.14, 'concreto'], ['o', 0, 0, 0.45, -1, 1.2, 'concreto'], ['o', 0, 0, 1.08, 1.25, 1.5, 'concreto'], ['o', 0, 0, 0.25, 1.4, 2.7, 'concreto']], i;
    for (i = 0; i < 12; i++) { var a = PI / 12 + (i + 0.5) * PI / 6; P.push(['c', Math.cos(a) * 2.23, Math.sin(a) * 2.23, 0.64, 0.19, -1, 0.62, 'concreto', { r: PI / 2 - a }]); }
    return P;
  }, 1);

  reg('floreira', 2, function (o, v, L) {                 // 0 com planta seca, 1 rachada, terra derramada
    var C = v ? 0x9c8f7e : 0x9a968a, i, T = 0x4a3a28;
    K.perfil(o, [-0.7, 0, 0.7, 0, 0.8, 0.5, -0.8, 0.5], -0.26, 0.26, 'z', C, C, [false, null, false, null]); if (!L) { cl(o, -0.84, 0.44, -0.31, 0.84, 0.53, -0.2, C, 63 - 8); cl(o, -0.84, 0.44, 0.2, 0.84, 0.53, 0.31, C, 63 - 8); cl(o, -0.84, 0.44, -0.2, -0.72, 0.53, 0.2, C, 1 + 2 + 4); cl(o, 0.72, 0.44, -0.2, 0.84, 0.53, 0.2, C, 1 + 2 + 4); }
    folha(o, [-0.78, 0.47, -0.24, 0.78, 0.47, -0.24, 0.78, 0.47, 0.24, -0.78, 0.47, 0.24], T, 0, 1, 0);
    for (i = 0; i < (L ? 3 : 7); i++) { var x = L ? -0.45 + i * 0.45 : -0.62 + i * 0.2, z = (acaso(i * 3) - 0.5) * 0.2, h = 0.35 + acaso(i * 5 + v) * 0.4, t = (acaso(i * 9) - 0.5) * 0.5, w = L ? 0.12 : 0.055; dupla(o, [x - w, 0.46, z, x + w, 0.46, z + 0.02, x + t + w * 0.4, 0.46 + h, z + t * 0.4, x + t - w * 0.7, 0.46 + h * 0.9, z + t * 0.4], i % 3 ? 0x8a7a44 : 0x6d7040, 0, 0.3, 1); if (!L) dupla(o, [x, 0.46, z - w, x, 0.46, z + w, x - t * 0.6, 0.46 + h * 0.7, z + 0.1, x - t * 0.5, 0.46 + h * 0.75, z], 0x77723f, 1, 0.3, 0); }
    if (v && !L) { folha(o, [0.1, 0.02, 0.262, 0.42, 0.02, 0.262, 0.3, 0.42, 0.262, 0.2, 0.44, 0.262], 0x2f271d, 0, 0, 1); folha(o, [-0.1, 0.02, 0.27, 0.6, 0.02, 0.27, 0.5, 0.02, 0.75, 0.05, 0.02, 0.66], T, 0, 1, 0); folha(o, [0.05, 0.02, 0.4, 0.5, 0.02, 0.4, 0.32, 0.17, 0.27, 0.2, 0.17, 0.27], T, 0, 0.6, 1); }
  }, CONC);
  reg('banco-concreto', 2, function (o, v, L) {           // 0 inteiro, 1 partido ao meio
    var C = 0x99958a, s;
    if (v) { em(o, -0.45, 0.2, 0, 0, 0, 0.36, function () { cl(o, -0.5, 0, -0.23, 0.5, 0.09, 0.23, C); }); em(o, 0.5, 0.4, 0, 0, 0.06, 0.03, function () { cl(o, -0.34, 0, -0.23, 0.42, 0.09, 0.23, C); }); if (!L) { fita(o, 0.02, 0.42, 0.05, 0.2, 0.44, 0.05, 0.02, FERR, 0, 0, 1); K.bolha(o, 0.05, 0.05, 0.38, 0.12, 0.08, 0.1, 5, C, 0.3, 3); } }
    else { cl(o, -0.95, 0.4, -0.23, 0.95, 0.49, 0.23, C, L ? 63 - 8 : 63); if (!L) cl(o, -0.92, 0.37, -0.2, 0.92, 0.4, 0.2, 0x85817a, 63 - 4); }
    for (s = v ? 1 : -1; s <= 1; s += 2) { K.perfil(o, [-0.2, 0, 0.2, 0, 0.13, 0.2, -0.13, 0.2], s * 0.68 - 0.08, s * 0.68 + 0.08, 'x', C, C, [false, null, false, null]); K.perfil(o, [-0.13, 0.2, 0.13, 0.2, 0.19, 0.4, -0.19, 0.4], s * 0.68 - 0.08, s * 0.68 + 0.08, 'x', C, C, [false, null, false, null]); }
    if (v) K.perfil(o, [-0.2, 0, 0.2, 0, 0.13, 0.2, -0.13, 0.2], -0.92, -0.76, 'x', C, C, [false]);
  }, CONC);
  reg('lixo-ensacado', 2, function (o, v, L) {            // 0 quatro sacos na calçada; 1 rasgado, com o lixo para fora
    var S = v ? [[0, 0.2, 0, 0.36, 0.27], [0.55, 0.15, -0.12, 0.27, 0.2], [-0.42, 0.16, 0.2, 0.28, 0.21]] : [[-0.32, 0.24, 0, 0.36, 0.31], [0.34, 0.2, 0.08, 0.31, 0.27], [0.02, 0.18, 0.42, 0.28, 0.23], [0.04, 0.55, 0.04, 0.29, 0.22]], i, C = [0x2f3234, 0x383d3f, 0x3f4f5c, 0x34373a];
    for (i = 0; i < S.length; i++) { var q = S[i]; if (L) { K.torno(o, 'y', 4, [[0, q[0], q[2], q[3] * 0.8, q[3] * 0.8, C[i], 2], [q[1] + 0.05, q[0], q[2], q[3], q[3], C[i], 2], [q[1] + q[4], q[0], q[2], 0.06, 0.06, C[i], 2]], { tampas: 0 }); continue; } K.bolha(o, q[0], q[1], q[2], q[3], q[4], q[3] * 0.9, 6, C[i], 0.24, i * 5 + 2 + v); if (i !== 2) cil(o, q[0], q[1] + q[4] * 0.86, q[2], 0.03, 0.09, 0.12, 4, C[i], 'y', 0); }
    if (v && !L) for (i = 0; i < 9; i++) { var x = 0.1 + acaso(i * 3) * 0.9 - 0.3, z = 0.35 + acaso(i * 7) * 0.5, r = 0.05 + acaso(i) * 0.08; folha(o, [x - r, 0.012 + i * 0.002, z, x, 0.014, z - r, x + r * 1.3, 0.03, z, x, 0.014, z + r], [0xb3ab95, 0x8d5a48, 0x7f8f6a, 0x9aa3a2, 0xa8843f][i % 5], 0, 1, 0); }
  }, { tom: 0.16, escala: 0.2, umido: 0.12, corUmida: COR.sujeira, forcaUmida: 0.6, oc: 0.3, forca: 0.7, chao: true });

  function montinho(o, x, y, z, rx, h, rz, C, sem, L) { // monte de entulho: cone amassado
    var n = L ? 5 : 9, i, P = []; for (i = 0; i < n; i++) { var a = i * 2 * PI / n, f = 0.8 + acaso(sem + i) * 0.4; P.push([x + Math.cos(a) * rx * f, y, z + Math.sin(a) * rz * f, x + Math.cos(a) * rx * f * 0.52, y + h * (0.55 + acaso(sem * 3 + i) * 0.3), z + Math.sin(a) * rz * f * 0.52]); }
    for (i = 0; i < n; i++) { var A = P[i], B = P[(i + 1) % n], nx = Math.cos((i + 0.5) * 2 * PI / n), nz = Math.sin((i + 0.5) * 2 * PI / n); folha(o, [A[0], A[1], A[2], B[0], B[1], B[2], B[3], B[4], B[5]], C[i % C.length], nx, 0.7, nz); folha(o, [A[0], A[1], A[2], B[3], B[4], B[5], A[3], A[4], A[5]], C[(i + 1) % C.length], nx, 0.7, nz); folha(o, [A[3], A[4], A[5], B[3], B[4], B[5], x, y + h, z], C[(i + 2) % C.length], nx * 0.3, 1, nz * 0.3); }
  }
  var ENT = [0x8d8272, 0x9a8f80, 0x7f7363, 0x94664f, 0x8a8478];
  function caco(o, x, y, z, t, cor, sem) { em(o, x, y, z, acaso(sem) * 2, acaso(sem + 1) * 6, acaso(sem + 2) * 2, function () { K.cx(o, 0, 0, 0, t, t * 0.55, t * 0.75, cor); }); }
  reg('entulho', 3, function (o, v, L) {                  // 0 monte de 1,6 m; 1 comprido, com ferragem e porta; 2 telhas e tijolos
    var i, C = v === 2 ? [0x8a4f38, 0x94583f, 0x7a4433, 0x8d7a66] : ENT;
    if (v === 1) { montinho(o, -0.55, 0, 0, 1.0, 0.62, 0.75, C, 4, L); montinho(o, 0.65, 0, 0.1, 0.85, 0.42, 0.65, C, 11, L); if (L) return; barra(o, -1.2, 0.15, 0.5, 0.5, 0.72, -0.15, 0.7, 0.05, 0x6d7a7c); for (i = 0; i < 4; i++) galho(o, [[0.3 + i * 0.15, 0.3, -0.1, 0.009], [0.5 + i * 0.16, 0.75 + acaso(i) * 0.2, 0.1 - i * 0.08, 0.009]], 3, FERR); for (i = 0; i < 4; i++) caco(o, -1.2 + i * 0.75, 0.08, 0.75 - (i % 2) * 1.4, 0.22, C[i], i * 5); return; }
    montinho(o, 0, 0, 0, 0.85, v ? 0.5 : 0.6, 0.72, C, v + 7, L); if (L) return;
    for (i = 0; i < 9; i++) { var a = i * 0.7, r = 0.45 + acaso(i * 3 + v) * 0.55; caco(o, Math.cos(a) * r, Math.max(0.06, 0.55 - r * 0.6), Math.sin(a) * r * 0.85, v ? 0.24 : 0.17 + acaso(i) * 0.12, C[(i * 2) % C.length], i * 7 + v); }
  }, CONC, function (v) { return v === 1 ? [['c', 0, 0, 1.25, 0.5, -1, 0.4, 'pedra']] : [['o', 0, 0, 0.68, -1, 0.4, 'pedra']]; });
  // Caçamba de entulho, 3 m ao longo de X: 0 cheia, 1 com sacos e móveis velhos.
  reg('cacamba', 2, function (o, v, L) {
    var C = v ? 0x5f7786 : 0xa8842f, D = v ? 0x3c4f5c : 0x6f5a26, i, s;
    K.perfil(o, [-1.05, 0.1, 1.05, 0.1, 1.5, 1.2, -1.5, 1.2], -0.85, 0.85, 'z', C, C, [L ? false : ESCURO, null, false, null]);
    for (s = -1; s <= 1; s += 2) { quad(o, [-1.44, 1.2, s * 0.8], [1.44, 1.2, s * 0.8], [1.2, 0.6, s * 0.8], [-1.2, 0.6, s * 0.8], D, 0, 0, -s); quad(o, [s * 1.44, 1.2, -0.8], [s * 1.44, 1.2, 0.8], [s * 1.2, 0.6, 0.8], [s * 1.2, 0.6, -0.8], D, -s, 0, 0); }
    if (L) { quad(o, [-1.3, 0.85, -0.8], [1.3, 0.85, -0.8], [1.3, 0.85, 0.8], [-1.3, 0.85, 0.8], ENT[1], 0, 1, 0); montinho(o, 0, 0.8, 0, 1.1, 0.55, 0.7, ENT, 3, true); return; }
    for (s = -1; s <= 1; s += 2) { barra(o, -1.52, 1.2, s * 0.85, 1.52, 1.2, s * 0.85, 0.09, 0.09, C); barra(o, s * 1.5, 1.2, -0.85, s * 1.5, 1.2, 0.85, 0.09, 0.09, C); for (i = 0; i < 4; i++) { var x = -0.95 + i * 0.63; K.perfil(o, [x - 0.04, 0.12, x + 0.04, 0.12, x * 1.25 + 0.04, 1.16, x * 1.25 - 0.04, 1.16], s > 0 ? 0.85 : -0.9, s > 0 ? 0.9 : -0.85, 'z', C, C, [false, null, false, null], s > 0 ? 2 : 1); } for (i = -1; i <= 1; i += 2) cil(o, i * 1.0, 0.75, s > 0 ? 0.85 : -0.97, 0.05, 0.05, 0.12, 6, COR.metalEscuro, 'z', s > 0 ? 2 : 1); }
    quad(o, [-1.35, 0.95, -0.8], [1.35, 0.95, -0.8], [1.35, 0.95, 0.8], [-1.35, 0.95, 0.8], ENT[0], 0, 1, 0);
    if (v) { K.bolha(o, -0.8, 1.15, 0.1, 0.4, 0.33, 0.38, 6, 0x2f3234, 0.25, 2); K.bolha(o, -0.25, 1.1, -0.35, 0.36, 0.3, 0.33, 6, 0x383d3f, 0.25, 6); em(o, 0.65, 1.15, 0, 0.3, 0.4, 0.5, function () { cl(o, -0.5, -0.3, -0.25, 0.5, 0.35, 0.2, M2); frente(o, 0.205, 1, -0.44, -0.24, 0.44, 0.29, M1); }); barra(o, -1.2, 1.0, 0.6, 0.9, 1.75, -0.5, 0.18, 0.03, M3); }
    else { montinho(o, -0.35, 0.9, 0, 0.95, 0.55, 0.66, ENT, 3, false); montinho(o, 0.8, 0.9, 0.1, 0.5, 0.35, 0.55, ENT, 8, true); barra(o, 0.2, 1.0, -0.6, 1.5, 1.85, 0.4, 0.16, 0.03, M3); barra(o, -1.2, 1.2, 0.5, 0.3, 1.5, 0.2, 0.05, 0.05, M2); }
  }, lata(0.4, 0.4), function () { return [['c', 0, 0, 1.3, 0.87, -1, 1.2, 'metal']]; });

  reg('carrinho-mercado', 2, function (o, v, L) {         // 0 de pé, 1 tombado de lado
    var C = 0x8b9193, i, k, s, F = 0x6e7375;
    if (v) K.transformar(o, 0, 0.29, 0.1, 0, 0.7, -PI / 2 + 0.06);
    var B = [[-0.2, 0.45, 0.42], [0.2, 0.45, 0.42], [0.24, 0.5, -0.36], [-0.24, 0.5, -0.36]], T = [[-0.22, 0.86, 0.52], [0.22, 0.86, 0.52], [0.29, 0.98, -0.42], [-0.29, 0.98, -0.42]];
    for (i = 0; i < 4; i++) {
      var a = B[i], b = B[(i + 1) % 4], c = T[(i + 1) % 4], d = T[i], nx = [0, 1, 0, -1][i], nz = [1, 0, -1, 0][i], n = i % 2 ? 5 : 3;
      if (L) { dupla(o, [a[0], (a[1] + d[1]) / 2, a[2], b[0], (b[1] + c[1]) / 2, b[2], c[0], c[1], c[2], d[0], d[1], d[2]], F, nx, 0, nz); continue; }
      fita(o, d[0], d[1], d[2], c[0], c[1], c[2], 0.035, C, nx, 0, nz); fita(o, (a[0] + d[0]) / 2, (a[1] + d[1]) / 2, (a[2] + d[2]) / 2, (b[0] + c[0]) / 2, (b[1] + c[1]) / 2, (b[2] + c[2]) / 2, 0.016, C, nx, 0, nz);
      for (k = 0; k < n; k++) { var t = (k + 0.5) / n; fita(o, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, d[0] + (c[0] - d[0]) * t, d[1] + (c[1] - d[1]) * t, d[2] + (c[2] - d[2]) * t, 0.014, C, nx, 0, nz); }
    }
    dupla(o, [].concat(B[0], B[1], B[2], B[3]), F, 0, 1, 0);
    for (s = -1; s <= 1; s += 2) { fita(o, s * 0.24, 0.12, -0.4, s * 0.27, 1.0, -0.46, L ? 0.05 : 0.03, F, s, 0, 0); fita(o, s * 0.24, 0.13, -0.42, s * 0.2, 0.16, 0.42, 0.04, F, s, 0, 0); if (!L) for (i = -1; i <= 1; i += 2) cil(o, s * 0.22 - 0.015, 0.06, i * 0.4, 0.06, 0.06, 0.03, 5, ESCURO, 'x', s > 0 ? 2 : 1); }
    fita(o, -0.29, 1.0, -0.47, 0.29, 1.0, -0.47, 0.05, 0x8e4a40, 0, 0.4, -1);
    K.semTransformar(o);
  }, FERRO);

  function cadeiraBar(o, cor, L) { // dobrável de ferro, encosto em −Z
    var s; if (L) dupla(o, [-0.2, 0.45, -0.18, 0.2, 0.45, -0.18, 0.2, 0.45, 0.2, -0.2, 0.45, 0.2], cor, 0, 1, 0); else cl(o, -0.2, 0.43, -0.18, 0.2, 0.455, 0.2, cor);
    dupla(o, [-0.2, 0.66, -0.24, 0.2, 0.66, -0.24, 0.2, 0.86, -0.27, -0.2, 0.86, -0.27], cor, 0, 0, 1);
    for (s = -1; s <= 1; s += 2) { fita(o, s * 0.2, 0, 0.22, s * 0.2, 0.86, -0.27, L ? 0.05 : 0.035, cor, s, 0, 0); if (!L) fita(o, s * 0.19, 0, -0.24, s * 0.19, 0.45, 0.16, 0.035, cor, s, 0, 0); }
  }
  // Mesa de bar com cadeiras de ferro: 0 como ficou na última noite, 1 revirada.
  reg('mesa-bar', 2, function (o, v, L) {
    var C = v ? 0x8e4a40 : 0xb08a35, i, s;
    function mesa() { cl(o, -0.35, 0.7, -0.35, 0.35, 0.725, 0.35, C, L ? 4 + 8 + 16 : 63); for (s = -1; s <= 1; s += 2) { fita(o, s * 0.3, 0, -0.3, s * 0.3, 0.7, 0.3, 0.04, C, s, 0, 0); if (!L) fita(o, s * 0.28, 0, 0.3, s * 0.28, 0.7, -0.3, 0.04, C, s, 0, 0); } }
    if (v) em(o, 0, 0.36, 0, PI / 2 - 0.12, 0.3, 0, function () { em(o, 0, -0.4, 0, 0, 0, 0, mesa); }); else mesa();
    var P = v ? [[-0.95, 0.04, 0.35, -PI / 2, 0.7, 0], [0.85, 0, -0.35, 0, -2.1, 0], [0.5, 0.2, 0.95, 0, 0.6, PI / 2]] : [[0, 0, -0.62, 0, 0.1, 0], [0.72, 0, 0.1, 0, -1.75, 0], [-0.75, 0, 0.2, 0, 1.3, 0], [0.3, 0.05, 1.05, -PI / 2, 0.5, 0]];
    P.forEach(function (q, n) { em(o, q[0], q[1], q[2], q[3], q[4], q[5], function () { if (q[3]) em(o, 0, 0, 0.25, 0, 0, 0, function () { cadeiraBar(o, n % 2 ? C : (v ? 0xb3a994 : 0x9c9482), L); }); else cadeiraBar(o, n % 2 ? C : 0xa08a4c, L); }); });
    if (L) return;
    for (i = 0; i < 2; i++) { var g = v ? [0.35 + i * 0.3, 0.035, 0.4 - i * 0.7] : [i * 0.2 - 0.1, 0.725, 0.08 - i * 0.12]; if (v) cil(o, g[0], g[1], g[2], 0.035, 0.03, 0.2, 6, 0x5b4626, 'x', 3); else { cil(o, g[0], g[1], g[2], 0.034, 0.034, 0.17, 6, 0x5b4626, 'y', 0); cil(o, g[0], g[1] + 0.17, g[2], 0.034, 0.012, 0.09, 6, 0x5b4626, 'y', 2); } }
    if (!v) { cil(o, 0.2, 0.725, 0.2, 0.03, 0.035, 0.1, 6, 0x8fa3a4, 'y', 0); folha(o, [-0.3, 0.728, -0.25, -0.12, 0.728, -0.28, -0.1, 0.728, -0.1, -0.27, 0.728, -0.08], 0xc4bfb0, 0, 1, 0); }
  }, { tom: 0.1, escala: 0.3, umido: 0.12, corUmida: COR.ferrugemEscura, forcaUmida: 0.4, ferrugem: 0.3, oc: 0.25, forca: 0.65, chao: true }, function (v) { return v ? [['c', 0, 0, 0.36, 0.14, -1, 0.72, 'metal', { r: 0.3 }]] : [['c', 0, 0, 0.36, 0.36, -1, 0.73, 'metal'], ['c', 0, -0.62, 0.2, 0.22, -1, 0.5, 'metal'], ['c', 0.72, 0.1, 0.22, 0.2, -1, 0.5, 'metal'], ['c', -0.75, 0.2, 0.22, 0.2, -1, 0.5, 'metal']]; });

  // Barraca de feira: 0 com lona listrada e caixas de fruta passada, 1 desmontada pela metade.
  reg('barraca-feira', 2, function (o, v, L) {
    var A = v ? 0x5e7a6a : 0x9a4a3e, B = 0xb9b19c, i, s, t, n = L ? 1 : 6, y = v ? 1.55 : 2.15;
    for (s = -1; s <= 1; s += 2) for (t = -1; t <= 1; t += 2) { var h = t > 0 && s > 0 ? y : 2.15; if (L) fita(o, s * 1.2, 0, t * 0.75, s * 1.2, h, t * 0.75, 0.06, M2, 0.7, 0, 0.7); else barra(o, s * 1.2, -0.1, t * 0.75, s * 1.2, h, t * 0.75, 0.055, 0.055, M2); }
    for (i = 0; i < n; i++) { // cumeeira ao longo de X; a lona afunda entre as pontas
      var x0 = -1.35 + 2.7 * i / n, x1 = -1.35 + 2.7 * (i + 1) / n, C = L ? (v ? 0x8a9583 : 0xa9806f) : (i % 2 ? B : A), d0 = v ? (x0 + 1.35) / 2.7 * 0.55 : 0, d1 = v ? (x1 + 1.35) / 2.7 * 0.55 : 0, f0 = L ? 0 : 0.09 * Math.sin((x0 + 1.35) / 2.7 * PI), f1 = L ? 0 : 0.09 * Math.sin((x1 + 1.35) / 2.7 * PI);
      dupla(o, [x0, 2.62 - f0, 0, x1, 2.62 - f1, 0, x1, 2.13 - d1 - f1, 0.98, x0, 2.13 - d0 - f0, 0.98], C, 0, 1, 0.5); dupla(o, [x0, 2.62 - f0, 0, x1, 2.62 - f1, 0, x1, 2.13 - f1, -0.98, x0, 2.13 - f0, -0.98], C, 0, 1, -0.5);
      if (!L) dupla(o, [x0, 2.13 - d0 - f0, 0.98, x1, 2.13 - d1 - f1, 0.98, x1 - 0.04, 1.93 - d1 - f1, 1.0, x0 + 0.04, 1.93 - d0 - f0, 1.0], C, 0, 0, 1);
    }
    cl(o, -1.25, 0.78, -0.1, 1.25, 0.82, 0.8, M1, L ? 4 + 8 : 63); if (L) { frente(o, 0.8, 1, -1.25, 0.2, 1.25, 0.8, 0x7d7763); return; }
    for (i = 0; i < 5; i++) folha(o, [-1.25 + i * 0.5, 0.2 + acaso(i) * 0.15, 0.81, -0.78 + i * 0.5, 0.2 + acaso(i + 1) * 0.15, 0.81, -0.76 + i * 0.5, 0.78, 0.805, -1.25 + i * 0.5, 0.78, 0.805], i % 2 ? 0x8d8672 : 0x7a745f, 0, 0, 1);
    for (i = 0; i < 3; i++) if (!v || i !== 1) (function (x, q, k) { em(o, x, 0.83, 0.35, 0.28, 0, 0, function () { cl(o, -0.34, 0, -0.3, 0.34, 0.16, 0.3, M3, 1 + 2 + 16 + 32); folha(o, [-0.33, 0.12, -0.29, 0.33, 0.12, -0.29, 0.33, 0.12, 0.29, -0.33, 0.12, 0.29], q, 0, 1, 0); K.bolha(o, 0.05, 0.12, 0, 0.24, 0.08, 0.2, 5, q, 0.3, k * 4 + 1); }); })(-0.8 + i * 0.8, [0x8a6a2f, 0x66703f, 0x7d4433][i], i);
    if (v) em(o, 0.9, 0.0, 1.3, 0, 0.5, 0, function () { cl(o, -0.34, 0, -0.25, 0.34, 0.2, 0.25, M3, 63 - 8); });
    barra(o, -1.2, 1.5, -0.75, 1.2, 1.5, -0.75, 0.04, 0.04, M2);
  }, PANO, function (v) { return [['c', 0, 0.35, 1.25, 0.46, -1, 0.82, 'madeira'], ['o', -1.2, -0.75, 0.05, -1, 2.1, 'madeira'], ['o', 1.2, -0.75, 0.05, -1, 2.1, 'madeira'], ['o', -1.2, 0.75, 0.05, -1, 2.1, 'madeira'], ['o', 1.2, 0.75, 0.05, -1, v ? 1.55 : 2.1, 'madeira']]; }, 1);

  reg('grade-isolamento', 2, function (o, v, L) {         // gradil de 2,2 m ao longo de X: 0 de pé, 1 derrubado
    var C = 0x99a0a0, i, s;
    if (v) K.transformar(o, 0, 0.05, -0.45, PI / 2 - 0.05, 0.06, 0);
    if (L) { fita(o, -1.1, 1.05, 0, 1.1, 1.05, 0, 0.05, C, 0, 0, 1); fita(o, -1.1, 0.22, 0, 1.1, 0.22, 0, 0.05, C, 0, 0, 1); for (i = 0; i < 6; i++) fita(o, -1.1 + i * 0.44, 0.02, 0, -1.1 + i * 0.44, 1.05, 0, i % 5 ? 0.03 : 0.05, C, 0, 0, 1); return; }
    barra(o, -1.12, 1.06, 0, 1.12, 1.06, 0, 0.04, 0.04, C); barra(o, -1.1, 0.22, 0, 1.1, 0.22, 0, 0.035, 0.035, C);
    for (s = -1; s <= 1; s += 2) { barra(o, s * 1.1, 0.02, 0, s * 1.1, 1.06, 0, 0.04, 0.04, C); barra(o, s * 0.85, 0.02, -0.28, s * 0.85, 0.02, 0.28, 0.06, 0.03, 0x6e7375); }
    for (i = 0; i < 12; i++) fita(o, -0.93 + i * 0.17, 0.22, 0, -0.93 + i * 0.17 + (i === 7 ? 0.08 : 0), 1.05, i === 7 ? 0.06 : 0, 0.022, C, 0.5, 0, 1);
    K.semTransformar(o);
  }, FERRO, function (v) { return v ? [] : [['c', 0, 0, 1.12, 0.06, -1, 1.08, 'metal', { f: 1 }]]; });

  // Trincheira de sacos de areia, 2,7 m ao longo de X: 0 inteira, 1 desmoronada numa ponta.
  reg('sacos-areia', 2, function (o, v, L) {
    var C = [0x8f8464, 0x9c9070, 0x867b5c], k, i, N = v ? 3 : 4;
    if (L) { for (k = 0; k < N; k++) em(o, v ? -k * 0.28 : 0, k * 0.23, 0, 0, 0, 0, function () { saco(o, 1.35 - (v ? k * 0.34 : (k % 2) * 0.12), 0.24, 0.31 - k * 0.03, C[k % 3], true); }); return; }
    function um(x, y, z, ry, rz, cor, l, p) { em(o, x, y, z, 0, ry, rz, function () { saco(o, l, 0.24, p, cor, false); }); }
    for (k = 0; k < N; k++) { var n = k % 2 ? 4 : 5; for (i = 0; i < n; i++) if (!v || i <= n - 1 - k) um(-1.08 + (k % 2 ? 0.27 : 0) + i * 0.54, k * 0.22, (acaso(k * 5 + i) - 0.5) * 0.08, (acaso(k * 7 + i) - 0.5) * 0.2, 0, C[(k + i * 2) % 3], 0.29, 0.27 + (k ? 0 : 0.05)); }
    if (v) { um(1.1, 0, 0.5, 0.7, 0.1, C[0], 0.29, 0.28); um(0.75, 0.2, 0.2, -0.3, 0.1, C[1], 0.29, 0.28); um(0.4, 0, 0.62, 1.8, 0, C[2], 0.29, 0.28); folha(o, [0.9, 0.012, 0.7, 1.4, 0.012, 0.6, 1.5, 0.012, 1.0, 1.0, 0.012, 1.1], 0xa39670, 0, 1, 0); }
  }, PANO, function (v) { return v ? [['c', -0.35, 0, 1.0, 0.28, -1, 0.66, 'pedra'], ['c', 0.95, 0.05, 0.4, 0.3, -1, 0.4, 'pedra']] : [['c', 0, 0, 1.36, 0.3, -1, 0.9, 'pedra']]; });

  function tabua(o, x0, y0, z0, x1, y1, z1, w, cor, L) { if (L) { var dx = x1 - x0, dz = z1 - z0, l = Math.sqrt(dx * dx + dz * dz) || 1; fita(o, x0, y0, z0, x1, y1, z1, w, cor, -dz / l, 0.2, dx / l); } else barra(o, x0, y0, z0, x1, y1, z1, 0.035, w, cor); }
  function pneu(o, x, y, z, rx, ry) { em(o, x, y, z, rx, ry, 0, function () { cil(o, 0, 0, 0, 0.33, 0.33, 0.2, 9, BORR, 'y', 0); saia(o, 9, 0.2, 0.33, 0.2, 0.19, 0x303030, 0, 1); saia(o, 9, 0.2, 0.19, 0.05, 0.19, ESCURO, -1, 0); }); }
  // Barricada de 6 m ao longo de X, feita pelos moradores: 0 armário, mesa e colchão; 1 pneus, chapa, porta e gaveteiro.
  reg('barricada', 2, function (o, v, L) {
    var i, k;
    if (!v) {
      em(o, -1.75, 0, 0, 0, 0.08, 0, function () { cl(o, -0.95, 0, -0.27, 0.95, 1.0, 0.27, M2, 63 - 8); if (!L) { moldura(o, [-0.93, 0.05, 0.272, -0.02, 0.05, 0.272, -0.02, 0.96, 0.272, -0.93, 0.96, 0.272], [0.08, 0.1], M1, M3, 0.014, 0, 0, 1); moldura(o, [0.02, 0.05, 0.272, 0.93, 0.05, 0.272, 0.93, 0.96, 0.272, 0.02, 0.96, 0.272], [0.08, 0.1], M1, M3, 0.014, 0, 0, 1); } }); // guarda-roupa deitado
      em(o, -1.9, 1.0, -0.05, 0, -0.12, 0, function () { cl(o, -0.55, 0, -0.24, 0.55, 0.72, 0.22, 0x6b7360, 63 - 8); if (!L) for (i = 0; i < 3; i++) { frente(o, 0.225, 1, -0.5, 0.05 + i * 0.22, 0.5, 0.24 + i * 0.22, 0x5a6250); cil(o, 0, 0.14 + i * 0.22, 0.225, 0.02, 0.02, 0.025, 5, COR.metal, 'z', 2); } });
      em(o, 0.25, 0.42, 0.25, PI / 2 - 0.25, 0, 0, function () { cl(o, -0.75, -0.05, -0.42, 0.75, 0, 0.42, M3); if (!L) for (i = 0; i < 4; i++) barra(o, i & 1 ? 0.65 : -0.65, -0.05, i & 2 ? 0.32 : -0.32, i & 1 ? 0.65 : -0.65, -0.7, i & 2 ? 0.32 : -0.32, 0.06, 0.06, M2); }); // mesa virada
      em(o, 0.35, 0.05, -0.3, -0.22, -0.05, 0.05, function () { chanfradaOu(o, -0.9, 0, -0.09, 0.9, 1.35, 0.09, 0.05, 0xaba189, L); if (!L) for (i = 0; i < 6; i++) frente(o, 0.092, 1, -0.8 + i * 0.3, 0.04, -0.72 + i * 0.3, 1.28, 0x7d8890); });                                            // colchão
      em(o, 1.95, 0, 0.05, 0, -0.15, 0, function () { cl(o, -0.8, 0, -0.38, 0.8, 0.42, 0.38, 0x6e5a48, 63 - 8); cl(o, -0.8, 0.42, -0.38, 0.8, 0.85, -0.18, 0x5a4838, 63 - 8); if (!L) { cl(o, -0.86, 0.1, -0.38, -0.66, 0.6, 0.4, 0x64503f, 63 - 8); cl(o, 0.66, 0.1, -0.38, 0.86, 0.6, 0.4, 0x64503f, 63 - 8); } });
      em(o, 2.0, 0.44, 0.05, 0, 0.3, 0, function () { cl(o, -0.36, 0, -0.3, 0.36, 0.62, 0.3, 0x7d6748, 63 - 8); });
    } else {
      var P = [[-2.7, 0], [-1.98, 0], [-1.26, 0], [-2.35, 1], [-1.6, 1]];
      for (i = 0; i < (L ? 3 : 5); i++) if (L) cil(o, P[i][0], 0, 0, 0.35, 0.33, 0.62, 5, BORR, 'y', 2); else for (k = 0; k < (P[i][1] ? 1 : 3); k++) { if (k === 0 && !P[i][1]) { cil(o, P[i][0], 0, 0, 0.33, 0.33, 0.2, 9, BORR, 'y', 2); continue; } pneu(o, P[i][0] + acaso(i * 3 + k) * 0.06, P[i][1] ? 0.63 : k * 0.21, acaso(i + k * 5) * 0.06, 0, 0); }
      em(o, 0.35, 0.02, 0.1, -0.3, 0.1, 0.0, function () { cl(o, -0.95, 0, -0.03, 0.95, 1.7, 0.03, 0x7a8284); if (!L) for (i = 0; i < 9; i++) K.perfil(o, [-0.9 + i * 0.21, 0.03, -0.8 + i * 0.21, 0.03, -0.85 + i * 0.21, 0.07], 0.02, 1.68, 'y', 0x6f7779, null, [false], 0); });
      em(o, 2.75, 0.0, -0.05, -0.12, -0.12, PI / 2, function () { cl(o, 0, -0.2, -0.03, 0.9, 1.7, 0.03, M1); if (!L) { moldura(o, [0.08, 0.8, 0.032, 0.82, 0.8, 0.032, 0.82, 1.6, 0.032, 0.08, 1.6, 0.032], [0.12, 0.12], M1, M3, 0.012, 0, 0, 1); moldura(o, [0.08, -0.1, 0.032, 0.82, -0.1, 0.032, 0.82, 0.7, 0.032, 0.08, 0.7, 0.032], [0.12, 0.12], M1, M3, 0.012, 0, 0, 1); } });
      em(o, 2.3, 0, 0.4, 0, 0.35, 0, function () { cl(o, -0.42, 0, -0.35, 0.42, 0.72, 0.35, 0x6b5a45, 63 - 8); if (!L) for (i = 0; i < 4; i++) frente(o, 0.355, 1, -0.4, 0.03 + i * 0.18, 0.4, 0.17 + i * 0.18, i % 2 ? 0x7d6748 : COR.madeira); });
    }
    // as tábuas que atravessam tudo, pregadas tortas, e as escoras de trás
    tabua(o, -2.9, 0.75, 0.42, 0.6, 1.35, 0.5, 0.2, M3, L); tabua(o, -0.6, 0.6, 0.55, 2.9, 1.1, 0.48, 0.18, 0x7d6748, L); tabua(o, -2.4, 1.75, 0.25, 1.3, 0.35, 0.62, 0.16, M1, L);
    if (L) { fita(o, -2.6, 1.72, 0, 2.4, 1.62, 0, 0.05, 0x6d6a62, 0, 0, 1); return; }
    tabua(o, 1.2, 1.5, 0.3, 2.7, 0.15, 0.6, 0.15, M3, L); for (i = 0; i < 3; i++) barra(o, -2 + i * 2, 1.1, -0.3, -2.1 + i * 2.1, 0, -1.05, 0.08, 0.08, M2);
    for (i = 0; i < 9; i++) { var a0 = i * 0.55 - 2.5; fita(o, a0, 1.5 + (i % 2) * 0.36, 0.05, a0 + 0.55, 1.5 + ((i + 1) % 2) * 0.36, -0.05, 0.022, 0x7d7a72, 0, 0, 1); } // arame farpado
  }, MADEIRA, function (v) { return v ? [['c', -1.98, 0, 1.1, 0.36, -1, 0.85, 'pedra'], ['c', 0.35, -0.12, 0.95, 0.3, -1, 1.62, 'madeira', { r: 0.1 }], ['c', 1.9, 0.05, 1.05, 0.4, -1, 0.95, 'madeira']] : [['c', -1.8, 0, 1.0, 0.32, -1, 1.7, 'madeira'], ['c', 0.3, -0.1, 0.95, 0.4, -1, 1.35, 'madeira'], ['c', 1.98, 0, 0.88, 0.42, -1, 1.06, 'madeira']]; });

  // ── o que o Exército deixou ──────────────────────────────────────────────────────────────
  reg('gerador-morto', 2, function (o, v, L) {            // 2,2 m ao longo de X, painel em +Z: 0 fechado, 1 de porta aberta
    var C = 0x5d6547, D = 0x474d38, i, s;
    chanfradaOu(o, -1.0, 0.18, -0.45, 1.0, 1.3, 0.45, 0.05, C, L); cl(o, -1.08, 0, -0.5, 1.08, 0.18, 0.5, 0x33362f, 63 - 8);
    if (L) { frente(o, 0.455, 1, 0.1, 0.35, 0.85, 1.1, D); cil(o, -0.7, 1.3, 0, 0.06, 0.06, 0.35, 4, FERR, 'y', 2); return; }
    moldura(o, [0.08, 0.3, 0.452, 0.9, 0.3, 0.452, 0.9, 1.15, 0.452, 0.08, 1.15, 0.452], [0.04, 0.04], D, v ? ESCURO : D, v ? 0.0 : 0.01, 0, 0, 1);
    if (v) { frente(o, 0.456, 1, 0.2, 0.35, 0.7, 0.75, 0x5b6062); for (i = 0; i < 4; i++) frente(o, 0.459, 1, 0.24, 0.4 + i * 0.09, 0.66, 0.44 + i * 0.09, 0x3c4043); galho(o, [[0.3, 0.8, 0.45, 0.02], [0.4, 0.95, 0.5, 0.02], [0.65, 0.6, 0.55, 0.02], [0.6, 0.12, 0.62, 0.02]], 4, 0x7a3a30); dupla(o, [0.9, 0.3, 0.455, 1.45, 0.3, 0.95, 1.45, 1.15, 0.95, 0.9, 1.15, 0.455], D, 0.5, 0, 1); }
    else { moldura(o, [0.35, 0.8, 0.462, 0.65, 0.8, 0.462, 0.65, 1.05, 0.462, 0.35, 1.05, 0.462], [0.1, 0.12], COR.metalEscuro, 0x23292b, 0.008, 0, 0, 1); for (i = 0; i < 3; i++) cil(o, 0.4 + i * 0.1, 0.68, 0.46, 0.022, 0.018, 0.02, 5, [0x8e4a40, 0x3a5a42, 0xb08a35][i], 'z', 2); }
    for (i = 0; i < 6; i++) for (s = -1; s <= 1; s += 2) folha(o, [-0.85, 0.4 + i * 0.12, s * 0.453, -0.1, 0.4 + i * 0.12, s * 0.453, -0.1, 0.47 + i * 0.12, s * 0.475, -0.85, 0.47 + i * 0.12, s * 0.475], D, 0, -0.6, s);
    cil(o, -0.7, 1.3, 0, 0.055, 0.055, 0.32, 6, FERR, 'y', 0); em(o, -0.7, 1.6, 0, 0, 0, 0.7, function () { cil(o, 0, 0, 0, 0.055, 0.06, 0.2, 6, FERR, 'y', 0); });
    cil(o, 0.6, 1.3, -0.2, 0.07, 0.07, 0.05, 7, 0x8e4a40, 'y', 2); for (s = -1; s <= 1; s += 2) barra(o, s * 0.8, 1.3, -0.1, s * 0.8, 1.4, -0.1, 0.05, 0.2, COR.metalEscuro);
    folha(o, [-0.9, 0.012, 0.5, 0.1, 0.012, 0.5, -0.1, 0.012, 1.05, -0.7, 0.012, 0.9], 0x2a2620, 0, 1, 0);
  }, lata(0.3, 0.45), function () { return [['c', 0, 0, 1.05, 0.48, -1, 1.32, 'metal']]; });
  // Torre de iluminação do Exército, apagada: carreta com gerador e mastro de 7 m, holofotes para +X. 1 = um holofote caído.
  reg('torre-luz', 2, function (o, v, L) {
    var C = 0xa19a80, s, t, i, M = 0x8b9193;
    em(o, 0, 0.42, 0, 0, 0, 0, function () { chanfradaOu(o, -0.95, 0, -0.5, 0.7, 0.85, 0.5, 0.05, 0x5d6547, L); }); cl(o, -1.05, 0.32, -0.55, 1.1, 0.44, 0.55, 0x33362f, 63);
    for (s = -1; s <= 1; s += 2) { em(o, -0.1, 0.3, s * 0.66, 0, s > 0 ? -PI / 2 : PI / 2, 0, function () { roda(o, 0.0001, 0, 0, 0.3, 0.18, L, 0x6e6f6b); }); if (!L) for (t = -1; t <= 1; t += 2) { barra(o, t * 0.95, 0.38, s * 0.5, t * 1.0, 0.38, s * 1.15, 0.07, 0.07, 0x33362f); cil(o, t * 1.0, 0, s * 1.15, 0.12, 0.03, 0.4, 5, COR.metalEscuro, 'y', 0); } }
    if (L) { cil(o, 0.85, 0.4, 0, 0.1, 0.05, 6.5, 4, M, 'y', 0); fita(o, 0.85, 6.85, -0.95, 0.85, 6.85, 0.95, 0.08, M, 1, 0, 0); }
    else {
      barra(o, 1.0, 0.38, 0.35, 2.0, 0.38, 0, 0.07, 0.08, 0x33362f); barra(o, 1.0, 0.38, -0.35, 2.0, 0.38, 0, 0.07, 0.08, 0x33362f); cil(o, 1.95, 0, 0, 0.03, 0.03, 0.4, 5, COR.metalEscuro, 'y', 0); for (i = 0; i < 5; i++) folha(o, [-0.8, 0.6 + i * 0.12, 0.503, -0.1, 0.6 + i * 0.12, 0.503, -0.1, 0.66 + i * 0.12, 0.525, -0.8, 0.66 + i * 0.12, 0.525], 0x474d38, 0, -0.6, 1);
      cil(o, 0.85, 0.4, 0, 0.1, 0.1, 2.3, 6, M, 'y', 2); cil(o, 0.85, 2.6, 0, 0.075, 0.075, 2.2, 6, 0x9aa09a, 'y', 2); cil(o, 0.85, 4.7, 0, 0.055, 0.055, 2.2, 6, M, 'y', 2); barra(o, 0.85, 6.85, -1.0, 0.85, 6.85, 1.0, 0.06, 0.06, M); fita(o, 0.8, 1.9, 0, 0.45, 1.25, 0, 0.05, M, 0, 0, 1);
      if (v) galho(o, [[0.95, 6.85, 0.85, 0.01], [1.0, 6.6, 0.95, 0.01], [0.95, 6.35, 0.86, 0.01]], 3, ESCURO);
    }
    [0, 1, 2, 3].forEach(function (n) { var cai = v && n === 3; em(o, 0.95, cai ? 6.25 : 6.88, -0.85 + n * 0.57, cai ? 1.1 : 0.45, PI / 2, cai ? 0.6 : 0, function () { K.perfil(o, [-0.22, -0.16, 0.22, -0.16, 0.22, 0.16, -0.22, 0.16], -0.05, 0.12, 'z', C, C, null, L ? 3 : 1); if (!L) moldura(o, [-0.22, -0.16, 0.12, 0.22, -0.16, 0.12, 0.22, 0.16, 0.12, -0.22, 0.16, 0.12], [0.1, 0.13], C, 0x4f585a, 0.03, 0, 0, 1); }); });
  }, lata(0.24, 0.6), function () { return [['c', 0, 0, 1.08, 0.6, -1, 1.28, 'metal'], ['o', 0.85, 0, 0.1, 1, 6.9, 'metal']]; });

  // Tenda de triagem, 6 × 4 m, aberta para +Z: posto de saúde improvisado. 1 = metade da lona no chão.
  reg('tenda-triagem', 2, function (o, v, L) {
    var A = 0x8a8a6a, B = 0x7a7b5e, W = 0xa29f86, i, s, k, X = [-3, 0, 3], n = L ? 1 : 2;
    for (i = 0; i < 3; i++) for (s = -1; s <= 1; s += 2) { var h = v && i === 2 && s > 0 ? 1.2 : 2.15; if (!L) cil(o, X[i], -0.1, s * 2, 0.035, 0.035, h + 0.1, 5, 0x6e7375, 'y', 0); else if (i !== 1 && s > 0) fita(o, X[i], 0, 2, X[i], h, 2, 0.07, COR.metalEscuro, 0.7, 0, 0.7); }
    if (!L) { barra(o, -3, 2.93, 0, 3, v ? 2.3 : 2.93, 0, 0.05, 0.05, 0x6e7375); cil(o, 0, 0, -0.02, 0.04, 0.04, v ? 2.55 : 2.85, 5, 0x6e7375, 'y', 0); }
    function teto(x, t2, s2) { var cai = v && x > 0.5 ? (x - 0.5) / 2.5 : 0, m = Math.abs(Math.sin(x / 3 * PI)) * 0.1; return [x, (2.98 - m * 0.5 - cai * 0.6) * (1 - t2) + (2.18 - m - (s2 > 0 ? cai * 1.0 : cai * 0.2)) * t2 - Math.sin(t2 * PI) * 0.06, s2 * t2 * 2.12]; }
    var XS = L ? [-3.1, 0, 3.1] : [-3.1, -1.55, 0, 1.55, 3.1];
    for (s = -1; s <= 1; s += 2) for (i = 0; i + 1 < XS.length; i++) for (k = 0; k < n; k++) { var a = teto(XS[i], k / n, s), b = teto(XS[i + 1], k / n, s), c = teto(XS[i + 1], (k + 1) / n, s), d = teto(XS[i], (k + 1) / n, s); quad(o, a, b, c, d, i % 2 ? A : 0x858566, 0, 1, s * 0.4); quad(o, a, b, c, d, B, 0, -1, -s * 0.4); if (!L && k && !(v && s > 0 && i === 3)) dupla(o, [d[0], d[1], d[2], c[0], c[1], c[2], c[0], c[1] - 0.22, c[2] + s * 0.02, d[0], d[1] - 0.2, d[2] + s * 0.02], B, 0, 0, s); }
    for (i = 0; i + 1 < XS.length; i++) dupla(o, [XS[i], 0.02, -2.02, XS[i + 1], 0.02, -2.02, XS[i + 1], 2.2, -2.08, XS[i], 2.2, -2.08], i % 2 ? W : 0x98957c, 0, 0, 1); // fundo
    dupla(o, [-3.05, 0.02, -2, -3.05, 0.02, 2, -3.05, 2.15, 2.05, -3.05, 2.93, 0, -3.05, 2.15, -2.05], W, -1, 0, 0); dupla(o, [3.05, 0.02, -2, 3.05, 0.02, -0.2, 3.05, v ? 2.25 : 2.88, -0.1, 3.05, 2.1, -2.05], W, 1, 0, 0); // empenas
    if (v) dupla(o, [1.6, 1.4, 2.14, 3.1, 1.15, 2.14, 3.5, 0.02, 2.9, 1.9, 0.02, 2.7], A, 0, 0.5, 1);
    folha(o, [-2.9, 0.05, -1.95, 2.9, 0.05, -1.95, 2.9, 0.05, 1.9, -2.9, 0.05, 1.9], 0x66695a, 0, 1, 0);
    (v ? [[-1.95, -0.7, 0.05], [-0.2, -0.75, -0.04]] : [[-1.95, -0.7, 0.05], [-0.2, -0.75, -0.04], [1.75, -0.6, 0.25]]).forEach(function (q, j) { em(o, q[0], 0.05, q[1], 0, q[2], 0, function () { // macas
      if (L) { cl(o, -0.32, 0.45, -0.95, 0.32, 0.52, 0.95, 0x9aa09a, 4 + 16); return; }
      chanfrada(o, -0.32, 0.46, -0.95, 0.32, 0.56, 0.95, 0.03, j === 1 ? 0xa9a893 : 0x8f9a94); chanfrada(o, -0.24, 0.55, -0.9, 0.24, 0.64, -0.6, 0.03, 0xb9b5a4);
      for (var s2 = -1; s2 <= 1; s2 += 2) { barra(o, s2 * 0.3, 0.44, -1.1, s2 * 0.3, 0.44, 1.1, 0.035, 0.035, COR.metal); for (var t = -1; t <= 1; t += 2) fita(o, s2 * 0.3, 0, t * 0.75, s2 * 0.3, 0.44, t * 0.55, 0.035, COR.metal, s2, 0, 0); }
      if (j < 2) dupla(o, [0.33, 0.55, -0.2, 0.34, 0.55, 0.6, 0.38, 0.12, 0.65, 0.36, 0.2, -0.1], 0x7f8f96, 1, 0.1, 0);
    }); });
    cl(o, 1.0, 0.7, 0.8, 2.3, 0.74, 1.4, 0x8d8a7c, L ? 4 + 16 : 63); if (L) return; // mesa da triagem
    for (s = -1; s <= 1; s += 2) { fita(o, 1.65 + s * 0.6, 0.05, 0.82, 1.65 + s * 0.6, 0.7, 1.38, 0.035, COR.metalEscuro, 1, 0, 0); fita(o, 1.65 + s * 0.58, 0.05, 1.38, 1.65 + s * 0.58, 0.7, 0.82, 0.035, COR.metalEscuro, 1, 0, 0); }
    cl(o, 1.1, 0.74, 0.95, 1.45, 0.92, 1.25, 0xb9b6a8, 63 - 8); folha(o, [1.6, 0.745, 0.9, 1.85, 0.745, 0.88, 1.88, 0.745, 1.2, 1.63, 0.745, 1.22], 0xcac3ad, 0, 1, 0); folha(o, [1.92, 0.745, 1.0, 2.14, 0.745, 1.04, 2.1, 0.745, 1.32, 1.88, 0.745, 1.28], 0xb9ae8e, 0, 1, 0);
    cil(o, -1.05, 0.05, -1.3, 0.02, 0.015, 1.75, 5, COR.metal, 'y', 2); fita(o, -1.2, 1.78, -1.3, -0.9, 1.78, -1.3, 0.02, COR.metal, 0, 0, 1); dupla(o, [-1.2, 1.45, -1.3, -1.08, 1.45, -1.3, -1.07, 1.72, -1.3, -1.21, 1.72, -1.3], 0xa9b4a4, 0, 0, 1); // soro
    chanfrada(o, -2.8, 0.05, 1.0, -2.2, 0.5, 1.5, 0.02, 0x5e6b52); chanfrada(o, -2.7, 0.5, 1.05, -2.25, 0.8, 1.42, 0.02, 0xb9b6a8);
  }, { tom: 0.12, escala: 0.9, umido: 0.4, corUmida: COR.sujeira, forcaUmida: 0.5, oc: 0.8, forca: 0.55, chao: true }, function (v) {
    var P = [['c', 0, -2.05, 3.05, 0.06, -1, 2.2, 'pano', { f: 1 }], ['c', -3.05, 0, 0.06, 2.0, -1, 2.2, 'pano', { f: 1 }], ['c', 3.05, -1.1, 0.06, 0.95, -1, 2.2, 'pano', { f: 1 }], ['c', -1.95, -0.7, 0.33, 0.96, -1, 0.6, 'metal'], ['c', -0.2, -0.75, 0.33, 0.96, -1, 0.6, 'metal'], ['c', 1.65, 1.1, 0.66, 0.31, -1, 0.75, 'madeira'], ['c', -2.5, 1.25, 0.31, 0.26, -1, 0.8, 'madeira'], ['o', -3, 2, 0.05, -1, 2.2, 'metal'], ['o', 0, 2, 0.05, -1, 2.2, 'metal'], ['o', 3, 2, 0.05, -1, v ? 1.2 : 2.2, 'metal']];
    if (v) P.push(['c', 2.55, 2.45, 0.8, 0.4, -1, 0.9, 'pano', { f: 1 }]); else P.push(['c', 1.75, -0.6, 0.33, 0.96, -1, 0.6, 'metal', { r: 0.25 }]);
    return P;
  }, 1);

  // ── placas de entrada, painel e mural ────────────────────────────────────────────────────
  function marco(o, L, P, Q) { // dois pilares e o painel de 4,2 × 1,75 m (o texto é letreiro)
    var s;
    for (s = -1; s <= 1; s += 2) { cl(o, s * 2.35 - 0.24, -0.3, -0.24, s * 2.35 + 0.24, 3.1, 0.24, P, 63 - 8); if (!L) { cl(o, s * 2.35 - 0.32, 3.1, -0.32, s * 2.35 + 0.32, 3.22, 0.32, 0x8d8a80); cl(o, s * 2.35 - 0.3, -0.3, -0.3, s * 2.35 + 0.3, 0.35, 0.3, 0x86837a, 63 - 8); } }
    cl(o, -2.11, 1.15, -0.09, 2.11, 2.9, 0.09, Q, 63); if (L) return;
    cl(o, -2.11, 2.82, 0.09, 2.11, 2.9, 0.12, 0xc9c5b6, 63 - 32); cl(o, -2.11, 1.15, 0.09, 2.11, 1.23, 0.12, 0xc9c5b6, 63 - 32); cl(o, -2.2, -0.2, -0.35, 2.2, 0.28, 0.35, 0x86837a, 63 - 8);
    for (s = 0; s < 6; s++) { var x = -1.7 + s * 0.68, h = 0.3 + acaso(s) * 0.3; dupla(o, [x - 0.1, 0.26, 0.1, x + 0.12, 0.26, 0.12, x + 0.05 + acaso(s * 3) * 0.2, 0.26 + h, 0.2, x - 0.1, 0.26 + h * 0.8, 0.16], s % 2 ? 0x7d7a40 : 0x66703f, 0, 0.3, 1); }
  }
  function corpoMarco() { return [['c', 0, 0, 2.6, 0.3, -1, 3.2, 'concreto']]; }
  reg('placa-cidade', 2, function (o, v, L) { marco(o, L, v ? 0x9a8f80 : 0xa39882, v ? 0x4f6b50 : 0x3f5f74); }, CONC, corpoMarco, 1);     // 0 entrada oeste, 1 entrada sul
  reg('placa-distrito', 1, function (o, v, L) { marco(o, L, 0x7d7f7a, 0x55595a); if (L) return; for (var i = 0; i < 6; i++) frente(o, 0.243, 1, -2.59 + (i % 2) * 4.7, 0.5 + Math.floor(i / 2) * 0.9, -2.11 + (i % 2) * 4.7, 0.78 + Math.floor(i / 2) * 0.9, 0xa8842f); }, CONC, corpoMarco, 1);
  // Painel de propaganda na beira da rua, 6 × 3 m a 2,5 m do chão: 0 inteiro, 1 descascado.
  reg('outdoor', 2, function (o, v, L) {
    var i, M = 0x5a4a37;
    for (i = 0; i < (L ? 2 : 3); i++) { var x = L ? -2.2 + i * 4.4 : -2.3 + i * 2.3; if (L) cil(o, x, -0.3, -0.12, 0.11, 0.09, 3.0, 3, M, 'y', 0); else { cil(o, x, -0.3, -0.14, 0.12, 0.1, 5.8, 6, M, 'y', 2); barra(o, x, 2.6, -0.2, x, 0, -1.6, 0.09, 0.09, M); } }
    cl(o, -3.05, 2.55, -0.05, 3.05, 5.5, 0.03, v ? 0x8d8672 : 0x9a9484, 63); if (L) return;
    for (i = 0; i < 3; i++) barra(o, -3.0, 2.8 + i * 1.2, -0.08, 3.0, 2.8 + i * 1.2, -0.08, 0.06, 0.1, M);
    cl(o, -3.12, 5.5, -0.07, 3.12, 5.58, 0.07, 0x6e6f6b); cl(o, -3.12, 2.47, -0.07, 3.12, 2.55, 0.07, 0x6e6f6b); cl(o, -3.0, 2.38, 0.1, 3.0, 2.42, 0.55, 0x5f6361); // passarela do colador
  }, CONC, function () { return [['o', -2.3, -0.14, 0.12, -1, 5.5, 'madeira'], ['o', 0, -0.14, 0.12, -1, 5.5, 'madeira'], ['o', 2.3, -0.14, 0.12, -1, 5.5, 'madeira'], ['c', 0, 0, 3.05, 0.06, 2.5, 5.5, 'madeira']]; }, 1);
  // Mural de avisos (os papéis são letreiros): 2,4 m, com telhadinho; velas e flores no pé.
  reg('mural-avisos', 1, function (o, v, L) {
    var s, i;
    for (s = -1; s <= 1; s += 2) if (L) fita(o, s * 1.15, 0, 0, s * 1.15, 2.2, 0, 0.09, M2, 0, 0, 1); else barra(o, s * 1.15, -0.2, 0, s * 1.15, 2.2, 0, 0.09, 0.09, M2);
    cl(o, -1.2, 0.75, -0.03, 1.2, 2.05, 0.03, 0x86705a, L ? 16 + 32 : 63); K.perfil(o, [-0.35, 2.12, 0.35, 2.12, 0, 2.36], -1.4, 1.4, 'x', 0x7f4a35, M2, [M2, null, null]); if (L) return;
    for (i = 0; i < 6; i++) { var x = -0.9 + i * 0.34 + acaso(i) * 0.1, z = 0.2 + acaso(i * 3) * 0.2, h = 0.06 + acaso(i * 5) * 0.09; cil(o, x, 0, z, 0.03, 0.03, h, 4, i % 3 ? 0xc4bda4 : 0x9a4a3e, 'y', 2); }
    for (i = 0; i < 2; i++) { cil(o, -0.7 + i * 1.3, 0, 0.12, 0.06, 0.05, 0.14, 5, 0x7d8a80, 'y', 2); for (s = 0; s < 3; s++) dupla(o, [-0.72 + i * 1.3, 0.13, 0.12, -0.68 + i * 1.3, 0.13, 0.12, -0.66 + i * 1.3 + (s - 1) * 0.16, 0.36, 0.14 + s * 0.03, -0.74 + i * 1.3 + (s - 1) * 0.16, 0.34, 0.14], [0x9a5d4a, 0x8a7a44, 0x7a5a6a][s], 0, 0.3, 1); }
  }, MADEIRA, function () { return [['c', 0, 0, 1.22, 0.08, -1, 2.1, 'madeira']]; }, 1);

  // ═══ veículos parados ════════════════════════════════════════════════════════════════════
  // Olham para +Z; o lado direito (o da calçada) é −X.
  function caixaVeiculo(hx, hz, alt, z) { return [['c', 0, z || 0, hx, hz, -1, alt, 'veiculo']]; }
  function para(o, z, n, w, y0, y1, cor) { cl(o, -w, y0, n > 0 ? z - 0.05 : z - 0.13, w, y1, n > 0 ? z + 0.13 : z + 0.05, cor, 63 - (n > 0 ? 32 : 16)); }
  function carro(o, L, C) { // sedã comum em ~330 triângulos. C: cor, vidro, teto (outra cor), aro, queimado
    if (!o.h) K.lata(o, C.cor);
    casco(o, { soleira: 0.28, arcos: [[1.32, 0.38, 0.66], [-1.3, 0.38, 0.66]], cinta: [[-2.15, 0.86], [-1.46, 0.93], [0.94, 0.91], [2.12, 0.76]], teto: [[-1.47, 0], [-1.46, 0.93], [-0.92, 1.43], [0.28, 1.45], [0.94, 0.91], [0.95, 0]],
      larg: [[-2.15, 0.76], [-1.68, 0.86], [1.42, 0.86], [2.12, 0.74]], recuo: 0.19, vidros: L ? [[-1.3, 0.85]] : [[-1.3, -0.3], [-0.22, 0.85]], para: [[-1.45, -0.93], [0.29, 0.93]] }, C.cor, L);
    var s, P = C.para || 0x44484a;
    para(o, 2.12, 1, 0.78, 0.3, 0.48, P); para(o, -2.15, -1, 0.78, 0.32, 0.5, P); if (L) return;
    frente(o, 2.126, 1, -0.38, 0.54, 0.38, 0.7, ESCURO);
    for (s = -1; s <= 1; s += 2) { cil(o, s * 0.56, 0.62, 2.12, 0.095, 0.08, 0.02, 7, C.queimado || s > 0 ? ESCURO : COR.luz, 'z', 2); frente(o, -2.156, -1, s * 0.56 - 0.15, 0.6, s * 0.56 + 0.15, 0.74, C.queimado ? ESCURO : COR.lanterna); lado(o, s * 0.862, s, -0.27, 0.32, -0.25, 0.92, ESCURO); lado(o, s * 0.862, s, 0.86, 0.36, 0.88, 0.9, ESCURO); if (!C.queimado) { barra(o, s * 0.84, 0.95, 0.72, s * 0.98, 1.0, 0.7, 0.12, 0.1, C.cor); lado(o, s * 0.866, s, -0.02, 0.77, 0.12, 0.8, COR.metal); } }
  }
  function rodas4(o, x, y, zf, zt, r, l, L, cor) { for (var i = 0; i < 4; i++) roda(o, i & 1 ? x : -x, y, i & 2 ? zf : zt, r, l, L, cor, true); }
  // Viatura da polícia, pneus no chão: 0 inteira, 1 com a porta do motorista aberta e o giroflex quebrado.
  reg('viatura', 2, function (o, v, L) {
    var A = 0xb3b0a4, B = 0x33475a, s;
    carro(o, L, { cor: A }); rodas4(o, 0.78, 0.29, 1.32, -1.3, 0.31, 0.2, L, 0x6e6f6b);
    for (s = -1; s <= 1; s += 2) folha(o, [s * 0.852, 0.42, -0.88, s * 0.852, 0.42, 0.9, s * 0.868, 0.78, 0.9, s * 0.868, 0.78, -0.88], B, s, 0, 0);
    folha(o, [-0.6, 0.945, 0.97, 0.6, 0.945, 0.97, 0.56, 0.8, 2.06, -0.56, 0.8, 2.06], B, 0, 1, 0.1);
    cl(o, -0.5, 1.45, -0.42, 0.5, 1.5, -0.14, 0x3c4043, 63 - 8); cl(o, -0.48, 1.5, -0.4, -0.04, 1.6, -0.16, v ? 0x4a2a28 : 0x9a3a34, 63 - 8); if (!v) cl(o, 0.04, 1.5, -0.4, 0.48, 1.6, -0.16, 0x3f5f8a, 63 - 8); if (L) return;
    if (v) { folha(o, [0.87, 0.36, -0.2, 0.87, 0.36, 0.84, 0.88, 0.92, 0.84, 0.88, 0.92, -0.2], ESCURO, 1, 0, 0); em(o, 0.88, 0, 0.84, 0, -1.15, 0, function () { cl(o, -0.03, 0.36, -1.02, 0.03, 0.92, 0, A); moldura(o, [0.02, 0.92, -1.0, 0.02, 0.92, 0, -0.06, 1.4, -0.4, -0.06, 1.4, -0.95], [0.07, 0.1], A, ESCURO, 0.01, 1, 0, 0); lado(o, 0.034, 1, -0.98, 0.42, -0.04, 0.78, B); }); }
    galho(o, [[-0.55, 1.42, -0.8, 0.012], [-0.55, 2.0, -1.0, 0.006]], 3, ESCURO); cl(o, -0.2, 0.42, -2.29, 0.2, 0.52, -2.28, COR.brancoSujo, 32);
  }, lata(0.2), function () { return caixaVeiculo(0.86, 2.2, 1.45); });
  // Carro queimado até a lata: 0 sentado no aro, 1 tombado de lado.
  reg('carro-queimado', 2, function (o, v, L) {
    function lataVelha() {
      em(o, 0, -0.14, 0, v ? 0 : -0.02, 0, v ? 0 : 0.03, function () {
        carro(o, L, { cor: 0x5a4a42, vidro: ESCURO, para: 0x35302d, queimado: 1 }); for (var s = -1; s <= 1; s += 2) for (var t = 0; t < 2; t++) cil(o, s * 0.76 - 0.09, 0.34, t ? 1.32 : -1.3, 0.2, 0.2, 0.18, L ? 5 : 8, COR.ferrugemEscura, 'x', s > 0 ? 2 : 1);
        if (L) return; dupla(o, [-0.7, 0.95, 0.98, 0.7, 0.95, 0.98, 0.62, 1.52, 1.5, -0.66, 1.58, 1.42], 0x6a4a3a, 0, 0.6, -0.7); folha(o, [-0.6, 0.93, 1.02, 0.6, 0.93, 1.02, 0.54, 0.79, 2.08, -0.54, 0.79, 2.08], ESCURO, 0, 1, 0.1); cl(o, -0.3, 0.84, 1.2, 0.26, 0.96, 1.75, 0x4a3a30, 63 - 8);
      });
    }
    if (v) em(o, -0.7, 0.88, 0, 0, 0, -PI / 2 + 0.03, lataVelha); else lataVelha();
    if (!L) for (var i = 0; i < 5; i++) { var a = i * 1.3, r = 1.25 + acaso(i) * 0.5; folha(o, [Math.cos(a) * r - 0.3, 0.012, Math.sin(a) * r * 1.5, Math.cos(a) * r, 0.013, Math.sin(a) * r * 1.5 - 0.25, Math.cos(a) * r + 0.35, 0.012, Math.sin(a) * r * 1.5 + 0.1, Math.cos(a) * r, 0.013, Math.sin(a) * r * 1.5 + 0.3], 0x23201d, 0, 1, 0); }
  }, function () { return { tom: 0.16, escala: 0.5, umido: 0.5, corUmida: 0x2a2521, forcaUmida: 0.6, ferrugem: 0.5, oc: 0.5, forca: 0.8, chao: true }; }, function (v) { return v ? [['c', 0.05, 0, 0.75, 2.2, -1, 1.7, 'veiculo']] : caixaVeiculo(0.86, 2.2, 1.35); });

  // Van e ambulância: daqui sai só a forma de LONGE e o corpo da colisão. As de perto, com as portas que abrem, são de 55.
  function furgao(o, cor, alt, op) {
    K.lata(o, cor, 0xa5502f, 0x3f6276); o.tipos[0x8a9a98] = 8;
    casco(o, { soleira: 0.34, arcos: [[1.72, 0.42, 0.78], [-1.6, 0.42, 0.78]], cinta: [[-2.62, 1.18], [1.55, 1.18], [1.95, 1.1], [2.62, 0.86]], teto: [[-2.62, alt - 0.04], [-2.4, alt], [0.95, alt], [1.95, 1.1], [1.96, 0]], larg: [[-2.62, 0.95], [1.95, 0.97], [2.62, 0.84]], recuo: 0.12, alto: 1.0,
      vidros: op.vidros, para: [[0.96, 1.94]] }, cor, 1);
    para(o, 2.55, 1, 0.88, 0.36, 0.56, 0x3f4345); para(o, -2.55, -1, 0.9, 0.38, 0.54, 0x3f4345); rodas4(o, 0.86, 0.33, 1.72, -1.6, 0.36, 0.22, 1, 0x7a6a5a);
    frente(o, 2.626, 1, -0.76, 0.58, 0.76, 0.82, ESCURO); for (var s = -1; s <= 1; s += 2) frente(o, -2.627, -1, s * 0.4 - 0.29, alt - 0.75, s * 0.4 + 0.29, alt - (alt > 2.2 ? 0.5 : 0.28), op.vidro || COR.vidro);
  }
  // Van: 0 de passeio, 1 de carga, bege, com a faixa da CMC.
  reg('van', 2, function (o, v) { furgao(o, v ? 0xb0aa98 : 0xcfccc3, 2.05, { vidros: v ? [[0.6, 1.7]] : [[-2.1, 0.28], [0.6, 1.7]] }); if (v) for (var s = -1; s <= 1; s += 2) folha(o, [s * 0.973, 0.8, -2.5, s * 0.973, 0.8, 1.2, s * 0.973, 0.92, 1.2, s * 0.973, 0.92, -2.5], 0x3f6276, s, 0, 0); }, lata(0.34), function () { return caixaVeiculo(0.96, 2.68, 2.05); });
  // Ambulância do município: 0 fechada, 1 suja de barro até a janela.
  reg('ambulancia', 2, function (o) {
    var R = 0xa5502f, s;
    furgao(o, 0xc0bcb0, 2.35, { vidros: [[-0.6, 0.26, 0x8a9a98], [0.6, 1.7]], vidro: 0x8a9a98 });
    for (s = -1; s <= 1; s += 2) folha(o, [s * 0.974, 0.83, -2.55, s * 0.985, 0.83, 1.9, s * 0.985, 1.0, 1.9, s * 0.974, 1.0, -2.55], R, s, 0, 0);
    cl(o, -0.6, 2.33, 0.45, 0.6, 2.38, 0.76, 0x3c4043, 63 - 8); cl(o, -0.58, 2.38, 0.48, 0.58, 2.48, 0.73, 0x9a3a34, 63 - 8); cl(o, -0.3, 2.33, -1.5, 0.3, 2.43, -0.9, 0x9a978c, 63 - 8);
  }, function (v) { return lata(0.2, v ? 1.5 : 0.7); }, function () { return caixaVeiculo(0.97, 2.68, 2.35); });

  function cabineCaminhao(o, L, cor) { // z de 1,45 a 3,55
    casco(o, { soleira: 0.62, arcos: [[2.45, 0.6, 1.15]], cinta: [[1.45, 1.65], [3.55, 1.6]], teto: [[1.45, 2.58], [3.18, 2.58], [3.55, 1.6]], larg: [[1.45, 1.13], [3.55, 1.1]], recuo: 0.12, alto: 0.95, vidros: [[2.0, 3.3]], para: [[3.19, 3.54]] }, cor, L);
    para(o, 3.55, 1, 1.12, 0.48, 0.74, 0x3e4244); rodao(o, 1.0, 0.47, 2.45, 0.5, 0.3, L, 1); rodao(o, -1.0, 0.47, 2.45, 0.5, 0.3, L, 1); if (L) return;
    var i, s, P = 0x26292a;
    function xc(y) { return 1.126 - 0.12 * limitar((y - 1.63) / 0.95, 0, 1); } // a lateral afina acima da cinta
    function risco(z0, z1, y0, y1, c) { folha(o, [s * xc(y0), y0, z0, s * xc(y0), y0, z1, s * xc(y1), y1, z1, s * xc(y1), y1, z0], c || ESCURO, s, 0.1, 0); }
    // grade do radiador, com moldura e a barra do meio
    moldura(o, [-0.68, 0.8, 3.556, 0.68, 0.8, 3.556, 0.68, 1.26, 3.556, -0.68, 1.26, 3.556], [0.035, 0.09], 0x6d7270, ESCURO, -0.012, 0, 0, 1); for (i = 0; i < 4; i++) cl(o, -0.63, 0.865 + i * 0.09, 3.565, 0.63, 0.9 + i * 0.09, 3.59, 0x4d5250, 16 + 4 + 8);
    frente(o, 3.562, 1, -1.06, 1.33, 1.06, 1.42, 0x3f6276); cl(o, -0.26, 0.54, 3.68, 0.26, 0.68, 3.69, COR.brancoSujo, 16);
    barra(o, 0, 1.63, 3.555, 0, 2.52, 3.215, 0.035, 0.03, cor); cl(o, -1.0, 2.47, 3.18, 1.0, 2.52, 3.56, P, 63); // coluna do para-brisa e quebra-sol
    for (s = -1; s <= 1; s += 2) {
      fita(o, s * 0.12 + 0.05, 1.68, 3.545, s * 0.12 + 0.52, 1.98, 3.43, 0.022, ESCURO, 0, 0.4, 1); // limpador
      K.torno(o, 'z', 8, [[3.55, s * 0.88, 1.03, 0.15, 0.15, 0x7a7f7d, 2], [3.59, s * 0.88, 1.03, 0.135, 0.135, 0x7a7f7d, 2], [3.575, s * 0.88, 1.03, 0.11, 0.11, s > 0 ? ESCURO : COR.luz, 2]], { tampas: 2, miolo: [s * 0.88, 1.03, 3.2] }); cl(o, s * 0.98 - 0.09, 1.21, 3.55, s * 0.98 + 0.09, 1.28, 3.585, 0xa8743a, 63 - 32);
      barra(o, s * 1.08, 1.72, 3.38, s * 1.3, 1.72, 3.46, 0.025, 0.025, P); barra(o, s * 1.03, 2.3, 3.24, s * 1.3, 2.18, 3.46, 0.025, 0.025, P); cl(o, s * 1.32 - 0.09, 1.7, 3.44, s * 1.32 + 0.09, 2.2, 3.49, P); frente(o, 3.438, -1, s * 1.32 - 0.075, 1.72, s * 1.32 + 0.075, 2.18, COR.vidro);
      // porta: frestas, maçaneta, borracha do vidro, quebra-vento; atrás dela, o degrau e a grade de ar
      risco(1.9, 1.918, 0.72, 2.5); risco(3.17, 3.185, 1.16, 1.63); risco(1.918, 3.17, 1.6, 1.625); risco(1.97, 2.03, 1.63, 2.5, P); risco(2.78, 2.81, 1.63, 2.5, P); risco(1.918, 1.93, 1.16, 1.16);
      cl(o, s * 1.14 - 0.02, 1.44, 2.0, s * 1.14 + 0.02, 1.475, 2.17, 0x7a7f7d); for (i = 0; i < 4; i++) risco(1.55, 1.8, 1.72 + i * 0.12, 1.77 + i * 0.12);
      cl(o, s > 0 ? 0.85 : -1.14, 0.4, 1.5, s > 0 ? 1.14 : -0.85, 0.46, 1.85, 0x5c605e); folha(o, [s * 1.128, 1.22, 1.93, s * 1.128, 1.22, 3.5, s * 1.128, 1.34, 3.5, s * 1.128, 1.34, 1.93], 0x3f6276, s, 0, 0);
    }
  }
  // Caminhão-pipa da CMC: 0 em pé, 1 com a mangueira solta e o registro aberto (seco).
  reg('caminhao-pipa', 2, function (o, v, L) {
    var T = 0xaab0ac, T2 = 0x9aa19e, F = 0x3c4043, CB = 0xb0ab98, s, i, k, n = L ? 7 : 14, A = 0x3f6276;
    K.lata(o, CB, T, T2, A); o.tipos[0x7d5a44] = 7;
    cabineCaminhao(o, L, CB); if (L) cl(o, -0.5, 0.6, -3.7, 0.5, 0.95, 1.45, 0x33352f, 1 + 2 + 32); else for (s = -1; s <= 1; s += 2) cl(o, s * 0.45 - 0.07, 0.66, -3.7, s * 0.45 + 0.07, 0.95, 1.45, 0x33352f);
    [-1.7, -2.8].forEach(function (z) { for (var q = -1; q <= 1; q += 2) rodao(o, q * 0.98, 0.47, z, 0.5, 0.32, L); if (!L) barra(o, -0.85, 0.47, z, 0.85, 0.47, z, 0.12, 0.12, ESCURO); });
    var pele0 = o.p.length / 3;
    K.torno(o, 'z', n, L ? [[-3.6, 0, 1.78, 1.08, 0.78, T, 2.5], [1.25, 0, 1.78, 1.08, 0.78, T, 2.5]] : [[-3.74, 0, 1.78, 0.66, 0.42, T, 2.4], [-3.64, 0, 1.78, 1.0, 0.7, T, 2.4], [-3.5, 0, 1.78, 1.1, 0.8, T, 2.4], [-1.9, 0, 1.78, 1.1, 0.8, T2, 2.4], [-0.3, 0, 1.78, 1.1, 0.8, T, 2.4], [1.15, 0, 1.78, 1.1, 0.8, T, 2.4], [1.29, 0, 1.78, 1.0, 0.7, T, 2.4], [1.38, 0, 1.78, 0.66, 0.42, T, 2.4]], L ? { giro: PI / n } : { giro: PI / n, suave: 0.75 });
    for (s = -1; s <= 1; s += 2) folha(o, [s * 1.105, 1.38, -3.3, s * 1.105, 1.38, 1.0, s * 1.115, 1.52, 1.0, s * 1.115, 1.52, -3.3], A, s, 0, 0); o.semFerrugem = [pele0, o.p.length / 3]; if (L) return; // o tanque é zincado: escorre ferrugem das cintas, mas não come as letras
    for (s = -1; s <= 1; s += 2) for (i = 0; i < 9; i++) { var ze = -3.15 + (i >> 1) * 1.35 + (i & 1 ? 0.07 : -0.09) + (i > 7 ? 1.9 : 0), he = 0.25 + acaso(i * 7 + s) * 0.45; if (ze > 1.1 || (ze > -2.9 && ze < 0.5)) continue; folha(o, [s * 1.106, 2.0, ze - 0.02, s * 1.106, 2.0, ze + 0.03, s * 1.112, 2.0 - he, ze + 0.012, s * 1.112, 2.0 - he, ze], 0x8a6a52, s, 0, 0); }
    for (i = 0; i < 4; i++) { // cintas que abraçam o tanque e os berços em que ele se apoia
      var zc = -3.15 + i * 1.35; K.torno(o, 'z', n, [[zc - 0.045, 0, 1.78, 1.115, 0.815, T2, 2.4], [zc + 0.045, 0, 1.78, 1.115, 0.815, T2, 2.4]], { giro: PI / n - 4 * PI / n, arco: [0, 11], tampas: 0, suave: 0.75 }); cl(o, -0.9, 0.93, zc - 0.09, 0.9, 1.14, zc + 0.09, F, 63 - 12);
    }
    // em cima: passadiço de chapa, corrimão baixo e a boca de visita
    folha(o, [-0.34, 2.6, -3.3, 0.34, 2.6, -3.3, 0.34, 2.6, 1.0, -0.34, 2.6, 1.0], 0x6d7270, 0, 1, 0); for (s = -1; s <= 1; s += 2) { folha(o, [s * 0.34, 2.54, -3.3, s * 0.34, 2.54, 1.0, s * 0.34, 2.61, 1.0, s * 0.34, 2.61, -3.3], 0x4d5250, s, 0, 0); barra(o, s * 0.42, 2.78, -3.2, s * 0.42, 2.78, 0.9, 0.03, 0.03, F); for (i = 0; i < 4; i++) barra(o, s * 0.42, 2.5, -3.15 + i * 1.34, s * 0.42, 2.78, -3.15 + i * 1.34, 0.025, 0.025, F); }
    cil(o, 0, 2.6, -1.2, 0.3, 0.3, 0.12, 9, 0x7f8886, 'y', 0); cil(o, 0, 2.72, -1.2, 0.33, 0.31, 0.03, 9, T2, 'y', 2); barra(o, -0.12, 2.77, -1.2, 0.12, 2.77, -1.2, 0.03, 0.03, F);
    for (s = -1; s <= 1; s += 2) {
      // para-lama dos dois eixos, saia de proteção, tanque de diesel de um lado e caixa de ferramentas do outro
      K.perfil(o, [-3.42, 0.72, -3.24, 1.03, -1.26, 1.03, -1.08, 0.72, -1.05, 0.74, -1.23, 1.06, -3.27, 1.06, -3.45, 0.74], s > 0 ? 0.8 : -1.13, s > 0 ? 1.13 : -0.8, 'x', F); folha(o, [s * 0.86, 0.3, -3.44, s * 1.12, 0.3, -3.44, s * 1.12, 0.74, -3.42, s * 0.86, 0.74, -3.42], 0x1f2020, 0, 0, -1);
      for (i = 0; i < 2; i++) barra(o, s * 1.06, 0.56 + i * 0.24, -0.95, s * 1.06, 0.56 + i * 0.24, s > 0 ? 0.25 : 1.3, 0.03, 0.06, 0x8b8f8c); for (i = 0; i < 2; i++) barra(o, s * 1.02, 0.5, -0.8 + i * 0.9, s * 1.02, 0.95, -0.8 + i * 0.9, 0.05, 0.05, F);
      cl(o, s * 0.95 - 0.18, 0.66, -3.78, s * 0.95 + 0.18, 0.84, -3.7, F, 63 - 16); frente(o, -3.784, -1, s * 0.95 - 0.16, 0.68, s * 0.95 + 0.03, 0.82, COR.lanterna); frente(o, -3.784, -1, s * 0.95 + 0.05, 0.68, s * 0.95 + 0.16, 0.82, 0xa8743a);
      barra(o, s * 0.2 + 0.5, 0.75, -3.86, s * 0.2 + 0.5, 2.62, -3.72, 0.04, 0.04, F);
    }
    cil(o, 0.8, 0.68, 0.35, 0.27, 0.27, 0.95, 9, 0x7a7f7d, 'z', 3); for (i = 0; i < 2; i++) cil(o, 0.8, 0.68, 0.5 + i * 0.6, 0.28, 0.28, 0.05, 9, F, 'z', 0); cl(o, -1.1, 0.45, 0.35, -0.65, 0.9, 1.3, A); folha(o, [-1.104, 0.5, 0.4, -1.104, 0.5, 1.25, -1.104, 0.85, 1.25, -1.104, 0.85, 0.4], 0x35556a, -1, 0, 0); cl(o, -1.13, 0.66, 0.78, -1.1, 0.7, 0.9, 0x7a7f7d);
    for (i = 0; i < 6; i++) fita(o, 0.3, 0.95 + i * 0.29, -3.86 + i * 0.024, 0.7, 0.95 + i * 0.29, -3.86 + i * 0.024, 0.04, F, 0, 0.3, -1);
    barra(o, -1.12, 0.6, -3.86, 1.12, 0.6, -3.86, 0.1, 0.12, F); cl(o, 0.02, 0.68, -3.78, 0.28, 0.8, -3.76, COR.brancoSujo, 32);
    // registro de saída: tubo, flange, volante
    cil(o, -0.35, 1.25, -3.98, 0.1, 0.1, 0.3, 8, 0x8e4a40, 'z', 1); cil(o, -0.35, 1.25, -3.99, 0.14, 0.14, 0.04, 8, 0x7a3f36, 'z', 3); cil(o, -0.35, 1.35, -3.9, 0.02, 0.02, 0.16, 4, COR.metal, 'y', 0); K.torno(o, 'y', 10, [[1.5, -0.35, -3.9, 0.13, 0.13, 0x8e4a40, 2], [1.53, -0.35, -3.9, 0.13, 0.13, 0x8e4a40, 2]], {});
    for (k = 0; k < 3; k++) folha(o, [-0.44 + k * 0.07, 1.14, -3.752, -0.4 + k * 0.07, 1.14, -3.752, -0.41 + k * 0.07, 1.0 - k * 0.03, -3.752, -0.43 + k * 0.07, 1.0 - k * 0.03, -3.752], 0x7d5a44, 0, 0, -1); // o que pingou
    galho(o, v ? [[-0.35, 1.23, -3.98, 0.07], [-0.4, 0.4, -4.4, 0.07], [-0.2, 0.07, -5.0, 0.07], [0.6, 0.07, -5.3, 0.07], [1.0, 0.07, -4.8, 0.07]] : [[1.16, 1.02, -3.2, 0.06], [1.17, 0.97, -1.5, 0.06], [1.16, 1.02, 0.8, 0.06]], 5, 0x4a5a52, { tampas: 3, corTampa: ESCURO });
  }, lata(0.12, 1.0), function () { return [['c', 0, 0.0, 1.12, 3.72, -1, 2.58, 'veiculo']]; });

  // Ônibus urbano de 10,4 m, com a porta da frente aberta: 0 largado, 1 queimado.
  reg('onibus', 2, function (o, v, L) {
    var A = v ? 0x5c4b41 : 0xb3a988, B = v ? 0x4a3d36 : 0x7d4438, G = v ? ESCURO : COR.vidro, W = [], i, s, z;
    for (i = 0; i < 8; i++) { z = -4.85 + i * 1.09; W.push([z, z + 0.99, v || i === 2 || i === 5 ? ESCURO : G]); }
    var D = { soleira: 0.4, arcos: [[3.42, 0.56, 1.02], [-2.9, 0.56, 1.02]], cinta: [[-5.2, 1.3], [5.2, 1.3]], teto: [[-5.2, 2.3], [5.2, 2.3]], larg: [[-5.2, 1.22], [5.2, 1.22]], recuo: 0.04, alto: 1.0, vidros: L ? [[-4.85, 3.8]] : W, vao: { lado: -1, z0: 4.12, z1: 5.02 }, semTopo: 1 };
    K.lata(o, A, B); casco(o, D, A, L);
    K.perfil(o, L ? [-1.2, 2.3, 1.2, 2.3, 1.1, 2.95, -1.1, 2.95] : [-1.2, 2.3, 1.2, 2.3, 1.2, 2.68, 1.02, 2.92, 0.5, 2.99, -0.5, 2.99, -1.02, 2.92, -1.2, 2.68], -5.2, 5.2, 'z', A, A, [false]);
    for (s = -1; s <= 1; s += 2) { folha(o, [s * 1.224, 0.98, -5.15, s * 1.224, 0.98, s > 0 ? 5.15 : 4.1, s * 1.226, 1.2, s > 0 ? 5.15 : 4.1, s * 1.226, 1.2, -5.15], B, s, 0, 0); } // faixa pintada
    if (v) cilRodas(); else { rodao(o, 1.08, 0.46, 3.42, 0.5, 0.28, L, 1); rodao(o, -1.08, 0.46, 3.42, 0.5, 0.28, L, 1); rodao(o, 1.08, 0.46, -2.9, 0.5, 0.28, L); rodao(o, -1.08, 0.46, -2.9, 0.5, 0.28, L); }
    function cilRodas() { for (var q = 0; q < 4; q++) cil(o, (q & 1 ? 1.06 : -1.06) - 0.1, 0.38, q & 2 ? 3.42 : -2.9, 0.3, 0.3, 0.2, L ? 6 : 9, COR.ferrugemEscura, 'x', q & 1 ? 2 : 1); }
    // o vão da porta: degraus, fundo escuro e as folhas dobradas
    lado(o, -0.6, -1, 4.12, 0.45, 5.02, 2.3, 0x1b1d1d); folha(o, [-1.22, 0.45, 4.12, -0.6, 0.45, 4.12, -0.6, 2.3, 4.12, -1.2, 2.3, 4.12], 0x26292a, 0, 0, 1); folha(o, [-1.22, 0.45, 5.02, -0.6, 0.45, 5.02, -0.6, 2.3, 5.02, -1.2, 2.3, 5.02], 0x26292a, 0, 0, -1); folha(o, [-1.22, 0.45, 4.12, -0.6, 0.45, 4.12, -0.6, 0.45, 5.02, -1.22, 0.45, 5.02], 0x4b4f4e, 0, 1, 0);
    if (L) { frente(o, 5.206, 1, -1.05, 1.35, 1.05, 2.4, G); frente(o, -5.206, -1, -0.95, 1.5, 0.95, 2.3, G); return; }
    cl(o, -0.92, 0.45, 4.12, -0.6, 0.78, 5.02, 0x4b4f4e, 2 + 4); if (!v) { em(o, -1.05, 0.45, 4.5, 0, 0.15, 0, function () { cl(o, -0.11, 0, -0.27, 0.11, 0.4, 0.27, 0x6a4a36, 63 - 8); lado(o, -0.112, -1, -0.2, 0, -0.15, 0.4, 0xa8842f); lado(o, -0.112, -1, 0.15, 0, 0.2, 0.4, 0xa8842f); }); } lado(o, -0.93, -1, 4.12, 0.73, 5.02, 0.78, 0xa8842f); barra(o, -0.95, 0.85, 4.2, -0.75, 1.9, 4.2, 0.035, 0.035, 0xa8842f);
    for (i = 0; i < 2; i++) { z = i ? 4.98 : 4.16; s = i ? -1 : 1; dupla(o, [-1.2, 0.5, z, -1.5, 0.5, z + s * 0.12, -1.5, 2.22, z + s * 0.12, -1.18, 2.22, z], A, 0, 0, s); folha(o, [-1.24, 1.2, z + s * 0.025, -1.46, 1.2, z + s * 0.115, -1.46, 2.1, z + s * 0.115, -1.22, 2.1, z + s * 0.022], COR.vidro, 0, 0, s); folha(o, [-1.24, 1.2, z - s * 0.0, -1.46, 1.2, z + s * 0.09, -1.46, 2.1, z + s * 0.09, -1.22, 2.1, z - s * 0.0], COR.vidro, 0, 0, -s); }
    // frente: para-brisa em duas folhas, itinerário, faróis e para-choque
    for (s = -1; s <= 1; s += 2) { moldura(o, [s * 0.02, 1.32, 5.206, s * 1.12, 1.32, 5.206, s * 1.08, 2.32, 5.206, s * 0.02, 2.32, 5.206], [0.06, 0.05], 0x33363a, v || s > 0 ? ESCURO : G, 0.0, 0, 0, 1); cil(o, s * 0.86, 0.82, 5.2, 0.13, 0.12, 0.03, 8, v || s > 0 ? ESCURO : COR.luz, 'z', 2); cl(o, s * 0.98 - 0.12, 0.75, -5.23, s * 0.98 + 0.12, 1.05, -5.2, v ? ESCURO : COR.lanterna, 63 - 16); barra(o, s * 1.12, 2.2, 5.15, s * 1.36, 2.25, 5.42, 0.035, 0.035, ESCURO); cl(o, s * 1.36 - 0.08, 1.8, 5.39, s * 1.36 + 0.08, 2.24, 5.45, ESCURO); }
    cl(o, -0.8, 2.38, 5.2, 0.8, 2.72, 5.24, 0x202223, 63 - 32); para(o, 5.2, 1, 1.22, 0.38, 0.64, 0x44484a); para(o, -5.2, -1, 1.22, 0.4, 0.64, 0x44484a); frente(o, 5.206, 1, -0.5, 0.72, 0.5, 0.95, ESCURO);
    moldura(o, [-0.95, 1.5, -5.206, 0.95, 1.5, -5.206, 0.95, 2.3, -5.206, -0.95, 2.3, -5.206], [0.04, 0.08], 0x33363a, G, -0.012, 0, 0, -1); /* para fora: para dentro, a chapa de trás tampava o vidro */ for (i = 0; i < 4; i++) frente(o, -5.208, -1, -0.8, 0.72 + i * 0.12, 0.8, 0.78 + i * 0.12, ESCURO);
    // chapas parafusadas da lateral, friso de alumínio, borracha entre as janelas, limpadores, placa e a volta das caixas de roda
    for (s = -1; s <= 1; s += 2) {
      var fim = s > 0 ? 5.15 : 4.1; function xl(y) { return s * (1.224 - 0.05 * (1.3 - y) / 0.9); }
      for (i = 0; i < 9; i++) { z = -4.86 + i * 1.09; if (Math.abs(z + 2.9) > 0.6 && Math.abs(z - 3.42) > 0.6 && z < fim) folha(o, [xl(0.42), 0.42, z - 0.006, xl(0.42), 0.42, z + 0.006, xl(0.97), 0.97, z + 0.006, xl(0.97), 0.97, z - 0.006], ESCURO, s, 0, 0); if (i < 8) folha(o, [s * 1.226, 1.3, z - 0.05, s * 1.226, 1.3, z, s * 1.188, 2.24, z, s * 1.188, 2.24, z - 0.05], v ? 0x2b2522 : 0x3a3d3e, s, 0.05, 0); }
      cl(o, s > 0 ? 1.215 : -1.24, 1.215, -5.15, s > 0 ? 1.24 : -1.215, 1.25, fim, v ? 0x3a302b : 0x8b8f8c, 63 - 48); cl(o, s > 0 ? 1.18 : -1.2, 0.47, -2.25, s > 0 ? 1.2 : -1.18, 0.515, 2.8, 0x33363a, 63 - 48);
      [3.42, -2.9].forEach(function (zr) { fita(o, xl(0.98) + s * 0.004, 1.03, zr - 0.42, xl(0.98) + s * 0.004, 1.03, zr + 0.42, 0.04, 0x33363a, s, 0, 0); });
      if (!v) { fita(o, s * 0.2, 1.38, 5.232, s * 0.75, 1.86, 5.232, 0.025, ESCURO, 0, 0, 1); cil(o, s * 0.86, 0.82, 5.2, 0.17, 0.16, 0.02, 10, 0x7a7f7d, 'z', 2); }
    }
    cl(o, -0.26, 0.45, 5.33, 0.26, 0.58, 5.34, COR.brancoSujo, 16); cl(o, -0.26, 0.47, -5.34, 0.26, 0.6, -5.33, COR.brancoSujo, 32); fita(o, 0, 0.7, -5.21, 0, 1.24, -5.21, 0.012, ESCURO, 0, 0, -1);
    for (i = 0; i < 2; i++) cl(o, -0.35, 2.98, -2.4 + i * 4.2, 0.35, 3.08, -1.7 + i * 4.2, A, 63 - 8);
    for (i = 0; i < 8; i++) for (s = -1; s <= 1; s += 2) { // vidro quebrado: cacos presos no caixilho; janela inteira: travessa do vidro de correr
      z = W[i][0]; if (W[i][2] === ESCURO && !v) { folha(o, [s * 1.224, 1.3, z, s * 1.224, 1.3, z + 0.5, s * 1.222, 1.52, z + 0.16, s * 1.215, 1.75, z], COR.vidroClaro, s, 0.1, 0); folha(o, [s * 1.224, 1.3, z + 0.6, s * 1.224, 1.3, z + 0.99, s * 1.215, 1.62, z + 0.99], COR.vidroClaro, s, 0.1, 0); }
      else if (!v) folha(o, [s * 1.226, 1.3, z + 0.48, s * 1.226, 1.3, z + 0.51, s * 1.192, 2.22, z + 0.51, s * 1.192, 2.22, z + 0.48], 0x55595a, s, 0.1, 0);
      else if (i % 2) folha(o, [s * 1.2, 2.24, z + 0.1, s * 1.2, 2.24, z + 0.9, s * 1.204, 2.62, z + 0.7, s * 1.204, 2.6, z + 0.25], 0x26211e, s, 0.1, 0); // fuligem
    }
    if (v) for (i = 0; i < 6; i++) { var a = i * 1.1, r = 1.7 + acaso(i) * 0.5; folha(o, [Math.cos(a) * r - 0.4, 0.012, Math.sin(a) * r * 2.6, Math.cos(a) * r, 0.013, Math.sin(a) * r * 2.6 - 0.5, Math.cos(a) * r + 0.5, 0.012, Math.sin(a) * r * 2.6 + 0.1, Math.cos(a) * r, 0.013, Math.sin(a) * r * 2.6 + 0.5], 0x23201d, 0, 1, 0); }
  }, function (v) { return v ? { tom: 0.16, escala: 0.8, umido: 0.6, corUmida: 0x2a2521, forcaUmida: 0.6, ferrugem: 0.5, oc: 0.6, forca: 0.75, chao: true } : lata(0.27, 0.9); }, function () {
    return [['c', 0, -0.54, 1.21, 4.66, -1, 2.98, 'veiculo'], ['c', 0.31, 4.62, 0.9, 0.5, -1, 2.98, 'veiculo'], ['c', 0, 5.12, 1.21, 0.1, -1, 2.98, 'veiculo'], ['c', -0.9, 4.57, 0.3, 0.45, -1, 0.45, 'veiculo']];
  });

  // Empilhadeira: 0 com os garfos no chão, 1 com um palete erguido.
  reg('empilhadeira', 2, function (o, v, L) {
    var C = v ? 0x8a5a2f : 0xa8842f, D = 0x33363a, s, i, h = v ? 1.1 : 0.05; K.lata(o, C);
    if (!L) { for (i = 0; i < 6; i++) folha(o, [-0.48 + i * 0.16, 0.44, -1.356, -0.4 + i * 0.16, 0.44, -1.356, -0.32 + i * 0.16, 0.58, -1.35, -0.4 + i * 0.16, 0.58, -1.35], 0xa8842f, 0, 0, -1); for (s = -1; s <= 1; s += 2) { cl(o, s * 0.525 - 0.004, 0.55, -0.85, s * 0.525 + 0.004, 0.86, -0.1, 0x7d5f22); cl(o, s > 0 ? 0.5 : -0.6, 0.3, -0.35, s > 0 ? 0.6 : -0.5, 0.34, 0.15, D); } } // contrapeso listrado, tampa do motor e estribo
    chanfradaOu(o, -0.52, 0.28, -1.2, 0.52, 0.95, 0.35, 0.07, C, L); K.perfil(o, [-1.35, 0.3, -1.1, 0.24, -1.1, 1.05, -1.3, 0.95], -0.5, 0.5, 'x', D);
    rodas4(o, 0.5, 0.26, 0.55, -0.9, 0.28, 0.2, L, C);
    for (s = -1; s <= 1; s += 2) {
      if (L) { fita(o, s * 0.46, 0.95, -0.95, s * 0.42, 2.1, -0.75, 0.07, D, s, 0, 0); fita(o, s * 0.46, 0.6, 0.38, s * 0.42, 2.1, 0.1, 0.07, D, s, 0, 0); fita(o, s * 0.3, 0.1, 0.78, s * 0.3, 2.0, 0.72, 0.12, D, s, 0, 0.6); dupla(o, [s * 0.28 - 0.06, h, 0.85, s * 0.28 + 0.06, h, 0.85, s * 0.28 + 0.05, h, 1.85, s * 0.28 - 0.05, h, 1.85], D, 0, 1, 0); continue; }
      barra(o, s * 0.46, 0.95, -0.95, s * 0.42, 2.1, -0.75, 0.06, 0.06, D); barra(o, s * 0.46, 0.6, 0.38, s * 0.42, 2.1, 0.1, 0.06, 0.06, D); barra(o, s * 0.3, 0.1, 0.78, s * 0.3, 2.0, 0.72, 0.1, 0.12, D); cl(o, s * 0.28 - 0.06, h, 0.82, s * 0.28 + 0.06, h + 0.55, 0.88, D); K.perfil(o, [0.84, h, 1.85, h, 1.85, h + 0.015, 0.84, h + 0.06], s * 0.28 - 0.055, s * 0.28 + 0.055, 'x', COR.metalEscuro); cil(o, s * 0.36, 0.72, 0.36, 0.07, 0.07, 0.04, 8, s > 0 ? COR.luz : ESCURO, 'z', 2);
    }
    if (L) dupla(o, [-0.44, 2.1, -0.8, 0.44, 2.1, -0.8, 0.44, 2.1, 0.12, -0.44, 2.1, 0.12], D, 0, 1, 0);
    else { for (i = 0; i < 5; i++) fita(o, -0.42, 2.11, -0.72 + i * 0.2, 0.42, 2.11, -0.72 + i * 0.2, 0.05, D, 0, 1, 0); fita(o, 0.42, 2.1, -0.78, 0.42, 2.1, 0.12, 0.07, D, 0, 1, 0); fita(o, -0.42, 2.1, -0.78, -0.42, 2.1, 0.12, 0.07, D, 0, 1, 0); barra(o, -0.36, h + 0.2, 0.84, 0.36, h + 0.2, 0.84, 0.05, 0.1, D); barra(o, -0.3, 1.95, 0.72, 0.3, 1.95, 0.72, 0.05, 0.08, D);
      chanfrada(o, -0.24, 0.95, -0.72, 0.24, 1.08, -0.25, 0.03, ESCURO); chanfrada(o, -0.22, 1.05, -0.82, 0.22, 1.45, -0.7, 0.03, ESCURO); barra(o, 0, 0.9, 0.25, 0, 1.2, 0.05, 0.04, 0.04, ESCURO); em(o, 0, 1.22, 0.04, 0.6, 0, 0, function () { K.torno(o, 'y', 7, [[0, 0, 0, 0.15, 0.15, ESCURO, 2], [0.025, 0, 0, 0.15, 0.15, ESCURO, 2]], {}); }); }
    if (v) em(o, 0, h + 0.06, 1.35, 0, 0.05, 0, function () { paleteEm(o, L); });
  }, lata(0.3, 0.4), function (v) { return [['c', 0, -0.4, 0.55, 0.95, -1, 1.1, 'veiculo'], ['c', 0, 0.72, 0.4, 0.14, -1, 2.0, 'veiculo'], ['c', 0, -0.35, 0.5, 0.5, 1.95, 2.12, 'veiculo']].concat(v ? [['c', 0, 1.35, 0.5, 0.6, 1.0, 1.3, 'madeira']] : []); });

  // ═══ Distrito Industrial ═════════════════════════════════════════════════════════════════
  function paleteEm(o, L) { // 1 × 1,2 × 0,14 m, tábuas ao longo de X
    var i; if (L) { cl(o, -0.5, 0.0, -0.6, 0.5, 0.14, 0.6, 0x7d6748, 63 - 8); return; }
    for (i = 0; i < 5; i++) cl(o, -0.5, 0.115, -0.6 + i * 0.26, 0.5, 0.14, -0.44 + i * 0.26, i % 2 ? 0x7d6748 : COR.madeira, 63 - 8); for (i = 0; i < 3; i++) cl(o, -0.5 + i * 0.45, 0.02, -0.6, -0.4 + i * 0.45, 0.115, 0.6, M2, 1 + 2 + 16 + 32); for (i = 0; i < 2; i++) cl(o, -0.5, 0, -0.6 + i * 1.1, 0.5, 0.022, -0.5 + i * 1.1, 0x7d6748, 63 - 8 - 4);
  }
  function paleteSimples(o) { var i; cl(o, -0.5, 0.105, -0.6, 0.5, 0.14, 0.6, 0x7d6748, 63); for (i = 0; i < 3; i++) cl(o, -0.5 + i * 0.45, 0, -0.59, -0.4 + i * 0.45, 0.105, 0.59, M2, 1 + 2 + 16 + 32); }
  reg('palete', 2, function (o, v, L) { if (v) { em(o, 0, 0.02, 0, 0, 0, 0, function () { paleteEm(o, L); }); em(o, 0.35, 0.14, 0.2, 0, 0.6, 0.16, function () { paleteEm(o, L); }); } else paleteEm(o, L); }, MADEIRA);
  reg('pilha-paletes', 2, function (o, v, L) {            // 0 pilha de oito; 1 de cinco, com um encostado
    var i, n = v ? 5 : 8; if (L) { cl(o, -0.52, 0, -0.62, 0.52, n * 0.145, 0.62, 0x6f5b40, 63 - 8); if (v) em(o, 0.72, 0.05, 0, 0, 0, 1.15, function () { cl(o, 0, 0, -0.6, 1.0, 0.12, 0.6, 0x7d6748, 63); }); return; }
    for (i = 0; i < n; i++) em(o, (acaso(i * 3 + v) - 0.5) * 0.08, i * 0.145, (acaso(i * 5) - 0.5) * 0.08, 0, (acaso(i * 7) - 0.5) * 0.14, 0, function () { paleteSimples(o); }); if (v) em(o, 1.0, 0.45, 0.05, 0, 0, 1.15 + PI, function () { em(o, 0, 0, 0, 0, 0, 0, function () { paleteEm(o, false); }); });
  }, MADEIRA, function (v) { return [['c', 0, 0, 0.54, 0.64, -1, v ? 0.72 : 1.16, 'madeira']].concat(v ? [['c', 0.95, 0.05, 0.22, 0.6, -1, 0.9, 'madeira']] : []); });

  function tambor(o, x, z, cor, L, tampaCor) {
    if (L) { cil(o, x, 0, z, 0.29, 0.29, 0.88, 6, cor, 'y', 2); return; }
    K.torno(o, 'y', 9, [[0, x, z, 0.285, 0.285, cor, 2], [0.29, x, z, 0.3, 0.3, cor, 2], [0.32, x, z, 0.284, 0.284, tampaCor || cor, 2], [0.6, x, z, 0.3, 0.3, cor, 2], [0.88, x, z, 0.288, 0.288, cor, 2]], { tampas: 2, suave: 0.8 });
  }
  // Tambores: 0 cinco num canto, um tombado e vazando; 1 quatro da CMC em cima do palete.
  reg('tambores', 2, function (o, v, L) {
    var C = [0x5f7786, 0x7a5a48, 0x6f7a4c, 0x8a5230], i;
    if (v) { paleteEm(o, L); em(o, 0, 0.14, 0, 0, 0, 0, function () { for (i = 0; i < 4; i++) tambor(o, i & 1 ? 0.27 : -0.27, i & 2 ? 0.31 : -0.31, 0x9a978c, L, 0x3f6276); }); return; }
    tambor(o, -0.55, -0.25, C[0], L); tambor(o, 0.08, -0.32, C[1], L); tambor(o, -0.25, 0.32, C[2], L); tambor(o, 0.72, -0.15, C[0], L);
    em(o, 0.45, 0.29, 0.75, 0, 0.5, -PI / 2, function () { em(o, 0, -0.4, 0, 0, 0, 0, function () { tambor(o, 0, 0, C[3], L); }); }); if (L) return;
    folha(o, [0.7, 0.012, 0.6, 1.25, 0.012, 0.3, 1.6, 0.012, 0.75, 1.3, 0.012, 1.2, 0.8, 0.012, 1.0], 0x2b2a1c, 0, 1, 0);
  }, function (v) { return { tom: 0.12, escala: 0.4, umido: 0.3, corUmida: COR.ferrugemEscura, forcaUmida: 0.55, ferrugem: v ? 0.32 : 0.44, oc: 0.28, forca: 0.65, chao: true }; }, function (v) { return v ? [['c', 0, 0, 0.56, 0.6, -1, 1.02, 'metal']] : [['c', 0.08, -0.25, 0.92, 0.32, -1, 0.88, 'metal'], ['o', -0.25, 0.32, 0.29, -1, 0.88, 'metal'], ['c', 0.45, 0.75, 0.44, 0.27, -1, 0.56, 'metal', { r: 0.5 }]]; });
  function manilha(o, x, y, z, rx, ry, L, cor) { // tubo de concreto de 1 m de boca e 2 m, ao longo de Z
    em(o, x, y, z, rx, ry, 0, function () {
      if (L) { cil(o, 0, 0, -1, 0.5, 0.5, 2, 6, cor, 'z', 3, PI / 6, 0x3a3834); return; }
      for (var i = 0, n = 9; i < n; i++) { var a = i * 2 * PI / n, b = a + 2 * PI / n, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), mx = Math.cos((a + b) / 2), my = Math.sin((a + b) / 2);
        folha(o, [ca * 0.5, sa * 0.5, -1, cb * 0.5, sb * 0.5, -1, cb * 0.5, sb * 0.5, 1, ca * 0.5, sa * 0.5, 1], cor, mx, my, 0); folha(o, [ca * 0.4, sa * 0.4, -1, cb * 0.4, sb * 0.4, -1, cb * 0.4, sb * 0.4, 1, ca * 0.4, sa * 0.4, 1], 0x6a675e, -mx, -my, 0);
        for (var s = -1; s <= 1; s += 2) folha(o, [ca * 0.5, sa * 0.5, s, cb * 0.5, sb * 0.5, s, cb * 0.4, sb * 0.4, s, ca * 0.4, sa * 0.4, s], 0xa39f92, 0, 0, s); }
    });
  }
  reg('tubos', 2, function (o, v, L) {                    // manilhas de 1 m de boca: 0 pilha de seis, 1 duas soltas e uma quebrada
    var C = [0x959186, 0x8a867b, 0x9c988c], i;
    if (v) { manilha(o, -0.75, 0.5, 0, 0, 0.12, L, C[0]); manilha(o, 0.7, 0.5, 0.3, 0, -0.5, L, C[1]); if (!L) for (i = 0; i < 4; i++) caco(o, 0.1 + i * 0.35, 0.09, 1.5 + (i % 2) * 0.3, 0.3, C[i % 3], i * 4); return; }
    var P = [[-1.02, 0.5], [0, 0.5], [1.02, 0.5], [-0.51, 1.37], [0.51, 1.37], [0, 2.24]]; for (i = 0; i < 6; i++) manilha(o, P[i][0], P[i][1], (acaso(i) - 0.5) * 0.16, 0, 0, L, C[i % 3]);
    if (!L) for (i = 0; i < 2; i++) { cl(o, i ? 1.45 : -1.6, 0, -0.7, i ? 1.6 : -1.45, 0.18, 0.7, M2, 63 - 8); }
  }, CONC, function (v) { return v ? [['c', -0.75, 0, 0.48, 1.0, -1, 0.98, 'concreto', { r: 0.12 }], ['c', 0.7, 0.3, 0.48, 1.0, -1, 0.98, 'concreto', { r: -0.5 }]] : [['c', 0, 0, 1.5, 1.05, -1, 0.98, 'concreto'], ['c', 0, 0, 1.0, 1.05, 0.9, 1.85, 'concreto'], ['c', 0, 0, 0.48, 1.05, 1.8, 2.72, 'concreto']]; });
  reg('bobina', 2, function (o, v, L) {                   // carretel de cabo, 1,6 m: 0 de pé (rola em X), 1 deitado, virou mesa
    function carretel() {
      var n = L ? 8 : 12, i, s;
      for (s = -1; s <= 1; s += 2) cil(o, s * 0.45 - 0.04, 0, 0, 0.8, 0.8, 0.08, n, s > 0 ? M3 : 0x86704f, 'x', 3, PI / n);
      cil(o, -0.41, 0, 0, L ? 0.55 : 0.52, L ? 0.55 : 0.52, 0.82, L ? 6 : 10, v ? M2 : 0x2c2e30, 'x', 0); if (L) return;
      for (s = -1; s <= 1; s += 2) { cil(o, s > 0 ? 0.49 : -0.5, 0, 0, 0.1, 0.1, 0.01, 7, ESCURO, 'x', s > 0 ? 2 : 1); for (i = 0; i < 3; i++) fita(o, s * 0.494, -0.72 * Math.cos(i * 1.05), -0.72 * Math.sin(i * 1.05), s * 0.494, 0.72 * Math.cos(i * 1.05), 0.72 * Math.sin(i * 1.05), 0.05, M2, s, 0, 0); }
      if (!v) { for (i = 0; i < 4; i++) K.torno(o, 'x', 9, [[-0.33 + i * 0.19, 0, 0, 0.56, 0.56, 0x3a3d40, 2], [-0.22 + i * 0.19, 0, 0, 0.56, 0.56, 0x3a3d40, 2]], { tampas: 0 }); }
    }
    if (v) em(o, 0, 0.49, 0, 0, 0, PI / 2, carretel); else { em(o, 0, 0.8, 0, 0.2, 0, 0, carretel); if (!L) { galho(o, [[0.2, 0.35, 0.4, 0.03], [0.25, 0.04, 0.9, 0.03], [0.6, 0.03, 1.3, 0.03], [1.1, 0.03, 1.1, 0.03]], 4, 0x2c2e30); cl(o, -0.5, 0, -0.42, 0.5, 0.1, -0.28, M2, 63 - 8); } }
  }, MADEIRA, function (v) { return v ? [['o', 0, 0, 0.78, -1, 0.98, 'madeira']] : [['c', 0, 0, 0.5, 0.7, -1, 1.58, 'madeira']]; });
  reg('sacos-cimento', 2, function (o, v, L) {            // 0 palete cheio, 1 pela metade, com sacos empedrados no chão
    var C = [0xa39d8c, 0x9a9484, 0xaca695], k, i, n = v ? 2 : 5; paleteEm(o, true);
    if (L) { cl(o, -0.5, 0.14, -0.58, 0.5, 0.14 + n * 0.14, 0.58, C[0], 63 - 8); return; }
    for (k = 0; k < n; k++) for (i = 0; i < 3; i++) if (!(v && k === 1 && i === 2)) em(o, 0, 0.14 + k * 0.14, -0.4 + i * 0.4, 0, (acaso(k * 3 + i) - 0.5) * 0.1 + (k % 2 ? 0 : PI), 0, function () { saco(o, 0.5, 0.145, 0.2, C[(k + i) % 3], false); });
    if (!v) dupla(o, [-0.53, 0.845, -0.61, 0.53, 0.845, -0.5, 0.56, 0.5, -0.66, -0.52, 0.42, -0.65], 0x7f8f96, 0, 0.4, -1); // resto da lona
    else { em(o, 0.95, 0, 0.35, 0, 0.7, 0, function () { saco(o, 0.32, 0.15, 0.22, C[1], false); }); em(o, 0.85, 0, -0.5, 0, 2.2, 0, function () { saco(o, 0.32, 0.15, 0.22, C[2], false); }); folha(o, [0.5, 0.012, 0.2, 1.3, 0.012, 0.0, 1.5, 0.013, 0.6, 1.0, 0.012, 0.95, 0.55, 0.012, 0.7], 0x8f8c82, 0, 1, 0); }
  }, PANO, function (v) { return [['c', 0, 0, 0.52, 0.62, -1, v ? 0.42 : 0.84, 'pedra']]; });
  reg('pilha-tijolos', 2, function (o, v, L) {            // 0 pilha de 1,2 × 0,9 × 1 m, 1 meio desmanchada
    var T = [0x9a5a3e, 0x8d5038, 0xa36648, 0x864b35], k, i, n = v ? 3 : 5;
    if (L) { cl(o, -0.6, 0, -0.44, 0.6, v ? 0.45 : 1.0, 0.44, T[0], 63 - 8); if (v) cl(o, -0.6, 0.45, -0.44, 0.0, 0.8, 0.44, T[1], 63 - 8); return; }
    cl(o, -0.57, 0.01, -0.41, 0.57, v ? 0.37 : 0.97, 0.41, 0x4a2c20, 1 + 2 + 16 + 32);
    for (k = 0; k < n; k++) for (i = 0; i < 3; i++) { var x1 = v && k === 2 ? [0.1, -0.2, 0.3][i] : 0.6; cl(o, -0.6, k * 0.2, -0.44 + i * 0.3, x1, k * 0.2 + 0.18, -0.16 + i * 0.3, T[(k * 2 + i) % 4], 1 + 2 + (i === 2 ? 16 : 0) + (i === 0 ? 32 : 0) + (k >= n - 2 ? 4 : 0)); }
    for (i = 0; i < (v ? 8 : 3); i++) em(o, v ? 0.75 + acaso(i) * 0.7 : 0.8 + i * 0.2, 0.05, (acaso(i * 3) - 0.5) * 1.3, 0, acaso(i * 7) * 3, i % 3 ? 0 : 0.5, function () { K.cx(o, 0, 0, 0, 0.28, 0.1, 0.14, T[i % 4]); });
  }, CONC, function (v) { return [['c', 0, 0, 0.6, 0.45, -1, v ? 0.5 : 0.98, 'pedra']]; });

  function ondas(o, x, n, z0, z1, y0, y1, cor, s, L, f) { // chapa trapezoidal no plano x, virada para s
    if (L) { lado(o, x, s, z0, y0, z1, y1, cor); return; }
    var p = (z1 - z0) / n, a = x - s * (f || 0.045), i;
    for (i = 0; i < n; i++) { var z = z0 + i * p; folha(o, [x, y0, z, x, y0, z + p * 0.4, x, y1, z + p * 0.4, x, y1, z], cor, s, 0, 0); folha(o, [x, y0, z + p * 0.4, a, y0, z + p * 0.5, a, y1, z + p * 0.5, x, y1, z + p * 0.4], cor, s, 0, 0.5); folha(o, [a, y0, z + p * 0.5, a, y0, z + p * 0.9, a, y1, z + p * 0.9, a, y1, z + p * 0.5], cor, s, 0, 0); folha(o, [a, y0, z + p * 0.9, x, y0, z + p, x, y1, z + p, a, y1, z + p * 0.9], cor, s, 0, -0.5); }
  }
  function conteinerEm(o, L, cor, esc, aberto) { // 2,44 × 6,06 × 2,6 m; portas em +Z
    var s, i, y0 = 0.16, y1 = 2.46, n = L ? 1 : 10;
    for (s = -1; s <= 1; s += 2) {
      ondas(o, s * 1.2, n, L ? -3.0 : -2.95, L ? 3.0 : 2.95, y0, y1, cor, s, L); if (L) { lado(o, s * 1.22, s, -3.03, 0, 3.03, 0.16, esc); lado(o, s * 1.22, s, -3.03, 2.46, 3.03, 2.6, esc); continue; }
      cl(o, s * 1.18 - 0.05, 0, -2.95, s * 1.18 + 0.05, 0.17, 2.95, esc, 4 + (s > 0 ? 1 : 2)); cl(o, s * 1.18 - 0.05, 2.45, -2.95, s * 1.18 + 0.05, 2.57, 2.95, esc, 4 + 8 + (s > 0 ? 1 : 2));
      for (i = -1; i <= 1; i += 2) { cl(o, s * 1.14 - 0.08, 0, i * 2.95 - 0.08, s * 1.14 + 0.08, 2.6, i * 2.95 + 0.08, esc, s > 0 ? 1 + 16 + 32 : 2 + 16 + 32); cl(o, s * 1.13 - 0.1, 2.48, i * 2.93 - 0.11, s * 1.13 + 0.1, 2.61, i * 2.93 + 0.11, 0x3c4043, 63 - 8); }
    }
    if (L) { frente(o, -3.0, -1, -1.2, 0, 1.2, 2.6, cor); folha(o, [-1.2, 2.58, -3.0, 1.2, 2.58, -3.0, 1.2, 2.58, 3.0, -1.2, 2.58, 3.0], cor, 0, 1, 0); if (!aberto) frente(o, 3.0, 1, -1.2, 0, 1.2, 2.6, cor); }
    else {
      em(o, 0, 0, 0, 0, PI / 2, 0, function () { ondas(o, 3.0, 4, -1.08, 1.08, y0, y1, cor, 1, false); }); cl(o, -1.1, 0, -3.02, 1.1, 0.16, -2.94, esc, 32); cl(o, -1.1, 2.46, -3.02, 1.1, 2.57, -2.94, esc, 32);
      for (i = 0; i < 6; i++) folha(o, [-1.17, i % 2 ? 2.55 : 2.575, -2.95 + i * 0.9833, 1.17, i % 2 ? 2.55 : 2.575, -2.95 + i * 0.9833, 1.17, 2.565, -2.95 + (i + 1) * 0.9833, -1.17, 2.565, -2.95 + (i + 1) * 0.9833], cor, 0, 1, 0);
      cl(o, -1.1, 2.44, 2.9, 1.1, 2.58, 3.02, esc, 16 + 8); cl(o, -1.1, 0, 2.9, 1.1, 0.16, 3.02, esc, 16 + 4);
      if (!aberto) for (s = -1; s <= 1; s += 2) { frente(o, 2.97, 1, s > 0 ? 0.01 : -1.08, 0.16, s > 0 ? 1.08 : -0.01, 2.44, cor); for (i = 0; i < 2; i++) { var x = s * (0.3 + i * 0.5); barra(o, x, 0.12, 3.02, x, 2.5, 3.02, 0.045, 0.045, COR.metal); cl(o, x - 0.02, 1.05, 3.03, x + 0.24, 1.1, 3.06, 0x6e7375, 16 + 4 + 8); } for (i = 0; i < 3; i++) frente(o, 2.973, 1, s > 0 ? 0.08 : -1.02, 0.5 + i * 0.68, s > 0 ? 1.02 : -0.08, 0.54 + i * 0.68, esc); }
    }
    if (!aberto) return;
    for (s = -1; s <= 1; s += 2) { lado(o, s * 1.14, -s, -2.94, 0.16, 2.94, 2.46, 0x6a665c); em(o, s * 1.16, 0, 3.0, 0, s * (s > 0 ? 1.9 : 1.25), 0, function () { var a = s > 0 ? -1.12 : 0, b = s > 0 ? 0 : 1.12; if (L) { dupla(o, [a, 0.16, 0, b, 0.16, 0, b, 2.44, 0, a, 2.44, 0], cor, 0, 0, 1); return; } cl(o, a, 0.16, -0.025, b, 2.44, 0.025, cor); barra(o, (a + b) / 2 - 0.25, 0.12, 0.05, (a + b) / 2 - 0.25, 2.5, 0.05, 0.045, 0.045, COR.metal); barra(o, (a + b) / 2 + 0.25, 0.12, 0.05, (a + b) / 2 + 0.25, 2.5, 0.05, 0.045, 0.045, COR.metal); }); }
    frente(o, -2.93, 1, -1.14, 0.16, 1.14, 2.46, 0x5a574e); folha(o, [-1.14, 0.17, -2.94, 1.14, 0.17, -2.94, 1.14, 0.17, 3.0, -1.14, 0.17, 3.0], 0x6b5538, 0, 1, 0); folha(o, [-1.14, 2.46, -2.94, 1.14, 2.46, -2.94, 1.14, 2.46, 2.94, -1.14, 2.46, 2.94], 0x4a4841, 0, -1, 0); if (L) return;
    for (i = 0; i < 9; i++) for (s = -1; s <= 1; s += 2) lado(o, s * 1.136, -s, -2.7 + i * 0.62, 0.17, -2.5 + i * 0.62, 2.44, 0x57534a); // a onda vista por dentro
    em(o, 0.45, 0.17, -2.1, 0, 0.1, 0, function () { cl(o, -0.5, 0, -0.45, 0.5, 0.7, 0.45, 0x9a7e58, 63 - 8); cl(o, -0.4, 0.7, -0.4, 0.3, 1.2, 0.3, 0x86704f, 63 - 8); }); em(o, -0.7, 0.17, -2.35, 0, 0, 0, function () { cl(o, -0.35, 0, -0.35, 0.35, 0.55, 0.45, 0xb9b6a8, 63 - 8); folha(o, [-0.35, 0.15, 0.453, 0.35, 0.15, 0.453, 0.35, 0.32, 0.453, -0.35, 0.32, 0.453], 0x3f6276, 0, 0, 1); });
  }
  var CONTS = [[0x4f6a78, 0x3a505c], [0x8a4a36, 0x64362a], [0xa39a80, 0x6f6a58], [0x6d7a5a, 0x4d5842]];
  var COR_CONT = lata(0.36, 0.5); COR_CONT.escala = 0.9;
  // Contêiner de 6 m: 0 azul, 1 ferrugem, 2 bege da CMC, 3 verde, de portas abertas (dá para entrar).
  reg('conteiner', 4, function (o, v, L) { conteinerEm(o, L, CONTS[v][0], CONTS[v][1], v === 3); }, COR_CONT, function (v) {
    return v === 3 ? [['c', -1.18, 0, 0.05, 3.0, -1, 2.6, 'metal'], ['c', 1.18, 0, 0.05, 3.0, -1, 2.6, 'metal'], ['c', 0, -2.98, 1.2, 0.05, -1, 2.6, 'metal'], ['c', 0, 0, 1.2, 3.02, -1, 0.17, 'metal'], ['c', 0, 0, 1.2, 3.02, 2.46, 2.6, 'metal'], ['c', 0.45, -2.1, 0.5, 0.45, 0, 0.87, 'madeira'], ['c', -0.7, -2.3, 0.35, 0.4, 0, 0.72, 'madeira']] : [['c', 0, 0, 1.22, 3.03, -1, 2.6, 'metal']];
  });
  reg('conteiner-pilha', 2, function (o, v, L) {          // dois empilhados, o de cima fora de esquadro
    conteinerEm(o, L, CONTS[v ? 2 : 1][0], CONTS[v ? 2 : 1][1], false); em(o, v ? 0.1 : -0.12, 2.61, v ? 0.35 : -0.2, 0, v ? -0.07 : 0.05, 0, function () { conteinerEm(o, L, CONTS[v ? 1 : 0][0], CONTS[v ? 1 : 0][1], false); });
  }, COR_CONT, function (v) { return [['c', 0, 0, 1.22, 3.03, -1, 2.6, 'metal'], ['c', v ? 0.1 : -0.12, v ? 0.35 : -0.2, 1.22, 3.03, 2.6, 5.2, 'metal', { r: v ? -0.07 : 0.05 }]]; });

  // Silo de 14 m: corpo ondulado, funil sobre pernas, passarela e escada em +Z. 0 cinza, 1 enferrujado.
  reg('silo', 2, function (o, v, L) {
    var C = v ? 0x8f8674 : 0x99a09c, D = 0x5f6563, n = L ? 9 : 14, R = 2.4, k, i, g = PI / n, H = L ? [2.6, 12.0] : [2.6, 4.2, 5.8, 7.4, 9.0, 10.6, 12.0];
    for (k = 0; k + 1 < H.length; k++) { saia(o, n, H[k], R, H[k + 1], R, k % 2 ? C : (v ? 0x958b78 : 0xa1a8a3), 1, 0, 0, 0, g); if (!L && k) { saia(o, n, H[k] - 0.05, R + 0.05, H[k] + 0.05, R + 0.05, D, 1, 0, 0, 0, g); } }
    saia(o, n, 12.0, R + 0.08, 13.5, 0.4, v ? 0x857b69 : 0x8d9491, 0.5, 1, 0, 0, g); cil(o, 0, 13.5, 0, 0.42, 0.42, 0.5, L ? 5 : 8, D, 'y', 2); saia(o, n, 2.6, R, 0.9, 0.35, D, 0.6, -1, 0, 0, g); if (!L) cil(o, 0, 0.55, 0, 0.35, 0.35, 0.36, 8, COR.metalEscuro, 'y', 1);
    for (i = 0; i < (L ? 4 : 6); i++) { var a = g + i * 2 * PI / (L ? 4 : 6) + (L ? 0.5 : 0), c = Math.cos(a), s = Math.sin(a); if (L) { fita(o, c * 2.25, 0, s * 2.25, c * 2.25, 2.7, s * 2.25, 0.24, D, c, 0, s); continue; } barra(o, c * 2.25, -0.3, s * 2.25, c * 2.25, 2.7, s * 2.25, 0.2, 0.2, D); cl(o, c * 2.25 - 0.25, -0.2, s * 2.25 - 0.25, c * 2.25 + 0.25, 0.14, s * 2.25 + 0.25, COR.concreto, 63 - 8); var b = a + PI / 3; fita(o, c * 2.25, 0.4, s * 2.25, Math.cos(b) * 2.25, 2.4, Math.sin(b) * 2.25, 0.07, D, Math.cos(a + PI / 6), 0, Math.sin(a + PI / 6)); }
    if (L) { fita(o, 0, 0.3, 2.62, 0, 12.6, 2.62, 0.34, D, 0, 0, 1); return; }
    for (i = -1; i <= 1; i += 2) barra(o, i * 0.22, 0, 2.6, i * 0.22, 12.7, 2.6, 0.04, 0.05, D); for (i = 0; i < 20; i++) fita(o, -0.22, 0.5 + i * 0.6, 2.6, 0.22, 0.5 + i * 0.6, 2.6, 0.035, D, 0, 0, 1);
    for (i = 0; i < 5; i++) { var y = 3.4 + i * 2.2; fita(o, -0.4, y, 2.55, -0.32, y, 3.1, 0.05, D, 1, 0, 0); fita(o, 0.4, y, 2.55, 0.32, y, 3.1, 0.05, D, 1, 0, 0); fita(o, -0.32, y, 3.1, 0.32, y, 3.1, 0.05, D, 0, 0, 1); }
    for (i = -1; i <= 1; i++) fita(o, i * 0.3, 3.4, i ? 3.1 : 3.14, i * 0.3, 12.2, i ? 3.1 : 3.14, 0.035, D, 0, 0, 1); // gaiola da escada
    galho(o, [[0, 13.9, 0, 0.11], [-1.2, 13.7, 0, 0.11], [-2.75, 12.0, 0, 0.11], [-2.75, 0.4, 0, 0.11]], 6, 0x7a7f7b, {});
  }, function (v) { return grande(v ? 0.48 : 0.3, 1.2); }, function () { var P = [['o', 0, 0, 2.42, 2.4, 13.6, 'metal'], ['o', 0, 0, 0.8, 0.55, 2.5, 'metal'], ['o', -2.75, 0, 0.12, -1, 13, 'metal'], ['c', 0, 2.62, 0.25, 0.06, -1, 12.7, 'metal']], i; for (i = 0; i < 6; i++) { var a = PI / 14 + i * PI / 3; P.push(['o', Math.cos(a) * 2.25, Math.sin(a) * 2.25, 0.18, -1, 2.7, 'metal']); } return P; }, 1);

  // Chaminé da usina: 36 m de tijolo, 3 m de base. Duas faixas brancas gastas perto da boca e cintas de ferro.
  reg('chamine', 1, function (o, v, L) {
    var n = L ? 8 : 12, g = PI / n, T = 0x8d5a44, U = 0x99654c, W = 0xada593, F = 0x3e302a, i;
    var H = L ? [[-0.5, 1.5, T], [3, 1.42, T], [24, 1.1, T], [27, 1.05, W], [30, 1.0, T], [33, 0.96, F], [35.2, 0.93, F]] : [[-0.5, 1.5, T], [1.2, 1.47, T], [6, 1.38, U], [12, 1.28, T], [18, 1.19, U], [24, 1.1, W], [25.5, 1.08, T], [27, 1.05, W], [28.5, 1.03, T], [31, 0.99, 0x6f4a3a], [33.4, 0.96, F], [35.2, 0.93, F]];
    if (!L) { saia(o, n, -0.5, 1.72, 2.4, 1.66, 0x86543f, 1, 0, 0, 0, g); saia(o, n, 2.4, 1.66, 2.6, 1.44, 0x9a9080, 0.5, 1, 0, 0, g); } else saia(o, n, -0.5, 1.72, 2.5, 1.62, T, 1, 0, 0, 0, g);
    for (i = 0; i + 1 < H.length; i++) saia(o, n, H[i][0], H[i][1], H[i + 1][0], H[i + 1][1], H[i][2], 1, 0, 0, 0, g);
    saia(o, n, 35.2, 0.93, 35.6, 1.12, F, 1, -0.3, 0, 0, g); saia(o, n, 35.6, 1.12, 36, 1.12, 0x332a26, 1, 0, 0, 0, g); disco(o, n, 0, 36, 0, 1.12, 0x120f0e, g); if (L) return;
    [4, 9, 15, 21, 30].forEach(function (y) { var r = 1.47 - (y - 1.2) * 0.0163 + 0.03; saia(o, n, y, r, y + 0.16, r, COR.ferrugemEscura, 1, 0, 0, 0, g); });
    var z0 = 1.8, z1 = 1.12; for (i = -1; i <= 1; i += 2) barra(o, i * 0.2, 2.6, z0 - 0.26, i * 0.2, 35.4, z1 + 0.06, 0.045, 0.05, COR.metalEscuro); for (i = 0; i < 16; i++) { var t = i / 16; fita(o, -0.2, 3.2 + i * 2, z0 - 0.26 + (z1 - z0 + 0.32) * t, 0.2, 3.2 + i * 2, z0 - 0.26 + (z1 - z0 + 0.32) * t, 0.05, COR.metalEscuro, 0, 0, 1); }
    // boca de limpeza na base, tijolos caídos
    cl(o, -0.45, 0, -1.78, 0.45, 1.3, -1.6, 0x33261f, 63 - 16); cl(o, -0.55, 1.3, -1.82, 0.55, 1.45, -1.55, 0x9a9080, 63 - 16); for (i = 0; i < 6; i++) caco(o, Math.cos(i * 1.7) * 2.1, 0.06, Math.sin(i * 1.7) * 2.1, 0.24, i % 2 ? T : U, i * 6);
  }, { tom: 0.16, escala: 1.6, umido: 1.6, corUmida: 0x4a4030, forcaUmida: 0.5, oc: 0.7, forca: 0.6, chao: true }, function () { return [['o', 0, 0, 1.68, -1, 2.5, 'pedra'], ['o', 0, 0, 1.4, 2, 36, 'pedra']]; }, 1);

  // Esteira transportadora: 16 m ao longo de Z, sobe de 0,95 m (+Z, com a moega) a 6,2 m (−Z). Dá para andar em cima.
  reg('esteira', 1, function (o, v, L) {
    var C = 0xa8842f, D = 0x5d5a4e, s, i, N = 8; function Y(z) { return 0.95 + (8 - z) / 16 * 5.25; }
    for (s = -1; s <= 1; s += 2) {
      if (L) { dupla(o, [s * 0.6, Y(8) - 0.12, 8, s * 0.6, Y(-8) - 0.12, -8, s * 0.6, Y(-8) + 0.06, -8, s * 0.6, Y(8) + 0.06, 8], C, s, 0, 0); dupla(o, [s * 0.6, Y(8) - 0.62, 8, s * 0.6, Y(-8) - 0.62, -8, s * 0.6, Y(-8) - 0.5, -8, s * 0.6, Y(8) - 0.5, 8], C, s, 0, 0); }
      else { barra(o, s * 0.6, Y(8), 8, s * 0.6, Y(-8), -8, 0.08, 0.14, C); barra(o, s * 0.6, Y(8) - 0.55, 8, s * 0.6, Y(-8) - 0.55, -8, 0.07, 0.08, C); }
      for (i = 0; i < (L ? 4 : N); i++) { var M = L ? 4 : N, z0 = 8 - 16 * i / M, z1 = 8 - 16 * (i + 1) / M; fita(o, s * 0.6, Y(z0) - (i % 2 ? 0.55 : 0), z0, s * 0.6, Y(z1) - (i % 2 ? 0 : 0.55), z1, L ? 0.08 : 0.06, C, s, 0, 0); if (!L) fita(o, s * 0.6, Y(z1), z1, s * 0.6, Y(z1) - 0.55, z1, 0.06, C, s, 0, 0); }
    }
    quad(o, [-0.5, Y(8) + 0.05, 8], [0.5, Y(8) + 0.05, 8], [0.5, Y(-8) + 0.05, -8], [-0.5, Y(-8) + 0.05, -8], 0x2e2f30, 0, 1, 0.3); quad(o, [-0.5, Y(8) - 0.2, 8], [0.5, Y(8) - 0.2, 8], [0.5, Y(-8) - 0.2, -8], [-0.5, Y(-8) - 0.2, -8], 0x26272a, 0, -1, -0.3);
    for (i = 0; i < 3; i++) { // cavaletes
      var z = 3.4 - i * 5, y = Y(z) - 0.55; for (s = -1; s <= 1; s += 2) if (L) fita(o, s * 0.6, y, z, s * (0.7 + y * 0.12), 0, z, 0.14, D, 0.4, 0, 1); else { barra(o, s * 0.6, y, z, s * (0.7 + y * 0.12), -0.2, z, 0.12, 0.12, D); cl(o, s * (0.7 + y * 0.12) - 0.2, -0.2, z - 0.2, s * (0.7 + y * 0.12) + 0.2, 0.12, z + 0.2, COR.concreto, 63 - 8); }
      if (!L) { fita(o, -0.7, 0.4, z, 0.65, y - 0.1, z, 0.07, D, 0, 0, 1); fita(o, 0.7, 0.4, z, -0.65, y - 0.1, z, 0.07, D, 0, 0, 1); }
    }
    K.perfil(o, [-0.55, 0.9, 0.55, 0.9, 1.0, 1.75, -1.0, 1.75], 6.6, 8.2, 'z', 0x77705c, null, [false, null, L ? 0x3a3632 : false, null]); // moega
    if (L) { cl(o, -0.55, 5.3, -8.6, 0.55, 6.7, -7.7, 0x77705c, 63 - 4); return; }
    quad(o, [-0.95, 1.7, 6.65], [0.95, 1.7, 6.65], [0.55, 1.1, 8.1], [-0.55, 1.1, 8.1], 0x3a3632, 0, 1, 0.3); for (s = -1; s <= 1; s += 2) quad(o, [s * 0.96, 1.73, 6.65], [s * 0.96, 1.73, 8.15], [s * 0.5, 1.0, 8.15], [s * 0.5, 1.0, 6.65], 0x57513f, -s, 0.4, 0); quad(o, [-0.96, 1.73, 8.15], [0.96, 1.73, 8.15], [0.5, 1.0, 8.15], [-0.5, 1.0, 8.15], 0x57513f, 0, 0, -1);
    for (s = -1; s <= 1; s += 2) cl(o, s * 0.55 - 0.06, -0.2, 7.9, s * 0.55 + 0.06, 0.95, 8.02, D, 63 - 12); cil(o, -0.56, Y(-8) - 0.08, -8, 0.18, 0.18, 1.12, 8, COR.metalEscuro, 'x', 3); cil(o, -0.56, Y(8) - 0.08, 8, 0.16, 0.16, 1.12, 8, COR.metalEscuro, 'x', 3);
    cl(o, -0.6, 5.2, -8.7, 0.6, 6.75, -8.62, 0x77705c); for (s = -1; s <= 1; s += 2) cl(o, s * 0.6 - 0.03, 5.2, -8.62, s * 0.6 + 0.03, 6.75, -7.7, 0x77705c); cl(o, 0.66, 5.75, -7.9, 1.15, 6.15, -7.35, 0x4f6a78); // calha e motor
    for (i = 0; i < 7; i++) { var zz = 5.5 - i * 1.9 - acaso(i); K.bolha(o, (acaso(i * 3) - 0.5) * 0.4, Y(zz) + 0.07, zz, 0.2 + acaso(i * 5) * 0.12, 0.1, 0.25, 5, 0x6b4a36, 0.3, i + 2); } // minério que ficou
    montinho(o, 0, 0, -8.6, 1.3, 0.8, 1.1, [0x6b4a36, 0x75523c, 0x5f4231], 5, false);
  }, lata(0.42, 0.8), function () {
    var P = [], i, z, y, s; for (i = 0; i < 5; i++) { var a = 8 - i * 3.2; y = 0.95 + i * 1.05 + 0.05; P.push(['c', 0, a - 1.6, 0.62, 1.6, i ? y - 0.65 : -1, y + 1.05, 'metal', { r: PI, s: 1.05 }]); }
    for (i = 0; i < 3; i++) { z = 3.4 - i * 5; y = 0.95 + (8 - z) / 16 * 5.25 - 0.55; for (s = -1; s <= 1; s += 2) P.push(['o', s * (0.65 + y * 0.06), z, 0.12, -1, y, 'metal']); }
    P.push(['c', 0, 7.4, 1.0, 0.1, 1, 1.75, 'metal'], ['c', 0, -8.2, 0.63, 0.5, 5.2, 6.75, 'metal'], ['o', 0, -8.6, 0.9, -1, 0.4, 'pedra']); return P;
  }, 1);

  // Tanque redondo de tratamento (ETA), 8 m, com passarela e raspador; escada em +Z. A água virou lodo.
  reg('tanque-eta', 1, function (o, v, L) {
    var n = L ? 12 : 20, g = PI / n, C = 0x969286, D = 0x6e7375, s, i;
    saia(o, n, -0.4, 4, 1.5, 4, C, 1, 0, 0, 0, g); saia(o, n, 1.5, 4, 1.5, 3.72, 0xa5a194, 0, 1, 0, 0, g); saia(o, n, 1.5, 3.72, 1.1, 3.72, 0x545a40, -1, 0, 0, 0, g); disco(o, n, 0, 1.12, 0, 3.72, 0x4a5a3c, g); if (!L) { saia(o, n, 0.4, 4.03, 0.52, 4.03, 0x7a766b, 1, 0, 0, 0, g); for (i = 0; i < 8; i++) { var a = i * 0.8, r = 1.2 + acaso(i) * 2.0, x = Math.cos(a) * r, z = Math.sin(a) * r, t = 0.3 + acaso(i * 3) * 0.4; folha(o, [x - t, 1.128, z, x, 1.128, z - t * 0.6, x + t * 1.2, 1.128, z + 0.1, x + 0.1, 1.128, z + t * 0.7], i % 2 ? 0x66703f : 0x3b4530, 0, 1, 0); } }
    cl(o, -0.5, 1.6, -4.1, 0.5, 1.72, 4.1, D, 63);
    for (s = -1; s <= 1; s += 2) {
      if (L) { fita(o, s * 0.48, 2.68, -4.1, s * 0.48, 2.68, 4.1, 0.08, 0xa8842f, s, 0, 0); for (i = 0; i < 3; i++) fita(o, s * 0.48, 1.7, -4 + i * 4, s * 0.48, 2.68, -4 + i * 4, 0.07, 0xa8842f, s, 0, 0); continue; }
      barra(o, s * 0.48, 2.7, -4.1, s * 0.48, 2.7, 4.1, 0.05, 0.05, 0xa8842f); fita(o, s * 0.48, 2.22, -4.1, s * 0.48, 2.22, 4.1, 0.04, 0xa8842f, s, 0, 0); for (i = 0; i < 7; i++) fita(o, s * 0.48, 1.7, -4.05 + i * 1.35, s * 0.48, 2.7, -4.05 + i * 1.35, 0.06, 0xa8842f, s, 0, 0);
      barra(o, s * 0.42, -0.2, 6.15, s * 0.42, 1.66, 4.1, 0.06, 0.16, D); barra(o, s * 0.42, 0.9, 6.1, s * 0.42, 2.7, 4.1, 0.04, 0.04, 0xa8842f); fita(o, s * 0.42, 0.05, 6.1, s * 0.42, 0.9, 6.1, 0.05, 0xa8842f, s, 0, 0);
    }
    if (L) { dupla(o, [-0.42, 0, 6, 0.42, 0, 6, 0.42, 1.66, 4.1, -0.42, 1.66, 4.1], D, 0, 1, 1); cil(o, 0, 1.72, 0, 0.3, 0.3, 0.6, 5, 0x4f6a78, 'y', 2); return; }
    for (i = 0; i < 6; i++) cl(o, -0.42, 0.2 + i * 0.25, 5.62 - i * 0.28, 0.42, 0.23 + i * 0.25, 5.88 - i * 0.28, D, 4 + 16 + 8);
    chanfrada(o, -0.26, 1.72, -0.35, 0.26, 2.0, 0.35, 0.03, 0x4a5052); cil(o, 0, 2.0, 0, 0.2, 0.2, 0.45, 8, 0x4f6a78, 'y', 2); cil(o, 0, 0.9, 0, 0.09, 0.09, 0.72, 6, FERR, 'y', 0); barra(o, 0, 1.18, 0, 2.6, 1.18, 2.4, 0.12, 0.1, FERR); barra(o, 0, 1.18, 0, -2.6, 1.18, -2.4, 0.12, 0.1, FERR);
    galho(o, [[3.6, -0.1, -3.4, 0.16], [3.6, 0.9, -3.4, 0.16], [3.0, 1.15, -2.8, 0.16]], 7, 0x4f6a78, { tampas: 0 }); 
  }, { tom: 0.14, escala: 1.0, umido: 0.7, corUmida: 0x4d5638, forcaUmida: 0.6, ferrugem: 0.16, oc: 0.6, forca: 0.65, chao: true }, function () {
    var P = [['o', 0, 0, 3.75, -1, 1.0, 'agua'], ['c', 0, 0, 0.5, 4.1, 1.5, 1.72, 'metal'], ['c', 0, 0, 0.27, 0.36, 1.7, 2.45, 'metal'], ['c', 0, 5.12, 0.42, 1.04, -1, 1.7, 'metal', { r: PI, s: 1.6 }], ['c', -0.48, 0, 0.04, 4.1, 1.7, 2.72, 'metal', { f: 1 }], ['c', 0.48, 0, 0.04, 4.1, 1.7, 2.72, 'metal', { f: 1 }], ['c', 0, -4.08, 0.5, 0.04, 1.7, 2.72, 'metal', { f: 1 }]], i;
    for (i = 0; i < 16; i++) { var a = (i + 0.5) * PI / 8; P.push(['c', Math.cos(a) * 3.83, Math.sin(a) * 3.83, 0.79, 0.15, -1, 1.5, 'concreto', { r: PI / 2 - a }]); } return P;
  }, 1);

  // Caixa-d'água industrial, 14 m: 0 taça de chapa, 1 tanque sobre quatro pernas.
  reg('caixa-elevada', 2, function (o, v, L) {
    var C = v ? 0x8d9491 : 0xa39e8e, D = v ? 0x5f6563 : 0x7d7a6e, n = L ? 8 : 14, g = PI / n, i, s, k;
    if (!v) {
      var P = L ? [[-0.3, 1.0], [1.0, 0.8], [8.4, 0.75], [10.4, 2.2], [13.2, 2.2], [13.9, 0.5]] : [[-0.3, 1.1], [0.35, 1.05], [0.9, 0.8], [4.4, 0.77], [8.2, 0.75], [9.2, 1.2], [10.5, 2.2], [11.9, 2.24], [13.2, 2.2], [13.9, 0.5]]; for (i = 0; i + 1 < P.length; i++) saia(o, n, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], i > P.length - 3 ? 0x8a8678 : C, 1, P[i + 1][1] < P[i][1] - 0.4 ? 1.5 : 0, 0, 0, g); disco(o, n, 0, 13.9, 0, 0.5, D, g);
      if (L) { fita(o, 0, 0.3, 0.9, 0, 8.4, 0.86, 0.3, D, 0, 0, 1); return; }
      saia(o, n, 10.42, 2.26, 10.56, 2.26, D, 1, 0, 0, 0, g); saia(o, n, 13.14, 2.26, 13.26, 2.26, D, 1, 0, 0, 0, g); for (s = -1; s <= 1; s += 2) { barra(o, s * 0.2, 0.2, 0.98, s * 0.2, 8.5, 0.95, 0.04, 0.05, D); barra(o, s * 0.2, 8.5, 0.95, s * 0.2, 10.5, 2.36, 0.04, 0.05, D); barra(o, s * 0.2, 10.5, 2.36, s * 0.2, 13.5, 2.36, 0.04, 0.05, D); }
      for (i = 0; i < 16; i++) fita(o, -0.2, 0.6 + i * 0.5, 0.97, 0.2, 0.6 + i * 0.5, 0.97, 0.03, D, 0, 0, 1); for (i = 0; i < 5; i++) { fita(o, -0.2, 10.8 + i * 0.5, 2.36, 0.2, 10.8 + i * 0.5, 2.36, 0.03, D, 0, 0, 1); }
      moldura(o, [-0.35, 0.36, -0.95, 0.35, 0.36, -0.95, 0.35, 1.9, -0.82, -0.35, 1.9, -0.82], [0.1, 0.05], D, 0x6a675c, 0.02, 0, 0, -1); for (i = 0; i < 8; i++) { var a = i * PI / 4, b = a + PI / 4; fita(o, Math.cos(a) * 1.9, 13.95, Math.sin(a) * 1.9, Math.cos(b) * 1.9, 13.95, Math.sin(b) * 1.9, 0.04, D, Math.cos(a), 0, Math.sin(a)); fita(o, Math.cos(a) * 1.9, 13.25, Math.sin(a) * 1.9, Math.cos(a) * 1.9, 13.95, Math.sin(a) * 1.9, 0.04, D, Math.cos(a), 0, Math.sin(a)); }
      return;
    }
    function px(y) { return 2.1 - y * 0.055; }
    for (i = 0; i < 4; i++) {
      var sx = i & 1 ? 1 : -1, sz = i & 2 ? 1 : -1, w = [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]][i], nx = (w[0] + w[2]) / 2, nz = (w[1] + w[3]) / 2;
      if (L) fita(o, sx * px(0), 0, sz * px(0), sx * px(9.6), 9.7, sz * px(9.6), 0.2, D, sx, 0, sz); else { barra(o, sx * px(-0.3), -0.3, sz * px(-0.3), sx * px(9.6), 9.7, sz * px(9.6), 0.18, 0.18, D); cl(o, sx * 2.1 - 0.3, -0.2, sz * 2.1 - 0.3, sx * 2.1 + 0.3, 0.16, sz * 2.1 + 0.3, COR.concreto, 63 - 8); }
      for (k = 0; k < 3; k++) { var y0 = 0.6 + k * 3, y1 = y0 + 3, p = px(y0), q = px(y1); if (!L) barra(o, w[0] * q, y1, w[1] * q, w[2] * q, y1, w[3] * q, 0.08, 0.08, D); fita(o, w[0] * p, y0, w[1] * p, w[2] * q, y1, w[3] * q, L ? 0.07 : 0.05, FERR, nx, 0, nz); if (!L) fita(o, w[2] * p, y0, w[3] * p, w[0] * q, y1, w[1] * q, 0.05, FERR, nx, 0, nz); }
    }
    saia(o, n, 9.0, 0.3, 9.9, 2.2, D, 0.5, -1, 0, 0, g); saia(o, n, 9.9, 2.2, 13.0, 2.2, C, 1, 0, 0, 0, g); saia(o, n, 13.0, 2.3, 14.0, 0.15, 0x7d837f, 0.4, 1, 0, 0, g); if (L) { cil(o, 0, 0, 0, 0.16, 0.16, 9.2, 4, D, 'y', 0); return; }
    for (k = 0; k < 2; k++) saia(o, n, 10.9 + k * 1.0, 2.23, 11.0 + k * 1.0, 2.23, D, 1, 0, 0, 0, g); cil(o, 0, -0.2, 0, 0.16, 0.16, 9.4, 7, 0x7a7f7b, 'y', 0); saia(o, n, 9.85, 2.2, 9.85, 2.85, 0x6e7375, 0, 1, 0, 0, g); saia(o, n, 9.8, 2.2, 9.8, 2.85, 0x55595a, 0, -1, 0, 0, g); // passarela
    for (i = 0; i < n; i++) { var a2 = g + i * 2 * PI / n, b2 = a2 + 2 * PI / n; fita(o, Math.cos(a2) * 2.82, 10.8, Math.sin(a2) * 2.82, Math.cos(b2) * 2.82, 10.8, Math.sin(b2) * 2.82, 0.05, D, Math.cos((a2 + b2) / 2), 0, Math.sin((a2 + b2) / 2)); if (i % 2) fita(o, Math.cos(a2) * 2.82, 9.85, Math.sin(a2) * 2.82, Math.cos(a2) * 2.82, 10.8, Math.sin(a2) * 2.82, 0.05, D, Math.cos(a2), 0, Math.sin(a2)); }
    for (s = -1; s <= 1; s += 2) barra(o, 1.2 + s * 0.2, 0, 2.2, 0.9 + s * 0.2, 9.9, 1.75, 0.04, 0.05, D); for (i = 0; i < 12; i++) { var h = 0.5 + i * 0.8, cx = 1.2 - 0.3 * h / 9.9, cz = 2.2 - 0.45 * h / 9.9; fita(o, cx - 0.2, h, cz, cx + 0.2, h, cz, 0.035, D, 0, 0, 1); }
  }, function (v) { return grande(v ? 0.42 : 0.24, 1.0); }, function (v) { return v ? [['o', -2.1, -2.1, 0.2, -1, 9.7, 'metal'], ['o', 2.1, -2.1, 0.2, -1, 9.7, 'metal'], ['o', -2.1, 2.1, 0.2, -1, 9.7, 'metal'], ['o', 2.1, 2.1, 0.2, -1, 9.7, 'metal'], ['o', 0, 0, 0.18, -1, 9.5, 'metal'], ['o', 0, 0, 2.3, 9.2, 13.8, 'metal']] : [['o', 0, 0, 1.02, -1, 0.6, 'metal'], ['o', 0, 0, 0.82, 0, 9, 'metal'], ['o', 0, 0, 2.24, 9.2, 13.8, 'metal']]; }, 1);

  function cubo(o, L, t, sem) { // fardo de lata prensada: cada face em quatro cacos fora de esquadro
    var B = [0x6e5a4e, 0x6b7276, 0x7a7468, 0x70594a][sem % 4], C = [B, 0x64503f, B, 0x7b7a74, 0x5f4a3c, B, [0x5f7078, 0x7f5147, 0x6c7053, 0x857650][sem % 4], 0x575350], f, i, j, h = t / 2; if (L) { K.cx(o, 0, h, 0, t, t, t, B, 63 - 8); return; }
    function am(a, b, c) { var k = Math.round((a + 2) * 7 + (b + 2) * 31 + (c + 2) * 101) + sem * 13, e = 0.13 * t; return [a * h + (acaso(k) - 0.5) * e, h + b * h * 0.98 + (b < 0 ? 0 : (acaso(k + 1) - 0.5) * e), c * h + (acaso(k + 2) - 0.5) * e]; }
    for (f = 0; f < 5; f++) for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) { var Q = [[i - 1, j - 1], [i, j - 1], [i, j], [i - 1, j]].map(function (q) { return f === 0 ? am(1, q[1], q[0]) : f === 1 ? am(-1, q[1], q[0]) : f === 2 ? am(q[0], 1, q[1]) : f === 3 ? am(q[0], q[1], 1) : am(q[0], q[1], -1); }), N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]][f], c = Math.floor(acaso(sem * 5 + f * 4 + i * 2 + j) * 8); folha(o, [].concat(Q[0], Q[1], Q[2]), C[c], N[0], N[1], N[2]); folha(o, [].concat(Q[0], Q[2], Q[3]), C[(c + (i ? 0 : 3)) % 8], N[0], N[1], N[2]); }
  }
  reg('sucata-prensada', 2, function (o, v, L) {          // fardos de 1 m: 0 três, 1 seis em pirâmide
    var P = v ? [[-1.1, 0, 0], [0, 0, 0.05], [1.1, 0, -0.05], [-0.55, 1, 0], [0.55, 1, 0.05], [0.0, 2, 0]] : [[-0.6, 0, 0], [0.55, 0, 0.12], [-0.1, 1, 0.05]]; P.forEach(function (p, i) { em(o, p[0], p[1], p[2], 0, (acaso(i * 3 + v) - 0.5) * 0.3, 0, function () { cubo(o, L, 1.0, i + v * 3 + 1); }); });
  }, { tom: 0.18, escala: 0.25, umido: 0.3, corUmida: COR.ferrugemEscura, forcaUmida: 0.5, ferrugem: 0.4, oc: 0.35, forca: 0.75, chao: true }, function (v) { return v ? [['c', 0, 0, 1.62, 0.52, -1, 1.0, 'metal'], ['c', 0, 0, 1.06, 0.52, 0.9, 2.0, 'metal'], ['c', 0, 0, 0.5, 0.5, 1.9, 3.0, 'metal']] : [['c', 0, 0.05, 1.1, 0.55, -1, 1.0, 'metal'], ['c', -0.1, 0.05, 0.5, 0.5, 0.9, 2.0, 'metal']]; });
  // Três carcaças empilhadas no ferro-velho.
  reg('pilha-carros', 2, function (o, v, L) {
    var C = v ? [0x7d6a4c, 0x5c6f78, 0x8a4f40] : [0x5f7786, 0x8d8672, 0x6f7a5a];
    [[0, -0.22, 0, 0, 0, 0], [0.12, 0.92, 0.2, 0.02, 0.09, 0.04], [-0.1, 2.02, -0.15, -0.05, v ? -0.35 : 0.3, -0.05]].forEach(function (p, i) { em(o, p[0], p[1], p[2], p[3], p[4], p[5], function () { carcaca(C[i], i); }); });
    function carcaca(cor, i) { // sem roda e com o teto amassado pelo peso
      var t = i < 2 ? 1.26 : 1.36; casco(o, { soleira: 0.28, cinta: [[-2.15, 0.84], [-1.46, 0.92], [0.94, 0.9], [2.12, 0.74]], teto: [[-1.47, 0], [-1.46, 0.92], [-0.9, t], [0.26, t + 0.03], [0.94, 0.9], [0.95, 0]], larg: [[-2.15, 0.76], [2.12, 0.74]].concat(L ? [] : [[-1.6, 0.86], [1.4, 0.86]]).sort(function (a, b) { return a[0] - b[0]; }), recuo: 0.17, vidros: L ? [[-1.3, 0.85, ESCURO]] : [[-1.3, -0.3, ESCURO], [-0.22, 0.85, ESCURO]], para: [[-1.45, -0.91, ESCURO], [0.27, 0.93, ESCURO]] }, cor, L);
      if (L) return; for (var s = -1; s <= 1; s += 2) for (var q = 0; q < 2; q++) { var z = q ? 1.32 : -1.3; folha(o, [s * 0.868, 0.27, z - 0.38, s * 0.868, 0.27, z + 0.38, s * 0.87, 0.55, z + 0.27, s * 0.87, 0.64, z, s * 0.87, 0.55, z - 0.27], ESCURO, s, 0, 0); } frente(o, 2.126, 1, -0.6, 0.45, 0.6, 0.68, ESCURO); frente(o, -2.156, -1, -0.62, 0.55, 0.62, 0.72, 0x3a2a26);
    }
  }, lata(0.5, 0.7), function () { return [['c', 0.02, 0.02, 0.92, 2.2, -1, 3.35, 'veiculo']]; });
  // Guindaste do ferro-velho, com eletroímã; a lança aponta para +Z.
  reg('guindaste-ima', 1, function (o, v, L) {
    var C = 0xa07a2c, D = 0x3a3c3b, s, i, a = [0, 2.0, 1.0], b = [0, 9.2, 8.2], N = 7;
    for (s = -1; s <= 1; s += 2) { K.perfil(o, L ? [-1.8, 0.1, 1.8, 0.1, 2.1, 0.9, -2.1, 0.9] : [-1.7, 0, 1.7, 0, 2.05, 0.3, 2.05, 0.6, 1.75, 0.9, -1.75, 0.9, -2.05, 0.6, -2.05, 0.3], s * 1.15 - 0.28, s * 1.15 + 0.28, 'x', 0x2f2e2c, D); if (!L) for (i = 0; i < 4; i++) cil(o, s * 1.44 - (s > 0 ? 0 : 0.03), 0.42, -1.35 + i * 0.9, 0.25, 0.25, 0.03, 7, 0x5a4a3a, 'x', s > 0 ? 2 : 1); }
    cl(o, -0.95, 0.5, -1.2, 0.95, 1.0, 1.2, D, L ? 16 + 32 : 63 - 8); if (!L) cil(o, 0, 1.0, 0, 0.8, 0.8, 0.2, 10, 0x4a4a46, 'y', 0);
    chanfradaOu(o, -1.2, 1.2, -2.6, 1.2, 2.7, 0.35, 0.08, C, L); cl(o, -1.25, 1.2, -3.0, 1.25, 2.3, -2.6, D, 63);
    K.perfil(o, [0.3, 1.2, 1.7, 1.2, 1.8, 2.1, 1.4, 3.1, 0.3, 3.1], -1.25, -0.3, 'x', C); if (!L) { moldura(o, [-1.2, 1.35, 1.71 + 0.02, -0.35, 1.35, 1.73, -0.35, 2.08, 1.81, -1.2, 2.08, 1.81], [0.08, 0.08], C, ESCURO, 0.01, 0, 0, 1); }
    quad(o, [-1.2, 2.15, 1.79], [-0.35, 2.15, 1.79], [-0.35, 3.02, 1.44], [-1.2, 3.02, 1.44], COR.vidro, 0, 0.4, 1); lado(o, -1.256, -1, 0.5, 1.9, 1.5, 2.95, COR.vidro);
    function viga(x, y, t) { var f = (0.45 - 0.25 * t); return [a[0] + x * f, a[1] + (b[1] - a[1]) * t + y * f * 0.75, a[2] + (b[2] - a[2]) * t - y * f * 0.7]; } // lança treliçada
    for (s = -1; s <= 1; s += 2) for (i = -1; i <= 1; i += 2) { var p = viga(s, i, 0), q = viga(s, i, 1); if (L) fita(o, p[0], p[1], p[2], q[0], q[1], q[2], 0.1, C, s, i * 0.4, 0); else barra(o, p[0], p[1], p[2], q[0], q[1], q[2], 0.09, 0.09, C); }
    for (i = 0; i < (L ? 0 : N); i++) { var t0 = i / N, t1 = (i + 1) / N; for (s = -1; s <= 1; s += 2) { p = viga(s, i % 2 ? 1 : -1, t0); q = viga(s, i % 2 ? -1 : 1, t1); fita(o, p[0], p[1], p[2], q[0], q[1], q[2], 0.05, C, s, 0, 0); p = viga(i % 2 ? 1 : -1, s, t0); q = viga(i % 2 ? -1 : 1, s, t1); fita(o, p[0], p[1], p[2], q[0], q[1], q[2], 0.05, C, 0, s * 0.7, -s * 0.7); } }
    for (s = -1; s <= 1; s += 2) { fita(o, s * 0.5, 2.7, -1.8, s * 0.5, 4.6, -1.4, 0.12, D, s, 0, 0); fita(o, s * 0.5, 2.7, -0.6, s * 0.5, 4.6, -1.4, 0.12, D, s, 0, 0); fita(o, s * 0.45, 4.6, -1.4, s * 0.15, 9.3, 8.1, 0.045, 0x2b2c2d, 0.3 * s, 1, -0.5); }
    fita(o, -0.06, 9.1, 8.3, -0.06, 4.4, 8.3, 0.04, 0x2b2c2d, 0.7, 0, 0.7); fita(o, 0.08, 9.1, 8.3, 0.08, 4.4, 8.3, 0.04, 0x2b2c2d, -0.7, 0, 0.7); if (!L) cil(o, -0.1, 9.2, 8.25, 0.28, 0.28, 0.2, 8, D, 'x', 3);
    cil(o, 0, 3.3, 8.3, 0.85, 0.8, 0.3, L ? 7 : 12, 0x4a4440, 'y', 3); cil(o, 0, 3.6, 8.3, 0.4, 0.3, 0.25, L ? 5 : 8, D, 'y', 2); for (i = 0; i < 3; i++) if (!L) fita(o, Math.cos(i * 2.1) * 0.6, 3.6, 8.3 + Math.sin(i * 2.1) * 0.6, 0, 4.45, 8.3, 0.05, D, Math.sin(i * 2.1), 0, -Math.cos(i * 2.1));
    if (!L) for (i = 0; i < 4; i++) em(o, Math.cos(i * 1.6) * 0.45, 3.18, 8.3 + Math.sin(i * 1.6) * 0.45, acaso(i) * 0.8, i * 1.3, acaso(i + 5), function () { K.cx(o, 0, 0, 0, 0.5, 0.12, 0.28, [0x7a5a48, 0x5f7786, FERR, 0x8a8478][i]); }); // o que ficou grudado
  }, lata(0.4, 0.9), function () { return [['c', 0, 0, 1.43, 2.05, -1, 1.1, 'metal'], ['c', 0, -1.1, 1.25, 1.9, 1.0, 2.7, 'metal'], ['c', -0.78, 1.0, 0.5, 0.8, 1.0, 3.1, 'metal'], ['o', 0, 8.3, 0.85, 3.05, 3.9, 'metal']]; });

  // Portão de correr de fábrica, vão de 6 m ao longo de X, aberto pela metade (passa-se de −3 a 0). O trilho segue até +6.
  reg('portao-correr', 1, function (o, v, L) {
    var C = 0x4f5f58, D = 0x3c4a45, s, i;
    for (s = -1; s <= 1; s += 2) { cl(o, s * 3.2 - 0.2, -0.3, -0.2, s * 3.2 + 0.2, 2.9, 0.2, 0x8d8a80, 63 - 8); if (!L) cl(o, s * 3.2 - 0.26, 2.9, -0.26, s * 3.2 + 0.26, 3.02, 0.26, 0x9f9b8e); }
    cl(o, -3.0, -0.05, -0.36, 6.3, 0.03, -0.26, COR.metalEscuro, L ? 4 : 63 - 8);
    em(o, 0, 0, -0.31, 0, 0, 0, function () {
      if (L) { dupla(o, [0, 0.12, 0, 6.2, 0.12, 0, 6.2, 1.3, 0, 0, 1.3, 0], C, 0, 0, 1); fita(o, 0, 2.5, 0, 6.2, 2.5, 0, 0.08, C, 0, 0, 1); for (i = 0; i < 6; i++) fita(o, i * 1.24, 1.3, 0, i * 1.24, 2.5, 0, 0.07, C, 0, 0, 1); return; }
      barra(o, 0, 0.14, 0, 6.2, 0.14, 0, 0.08, 0.1, C); barra(o, 0, 1.3, 0, 6.2, 1.3, 0, 0.06, 0.08, C); barra(o, 0, 2.5, 0, 6.2, 2.5, 0, 0.06, 0.08, C); for (i = 0; i < 3; i++) barra(o, i * 3.1, 0.1, 0, i * 3.1, 2.54, 0, 0.08, 0.08, C);
      em(o, 3.1, 0, 0, 0, PI / 2, 0, function () { ondas(o, 0.02, 12, -3.05, 3.05, 0.2, 1.27, D, 1, false, 0.04); ondas(o, -0.02, 1, -3.05, 3.05, 0.2, 1.27, D, -1, true); }); for (i = 0; i < 19; i++) if (i !== 6) fita(o, 0.33 * i + 0.13, 1.3, 0, 0.33 * i + 0.13 + (i === 5 ? 0.12 : 0), 2.72, i === 5 ? 0.1 : 0, 0.035, C, 0.3, 0, 1);
      for (i = 0; i < 2; i++) cil(o, 0.8 + i * 4.6, 0.09, -0.04, 0.09, 0.09, 0.08, 7, COR.metal, 'z', 3);
    });
    if (!L) { barra(o, 3.2, 2.75, -0.22, 3.2, 2.75, -0.42, 0.06, 0.06, COR.metal); chanfrada(o, 2.75, 0, 0.0 - 0.95, 3.2, 0.6, -0.5, 0.04, 0xa8842f); }
  }, lata(0.36, 0.6), function () { return [['c', -3.2, 0, 0.2, 0.2, -1, 3, 'concreto'], ['c', 3.2, 0, 0.2, 0.2, -1, 3, 'concreto'], ['c', 3.1, -0.31, 3.1, 0.06, -1, 1.3, 'metal'], ['c', 3.1, -0.31, 3.1, 0.06, 1.3, 2.7, 'metal', { f: 1 }]]; }, 1);
  // Cabine de força: alvenaria, portas de chapa com veneziana em +Z, buchas e tubos no teto. 1 = porta arrombada.
  reg('cabine-forca', 2, function (o, v, L) {
    var P = 0x9c978a, C = 0x5f6d68, i, s;
    cl(o, -1.3, -0.3, -1.05, 1.3, 0.12, 1.05, 0x86837a, 63 - 8); cl(o, -1.15, 0.12, -0.9, 1.15, 2.4, 0.9, P, 63 - 12); cl(o, -1.32, 2.4, -1.07, 1.32, 2.56, 1.07, 0x86837a, L ? 63 - 8 : 63);
    if (L) { frente(o, 0.905, 1, -0.8, 0.15, 0.8, 2.15, C); for (i = -1; i <= 1; i++) cil(o, i * 0.5, 2.56, -0.4, 0.08, 0.05, 0.4, 3, 0x6b4a3a, 'y', 0); return; }
    for (s = -1; s <= 1; s += 2) { if (v && s > 0) { frente(o, 0.904, 1, 0.02, 0.15, 0.8, 2.15, ESCURO); em(o, 0.82, 0, 0.92, 0, 1.9 - PI, 0, function () { cl(o, 0, 0.15, -0.02, 0.78, 2.15, 0.02, C); for (i = 0; i < 4; i++) { frente(o, 0.024, 1, 0.12, 1.4 + i * 0.13, 0.66, 1.46 + i * 0.13, 0x44504c); frente(o, -0.024, -1, 0.12, 1.4 + i * 0.13, 0.66, 1.46 + i * 0.13, 0x44504c); } }); for (i = 0; i < 3; i++) galho(o, [[0.25 + i * 0.12, 1.3, 0.9, 0.015], [0.3 + i * 0.1, 0.8, 1.05, 0.015], [0.2 + i * 0.2, 0.3, 0.98, 0.015]], 3, [0x8e4a40, 0x26272a, 0x3f6276][i]); continue; }
      moldura(o, [s * 0.02, 0.15, 0.93, s * 0.8, 0.15, 0.93, s * 0.8, 2.15, 0.93, s * 0.02, 2.15, 0.93], [0.08, 0.04], C, C, 0.02, 0, 0, 1); for (i = 0; i < 5; i++) folha(o, [s * 0.12, 1.45 + i * 0.11, 0.912, s * 0.7, 1.45 + i * 0.11, 0.912, s * 0.7, 1.52 + i * 0.11, 0.945, s * 0.12, 1.52 + i * 0.11, 0.945], 0x44504c, 0, -0.6, 1); cl(o, s > 0 ? 0.08 : -0.14, 0.95, 0.93, s > 0 ? 0.14 : -0.08, 1.15, 0.97, COR.metalEscuro, 63 - 32); }
    for (s = -1; s <= 1; s += 2) { frente2(s); }
    function frente2(q) { for (var k = 0; k < 4; k++) folha(o, [q * 1.152, 1.7 + k * 0.12, -0.5, q * 1.152, 1.7 + k * 0.12, 0.4, q * 1.18, 1.77 + k * 0.12, 0.4, q * 1.18, 1.77 + k * 0.12, -0.5], 0x44504c, q, -0.6, 0); }
    for (i = -1; i <= 1; i++) K.torno(o, 'y', 6, [[2.56, i * 0.5, -0.4, 0.1, 0.1, 0x6b4a3a, 2], [2.66, i * 0.5, -0.4, 0.06, 0.06, 0x6b4a3a, 2], [2.76, i * 0.5, -0.4, 0.09, 0.09, 0x6b4a3a, 2], [2.98, i * 0.5, -0.4, 0.03, 0.03, 0x6b4a3a, 2]], { tampas: 2 });
    galho(o, [[1.24, 0.1, -0.6, 0.05], [1.24, 2.35, -0.6, 0.05]], 5, COR.metalEscuro); galho(o, [[1.24, 0.1, -0.4, 0.05], [1.24, 2.35, -0.4, 0.05]], 5, COR.metalEscuro);
  }, { tom: 0.13, escala: 0.8, umido: 0.8, forcaUmida: 0.6, ferrugem: 0.14, oc: 0.5, forca: 0.7, chao: true }, function () { return [['c', 0, 0, 1.18, 0.93, -1, 2.56, 'parede']]; }, 1);

  // ── cercas (45-cenario.js, `porCerca`) ───────────────────────────────────────────────────
  // Poste do alambrado: concreto, 2,4 m, com o braço do arame farpado inclinado para +Z. A malha é de 51-letreiros.js.
  reg('poste-tela', 1, function (o, v, L) {
    var C = 0x99958a; if (L) { fita(o, 0, -0.4, 0, 0, 2.45, 0, 0.11, C, 0, 0, 1); fita(o, 0, -0.4, 0, 0, 2.45, 0, 0.11, C, 1, 0, 0); fita(o, 0, 2.45, 0, 0, 2.86, 0.4, 0.1, C, 1, 0, 0); return; }
    K.perfil(o, [-0.065, -0.05, 0.065, -0.05, 0.05, 0.05, -0.05, 0.05], -0.4, 2.45, 'y', C, C, null, 0); K.perfil(o, [-0.05, 2.38, 0.05, 2.45, 0.42, 2.84, 0.36, 2.89], -0.04, 0.04, 'x', C);
  }, CONC, null, 1);
  // Lance de 4 m de muro de fábrica, 2,6 m: 0 inteiro, 1 com o reboco caído, 2 com o alto quebrado, 3 no chão (dá para passar).
  K.feitoDe(5.5, [0x9b9587, 0x8d877a]);
  reg('muro-alto', 4, function (o, v, L) {
    var C = 0x9b9587, D = 0x86806f, B = 0x8d877a, i, k, s;
    cl(o, -2.13, -0.6, -0.13, -1.87, v === 3 ? 1.6 : 2.68, 0.13, D, 63 - 8);
    if (v === 3) { cl(o, -1.87, -0.6, -0.08, -0.9, 0.95, 0.08, C, 63 - 8); cl(o, 1.35, -0.6, -0.08, 2.0, 1.3, 0.08, C, 63 - 8); cl(o, -0.9, -0.6, -0.08, 1.35, 0.3, 0.08, B, 4 + 16 + 32); if (L) { cl(o, -0.7, 0, 0.1, 1.1, 0.2, 0.9, B, 63 - 8 - 32); return; } for (i = 0; i < 9; i++) caco(o, -0.8 + (i % 5) * 0.5, 0.1, (i % 2 ? 0.5 : -0.45) + acaso(i) * 0.4, 0.34, i % 3 ? B : C, i * 3 + 1); cl(o, -0.9, 0.3, -0.07, -0.5, 0.5, 0.07, B, 63 - 8); cl(o, 0.95, 0.3, -0.07, 1.35, 0.7, 0.07, B, 63 - 8); return; }
    if (v === 2) { cl(o, -1.87, -0.6, -0.08, -0.7, 2.55, 0.08, C, 63 - 8); cl(o, -0.7, -0.6, -0.08, 0.9, 1.7, 0.08, C, 4 + 16 + 32); cl(o, 0.9, -0.6, -0.08, 2.0, 2.55, 0.08, C, 63 - 8); if (!L) { cl(o, -0.7, 1.7, -0.07, -0.3, 2.1, 0.07, B, 63 - 8); cl(o, 0.5, 1.7, -0.07, 0.9, 1.9, 0.07, B, 63 - 8); for (i = 0; i < 4; i++) caco(o, -0.4 + i * 0.4, 0.1, i % 2 ? 0.45 : -0.5, 0.34, B, i * 3); } }
    else cl(o, -1.87, -0.6, -0.08, 2.0, 2.55, 0.08, C, 63 - 8 - 2);
    if (L) return;
    if (v < 2) cl(o, -1.87, 2.55, -0.12, 2.0, 2.62, 0.12, D, 63 - 2); else { cl(o, -1.87, 2.55, -0.12, -0.75, 2.62, 0.12, D); cl(o, 0.95, 2.55, -0.12, 2.0, 2.62, 0.12, D); }
    if (v) for (s = -1; s <= 1; s += 2) for (k = 0; k < 4; k++) for (i = 0; i < 3 - (k > 1 ? 1 : 0); i++) { var x = (v === 1 ? 0.3 : -0.5) + i * 0.41 + (k % 2) * 0.2 - (s > 0 ? 0.8 : 0), y = 0.5 + k * 0.2 + (s > 0 ? 0.6 : 0); if (v === 2 && y > 1.5) continue; folha(o, [x, y, s * 0.083, x + 0.385, y, s * 0.083, x + 0.385, y + 0.18, s * 0.083, x, y + 0.18, s * 0.083], (i + k) % 3 ? 0x7d776a : 0x8a5a45, 0, 0, s); } // bloco à mostra
    for (i = 0; i < 3; i++) for (s = -1; s <= 1; s += 2) { x = -1.5 + i * 1.3 + acaso(i * 3 + s) * 0.5; if (v === 2 && x > -0.75 && x < 0.95) continue; folha(o, [x, 2.55, s * 0.0815, x + 0.22, 2.55, s * 0.0815, x + 0.14, 1.5 + acaso(i) * 0.5, s * 0.0815, x + 0.06, 1.4 + acaso(i + 2) * 0.4, s * 0.0815], 0x7a7464, 0, 0, s); } // escorrido da pingadeira
  }, { tom: 0.14, escala: 1.1, umido: 0.9, corUmida: 0x4f523a, forcaUmida: 0.65, oc: 0.4, forca: 0.6, chao: true }, null, 1);
})();
