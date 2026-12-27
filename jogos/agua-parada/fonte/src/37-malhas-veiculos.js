// Malhas · veículos: carroceria (1 geometria) + roda (1 geometria repetida), e as carcaças que são
// objeto de cenário ('sucata' e 'caminhao-tombado').
//
//   Malhas.veiculo(id) → { carroceria, roda, rodas: [{x, y, z, esterca, giro}], raioRoda, assento,
//                          farois, comprimento, largura }          ids em Malhas.veiculos
// A roda tem o eixo em X e o centro na origem, com a calota em +X: nas do lado −X, gire
// `rotation.y = rodas[i].giro` (Math.PI) antes de rolar (rotation.x) e esterçar (rotation.y).
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, Obra = K.Obra, cl = K.cl, cil = K.cil, barra = K.barra, galho = K.galho, folha = K.folha, moldura = K.moldura, torno = K.torno;
  var ESCURO = 0x191a1b, BORRACHA = 0x2a2a2a;

  function em(L, z) { // valor de uma linha quebrada [[z, v]...] em z
    if (z <= L[0][0]) return L[0][1];
    for (var i = 1; i < L.length; i++) if (z <= L[i][0]) return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * (z - L[i - 1][0]) / (L[i][0] - L[i - 1][0]);
    return L[L.length - 1][1];
  }
  function dois(o, pts, cor, nx, ny, nz) {             // a mesma face dos dois lados do carro
    var i, P = pts.slice();
    folha(o, pts, cor, nx, ny, nz);
    for (i = 0; i < P.length; i += 3) P[i] = -P[i];
    folha(o, P, cor, -nx, ny, nz);
  }

  /** Daqui em diante, o que for destas cores é lataria (ferrugem e reflexo no material do cenário); o vidro já conta. */
  function lata(o) { o.h = []; while (o.h.length < o.p.length / 3) o.h.push(0); o.tipos = {}; o.tipos[COR.vidro] = 8; for (var i = 1; i < arguments.length; i++) o.tipos[arguments[i]] = 7; }
  Malhas.kit.lata = lata;

  // Lataria: a lateral é um corte em Z com a caixa de roda aberta de verdade; por cima, o capô e a
  // tampa com um leve abaulado. D: larg (meia), soleira, vinco, cinta [[z,y]...], planta [[z,recuo]...],
  // arcos [{z, r}], tampa [[z0,z1]...] (trechos fechados por cima), z0, z1.
  function lataria(o, D, cor) {
    var Z = [D.z0, D.z1], i, k, s, E = [];
    function por(z) { for (var q = 0; q < Z.length; q++) if (Math.abs(Z[q] - z) < 0.012) return; Z.push(z); }
    for (i = 0; i < D.arcos.length; i++) { var a = D.arcos[i]; [-1, -0.8, -0.38, 0.38, 0.8, 1].forEach(function (f) { Z.push(a.z + f * a.r); }); }
    for (i = 0; i < D.cinta.length; i++) por(D.cinta[i][0]);
    Z.sort(function (p, q) { return p - q; });
    function baixo(z, lado) {
      for (var q = 0; q < D.arcos.length; q++) { var A = D.arcos[q], d = (z - A.z) / A.r; if (Math.abs(d) < 0.999) return A.y + A.r * Math.sqrt(1 - d * d) * 0.98; if (Math.abs(Math.abs(d) - 1) < 0.001 && lado * d < 0) return D.soleira; }
      return D.soleira;
    }
    for (i = 0; i < Z.length; i++) { var w = D.larg - em(D.planta, Z[i]), yc = em(D.cinta, Z[i]); E.push({ z: Z[i], w: w, yb: yc, yl: baixo(Z[i], 0), xb: w - 0.06 }); }
    function x(e, y) { return y < D.vinco ? e.w - 0.045 * (D.vinco - y) / (D.vinco - D.soleira) : e.w - (e.w - e.xb) * (y - D.vinco) / (e.yb - D.vinco); }
    for (i = 0; i < E.length - 1; i++) {
      var e = E[i], f = E[i + 1], v0 = Math.max(D.vinco, e.yl), v1 = Math.max(D.vinco, f.yl);
      if (v0 - e.yl > 0.002 || v1 - f.yl > 0.002) dois(o, [x(e, e.yl), e.yl, e.z, x(f, f.yl), f.yl, f.z, x(f, v1), v1, f.z, x(e, v0), v0, e.z], cor, 1, 0, 0);
      dois(o, [x(e, v0), v0, e.z, x(f, v1), v1, f.z, f.xb, f.yb, f.z, e.xb, e.yb, e.z], cor, 1, 0.1, 0);
      if (e.yl > D.soleira + 0.01 || f.yl > D.soleira + 0.01) dois(o, [x(e, e.yl), e.yl, e.z, x(f, f.yl), f.yl, f.z, f.w - 0.3, f.yl, f.z, e.w - 0.3, e.yl, e.z], ESCURO, 0, -1, 0);      // forro da caixa de roda
      for (k = 0; k < D.tampa.length; k++) if (e.z >= D.tampa[k][0] - 0.01 && f.z <= D.tampa[k][1] + 0.01) {
        for (s = -1; s <= 1; s += 2) folha(o, [s * e.xb, e.yb, e.z, s * f.xb, f.yb, f.z, 0, f.yb + 0.035, f.z, 0, e.yb + 0.035, e.z], cor, 0, 1, 0);
      }
    }
    for (i = 0; i < D.arcos.length; i++) { a = D.arcos[i]; w = D.larg - 0.31; dois(o, [w, D.soleira - 0.02, a.z - a.r, w, a.y + a.r * 0.8, a.z - a.r * 0.8, w, a.y + a.r, a.z, w, a.y + a.r * 0.8, a.z + a.r * 0.8, w, D.soleira - 0.02, a.z + a.r], ESCURO, 1, 0, 0); }
    folha(o, [-D.larg + 0.08, D.soleira, D.z0 + 0.1, D.larg - 0.08, D.soleira, D.z0 + 0.1, D.larg - 0.08, D.soleira, D.z1 - 0.1, -D.larg + 0.08, D.soleira, D.z1 - 0.1], ESCURO, 0, -1, 0);
    [[E[0], -1], [E[E.length - 1], 1]].forEach(function (q) { // frente e traseira
      var e2 = q[0], n = q[1];
      folha(o, [-x(e2, e2.yl), e2.yl, e2.z, x(e2, e2.yl), e2.yl, e2.z, e2.w, D.vinco, e2.z, -e2.w, D.vinco, e2.z], cor, 0, 0, n);
      folha(o, [-e2.w, D.vinco, e2.z, e2.w, D.vinco, e2.z, e2.xb, e2.yb, e2.z, 0, e2.yb + 0.035, e2.z, -e2.xb, e2.yb, e2.z], cor, 0, 0, n);
    });
    return { x: function (z, y) { var w2 = D.larg - em(D.planta, z), yb = em(D.cinta, z); return y < D.vinco ? w2 - 0.045 * (D.vinco - y) / (D.vinco - D.soleira) : w2 - 0.06 * (y - D.vinco) / (yb - D.vinco); }, D: D };
  }
  // Cabine: para-brisa, vigia, vidros laterais dentro das colunas e teto abaulado.
  // C: za, zb (para-brisa embaixo e em cima), zc, zd (traseira em cima e embaixo), y0, y1, w0, w1, zp (coluna)
  function cabine(o, C, cor, vidro, quebrado) {
    var B = 0.075;
    function vidroEm(q, b, nx, ny, nz, some) { moldura(o, q, b, cor, some ? ESCURO : vidro, some ? 0.06 : 0.012, nx, ny, nz); }
    vidroEm([-C.w0, C.y0, C.za, C.w0, C.y0, C.za, C.w1, C.y1, C.zb, -C.w1, C.y1, C.zb], [0.055, 0.09], 0, 0.5, 0.8, quebrado > 0);
    vidroEm([-C.w0, C.y0, C.zd, C.w0, C.y0, C.zd, C.w1, C.y1, C.zc, -C.w1, C.y1, C.zc], [0.055, 0.1], 0, 0.4, -0.9, quebrado > 1);
    for (var s = -1; s <= 1; s += 2) {
      var zpt = C.zp + (C.zt || 0);
      if (C.zp === C.zd) vidroEm([s * C.w0, C.y0, C.zd, s * C.w0, C.y0, C.za, s * C.w1, C.y1, C.zb, s * C.w1, C.y1, C.zc], [B, 0.1], s * 0.95, 0.2, 0, quebrado > 0);
      else {
        vidroEm([s * C.w0, C.y0, C.zp, s * C.w0, C.y0, C.za, s * C.w1, C.y1, C.zb, s * C.w1, C.y1, zpt], [B, 0.11], s * 0.95, 0.2, 0, quebrado > 0 && s > 0);
        vidroEm([s * C.w0, C.y0, C.zd, s * C.w0, C.y0, C.zp, s * C.w1, C.y1, zpt, s * C.w1, C.y1, C.zc], [B, 0.11], s * 0.95, 0.2, 0, quebrado > 1);
      }
      folha(o, [s * C.w1, C.y1, C.zc, s * C.w1, C.y1, C.zb, s * (C.w1 - 0.1), C.y1 + 0.05, C.zb - 0.1, s * (C.w1 - 0.1), C.y1 + 0.05, C.zc + 0.1], cor, s, 1, 0);
    }
    var u = C.w1 - 0.1, y = C.y1 + 0.05;
    folha(o, [-u, y, C.zc + 0.1, u, y, C.zc + 0.1, u, y, C.zb - 0.1, -u, y, C.zb - 0.1], cor, 0, 1, 0);
    folha(o, [-C.w1, C.y1, C.zb, C.w1, C.y1, C.zb, u, y, C.zb - 0.1, -u, y, C.zb - 0.1], cor, 0, 1, 1); folha(o, [-C.w1, C.y1, C.zc, C.w1, C.y1, C.zc, u, y, C.zc + 0.1, -u, y, C.zc + 0.1], cor, 0, 1, -1);
  }
  function parachoque(o, z, n, y, larg, alt, cor) {     // n = 1 frente, −1 traseira
    var a = z - n * 0.12, b = z + n * 0.1;
    K.perfil(o, [-larg, a, -larg, z, -larg + 0.16, b, larg - 0.16, b, larg, z, larg, a], y, y + alt, 'y', cor);
  }
  function linhaPorta(o, L, z, y0, y1) {                // fresta da porta, colada na lateral
    var m = L.D.vinco, e = 0.004, h = 0.008;
    dois(o, [L.x(z, y0) + e, y0, z - h, L.x(z, y0) + e, y0, z + h, L.x(z, m) + e, m, z + h, L.x(z, m) + e, m, z - h], ESCURO, 1, 0, 0);
    dois(o, [L.x(z, m) + e, m, z - h, L.x(z, m) + e, m, z + h, L.x(z, y1) + e, y1, z + h, L.x(z, y1) + e, y1, z - h], ESCURO, 1, 0, 0);
  }
  function disco(o, x, y, z, r, cor, n, corAro) {       // farol redondo, com aro
    cil(o, x, y, n > 0 ? z : z - 0.03, r * 1.15, r * 1.15, 0.03, 8, corAro || COR.metal, 'z', n > 0 ? 2 : 1);
    cil(o, x, y, n > 0 ? z : z - 0.036, r, r * 0.9, 0.036, 8, cor, 'z', n > 0 ? 2 : 1);
  }
  function retrovisor(o, x, y, z, cor) { for (var s = -1; s <= 1; s += 2) { barra(o, s * x, y, z, s * (x + 0.1), y + 0.04, z, 0.025, 0.025, ESCURO); K.perfil(o, [s * (x + 0.07), y, s * (x + 0.23), y + 0.01, s * (x + 0.23), y + 0.12, s * (x + 0.07), y + 0.12], z - 0.035, z + 0.04, 'z', cor); } }

  function sedan(o, cor, op) {
    op = op || {};
    var D = { larg: 0.87, soleira: 0.26, vinco: 0.62, z0: -2.16, z1: 2.14, cinta: [[-2.16, 0.84], [-1.3, 0.93], [0.95, 0.9], [2.14, 0.76]], planta: [[-2.16, 0.09], [-1.6, 0.01], [-0.9, 0], [1.3, 0], [2.14, 0.12]],
      arcos: [{ z: -1.3, r: 0.4, y: 0.32 }, { z: 1.32, r: 0.4, y: 0.32 }], tampa: [[-2.16, -1.29], [0.95, 2.14]] };
    var L = lataria(o, D, cor), s;
    cabine(o, { za: 0.97, zb: 0.32, zc: -0.88, zd: -1.42, y0: 0.905, y1: 1.4, w0: 0.8, w1: 0.62, zp: -0.22, zt: -0.05 }, cor, op.vidro || COR.vidro, op.quebrado || 0);
    parachoque(o, 2.14, 1, 0.3, 0.84, 0.17, op.para || 0x4b4f51); parachoque(o, -2.16, -1, 0.32, 0.84, 0.17, op.para || 0x4b4f51);
    // grade com frisos, faróis e placa
    folha(o, [-0.4, 0.55, 2.146, 0.4, 0.55, 2.146, 0.38, 0.72, 2.146, -0.38, 0.72, 2.146], ESCURO, 0, 0, 1); for (s = 0; s < 3; s++) folha(o, [-0.38, 0.575 + s * 0.045, 2.151, 0.38, 0.575 + s * 0.045, 2.151, 0.38, 0.59 + s * 0.045, 2.151, -0.38, 0.59 + s * 0.045, 2.151], COR.metal, 0, 0, 1);
    for (s = -1; s <= 1; s += 2) {
      if (!(op.semFarol && s > 0)) disco(o, s * 0.55, 0.635, 2.14, 0.085, COR.luz, 1); else cil(o, s * 0.55, 0.635, 2.14, 0.09, 0.09, 0.003, 8, ESCURO, 'z', 2);
      cl(o, s * 0.56 - 0.16, 0.6, -2.185, s * 0.56 + 0.16, 0.73, -2.15, COR.lanterna, 63 - 16); cl(o, s * 0.44 - 0.04, 0.6, -2.187, s * 0.44 + 0.04, 0.73, -2.18, COR.luz, 32);
      folha(o, [s * L.x(0.0, 0.76) + s * 0.005, 0.75, -0.02, s * L.x(0.0, 0.76) + s * 0.03, 0.755, -0.03, s * L.x(0.0, 0.79) + s * 0.03, 0.785, -0.15, s * L.x(0.0, 0.79) + s * 0.005, 0.785, -0.16], COR.metal, s, 0.3, 0);
    }
    cl(o, -0.2, 0.5, -2.175, 0.2, 0.6, -2.165, COR.brancoSujo, 32); cl(o, -0.2, 0.35, 2.24, 0.2, 0.44, 2.245, COR.brancoSujo, 16);
    linhaPorta(o, L, 0.86, 0.36, 0.89); linhaPorta(o, L, -0.24, 0.3, 0.9); linhaPorta(o, L, -0.93, 0.5, 0.9);
    dois(o, [D.larg + 0.004, 0.585, -0.86, D.larg + 0.004, 0.585, 0.88, D.larg + 0.012, 0.615, 0.88, D.larg + 0.012, 0.615, -0.86], op.friso || 0x3a3d3e, 1, 0, 0);          // friso
    if (!op.semEspelho) retrovisor(o, 0.78, 0.95, 0.74, cor);
    return L;
  }

  // Pneu com ombro e calota: 10 lados. `cor` da roda; a face de dentro é simples.
  function roda(o, r, l, lados, corRoda, murcho, simples) {
    var h = l / 2;
    torno(o, 'x', lados, [[-h, 0, 0, r * 0.93, r * 0.93, BORRACHA, 2], [-h * 0.55, 0, 0, r, r, 0x232323, 2], [h * 0.55, 0, 0, r, r, BORRACHA, 2], [h, 0, 0, r * 0.93, r * 0.93, 0x303030, 2], [h * 1.02, 0, 0, r * 0.62, r * 0.62, 0x47494a, 2], [h * 0.7, 0, 0, r * 0.56, r * 0.56, corRoda, 2], [h * 0.95, 0, 0, r * 0.2, r * 0.2, corRoda, 2]], { tampas: 3, suave: 0.6, miolo: [-h * 4, 0, 0] });
    for (var i = 0; i < (simples ? 0 : 5); i++) { var a = i * 1.2566, c = Math.cos(a) * r * 0.4, s = Math.sin(a) * r * 0.4; cil(o, h * 0.82, s, c, r * 0.07, r * 0.07, 0.006, 4, ESCURO, 'x', 2); }
    if (murcho) for (i = 1; i < o.p.length; i += 3) if (o.p[i] < -r * 0.7) { o.p[i] = -r * 0.7; o.p[i - 1] *= 1.18; }
  }
  function rodaFina(o, r, l, lados, raios) {            // bicicleta e moto: aro aberto com raios
    torno(o, 'x', lados, [[-l / 2, 0, 0, r * 0.86, r * 0.86, BORRACHA, 2], [0, 0, 0, r, r, BORRACHA, 2], [l / 2, 0, 0, r * 0.86, r * 0.86, 0x77797a, 2], [0, 0, 0, r * 0.82, r * 0.82, 0x77797a, 2], [-l / 2, 0, 0, r * 0.86, r * 0.86, BORRACHA, 2]], { tampas: 0, suave: 0.6 });
    cil(o, -l * 0.7, 0, 0, r * 0.1, r * 0.1, l * 1.4, 6, COR.metalEscuro, 'x', 3);
    for (var i = 0; i < raios; i++) { var a = i * Math.PI / raios, c = Math.cos(a) * r * 0.84, s = Math.sin(a) * r * 0.84, e = 0.004, cc = -Math.sin(a) * e, ss = Math.cos(a) * e; K.folhaDupla(o, [0, s - ss, c - cc, 0, s + ss, c + cc, 0, -s + ss, -c + cc, 0, -s - ss, -c - cc], 0x9a9c9b, 1, 0, 0); }
  }

  // A cabine do caminhão da frente, com a porta do motorista (+X) escancarada: colunas, banco, painel, volante. O
  // porta-luvas fica na ponta do painel, virado para quem está do lado de fora; a boca e a tampa são de Cenas.
  function cabineAberta(o, L, hw, w1, z0, z1, y1, y2) {
    var E = 0x25282a, B = 0x5b5140, T = 0x3b4033, i;
    folha(o, [hw, 1.16, z0, hw, 1.16, z0 + 0.13, hw, y1, z0 + 0.13, w1, y2, z0 + 0.13, w1, y2, z0, hw, y1, z0], L, 1, 0, 0); folha(o, [hw, 1.16, 3.42, hw, 1.16, z1 + 0.03, hw, y1, z1, hw, y1, 3.42], L, 1, 0, 0); folha(o, [hw, y1, 3.42, hw, y1, z1, w1, y2, 3.22, w1, y2, 3.1], L, 1, 0.1, 0); folha(o, [w1 + 0.012, y2 - 0.09, z0, w1 + 0.012, y2 - 0.09, 3.22, w1, y2, 3.22, w1, y2, z0], L, 1, 0, 0);
    folha(o, [hw, 1.16, z0 + 0.13, w1, y2, z0 + 0.13, w1 - 0.1, y2, z0 + 0.13, hw - 0.1, 1.16, z0 + 0.13], E, 0, 0, 1); folha(o, [hw, 1.16, 3.42, hw, y1, 3.42, w1, y2, 3.1, w1 - 0.08, y2, 3.1, hw - 0.1, y1, 3.42, hw - 0.1, 1.16, 3.42], E, 0, 0, -1);
    folha(o, [-hw, 1.17, z0, hw, 1.17, z0, hw, 1.17, z1, -hw, 1.17, z1], E, 0, 1, 0); folha(o, [-w1, y2 - 0.02, z0, w1, y2 - 0.02, z0, w1, y2 - 0.02, 3.22, -w1, y2 - 0.02, 3.22], T, 0, -1, 0); folha(o, [-hw, 1.17, z0 + 0.02, hw, 1.17, z0 + 0.02, w1, y2, z0 + 0.02, -w1, y2, z0 + 0.02], T, 0, 0, 1); folha(o, [-hw + 0.02, 1.17, z0, -hw + 0.02, 1.17, z1, -hw + 0.02, y1, z1, -hw + 0.02, y1, z0], T, 1, 0, 0);
    K.chanfrada(o, -0.98, 1.17, 1.72, 0.98, 1.46, 2.34, 0.05, B); K.transformar(o, 0, 1.44, 1.78, -0.16, 0, 0); K.chanfrada(o, -0.98, 0, -0.08, 0.98, 0.72, 0.08, 0.05, B, 0x6a5e4a); K.semTransformar(o); for (i = -1; i <= 1; i++) cl(o, i * 0.5 - 0.006, 1.46, 1.86, i * 0.5 + 0.006, 1.466, 2.3, E, 4);
    folha(o, [0.3, 1.468, 2.0, 0.62, 1.468, 1.95, 0.7, 1.468, 2.2, 0.38, 1.468, 2.26], 0xa08a5c, 0, 1, 0);                                    // o mapa rodoviário largado no banco
    K.perfil(o, [2.98, 1.3, 3.5, 1.2, 3.5, 1.66, 3.12, 1.7, 2.98, 1.6], -hw + 0.03, 0.96, 'x', 0x43493d, 0x3a4035, [null, false, null, null, null], 2);
    for (i = 0; i < 3; i++) cil(o, -0.1 + i * 0.13, 1.52 + (i & 1) * 0.02, 2.96, 0.045, 0.045, 0.025, 8, 0xb9b8a8, 'z', 1, 0, E); cl(o, -0.75, 1.42, 2.965, -0.35, 1.56, 2.985, E, 32);
    galho(o, [[0.42, 1.3, 3.05, 0.03], [0.42, 1.68, 2.74, 0.025]], 5, E); var R = []; for (i = 0; i <= 10; i++) { var a = i * Math.PI / 5; R.push([0.42 + Math.cos(a) * 0.24, 1.69 + Math.sin(a) * 0.15, 2.73 + Math.sin(a) * 0.18, 0.016]); } galho(o, R, 4, E); barra(o, 0.19, 1.69, 2.73, 0.65, 1.69, 2.73, 0.03, 0.015, E); galho(o, [[0.05, 1.17, 2.6, 0.014], [0.08, 1.62, 2.5, 0.012]], 4, COR.metal); K.bolha(o, 0.08, 1.65, 2.495, 0.03, 0.03, 0.03, 6, E, 0, 1);
    // a porta, presa na coluna da frente e aberta de vez
    K.transformar(o, hw + 0.01, 0, 3.4, 0, -1.25, 0); cl(o, -0.02, 1.0, -1.72, 0.025, y1, 0, L, 63); cl(o, -0.03, 1.1, -1.62, -0.021, y1 - 0.08, -0.1, T, 2); cl(o, -0.055, 1.42, -1.1, -0.03, 1.47, -0.6, E, 63); for (i = 0; i < 2; i++) barra(o, 0, y1, i ? -1.69 : -0.05, -0.1, y2 - 0.06, i ? -1.67 : -0.2, 0.05, 0.05, L); barra(o, -0.1, y2 - 0.06, -1.67, -0.1, y2 - 0.06, -0.2, 0.05, 0.05, L); cl(o, 0.026, 1.4, -1.62, 0.05, 1.45, -1.44, COR.metal, 63); K.semTransformar(o);
  }
  function caminhao(o, op) {
    op = op || {};
    var L = op.cor || 0x5a6650, P = 0x3e4244, s, i, hw = 1.12; lata(o, L); o.tipos[0x767455] = o.tipos[0x66644a] = 10; o.tipos[0x685a45] = o.tipos[0x776752] = 9.5; // lona é pano, carroceria é tábua deitada
    // chassi, tanque, eixos
    for (s = -1; s <= 1; s += 2) cl(o, s * 0.42 - 0.06, 0.62, -3.9, s * 0.42 + 0.06, 0.84, 3.3, ESCURO); cil(o, 0.72, 0.62, 0.55, 0.24, 0.24, 0.9, 8, 0x5a5c5a, 'z', 3); cl(o, -1.02, 0.42, 0.55, -0.6, 0.82, 1.35, P);
    [2.35, -1.75, -2.85].forEach(function (z) { barra(o, -0.95, 0.5, z, 0.95, 0.5, z, 0.12, 0.12, ESCURO); });
    // cabine avançada: caixa que afina em cima, com para-brisa inclinado
    var S = [[1.5, 0.75, 3.55, 1.55]], z0 = S[0][0], z1 = S[0][2], y1 = 1.62, y2 = 2.55, w1 = 1.0;
    K.perfil(o, [z0, 0.75, 1.75, 0.75, 1.83, 1.02, 2.12, 1.16, 2.58, 1.16, 2.87, 1.02, 2.95, 0.62, z1, 0.62, z1 + 0.04, 1.1, z1, y1, z0, y1].slice(0, 0).concat([z0, 1.16, z1 + 0.03, 1.16, z1, y1, z0, y1]), -hw, hw, 'x', L, L, op.aberta ? [false, null, false, false] : [false, null, false, null], op.aberta ? 1 : 3);
    for (s = -1; s <= 1; s += 2) {
      var x = s * hw; folha(o, [x, 0.75, z0, x, 0.75, 1.75, x, 1.0, 1.8, x, 1.16, 1.95, x, 1.16, z0], L, s, 0, 0); folha(o, [x, 0.6, 2.95, x, 0.6, z1, x, 1.16, z1 + 0.03, x, 1.16, 2.75, x, 1.0, 2.9], L, s, 0, 0);
      folha(o, [x, 1.0, 1.8, x, 1.16, 1.95, x - s * 0.4, 1.16, 1.95, x - s * 0.4, 1.0, 1.8], ESCURO, 0, -1, 0.5); folha(o, [x, 1.16, 1.95, x, 1.16, 2.75, x - s * 0.4, 1.16, 2.75, x - s * 0.4, 1.16, 1.95], ESCURO, 0, -1, 0); folha(o, [x, 1.0, 2.9, x, 1.16, 2.75, x - s * 0.4, 1.16, 2.75, x - s * 0.4, 1.0, 2.9], ESCURO, 0, -1, -0.5);
      folha(o, [x - s * 0.4, 0.6, 1.75, x - s * 0.4, 0.6, 2.95, x - s * 0.4, 1.16, 2.95, x - s * 0.4, 1.16, 1.75], ESCURO, s, 0, 0);
      if (op.aberta && s > 0) cabineAberta(o, L, hw, w1, z0, z1, y1, y2); else moldura(o, [x, y1, z0, x, y1, z1, s * w1, y2, 3.22, s * w1, y2, z0], [0.11, 0.1], L, op.quebrado && s > 0 ? ESCURO : COR.vidro, 0.02, s, 0.1, 0);
      if (!(op.aberta && s > 0)) folha(o, [x + s * 0.004, 0.8, 1.9 - 0.12, x + s * 0.004, 0.8, 1.9 - 0.105, x + s * 0.004, 1.6, 1.9 - 0.105, x + s * 0.004, 1.6, 1.9 - 0.12], ESCURO, s, 0, 0); cl(o, x + (s > 0 ? 0 : -0.03), 1.42, 1.85, x + (s > 0 ? 0.03 : 0), 1.46, 2.02, COR.metal);
      disco(o, s * 0.82, 0.98, z1 + 0.02, 0.12, op.quebrado && s > 0 ? ESCURO : COR.luz, 1); cl(o, s * 0.98 - 0.08, 1.2, z1 + 0.0, s * 0.98 + 0.08, 1.27, z1 + 0.045, 0xa8743a, 16 + 4 + 1 + 2);
      barra(o, x, 1.75, 3.35, x + s * 0.2, 1.95, 3.42, 0.03, 0.03, ESCURO); cl(o, x + s * 0.2 - 0.08, 1.75, 3.38, x + s * 0.2 + 0.08, 2.2, 3.45, ESCURO);
      cl(o, s * 0.86 - 0.18, 0.66, -4.02, s * 0.86 + 0.18, 0.8, -3.96, COR.lanterna, 63 - 16);
    }
    folha(o, [-hw, 0.6, z1, hw, 0.6, z1, hw, 1.16, z1 + 0.03, -hw, 1.16, z1 + 0.03], L, 0, 0, 1);
    moldura(o, [-hw, y1, z1, hw, y1, z1, w1, y2, 3.22, -w1, y2, 3.22], [0.06, 0.12], L, COR.vidro, 0.02, 0, 0.3, 1); cl(o, -0.02, y1 + 0.1, 3.42, 0.02, y2 - 0.1, 3.44, L, 0);
    folha(o, [-hw, 0.8, z0, hw, 0.8, z0, hw, y1, z0, -hw, y1, z0], L, 0, 0, -1); folha(o, [-hw, y1, z0, hw, y1, z0, w1, y2, z0, -w1, y2, z0], L, 0, 0, -1);
    K.perfil(o, [-w1, y2, w1, y2, w1 - 0.12, y2 + 0.09, -w1 + 0.12, y2 + 0.09], z0, 3.22, 'z', L, L, [false]);
    for (i = 0; i < 4; i++) cl(o, -0.6, 0.84 + i * 0.085, z1 + 0.01, 0.6, 0.89 + i * 0.085, z1 + 0.045, ESCURO, 16 + 4 + 8);
    // limpadores, moldura da grade, frestas da porta, maçaneta, estribo e barro atrás da roda
    for (s = -1; s <= 1; s += 2) { folha(o, [s * 0.12 + 0.05, y1 + 0.1, 3.525, s * 0.12 + 0.07, y1 + 0.09, 3.53, s * 0.12 + 0.54, y1 + 0.4, 3.42, s * 0.12 + 0.52, y1 + 0.42, 3.415], ESCURO, 0, 0.4, 1); cl(o, s * 0.63 - 0.02, 0.8, z1 + 0.02, s * 0.63 + 0.02, 1.2, z1 + 0.055, 0x6d7270, 63 - 32); if (!(op.aberta && s > 0)) { folha(o, [s * (hw + 0.004), 1.17, 3.36, s * (hw + 0.004), 1.17, 3.375, s * (hw + 0.004), y1, 3.375, s * (hw + 0.004), y1, 3.36], ESCURO, s, 0, 0); folha(o, [s * (hw + 0.004), y1 - 0.03, 1.79, s * (hw + 0.004), y1 - 0.03, 3.36, s * (hw + 0.004), y1 - 0.015, 3.36, s * (hw + 0.004), y1 - 0.015, 1.79], ESCURO, s, 0, 0); } }
    cl(o, -0.65, 1.19, z1 + 0.02, 0.65, 1.225, z1 + 0.055, 0x6d7270, 63 - 32); for (s = -1; s <= 1; s += 2) { folha(o, [s * 0.8, 0.32, -3.5, s * 1.14, 0.32, -3.5, s * 1.14, 0.8, -3.48, s * 0.8, 0.8, -3.48], 0x1f2020, 0, 0, -1); folha(o, [s * 0.8, 0.32, -3.5, s * 1.14, 0.32, -3.5, s * 1.14, 0.8, -3.48, s * 0.8, 0.8, -3.48], 0x1f2020, 0, 0, 1); }
    parachoque(o, z1 + 0.02, 1, 0.46, hw + 0.02, 0.24, P); cl(o, -0.24, 0.52, z1 + 0.13, 0.24, 0.64, z1 + 0.135, COR.brancoSujo, 16);
    // carroceria de madeira com lona em arco
    var M = 0x685a45, A = [[-1.2, 1.5], [-1.2, 2.45], [-0.98, 2.86], [-0.5, 3.06], [0.5, 3.06], [0.98, 2.86], [1.2, 2.45], [1.2, 1.5]], T = [1.32, 0.0, -1.3, -2.6, -3.94], C = 0x767455, k;
    cl(o, -1.22, 0.86, -3.98, 1.22, 1.0, 1.36, M, 63 - 8);
    if (op.rasgada) { // tombado, o fundo é a primeira coisa que se vê: tábuas, travessas, ferrugem, freio e cardã
      var PF = [0x5b4b36, 0x4a3c2b, 0x665540, 0x52432f, 0x3f3325];
      for (i = 0; i < 9; i++) for (k = 0; k < 3; k++) { var tx = -1.22 + i * 0.2711, tz = -3.98 + k * 1.78; folha(o, [tx + 0.008, 0.86, tz, tx + 0.263, 0.86, tz, tx + 0.263, 0.86, tz + 1.78, tx + 0.008, 0.86, tz + 1.78], PF[(i * 2 + k * 3) % 5], 0, -1, 0); }
      folha(o, [-1.22, 0.866, -3.98, 1.22, 0.866, -3.98, 1.22, 0.866, 1.36, -1.22, 0.866, 1.36], 0x15120e, 0, -1, 0);
      for (i = 0; i < 7; i++) cl(o, -1.2, 0.79, -3.85 + i * 0.84, 1.2, 0.86, -3.76 + i * 0.84, i % 3 === 1 ? COR.ferrugem : 0x4d4038, 63 - 4);
      galho(o, [[0, 0.62, 2.2, 0.05], [0, 0.55, 0.2, 0.055], [0, 0.52, -1.7, 0.05]], 6, 0x5a5550); K.bolha(o, 0, 0.5, -1.75, 0.2, 0.19, 0.22, 7, 0x3a3836, 0.05, 2); K.bolha(o, 0, 0.5, -2.85, 0.2, 0.19, 0.22, 7, 0x3a3836, 0.05, 3);
      galho(o, [[-0.3, 0.68, 2.4, 0.035], [-0.72, 0.66, 1.5, 0.035], [-0.78, 0.66, -0.3, 0.04], [-0.8, 0.7, -3.7, 0.035]], 5, COR.ferrugem); cil(o, -0.78, 0.66, -0.9, 0.12, 0.12, 0.8, 8, 0x7a5038, 'z', 3);     // escapamento e silencioso
      for (s = -1; s <= 1; s += 2) for (i = 0; i < 2; i++) barra(o, s * 0.62, 0.66, -3.5 + i * 4.9 - (i ? 0 : 0), s * 0.62, 0.66, -1.1 + i * 4.3, 0.1, 0.05, 0x45403c);                                      // feixes de mola
    } else folha(o, [-1.22, 0.86, -3.98, 1.22, 0.86, -3.98, 1.22, 0.86, 1.36, -1.22, 0.86, 1.36], 0x4a3c2b, 0, -1, 0);
    for (s = -1; s <= 1; s += 2) for (i = 0; i < 3; i++) { cl(o, s * 1.2 - 0.03, 1.01 + i * 0.18, -3.96, s * 1.2 + 0.03, 1.17 + i * 0.18, 1.34, i % 2 ? M : 0x776752, 1 + 2 + 4 + 16 + 32); }
    for (s = -1; s <= 1; s += 2) for (i = 0; i < 4; i++) cl(o, s * 1.24 - 0.02, 0.9, -3.8 + i * 1.65, s * 1.24 + 0.02, 1.54, -3.7 + i * 1.65, P, s > 0 ? 1 + 4 + 16 + 32 : 2 + 4 + 16 + 32);
    for (i = 0; i < 3; i++) cl(o, -1.17, 1.01 + i * 0.18, -3.98, 1.17, 1.17 + i * 0.18, -3.92, i % 2 ? M : 0x776752, 4 + 16 + 32); folha(o, [-1.17, 1.0, 1.33, 1.17, 1.0, 1.33, 1.17, 1.56, 1.33, -1.17, 1.56, 1.33], M, 0, 0, 1);
    var lona0 = o.p.length / 3;
    for (k = 0; k < 4; k++) for (i = 0; i < 7; i++) {   // a lona afunda entre os arcos
      if (op.rasgada && (k * 7 + i) % 9 === 4) continue;
      var za = T[k], zb = T[k + 1], zm = (za + zb) / 2, f = i > 0 && i < 6 ? 0.94 : 0.975, a = A[i], b = A[i + 1], ma = [a[0] * f, 1.5 + (a[1] - 1.5) * f], mb = [b[0] * f, 1.5 + (b[1] - 1.5) * f], nx = (a[0] + b[0]) / 2, ny = Math.max(0, (a[1] + b[1]) / 2 - 2.2);
      K.folhaDupla(o, [a[0], a[1], za, b[0], b[1], za, mb[0], mb[1], zm, ma[0], ma[1], zm], C, nx, ny, 0); K.folhaDupla(o, [ma[0], ma[1], zm, mb[0], mb[1], zm, b[0], b[1], zb, a[0], a[1], zb], C, nx, ny, 0);
    }
    var F = [], G = []; for (i = 0; i < 8; i++) F.push(A[i][0], A[i][1], 1.33); K.folhaDupla(o, F, 0x66644a, 0, 0, 1);
    G = [-1.2, 1.5, -3.94, -1.2, 2.45, -3.94, -0.98, 2.86, -3.94, -0.5, 3.06, -3.94, -0.35, 1.6, -3.97]; K.folhaDupla(o, G, 0x66644a, 0, 0, -1);                              // aba de trás, meio aberta
    for (s = -1; s <= 1; s += 2) for (i = 0; i < 9; i++) { var zq = 1.2 - i * 0.6; K.folhaDupla(o, [s * 1.225, 1.62, zq, s * 1.225, 1.62, zq - 0.022, s * 1.25, 1.2, zq - 0.3, s * 1.25, 1.2, zq - 0.278], 0x9a8f72, s, 0, 0); K.folhaDupla(o, [s * 1.225, 1.62, zq - 0.578, s * 1.225, 1.62, zq - 0.6, s * 1.25, 1.2, zq - 0.3, s * 1.25, 1.2, zq - 0.278], 0x9a8f72, s, 0, 0); } // corda que amarra a lona aos ganchos
    o.semFerrugem = [lona0, o.p.length / 3];
    folha(o, [-1.15, 1.02, -3.9, 1.15, 1.02, -3.9, 1.15, 1.02, 1.3, -1.15, 1.02, 1.3], 0x4a3d2a, 0, 1, 0);
  }
  var RODAS_CAMINHAO = [[1.0, 2.35, 1], [-1.0, 2.35, 1], [0.98, -1.75, 0], [-0.98, -1.75, 0], [0.98, -2.85, 0], [-0.98, -2.85, 0]];
  function quatro(x, y, zf, zt) { return [[x, zf, 1], [-x, zf, 1], [x, zt, 0], [-x, zt, 0]].map(function (r) { return { x: r[0], y: y, z: r[1], esterca: !!r[2], giro: r[0] < 0 ? Math.PI : 0 }; }); }

  // Sedã, picape e caminhão daqui são cenário e não andam: vidro estourado, sem farol, pneu no chão, muita ferrugem.
  // Os que se dirigem (55-malhas-dirigiveis.js) são inteiros, e é assim que se reconhece um do outro de longe.
  // ── a tabela ─────────────────────────────────────────────────────────────────────────────
  var VEICULOS = {
    'bicicleta': function (o) {
      var q = 0x7a463c, t = 0.017, s;
      function tubo(P, c, l) { galho(o, P, l || 5, c || q, { suave: 1.2 }); }
      tubo([[0, 0.3, -0.05, t], [0, 0.86, -0.2, t]]); tubo([[0, 0.78, -0.18, t], [0, 0.82, 0.36, t]]); tubo([[0, 0.3, -0.05, 0.02], [0, 0.76, 0.38, 0.02]]); tubo([[0, 0.7, 0.4, 0.022], [0, 0.98, 0.33, 0.016]], COR.metalEscuro);
      for (s = -1; s <= 1; s += 2) { tubo([[s * 0.035, 0.74, 0.39, 0.013], [s * 0.04, 0.5, 0.46, 0.012], [s * 0.04, 0.34, 0.54, 0.01]], q, 4); tubo([[s * 0.03, 0.3, -0.05, 0.011], [s * 0.045, 0.34, -0.52, 0.01]], q, 4); tubo([[s * 0.02, 0.8, -0.18, 0.01], [s * 0.045, 0.34, -0.52, 0.01]], q, 4); }
      tubo([[-0.29, 0.98, 0.2, 0.013], [-0.24, 1.02, 0.31, 0.013], [0, 0.98, 0.34, 0.013], [0.24, 1.02, 0.31, 0.013], [0.29, 0.98, 0.2, 0.013]], COR.metal);
      for (s = -1; s <= 1; s += 2) tubo([[s * 0.295, 0.976, 0.19, 0.018], [s * 0.255, 1.01, 0.28, 0.018]], ESCURO);
      K.perfil(o, [-0.07, -0.33, 0.07, -0.33, 0.075, -0.24, 0.02, -0.06, -0.02, -0.06, -0.075, -0.24], 0.87, 0.92, 'y', 0x3a2c22);
      cil(o, 0.03, 0.3, -0.05, 0.085, 0.085, 0.008, 9, COR.metal, 'x', 3); barra(o, 0.05, 0.3, -0.05, 0.055, 0.16, 0.03, 0.014, 0.02, COR.metalEscuro); barra(o, -0.05, 0.3, -0.05, -0.055, 0.44, -0.13, 0.014, 0.02, COR.metalEscuro);
      cl(o, 0.06, 0.145, -0.01, 0.15, 0.17, 0.07, ESCURO); cl(o, -0.15, 0.43, -0.17, -0.06, 0.455, -0.09, ESCURO); barra(o, 0.045, 0.375, -0.06, 0.045, 0.375, -0.5, 0.006, 0.01, ESCURO); barra(o, 0.045, 0.22, -0.06, 0.045, 0.305, -0.5, 0.006, 0.01, ESCURO);
      cl(o, -0.09, 0.68, -0.72, 0.09, 0.7, -0.3, COR.metalEscuro); for (s = -1; s <= 1; s += 2) barra(o, s * 0.06, 0.34, -0.52, s * 0.07, 0.68, -0.56, 0.012, 0.012, COR.metalEscuro);                          // garupa
      cil(o, 0, 0.86, 0.42, 0.045, 0.05, 0.05, 7, COR.luz, 'z', 3, 0, COR.metal);
      return { raio: 0.34, fazRoda: function (r) { rodaFina(r, 0.34, 0.04, 12, 5); }, rodas: [{ x: 0, y: 0.34, z: 0.54, esterca: true, giro: 0 }, { x: 0, y: 0.34, z: -0.52, esterca: false, giro: 0 }], assento: { x: 0, y: 0.92, z: -0.2 }, comprimento: 1.75, largura: 0.6, ferrugem: 0.36 };
    },
    'moto': function (o) {
      var q = 0x55624c, s, i;
      function tubo(P, c, l) { galho(o, P, l || 5, c || COR.metalEscuro, { suave: 1.2 }); }
      for (s = -1; s <= 1; s += 2) {
        tubo([[s * 0.09, 0.3, 0.72, 0.026], [s * 0.09, 0.62, 0.6, 0.026], [s * 0.085, 0.98, 0.45, 0.02]], COR.metal, 6); tubo([[s * 0.1, 0.42, -0.12, 0.024], [s * 0.1, 0.3, -0.7, 0.022]]);
        tubo([[s * 0.13, 0.32, -0.6, 0.02], [s * 0.12, 0.72, -0.5, 0.028]], COR.metal); tubo([[s * 0.06, 0.88, 0.38, 0.022], [s * 0.1, 0.4, 0.3, 0.02], [s * 0.1, 0.24, 0.05, 0.02], [s * 0.1, 0.34, -0.25, 0.02]]);
        tubo([[0, 1.0, 0.4, 0.015], [s * 0.2, 1.08, 0.38, 0.015], [s * 0.36, 1.04, 0.26, 0.015]], COR.metal); tubo([[s * 0.27, 1.065, 0.325, 0.021], [s * 0.38, 1.035, 0.245, 0.021]], ESCURO);
        cil(o, s * 0.3, 1.2, 0.3, 0.045, 0.045, 0.012, 7, COR.metalEscuro, 'z', 3); tubo([[s * 0.25, 1.07, 0.34, 0.006], [s * 0.3, 1.18, 0.31, 0.006]], null, 3);
      }
      // motor com aletas
      K.chanfrada(o, -0.15, 0.22, -0.2, 0.15, 0.42, 0.2, 0.03, 0x5b6062); for (i = 0; i < 4; i++) cl(o, -0.115, 0.43 + i * 0.05, -0.02, 0.115, 0.455 + i * 0.05, 0.22, i % 2 ? COR.metal : COR.metalEscuro); cil(o, 0.13, 0.33, -0.08, 0.09, 0.08, 0.06, 8, COR.metal, 'x', 2); cil(o, -0.19, 0.33, -0.08, 0.08, 0.09, 0.06, 8, COR.metal, 'x', 1);
      torno(o, 'z', 8, [[-0.12, 0, 0.8, 0.09, 0.07, q, 2.6], [0.02, 0, 0.83, 0.15, 0.11, q, 2.6], [0.26, 0, 0.84, 0.16, 0.12, q, 2.6], [0.42, 0, 0.84, 0.08, 0.07, q, 2.6]], { suave: 0.9, giro: 0.39 }); cil(o, 0, 0.945, 0.2, 0.035, 0.035, 0.02, 7, COR.metal, 'y', 2);        // tanque
      K.perfil(o, [-0.82, 0.86, -0.72, 0.76, -0.12, 0.76, -0.06, 0.83, -0.3, 0.84, -0.5, 0.88, -0.78, 0.92], -0.13, 0.13, 'x', 0x2b2521);
      // para-lamas, farol, lanterna, escapamento
      for (i = 0; i < 4; i++) { var a = 0.35 + i * 0.5, b = a + 0.5; K.folhaDupla(o, [-0.08, 0.3 + Math.sin(a) * 0.36, 0.72 - Math.cos(a) * 0.36, 0.08, 0.3 + Math.sin(a) * 0.36, 0.72 - Math.cos(a) * 0.36, 0.08, 0.3 + Math.sin(b) * 0.36, 0.72 - Math.cos(b) * 0.36, -0.08, 0.3 + Math.sin(b) * 0.36, 0.72 - Math.cos(b) * 0.36], q, 0, Math.sin(a + 0.25), -Math.cos(a + 0.25)); if (i < 3) { a += 0.6; b += 0.6; K.folhaDupla(o, [-0.09, 0.32 + Math.sin(a) * 0.38, -0.7 - Math.cos(a) * 0.38, 0.09, 0.32 + Math.sin(a) * 0.38, -0.7 - Math.cos(a) * 0.38, 0.09, 0.32 + Math.sin(b) * 0.38, -0.7 - Math.cos(b) * 0.38, -0.09, 0.32 + Math.sin(b) * 0.38, -0.7 - Math.cos(b) * 0.38], q, 0, 1, -0.2); } }
      torno(o, 'z', 8, [[0.44, 0, 0.9, 0.05, 0.05, COR.metalEscuro, 2], [0.54, 0, 0.9, 0.095, 0.095, COR.metal, 2], [0.565, 0, 0.9, 0.08, 0.08, COR.luz, 2]], { tampas: 3 }); cl(o, -0.06, 0.74, -0.98, 0.06, 0.81, -0.93, COR.lanterna);
      tubo([[0.08, 0.46, 0.2, 0.025], [0.17, 0.26, 0.26, 0.025], [0.19, 0.22, -0.1, 0.025], [0.2, 0.28, -0.35, 0.04], [0.21, 0.36, -0.88, 0.045]], 0x7d6a58, 6); cil(o, 0.21, 0.362, -0.9, 0.034, 0.034, 0.02, 6, ESCURO, 'z', 1);
      return { raio: 0.31, fazRoda: function (r) { rodaFina(r, 0.31, 0.12, 12, 4); cil(r, -0.05, 0, 0, 0.1, 0.1, 0.1, 8, COR.metal, 'x', 3); }, rodas: [{ x: 0, y: 0.31, z: 0.74, esterca: true, giro: 0 }, { x: 0, y: 0.31, z: -0.7, esterca: false, giro: 0 }], assento: { x: 0, y: 0.86, z: -0.3 }, comprimento: 2.05, largura: 0.76, ferrugem: 0.28 };
    },
    'sedan': function (o) {
      sedan(o, 0x5c6f78, { quebrado: 1, semFarol: true, semEspelho: true, para: 0x4d4640 });
      return { raio: 0.32, larguraRoda: 0.2, rodas: quatro(0.76, 0.32, 1.32, -1.3), assento: { x: 0.36, y: 0.75, z: 0.0 }, farois: [{ x: 0.55, y: 0.635, z: 2.18 }, { x: -0.55, y: 0.635, z: 2.18 }], comprimento: 4.5, largura: 1.75, ferrugem: 0.5, murcho: true };
    },
    'picape': function (o) {
      var L = 0x6d7458, s, i, D = { larg: 0.94, soleira: 0.36, vinco: 0.74, z0: -2.5, z1: 2.42, cinta: [[-2.5, 1.06], [-0.4, 1.06], [1.28, 1.08], [2.42, 0.98]], planta: [[-2.5, 0.02], [1.6, 0], [2.42, 0.07]], arcos: [{ z: -1.5, r: 0.48, y: 0.39 }, { z: 1.55, r: 0.48, y: 0.39 }], tampa: [[-0.41, -0.39], [1.27, 2.42]] };
      var P = lataria(o, D, L);
      cabine(o, { za: 1.3, zb: 0.78, zc: -0.3, zd: -0.38, y0: 1.07, y1: 1.62, w0: 0.88, w1: 0.72, zp: -0.38 }, L, COR.vidro, 1);
      // caçamba: paredes de dentro, borda, fundo com frisos e tampa
      var w = 0.8, y = 0.88, t = 1.06;
      for (s = -1; s <= 1; s += 2) { folha(o, [s * w, y, -2.42, s * w, y, -0.42, s * w, t, -0.42, s * w, t, -2.42], L, -s, 0, 0); folha(o, [s * w, t, -2.42, s * w, t, -0.42, s * 0.88, t, -0.42, s * 0.86, t, -2.5], L, 0, 1, 0); }
      folha(o, [-w, y, -2.42, w, y, -2.42, w, y, -0.42, -w, y, -0.42], 0x57503f, 0, 1, 0); folha(o, [-w, y, -0.42, w, y, -0.42, w, t, -0.42, -w, t, -0.42], L, 0, 0, -1); folha(o, [-w, y, -2.42, w, y, -2.42, w, t, -2.42, -w, t, -2.42], L, 0, 0, 1); folha(o, [-w, t, -2.42, w, t, -2.42, 0.86, t, -2.5, -0.86, t, -2.5], L, 0, 1, 0);
      for (i = 0; i < 4; i++) cl(o, -0.6 + i * 0.4 - 0.03, y, -2.4, -0.6 + i * 0.4 + 0.03, y + 0.02, -0.44, 0x6a624c, 1 + 2 + 4);
      moldura(o, [-0.7, 0.62, -2.503, 0.7, 0.62, -2.503, 0.7, 1.0, -2.503, -0.7, 1.0, -2.503], [0.03, 0.1], L, L, 0.02, 0, 0, -1);
      parachoque(o, 2.42, 1, 0.4, 0.93, 0.2, 0x494d4f); parachoque(o, -2.5, -1, 0.42, 0.93, 0.15, 0x494d4f);
      folha(o, [-0.46, 0.68, 2.426, 0.46, 0.68, 2.426, 0.46, 0.92, 2.426, -0.46, 0.92, 2.426], ESCURO, 0, 0, 1); for (i = 0; i < 5; i++) cl(o, -0.4 + i * 0.2 - 0.02, 0.69, 2.426, -0.4 + i * 0.2 + 0.02, 0.91, 2.445, COR.metal, 1 + 2 + 16);
      for (s = -1; s <= 1; s += 2) { disco(o, s * 0.64, 0.8, 2.42, 0.105, s > 0 ? ESCURO : 0x6b6a62, 1); cl(o, s * 0.8 - 0.06, 0.7, -2.52, s * 0.8 + 0.06, 0.94, -2.49, COR.lanterna, 63 - 16); }
      cl(o, -0.2, 0.45, 2.52, 0.2, 0.55, 2.525, COR.brancoSujo, 16); linhaPorta(o, P, 1.02, 0.44, 1.06); linhaPorta(o, P, -0.36, 0.42, 1.05);
      dois(o, [P.x(0, 0.92) + 0.006, 0.9, -0.12, P.x(0, 0.92) + 0.03, 0.905, -0.1, P.x(0, 0.94) + 0.03, 0.94, 0.03, P.x(0, 0.94) + 0.006, 0.945, 0.04], COR.metal, 1, 0.3, 0); 
      cil(o, 0.35, y + 0.08, -1.0, 0.27, 0.27, 0.15, 9, BORRACHA, 'y', 2, 0, 0x343536); cil(o, 0.35, y + 0.23, -1.0, 0.14, 0.14, 0.004, 8, COR.metal, 'y', 2);                              // estepe
      return { raio: 0.39, larguraRoda: 0.24, rodas: quatro(0.82, 0.39, 1.55, -1.5), assento: { x: 0.4, y: 0.9, z: 0.35 }, farois: [{ x: 0.64, y: 0.8, z: 2.46 }, { x: -0.64, y: 0.8, z: 2.46 }], comprimento: 5.2, largura: 1.9, ferrugem: 0.52, murcho: true };
    },
    'caminhao-aberto': function (o) { return VEICULOS.caminhao(o, true); },
    'caminhao': function (o, aberta) {
      caminhao(o, { quebrado: true, aberta: aberta === true });
      return { raio: 0.5, larguraRoda: 0.3, rodas: RODAS_CAMINHAO.map(function (r) { return { x: r[0], y: 0.5, z: r[1], esterca: !!r[2], giro: r[0] < 0 ? Math.PI : 0 }; }), assento: { x: 0.5, y: 1.35, z: 2.3 }, farois: [{ x: 0.82, y: 0.98, z: 3.6 }, { x: -0.82, y: 0.98, z: 3.6 }], comprimento: 7.8, largura: 2.5, ferrugem: 0.4, murcho: true };
    },
  };
  function sujo(ferrugem, alto) { return { tom: 0.08, escala: 0.7, umido: alto, corUmida: COR.sujeira, forcaUmida: 0.7, ferrugem: ferrugem, oc: 0.5, forca: 0.75, chao: true }; }

  function veiculo(id) {
    var fazer = VEICULOS[id];
    if (!fazer) return null;
    return K.guardar('veiculo|' + id, function () {
      var o = new Obra(), d, r = new Obra(), pequeno = id === 'moto' || id === 'bicicleta';
      o.variacao = 0.025; r.variacao = 0.03;
      d = fazer(o);
      var a = sujo(d.ferrugem, pequeno ? 0.3 : (id.indexOf('caminhao') === 0 ? 1.3 : 0.75)); if (pequeno) { a.escala = 0.25; a.oc = 0.2; a.forca = 0.55; }
      K.acabar(o, a);
      if (d.fazRoda) d.fazRoda(r); else roda(r, d.raio, d.larguraRoda, 10, d.murcho ? 0x6e5a4a : 0x8d9192, d.murcho);
      K.acabar(r, { tom: 0.08, escala: 0.2, ferrugem: 0.25, oc: 0.1, forca: 0.55 });
      var carroceria = K.geometria(o), g = K.geometria(r);
      return { carroceria: carroceria, roda: g, rodas: d.rodas, raioRoda: d.raio, assento: d.assento, farois: d.farois || [], comprimento: d.comprimento, largura: d.largura, arriado: d.murcho ? d.raio * 0.3 : 0, frente: '+Z',
        dispose: function () { carroceria.dispose(); g.dispose(); } };
    });
  }
  // Solta uma roda dentro de outra obra: (x,y,z), giro em Y e deitada (rz).
  function rodaSolta(o, x, y, z, ry, rz, r, l, murcho, base) {
    var t = new Obra(), m = new THREE.Matrix4(), n, i, v = new THREE.Vector3();
    t.variacao = 0.03; roda(t, r, l, 8, 0x7a5a48, murcho, true);
    m.makeRotationFromEuler(new THREE.Euler(0, ry || 0, rz || 0, 'YXZ')).setPosition(x, y, z); if (base) m.premultiply(base);
    n = new THREE.Matrix3().getNormalMatrix(m);
    for (i = 0; i < t.p.length; i += 3) { v.set(t.p[i], t.p[i + 1], t.p[i + 2]).applyMatrix4(m); o.p.push(v.x, v.y, v.z); if (o.h) o.h.push(BORRACHA); v.set(t.n[i], t.n[i + 1], t.n[i + 2]).applyMatrix3(n).normalize(); o.n.push(v.x, v.y, v.z); o.c.push(t.c[i], t.c[i + 1], t.c[i + 2]); }
  }

  // Carro abandonado: 0 enferrujado sobre pneus murchos, com mato entrando; 1 queimado, arriado no aro.
  K.registrar('sucata', 2, function (o, v) {
    o.variacao = 0.03;
    var base = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(v ? -0.02 : 0.03, 0, v ? 0.035 : -0.045, 'YXZ')).setPosition(0, v ? -0.2 : -0.1, 0);
    o.m = base.clone(); lata(o, v ? 0x4a4440 : 0x77766c);
    if (v) sedan(o, 0x4a4440, { vidro: ESCURO, quebrado: 2, para: 0x35302d, friso: 0x2a2725, semFarol: true, semEspelho: true });
    else sedan(o, 0x77766c, { quebrado: 1, para: 0x55504a, semFarol: true });
    K.semTransformar(o);
    if (!v) {
      rodaSolta(o, 0.76, 0.25, 1.32, 0, 0, 0.32, 0.2, true); rodaSolta(o, -0.76, 0.25, -1.3, Math.PI, 0, 0.32, 0.2, true); rodaSolta(o, -0.76, 0.25, 1.32, Math.PI, 0, 0.32, 0.2, true);
      rodaSolta(o, 1.45, 0.1, -1.5, 0.4, Math.PI / 2, 0.32, 0.2, false);                              // a que falta está no chão
    } else { cil(o, 0.7, 0.2, 1.32, 0.19, 0.19, 0.16, 8, COR.ferrugemEscura, 'x', 3); cil(o, -0.86, 0.2, 1.32, 0.19, 0.19, 0.16, 8, COR.ferrugemEscura, 'x', 3); cil(o, 0.7, 0.2, -1.3, 0.19, 0.19, 0.16, 8, COR.ferrugemEscura, 'x', 3); }
    // capô aberto e torto
    o.m = base.clone(); K.folhaDupla(o, [-0.72, 0.95, 0.98, 0.72, 0.95, 0.98, 0.66, 1.62, 1.55, -0.66, 1.68, 1.5], v ? 0x4a4440 : 0x7a5a42, 0, 0.6, -0.7); folha(o, [-0.62, 0.945, 1.05, 0.62, 0.945, 1.05, 0.55, 0.83, 2.05, -0.55, 0.83, 2.05], ESCURO, 0, 1, 0.1); K.semTransformar(o);
  }, function (v) { return { tom: 0.12, escala: 0.7, umido: 0.8, corUmida: v ? 0x3a332c : COR.sujeira, forcaUmida: 0.7, ferrugem: v ? 0.42 : 0.4, oc: 0.5, forca: 0.8, chao: true }; });

  // O caminhão do comboio, deitado sobre o lado esquerdo do motorista (+X para baixo), lona rasgada.
  K.registrar('caminhao-tombado', 1, function (o) {
    o.variacao = 0.03;
    var base = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.0, 0, -Math.PI / 2 + 0.05, 'YXZ')).setPosition(-1.3, 1.2, 0), i;
    o.m = base.clone(); caminhao(o, { quebrado: true, rasgada: true }); K.semTransformar(o);
    for (i = 0; i < 6; i++) { var r = RODAS_CAMINHAO[i]; rodaSolta(o, r[0], 0.5, r[1], r[0] < 0 ? Math.PI : 0, 0, 0.5, 0.3, false, base); }
    // carga espalhada
    o.m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, 0.5, 0, 'YXZ')).setPosition(2.6, 0, -2.4); K.chanfrada(o, -0.4, 0, -0.3, 0.4, 0.5, 0.3, 0.02, COR.madeira);
    o.m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, -0.3, 0.5, 'YXZ')).setPosition(2.3, 0.12, -4.6); K.chanfrada(o, -0.35, 0, -0.25, 0.35, 0.4, 0.25, 0.02, COR.verdeVelho); K.semTransformar(o);
  }, { tom: 0.1, escala: 0.9, umido: 0.5, corUmida: COR.sujeira, forcaUmida: 0.7, ferrugem: 0.3, oc: 0.7, forca: 0.75, chao: true });

  Malhas.veiculo = veiculo;
  Malhas.veiculos = Object.keys(VEICULOS).filter(function (k) { return k !== 'caminhao-aberto'; }); // este é a variação 2 do 'caminhao' do cenário
})();
