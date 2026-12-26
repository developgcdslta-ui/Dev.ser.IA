// Malhas · os veículos que se DIRIGEM (os parados do cenário são de 37-malhas-veiculos.js).
//
//   Malhas.dirigivel(id, nivel) → { corpo, vidro (ou null), rodas: [{x, y, z, dir}], raio, eixos, bitola, porta: {x, z},
//        volante: {x, y, z, inclina}, assento, olho, maos: [E, D], pes: [E, D], pedivela, comprimento, largura, altura }
//   nivel: 2 de perto, 1 o mesmo mais simples (qualidade baixa), 0 estacionado longe (vidro opaco, sem interior).
//
// Uma geometria só por veículo: cada vértice diz de que PEÇA é (atributo `peca`.x) e de que matéria (`peca`.y).
// As peças que se mexem são giradas no vertex shader por 8 matrizes (veja 64-veiculos.js): uma chamada de desenho
// para carroceria, 4 rodas, volante, porta e pedais. +Z é a frente; +X é o lado do motorista (esquerda).
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, cl = K.cl, cil = K.cil, barra = K.barra, galho = K.galho, folha = K.folha, torno = K.torno, perfil = K.perfil;
  var PINTURA = 0, FOSCO = 1, METAL = 2, FAROL = 3, LANTERNA = 4, VIDRO = 5, DENTRO = 6, PISCA = 7, MOSTRADOR = 8, RE = 9;
  var CORPO = 0, VOLANTE = 5, PORTA = 6, PEDAL = 7, TAMPA = 8, CAPO = 9, PALHETA = 9;   // a carga amarrada: peça 6 nas de duas rodas (não têm porta), 7 na picape (não tem pedal)
  var ESCURO = 0x17181a, PRETO = 0x232425, TINTA = 0xffffff, PNEU = 0x242424;

  function obra(n) { var o = new K.Obra(); o.variacao = 0.014; o.marcas = []; o.nv = n; return o; }
  /** Trouxa de lona enrolada, atravessada em (y, z), com duas cintas que descem até `base`. É o que se vê do que foi guardado. */
  function trouxa(o, y, z, r, meia, base, p, x0) {
    var n = o.nv > 1 ? 11 : 7, s, X = x0 || 0; de(o, DENTRO, p);
    torno(o, 'x', n, [[X - meia, z, y, r * 0.62, r * 0.6, 0x6d6040, 2], [X - meia + 0.03, z, y, r * 0.95, r * 0.9, 0x7f7049, 2], [X, z, y + r * 0.04, r, r * 0.97, 0x857650, 2], [X + meia - 0.03, z, y, r * 0.95, r * 0.9, 0x7f7049, 2], [X + meia, z, y, r * 0.62, r * 0.6, 0x6d6040, 2]], { tampas: 3, suave: 0.9 });
    if (o.nv < 1) return;
    de(o, FOSCO, p); for (s = -1; s <= 1; s += 2) { var q = X + s * meia * 0.52; torno(o, 'x', n, [[q - 0.013, z, y, r * 1.05, r * 1.02, 0x2b2926, 2], [q + 0.013, z, y, r * 1.05, r * 1.02, 0x2b2926, 2]], { tampas: 3, suave: 0.9 }); barra(o, q, y, z + r, q, base, z + r * 0.6, 0.022, 0.006, 0x2b2926); barra(o, q, y, z - r, q, base, z - r * 0.6, 0.022, 0.006, 0x2b2926); }
  }
  /** Daqui em diante, o que entrar é da peça `p` e da matéria `m`. */
  function de(o, m, p) { o.marcas.push([o.p.length / 3, p || 0, m]); }
  function em(L, z) {
    if (z <= L[0][0]) return L[0][1];
    for (var i = 1; i < L.length; i++) if (z <= L[i][0]) return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * (z - L[i - 1][0]) / (L[i][0] - L[i - 1][0]);
    return L[L.length - 1][1];
  }
  function dois(o, pts, cor, nx, ny, nz) { var P = pts.slice(), i; folha(o, pts, cor, nx, ny, nz); for (i = 0; i < P.length; i += 3) P[i] = -P[i]; folha(o, P, cor, -nx, ny, nz); }

  // ── lataria ──────────────────────────────────────────────────────────────────────────────
  // Fatias em Z, cada uma com 4 alturas (soleira ou caixa de roda, vinco, quebra do vinco, cinta). A faixa entre
  // `porta[0]` e `porta[1]`, do lado do motorista, é a porta que abre.
  function casco(o, D) {
    var Z = [D.z0, D.z1], i, k, s, E = [], F = o.nv > 1 ? [-1, -0.93, -0.72, -0.4, 0, 0.4, 0.72, 0.93, 1] : [-1, -0.8, -0.35, 0.35, 0.8, 1], q0 = o.p.length / 3;
    function por(z) { for (var q = 0; q < Z.length; q++) if (Math.abs(Z[q] - z) < 0.014) { if (z === D.porta[0] || z === D.porta[1]) Z[q] = z; return; } Z.push(z); }
    D.arcos.forEach(function (a) { F.forEach(function (f) { por(a.z + f * a.r); }); });
    D.cinta.forEach(function (c) { por(c[0]); }); por(D.porta[0]); por(D.porta[1]); if (o.nv > 1) D.planta.forEach(function (c) { por(c[0]); });
    Z.sort(function (p, q) { return p - q; });
    function baixo(z) { for (var q = 0; q < D.arcos.length; q++) { var A = D.arcos[q], d = (z - A.z) / A.r; if (Math.abs(d) < 0.996) return A.y + A.r * Math.sqrt(1 - d * d) * 0.98; } return D.soleira; }
    for (i = 0; i < Z.length; i++) { var w = D.larg - em(D.planta, Z[i]), yc = em(D.cinta, Z[i]); E.push({ z: Z[i], w: w, yb: yc, yl: baixo(Z[i]) }); }
    function x(e, y) { return y < D.vinco ? e.w - 0.05 * (D.vinco - y) / (D.vinco - D.soleira) : y < D.vinco + 0.05 ? e.w - 0.022 * (y - D.vinco) / 0.05 : e.w - 0.022 - (D.ombro || 0.045) * (y - D.vinco - 0.05) / (e.yb - D.vinco - 0.05); }
    for (i = 0; i < E.length - 1; i++) {
      var e = E[i], f = E[i + 1], naPorta = e.z >= D.porta[0] - 0.002 && f.z <= D.porta[1] + 0.002, L = [D.soleira, D.vinco, D.vinco + 0.05, 9];
      for (k = 0; k < 3; k++) for (s = -1; s <= 1; s += 2) {
        var a0 = Math.max(e.yl, L[k]), a1 = Math.max(e.yl, Math.min(e.yb, L[k + 1])), b0 = Math.max(f.yl, L[k]), b1 = Math.max(f.yl, Math.min(f.yb, L[k + 1]));
        if (a1 - a0 < 0.003 && b1 - b0 < 0.003) continue;
        de(o, PINTURA, naPorta && s > 0 ? PORTA : CORPO);
        folha(o, [s * x(e, a0), a0, e.z, s * x(f, b0), b0, f.z, s * x(f, b1), b1, f.z, s * x(e, a1), a1, e.z], TINTA, s, 0.05, 0);
      }
      if (e.yl > D.soleira + 0.01 || f.yl > D.soleira + 0.01) { de(o, FOSCO); dois(o, [x(e, e.yl), e.yl, e.z, x(f, f.yl), f.yl, f.z, f.w - 0.34, f.yl, f.z, e.w - 0.34, e.yl, e.z], ESCURO, 0, -1, 0); }
      for (k = 0; k < D.tampa.length; k++) if (e.z >= D.tampa[k][0] - 0.01 && f.z <= D.tampa[k][1] + 0.01) {
        de(o, PINTURA);
        for (s = -1; s <= 1; s += 2) {
          var xe = x(e, e.yb), xf = x(f, f.yb), g = 0.13, h0 = D.coroa || 0.034;
          folha(o, [s * xe, e.yb, e.z, s * xf, f.yb, f.z, s * (xf - g), f.yb + h0 * 0.62, f.z, s * (xe - g), e.yb + h0 * 0.62, e.z], TINTA, 0, 1, 0);
          if (D.tampa[k][2]) de(o, PINTURA, D.tampa[k][2]);
          folha(o, [s * (xe - g), e.yb + h0 * 0.62, e.z, s * (xf - g), f.yb + h0 * 0.62, f.z, 0, f.yb + h0, f.z, 0, e.yb + h0, e.z], TINTA, 0, 1, 0);
          if (D.tampa[k][2]) de(o, PINTURA);
        }
      }
    }
    // frente e traseira fechadas
    [[E[0], -1], [E[E.length - 1], 1]].forEach(function (q) {
      var e2 = q[0], n = q[1], xb = x(e2, e2.yb), h = D.coroa || 0.034; de(o, PINTURA);
      folha(o, [-x(e2, D.soleira), D.soleira, e2.z, x(e2, D.soleira), D.soleira, e2.z, e2.w, D.vinco, e2.z, -e2.w, D.vinco, e2.z], TINTA, 0, 0, n);
      if (D.aberto && n < 0) { for (s = -1; s <= 1; s += 2) folha(o, [s * D.aberto, D.vinco, e2.z, s * e2.w, D.vinco, e2.z, s * xb, e2.yb, e2.z, s * D.aberto, e2.yb, e2.z], TINTA, 0, 0, n); return; }   // aí ficam as portas de trás
      folha(o, [-e2.w, D.vinco, e2.z, e2.w, D.vinco, e2.z, xb, e2.yb, e2.z, xb - 0.13, e2.yb + h * 0.62, e2.z, 0, e2.yb + h, e2.z, -xb + 0.13, e2.yb + h * 0.62, e2.z, -xb, e2.yb, e2.z], TINTA, 0, 0, n);
    });
    K.suavizar(o, q0, 0.42);
    for (i = 0; i < D.arcos.length; i++) { // fundo da caixa de roda
      var a = D.arcos[i], w2 = D.larg - 0.36; de(o, FOSCO);
      dois(o, [w2, D.soleira - 0.02, a.z - a.r, w2, a.y + a.r * 0.8, a.z - a.r * 0.8, w2, a.y + a.r, a.z, w2, a.y + a.r * 0.8, a.z + a.r * 0.8, w2, D.soleira - 0.02, a.z + a.r], ESCURO, 1, 0, 0);
      if (o.nv > 1) for (k = 0; k < 8; k++) { // aba do para-lama
        var t0 = k / 8 * Math.PI, t1 = (k + 1) / 8 * Math.PI, z0 = a.z - Math.cos(t0) * a.r, z1 = a.z - Math.cos(t1) * a.r, y0 = Math.max(D.soleira, a.y + Math.sin(t0) * a.r), y1 = Math.max(D.soleira, a.y + Math.sin(t1) * a.r);
        var X0 = D.larg - em(D.planta, z0) + 0.012, X1 = D.larg - em(D.planta, z1) + 0.012, r2 = 1.09; de(o, PINTURA);
        dois(o, [X0, y0, z0, X1, y1, z1, X1 - 0.012 - (y1 < D.vinco ? 0.05 * (D.vinco - y1) / (D.vinco - D.soleira) : 0), a.y + (y1 - a.y) * r2, a.z + (z1 - a.z) * r2, X0 - 0.012 - (y0 < D.vinco ? 0.05 * (D.vinco - y0) / (D.vinco - D.soleira) : 0), a.y + (y0 - a.y) * r2, a.z + (z0 - a.z) * r2], 0xe6e6e6, 1, Math.sin((t0 + t1) / 2) * 0.5, 0);
      }
    }
    de(o, FOSCO); folha(o, [-D.larg + 0.08, D.soleira, D.z0 + 0.06, D.larg - 0.08, D.soleira, D.z0 + 0.06, D.larg - 0.08, D.soleira, D.z1 - 0.06, -D.larg + 0.08, D.soleira, D.z1 - 0.06], ESCURO, 0, -1, 0);
    return { x: function (z, y) { return x({ w: D.larg - em(D.planta, z), yb: em(D.cinta, z) }, y); }, D: D };
  }
  /** Risco escuro de fresta seguindo a lateral, de y0 a y1. */
  function fresta(o, L, z, y0, y1, lado, parte) {
    var Y = [y0, L.D.vinco, L.D.vinco + 0.05, y1], i, h = 0.006, e = 0.004; de(o, FOSCO, parte);
    for (i = 0; i < 3; i++) if (Y[i + 1] > Y[i]) folha(o, [lado * (L.x(z, Y[i]) + e), Y[i], z - h, lado * (L.x(z, Y[i]) + e), Y[i], z + h, lado * (L.x(z, Y[i + 1]) + e), Y[i + 1], z + h, lado * (L.x(z, Y[i + 1]) + e), Y[i + 1], z - h], 0x0c0c0d, lado, 0, 0);
  }
  /** Friso ou borrachão ao longo da lateral. */
  function friso(o, L, z0, z1, y, alt, sai, cor, mat) {
    var n = o.nv > 1 ? 3 : 1, i; for (i = 0; i < n; i++) { var a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, xa = L.x(a, y) + sai, xb = L.x(b, y) + sai;
      de(o, mat); dois(o, [xa, y - alt / 2, a, xb, y - alt / 2, b, xb, y + alt / 2, b, xa, y + alt / 2, a], cor, 1, 0, 0); dois(o, [xa, y + alt / 2, a, xb, y + alt / 2, b, xb - sai - 0.01, y + alt / 2 + 0.004, b, xa - sai - 0.01, y + alt / 2 + 0.004, a], cor, 0.2, 1, 0); }
  }

  // ── cabine: colunas, teto por fora e por dentro, vidros ──────────────────────────────────
  // C: para-brisa (za embaixo, zb em cima), vigia (zd embaixo, zc em cima), y0/y1, meia-largura w0/w1, zp = coluna do meio
  // (igual a zd = cabine simples). `g` = obra dos vidros; no nível 0 o vidro é opaco e fica na própria carroceria.
  function cabine(o, g, C) {
    var s, n = o.nv, longe = n === 0, y0 = C.y0, y1 = C.y1, simples = C.zp === C.zd, V = 0x141b1f, t = 0.055, zt = C.zp + (C.zt || 0), v = g || o;
    function vidro(pts, nx, ny, nz, parte) {
      if (longe) { de(o, VIDRO, parte); folha(o, pts, V, nx, ny, nz); return; }
      de(v, VIDRO, parte); folha(v, pts, 0xffffff, nx, ny, nz);
    }
    function lado(s2, z) { return s2 * z; }
    vidro([-C.w0 + 0.04, y0, C.za, C.w0 - 0.04, y0, C.za, C.w1 - 0.04, y1 - 0.01, C.zb, -C.w1 + 0.04, y1 - 0.01, C.zb], 0, 0.6, 0.8);
    vidro([-C.w0 + 0.04, y0, C.zd, C.w0 - 0.04, y0, C.zd, C.w1 - 0.04, y1 - 0.01, C.zc, -C.w1 + 0.04, y1 - 0.01, C.zc], 0, 0.5, -0.9);
    for (s = -1; s <= 1; s += 2) {
      var pd = s > 0 ? PORTA : CORPO, i0 = 0.012;
      vidro([s * (C.w0 - i0), y0, C.zp + 0.03, s * (C.w0 - i0), y0, C.za - 0.06, s * (C.w1 - i0), y1 - 0.015, C.zb - 0.05, s * (C.w1 - i0), y1 - 0.015, zt + 0.03], s, 0.3, 0, pd);
      if (!simples) vidro([s * (C.w0 - i0), y0, C.zd + 0.1, s * (C.w0 - i0), y0, C.zp - 0.03, s * (C.w1 - i0), y1 - 0.015, zt - 0.03, s * (C.w1 - i0), y1 - 0.015, C.zc + 0.06], s, 0.3, 0);
      de(o, PINTURA); // colunas
      barra(o, s * (C.w0 - 0.025), y0 - 0.02, C.za - 0.01, s * (C.w1 - 0.025), y1 + 0.005, C.zb - 0.01, 0.05, t, TINTA);
      barra(o, s * (C.w0 - 0.03), y0 - 0.02, C.zd + (simples ? 0.03 : 0.045), s * (C.w1 - 0.03), y1 + 0.005, C.zc + (simples ? 0.02 : 0.02), 0.055, simples ? 0.09 : 0.14, TINTA);
      if (!simples) { de(o, n ? FOSCO : PINTURA); barra(o, s * (C.w0 - 0.025), y0 - 0.02, C.zp, s * (C.w1 - 0.025), y1, zt, 0.045, 0.075, PRETO); }
      de(o, PINTURA); barra(o, s * (C.w1 - 0.02), y1 + 0.012, C.zc, s * (C.w1 - 0.02), y1 + 0.012, C.zb, 0.05, 0.045, TINTA);
      if (n > 1) { de(o, FOSCO, pd); barra(o, s * (C.w0 - 0.012), y0 + 0.004, C.zp + 0.03, s * (C.w0 - 0.012), y0 + 0.004, C.za - 0.08, 0.02, 0.014, 0x151515); if (!simples) { de(o, FOSCO); barra(o, s * (C.w0 - 0.012), y0 + 0.004, C.zd + 0.1, s * (C.w0 - 0.012), y0 + 0.004, C.zp - 0.03, 0.02, 0.014, 0x151515); } }
    }
    // teto abaulado, por fora e forrado por dentro
    var X = [-C.w1 + 0.0, -C.w1 * 0.55, 0, C.w1 * 0.55, C.w1 - 0.0], ZT = n > 1 ? [C.zc - 0.02, C.zc + 0.12, (C.zc + C.zb) / 2, C.zb - 0.12, C.zb + 0.02] : [C.zc - 0.02, (C.zc + C.zb) / 2, C.zb + 0.02], i, k, q0 = o.p.length / 3;
    function yt(x, z) { var a = x / C.w1, b = (z - (C.zc + C.zb) / 2) / ((C.zb - C.zc) / 2 + 0.02); return y1 + 0.02 + 0.055 * (1 - a * a) * (1 - 0.35 * b * b) - 0.012 * b * b; }
    de(o, PINTURA);
    for (i = 0; i < 4; i++) for (k = 0; k < ZT.length - 1; k++) folha(o, [X[i], yt(X[i], ZT[k]), ZT[k], X[i + 1], yt(X[i + 1], ZT[k]), ZT[k], X[i + 1], yt(X[i + 1], ZT[k + 1]), ZT[k + 1], X[i], yt(X[i], ZT[k + 1]), ZT[k + 1]], TINTA, 0, 1, 0);
    K.suavizar(o, q0, 0.6);
    if (n) { de(o, DENTRO); folha(o, [-C.w1 + 0.03, y1 - 0.008, C.zc, C.w1 - 0.03, y1 - 0.008, C.zc, C.w1 - 0.03, y1 - 0.008, C.zb, -C.w1 + 0.03, y1 - 0.008, C.zb], 0x8d8570, 0, -1, 0); }
    de(o, FOSCO); barra(o, -C.w1 + 0.03, y1 + 0.004, C.zb + 0.012, C.w1 - 0.03, y1 + 0.004, C.zb + 0.012, 0.03, 0.02, 0x151515); barra(o, -C.w0 + 0.06, y0 + 0.004, C.za + 0.012, C.w0 - 0.06, y0 + 0.004, C.za + 0.012, 0.022, 0.03, 0x151515);
  }
  function banco(o, x, y, z, l, encosto, cor) {
    var a = l / 2, c = cor || 0x54483a, c2 = 0x6d5d49; de(o, DENTRO);
    perfil(o, [z + 0.26, y - 0.11, z + 0.3, y - 0.02, z + 0.24, y + 0.015, z - 0.2, y - 0.03, z - 0.24, y - 0.11], x - a, x + a, 'x', c2, c, null, 3);
    perfil(o, [z - 0.15, y - 0.06, z - 0.26, y + encosto * 0.98, z - 0.34, y + encosto, z - 0.36, y + encosto * 0.9, z - 0.27, y - 0.1], x - a, x + a, 'x', c, c, null, 3);
    if (o.nv > 1) { for (var i = -1; i <= 1; i += 2) { barra(o, x + i * (a - 0.02), y + 0.02, z - 0.17, x + i * (a - 0.02), y + encosto * 0.8, z - 0.26, 0.05, 0.05, 0x7a6950); } if (l < 0.7) { cl(o, x - 0.12, y + encosto + 0.02, z - 0.37, x + 0.12, y + encosto + 0.17, z - 0.3, c); } }
  }
  // Painel, volante e forro. O volante gira (peça 5) em volta de `V`.
  function interior(o, L, C, V, op) {
    var n = o.nv, w = C.w0 - 0.05, zd = V.z + 0.2, y = V.y + 0.05, s, i, bege = 0x5c5142; de(o, DENTRO);
    // assoalho, parede do motor, laterais por dentro
    folha(o, [-w, op.piso, C.zd + 0.05, w, op.piso, C.zd + 0.05, w, op.piso, C.za + 0.06, -w, op.piso, C.za + 0.06], 0x2b2620, 0, 1, 0);
    folha(o, [-w, op.piso, C.za + 0.05, w, op.piso, C.za + 0.05, w, C.y0, C.za - 0.02, -w, C.y0, C.za - 0.02], 0x1b1a18, 0, 0, -1);
    folha(o, [-w, op.piso, C.zd + 0.1, w, op.piso, C.zd + 0.1, w, C.y0, C.zd + 0.06, -w, C.y0, C.zd + 0.06], 0x3a332a, 0, 0, 1);
    for (s = -1; s <= 1; s += 2) {
      de(o, DENTRO, s > 0 ? PORTA : CORPO); folha(o, [s * w, op.piso + 0.03, L.D.porta[0] + 0.01, s * w, op.piso + 0.03, L.D.porta[1] - 0.01, s * (w + 0.01), C.y0, L.D.porta[1] - 0.01, s * (w + 0.01), C.y0, L.D.porta[0] + 0.01], bege, -s, 0, 0);
      if (n > 1) { cl(o, s * w - 0.05, C.y0 - 0.24, L.D.porta[0] + 0.18, s * w + 0.0, C.y0 - 0.2, L.D.porta[1] - 0.3, 0x2a2622); de(o, METAL, s > 0 ? PORTA : CORPO); barra(o, s * (w - 0.02), C.y0 - 0.34, L.D.porta[1] - 0.42, s * (w - 0.05), C.y0 - 0.28, L.D.porta[1] - 0.42, 0.015, 0.02, 0x8c8f90); }
      de(o, DENTRO); if (L.D.porta[0] > C.zd + 0.2) folha(o, [s * w, op.piso, C.zd, s * w, op.piso, L.D.porta[0], s * (w + 0.01), C.y0, L.D.porta[0], s * (w + 0.01), C.y0, C.zd], bege, -s, 0, 0);
      folha(o, [s * w, op.piso, L.D.porta[1], s * w, op.piso, C.za, s * (w + 0.01), C.y0, C.za, s * (w + 0.01), C.y0, L.D.porta[1]], bege, -s, 0, 0);
    }
    // painel
    de(o, DENTRO); perfil(o, [zd, y - 0.2, zd - 0.05, y - 0.1, zd - 0.035, y + 0.0, zd + 0.04, y + 0.03, C.za - 0.02, y + 0.0, C.za - 0.02, y - 0.24], -w, w, 'x', 0x24211e, 0x24211e, null, 0);
    perfil(o, [V.x - 0.2, y + 0.0, V.x + 0.2, y + 0.0, V.x + 0.17, y + 0.085, V.x - 0.17, y + 0.085], zd - 0.03, zd + 0.13, 'z', 0x1a1816);
    de(o, MOSTRADOR); var zm = zd - 0.034;
    if (n > 1) { for (i = -1; i <= 1; i += 2) { cil(o, V.x + i * 0.085, y + 0.043, zm, 0.036, 0.036, 0.003, 10, 0x0d0f10, 'z', 1); } de(o, PISCA); for (i = 0; i < 4; i++) cl(o, V.x - 0.03 + i * 0.017, y + 0.01, zm - 0.002, V.x - 0.02 + i * 0.017, y + 0.02, zm, [0x6d2b1c, 0x7a6420, 0x3f6d2f, 0x7a6420][i], 32);
      de(o, METAL); for (i = 0; i < 10; i++) { var a = -2.2 + i * 0.488, r0 = 0.028, r1 = 0.034; for (s = -1; s <= 1; s += 2) { var X = V.x + s * 0.085, u = Math.sin(a), v = Math.cos(a); barra(o, X + u * r0, y + 0.043 + v * r0, zm - 0.002, X + u * r1, y + 0.043 + v * r1, zm - 0.002, 0.003, 0.002, 0xd8d3bf); } }
      de(o, DENTRO); cl(o, -0.13, y - 0.16, zd - 0.058, 0.13, y - 0.03, zd - 0.03, 0x15140f, 63 - 16); for (i = 0; i < 3; i++) { de(o, METAL); cil(o, -0.08 + i * 0.08, y - 0.075, zd - 0.075, 0.014, 0.012, 0.02, 7, 0x7d7a70, 'z', 1); } de(o, DENTRO); for (i = 0; i < 5; i++) cl(o, -0.1 + i * 0.045, y - 0.15, zd - 0.063, -0.075 + i * 0.045, y - 0.11, zd - 0.05, 0x34302a, 32);
      cl(o, -w + 0.12, y - 0.15, zd - 0.056, -0.2, y - 0.03, zd - 0.03, 0x2d2924, 63 - 16); de(o, METAL); cl(o, -w + 0.3, y - 0.06, zd - 0.062, -w + 0.36, y - 0.045, zd - 0.055, 0x9a9b98, 63 - 16);
    } else cl(o, V.x - 0.13, y + 0.01, zm, V.x + 0.13, y + 0.075, zm + 0.01, 0x101214, 32);
    // volante: aro, dois raios e miolo, no plano inclinado
    var ci = Math.cos(V.inclina), si = Math.sin(V.inclina), R = V.r, N = n > 1 ? 14 : 9, P = [];
    function noAro(ang, r, alt) { var u = Math.sin(ang) * r, v = Math.cos(ang) * r; return [V.x + u, V.y + v * ci + alt * si, V.z + v * si - alt * ci]; }
    de(o, FOSCO, VOLANTE); for (i = 0; i <= N; i++) { var q = noAro(i / N * Math.PI * 2, R, 0); q.push(0.0135); P.push(q); } galho(o, P, n > 1 ? 6 : 4, 0x1c1a18, { suave: 1.2 });
    [1.35, -1.35, Math.PI].forEach(function (g) { var a2 = noAro(g, R * 0.95, 0), b = noAro(g, 0.03, -0.01); barra(o, b[0], b[1], b[2], a2[0], a2[1], a2[2], 0.028, 0.01, 0x26231f); });
    var c0 = noAro(0, 0, -0.02), c1 = noAro(0, 0, 0.02); galho(o, [[c0[0], c0[1], c0[2], 0.05], [c1[0], c1[1], c1[2], 0.042]], 8, 0x26231f, { tampas: 3 });
    de(o, DENTRO); var k0 = noAro(0, 0, -0.03); barra(o, k0[0], k0[1], k0[2], V.x, V.y - 0.1, zd + 0.02, 0.055, 0.055, 0x1c1a18); if (n > 1) { barra(o, V.x + 0.03, k0[1], k0[2], V.x + 0.15, k0[1] + 0.03, k0[2] - 0.02, 0.012, 0.012, 0x15140f); }
    // alavanca, pedais, freio de mão, retrovisor de dentro
    var ay = op.piso; barra(o, 0.02, ay, V.z - 0.12, 0.03, ay + 0.3, V.z - 0.2, 0.016, 0.016, 0x8b8b86); K.bolha(o, 0.03, ay + 0.32, V.z - 0.205, 0.024, 0.028, 0.024, 6, 0x1a1816, 0, 1); K.chanfrada(o, -0.06, ay, V.z - 0.3, 0.1, ay + 0.07, V.z + 0.05, 0.02, 0x2a2621);
    for (i = 0; i < 3; i++) { barra(o, V.x + 0.12 - i * 0.12, ay + 0.24, V.z + 0.34, V.x + 0.12 - i * 0.12, ay + 0.09, V.z + 0.26, 0.012, 0.012, 0x3b3b39); cl(o, V.x + 0.09 - i * 0.12, ay + 0.05, V.z + 0.25, V.x + 0.15 - i * 0.12, ay + 0.12, V.z + 0.265, 0x191919); }
    barra(o, 0.0, ay + 0.04, V.z - 0.62, 0.0, ay + 0.16, V.z - 0.4, 0.03, 0.03, 0x201e1b);
    de(o, FOSCO); cl(o, -0.11, C.y1 - 0.09, C.zb - 0.05, 0.11, C.y1 - 0.035, C.zb - 0.03, 0x161616); de(o, VIDRO); cl(o, -0.1, C.y1 - 0.085, C.zb - 0.053, 0.1, C.y1 - 0.04, C.zb - 0.05, 0x3a4448, 32); de(o, FOSCO); barra(o, 0, C.y1 - 0.04, C.zb - 0.035, 0, C.y1, C.zb - 0.03, 0.015, 0.015, 0x161616);
    if (n > 1) for (s = -1; s <= 1; s += 2) { de(o, DENTRO); cl(o, s * 0.33 - 0.17, C.y1 - 0.045, C.zb - 0.1, s * 0.33 + 0.17, C.y1 - 0.02, C.zb + 0.02, 0x9a917a, 63); }
  }
  /** As duas palhetas, cada uma uma peça, deitadas na base do para-brisa. Devolve o pino de cada uma e a normal do vidro: 61 as faz varrer. */
  function palhetas(o, C) {
    var h = C.y1 - 0.01 - C.y0, z = C.zb - C.za, l = Math.sqrt(h * h + z * z), dy = h / l, dz = z / l, P = [], i;
    [0.32, -0.28].forEach(function (x, k) {
      var p = [x, C.y0 + dy * 0.03 - dz * 0.016, C.za + dz * 0.03 + dy * 0.016]; P.push(p);
      if (o.nv < 1) return; de(o, FOSCO, PALHETA + k);
      function em2(a, b, c) { return [p[0] + a, p[1] + dy * b - dz * c, p[2] + dz * b + dy * c]; }
      var A = em2(0, 0, 0.006), B = em2(0.24, 0.018, 0.012), D = em2(0.1, 0.01, 0), E = em2(0.43, 0.034, 0); barra(o, A[0], A[1], A[2], B[0], B[1], B[2], 0.012, 0.01, 0x18191a); barra(o, D[0], D[1], D[2], E[0], E[1], E[2], 0.01, 0.014, 0x0c0c0c);
    });
    return { pinos: P, normal: [0, -dz, dy] };
  }
  function retrovisores(o, x, y, z, mat, cor) {
    for (var s = -1; s <= 1; s += 2) { var p = s > 0 ? PORTA : CORPO; de(o, FOSCO, p); barra(o, s * x, y - 0.02, z, s * (x + 0.09), y + 0.03, z, 0.03, 0.03, ESCURO); de(o, mat, p); perfil(o, [s * (x + 0.05), y - 0.005, s * (x + 0.22), y + 0.0, s * (x + 0.225), y + 0.11, s * (x + 0.06), y + 0.125], z - 0.03, z + 0.045, 'z', cor); de(o, VIDRO, p); folha(o, [s * (x + 0.065), y + 0.01, z - 0.033, s * (x + 0.21), y + 0.013, z - 0.033, s * (x + 0.213), y + 0.1, z - 0.033, s * (x + 0.072), y + 0.112, z - 0.033], 0x66757a, 0, 0, -1); }
  }
  function placa(o, y, z, n, letras) { // chapa cinza com 7 marcas em relevo: lê-se "placa", não se lê o número
    de(o, FOSCO); cl(o, -0.2, y - 0.055, z - 0.006, 0.2, y + 0.055, z + 0.006, 0xb9b8ae, n > 0 ? 63 - 32 : 63 - 16);
    if (o.nv > 1) for (var i = 0; i < 7; i++) { var x = -0.155 + i * 0.048 + (i > 2 ? 0.022 : 0), h = 0.028, e = z + n * 0.0085; if ((letras >> i) & 1) { folha(o, [x - 0.015, y - h, e, x - 0.006, y - h, e, x - 0.006, y + h, e, x - 0.015, y + h, e], 0x2c2c2e, 0, 0, n); folha(o, [x - 0.006, y + h - 0.01, e, x + 0.015, y + h - 0.01, e, x + 0.015, y + h, e, x - 0.006, y + h, e], 0x2c2c2e, 0, 0, n); } folha(o, [x + 0.006, y - h, e, x + 0.015, y - h, e, x + 0.015, y + h, e, x + 0.006, y + h, e], 0x2c2c2e, 0, 0, n); folha(o, [x - 0.015, y - h, e, x + 0.015, y - h, e, x + 0.015, y - h + 0.01, e, x - 0.015, y - h + 0.01, e], 0x2c2c2e, 0, 0, n); }
  }
  function parachoque(o, z, n, y, larg, alt, mat, cor) {
    var a = z - n * 0.16, b = z + n * 0.12, m = y + alt * 0.62; de(o, mat);
    perfil(o, [-larg, a, -larg, z, -larg + 0.12, b - n * 0.02, larg - 0.12, b - n * 0.02, larg, z, larg, a], y, m, 'y', cor, cor, null, 1);
    perfil(o, [-larg + 0.006, a, -larg + 0.006, z, -larg + 0.126, b - n * 0.032, larg - 0.126, b - n * 0.032, larg - 0.006, z, larg - 0.006, a], m, y + alt, 'y', cor, cor, null, 2);
    if (o.nv) { de(o, FOSCO); perfil(o, [-larg - 0.008, a, -larg - 0.008, z, -larg + 0.115, b - n * 0.008, larg - 0.115, b - n * 0.008, larg + 0.008, z, larg + 0.008, a], m - 0.03, m + 0.02, 'y', 0x191919, 0x191919, null, 3); }
  }
  // Farol retangular ou redondo: aro, refletor fundo e lente.
  function farol(o, x, y, z, lx, ly, redondo) {
    de(o, METAL); if (redondo) cil(o, x, y, z - 0.01, lx * 1.16, lx * 1.12, 0.022, o.nv > 1 ? 14 : 8, 0x9a9d9c, 'z', 2); else cl(o, x - lx - 0.012, y - ly - 0.012, z - 0.01, x + lx + 0.012, y + ly + 0.012, z + 0.008, 0x26282a, 63 - 32);
    de(o, FAROL); if (redondo) torno(o, 'z', o.nv > 1 ? 14 : 8, [[z + 0.012, x, y, lx, lx, 0xd6d3c4, 2], [z + 0.024, x, y, lx * 0.7, lx * 0.7, 0xe6e2d0, 2]], { tampas: 2, suave: 0.8 });
    else { folha(o, [x - lx, y - ly, z + 0.012, x + lx, y - ly, z + 0.012, x + lx, y + ly, z + 0.012, x - lx, y + ly, z + 0.012], 0xcfcdbf, 0, 0, 1); if (o.nv > 1) for (var i = 1; i < 6; i++) { var u = x - lx + i * lx / 3; folha(o, [u - 0.002, y - ly, z + 0.0135, u + 0.002, y - ly, z + 0.0135, u + 0.002, y + ly, z + 0.0135, u - 0.002, y + ly, z + 0.0135], 0x9c9a8d, 0, 0, 1); } }
  }

  // ── rodas ────────────────────────────────────────────────────────────────────────────────
  // Pneu com ombro e sulcos de verdade (o gomo do meio entra e sai), aro estampado com furos e calota. +X é a face de fora.
  function rodaDeCarro(o, r, l, tipo) {
    var h = l / 2, n = o.nv, N = n > 1 ? 20 : n ? 12 : 9, i, A = 0x8d908e, k; de(o, FOSCO);
    if (n > 1) {
      // banda: três fileiras de gomos alternados
      torno(o, 'x', N, [[-h, 0, 0, r * 0.72, r * 0.72, 0x1d1d1d, 2], [-h * 1.02, 0, 0, r * 0.9, r * 0.9, PNEU, 2], [-h * 0.8, 0, 0, r * 0.985, r * 0.985, PNEU, 2], [-h * 0.36, 0, 0, r, r, 0x101010, 2], [-h * 0.3, 0, 0, r * 0.965, r * 0.965, 0x101010, 2], [-h * 0.24, 0, 0, r, r, PNEU, 2], [h * 0.24, 0, 0, r, r, 0x101010, 2], [h * 0.3, 0, 0, r * 0.965, r * 0.965, 0x101010, 2], [h * 0.36, 0, 0, r, r, PNEU, 2], [h * 0.8, 0, 0, r * 0.985, r * 0.985, PNEU, 2], [h * 1.02, 0, 0, r * 0.9, r * 0.9, 0x2a2a2a, 2], [h, 0, 0, r * 0.66, r * 0.66, 0x2a2a2a, 2]], { tampas: 1, suave: 0.5 });
      for (i = 0; i < N; i++) { var a = (i + 0.5) * Math.PI * 2 / N, ca = Math.cos(a), sa = Math.sin(a), t = r * 0.055, q = r * 1.004, m; for (m = -1; m <= 1; m += 2) { var x0 = m * h * 0.42, x1 = m * h * 0.84, ty = -sa * t * 0.35, tz = ca * t * 0.35, dy = ca * 0, e = m * 0.012; folha(o, [x0, sa * q + ca * t * 0.4, ca * q - sa * t * 0.4, x0, sa * q - ca * t * 0.4, ca * q + sa * t * 0.4, x1, sa * q * 0.99 - ca * (t * 0.4 + e), ca * q * 0.99 + sa * (t * 0.4 + e), x1, sa * q * 0.99 + ca * (t * 0.4 - e), ca * q * 0.99 - sa * (t * 0.4 - e)], 0x0e0e0e, 0, sa, ca); } }
    } else torno(o, 'x', N, [[-h, 0, 0, r * 0.92, r * 0.92, PNEU, 2], [-h * 0.7, 0, 0, r, r, PNEU, 2], [h * 0.7, 0, 0, r, r, PNEU, 2], [h, 0, 0, r * 0.92, r * 0.92, 0x2a2a2a, 2], [h, 0, 0, r * 0.66, r * 0.66, 0x2a2a2a, 2]], { tampas: 1, suave: 0.5 });
    de(o, METAL); torno(o, 'x', n > 1 ? 16 : 9, [[h * 1.03, 0, 0, r * 0.68, r * 0.68, A, 2], [h * 0.98, 0, 0, r * 0.62, r * 0.62, A, 2], [h * 0.55, 0, 0, r * 0.55, r * 0.55, 0x6e716f, 2], [h * 0.78, 0, 0, r * 0.36, r * 0.36, A, 2], [h * 0.82, 0, 0, r * 0.2, r * 0.2, tipo ? 0x3a3c3c : 0xa6a9a6, 2], [h * 1.02, 0, 0, r * 0.14, r * 0.14, tipo ? 0x3a3c3c : 0xa6a9a6, 2]], { tampas: 2, suave: 0.6, miolo: [-h * 4, 0, 0] });
    if (n > 1) { de(o, FOSCO); for (i = 0; i < 8; i++) { a = i * Math.PI / 4; cil(o, h * 0.69, Math.sin(a) * r * 0.455, Math.cos(a) * r * 0.455, r * 0.055, r * 0.055, 0.005, 6, 0x0b0b0b, 'x', 2); } de(o, METAL); for (i = 0; i < 4; i++) { a = i * Math.PI / 2 + 0.4; cil(o, h * 0.8, Math.sin(a) * r * 0.27, Math.cos(a) * r * 0.27, r * 0.035, r * 0.03, 0.012, 6, 0x55585a, 'x', 2); } }
  }
  function rodaDeRaios(o, r, l, raios, cravos) {
    var n = o.nv, N = n > 1 ? 24 : n ? 14 : 10, i, k; de(o, FOSCO);
    torno(o, 'x', N, [[-l * 0.3, 0, 0, r - l * 0.9, r - l * 0.9, PNEU, 2], [-l / 2, 0, 0, r - l * 0.42, r - l * 0.42, PNEU, 2], [-l * 0.26, 0, 0, r - l * 0.06, r - l * 0.06, PNEU, 2], [l * 0.26, 0, 0, r - l * 0.06, r - l * 0.06, PNEU, 2], [l / 2, 0, 0, r - l * 0.42, r - l * 0.42, PNEU, 2], [l * 0.3, 0, 0, r - l * 0.9, r - l * 0.9, PNEU, 2]], { tampas: 0, suave: 0.9 });
    de(o, METAL); var b = r - l * 0.88, ri = b - Math.max(0.014, l * 0.18); torno(o, 'x', N, [[l * 0.32, 0, 0, b, b, 0x979a99, 2], [l * 0.24, 0, 0, ri, ri, 0x979a99, 2], [-l * 0.24, 0, 0, ri, ri, 0x979a99, 2], [-l * 0.32, 0, 0, b, b, 0x979a99, 2]], { tampas: 0, suave: 0.4, miolo: [0, 0, 0] });
    // miolo por dentro do aro: as faces acima olham para fora; estas, para o eixo
    for (i = 0; i < N; i++) { var a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2; folha(o, [-l * 0.24, Math.sin(a0) * ri, Math.cos(a0) * ri, l * 0.24, Math.sin(a0) * ri, Math.cos(a0) * ri, l * 0.24, Math.sin(a1) * ri, Math.cos(a1) * ri, -l * 0.24, Math.sin(a1) * ri, Math.cos(a1) * ri], 0x7c7f7e, 0, -Math.sin((a0 + a1) / 2), -Math.cos((a0 + a1) / 2)); }
    var cubo = cravos ? 0.05 : 0.022, e = cravos ? 0.0035 : 0.002; cil(o, -l * 0.55, 0, 0, cubo, cubo, l * 1.1, n > 1 ? 10 : 6, cravos ? 0x6b6e6e : 0x4a4d4f, 'x', 3);
    for (i = 0; i < raios; i++) { var a = i / raios * Math.PI * 2, x0 = (i & 1 ? 1 : -1) * l * 0.42, a2 = a + (i & 2 ? 0.5 : -0.5); barra(o, x0, Math.sin(a2) * cubo * 0.9, Math.cos(a2) * cubo * 0.9, 0, Math.sin(a) * ri, Math.cos(a) * ri, e, e, 0xaeb1b0); }
    if (cravos && n > 1) { de(o, FOSCO); for (i = 0; i < N * 2; i++) { a = (i + 0.5) / N * Math.PI; var ca = Math.cos(a), sa = Math.sin(a), q = r - l * 0.02, x = ((i % 3) - 1) * l * 0.27, t = 0.014; folha(o, [x - l * 0.1, sa * q + ca * t, ca * q - sa * t, x + l * 0.1, sa * q + ca * t, ca * q - sa * t, x + l * 0.1, sa * q - ca * t, ca * q + sa * t, x - l * 0.1, sa * q - ca * t, ca * q + sa * t], 0x34342f, 0, sa, ca); } cil(o, l * 0.55, 0, 0, 0.09, 0.09, 0.018, 12, 0x5a5d5d, 'x', 3); }
  }
  function quatro(x, y, zf, zt) { return [[x, zf, 1], [-x, zf, 1], [x, zt, 0], [-x, zt, 0]].map(function (r) { return { x: r[0], y: y, z: r[1], dir: r[2] }; }); }

  // ── os quatro ────────────────────────────────────────────────────────────────────────────
  var FEITOS = {
    'sedan': function (o, g) {
      var D = { larg: 0.88, soleira: 0.25, vinco: 0.6, ombro: 0.05, coroa: 0.036, z0: -2.14, z1: 2.1, porta: [-0.2, 0.8], cinta: [[-2.14, 0.86], [-1.36, 0.92], [0.95, 0.9], [1.7, 0.83], [2.1, 0.75]], planta: [[-2.14, 0.1], [-1.85, 0.03], [-1.0, 0], [1.3, 0], [1.8, 0.035], [2.1, 0.12]],
        arcos: [{ z: -1.3, r: 0.395, y: 0.31 }, { z: 1.32, r: 0.395, y: 0.31 }], tampa: [[-2.14, -1.35, TAMPA], [0.94, 2.1, o.nv === 0.5 ? CAPO : 0]] };
      var C = { za: 0.98, zb: 0.34, zc: -0.86, zd: -1.42, y0: 0.905, y1: 1.39, w0: 0.79, w1: 0.61, zp: -0.2, zt: -0.04 }, V = { x: 0.36, y: 0.8, z: 0.47, inclina: 0.45, r: 0.185 }, s, i, n = o.nv;
      var L = casco(o, D); cabine(o, g, C);
      parachoque(o, 2.1, 1, 0.31, 0.86, 0.17, FOSCO, 0x3a3c3d); parachoque(o, -2.14, -1, 0.33, 0.86, 0.17, FOSCO, 0x3a3c3d);
      // frente: grade funda com frisos, faróis retangulares, piscas de canto, saia
      de(o, FOSCO); folha(o, [-0.42, 0.545, 2.106, 0.42, 0.545, 2.106, 0.4, 0.7, 2.106, -0.4, 0.7, 2.106], 0x0c0d0e, 0, 0, 1); if (n) for (i = 0; i < 4; i++) { de(o, i === 3 ? METAL : FOSCO); cl(o, -0.41, 0.557 + i * 0.038, 2.106, 0.41, 0.57 + i * 0.038, 2.122, i === 3 ? 0x8f9291 : 0x2a2c2e, 63 - 32); }
      for (s = -1; s <= 1; s += 2) {
        farol(o, s * 0.545, 0.628, 2.108, 0.11, 0.058); de(o, PISCA); cl(o, s * 0.735 - 0.045, 0.575, 2.05, s * 0.735 + 0.045, 0.68, 2.106, 0xa86a2c, 63 - 32);
        // traseira: lanterna de três cores numa peça só
        de(o, LANTERNA); cl(o, s * 0.62 - 0.12, 0.6, -2.165, s * 0.62 + 0.13, 0.74, -2.13, 0x8a1d16, 63 - 16); de(o, PISCA); cl(o, s * 0.62 + s * 0.13 - 0.028, 0.6, -2.168, s * 0.62 + s * 0.13 + 0.028, 0.74, -2.1, 0xa86a2c, 63 - 16); de(o, RE); cl(o, s * 0.46 - 0.04, 0.6, -2.163, s * 0.46 + 0.04, 0.74, -2.13, 0xb9b6a9, 63 - 16);
        // maçanetas e tampa do tanque
        for (i = 0; i < 2; i++) { var zh = i ? -0.06 : -0.8, yh = 0.74; de(o, FOSCO, s > 0 && i ? PORTA : CORPO); cl(o, s * (L.x(zh, yh) + 0.004) - 0.012, yh - 0.018, zh - 0.07, s * (L.x(zh, yh) + 0.004) + 0.012, yh + 0.018, zh + 0.07, 0x1b1c1d); if (n < 2) break; de(o, METAL, s > 0 && i ? PORTA : CORPO); cl(o, s * (L.x(zh, yh) + 0.018) - 0.008, yh - 0.004, zh - 0.055, s * (L.x(zh, yh) + 0.018) + 0.008, yh + 0.012, zh + 0.055, 0x9a9d9c); }
        if (n) { fresta(o, L, 0.8, 0.3, 0.895, s, s > 0 ? PORTA : CORPO); fresta(o, L, -0.2, 0.3, 0.9, s); fresta(o, L, -0.9, 0.52, 0.91, s); }
      }
      placa(o, 0.67, -2.146, -1, 0x55); placa(o, 0.4, 2.215, 1, 0x55); friso(o, L, -0.86, 0.88, 0.5, 0.05, 0.012, 0x1d1e1f, FOSCO); retrovisores(o, 0.77, 0.94, 0.72, FOSCO, 0x202122);
      if (n > 1) {
        de(o, FOSCO); // frestas do capô e da tampa, palhetas, antena, escapamento, soleira
        for (s = -1; s <= 1; s += 2) { folha(o, [s * 0.69, 0.925, 0.98, s * 0.702, 0.925, 0.98, s * 0.648, 0.783, 2.02, s * 0.636, 0.783, 2.02], 0x0c0c0d, 0, 1, 0); folha(o, [s * 0.68, 0.944, -1.4, s * 0.692, 0.944, -1.4, s * 0.62, 0.888, -2.1, s * 0.608, 0.888, -2.1], 0x0c0c0d, 0, 1, 0); }
        folha(o, [-0.64, 0.793, 2.012, 0.64, 0.793, 2.012, 0.64, 0.79, 2.026, -0.64, 0.79, 2.026], 0x0c0c0d, 0, 1, 0.2);
        for (i = 0; i < 5; i++) cl(o, -0.24, 0.944, 1.03 + i * 0.022, 0.24, 0.948, 1.04 + i * 0.022, 0x111111, 4); barra(o, -0.72, 0.9, 1.06, -0.76, 1.5, 0.82, 0.006, 0.006, 0x3a3a3a);
        de(o, METAL); cil(o, -0.5, 0.27, -2.24, 0.03, 0.03, 0.28, 8, 0x6a5445, 'z', 1, 0, 0x0a0a0a); de(o, FOSCO); cl(o, -0.09, 0.79, -2.155, 0.09, 0.81, -2.14, 0x1b1c1d);
      }
      if (n >= 1) { // porta-malas por dentro e o reforço da tampa
        de(o, DENTRO); cova(o, D, -2.1, -1.36, 0.5, 0x6b6154); cil(o, 0.3, 0.5, -1.74, 0.25, 0.25, 0.12, n > 1 ? 14 : 8, 0x1e1e1e, 'y', 2); de(o, METAL); cil(o, 0.3, 0.62, -1.74, 0.13, 0.11, 0.01, n > 1 ? 12 : 7, 0x54564f, 'y', 2); de(o, DENTRO); K.chanfrada(o, -0.5, 0.5, -1.95, -0.12, 0.68, -1.72, 0.012, 0x7a3f2c); cl(o, -0.4, 0.68, -1.85, -0.22, 0.71, -1.82, 0x55564f);
        de(o, DENTRO, TAMPA); var ma = meiaEm(D, -1.4) * 0.82, mb = meiaEm(D, -2.1) * 0.82, ha = alturaEm(D, -1.4, 0) - 0.045, hb = alturaEm(D, -2.1, 0) - 0.045; for (s = -1; s <= 1; s += 2) barra(o, s * ma, ha, -1.42, s * mb, hb, -2.08, 0.06, 0.03, 0x4b4841); barra(o, -mb, hb, -2.08, mb, hb, -2.08, 0.06, 0.03, 0x4b4841);
      }
      if (n >= 1) { interior(o, L, C, V, { piso: 0.3 }); banco(o, 0.36, 0.42, -0.14, 0.5, 0.52); banco(o, -0.36, 0.42, -0.14, 0.5, 0.52); banco(o, 0, 0.42, -0.94, 1.3, 0.46); if (n > 1) { de(o, DENTRO); cl(o, -0.72, 0.87, -1.4, 0.72, 0.89, -1.1, 0x2c2822, 4); } }
      return { raio: 0.31, rodas: quatro(0.755, 0.31, 1.32, -1.3), fazRoda: function (r) { rodaDeCarro(r, 0.31, 0.185, 0); }, porta: { x: 0.86, z: 0.8 }, volante: V, quadril: [0.36, 0.475, -0.16], reclina: 0.24, volanteR: 0.18, pes: [[0.44, 0.35, 0.62], [0.24, 0.35, 0.64]],
        D: D, cab: C, palhetas: palhetas(o, C), tampa: { y: alturaEm(D, -1.36, 0), z: -1.35 }, olho: [0.36, 1.235, -0.2], comprimento: 4.36, largura: 1.76, altura: 1.46, malas: -2.15, capo: 2.1, teto: 1.2 };
    },
    'picape': function (o, g) {
      var D = { larg: 0.95, soleira: 0.38, vinco: 0.76, ombro: 0.04, coroa: 0.03, z0: -2.46, z1: 2.36, porta: [-0.18, 1.02], cinta: [[-2.46, 1.08], [-0.36, 1.08], [1.28, 1.08], [1.9, 1.05], [2.36, 0.99]], planta: [[-2.46, 0.015], [-2.2, 0], [1.7, 0], [2.36, 0.07]],
        arcos: [{ z: -1.48, r: 0.46, y: 0.4 }, { z: 1.52, r: 0.46, y: 0.4 }], tampa: [[1.27, 2.36, o.nv === 0.5 ? CAPO : 0]] };
      var C = { za: 1.3, zb: 0.78, zc: -0.26, zd: -0.34, y0: 1.085, y1: 1.62, w0: 0.88, w1: 0.72, zp: -0.34 }, V = { x: 0.4, y: 1.0, z: 0.78, inclina: 0.55, r: 0.2 }, s, i, n = o.nv, w = 0.79, y = 0.82, t = 1.08;
      var L = casco(o, D); cabine(o, g, C);
      // caçamba
      de(o, PINTURA); for (s = -1; s <= 1; s += 2) { folha(o, [s * w, y, -2.38, s * w, y, -0.42, s * w, t, -0.42, s * w, t, -2.38], 0xdddddd, -s, 0, 0); folha(o, [s * w, t, -2.38, s * w, t, -0.36, s * 0.89, t + 0.004, -0.36, s * 0.875, t + 0.004, -2.46], TINTA, 0, 1, 0); }
      folha(o, [-0.89, t, -0.42, 0.89, t, -0.42, 0.89, t, -0.34, -0.89, t, -0.34], TINTA, 0, 1, 0); folha(o, [-w, y, -0.42, w, y, -0.42, w, t, -0.42, -w, t, -0.42], 0xdddddd, 0, 0, -1); folha(o, [-w, y, -2.38, w, y, -2.38, w, t, -2.38, -w, t, -2.38], 0xdddddd, 0, 0, 1); folha(o, [-w, t, -2.38, w, t, -2.38, 0.875, t, -2.46, -0.875, t, -2.46], TINTA, 0, 1, 0);
      de(o, METAL); folha(o, [-w, y, -2.38, w, y, -2.38, w, y, -0.42, -w, y, -0.42], 0x6b6355, 0, 1, 0); if (n) for (i = 0; i < 7; i++) cl(o, -0.69 + i * 0.23 - 0.035, y, -2.37, -0.69 + i * 0.23 + 0.035, y + 0.018, -0.43, 0x756c5c, 1 + 2 + 4);
      for (s = -1; s <= 1; s += 2) { de(o, PINTURA); perfil(o, [s * w, y, s * 0.55, y, s * 0.55, y + 0.12, s * 0.62, y + 0.2, s * w, y + 0.2], -1.9, -1.06, 'z', 0xdddddd); }
      if (n) { de(o, FOSCO); cil(o, -0.28, y + 0.02, -0.86, 0.33, 0.33, 0.19, n > 1 ? 14 : 9, 0x222222, 'y', 2, 0, 0x2a2a2a); de(o, METAL); cil(o, -0.28, y + 0.21, -0.86, 0.19, 0.17, 0.006, 10, 0x83857f, 'y', 2); }
      // santantônio
      de(o, METAL); if (n) { galho(o, [[-0.8, t, -0.5, 0.032], [-0.8, 1.55, -0.52, 0.032], [-0.68, 1.7, -0.52, 0.032], [0.68, 1.7, -0.52, 0.032], [0.8, 1.55, -0.52, 0.032], [0.8, t, -0.5, 0.032]], n > 1 ? 7 : 5, 0x36393a, { suave: 1.2 }); }
      parachoque(o, 2.36, 1, 0.42, 0.95, 0.21, METAL, 0x5a5d5e); parachoque(o, -2.46, -1, 0.44, 0.93, 0.15, METAL, 0x4b4e4f);
      // frente: grade larga pintada, faróis redondos dentro dela
      de(o, FOSCO); folha(o, [-0.82, 0.69, 2.366, 0.82, 0.69, 2.366, 0.8, 0.95, 2.366, -0.8, 0.95, 2.366], 0x0d0e0f, 0, 0, 1); de(o, PINTURA); if (n) { cl(o, -0.83, 0.94, 2.36, 0.83, 0.965, 2.385, 0xd0d0d0, 63 - 32); cl(o, -0.83, 0.675, 2.36, 0.83, 0.7, 2.385, 0xd0d0d0, 63 - 32); de(o, METAL); for (i = 0; i < 9; i++) cl(o, -0.42 + i * 0.105 - 0.009, 0.7, 2.366, -0.42 + i * 0.105 + 0.009, 0.94, 2.38, 0x7f8382, 63 - 32 - 12); }
      for (s = -1; s <= 1; s += 2) {
        farol(o, s * 0.64, 0.825, 2.37, 0.1, 0.1, true); de(o, PISCA); cl(o, s * 0.82 - 0.05, 0.56 + 0.1, 2.3, s * 0.82 + 0.05, 0.73, 2.4, 0xa86a2c, 63 - 32);
        de(o, LANTERNA); cl(o, s * 0.83 - 0.065, 0.72, -2.49, s * 0.83 + 0.065, 0.9, -2.45, 0x8a1d16, 63 - 16); de(o, PISCA); cl(o, s * 0.83 - 0.065, 0.9, -2.49, s * 0.83 + 0.065, 0.96, -2.45, 0xa86a2c, 63 - 16); de(o, RE); cl(o, s * 0.83 - 0.065, 0.66, -2.488, s * 0.83 + 0.065, 0.72, -2.45, 0xb9b6a9, 63 - 16);
        var yh = 0.9, zh = -0.04; de(o, FOSCO, s > 0 ? PORTA : CORPO); cl(o, s * (L.x(zh, yh) + 0.004) - 0.012, yh - 0.02, zh - 0.08, s * (L.x(zh, yh) + 0.004) + 0.012, yh + 0.02, zh + 0.08, 0x1b1c1d);
        if (n) { fresta(o, L, 1.02, 0.42, 1.075, s, s > 0 ? PORTA : CORPO); fresta(o, L, -0.18, 0.42, 1.075, s); fresta(o, L, -0.38, 0.4, 1.075, s); } if (n > 1) { de(o, FOSCO); barra(o, s * 0.93, 0.33, 0.95, s * 0.93, 0.33, -0.95, 0.05, 0.05, 0x26282a); }
      }
      placa(o, 0.52, 2.475, 1, 0x2a); placa(o, 0.665, -2.47, -1, 0x2a); retrovisores(o, 0.86, 1.13, 1.0, FOSCO, 0x202122);
      if (n) { de(o, FOSCO); K.moldura(o, [-0.7, 0.7, -2.462, 0.7, 0.7, -2.462, 0.7, 1.03, -2.462, -0.7, 1.03, -2.462], [0.025, 0.08], 0x0c0c0d, 0x0c0c0d, 0.004, 0, 0, -1, true); cl(o, -0.09, 0.93, -2.475, 0.09, 0.965, -2.46, 0x1b1c1d); friso(o, L, -2.0, 1.0, 0.6, 0.045, 0.01, 0x232425, FOSCO); }
      if (n > 1) { de(o, FOSCO); for (s = -1; s <= 1; s += 2) { folha(o, [s * 0.76, 1.1, 1.3, s * 0.772, 1.1, 1.3, s * 0.72, 1.015, 2.33, s * 0.708, 1.015, 2.33], 0x0c0c0d, 0, 1, 0); } de(o, METAL); cil(o, -0.62, 0.36, -2.52, 0.034, 0.034, 0.3, 8, 0x6a5445, 'z', 1, 0, 0x0a0a0a); de(o, PINTURA); K.chanfrada(o, -0.28, 1.09, 1.55, 0.28, 1.135, 2.0, 0.03, TINTA); }
      if (n >= 1) { interior(o, L, C, V, { piso: 0.44 }); banco(o, 0, 0.6, 0.14, 1.5, 0.56, 0x4d4a42); }
      // o que se guarda na caçamba: caixote, galão e lona
      if (n) { de(o, DENTRO, PEDAL); K.chanfrada(o, 0.18, y + 0.02, -1.72, 0.52, y + 0.34, -1.2, 0.012, 0x7d6540); if (n > 1) for (i = 0; i < 3; i++) for (s = 0; s < 2; s++) cl(o, 0.17, y + 0.05 + i * 0.1, s ? -1.735 : -1.2, 0.53, y + 0.12 + i * 0.1, s ? -1.72 : -1.185, 0x8d7449); de(o, METAL, PEDAL); K.chanfrada(o, -0.5, y + 0.02, -1.62, -0.3, y + 0.42, -1.28, 0.03, 0x8c3226); de(o, FOSCO, PEDAL); cl(o, -0.415, y + 0.42, -1.55, -0.385, y + 0.47, -1.36, 0x1b1c1d); }
      trouxa(o, y + 0.14, -2.05, 0.13, 0.5, y, PEDAL);
      return { carga: PEDAL, raio: 0.385, rodas: quatro(0.81, 0.385, 1.52, -1.48), fazRoda: function (r) { rodaDeCarro(r, 0.385, 0.235, 1); }, porta: { x: 0.93, z: 1.02 }, volante: V, quadril: [0.4, 0.655, 0.12], reclina: 0.16, volanteR: 0.195, pes: [[0.48, 0.49, 0.88], [0.28, 0.49, 0.9]],
        D: D, cab: C, palhetas: palhetas(o, C), olho: [0.4, 1.42, 0.1], comprimento: 4.96, largura: 1.9, altura: 1.72, malas: -2.46, capo: 2.36, teto: 1.35 };
    },
    'moto': function (o) {
      var n = o.nv, l = n > 1 ? 7 : 5, s, i, F = 0x33373a, q0;
      function tubo(P, c, m, p, lados) { de(o, m === undefined ? FOSCO : m, p); galho(o, P, lados || l, c, { suave: 1.2, tampas: 3 }); }
      // garfo, mesa, guidão, farol e painel giram juntos (peça 5)
      for (s = -1; s <= 1; s += 2) {
        tubo([[s * 0.085, 0.31, 0.72, 0.026], [s * 0.085, 0.58, 0.62, 0.028]], 0x4a4d4f, METAL, VOLANTE); tubo([[s * 0.085, 0.56, 0.628, 0.019], [s * 0.085, 1.0, 0.465, 0.019]], 0xb4b7b6, METAL, VOLANTE);
        tubo([[s * 0.03, 1.02, 0.44, 0.013], [s * 0.16, 1.05, 0.42, 0.013], [s * 0.25, 1.1, 0.34, 0.013], [s * 0.37, 1.075, 0.245, 0.013]], 0xa0a3a2, METAL, VOLANTE); tubo([[s * 0.285, 1.095, 0.315, 0.019], [s * 0.385, 1.073, 0.235, 0.019]], 0x17181a, FOSCO, VOLANTE);
        if (n) { tubo([[s * 0.27, 1.11, 0.345, 0.006], [s * 0.36, 1.1, 0.315, 0.005], [s * 0.4, 1.085, 0.3, 0.007]], 0x7c7f7e, METAL, VOLANTE, 4); tubo([[s * 0.22, 1.1, 0.36, 0.006], [s * 0.27, 1.24, 0.33, 0.006]], 0x2a2c2d, FOSCO, VOLANTE, 4); de(o, FOSCO, VOLANTE); torno(o, 'z', n > 1 ? 10 : 6, [[0.325, s * 0.29, 1.27, 0.052, 0.04, 0x1b1c1d, 2], [0.345, s * 0.29, 1.27, 0.04, 0.03, 0x1b1c1d, 2]], { tampas: 2, suave: 0.8 }); de(o, VIDRO, VOLANTE); cil(o, s * 0.29, 1.27, 0.32, 0.047, 0.047, 0.004, n > 1 ? 10 : 6, 0x66757a, 'z', 1); }
        de(o, PISCA, VOLANTE); K.bolha(o, s * 0.17, 0.9, 0.52, 0.03, 0.025, 0.03, 6, 0xa86a2c, 0, 1);
      }
      de(o, FOSCO, VOLANTE); cl(o, -0.115, 0.985, 0.42, 0.115, 1.01, 0.5, F); cl(o, -0.105, 0.82, 0.49, 0.105, 0.85, 0.57, F);
      if (n) { for (s = -1; s <= 1; s += 2) { cil(o, s * 0.052, 1.02, 0.455, 0.04, 0.043, 0.05, n > 1 ? 12 : 7, 0x17181a, 'y', 0); de(o, MOSTRADOR, VOLANTE); cil(o, s * 0.052, 1.068, 0.455, 0.038, 0.038, 0.004, n > 1 ? 12 : 7, 0x0d0f10, 'y', 2); if (n > 1) { de(o, METAL, VOLANTE); for (i = 0; i < 8; i++) { var a3 = -2.1 + i * 0.6; barra(o, s * 0.052 + Math.sin(a3) * 0.026, 1.0735, 0.455 + Math.cos(a3) * 0.026, s * 0.052 + Math.sin(a3) * 0.035, 1.0735, 0.455 + Math.cos(a3) * 0.035, 0.003, 0.002, 0xd8d3bf); } } de(o, FOSCO, VOLANTE); } }
      // farol redondo com aro
      torno(o, 'z', n > 1 ? 14 : 8, [[0.44, 0, 0.915, 0.05, 0.05, 0x1f2122, 2], [0.5, 0, 0.915, 0.092, 0.092, 0x1f2122, 2], [0.565, 0, 0.915, 0.098, 0.098, 0x1f2122, 2]], { tampas: 1, suave: 0.8 }); farol(o, 0, 0.915, 0.565, 0.085, 0.085, true); o.marcas[o.marcas.length - 1][1] = VOLANTE; o.marcas[o.marcas.length - 2][1] = VOLANTE;
      // para-lama da frente, rente ao pneu
      de(o, PINTURA, VOLANTE); q0 = o.p.length / 3; for (i = 0; i < 7; i++) { var a = 0.72 + i * 0.25, b = a + 0.25, R = 0.348; for (s = -1; s <= 1; s += 2) { K.folhaDupla(o, [0, 0.31 + Math.sin(a) * R + 0.012, 0.72 - Math.cos(a) * R, s * 0.062, 0.31 + Math.sin(a) * R - 0.012, 0.72 - Math.cos(a) * R, s * 0.062, 0.31 + Math.sin(b) * R - 0.012, 0.72 - Math.cos(b) * R, 0, 0.31 + Math.sin(b) * R + 0.012, 0.72 - Math.cos(b) * R], TINTA, s * 0.3, Math.sin(a), -Math.cos(a)); } } K.suavizar(o, q0, 0.9);
      // quadro, balança, amortecedores
      tubo([[0, 0.98, 0.43, 0.026], [0, 0.86, 0.36, 0.028], [0, 0.78, -0.1, 0.024], [0, 0.74, -0.42, 0.022]], F);
      for (s = -1; s <= 1; s += 2) {
        tubo([[s * 0.03, 0.86, 0.38, 0.02], [s * 0.1, 0.5, 0.3, 0.019], [s * 0.11, 0.24, 0.14, 0.019], [s * 0.11, 0.23, -0.2, 0.019], [s * 0.1, 0.42, -0.26, 0.019], [s * 0.08, 0.76, -0.3, 0.018]], F); tubo([[s * 0.1, 0.4, -0.2, 0.022], [s * 0.1, 0.31, -0.68, 0.019]], F); tubo([[s * 0.08, 0.75, -0.2, 0.016], [s * 0.09, 0.76, -0.72, 0.016]], F);
        tubo([[s * 0.135, 0.33, -0.6, 0.014], [s * 0.125, 0.72, -0.46, 0.014]], 0xa0a3a2, METAL); if (n > 1) { var P = []; for (i = 0; i <= 28; i++) { var u = i / 28, th = i * 1.57; P.push([s * (0.134 - 0.008 * u) + Math.cos(th) * 0.026, 0.4 + 0.26 * u, -0.575 + 0.1 * u + Math.sin(th) * 0.026, 0.006]); } tubo(P, 0x8b2f24, PINTURA + 1, 0, 4); } else tubo([[s * 0.133, 0.4, -0.575, 0.028], [s * 0.127, 0.64, -0.49, 0.028]], 0x3a3c3d);
        if (n) { tubo([[s * 0.11, 0.3, 0.02, 0.014], [s * 0.22, 0.3, 0.02, 0.018]], 0x1c1d1e); tubo([[s * 0.11, 0.33, -0.38, 0.012], [s * 0.2, 0.34, -0.36, 0.015]], 0x1c1d1e); }
      }
      // motor: cárter, tampas redondas, cilindro com aletas, carburador, escapamento
      de(o, METAL); K.chanfrada(o, -0.13, 0.23, -0.17, 0.13, 0.44, 0.2, 0.035, 0x565a5b); torno(o, 'x', n > 1 ? 14 : 8, [[0.12, 0.02, 0.33, 0.115, 0.1, 0x7d8181, 2], [0.165, 0.02, 0.33, 0.1, 0.085, 0x868a89, 2]], { tampas: 2, suave: 0.6 }); torno(o, 'x', n > 1 ? 14 : 8, [[-0.165, 0.02, 0.33, 0.1, 0.085, 0x868a89, 2], [-0.12, 0.02, 0.33, 0.115, 0.1, 0x7d8181, 2]], { tampas: 1, suave: 0.6 });
      for (i = 0; i < (n > 1 ? 7 : 3); i++) { var yy = 0.45 + i * (n > 1 ? 0.03 : 0.07), hh = n > 1 ? 0.012 : 0.035; cl(o, -0.1, yy, 0.02 + i * 0.006, 0.1, yy + hh, 0.21 + i * 0.006, 0x8f9392); } cl(o, -0.065, 0.44, 0.05, 0.065, 0.67, 0.19, 0x3a3d3e); K.chanfrada(o, -0.085, 0.655, 0.05, 0.085, 0.715, 0.22, 0.02, 0x7d8181); de(o, FOSCO); cil(o, 0, 0.56, -0.08, 0.04, 0.035, 0.12, 7, 0x2c2e30, 'z', 3); K.chanfrada(o, -0.09, 0.47, -0.24, 0.09, 0.68, -0.09, 0.02, 0x1f2122);
      tubo([[-0.05, 0.6, 0.2, 0.021], [-0.07, 0.56, 0.33, 0.021], [-0.12, 0.3, 0.33, 0.021], [-0.15, 0.2, 0.15, 0.021], [-0.17, 0.24, -0.2, 0.023], [-0.175, 0.3, -0.36, 0.024]], 0x8a7866, METAL); tubo([[-0.175, 0.3, -0.34, 0.03], [-0.18, 0.32, -0.42, 0.045], [-0.19, 0.4, -0.84, 0.048], [-0.19, 0.41, -0.88, 0.03]], 0x83807a, METAL); de(o, FOSCO); cil(o, -0.19, 0.412, -0.892, 0.018, 0.018, 0.02, 6, 0x050505, 'z', 1);
      // tanque, laterais, banco, rabeta, garupa
      de(o, PINTURA); torno(o, 'z', n > 1 ? 14 : 9, [[-0.14, 0, 0.79, 0.075, 0.05, TINTA, 2.4], [-0.05, 0, 0.825, 0.115, 0.095, TINTA, 2.6], [0.1, 0, 0.85, 0.145, 0.115, TINTA, 2.7], [0.26, 0, 0.86, 0.14, 0.11, TINTA, 2.6], [0.36, 0, 0.86, 0.09, 0.08, TINTA, 2.4], [0.4, 0, 0.855, 0.045, 0.045, TINTA, 2]], { suave: 0.9, giro: 0.22 }); de(o, METAL); cil(o, 0, 0.955, 0.2, 0.036, 0.033, 0.024, 10, 0xa5a8a6, 'y', 2); if (n > 1) { de(o, FOSCO); for (s = -1; s <= 1; s += 2) folha(o, [s * 0.146, 0.79, 0.0, s * 0.158, 0.8, 0.1, s * 0.157, 0.88, 0.1, s * 0.143, 0.86, 0.0], 0x1b1c1d, s, 0.1, 0), folha(o, [s * 0.158, 0.8, 0.1, s * 0.155, 0.82, 0.24, s * 0.15, 0.89, 0.23, s * 0.157, 0.88, 0.1], 0x1b1c1d, s, 0.1, 0); }
      for (s = -1; s <= 1; s += 2) { de(o, PINTURA); perfil(o, [-0.1, 0.72, -0.12, 0.56, -0.3, 0.52, -0.42, 0.66, -0.4, 0.74], s * 0.105 - 0.012, s * 0.105 + 0.012, 'x', TINTA); }
      de(o, DENTRO); q0 = o.p.length / 3; perfil(o, [-0.8, 0.83, -0.74, 0.76, -0.14, 0.75, -0.08, 0.81, -0.18, 0.845, -0.4, 0.85, -0.52, 0.885, -0.76, 0.895], -0.12, 0.12, 'x', 0x23201d); de(o, FOSCO); if (n > 1) barra(o, 0.121, 0.835, -0.18, 0.121, 0.86, -0.7, 0.004, 0.012, 0x8d8a80), barra(o, -0.121, 0.835, -0.18, -0.121, 0.86, -0.7, 0.004, 0.012, 0x8d8a80);
      de(o, PINTURA); q0 = o.p.length / 3; for (i = 0; i < 6; i++) { a = 0.42 + i * 0.27; b = a + 0.27; R = 0.36; for (s = -1; s <= 1; s += 2) K.folhaDupla(o, [0, 0.31 + Math.sin(a) * R + 0.03, -0.68 - Math.cos(a) * R, s * 0.075, 0.31 + Math.sin(a) * R, -0.68 - Math.cos(a) * R, s * 0.075, 0.31 + Math.sin(b) * R, -0.68 - Math.cos(b) * R, 0, 0.31 + Math.sin(b) * R + 0.03, -0.68 - Math.cos(b) * R], TINTA, s * 0.3, Math.sin(a), -Math.cos(a)); } K.suavizar(o, q0, 0.9);
      de(o, FOSCO); cl(o, -0.045, 0.74, -0.93, 0.045, 0.8, -0.84, 0x1b1c1d); de(o, LANTERNA); cl(o, -0.055, 0.745, -0.955, 0.055, 0.805, -0.93, 0x8a1d16); for (s = -1; s <= 1; s += 2) { de(o, PISCA); K.bolha(o, s * 0.14, 0.77, -0.85, 0.028, 0.024, 0.028, 6, 0xa86a2c, 0, 1); tubo([[s * 0.03, 0.77, -0.85, 0.007], [s * 0.13, 0.77, -0.85, 0.007]], 0x1b1c1d, FOSCO, 0, 4); }
      if (n) { de(o, FOSCO); folha(o, [-0.09, 0.6, -0.985, 0.09, 0.6, -0.985, 0.09, 0.71, -0.965, -0.09, 0.71, -0.965], 0xb9b8ae, 0, 0, -1); cl(o, -0.02, 0.62, -0.955, 0.02, 0.76, -0.925, 0x1b1c1d); tubo([[0.1, 0.89, -0.5, 0.01], [0.12, 0.93, -0.74, 0.01], [-0.12, 0.93, -0.74, 0.01], [-0.1, 0.89, -0.5, 0.01]], 0x83807a, METAL, 0, 5); de(o, FOSCO); barra(o, 0.095, 0.4, -0.16, 0.095, 0.345, -0.66, 0.01, 0.05, 0x1b1c1d); }
      trouxa(o, 1.035, -0.7, 0.115, 0.25, 0.9, PORTA); if (n > 1) { de(o, PINTURA + 1, PORTA); cl(o, 0.13, 0.62, -0.7, 0.225, 0.86, -0.42, 0x6b5f42); cl(o, 0.127, 0.78, -0.71, 0.232, 0.87, -0.41, 0x5a5038); }   // e um alforje do lado que o escapamento não queima
      return { carga: PORTA, raio: 0.31, rodas: [{ x: 0, y: 0.31, z: 0.72, dir: 1 }, { x: 0, y: 0.31, z: -0.68, dir: 0 }], fazRoda: function (r, k) { rodaDeRaios(r, 0.31, k ? 0.11 : 0.09, n > 1 ? 20 : 8, true); }, eixoDirecao: [0, 0.98, 0.45, 0.345], quadril: [0, 0.905, -0.3], tronco: 0.3, pes: [[0.16, 0.33, 0.02], [-0.16, 0.33, 0.02]], maos: [[0.335, 1.085, 0.272], [-0.335, 1.085, 0.272]],
        olho: [0, 1.47, -0.3], comprimento: 2.05, largura: 0.78, altura: 1.3, malas: -0.85, capo: 0.95, duas: true };
    },
    'bicicleta': function (o) {
      var n = o.nv, l = n > 1 ? 7 : 4, s, i, c = 0.0;
      function tubo(P, cor, m, p, lados) { de(o, m === undefined ? PINTURA : m, p); galho(o, P, lados || l, cor === undefined ? TINTA : cor, { suave: 1.2, tampas: 3 }); }
      tubo([[0, 0.28, -0.03, 0.019], [0, 0.82, -0.2, 0.017]]); tubo([[0, 0.76, -0.18, 0.016], [0, 0.82, 0.37, 0.016]]); tubo([[0, 0.29, -0.03, 0.02], [0, 0.72, 0.4, 0.02]]); tubo([[0, 0.67, 0.42, 0.024], [0, 0.86, 0.355, 0.024]]);
      tubo([[0, 0.8, -0.193, 0.012], [0, 0.93, -0.235, 0.012]], 0x9a9d9c, METAL);
      for (s = -1; s <= 1; s += 2) { tubo([[s * 0.03, 0.28, -0.03, 0.011], [s * 0.052, 0.34, -0.52, 0.01]], undefined, PINTURA, 0, 4); tubo([[s * 0.02, 0.77, -0.185, 0.009], [s * 0.052, 0.34, -0.52, 0.009]], undefined, PINTURA, 0, 4); }
      // garfo e guidão (peça 5)
      for (s = -1; s <= 1; s += 2) { tubo([[s * 0.03, 0.7, 0.42, 0.013], [s * 0.042, 0.6, 0.45, 0.013], [s * 0.045, 0.42, 0.505, 0.011], [s * 0.045, 0.34, 0.55, 0.009]], undefined, PINTURA, VOLANTE, 5); tubo([[0, 0.97, 0.38, 0.011], [s * 0.12, 0.985, 0.4, 0.011], [s * 0.24, 1.02, 0.34, 0.011], [s * 0.285, 1.005, 0.2, 0.011]], 0xa0a3a2, METAL, VOLANTE); tubo([[s * 0.27, 1.012, 0.265, 0.016], [s * 0.287, 1.0, 0.16, 0.016]], 0x1c1815, FOSCO, VOLANTE); if (n) tubo([[s * 0.255, 1.0, 0.33, 0.005], [s * 0.275, 0.97, 0.24, 0.005]], 0x8f9291, METAL, VOLANTE, 4); }
      tubo([[0, 0.84, 0.36, 0.012], [0, 0.98, 0.312, 0.012], [0, 0.985, 0.38, 0.013]], 0x9a9d9c, METAL, VOLANTE);
      // selim de couro com molas, garupa, para-lamas, farolete, caixa de corrente
      de(o, DENTRO); perfil(o, [-0.085, -0.36, 0.085, -0.36, 0.1, -0.29, 0.055, -0.16, 0.022, -0.05, -0.022, -0.05, -0.055, -0.16, -0.1, -0.29], 0.925, 0.965, 'y', 0x3c2a1f, 0x4a3426); if (n > 1) for (s = -1; s <= 1; s += 2) { de(o, METAL); cil(o, s * 0.055, 0.885, -0.3, 0.018, 0.018, 0.045, 7, 0x8f9291, 'y', 0); }
      de(o, METAL); if (n) { for (i = 0; i < 3; i++) barra(o, -0.06 + i * 0.06, 0.7, -0.33, -0.06 + i * 0.06, 0.7, -0.76, 0.012, 0.01, 0x55585a); barra(o, -0.075, 0.7, -0.75, 0.075, 0.7, -0.75, 0.012, 0.012, 0x55585a); barra(o, -0.075, 0.7, -0.4, 0.075, 0.7, -0.4, 0.012, 0.012, 0x55585a); for (s = -1; s <= 1; s += 2) barra(o, s * 0.055, 0.34, -0.53, s * 0.07, 0.695, -0.64, 0.009, 0.009, 0x55585a); }
      [[0.55, VOLANTE, 0.6, 7], [-0.52, 0, 0.62, 8]].forEach(function (f, w) { var q0; de(o, PINTURA, f[1]); q0 = o.p.length / 3; for (i = 0; i < f[3]; i++) { var a = f[2] + i * 0.27 + (w ? 0.2 : 0), b = a + 0.27, R = 0.375; K.folhaDupla(o, [-0.028, 0.34 + Math.sin(a) * R, f[0] - Math.cos(a) * R, 0.028, 0.34 + Math.sin(a) * R, f[0] - Math.cos(a) * R, 0.028, 0.34 + Math.sin(b) * R, f[0] - Math.cos(b) * R, -0.028, 0.34 + Math.sin(b) * R, f[0] - Math.cos(b) * R], TINTA, 0, Math.sin(a), -Math.cos(a)); } K.suavizar(o, q0, 0.9); });
      de(o, METAL, VOLANTE); torno(o, 'z', n > 1 ? 10 : 6, [[0.42, 0, 0.88, 0.02, 0.02, 0x9a9d9c, 2], [0.47, 0, 0.88, 0.045, 0.045, 0x9a9d9c, 2]], { tampas: 1, suave: 0.8 }); de(o, FAROL, VOLANTE); cil(o, 0, 0.88, 0.47, 0.042, 0.038, 0.006, n > 1 ? 10 : 6, 0xd6d3c4, 'z', 2); de(o, LANTERNA); cil(o, 0, 0.57, -0.845, 0.022, 0.026, 0.014, 7, 0x8a1d16, 'z', 3);
      de(o, FOSCO); if (n) { perfil(o, [0.06, 0.29, -0.02, 0.38, -0.5, 0.385, -0.56, 0.34, -0.5, 0.295, -0.02, 0.19], 0.052, 0.058, 'x', 0x202224); if (n > 1) perfil(o, [0.06, 0.29, -0.02, 0.38, -0.5, 0.385, -0.56, 0.34, -0.5, 0.295, -0.02, 0.19], 0.04, 0.046, 'x', 0x202224); }
      // pedivela e coroa (peça 7, gira em (0, 0,28, −0,03))
      de(o, METAL, PEDAL); cil(o, 0.034, 0.28, -0.03, 0.085, 0.085, 0.006, n > 1 ? 14 : 8, 0x8f9291, 'x', 3); for (s = -1; s <= 1; s += 2) { barra(o, s * 0.066, 0.28, -0.03, s * 0.07, 0.28 + s * 0.16, -0.03, 0.013, 0.018, 0x7c7f7e); }
      de(o, FOSCO, PEDAL); for (s = -1; s <= 1; s += 2) cl(o, s * 0.12 - 0.045, 0.28 + s * 0.16 - 0.011, -0.065, s * 0.12 + 0.045, 0.28 + s * 0.16 + 0.011, 0.005, 0x191a1b);
      trouxa(o, 0.8, -0.56, 0.09, 0.2, 0.7, PORTA);
      return { carga: PORTA, raio: 0.34, rodas: [{ x: 0, y: 0.34, z: 0.55, dir: 1 }, { x: 0, y: 0.34, z: -0.52, dir: 0 }], fazRoda: function (r) { rodaDeRaios(r, 0.34, 0.038, n > 1 ? 24 : 10, false); }, eixoDirecao: [0, 0.8, 0.375, 0.32], quadril: [0, 0.985, -0.245], tronco: 0.32, pedivela: { y: 0.28, z: -0.03, r: 0.16, x: 0.115 }, maos: [[0.28, 1.01, 0.215], [-0.28, 1.01, 0.215]],
        olho: [0, 1.45, -0.34], comprimento: 1.8, largura: 0.6, altura: 1.05, malas: -0.75, capo: 0.8, duas: true };
    },
  };

  // Junta as obras numa geometria com `peca` = (parte, matéria).
  // ── a van e a ambulância: só existem paradas ─────────────────────────────────────────────
  // A mesma lataria dos que se dirigem até a cinta; dali para cima, caixa alta com o teto de cantos moles. As duas folhas de
  // trás são a peça TAMPA (a de x > 0 e a de x < 0 giram para lados opostos). op: carga (sem janela), socorro (ambulância).
  function furgao(o, alt, op) {
    var D = { larg: 0.97, soleira: 0.36, vinco: 0.74, ombro: 0.02, coroa: 0.045, aberto: 0.785, z0: -2.6, z1: 2.5, porta: [0.42, 1.28], cinta: [[-2.6, 1.16], [1.62, 1.16], [2.1, 1.07], [2.5, 0.92]], planta: [[-2.6, 0.015], [-2.3, 0], [1.8, 0], [2.2, 0.035], [2.5, 0.13]],
      arcos: [{ z: -1.6, r: 0.43, y: 0.36 }, { z: 1.74, r: 0.43, y: 0.36 }], tampa: [[1.62, 2.5, CAPO]] };
    var L = casco(o, D), yb = 1.16, yt = alt - 0.17, w0 = 0.928, w1 = 0.855, topo = yt - (op.socorro ? 0.34 : 0.1), BORRACHA = 0x141516, n = o.nv, s, i, k, q0;
    function sx(y) { return w0 + (w1 - w0) * (y - yb) / (yt - yb); }
    function zf(y) { return 1.68 - 0.66 * (y - yb) / (yt - yb); }
    /** Polígono na lateral de cima: P = [z, y, ...], `e` para fora da lata. */
    function lado(P, s2, e, cor, mat) { var Q = [], j; for (j = 0; j < P.length; j += 2) Q.push(s2 * (sx(P[j + 1]) + e), P[j + 1], P[j]); de(o, mat); folha(o, Q, cor, s2, 0.1, 0); }
    /** Janela com borracha: o contorno cresce 3 cm a partir do meio. */
    function janela(P, s2, cor) { var cz = 0, cy = 0, m = P.length / 2, G = [], j; for (j = 0; j < m; j++) { cz += P[j * 2] / m; cy += P[j * 2 + 1] / m; } for (j = 0; j < m; j++) G.push(P[j * 2] + (P[j * 2] > cz ? 0.03 : -0.03), P[j * 2 + 1] + (P[j * 2 + 1] > cy ? 0.03 : -0.03)); lado(G, s2, 0.004, BORRACHA, FOSCO); lado(P, s2, 0.009, cor || 0x141b1f, cor ? DENTRO : VIDRO); }
    function risco(z, y0, y1, s2) { lado([z - 0.006, y0, z + 0.006, y0, z + 0.006, y1, z - 0.006, y1], s2, 0.004, 0x0c0c0d, FOSCO); }
    for (s = -1; s <= 1; s += 2) {
      lado([-2.6, yb, zf(yb), yb, zf(yt), yt, -2.6, yt], s, 0, TINTA, PINTURA);
      // porta da frente, quebra-vento, coluna do para-brisa
      janela([0.5, 1.22, 1.22, 1.22, 1.22, 1.36, zf(topo) - 0.12, topo, 0.5, topo], s); janela([1.33, 1.22, zf(1.22) - 0.08, 1.22, 1.33, 1.42], s);
      de(o, PINTURA); barra(o, s * (w0 - 0.03), yb - 0.03, zf(yb) + 0.02, s * (w1 - 0.03), yt + 0.01, zf(yt) + 0.02, 0.075, 0.06, TINTA);
      risco(1.28, yb, 1.5, s); risco(0.42, yb, topo + 0.05, s); fresta(o, L, 1.28, 0.42, yb, s); fresta(o, L, 0.42, 0.42, yb, s);
      de(o, FOSCO); cl(o, s * 0.955 - 0.012, 1.01, 0.5, s * 0.955 + 0.012, 1.05, 0.66, 0x1b1c1d);
      // porta de correr do lado da calçada, com o trilho; do outro, a tampinha do tanque
      if (s < 0) { risco(-0.74, yb, topo + 0.05, s); fresta(o, L, -0.74, 0.42, yb, s); de(o, FOSCO); cl(o, -0.962, 1.09, -2.3, -0.92, 1.125, -0.76, 0x101112); cl(o, -0.967, 1.0, 0.22, -0.94, 1.05, 0.36, 0x1b1c1d); }
      else { de(o, FOSCO); folha(o, [0.957, 0.86, -2.36, 0.957, 0.86, -2.16, 0.951, 1.06, -2.16, 0.951, 1.06, -2.36], 0x0c0c0d, 1, 0, 0); de(o, PINTURA); folha(o, [0.96, 0.867, -2.353, 0.96, 0.867, -2.167, 0.954, 1.053, -2.167, 0.954, 1.053, -2.353], TINTA, 1, 0, 0); }
      if (op.socorro) janela([-0.6, 1.36, 0.26, 1.36, 0.26, topo, -0.6, topo], s, 0x8a9a98);
      else if (!op.carga) { janela([-0.6, 1.24, 0.28, 1.24, 0.28, topo, -0.6, topo], s); janela([-2.1, 1.24, -0.92, 1.24, -0.92, topo, -2.1, topo], s); lado([-0.17, 1.24, -0.15, 1.24, -0.15, topo, -0.17, topo], s, 0.013, 0x2a2c2d, FOSCO); }
      else for (i = 0; i < 2; i++) { var za = i ? -0.6 : -2.36, zb = i ? 0.28 : -0.92; lado([za, 1.27, zb, 1.27, zb, 1.29, za, 1.29], s, 0.004, 0x9b9b9b, PINTURA); lado([za, topo - 0.02, zb, topo - 0.02, zb, topo, za, topo], s, 0.004, 0x8c8c8c, PINTURA); lado([za, 1.27, za + 0.02, 1.27, za + 0.02, topo, za, topo], s, 0.004, 0x9b9b9b, PINTURA); lado([zb - 0.02, 1.27, zb, 1.27, zb, topo, zb - 0.02, topo], s, 0.004, 0x9b9b9b, PINTURA); }
      // borrachão, retrovisor de haste, farol com pisca embaixo, lanterna em pé
      de(o, FOSCO); barra(o, s * 0.93, 1.2, 1.5, s * 1.1, 1.24, 1.55, 0.03, 0.03, ESCURO); barra(o, s * 0.91, 1.5, 1.36, s * 1.1, 1.47, 1.53, 0.022, 0.022, ESCURO); K.chanfrada(o, s * 1.12 - 0.085, 1.2, 1.51, s * 1.12 + 0.085, 1.5, 1.58, 0.02, 0x202122); de(o, METAL); folha(o, [s * 1.12 - 0.07, 1.215, 1.507, s * 1.12 + 0.07, 1.215, 1.507, s * 1.12 + 0.07, 1.485, 1.507, s * 1.12 - 0.07, 1.485, 1.507], 0x66757a, 0, 0, -1);
      farol(o, s * 0.615, 0.725, 2.508, 0.135, 0.085); de(o, PISCA); cl(o, s * 0.615 - 0.147, 0.57, 2.49, s * 0.615 + 0.147, 0.622, 2.52, 0xa86a2c, 63 - 32);
      de(o, LANTERNA); cl(o, s * 0.86 - 0.055, 0.92, -2.635, s * 0.86 + 0.055, 1.14, -2.59, 0x8a1d16, 63 - 16); de(o, PISCA); cl(o, s * 0.86 - 0.055, 0.82, -2.635, s * 0.86 + 0.055, 0.92, -2.59, 0xa86a2c, 63 - 16); de(o, RE); cl(o, s * 0.86 - 0.055, 0.73, -2.633, s * 0.86 + 0.055, 0.82, -2.59, 0xb9b6a9, 63 - 16);
    }
    friso(o, L, -2.56, -2.05, 0.62, 0.07, 0.012, 0x1d1e1f, FOSCO); friso(o, L, -1.15, 1.28, 0.62, 0.07, 0.012, 0x1d1e1f, FOSCO);
    // teto: fatias de um lado ao outro, que baixam nas duas pontas
    var X = [-w1, -w1 + 0.045, -w1 + 0.16, -0.42, 0, 0.42, w1 - 0.16, w1 - 0.045, w1], Y = [0, 0.075, 0.13, 0.16, 0.17, 0.16, 0.13, 0.075, 0], Z = [[-2.6, 0.5], [-2.46, 1], [0.7, 1], [0.94, 0.72], [zf(yt) + 0.03, 0.2]];
    de(o, PINTURA); q0 = o.p.length / 3;
    for (k = 0; k < 4; k++) for (i = 0; i < 8; i++) folha(o, [X[i], yt + Y[i] * Z[k][1], Z[k][0], X[i + 1], yt + Y[i + 1] * Z[k][1], Z[k][0], X[i + 1], yt + Y[i + 1] * Z[k + 1][1], Z[k + 1][0], X[i], yt + Y[i] * Z[k + 1][1], Z[k + 1][0]], TINTA, X[i] + X[i + 1], 0.8, 0);
    K.suavizar(o, q0, 0.7); var F = [], T2 = []; for (i = 0; i < 9; i++) { F.push(X[i], yt + Y[i] * 0.2, zf(yt) + 0.03); T2.push(X[i], yt + Y[i] * 0.5, -2.6); }
    folha(o, F, TINTA, 0, 0, 1); folha(o, T2, TINTA, 0, 0, -1);
    // para-brisa, borracha, painel atrás dele, palhetas
    var ya = 1.2, yc = yt - 0.03; de(o, FOSCO); folha(o, [-w0 + 0.03, 1.13, zf(1.13) + 0.028, w0 - 0.03, 1.13, zf(1.13) + 0.028, w1 - 0.02, yt, zf(yt) + 0.028, -w1 + 0.02, yt, zf(yt) + 0.028], BORRACHA, 0, 0.6, 0.8);
    de(o, VIDRO); folha(o, [-w0 + 0.1, ya, zf(ya) + 0.033, w0 - 0.1, ya, zf(ya) + 0.033, w1 - 0.07, yc, zf(yc) + 0.033, -w1 + 0.07, yc, zf(yc) + 0.033], 0x141b1f, 0, 0.6, 0.8);
    de(o, FOSCO); for (i = -1; i <= 1; i += 2) barra(o, i * 0.36 - 0.28, 1.19, 1.71, i * 0.36 + 0.24, 1.25, 1.68, 0.014, 0.014, 0x0b0b0b);
    // frente: grade funda com travessas entre os faróis
    folha(o, [-0.46, 0.56, 2.506, 0.46, 0.56, 2.506, 0.46, 0.83, 2.506, -0.46, 0.83, 2.506], 0x0c0d0e, 0, 0, 1); for (i = 0; i < 5; i++) cl(o, -0.45, 0.575 + i * 0.052, 2.506, 0.45, 0.592 + i * 0.052, 2.522, 0x2f3133, 63 - 32 - 3); de(o, PINTURA); cl(o, -0.1, 0.57, 2.51, 0.1, 0.82, 2.528, 0xd8d8d8, 63 - 32);
    parachoque(o, 2.5, 1, 0.34, 0.9, 0.2, FOSCO, 0x3a3c3d); parachoque(o, -2.6, -1, 0.36, 0.93, 0.18, FOSCO, 0x3a3c3d); placa(o, 0.45, 2.632, 1, 0x35); placa(o, 0.63, -2.612, -1, 0x35);
    // traseira: o quadro em volta do vão e as duas folhas
    de(o, PINTURA); for (s = -1; s <= 1; s += 2) folha(o, [s * 0.79, yb, -2.6, s * w0, yb, -2.6, s * w1, yt, -2.6, s * 0.77, yt, -2.6], TINTA, 0, 0, -1); folha(o, [-0.79, topo + 0.06, -2.6, 0.79, topo + 0.06, -2.6, 0.77, yt, -2.6, -0.77, yt, -2.6], TINTA, 0, 0, -1);
    for (s = -1; s <= 1; s += 2) {
      de(o, FOSCO, TAMPA); folha(o, [0, 0.735, -2.606, s * 0.79, 0.735, -2.606, s * 0.77, topo + 0.06, -2.606, 0, topo + 0.06, -2.606], 0x0c0c0d, 0, 0, -1);
      de(o, PINTURA, TAMPA); folha(o, [s * 0.006, 0.745, -2.612, s * 0.78, 0.745, -2.612, s * 0.762, topo + 0.05, -2.612, s * 0.006, topo + 0.05, -2.612], TINTA, 0, 0, -1);
      de(o, FOSCO, TAMPA); folha(o, [s * 0.09, 1.25, -2.616, s * 0.7, 1.25, -2.616, s * 0.685, topo - 0.01, -2.616, s * 0.09, topo - 0.01, -2.616], BORRACHA, 0, 0, -1);
      de(o, op.socorro ? DENTRO : VIDRO, TAMPA); folha(o, [s * 0.115, 1.275, -2.62, s * 0.675, 1.275, -2.62, s * 0.662, topo - 0.035, -2.62, s * 0.115, topo - 0.035, -2.62], op.socorro ? 0x8a9a98 : 0x141b1f, 0, 0, -1);
      de(o, METAL, TAMPA); for (i = 0; i < 3; i++) { var yd = [0.8, 1.15, topo - 0.02][i]; cl(o, s * 0.77 - 0.045, yd, -2.632, s * 0.77 + 0.035, yd + 0.05, -2.606, 0x4a4c4c, 63 - 16); }
      de(o, PINTURA, TAMPA); cl(o, s * 0.4 - 0.29, 1.1, -2.617, s * 0.4 + 0.29, 1.118, -2.61, 0x9b9b9b, 32); cl(o, s * 0.4 - 0.29, 0.8, -2.617, s * 0.4 + 0.29, 0.818, -2.61, 0x9b9b9b, 32);
    }
    de(o, FOSCO, TAMPA); cl(o, 0.035, 0.98, -2.645, 0.075, 1.16, -2.61, 0x1b1c1d, 63 - 16); de(o, METAL); cil(o, 0.55, 0.3, -2.72, 0.032, 0.032, 0.25, 7, 0x6a5445, 'z', 1, 0, 0x0a0a0a);
    if (op.carga) { // bagageiro e a escada que nunca saiu dali
      de(o, METAL); for (i = 0; i < 3; i++) { k = -2.1 + i * 1.25; barra(o, -0.72, alt + 0.05, k, 0.72, alt + 0.05, k, 0.035, 0.035, 0x3b3e3f); for (s = -1; s <= 1; s += 2) barra(o, s * 0.72, alt - 0.05, k, s * 0.72, alt + 0.06, k, 0.035, 0.035, 0x3b3e3f); }
      for (s = 0; s < 2; s++) barra(o, 0.12 + s * 0.36, alt + 0.1, -2.35, 0.12 + s * 0.36, alt + 0.1, 0.62, 0.03, 0.06, 0x9a8a5e); for (i = 0; i < 9; i++) barra(o, 0.12, alt + 0.1, -2.15 + i * 0.32, 0.48, alt + 0.1, -2.15 + i * 0.32, 0.025, 0.025, 0x9a8a5e);
      friso(o, L, -2.57, -2.3, 0.93, 0.11, 0.004, 0x3f6276, FOSCO); friso(o, L, -2.3, 1.75, 0.93, 0.11, 0.004, 0x3f6276, FOSCO);
    }
    if (op.socorro) {
      var R = 0xa5502f; friso(o, L, -2.57, -2.3, 1.02, 0.17, 0.005, R, FOSCO); friso(o, L, -2.3, 1.75, 1.02, 0.17, 0.005, R, FOSCO); de(o, FOSCO); folha(o, [-0.45, 0.88, 2.504, 0.45, 0.88, 2.504, 0.45, 0.925, 2.504, -0.45, 0.925, 2.504], R, 0, 0, 1);
      for (s = -1; s <= 1; s += 2) { de(o, FOSCO, TAMPA); cl(o, s * 0.4 - 0.38, 0.935, -2.6165, s * 0.4 + 0.375, 1.09, -2.61, R, 32); }
      // barra de luz: base, duas cúpulas e a sirene no meio; o exaustor e as luzes de canto
      de(o, FOSCO); K.chanfrada(o, -0.62, alt - 0.02, 0.42, 0.62, alt + 0.05, 0.76, 0.02, 0x33373a); de(o, LANTERNA); for (s = -1; s <= 1; s += 2) K.chanfrada(o, s * 0.4 - 0.2, alt + 0.05, 0.45, s * 0.4 + 0.2, alt + 0.17, 0.73, 0.035, 0x9a3a34); de(o, FOSCO); K.chanfrada(o, -0.17, alt + 0.05, 0.47, 0.17, alt + 0.13, 0.71, 0.02, 0x8b8d88); for (i = 0; i < 4; i++) cl(o, -0.15 + i * 0.08, alt + 0.06, 0.708, -0.1 + i * 0.08, alt + 0.12, 0.716, 0x1a1b1c, 16);
      de(o, FOSCO); K.chanfrada(o, -0.3, alt - 0.02, -1.5, 0.3, alt + 0.12, -0.9, 0.04, 0x9a978c); de(o, LANTERNA); for (s = -1; s <= 1; s += 2) cl(o, s * 0.7 - 0.07, yt - 0.11, -2.64, s * 0.7 + 0.07, yt - 0.02, -2.59, 0x9a3a34, 63 - 16);
    }
    return { raio: 0.36, rodas: quatro(0.845, 0.36, 1.74, -1.6), fazRoda: function (r) { rodaDeCarro(r, 0.36, 0.21, 1); }, D: D, cab: { za: zf(yb), zb: zf(yt), zc: -2.6, zd: -2.6, y1: alt - 0.02, w1: w1 }, alt: alt, vao: topo + 0.05, comprimento: 5.3, largura: 1.94, altura: alt, malas: -2.62, capo: 2.5, porta: { x: 0.95, z: 1.28 } };
  }
  var PARADOS = { van: function (o) { return furgao(o, 2.05, {}); }, 'van-carga': function (o) { return furgao(o, 2.05, { carga: 1 }); }, ambulancia: function (o) { return furgao(o, 2.35, { socorro: 1 }); } };

  function juntar(obras) {
    var n = 0, i, k, m; for (i = 0; i < obras.length; i++) n += obras[i].p.length / 3;
    var p = new Float32Array(n * 3), nr = new Float32Array(n * 3), c = new Float32Array(n * 3), q = new Float32Array(n * 2), o = 0;
    for (i = 0; i < obras.length; i++) {
      var O = obras[i], v = O.p.length / 3; p.set(O.p, o * 3); nr.set(O.n, o * 3); c.set(O.c, o * 3);
      for (m = 0; m < O.marcas.length; m++) for (k = O.marcas[m][0]; k < (m + 1 < O.marcas.length ? O.marcas[m + 1][0] : v); k++) { q[(o + k) * 2] = O.parte === undefined ? O.marcas[m][1] : O.parte; q[(o + k) * 2 + 1] = O.marcas[m][2]; }
      o += v;
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('peca', new THREE.BufferAttribute(q, 2));
    g.computeBoundingSphere();
    return g;
  }
  function dirigivel(id, nivel) {
    var fazer = FEITOS[id] || PARADOS[id];
    if (!fazer) return null;
    return K.guardar('dirigivel|' + id + '|' + nivel, function () {
      var o = obra(nivel), g = nivel >= 1 ? obra(nivel) : null, d = fazer(o, g), duas = !!d.duas, L = [o], i;
      K.acabar(o, { tom: 0.03, escala: 0.5, oc: duas ? 0.16 : 0.42, forca: duas ? 0.45 : 0.7, chao: !duas });
      for (i = 0; i < d.rodas.length; i++) {
        var r = obra(nivel); d.fazRoda(r, i); K.acabar(r, { tom: 0.03, escala: 0.2, oc: 0.08, forca: 0.5 }); r.parte = i + 1; L.push(r);
        if (d.duas && i === 1) r.parte = 3;                 // a de trás é sempre a peça 3
      }
      d.corpo = juntar(L); d.vidro = g && g.p.length ? juntar([g]) : null; d.id = id; d.nivel = nivel; d.eixos = d.rodas[0].z - d.rodas[d.rodas.length - 1].z; d.bitola = Math.abs(d.rodas[0].x) * 2;
      d.triangulos = d.corpo.attributes.position.count / 3 + (d.vidro ? d.vidro.attributes.position.count / 3 : 0);
      d.dispose = function () { d.corpo.dispose(); if (d.vidro) d.vidro.dispose(); };
      return d;
    });
  }
  // ── os que ficaram na rua ────────────────────────────────────────────────────────────────
  // A mesma lata dos que se dirigem, vencida: arriada nos pneus murchos, um farol cego, vidro estourado, barro até a
  // porta. Uma geometria só no material do cenário, com a lataria e o vidro marcados na normal (32: grão, tipos 7 e 8).
  // A tinta sai quase branca: quem põe a cor de cada carro é o cenário. Os que andam são inteiros e brilham.
  //   sedan 0 fechado, 1 porta do motorista aberta · picape 0 · sucata 0 capô aberto e uma roda no chão · viatura 0, 1
  var BARRO = K.rgb(0x5d4a33), NOITE = K.rgb(0x0d0e0f), AZUL = K.rgb(0x2f4356), DE = { sedan: 'sedan', picape: 'picape', sucata: 'sedan', viatura: 'sedan' };
  // Os que se dirigem são desenhados dos dois lados; o cenário, só de frente: a volta do triângulo tem de bater com a normal.
  function virar(p, n, c, j) {
    var ax = p[j + 3] - p[j], ay = p[j + 4] - p[j + 1], az = p[j + 5] - p[j + 2], bx = p[j + 6] - p[j], by = p[j + 7] - p[j + 1], bz = p[j + 8] - p[j + 2], k, t;
    if ((ay * bz - az * by) * (n[j] + n[j + 3] + n[j + 6]) + (az * bx - ax * bz) * (n[j + 1] + n[j + 4] + n[j + 7]) + (ax * by - ay * bx) * (n[j + 2] + n[j + 5] + n[j + 8]) >= 0) return;
    for (k = 3; k < 6; k++) { t = p[j + k]; p[j + k] = p[j + k + 3]; p[j + k + 3] = t; t = n[j + k]; n[j + k] = n[j + k + 3]; n[j + k + 3] = t; t = c[j + k]; c[j + k] = c[j + k + 3]; c[j + k + 3] = t; }
  }
  // Cada um sai em PARTES, para o que se faz nele aparecer:
  //   corpo · tras (tampa ou portas fechadas) · frente (capô e a roda da frente) · carga (o que a picape leva)
  //   vao (o porta-malas por dentro) · tampas [{ g, x, y, z, ang, eixo }] (as que giram) · aberta = vao + tampas erguidas
  //   desmonte (sem motor, capô de pé, o eixo num toco e o aro no chão)
  var CARGA_DE = { picape: 1 }, MALAS = { sedan: 1, sucata: 1, viatura: 1 }, PORTAS = { van: 1, ambulancia: 1 }, LATA = 0xcdccc8;
  function alturaEm(D, z, x) { var w = D.larg - em(D.planta, z) - 0.022 - (D.ombro || 0.045), h = D.coroa || 0.034, a = Math.abs(x), y = em(D.cinta, z); return a > w - 0.13 ? y + h * 0.62 * Math.max(0, w - a) / 0.13 : y + h * (0.62 + 0.38 * (1 - a / (w - 0.13))); }
  function meiaEm(D, z) { return D.larg - em(D.planta, z) - 0.022 - (D.ombro || 0.045) - 0.13; }
  /** Altura da lata em (x, z) no espaço do veículo: capô, teto ou tampa. null = fora dela ou no vidro inclinado. */
  function lataEm(G, x, z) {
    var D = G.D, C = G.cab, a = Math.abs(x); if (!D || z < D.z0 || z > D.z1 || a > meiaEm(D, z) + 0.1) return null;
    if (z > C.zc && z < C.zb) return a < C.w1 - 0.04 ? C.y1 + 0.02 + 0.055 * (1 - a * a / (C.w1 * C.w1)) : null;
    for (var i = 0; i < D.tampa.length; i++) if (z > D.tampa[i][0] && z < D.tampa[i][1]) return alturaEm(D, z, x); return null;
  }
  Malhas.lataEm = lataEm;
  /** Caixa vista por cima, sem tampa: o vão do motor ou do porta-malas. As faces olham para dentro. */
  function cova(o, D, z0, z1, y0, cor) {
    var a = meiaEm(D, z0), b = meiaEm(D, z1), e = 0.001, ya = alturaEm(D, z0, a) - e, yb = alturaEm(D, z1, b) - e, s, m0 = alturaEm(D, z0, 0), m1 = alturaEm(D, z1, 0);
    folha(o, [-a, y0, z0, a, y0, z0, b, y0, z1, -b, y0, z1], cor, 0, 1, 0);
    folha(o, [-a, y0, z0, a, y0, z0, a, ya, z0, 0, m0, z0, -a, ya, z0], cor, 0, 0, 1); folha(o, [-b, y0, z1, b, y0, z1, b, yb, z1, 0, m1, z1, -b, yb, z1], cor, 0, 0, -1);
    for (s = -1; s <= 1; s += 2) folha(o, [s * a, y0, z0, s * b, y0, z1, s * b, yb, z1, s * a, ya, z0], cor, -s, 0, 0);
    // a borracha em volta da boca
    for (s = -1; s <= 1; s += 2) barra(o, s * (a - 0.012), ya - 0.016, z0, s * (b - 0.012), yb - 0.016, z1, 0.02, 0.022, 0x0d0e0f);
    [[z0, a, ya, m0], [z1, b, yb, m1]].forEach(function (q) { for (var r = -1; r <= 1; r += 2) barra(o, r * q[1], q[2] - 0.016, q[0], 0, q[3] - 0.016, q[0], 0.02, 0.022, 0x0d0e0f); });
  }
  function apropriar(g) { g.computeBoundingBox(); g.computeBoundingSphere(); return g; }
  function virada(g, T, ang) { var m = new THREE.Matrix4().makeTranslation(T.x, T.y, T.z), r = new THREE.Matrix4(); if (T.eixo === 'x') r.makeRotationX(ang); else r.makeRotationY(ang); m.multiply(r); r.makeTranslation(-T.x, -T.y, -T.z); m.multiply(r); return girar(g.clone(), m); }
  /** O comprimento da normal diz a matéria: gira sem normalizar (`applyMatrix4` da three normaliza). */
  function girar(g, m) { var p = g.attributes.position.array, q = g.attributes.normal.array, w = new THREE.Vector3(), i; for (i = 0; i < p.length; i += 3) { w.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(m); p[i] = w.x; p[i + 1] = w.y; p[i + 2] = w.z; var e = m.elements, x = q[i], y = q[i + 1], z = q[i + 2]; q[i] = e[0] * x + e[4] * y + e[8] * z; q[i + 1] = e[1] * x + e[5] * y + e[9] * z; q[i + 2] = e[2] * x + e[6] * y + e[10] * z; } return g; }
  function somar(L) {
    var n = 0, k, p, q, c, o = 0, g = new THREE.BufferGeometry(); L = L.filter(function (x) { return x && x.attributes.position.count; }); L.forEach(function (x) { n += x.attributes.position.array.length; });
    p = new Float32Array(n); q = new Float32Array(n); c = new Float32Array(n);
    for (k = 0; k < L.length; k++) { var A = L[k].attributes; p.set(A.position.array, o); q.set(A.normal.array, o); c.set(A.color.array, o); o += A.position.array.length; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return apropriar(g);
  }
  function emPartes(id, v) {
    return K.guardar('partes|' + id + '|' + (v || 0), function () {
      var furg = !!PORTAS[id], d = dirigivel(furg ? (id === 'van' && v ? 'van-carga' : id) : DE[id], 0.5), D = d.D, at = d.corpo.attributes, p = at.position.array, q = at.normal.array, c = at.color.array, m = at.peca.array, n = m.length / 2, B = {}, i, k, e, s, x, y, z, nx, ny, nz;
      var sucata = id === 'sucata', policia = id === 'viatura', pic = id === 'picape', porta = v === 1 && !furg && !pic, desce = d.raio * 0.3, cp = Math.cos(1.05), sp = Math.sin(1.05), H = d.porta, vidro = K.rgb(COR.vidro), sujo = pic ? 0.85 : furg ? (id === 'ambulancia' && v ? 1.5 : 0.78) : 0.68;
      var tinta = policia ? K.rgb(0xb9b6aa) : id === 'ambulancia' ? K.rgb(0xc0bcb0) : id === 'van' && v ? K.rgb(0xb0aa98) : [0.62, 0.61, 0.58];
      ['corpo', 'tras', 'frente', 'carga'].forEach(function (nome) { B[nome] = new K.Obra(); B[nome].variacao = 0.03; });
      var o = B.corpo;
      for (i = 0; i < n; i += 3) {
        var parte = Math.round(m[i * 2]), mat = Math.round(m[i * 2 + 1]), zm = (p[i * 3 + 2] + p[i * 3 + 5] + p[i * 3 + 8]) / 3, xm = (p[i * 3] + p[i * 3 + 3] + p[i * 3 + 6]) / 3, R = parte > 0 && parte < 5 ? d.rodas[parte - 1] : null, cor = null, tipo = 1;
        if (sucata && (parte === 3 || parte === CAPO)) continue;          // a roda que falta está no chão e o capô, de pé
        var b = parte === TAMPA ? B.tras : parte === CAPO || parte === 1 ? B.frente : pic && parte === PEDAL ? B.carga : o;
        if (mat === PINTURA) { tipo = 7; if (policia && parte === CAPO) cor = AZUL; }
        else if (mat === VIDRO) { tipo = 8; cor = vidro; if (!policia && !furg && (xm < -0.5 && zm > (pic ? 0 : -0.2)) || (sucata && zm < -1) || (furg && xm < -0.5 && zm > 0.45 && zm < 1.2)) { cor = NOITE; tipo = 1; } }
        else if (mat === FAROL && xm > 0 !== !!policia) cor = NOITE;
        for (k = i; k < i + 3; k++) {
          x = p[k * 3]; y = p[k * 3 + 1]; z = p[k * 3 + 2]; nx = q[k * 3]; ny = q[k * 3 + 1]; nz = q[k * 3 + 2]; var a, g;
          if (R) { if (R.x < 0) { x = -x; z = -z; nx = -nx; nz = -nz; } if (y < -d.raio * 0.68) { y = -d.raio * 0.68; x *= 1.16; } x += R.x; y += R.y; z += R.z; }
          else if (porta && parte === PORTA) { a = x - H.x; g = z - H.z; x = H.x + a * cp - g * sp; z = H.z + a * sp + g * cp; a = nx; nx = a * cp - nz * sp; nz = a * sp + nz * cp; }
          y -= desce; b.p.push(x, y, z); b.n.push(nx * tipo, ny * tipo, nz * tipo);
          g = 1 - Math.max(0, Math.min(1, (y - 0.06) / sujo + (K.ruido(x * 2.1 + 9, y * 2, z * 2.1 + 4) - 0.5) * 0.6)); if (mat === VIDRO) g = 0;
          for (e = 0; e < 3; e++) { a = cor ? cor[e] : c[k * 3 + e] * (mat === PINTURA ? tinta[e] : 1); b.c.push(a + (BARRO[e] * (0.5 + 0.5 * Math.min(1, c[k * 3 + e] * 4)) - a) * g * 0.85); }
        }
        virar(b.p, b.n, b.c, b.p.length - 9);
      }
      for (k in B) B[k].h = null;
      if (porta) { // o vão escuro e o avesso da porta
        folha(o, [0.8, 0.2, -0.19, 0.8, 0.2, 0.79, 0.74, 0.8, 0.79, 0.74, 0.8, -0.19], 0x141516, 1, 0, 0); folha(o, [0.775, 0.79, -0.2, 0.775, 0.79, 0.9, 0.6, 1.29, 0.3, 0.6, 1.29, -0.05], 0x101112, 1, 0.3, 0);
        K.transformar(o, H.x - 0.035, -desce, H.z, 0, -1.05, 0); folha(o, [0, 0.27, -0.98, 0, 0.27, -0.02, -0.01, 0.89, -0.02, -0.01, 0.89, -0.98], 0x3a3630, -1, 0, 0); cl(o, -0.06, 0.6, -0.75, -0.01, 0.65, -0.25, 0x232425, 63); K.semTransformar(o);
      }
      if (policia) {
        for (s = -1; s <= 1; s += 2) folha(o, [s * 0.888, 0.42, -0.9, s * 0.888, 0.42, 0.9, s * 0.862, 0.76, 0.9, s * 0.862, 0.76, -0.9], 0x2f4356, s, 0, 0);
        cl(o, -0.5, 1.33, -0.42, 0.5, 1.38, -0.14, 0x33373a, 63 - 8); cl(o, -0.48, 1.38, -0.4, -0.04, 1.48, -0.16, v ? 0x4a2a28 : 0x9a3a34, 63 - 8); if (!v) cl(o, 0.04, 1.38, -0.4, 0.48, 1.48, -0.16, 0x3f5f8a, 63 - 8); galho(o, [[-0.55, 1.3, -0.8, 0.012], [-0.55, 1.95, -1.0, 0.006]], 3, ESCURO);
      }

      // ── a frente aberta: o vão do motor, com ou sem ele ──
      var fz0 = furg ? 1.7 : pic ? 1.34 : 1.0, fz1 = furg ? 2.42 : pic ? 2.26 : 2.0, fy = furg ? 0.5 : pic ? 0.62 : 0.45;
      function motor(b2) { var h = alturaEm(D, (fz0 + fz1) / 2, 0) - 0.06, zc = (fz0 + fz1) / 2 - 0.04; cl(b2, -0.24, fy, zc - 0.26, 0.2, h - 0.08, zc + 0.24, 0x4a4540, 63 - 8); cl(b2, -0.18, h - 0.08, zc - 0.2, 0.1, h - 0.01, zc + 0.16, 0x5f4a38, 63 - 8); cl(b2, 0.32, fy, zc, 0.52, h - 0.09, zc + 0.26, 0x2c2d2b, 63 - 8); barra(b2, 0.12, h - 0.04, zc, 0.42, h - 0.1, zc + 0.12, 0.03, 0.03, 0x1c1c1c); }
      function vaoDoMotor(b2) {
        cova(b2, D, fz0, fz1, fy, 0x1d1c1a); var w = meiaEm(D, fz1) - 0.05, s2; cl(b2, -w * 0.7, fy, fz1 - 0.09, w * 0.7, alturaEm(D, fz1, w) - 0.06, fz1 - 0.02, 0x34373a, 63 - 8); for (s2 = 0; s2 < 5; s2++) cl(b2, -w * 0.6 + s2 * w * 0.27, fy + 0.03, fz1 - 0.1, -w * 0.6 + s2 * w * 0.27 + 0.05, alturaEm(D, fz1, w) - 0.09, fz1 - 0.088, 0x4b4f50, 16);
        for (s2 = -1; s2 <= 1; s2 += 2) { cil(b2, s2 * (w - 0.03), fy, (fz0 + fz1) / 2 + 0.05, 0.1, 0.08, alturaEm(D, fz1, w) - fy - 0.02, 7, 0x3b3a37, 'y', 2); }
      }
      function capoDePe(b2, cor2, ang) { // chapa por fora, reforço por dentro, a vareta
        var a0 = meiaEm(D, fz0) - 0.01, a1 = meiaEm(D, fz1) - 0.01, hy = alturaEm(D, fz0, 0) + 0.01, l = fz1 + 0.05 - fz0, q0 = b2.p.length / 3; K.transformar(b2, 0, hy, fz0 + 0.02, -ang, 0, 0);
        folha(b2, [-a0, 0, 0, a0, 0, 0, a1, -0.02, l, -a1, -0.02, l], cor2, 0, 1, 0); for (var j = q0 * 3; j < b2.n.length; j++) b2.n[j] *= 7;
        folha(b2, [-a0, -0.014, 0, a0, -0.014, 0, a1, -0.034, l, -a1, -0.034, l], 0x3a3834, 0, -1, 0); for (var r = -1; r <= 1; r += 2) { barra(b2, r * a0 * 0.86, -0.025, 0.04, r * a1 * 0.86, -0.045, l - 0.04, 0.05, 0.02, 0x4a4741); barra(b2, 0, -0.025, 0.06, r * a1 * 0.8, -0.045, l - 0.06, 0.04, 0.02, 0x4a4741); } barra(b2, -a1 * 0.86, -0.045, l - 0.04, a1 * 0.86, -0.045, l - 0.04, 0.05, 0.02, 0x4a4741);
        K.semTransformar(b2); barra(b2, -a1 + 0.06, alturaEm(D, fz1, a1) - 0.05, fz1 - 0.06, -a1 + 0.1, hy + Math.sin(ang) * l * 0.72, fz0 + Math.cos(ang) * l * 0.72, 0.012, 0.012, 0x8b8d88);
      }
      function baixar(b2, de0) { for (var j = de0 + 1; j < b2.p.length; j += 3) b2.p[j] -= desce; }
      var corCapo = policia ? 0x2f4356 : id === 'ambulancia' ? 0xc0bcb0 : id === 'van' && v ? 0xb0aa98 : LATA, solta = [];
      if (sucata) {
        k = o.p.length; vaoDoMotor(o); capoDePe(o, corCapo, 1.0); baixar(o, k); k = B.frente.p.length; motor(B.frente); baixar(B.frente, k);
        var L3 = d.rodas[2], ca = Math.cos(0.5), sa = Math.sin(0.5), ro = new K.Obra();
        for (i = 0; i < n; i++) if (Math.round(m[i * 2]) === 3) { x = p[i * 3]; y = p[i * 3 + 1]; z = p[i * 3 + 2]; s = L3.x < 0 ? -1 : 1; ro.p.push(1.42 + y * ca - z * sa, 0.095 - x * s, -1.55 + y * sa + z * ca); nx = q[i * 3]; ny = q[i * 3 + 1]; nz = q[i * 3 + 2]; ro.n.push(ny * ca - nz * sa, -nx * s, ny * sa + nz * ca); for (e = 0; e < 3; e++) ro.c.push(c[i * 3 + e] * 0.7 + BARRO[e] * 0.3); }
        for (k = 0; k < ro.p.length; k += 9) virar(ro.p, ro.n, ro.c, k); solta.push(K.geometria(ro));
      }

      // ── o que se vê depois do desmonte ──
      var G = { corpo: null, tampas: [], D: D, cab: d.cab, desce: desce }, M = new K.Obra(), rr = d.rodas[0], Y = rr.y; M.variacao = 0.05;
      if (!sucata) { vaoDoMotor(M); capoDePe(M, corCapo, furg ? 1.25 : 1.02); }
      galho(M, [[-0.3, fy + 0.02, fz0 + 0.1, 0.018], [-0.12, fy + 0.22, fz0 + 0.3, 0.018], [0.1, fy + 0.06, fz0 + 0.42, 0.018]], 4, 0x141414); galho(M, [[0.34, fy + 0.02, fz1 - 0.2, 0.012], [0.2, fy + 0.2, fz1 - 0.34, 0.012], [0.02, fy + 0.03, fz1 - 0.3, 0.012]], 3, 0x6a3028);
      // cubo da roda e a pilha que segura o eixo
      cil(M, rr.x - 0.1, Y, rr.z, 0.13, 0.13, 0.05, 10, 0x5f564c, 'x', 3); cil(M, rr.x - 0.05, Y, rr.z, 0.055, 0.045, 0.05, 7, 0x453f38, 'x', 2);
      baixar(M, 0); k = Y - desce - 0.1; cl(M, rr.x - 0.42, 0, rr.z - 0.13, rr.x - 0.14, k * 0.52, rr.z + 0.13, 0x77706a, 63); K.chanfrada(M, rr.x - 0.45, k * 0.52, rr.z - 0.09, rr.x - 0.1, k, rr.z + 0.1, 0.012, 0x6b5236);
      // o aro nu, largado ao lado, e a ponta de fiação
      K.torno(M, 'y', 11, [[0.015, 1.3, rr.z - 0.5, d.raio * 0.66, d.raio * 0.66, 0x6f706c, 2], [0.13, 1.3, rr.z - 0.5, d.raio * 0.66, d.raio * 0.66, 0x7b7c77, 2], [0.1, 1.3, rr.z - 0.5, d.raio * 0.5, d.raio * 0.5, 0x55524c, 2], [0.12, 1.3, rr.z - 0.5, d.raio * 0.2, d.raio * 0.2, 0x6f706c, 2]], { tampas: 2, suave: 0.5 });

      // ── o porta-malas: por dentro e as folhas que giram ──
      var V = new K.Obra(), T = [], tz = -1.36; V.variacao = 0.04;
      if (furg) {
        var a1 = 0.77, zf2 = -0.9, y1 = d.vao, f1 = 0.62;
        folha(V, [-a1, f1, -2.59, a1, f1, -2.59, a1, f1, zf2, -a1, f1, zf2], 0x3f3a33, 0, 1, 0); folha(V, [-a1, y1, -2.59, a1, y1, -2.59, a1, y1, zf2, -a1, y1, zf2], 0x55524a, 0, -1, 0); folha(V, [-a1, f1, zf2, a1, f1, zf2, a1, y1, zf2, -a1, y1, zf2], 0x2b2a27, 0, 0, -1);
        for (s = -1; s <= 1; s += 2) { folha(V, [s * a1, f1, -2.59, s * a1, f1, zf2, s * a1, y1, zf2, s * a1, y1, -2.59], 0x4a463e, -s, 0, 0); for (k = 0; k < 3; k++) cl(V, s * (a1 - 0.025) - 0.025, f1, -2.4 + k * 0.55, s * (a1 - 0.025) + 0.025, y1, -2.35 + k * 0.55, 0x5d584e, 63 - 12); }
        for (k = 0; k < 5; k++) cl(V, -0.7 + k * 0.32, f1, -2.56, -0.62 + k * 0.32, f1 + 0.012, zf2, 0x4c463d, 8 + 16);
        cl(V, -a1, f1 - 0.02, -2.63, a1, f1 + 0.02, -2.58, 0x6a6c6a, 63 - 16);
        if (id === 'ambulancia') { // maca puxada para fora, banco, cilindro e armário
          K.chanfrada(V, -0.3, 0.86, -3.35, 0.24, 0.96, -1.5, 0.03, 0x8f9a94); K.chanfrada(V, -0.26, 0.96, -1.85, 0.2, 1.05, -1.55, 0.03, 0xb9b8ae); for (s = 0; s < 2; s++) { k = s ? 0.22 : -0.28; barra(V, k, 0.85, -3.5, k, 0.85, -1.5, 0.035, 0.035, 0x8b8d8a); barra(V, k, desce + 0.02, -3.28, k, 0.85, -3.0, 0.03, 0.03, 0x8b8d8a); } barra(V, -0.28, 0.85, -3.48, 0.22, 0.85, -3.48, 0.035, 0.035, 0x8b8d8a);
          cl(V, 0.42, f1, -2.45, 0.74, f1 + 0.42, -1.1, 0x7d4a40, 63 - 2); cil(V, -0.6, f1, -2.3, 0.09, 0.09, 0.75, 8, 0x4f6b58, 'y', 2); cl(V, -0.76, 1.55, -2.35, -0.5, 1.95, -1.2, 0xa8a69b, 63);
        } else if (v) { cl(V, -0.7, f1, -2.2, -0.2, f1 + 0.4, -1.6, 0x6b7a72, 63 - 8); K.chanfrada(V, 0.1, f1, -2.4, 0.6, f1 + 0.36, -1.9, 0.015, 0x9a7e58); cil(V, 0.42, f1, -1.5, 0.17, 0.17, 0.5, 9, 0x3f6276, 'y', 2); for (k = 0; k < 3; k++) cil(V, -0.6 + k * 0.1, f1 + 0.42 + k % 2 * 0.02, -2.35, 0.035, 0.035, 1.3, 6, 0xb0aea4, 'z', 3); }
        else { K.chanfrada(V, -0.62, f1, -2.45, -0.12, f1 + 0.36, -2.05, 0.015, 0x9a7e58); K.chanfrada(V, -0.5, f1 + 0.36, -2.4, -0.16, f1 + 0.62, -2.08, 0.015, 0x8a6f4c); K.chanfrada(V, 0.2, f1, -2.3, 0.62, f1 + 0.26, -1.9, 0.04, 0x6b7a72); K.bolha(V, 0.35, f1 + 0.17, -1.5, 0.28, 0.2, 0.25, 7, 0x6d6040, 0, 1); }
        T.push({ x: 0.79, y: 0, z: -2.61, ang: -1.8, eixo: 'y', lado: 1 }, { x: -0.79, y: 0, z: -2.61, ang: 1.6, eixo: 'y', lado: -1 });
      } else if (MALAS[id]) {
        cova(V, D, -2.1, tz, 0.5, 0x5c5347); k = 0.5; // estepe, caixa, galão
        cil(V, 0.3, k, -1.72, 0.25, 0.25, 0.13, 11, 0x1e1e1e, 'y', 2); cil(V, 0.3, k + 0.13, -1.72, 0.13, 0.11, 0.01, 9, 0x54564f, 'y', 2); K.chanfrada(V, -0.56, k, -1.95, -0.14, k + 0.24, -1.55, 0.02, policia ? 0x3c4a36 : 0x6b5a45); if (policia) cl(V, -0.44, k + 0.24, -1.78, -0.26, k + 0.26, -1.7, 0xa8a69b, 63 - 8); else K.chanfrada(V, -0.08, k, -1.62, 0.03, k + 0.16, -1.42, 0.02, 0x7a3f2c);   // galão
        T.push({ x: 0, y: alturaEm(D, tz, 0) - 0.01, z: tz + 0.01, ang: 1.12, eixo: 'x', lado: 0 });
      } else if (pic) { // a lona jogada de lado e o caixote aberto
        K.chanfrada(V, 0.18, 0.84, -1.72, 0.52, 1.1, -1.2, 0.012, 0x5d4a30); folha(V, [0.21, 1.102, -1.69, 0.49, 1.102, -1.69, 0.49, 1.102, -1.23, 0.21, 1.102, -1.23], 0x17140f, 0, 1, 0); K.bolha(V, -0.1, 0.86, -2.0, 0.42, 0.09, 0.26, 8, 0x7f7049, 0, 1); K.bolha(V, 0.3, 0.86, -2.12, 0.3, 0.07, 0.18, 7, 0x6d6040, 0, 1); K.transformar(V, 0.62, 0.86, -1.1, 0, 0.5, 1.2); cl(V, -0.18, 0, -0.26, 0.18, 0.02, 0.26, 0x7d6540, 63); K.semTransformar(V);
      }
      baixar(V, 0);

      var w = new THREE.Matrix4().makeRotationZ(-0.04);
      function fechar(b2) { if (!b2.p.length) return null; var g2 = K.geometria(b2); return sucata ? girar(g2, w) : g2; }
      var corpo = fechar(o); if (solta.length) corpo = somar([corpo].concat(solta));
      G.corpo = corpo; G.tras = fechar(B.tras); G.frente = fechar(B.frente); G.carga = fechar(B.carga); G.vao = fechar(V); G.desmonte = fechar(M);
      T.forEach(function (t) {
        t.y -= t.eixo === 'x' ? desce : 0; var P2 = G.tras.attributes, A = P2.position.array, N = P2.normal.array, C2 = P2.color.array, f = new K.Obra(), j, e2 = t.eixo === 'x' ? 0.022 : 0.03, u;
        for (j = 0; j < A.length; j += 9) {
          if (t.lado && (A[j] + A[j + 3] + A[j + 6]) * t.lado < 0) continue;
          for (u = 0; u < 9; u++) { f.p.push(A[j + u]); f.n.push(N[j + u]); f.c.push(C2[j + u]); }
          var ln = Math.sqrt(N[j] * N[j] + N[j + 1] * N[j + 1] + N[j + 2] * N[j + 2]), chapa = ln > 6.5, vid = ln > 7.5; if (!chapa || (!t.lado ? N[j + 1] / ln < 0.7 : N[j + 2] / ln > -0.7)) continue;
          [0, 2, 1].forEach(function (r) { for (u = 0; u < 3; u++) { f.p.push(A[j + r * 3 + u] - N[j + r * 3 + u] / ln * (vid ? e2 + 0.014 : e2)); f.n.push(-N[j + r * 3 + u] / (vid ? 1 : ln)); f.c.push(C2[j + r * 3 + u] * (vid ? 1 : 0.5)); } });
        }
        if (!t.lado) { var a0 = meiaEm(D, tz), a2 = meiaEm(D, -2.13), h1 = t.y - 0.05, h2 = alturaEm(D, -2.13, 0) - desce - 0.05; f.h = null; for (u = -1; u <= 1; u += 2) { barra(f, u * a0 * 0.8, h1, tz - 0.05, u * a2 * 0.8, h2, -2.08, 0.06, 0.03, 0x4b4841); barra(f, u * (a0 - 0.02), h1 - 0.02, tz + 0.02, u * (a0 - 0.02), h1 - 0.12, tz - 0.12, 0.02, 0.03, 0x2a2b2b); } barra(f, -a2 * 0.8, h2, -2.08, a2 * 0.8, h2, -2.08, 0.06, 0.03, 0x4b4841); }
        else { f.h = null; cl(f, t.lado > 0 ? 0.1 : -0.7, 0.72 - desce, -2.578, t.lado > 0 ? 0.7 : -0.1, 1.15 - desce, -2.565, 0x5a564c, 32); if (id === 'ambulancia') folha(f, [t.lado * 0.115, 1.275 - desce, -2.575, t.lado * 0.675, 1.275 - desce, -2.575, t.lado * 0.665, 1.8 - desce, -2.575, t.lado * 0.115, 1.8 - desce, -2.575], 0x8a9a98, 0, 0, 1); }
        t.g = K.geometria(f); G.tampas.push(t);
      });
      G.aberta = pic ? G.vao : G.tampas.length ? somar([G.vao].concat(G.tampas.map(function (t) { return virada(t.g, t, t.ang); }))) : null;
      G.tudo = somar([G.corpo, G.tras, G.frente, G.carga]);
      if (porta) G.tudo.boundingBox = abandonado(id, 0).boundingBox.clone();   // a porta aberta não conta no corpo
      G.dispose = function () { ['corpo', 'tras', 'frente', 'carga', 'vao', 'desmonte', 'aberta', 'tudo'].forEach(function (k2) { if (G[k2]) G[k2].dispose(); }); G.tampas.forEach(function (t) { t.g.dispose(); }); };
      return G;
    });
  }
  function abandonado(id, v) { return Malhas.temPartes(id, v) ? emPartes(id, v).tudo : null; }
  Malhas.temPartes = function (id, v) { return !!(DE[id] || PORTAS[id]) && !(id === 'sucata' && v); };   // a sucata queimada tem a sua forma (37)
  Malhas.partesDoCarro = function (id, v) { return Malhas.temPartes(id, v) ? emPartes(id, v) : null; };
  // Caminhão e ônibus: a grade sai, fica o buraco com o que sobrou lá dentro, e ela encostada no para-choque.
  var BOCA = { caminhao: [3.6, 0.92, 1.36, 0.62], onibus: [5.215, 0.66, 1.2, 0.72] };
  Malhas.desmonteDe = function (id) {
    var B = BOCA[id]; if (!B) return null;
    return K.guardar('desmonte|' + id, function () {
      var o = new K.Obra(), z = B[0], y0 = B[1], y1 = B[2], w = B[3], i, h = y1 - y0; o.variacao = 0.05;
      folha(o, [-w, y0, z, w, y0, z, w, y1, z, -w, y1, z], 0x0c0c0c, 0, 0, 1); for (i = -1; i <= 1; i += 2) { barra(o, i * w, y0, z, i * w, y1, z, 0.03, 0.03, 0x33363a); barra(o, -w, i < 0 ? y0 : y1, z, w, i < 0 ? y0 : y1, z, 0.03, 0.03, 0x33363a); }
      cl(o, -w * 0.55, y0 + 0.03, z, -w * 0.1, y1 - 0.12, z + 0.02, 0x4a4540, 16 + 4 + 1 + 2); cil(o, w * 0.45, y0 + h * 0.5, z, 0.13, 0.12, 0.03, 9, 0x5f564c, 'z', 2);
      galho(o, [[-0.1, y1 - 0.06, z, 0.018], [0.02, y0 + 0.05, z + 0.1, 0.018], [0.2, y0 - 0.12, z + 0.13, 0.016]], 4, 0x141414); galho(o, [[0.3, y1 - 0.05, z, 0.012], [0.36, y0, z + 0.09, 0.012], [0.3, y0 - 0.2, z + 0.13, 0.012]], 3, 0x6a3028);
      K.transformar(o, 0.5, 0.02, z + 0.62, -0.42, 0.2, 0.04); cl(o, -w, 0, -0.02, w, h, 0.01, 0x5c5f5d, 63); for (i = 0; i < 4; i++) cl(o, -w + 0.05, 0.06 + i * h * 0.22, 0.01, w - 0.05, 0.1 + i * h * 0.22, 0.03, 0x2a2c2e, 63 - 32); K.semTransformar(o);
      return K.geometria(o);
    });
  };
  Malhas.abandonado = abandonado;
  Malhas.dirigivel = dirigivel;
  Malhas.dirigiveis = Object.keys(FEITOS);
})();
