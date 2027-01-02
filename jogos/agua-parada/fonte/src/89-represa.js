// Capítulo 6 · as duas obras da serra, desenhadas: a barragem (parede, crista, três comportas, escada, tubulões, a multidão
// parada no lago) e a Galeria 9 (boca, escoramento, trilho, câmara com a fonte). O relevo delas é de 13-serra.js.
//
//   Represa.comporta(i, v)   comporta 0..2 aberta de 0 a 1: a chapa sobe e a água desce pela calha
//   Represa.vazia(sim)       depois do final das comportas: o lago some, a multidão também, as chapas ficam no alto
//   Represa.lacrar(sim)      depois do final do lacre: entulho na boca da mina, e ninguém passa
//   Represa.descarga         0..1, quanta água está descendo (o som e a névoa seguem isso)
var Represa = (function () {
  var S = Serra, M = S.mina, CR = S.CRISTA, X0 = S.X0, X1 = S.X1, PE = S.PE, PI = Math.PI, K, cl, folha, barra, cil;
  var V0 = -94, V1 = -66, VAOS = [-88.5, -80, -71.5], ZC = -875.4;                    // o vertedor: três vãos de 6 m, a chapa no plano ZC
  var CO = 0x9b978b, CL = 0xaca898, CE = 0x7f7c73, ACO = 0x5f6663, FE = 0x6b4a35, OX = 0x84503a, AM = 0xb9952f, ROCHA = [0x5d544a, 0x665c50, 0x544c44, 0x6f6455];
  var R = { obra: null, chapas: null, agua: null, gente: null, mina: null, aberta: [0, 0, 0], vazia: false, lacre: false, formas: [], q: '', partes: {}, nevoa: 0, m4: null, som: 0 };
  // o perfil da calha: [z, y], da soleira ao poço
  var CALHA = [[-884, 45.6], [-875, 45.6], [-873, 44.9], [-870.6, 42.2], [-868, 37.6], [-865.4, 32], [-862.6, 27.6], [-859.6, 25.2], [-856, 24.2], [-852, 23.6]];
  function acaso(n) { return K.acaso(n); }
  function pe(x, z) { return Mundo.terreno(x, z); }

  function vao(p, c, e) { return Math.max(p[c + e], p[c + 3 + e], p[c + 6 + e]) - Math.min(p[c + e], p[c + 3 + e], p[c + 6 + e]); }
  /** Obra → malha com o atributo `face` (metros ao longo da superfície; z: 1 parede, 0 chão, −1 rocha, −2 o piso dela), que o material do túnel suja. */
  function esticar(o, rocha) {
    var n = o.p.length / 3, uv = new Float32Array(n * 3), i, k, j;
    for (i = 0; i < n; i += 3) { var nx = 0, ny = 0, nz = 0, c = i * 3, deitada = /* viga ao longo de X: o veio vai com ela */ o.c[c + 1] > o.c[c] * 0.55 && o.c[c + 1] < o.c[c] * 0.8 && o.c[c + 2] < o.c[c] * 0.45 && vao(o.p, c, 0) > vao(o.p, c, 1) * 1.2 && vao(o.p, c, 0) > vao(o.p, c, 2); for (k = 0; k < 3; k++) { j = (i + k) * 3; nx += Math.abs(o.n[j]); ny += Math.abs(o.n[j + 1]); nz += Math.abs(o.n[j + 2]); }
      for (k = 0; k < 3; k++) { j = (i + k) * 3; var x = o.p[j], y = o.p[j + 1], z = o.p[j + 2], chao = ny > nx + nz; uv[j] = nx > nz && !chao ? z : x; uv[j + 1] = chao ? z : y; uv[j + 2] = i >= rocha ? (chao && o.n[j + 1] > 0 ? -2 : -1) : chao ? 0 : 1; if (deitada) { uv[j] = chao ? z : y; uv[j + 1] = x; } } }
    return uv;
  }
  function malha(o, nome, rocha, mat) {
    var g = new THREE.BufferGeometry(), a = { position: o.p, normal: o.n, color: o.c, face: esticar(o, rocha === undefined ? 1e9 : rocha) };
    for (var k in a) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a[k]), 3));
    g.computeBoundingSphere(); var m = new THREE.Mesh(g, mat || R.mat); m.name = nome; m.matrixAutoUpdate = false; m.userData.semSombra = true; m.visible = false; Palco.cena.add(m); R.partes[nome] = o.p.length / 9; return m;
  }
  function corpo(x0, x1, y0, y1, z0, z1, tipo, sobe, rumo) { return Colisao.inserirCaixa({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, lx: rumo ? (z1 - z0) / 2 : (x1 - x0) / 2, lz: rumo ? (x1 - x0) / 2 : (z1 - z0) / 2, y: y0, altura: y1 - y0, sobe: sobe || 0, rumo: rumo || 0, tipo: tipo || 'pedra' }); }

  // ── a barragem ────────────────────────────────────────────────────────────────────────────────
  function face(y) { return -876 + Math.max(0, 50.4 - y) * 0.3; }                      // o paramento de baixo é inclinado
  function parede(o) {
    var x, b, i, y, faixas, nx = 0, base, A = X0 - 8, Z = X1 + 8; o.variacao = 0.025;
    for (x = A; x < Z; x = b) {
      b = x < V0 ? Math.min(V0, x + 9.4) : x < V1 ? V1 : Math.min(Z, x + 9.4); nx++;
      if (x >= V0 && x < V1) continue;
      base = Math.min(pe(x, -867), pe(b, -867), pe((x + b) / 2, -871)) - 1.2; base = Math.min(base, 49);
      folha(o, [x, 44, -884, b, 44, -884, b, CR, -884, x, CR, -884], CE, 0, 0, -1);
      folha(o, [x, CR, -884, b, CR, -884, b, CR, -876, x, CR, -876], nx % 2 ? 0x8a867b : 0x918d81, 0, 1, 0);
      folha(o, [x, 50.4, -876, b, 50.4, -876, b, CR, -876, x, CR, -876], CL, 0, 0, 1);
      faixas = Math.max(1, Math.round((50.4 - base) / 6));
      for (i = 0; i < faixas; i++) { var ya = 50.4 - (50.4 - base) * (i + 1) / faixas, yb = 50.4 - (50.4 - base) * i / faixas; folha(o, [x, ya, face(ya), b, ya, face(ya), b, yb, face(yb), x, yb, face(yb)], (i + nx) % 2 ? CO : 0x948f83, 0, 0.3, 1); }
      folha(o, [x - 0.07, base, face(base) + 0.02, x + 0.07, base, face(base) + 0.02, x + 0.07, 50.3, -875.95, x - 0.07, 50.3, -875.95], 0x5a574f, 0, 0.3, 1); // a junta entre os blocos
      for (i = 1; i < 3; i++) { y = 50.4 - i * 6.6; if (y > base + 3 && nx % 2) cil(o, (x + b) / 2, y, face(y) - 0.1, 0.16, 0.16, 0.7, 7, 0x4d4b45, 'z', 2); } // os drenos
    }
    cl(o, A, CR - 0.42, -876, V0, CR, -875.62, CL, 63 - 32); cl(o, V1, CR - 0.42, -876, Z, CR, -875.62, CL, 63 - 32);
    // letreiro apagado no paramento
    var N = [0, 0.29, 0.95], P = function (u, v, h) { return [-41 + u, v, face(v) + 0.03 + h]; }; K.palavra(o, P, 'CORISCO', 0, 46.2, 3.1, 0.42, 0x6f7a78, 0, N, 0); K.palavra(o, P, 'CMC - ENERGIA E AGUA', 0, 42.6, 0.85, 0.12, 0x6f7a78, 0, N, 0);
  }
  function crista(o) {
    var i, x, z, s, A = X0 - 1, Z = X1 + 1; o.variacao = 0.03;
    for (x = A; x < Z - 0.1; x += (Z - A) / 20) { var b = x + (Z - A) / 20; cl(o, x + 0.02, CR, -884, b - 0.02, CR + 0.86, -883.68, CO, 63 - 8); cl(o, x, CR + 0.86, -884.08, b, CR + 1.0, -883.6, CL, 63 - 1 - 2); } // mureta do lado do lago
    for (x = A; x <= Z; x += 3.367) { if (x > -170.6 && x < -161.6) continue; cl(o, x - 0.07, CR, -876.2, x + 0.07, CR + 1.02, -876.06, 0x74706a, 63 - 8 - 32); }
    [[A, -170.4], [-161.8, V0 - 0.2], [V1 + 0.2, Z]].forEach(function (q) { barra(o, q[0], CR + 1.04, -876.13, q[1], CR + 1.04, -876.13, 0.09, 0.07, ACO); barra(o, q[0], CR + 0.55, -876.13, q[1], CR + 0.55, -876.13, 0.05, 0.05, ACO); });
    cl(o, A, CR, -877, V0, CR + 0.12, -876.7, CL, 63 - 8 - 32); cl(o, V1, CR, -877, Z, CR + 0.12, -876.7, CL, 63 - 8 - 32);
    for (i = 0; i < 2; i++) folha(o, [A, CR + 0.012, -882.9 + i * 4.6, Z, CR + 0.012, -882.9 + i * 4.6, Z, CR + 0.012, -882.78 + i * 4.6, A, CR + 0.012, -882.78 + i * 4.6], 0x5a4a3c, 0, 1, 0); // o trilho do pórtico
    for (i = 0; i < 9; i++) { x = -176 + i * 24; if (x > V0 && x < V1) x += 0.5; barra(o, x, CR, -883.45, x, CR + 5.2, -883.45, 0.13, 0.13, 0x6d726e); barra(o, x, CR + 5.1, -883.45, x, CR + 5.35, -881.7, 0.09, 0.09, 0x6d726e); cl(o, x - 0.16, CR + 5.2, -882.1, x + 0.16, CR + 5.36, -881.4, 0x767a74, 63); }
    for (i = 0; i < 2; i++) { x = i ? X1 + 1.6 : X0 - 1.6; cl(o, x - 0.6, CR - 1.6, -884.4, x + 0.6, CR + 1.7, -883, CL, 63 - 8); cl(o, x - 0.6, CR - 1.6, -877, x + 0.6, CR + 1.7, -875.6, CL, 63 - 8); cl(o, x - 0.75, CR + 1.7, -884.5, x + 0.75, CR + 1.85, -882.9, CE, 63); cl(o, x - 0.75, CR + 1.7, -877.1, x + 0.75, CR + 1.85, -875.5, CE, 63); }
  }
  function vertedor(o) {
    var i, k, x, s, a, b, q; o.variacao = 0.025;
    cl(o, V0, CR - 0.9, -884, V1, CR, -876, 0x8d897e, 63); cl(o, V0, CR - 0.42, -876, V1, CR, -875.7, CL, 63 - 32);
    folha(o, [V0, 43, -884, V1, 43, -884, V1, 45.6, -884, V0, 45.6, -884], CE, 0, 0, -1);
    for (i = 0; i < CALHA.length - 1; i++) { a = CALHA[i]; b = CALHA[i + 1]; for (k = 0; k < 4; k++) { var x0 = V0 + k * 7, x1 = x0 + 7; folha(o, [x0, a[1], a[0], x1, a[1], a[0], x1, b[1], b[0], x0, b[1], b[0]], i > 4 ? 0x6e7364 : (i + k) % 2 ? 0x86847a : 0x7f7d73, 0, b[0] - a[0], a[1] - b[1]); } }
    for (i = 0; i < 4; i++) { x = V0 + i * 8.5; cl(o, x, 40, -885.2, x + 2.5, CR - 0.9, -876, CO, 63 - 8); K.perfil(o, [x, -885.2, x + 1.25, -886.6, x + 2.5, -885.2], 44, CR - 0.9, 'y', CL, CL); // o pilar, com o bico para o lago
      K.perfil(o, [-876, 40, -870.4, 40, -872.4, 46.5, -874.4, CR - 0.9, -876, CR - 0.9], x, x + 2.5, 'x', CO, CO); }
    for (s = 0; s < 2; s++) { // os muros que guiam a água até o poço
      var xi = s ? V1 - 0.02 : V0 + 0.02, xf = s ? V1 + 0.9 : V0 - 0.9, d = s ? 1 : -1;
      for (i = 1; i < CALHA.length - 1; i++) { a = CALHA[i]; b = CALHA[i + 1]; var ta = Math.min(CR, a[1] + 2.6), tb = Math.min(CR, b[1] + 2.6), ba = Math.min(a[1], pe(xf, a[0])) - 1.5, bb = Math.min(b[1], pe(xf, b[0])) - 1.5;
        folha(o, [xi, a[1] - 0.4, a[0], xi, b[1] - 0.4, b[0], xi, tb, b[0], xi, ta, a[0]], CO, -d, 0, 0); folha(o, [xf, ba, a[0], xf, bb, b[0], xf, tb, b[0], xf, ta, a[0]], CE, d, 0, 0); folha(o, [xi, ta, a[0], xf, ta, a[0], xf, tb, b[0], xi, tb, b[0]], CL, 0, 1, 0.4); }
      a = CALHA[CALHA.length - 1]; folha(o, [xi, a[1] - 2, a[0], xf, a[1] - 2, a[0], xf, a[1] + 2.6, a[0], xi, a[1] + 2.6, a[0]], CO, 0, 0, 1);
    }
    for (i = 0; i < 7; i++) K.perfil(o, [-857.4, 24.2, -855.6, 24, -855.6, 25.6, -856.2, 25.6], V0 + 2.2 + i * 3.7, V0 + 3.8 + i * 3.7, 'x', CE, CE);
    // os pórticos: duas colunas, a viga com o motor e as correntes
    VAOS.forEach(function (x, i) {
      for (s = -1; s <= 1; s += 2) { barra(o, x + s * 3.3, CR - 1, ZC, x + s * 3.3, CR + 6, ZC, 0.42, 0.34, 0x6b706a); barra(o, x + s * 3.3, CR, ZC + 0.1, x + s * 3.3, CR + 3.4, ZC + 0.1, 0.1, 0.5, 0x565b57); barra(o, x + s * 3.3, CR + 3.2, ZC, x + s * 2.0, CR + 5.8, ZC, 0.16, 0.16, 0x6b706a); }
      cl(o, x - 3.8, CR + 5.7, ZC - 0.34, x + 3.8, CR + 6.25, ZC + 0.34, 0x747971, 63); cl(o, x - 0.8, CR + 6.25, ZC - 0.45, x + 0.8, CR + 7.05, ZC + 0.45, i === 1 ? 0x5d6e63 : 0x64705f, 63 - 8); cil(o, x + 0.8, CR + 6.65, ZC, 0.24, 0.24, 1.3, 8, 0x4d524f, 'x', 3);
      cl(o, x - 0.5, CR + 5.25, ZC - 0.36, x + 0.5, CR + 5.62, ZC - 0.33, 0xc9c5b0, 63); K.palavra(o, function (u, v, h) { return [x - u, v, ZC - 0.37 - h]; }, String(i + 1), 0, CR + 5.43, 0.3, 0.06, 0x2b2925, 0, [0, 0, -1], 0);
      K.palavra(o, function (u, v, h) { return [x + u, v, ZC + 0.36 + h]; }, String(i + 1), 0, CR + 5.98, 0.44, 0.09, 0xd3cdb0, 0, [0, 0, 1], 0);
      for (s = -1; s <= 1; s += 2) barra(o, x + s * 3.05, CR + 1.04, -876.13, x + s * 4.25, CR + 1.04, -876.13, 0.09, 0.07, ACO);
    });
  }
  function escada(o) { // do pátio da casa de força à crista: 64 degraus encostados na parede
    var xa = -130, xb = -162, z0 = -868.4, z1 = -866.4, n = 50, i, x, y, h = (CR - PE) / n, w = (xa - xb) / n; o.variacao = 0.03;
    for (i = 0; i < n; i++) { x = xa - i * w; y = PE + (i + 1) * h; folha(o, [x, y - h, z0, x, y - h, z1, x, y, z1, x, y, z0], CE, 1, 0, 0); folha(o, [x, y, z0, x, y, z1, x - w, y, z1, x - w, y, z0], i % 10 === 9 ? 0x9a8f6d : CL, 0, 1, 0); }
    for (i = 0; i < 4; i++) { var p = xa - (xa - xb) * i / 4, q = xa - (xa - xb) * (i + 1) / 4, yp = PE + (CR - PE) * i / 4, yq = PE + (CR - PE) * (i + 1) / 4, bp = Math.min(pe(p, z1), yp) - 1, bq = Math.min(pe(q, z1), yq) - 1; folha(o, [p, bp, z1, q, bq, z1, q, yq + 0.1, z1, p, yp + 0.1, z1], i % 2 ? CO : 0x948f83, 0, 0, 1); }
    barra(o, xa, PE + 1.05, z1 - 0.08, xb, CR + 1.05, z1 - 0.08, 0.07, 0.07, ACO); barra(o, xa, PE + 0.55, z1 - 0.08, xb, CR + 0.55, z1 - 0.08, 0.05, 0.05, ACO); for (i = 0; i <= 12; i++) { x = xa + (xb - xa) * i / 12; y = PE + (CR - PE) * i / 12; barra(o, x, y, z1 - 0.08, x, y + 1.06, z1 - 0.08, 0.06, 0.06, ACO); }
    cl(o, -172, 40, -876, xb, CR, z1, CO, 63 - 8 - 32); folha(o, [-172, CR + 0.006, -876, xb, CR + 0.006, -876, xb, CR + 0.006, z1, -172, CR + 0.006, z1], 0x8a867b, 0, 1, 0); barra(o, -172, CR + 1.04, z1 - 0.1, xb, CR + 1.04, z1 - 0.1, 0.08, 0.07, ACO); for (i = 0; i < 5; i++) barra(o, -171.8 + i * 2.4, CR, z1 - 0.1, -171.8 + i * 2.4, CR + 1.04, z1 - 0.1, 0.07, 0.07, ACO);
    barra(o, xb + 0.02, CR + 1.04, -875.9, xb + 0.02, CR + 1.04, -868.5, 0.08, 0.07, ACO); for (i = 0; i < 4; i++) barra(o, xb + 0.02, CR, -875.7 + i * 2.35, xb + 0.02, CR + 1.04, -875.7 + i * 2.35, 0.07, 0.07, ACO);
    // os dois tubulões que descem da parede para a casa de força
    [-125.5, -118.5].forEach(function (x) { K.galho(o, [[x, 41, face(41) - 0.6, 1.05], [x, 40.2, -870.6, 1.05], [x, 31.2, -858.6, 1.05], [x, 29.6, -855.4, 1.05], [x, 29.4, -849.5, 1.05]], 12, 0x7b807a, { suave: 1 }); [[36.8, -866], [32, -859.6]].forEach(function (q) { cl(o, x - 1.5, PE - 1, q[1] - 0.5, x + 1.5, q[0] - 0.5, q[1] + 0.5, CE, 63 - 8); }); cil(o, x, 41, face(41), 1.45, 1.45, 0.5, 12, CE, 'z', 2); });
  }
  function colidirBarragem() {
    var x, b, A = X0 - 8, Z = X1 + 8, degraus = [[50.4, -876], [44, -874], [37, -871.9], [31, -870.1]];
    [[A, V0 - 0.9], [V1 + 0.9, Z]].forEach(function (q) { for (x = q[0]; x < q[1]; x = b) { b = Math.min(q[1], x + 24); degraus.forEach(function (d) { corpo(x, b, 18, d[0], -884, d[1]); }); } });
    [[45.6, -873.5], [42, -870.4], [37.4, -867.6], [32, -865], [27.6, -861.5], [25, -857]].forEach(function (d) { corpo(V0, V1, 16, d[0], -884, d[1]); });
    corpo(V0 - 0.9, V0, 16, 35, -876, -864); corpo(V1, V1 + 0.9, 16, 35, -876, -864); corpo(V0 - 0.9, V0, 16, 27.4, -864, -852); corpo(V1, V1 + 0.9, 16, 27.4, -864, -852);
    corpo(X0 - 1, X1 + 1, CR - 1, CR + 1, -884.1, -883.62); corpo(X0 - 1, -170.4, CR - 1, CR + 1.05, -876.2, -876.02, 'metal'); corpo(-161.8, X1 + 1, CR - 1, CR + 1.05, -876.2, -876.02, 'metal');
    corpo(-172, -162, 30, CR, -876, -866.4); corpo(-172, -162, CR, CR + 1.05, -866.55, -866.4, 'metal'); corpo(-162.05, -161.95, CR, CR + 1.05, -876, -868.5, 'metal');
    corpo(-162, -130, PE - 1, CR, -868.4, -866.4, 'pedra', CR - PE, -PI / 2); corpo(-162, -130, PE, CR + 1.05, -866.5, -866.4, 'metal', CR - PE, -PI / 2);
    [-125.5, -118.5].forEach(function (x) { corpo(x - 1.5, x + 1.5, PE - 1, 40, -870, -865.5); corpo(x - 1.2, x + 1.2, PE - 1, 33.5, -865.5, -850, 'metal'); });
    VAOS.forEach(function (x) { for (var s = -1; s <= 1; s += 2) corpo(x + s * 3.3 - 0.25, x + s * 3.3 + 0.25, CR - 1, CR + 6, ZC - 0.25, ZC + 0.25, 'metal'); });
    for (x = 0; x < 2; x++) { b = x ? X1 + 1.6 : X0 - 1.6; corpo(b - 0.6, b + 0.6, CR - 2, CR + 1.8, -884.4, -883); corpo(b - 0.6, b + 0.6, CR - 2, CR + 1.8, -877, -875.6); }
  }

  // ── as chapas e a água que passa por baixo delas ────────────────────────────────────────────
  function chapa() { // uma comporta: a origem é o pé dela, no meio do vão
    var o = new K.Obra(), i, H = 4.9; o.variacao = 0.03; cl(o, -2.98, 0, -0.1, 2.98, H, 0.02, OX, 63);
    for (i = 0; i < 6; i++) cl(o, -2.95, 0.12 + i * 0.9, 0.02, 2.95, 0.28 + i * 0.9, 0.26, i % 2 ? 0x8d5a42 : 0x7a4833, 63 - 32); for (i = 0; i < 5; i++) cl(o, -2.9 + i * 1.4, 0.05, 0.02, -2.74 + i * 1.4, H - 0.05, 0.2, 0x6f4432, 63 - 32 - 8);
    for (i = -1; i <= 1; i += 2) { cl(o, i * 2.2 - 0.16, H, -0.12, i * 2.2 + 0.16, H + 0.35, 0.08, ACO, 63); barra(o, i * 2.2, H + 0.2, -0.02, i * 2.2, H + 7, -0.02, 0.06, 0.06, 0x3c4043); }
    K.acabar(o, { tom: 0.12, escala: 0.7, umido: 1.2, corUmida: 0x4a4a34, forcaUmida: 0.6, ferrugem: 0.4, oc: 0.4, forca: 0.6, chao: true }); return K.geometria(o);
  }
  function lencol() { // a lâmina de água das três calhas: `aQual` diz de qual comporta é, `aUv` corre com a descida (m)
    var P = [], U = [], Q = [], i, k, v, n = 5; function em(k, u) { var a = CALHA[k], w = 2.98 + Math.max(0, k - 4) * 0.2; return [u * w, a[1] + 0.42 - (k > 1 ? 0.12 : 0), a[0] + (k > 2 ? 0.3 : 0)]; }
    var L = [0]; for (k = 1; k < CALHA.length; k++) L.push(L[k - 1] + Math.hypot(CALHA[k][0] - CALHA[k - 1][0], CALHA[k][1] - CALHA[k - 1][1]));
    for (v = 0; v < 3; v++) for (k = 1; k < CALHA.length - 1; k++) for (i = 0; i < n; i++) { var u0 = i / n * 2 - 1, u1 = (i + 1) / n * 2 - 1; [[k, u0], [k + 1, u0], [k + 1, u1], [k, u0], [k + 1, u1], [k, u1]].forEach(function (q) { var p = em(q[0], q[1]); P.push(VAOS[v] + p[0], p[1], p[2]); U.push(q[1], L[q[0]]); Q.push(v); }); }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aUv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('aQual', new THREE.BufferAttribute(new Float32Array(Q), 1)); g.computeBoundingSphere();
    R.uV = { value: new THREE.Vector3() };
    var m = new THREE.ShaderMaterial({ name: 'lencol', transparent: true, depthWrite: false, fog: true, toneMapped: false, side: THREE.DoubleSide, uniforms: Palco.uniformes({ solo: { value: Mundo.texSolo }, uV: R.uV }),
      vertexShader: ['attribute vec2 aUv; attribute float aQual; uniform vec3 uV; uniform float tempo; varying vec3 vA;', '#include <fog_pars_vertex>', 'void main() {', '  float v = aQual < 0.5 ? uV.x : aQual < 1.5 ? uV.y : uV.z; vA = vec3( aUv, v );',
        '  vec3 p = position; p.y += ( sin( aUv.y * 1.9 - tempo * 9.0 + aUv.x * 3.0 ) * 0.1 + 0.25 * v ) * v;', '  vec4 mvPosition = viewMatrix * vec4( p, 1.0 );', '  gl_Position = projectionMatrix * mvPosition;', '#include <fog_vertex>', '}'].join('\n'),
      fragmentShader: ['uniform sampler2D solo; uniform float tempo; varying vec3 vA;', '#include <fog_pars_fragment>', 'void main() {',
        '  float corre = vA.y - tempo * 11.0, a = texture2D( solo, vec2( vA.x * 0.55, corre * 0.045 ) ).a, b = texture2D( solo, vec2( vA.x * 1.7 + 0.3, corre * 0.11 ) ).g, chega = smoothstep( vA.y * 0.03, vA.y * 0.03 + 0.12, vA.z );',
        '  if ( chega < 0.02 ) discard;', '  float espuma = smoothstep( 0.42, 0.72, a * 0.6 + b * 0.5 + smoothstep( 9.0, 34.0, vA.y ) * 0.34 );',
        '  vec3 hora = pow( clima[ 1 ].rgb, vec3( 0.4545 ) ), c = mix( vec3( 0.24, 0.24, 0.17 ), vec3( 0.86, 0.87, 0.82 ), espuma ) * ( hora * 0.92 + 0.02 ) + clima[ 8 ].z * 0.2;',
        '  float nd = length( vNevoa ), nf = clamp( ( nd - fogNear ) / ( fogFar - fogNear ), 0.0, 1.0 ); nf = nf * ( 1.6 - 0.6 * nf );',
        '  gl_FragColor = vec4( mix( c, nevoaCor( vNevoa / max( nd, 0.001 ) ), nf ), chega * ( 0.8 + 0.2 * espuma ) * ( 1.0 - smoothstep( 0.86, 1.0, abs( vA.x ) ) * 0.6 ) );', '}'].join('\n') });
    var M3 = new THREE.Mesh(g, m); M3.name = 'lencol'; M3.matrixAutoUpdate = false; M3.renderOrder = -0.3; M3.userData.semSombra = true; M3.visible = false; Palco.cena.add(M3); return M3;
  }

  // ── a multidão: vultos parados no lago, longe demais para lutar. Quem chega perto não os acha: eles afundam. ─────────
  var GENTE = 300;
  function multidao() {
    var o = new K.Obra(), raiz = [], i, k, CORES = [0x3f4b48, 0x4a4f45, 0x39434a, 0x544c42, 0x47423c, 0x35403c], PELE = [0x7d8a7c, 0x74827a, 0x87907f]; o.variacao = 0.05;
    // antes de todos, a mata que o lago cobriu: tronco morto de pé. Não balança nem afunda (raiz com z negativo)
    for (i = 0; i < 26; i++) { var tx = -330 + acaso(i * 3 + 40) * 480, tz = -902 - acaso(i * 7 + 41) * 84; K.transformar(o, tx, 48.6, tz, (acaso(i * 5 + 3) - 0.5) * 0.16, acaso(i + 9) * 6.28, (acaso(i * 11 + 3) - 0.5) * 0.16); K.arvoreMorta(o, 200 + i * 37, 4.2 + acaso(i * 13) * 3.2, tz < -916); K.semTransformar(o); while (raiz.length < o.p.length / 3) raiz.push([tx, tz, -1]); }
    R.ate = [o.p.length / 3];
    for (i = 0; i < GENTE; i++) { // de perto para longe, para a qualidade cortar o fundo
      var t = i / GENTE, x = -170 + acaso(i * 3 + 1) * 184, z = -896 - Math.pow(t, 1.3) * 52 - acaso(i * 7 + 2) * 9, a = Math.atan2(-80 - x, -878 - z) + (acaso(i * 5) - 0.5) * 0.9, h = 0.9 + acaso(i * 11) * 0.2, c = CORES[i % 6], p = PELE[i % 3], y = 49.55, bem = i < 70, b = (acaso(i * 19) - 0.5) * 0.08, q = (acaso(i * 23) - 0.3) * 0.12, CB = i % 5 ? 0x2b2a26 : 0x4a4438;
      K.transformar(o, x, y, z, 0.04 + acaso(i) * 0.14, a, (acaso(i * 13) - 0.5) * 0.12);
      // tronco, ombro caído, pescoço e a cabeça pendida para um lado
      K.torno(o, 'y', bem ? 7 : 5, bem ? [[0.2, 0, 0, 0.17, 0.12, c, 2.4], [0.6 * h, 0, 0, 0.19, 0.12, c, 2.4], [0.79 * h, 0, 0, 0.215, 0.105, c, 2.4], [0.855 * h, 0, -0.01, 0.13, 0.085, c], [0.885 * h, 0, 0, 0.06, 0.06, p], [0.93 * h, b * 0.3, q * 0.3, 0.055, 0.058, p], [0.965 * h, b * 0.6, q * 0.7, 0.075, 0.09, p], [1.04 * h, b, q, 0.083, 0.1, CB], [1.11 * h, b * 1.3, q, 0.076, 0.092, CB], [1.15 * h, b * 1.4, q * 0.9, 0.04, 0.05, CB]]
        : [[0.2, 0, 0, 0.18, 0.12, c], [0.79 * h, 0, 0, 0.215, 0.11, c], [0.87 * h, 0, 0, 0.065, 0.065, p], [0.94 * h, b * 0.5, q * 0.5, 0.07, 0.08, p], [1.05 * h, b, q, 0.085, 0.1, CB], [1.15 * h, b * 1.3, q, 0.045, 0.055, CB]], { tampas: 2, suave: bem ? 0.9 : 0 });
      for (k = -1; k <= 1; k += 2) { var ab = 0.02 + acaso(i * 29 + k) * 0.1; if (bem) K.galho(o, [[k * 0.2, 0.8 * h, 0, 0.055], [k * (0.245 + ab), 0.55 * h, 0.04, 0.045], [k * (0.25 + ab * 1.4), 0.22, 0.12, 0.036]], 5, c, { suave: 0.9 }); else folha(o, [k * 0.19, 0.82 * h, 0, k * 0.29, 0.72 * h, 0.03, k * (0.27 + ab), 0.2, 0.07, k * 0.19, 0.2, 0.05], c, k * 0.3, 0, 1); }
      K.semTransformar(o); while (raiz.length < o.p.length / 3) raiz.push([x, z, acaso(i * 17) * 6.28]); R.ate.push(o.p.length / 3);
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(o.n), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(o.c), 3)); g.setAttribute('raiz', new THREE.BufferAttribute(new Float32Array([].concat.apply([], raiz)), 3)); g.computeBoundingSphere();
    var m = Malhas.material('cenario').clone(); m.name = 'multidao'; m.onBeforeCompile = function (sh) { sh.uniforms.tempo = Palco.uniformes(null).tempo; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 raiz;\nuniform float tempo;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { float d = length( cameraPosition.xz - raiz.xy ), alto = max( transformed.y - 49.6, 0.0 ); if ( raiz.z >= 0.0 ) { transformed.xz += alto * 0.045 * vec2( sin( tempo * 0.7 + raiz.z ), cos( tempo * 0.53 + raiz.z * 2.0 ) ); transformed.y -= ( 1.0 - smoothstep( 15.0, 24.0, d ) ) * 1.6; } }'); };
    m.customProgramCacheKey = function () { return 'multidao-2'; };
    var M4 = new THREE.Mesh(g, m); M4.name = 'multidao'; M4.matrixAutoUpdate = false; M4.userData.semSombra = true; M4.visible = false; Palco.cena.add(M4); R.partes.multidao = o.p.length / 9; return M4;
  }

  // ── a Galeria 9 ───────────────────────────────────────────────────────────────────────────────
  var N = 10, ARCO = [[-1, 0], [-1.03, 0.32], [-0.97, 0.66], [-0.68, 0.9], [-0.26, 1], [0.26, 1], [0.68, 0.9], [0.97, 0.66], [1.03, 0.32], [1, 0]];
  var PILARES = [[-3.7, -713.6, 0.8], [3.5, -716.6, 0.85], [-1.2, -721.8, 0.8]];
  /** Ponto i do contorno na estação z; a rocha só foge para fora do vão, nunca para dentro. */
  function contorno(i, z, larga) {
    var w = larga ? M.LARGA : M.LADO, h = larga ? M.ALTA : M.ALTO, f = larga ? 0.55 : 0.24, a = ARCO[i], e = acaso(Math.round(-z * 1.7) + i * 31), dx = a[0], dy = a[1] - 0.35, l = Math.sqrt(dx * dx + dy * dy); e *= i === 0 || i === N - 1 ? 0.4 : 1;
    return [M.X + a[0] * w + dx / l * e * f, S.piso(z) + a[1] * h + (i === 0 || i === N - 1 ? -0.1 : dy / l * e * f), z];
  }
  function tecido(o, a, b, k, dentro) { for (var i = 0; i < N - 1; i++) folha(o, a[i].concat(a[i + 1], b[i + 1], b[i]), ROCHA[(i * 5 + k * 3) % 4], dentro[0] - a[i][0], dentro[1] - a[i][1], 0); }
  function anel(z, larga) { var L = [], i; for (i = 0; i < N; i++) L.push(contorno(i, z, larga)); return L; }
  function rocha(o) {
    var z, k = 0, a, b, i, passo = 3.25, F = [M.X, 0]; o.variacao = 0.09;
    for (z = M.ZB - 2.6; z > M.ZCAM + 0.1; z = Math.max(M.ZCAM, z - passo)) { b = Math.max(M.ZCAM, z - passo); F[1] = S.piso(z) + 1.4; tecido(o, anel(z), anel(b), k++, F); folha(o, [M.X - 2.6, S.piso(z), z, M.X + 2.6, S.piso(z), z, M.X + 2.6, S.piso(b), b, M.X - 2.6, S.piso(b), b], k % 2 ? 0x4a4138 : 0x51473c, 0, 1, 0); }
    a = anel(M.ZCAM); b = anel(M.ZCAM, true); for (i = 0; i < N - 1; i++) folha(o, a[i].concat(a[i + 1], b[i + 1], b[i]), ROCHA[i % 4], 0, 0, -1); // a parede em volta da entrada da câmara
    for (z = M.ZCAM; z > M.ZF + 0.1; z -= 4) { F[1] = S.piso(z) + 2; tecido(o, anel(z, true), anel(z - 4, true), k++, F); for (i = 0; i < 4; i++) folha(o, [M.X - 7.6 + i * 3.8, S.piso(z), z, M.X - 3.8 + i * 3.8, S.piso(z), z, M.X - 3.8 + i * 3.8, S.piso(z - 4), z - 4, M.X - 7.6 + i * 3.8, S.piso(z - 4), z - 4], (i + k) % 2 ? 0x3d3831 : 0x443d35, 0, 1, 0); }
    // o fundo, em leque para uma quina recuada, com a fenda no meio
    b = anel(M.ZF, true); var c = [M.X + 0.4, S.piso(M.ZF) + 2.2, M.ZF - 0.9], y0 = S.piso(M.ZF); for (i = 0; i < N - 1; i++) folha(o, b[i].concat(b[i + 1], c), ROCHA[(i * 3) % 4], 0, 0, 1); folha(o, b[N - 1].concat(b[0], c), ROCHA[1], 0, 0, 1);
    var E = [[-0.5, -0.2, 0.75], [-0.25, 0.9, 0.6], [-0.62, 1.7, 0.2], [-0.1, 2.6, 0.45], [-0.3, 3.5, 0.05], [0.12, 4.4, 0.18]]; for (i = 0; i < E.length - 1; i++) { a = E[i]; b = E[i + 1]; var zf = M.ZF - 0.42 + (i > 2 ? 0.3 : 0); folha(o, [M.X + a[0], y0 + a[1], zf, M.X + a[2], y0 + a[1], zf, M.X + b[2], y0 + b[1], zf - 0.03, M.X + b[0], y0 + b[1], zf - 0.03], 0x0c0d0c, 0, 0, 1); folha(o, [M.X + a[2], y0 + a[1], zf + 0.02, M.X + a[2] + 0.22, y0 + a[1], zf + 0.05, M.X + b[2] + 0.12, y0 + b[1], zf + 0.05, M.X + b[2], y0 + b[1], zf + 0.02], 0x7f8a80, 0, 0, 1); }
    PILARES.forEach(function (p, j) { // pilares de rocha com a faixa amarela do Ivo
      var L = 8, y = S.piso(p[1]) - 0.1, alt = [0, 0.7, 1.25, 1.75, 3, 4.6, 6], i, q, r0, r1; function em(h, i) { var r = p[2] * (1.18 - 0.2 * Math.sin(Math.min(1, alt[h] / 5) * PI)) * (0.92 + acaso(h * 7 + i + j * 19) * 0.16), t = i * 2 * PI / L; return [M.X + p[0] + Math.cos(t) * r, y + alt[h], p[1] + Math.sin(t) * r]; }
      for (q = 0; q < alt.length - 1; q++) for (i = 0; i < L; i++) { r0 = em(q, i); folha(o, r0.concat(em(q, (i + 1) % L), em(q + 1, (i + 1) % L), em(q + 1, i)), q === 2 ? (acaso(i + j * 5) > 0.12 ? AM : ROCHA[i % 4]) : ROCHA[(i + q + j) % 4], r0[0] - M.X - p[0], 0, r0[2] - p[1]); } });
    for (i = 0; i < 9; i++) { var x = M.X + (i % 2 ? 1 : -1) * (5.2 + acaso(i) * 1.4), zz = -710 - i * 1.9, r = 0.35 + acaso(i * 3) * 0.55; K.bolha(o, x, S.piso(zz) + r * 0.3, zz, r * 1.2, r, r, 7, ROCHA[i % 4], 0.35, i + 2); }
  }
  function madeira(o) {
    var z, y, s, i, X = M.X, M1 = 0x6b5638, M2 = 0x5c4a31; o.variacao = 0.06;
    for (z = M.ZB - 5; z > M.ZCAM; z -= 5.6) { y = S.piso(z); for (s = -1; s <= 1; s += 2) barra(o, X + s * 2.14, y - 0.1, z, X + s * 1.98, y + 2.62, z, 0.22, 0.2, i++ % 2 ? M1 : M2); barra(o, X - 2.3, y + 2.72, z, X + 2.3, y + 2.72 + (acaso(-z) - 0.5) * 0.1, z, 0.22, 0.24, M1); for (s = -1; s <= 1; s += 2) barra(o, X + s * 0.8, y + 2.86, z - 2.7, X + s * 0.8, y + 2.86, z + 2.7, 0.24, 0.05, M2); }
    for (s = -1; s <= 1; s += 2) barra(o, X - 0.35 + s * 0.38, S.piso(-640) + 0.1, -645, X - 0.35 + s * 0.38, S.piso(-640) + 0.1, M.ZB, 0.06, 0.09, FE), barra(o, X - 0.35 + s * 0.38, S.piso(M.ZB) + 0.1, M.ZB, X - 0.35 + s * 0.38, S.piso(M.ZCAM + 2) + 0.1, M.ZCAM + 2, 0.06, 0.09, FE);
    for (z = -646; z > M.ZCAM + 2; z -= 1.7) { y = S.piso(Math.min(z, M.ZB)); cl(o, X - 1.05, y - 0.03, z - 0.1, X + 0.35, y + 0.06, z + 0.1, (z | 0) % 3 ? M2 : 0x4d3f2b, 63 - 8); }
    // o tubo novo da CMC, no chão da direita, com flange a cada seis metros, e a bomba na beira da água
    var T = Cenas.TUBO_NOVO || 0xb9c3c6; K.galho(o, [[X + 1.75, S.piso(M.ZB) + 0.42, M.ZB + 9, 0.24], [X + 1.75, S.piso(M.ZB) + 0.42, M.ZB, 0.24], [X + 1.75, S.piso(-690) + 0.42, -690, 0.24], [X + 1.75, S.piso(M.ZCAM + 1) + 0.42, M.ZCAM + 1, 0.24], [X + 3.2, S.piso(M.ZCAM - 3) + 0.75, M.ZCAM - 4, 0.24], [X + 4.6, S.piso(M.ZCAM - 6) + 0.4, M.ZCAM - 6.4, 0.24]], 9, T, { suave: 1 });
    for (z = M.ZB + 6; z > M.ZCAM + 2; z -= 6) { y = S.piso(Math.min(z, M.ZB)); cil(o, X + 1.75, y + 0.42, z - 0.05, 0.34, 0.34, 0.1, 9, 0x8f989b, 'z', 3); cl(o, X + 1.5, y - 0.05, z + 0.9, X + 2, y + 0.2, z + 1.1, M2, 63 - 8); if ((z | 0) % 12 === 0) cil(o, X + 1.75, y + 0.42, z + 2, 0.248, 0.248, 0.35, 9, 0x2f6f9f, 'z', 0); }
    for (i = 0; i < 6; i++) { z = M.ZB - 7 - i * 8; y = S.piso(z) + 2.5; cl(o, X - 1.2, y, z - 0.09, X - 1.0, y + 0.13, z + 0.09, 0x3b4142, 63); K.bolha(o, X - 1.1, y - 0.08, z, 0.07, 0.1, 0.07, 6, 0x8f9385, 0, 1); barra(o, X - 1.1, y + 0.13, z + 0.1, X - 1.1, S.piso(z - 8) + 2.63, z - 8, 0.02, 0.02, 0x222222); }
    // o quadro de avisos, antes da câmara
    y = S.piso(-703.4); cl(o, X - 2.16, y + 0.95, -704.3, X - 2.08, y + 2.05, -702.5, M2, 63); cl(o, X - 2.08, y + 1.0, -704.24, X - 2.06, y + 2.0, -702.56, 0x8d7a55, 2);
    K.palavra(o, function (u, v, h) { return [X - 2.055 + h, v, -703.4 - u]; }, 'AVISOS', 0, y + 1.88, 0.13, 0.022, 0x2b2925, 0, [1, 0, 0], 0);
  }
  function boca(o) { // a testada de concreto e a placa; a sombra do vão é do material
    var X = M.X, Y = M.PATIO, z = M.ZB, s, i, W = 5.4, T = Y + 7.2, L = M.LADO, h = Y + M.ALTO; o.variacao = 0.02;
    for (s = -1; s <= 1; s += 2) { cl(o, s > 0 ? X + L : X - W, Y - 0.5, z - 4.6, s > 0 ? X + W : X - L, T, z, CO, 63 - 8); K.perfil(o, [X + s * W, z, X + s * (W + 4.6), z + 0.2, X + s * (W + 4.6), z - 1, X + s * W, z - 1], Y - 0.6, Y + 3.2, 'y', CE, CL); cl(o, s > 0 ? X + L : X - L - 0.7, Y - 0.2, z, s > 0 ? X + L + 0.7 : X - L, h + 0.35, z + 0.3, CL, 63 - 8 - 32); }
    cl(o, X - L, h, z - 4.6, X + L, T, z, CO, 63); cl(o, X - L - 0.7, h, z, X + L + 0.7, h + 0.65, z + 0.36, CL, 63 - 32); cl(o, X - W - 0.2, T, z - 4.7, X + W + 0.2, T + 0.35, z + 0.25, CL, 63);
    var P = function (u, v, e) { return [X + u, v, z + e]; }, F = [0, 0, 1]; K.palavra(o, P, 'GALERIA 9', 0, Y + 5.75, 1.0, 0.15, 0x3b4644, 0.02, F, 0); K.palavra(o, P, 'CMC 600 M', 0, Y + 4.55, 0.42, 0.065, 0x5b6462, 0.02, F, 0);
    K.traco(o, P, -3.4, Y + 5.2, 3.5, Y + 6.3, 0.14, 0x8c2f24, 0.03, 0, 0, 1); // alguém riscou o número
    cl(o, X - 4.7, Y + 1.5, z, X - 3.2, Y + 2.6, z + 0.05, AM, 63 - 32); P = function (u, v, e) { return [X - 3.95 + u, v, z + 0.055 + e]; }; K.palavra(o, P, 'PERIGO', 0, Y + 2.3, 0.24, 0.045, 0x24251f, 0, F, 0); K.palavra(o, P, 'NAO DESCA', 0, Y + 1.85, 0.17, 0.032, 0x24251f, 0, F, 0);
    for (i = 0; i < 2; i++) { s = i ? 1 : -1; barra(o, X + s * 1.9, h + 0.9, z + 0.05, X + s * 1.9, h + 0.9, z + 0.75, 0.06, 0.06, ACO); cil(o, X + s * 1.9, h + 0.62, z + 0.75, 0.26, 0.1, 0.24, 8, 0x3f5148, 'y', 2); }
  }
  function entulho() { // o que sobra da boca depois do lacre
    var o = new K.Obra(), i, X = M.X, Y = M.PATIO; o.variacao = 0.1; for (i = 0; i < 34; i++) { var t = acaso(i * 3), h = acaso(i * 5 + 1), r = 0.45 + acaso(i * 7) * 0.75, z = M.ZB + 1.6 - h * 3.4 + (acaso(i * 11) - 0.5), x = X + (t * 2 - 1) * (3.1 - h * 1.2); K.bolha(o, x, Y + h * 3.1, z, r * 1.25, r * 0.85, r, 7, ROCHA[i % 4], 0.4, i + 3); }
    for (i = 0; i < 5; i++) barra(o, X - 2.4 + i * 1.1, Y + 0.3 + acaso(i) * 0.6, M.ZB + 2.6, X - 2.0 + i * 1.0 + acaso(i * 3), Y + 2.1 + acaso(i * 9), M.ZB - 0.4, 0.2, 0.2, 0x5c4a31); K.suavizar(o, 0, 0.6); return o;
  }
  function colidirMina() {
    var z, X = M.X, b, y, x, topo = Mundo.topo; function b1(x0, x1, y0, y1, z0, z1, sobe, rumo) { corpo(x0, x1, y0, y1, z0, z1, 'pedra', sobe, rumo); }
    for (z = M.ZB - 4; z > M.ZCAM; z -= 4) { b = Math.max(M.ZCAM, z - 4); y = S.piso(z); b1(X - 3.6, X - M.LADO + 0.05, y - 2, y + 4.2, b, z); b1(X + M.LADO - 0.05, X + 3.6, y - 2, y + 4.2, b, z); }
    b1(X - 5.6, X - M.LADO, M.PATIO - 2, M.PATIO + 7.3, M.ZB - 4.6, M.ZB); b1(X + M.LADO, X + 5.6, M.PATIO - 2, M.PATIO + 7.3, M.ZB - 4.6, M.ZB); b1(X - M.LADO, X + M.LADO, M.PATIO + M.ALTO, M.PATIO + 7.3, M.ZB - 4.6, M.ZB);
    for (x = -1; x <= 1; x += 2) b1(x > 0 ? X + 5.4 : X - 10, x > 0 ? X + 10 : X - 5.4, M.PATIO - 1, M.PATIO + 3.2, M.ZB - 1, M.ZB + 0.2);
    y = S.piso(M.ZF); b1(X - M.LARGA - 2, X - M.LARGA + 0.1, y - 2, y + 7, M.ZF, M.ZCAM); b1(X + M.LARGA - 0.1, X + M.LARGA + 2, y - 2, y + 7, M.ZF, M.ZCAM); b1(X - M.LARGA - 2, X + M.LARGA + 2, y - 2, y + 7, M.ZF - 2, M.ZF + 0.05);
    b1(X - M.LARGA - 1, X - M.LADO, y - 2, y + 7, M.ZCAM - 0.1, M.ZCAM + 1); b1(X + M.LADO, X + M.LARGA + 1, y - 2, y + 7, M.ZCAM - 0.1, M.ZCAM + 1);
    PILARES.forEach(function (p) { Colisao.inserirCirculo({ x: X + p[0], z: p[1], raio: p[2] * 1.02, y: y - 1, altura: 7, tipo: 'pedra' }); });
    // a tampa: quem anda no alto do morro pisa nela; por baixo é o teto da galeria
    for (z = M.ZB - 4; z > M.ZF - 0.1; z -= 4) { var camara = z <= M.ZCAM, w = camara ? 3.75 : 5.5, n = camara ? 4 : 1; for (x = 0; x < n; x++) { var xc = X + (x - (n - 1) / 2) * w, h0 = topo(xc, z), h1 = topo(xc, z - 4); y = S.teto(z) + 0.1; Colisao.inserirCaixa({ x: xc, z: z - 2, lx: w / 2, lz: 2, y: y, altura: Math.max(h0, h1) - y, sobe: Math.abs(h0 - h1), rumo: h1 > h0 ? PI : 0, tipo: 'terra' }); } }
  }

  // ── o que os outros mandam fazer ──────────────────────────────────────────────────────────────
  function comporta(i, v) { R.aberta[i] = limitar(+v || 0, 0, 1); }
  function vazia(sim) { R.vazia = !!sim; Agua.vazio = R.vazia; if (sim) R.aberta = [1, 1, 1]; }
  function lacrar(sim) {
    sim = !!sim; if (sim === R.lacre) return; R.lacre = sim; if (sim && !R.entulho) R.entulho = malha(entulho(), 'entulho', 0);
    if (sim) R.formas = [corpo(M.X - 3.2, M.X + 3.2, M.PATIO - 1, M.PATIO + 3.4, M.ZB - 3, M.ZB + 1.6)]; else { R.formas.forEach(function (f) { Colisao.remover(f); }); R.formas = []; }
  }
  function limpar() { R.aberta = [0, 0, 0]; vazia(false); lacrar(false); }

  // A gambiarra do Ivo ainda acesa: três lâmpadas no caminho e a claridade fria que sobe da fonte. [dx, y, z, tipo, força, alcance]
  var LUZES = [[-1.1, 11.6, -671, 'vela', 9, 15], [-1.1, 11.1, -695, 'vela', 9, 15], [1.0, 11.6, -711.5, 'vela', 20, 24], [0, 9.6, -723.4, 'fonte', 14, 17]], acesas = [];
  function iluminar(sim) {
    if (typeof Clima === 'undefined' || !!acesas.length === !!sim) return;
    if (sim) acesas = LUZES.map(function (q) { return Clima.luzJa(Clima.porLuz(M.X + q[0], q[1], q[2], q[3], q[4], q[5])); }); else { acesas.forEach(function (l) { Clima.tirarLuz(l); }); acesas = []; }
  }
  var QUANTOS = { alta: 300, media: 190, baixa: 90 };
  function vista(c, x, z, d) { var dx = c.x - x, dz = c.z - z; return dx * dx + dz * dz < d * d; }
  Sistemas.registrar({ nome: 'represa', ordem: 47.6,
    iniciar: function () {
      K = Malhas.kit; K.traco = Cenas.traco; K.palavra = Cenas.palavra; cl = K.cl; folha = K.folha; barra = K.barra; cil = K.cil; R.mat = Tunel.material(); R.m4 = new THREE.Matrix4();
      var o = new K.Obra(); parede(o); crista(o); vertedor(o); escada(o); R.obra = malha(o, 'represa'); colidirBarragem();
      o = new K.Obra(); boca(o); madeira(o); var n = o.p.length / 3; rocha(o); R.mina = malha(o, 'mina', n); colidirMina();
      R.chapas = new THREE.InstancedMesh(chapa(), Malhas.material('cenario'), 3); R.chapas.name = 'comportas'; R.chapas.frustumCulled = false; R.chapas.userData.semSombra = true; R.chapas.visible = false; Palco.cena.add(R.chapas);
      R.agua = lencol(); R.gente = multidao();
    },
    novaPartida: limpar, atualizar: passo,
  });
  /** Põe tudo no lugar para a câmera de agora (a foto do final não espera o quadro seguinte). */
  function passo(dt) {
      var c = Palco.camera.position, q = Palco.info().qualidade, d = vista(c, -80, -870, 360), i, soma = 0;
      if (!R.obra) return; iluminar(vista(c, M.X, -690, 60) && !R.lacre); R.obra.visible = d; R.mina.visible = vista(c, M.X, -680, 170); if (R.entulho) R.entulho.visible = R.lacre && R.mina.visible;
      R.chapas.visible = d; R.gente.visible = c.z < -800 && c.y > 45 && vista(c, -80, -900, 230); if (q !== R.q || R.foi !== R.vazia) { R.q = q; R.foi = R.vazia; R.gente.geometry.setDrawRange(0, R.ate[R.vazia ? 0 : QUANTOS[q] || 70]); } // com o lago seco, sobra a mata morta
      for (i = 0; i < 3; i++) { soma += R.aberta[i] / 3; if (d) { R.m4.makeTranslation(VAOS[i], 45.55 + 4.6 * R.aberta[i], ZC); R.chapas.setMatrixAt(i, R.m4); } } if (d && R.ultima !== soma) { R.ultima = soma; R.chapas.instanceMatrix.needsUpdate = true; }
      R.descarga = R.vazia ? 0 : soma; R.agua.visible = d && R.descarga > 0.004; if (!R.agua.visible) return;
      R.uV.value.set(R.aberta[0], R.aberta[1], R.aberta[2]); R.nevoa -= dt;
      if (R.nevoa <= 0 && vista(c, -80, -860, 90)) { R.nevoa = 0.16; for (i = 0; i < 3; i++) if (R.aberta[i] > 0.3 && Math.random() < 0.6) Efeitos.soltar('nevoa', 2, VAOS[i] + (Math.random() - 0.5) * 6, 25, -856 + Math.random() * 3, 0, 1.4, 0.5, 2.2, 1.4); }
  }
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.represa = { partes: function () { return R.partes; }, estado: function () { return { aberta: R.aberta.slice(), vazia: R.vazia, lacre: R.lacre, descarga: R.descarga || 0 }; }, comporta: comporta, vazia: vazia, lacrar: lacrar, pilares: PILARES };
  return { comporta: comporta, vazia: vazia, lacrar: lacrar, assentar: function () { passo(0); }, get descarga() { return R.descarga || 0; }, VAOS: VAOS, PILARES: PILARES };
})();
