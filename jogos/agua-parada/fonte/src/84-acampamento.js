// Zona de Quarentena · o que se entra: tendas militares (lona de verdade, com vento nas paredes, janela de tela enrolada e
// estais), o paiol enterrado e a arrumação do comando e do galpão da triagem. As tendas são arquétipos de
// 46-construcoes.js com casca própria; de longe, quem as desenha é 76-fachadas.js (`A.tenda`).
(function () {
  var K = Malhas.kit, cl = K.cl, cil = K.cil, barra = K.barra, folha = K.folha, dupla = K.folhaDupla, galho = K.galho, chanfrada = K.chanfrada, acaso = K.acaso, PI = Math.PI, MEIA = PI / 2;
  var OF = Construcoes.oficina, SEM = { longe: null }, ACO = 0x7f8784, VAZIO = { vazio: 1 };
  OF.tons[OF.tons.length] = { base: 0xa9a88f, claro: 0xb8b69e, escuro: 0x67684f, detalhe: 0x4c5636, telhado: 0x6a6d5c }; // o último: a sede que o Exército caiou de verde
  var VERDE = { base: 0x73765a, claro: 0x7d8064, escuro: 0x4e523a, detalhe: 0x474e35, telhado: 0x73765a }, CLARA = { base: 0xb7b4a4, claro: 0xc2bfb0, escuro: 0x8d8a7c, detalhe: 0x5f6845, telhado: 0xb7b4a4 };
  var LONA = { tom: 0.13, escala: 0.9, umido: 0.55, corUmida: 0x4b3f2c, forcaUmida: 0.7, oc: 0.5, forca: 0.55, chao: true };
  function guardada(k, fazer) { var P = OF.pecas(); return P[k] || (P[k] = fazer()); }
  function geo(k, acab, fazer) { return guardada(k, function () { var o = new K.Obra(); o.variacao = 0.03; fazer(o); if (acab) K.acabar(o, acab); return K.geometria(o); }); }
  function q4(o, a, b, c, d, cor, nx, ny, nz) { folha(o, [a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]], cor, nx, ny, nz); }

  var BOCA = 1; // meia largura da entrada
  /** A lona: `dentro` = o avesso. O mesmo desenho dos dois lados, para a dobra de fora bater com a de dentro. */
  function lona(o, A, v, dentro) {
    var LX = A.nx * 2, LZ = A.nz * 2, H = A.pe * 3, S = A.queda, m = LX / 2, P = A.paleta, n = A.nz, s, i, k, d = dentro ? -1 : 1, rec = dentro ? 0.03 : 0, B = P.base, C = P.claro, fechada = A.tenda === 2, NT = 3;
    function cor(q) { return dentro ? (q ? C : B) : q ? C : B; }
    function teto(j, t, s2) { // j: ao longo de Z; t: 0 na cumeeira, 1 no beiral
      var meio = j % 2 ? 1 : 0, z = -0.12 + (LZ + 0.24) * j / (n * 2), y = H + S - t * (S + 0.04) - meio * (0.035 + 0.075 * Math.sin(t * PI)) - (1 - t) * meio * 0.02; return [m + s2 * t * (m + 0.2), y - rec, z];
    }
    for (s = -1; s <= 1; s += 2) for (i = 0; i < n * 2; i++) for (k = 0; k < NT; k++) {
      if (v === 2 && !fechada && s > 0 && i === 3 && k === 1) { // um rasgo por onde a chuva entrou
        var a = teto(i, k / NT, s), b = teto(i + 1, k / NT, s), c = teto(i + 1, (k + 1) / NT, s), e = teto(i, (k + 1) / NT, s), mm = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2]; q4(o, a, b, mm, mm, cor(0), s * d * 0.4, d, 0); q4(o, e, c, mm, mm, cor(0), s * d * 0.4, d, 0); continue;
      }
      q4(o, teto(i, k / NT, s), teto(i + 1, k / NT, s), teto(i + 1, (k + 1) / NT, s), teto(i, (k + 1) / NT, s), cor((i >> 1) % 2), s * d * 0.4, d, 0);
    }
    function parede(j, t, s2) { var z = LZ * j / (n * 2), vento = (j % 2 ? 0.09 : 0) * Math.sin(t * PI) * (0.6 + 0.8 * acaso(j * 3 + v + (s2 > 0 ? 7 : 0))); return [s2 > 0 ? LX + vento - rec : -vento + rec, -0.32 + (H + 0.32) * t, z]; }
    for (s = -1; s <= 1; s += 2) for (i = 0; i < n * 2; i++) for (k = 0; k < 2; k++) q4(o, parede(i, k / 2, s), parede(i + 1, k / 2, s), parede(i + 1, (k + 1) / 2, s), parede(i, (k + 1) / 2, s), cor((i >> 1) % 2 ? 1 : 0), s * d, 0, 0);
    // empenas: dois panos ao lado da boca e o triângulo de cima
    function onda(j, n) { return j === 0 || j === n - 1 ? 0 : j % 2 ? 0.05 : -0.02; }
    function alto(x) { return H + S - Math.abs(x - m) / m * S - rec; }
    for (s = 0; s < 2; s++) { var z = s ? LZ - rec : rec, nz = (s ? 1 : -1) * d, X = fechada || (A.fundoFechado && s) ? [0, m / 2, m, m * 1.5, LX] : [0, (m - BOCA) / 2, m - BOCA, m, m + BOCA, (LX + m + BOCA) / 2, LX];
      for (i = 0; i + 1 < X.length; i++) { var x0 = X[i], x1 = X[i + 1], naBoca = X.length === 7 && (i === 2 || i === 3), y0 = naBoca ? 2.15 : -0.32, I0 = onda(i, X.length) * (s ? 1 : -1), I1 = onda(i + 1, X.length) * (s ? 1 : -1); folha(o, [x0, y0, z, x1, y0, z, x1, alto(x1), z + I1, x0, alto(x0), z + I0], cor(i % 2), 0, 0, nz); }
    }
  }
  function porFora(o, A, v) { // costuras, saia do beiral, janelas de tela, portas amarradas, estais, estacas e a numeração
    var LX = A.nx * 2, LZ = A.nz * 2, H = A.pe * 3, S = A.queda, m = LX / 2, P = A.paleta, n = A.nz, s, i, E = P.escuro, fechada = A.tenda === 2, branca = P === CLARA, IN = Math.sqrt(S * S + m * m);
    for (s = -1; s <= 1; s += 2) {
      for (i = 0; i <= n; i++) { var z = -0.12 + (LZ + 0.24) * i / n, w = 0.05, nx = s * S / IN * 0.014, ny = m / IN * 0.014; folha(o, [m + nx, H + S + ny, z - w, m + nx, H + S + ny, z + w, m + s * (m + 0.2) + nx, H - 0.04 + ny, z + w, m + s * (m + 0.2) + nx, H - 0.04 + ny, z - w], branca ? 0x9f9c8d : 0x5d6146, s * 0.4, 1, 0);
        if (i < n) { var zz = -0.12 + (LZ + 0.24) * (i + 1) / n, xe = m + s * (m + 0.2), zm = (z + zz) / 2; folha(o, [xe, H - 0.04, z, xe, H - 0.1, zm, xe + s * 0.03, H - 0.33, zm, xe + s * 0.02, H - 0.26, z], P.claro, s, 0, 0); folha(o, [xe, H - 0.1, zm, xe, H - 0.04, zz, xe + s * 0.02, H - 0.26, zz, xe + s * 0.03, H - 0.33, zm], P.base, s, 0, 0); }
        var px = m + s * (m + 0.2), gx = m + s * (m + 1.55), zs = z + (i === 0 ? -0.35 : i === n ? 0.35 : 0); dupla(o, [px, H - 0.05, z - 0.009, px, H - 0.05, z + 0.009, gx, -0.14, zs + 0.009, gx, -0.14, zs - 0.009], 0x9a8f6d, 0, 1, 0); if (i % 2 === 0) cl(o, gx - 0.03, -0.4, zs - 0.03, gx + 0.03, 0.02, zs + 0.03, 0x5c4730, 55); }
      if (!fechada) for (i = 0; i < 2; i++) { var zj = LZ * (i ? 0.7 : 0.3), xp = s > 0 ? LX + 0.1 : -0.1; folha(o, [xp, 1.0, zj - 0.5, xp, 1.0, zj + 0.5, xp, 1.52, zj + 0.5, xp, 1.52, zj - 0.5], 0x23271f, s, 0, 0); for (var k = 0; k < 3; k++) folha(o, [xp + s * 0.006, 1.0, zj - 0.27 + k * 0.26, xp + s * 0.006, 1.0, zj - 0.25 + k * 0.26, xp + s * 0.006, 1.52, zj - 0.25 + k * 0.26, xp + s * 0.006, 1.52, zj - 0.27 + k * 0.26], 0x4a4f3e, s, 0, 0); cil(o, xp + s * 0.04, 1.56, zj - 0.55, 0.055, 0.055, 1.1, 6, P.claro, 'z', 3); }
    }
    barra(o, m, H + S + 0.01, -0.3, m, H + S + 0.01, LZ + 0.3, 0.05, 0.05, 0x7f8784);
    for (i = 0; i < 2; i++) { var zf = i ? LZ + 0.02 : -0.02, dz = i ? 1 : -1;
      if (fechada || (A.fundoFechado && i)) { barra(o, m, 0, zf + dz * 0.02, m, H + S * 0.7, zf + dz * 0.02, 0.05, 0.02, E); for (var q = 0; q < 6; q++) barra(o, m - 0.13, 0.25 + q * 0.33, zf + dz * 0.03, m + 0.13, 0.36 + q * 0.33, zf + dz * 0.03, 0.018, 0.012, 0x9a8f6d); if (fechada && !i) { cl(o, m - 0.42, 1.2, zf - 0.05, m + 0.42, 1.56, zf - 0.03, 0xb39a3a, 63); folha(o, [m - 0.38, 1.24, zf - 0.054, m + 0.38, 1.24, zf - 0.054, m + 0.38, 1.52, zf - 0.054, m - 0.38, 1.52, zf - 0.054], 0x2b2925, 0, 0, -1); folha(o, [m - 0.36, 1.26, zf - 0.056, m + 0.36, 1.26, zf - 0.056, m + 0.36, 1.5, zf - 0.056, m - 0.36, 1.5, zf - 0.056], 0xb39a3a, 0, 0, -1); } continue; }
      for (s = -1; s <= 1; s += 2) { var xb = m + s * BOCA; dupla(o, [xb, -0.05, zf, xb + s * 0.55, 0.0, zf + dz * 0.42, xb + s * 0.2, 1.15, zf + dz * 0.16, xb, 1.2, zf], P.claro, 0, 0, dz); dupla(o, [xb, 1.2, zf, xb + s * 0.2, 1.15, zf + dz * 0.16, xb - s * 0.35, 2.15, zf + dz * 0.07, xb, 2.15, zf], P.base, 0, 0, dz); cl(o, xb + s * 0.1 - 0.12, 1.11, zf + dz * 0.1 - 0.1, xb + s * 0.1 + 0.12, 1.17, zf + dz * 0.1 + 0.1, 0x9a8f6d, 63); }
      if (!i) { var N = 1 + (v + A.nz) % 9; cl(o, m + BOCA + 0.35, 1.5, -0.055, m + BOCA + 0.75, 1.85, -0.03, branca ? 0x3f7a55 : 0x4c5636, 63); if (typeof Cenas !== 'undefined') Cenas.palavra(o, function (u, w, h) { return [m + BOCA + 0.55 - u, 1.675 + w, -0.056 - h]; }, String(1 + N % 4), 0, 0, 0.22, 0.04, 0xc9c5b0, 0.004, [0, 0, -1], 0); }
    }
  }
  function armacao(o, A) { // arcos de tubo encostados na lona, tablado no corredor e o piso de lona
    var LX = A.nx * 2, LZ = A.nz * 2, H = A.pe * 3, S = A.queda, m = LX / 2, i, s, n = A.nz, w = LX > 7 ? 1.3 : 0.95;
    for (i = 0; i <= n; i += (n > 5 ? 1 : 1)) { if (i % 2 && i !== n) continue; var z = Math.max(0.12, Math.min(LZ - 0.12, LZ * i / n)); for (s = -1; s <= 1; s += 2) { barra(o, m + s * (m - 0.1), 0, z, m + s * (m - 0.1), H, z, 0.045, 0.045, ACO); barra(o, m + s * (m - 0.1), H, z, m, H + S - 0.12, z, 0.04, 0.04, ACO); } }
    barra(o, m, H + S - 0.13, 0.1, m, H + S - 0.13, LZ - 0.1, 0.045, 0.045, ACO);
    for (i = 0; i < A.nx; i++) for (s = 0; s < n; s++) folha(o, [i * 2, 0, s * 2, i * 2 + 2, 0, s * 2, i * 2 + 2, 0, s * 2 + 2, i * 2, 0, s * 2 + 2], (i + s) % 2 ? 0x5a5843 : 0x54523e, 0, 1, 0);
    for (i = 0; i < LZ * 2; i++) cl(o, m - w, 0, i * 0.5 + 0.03, m + w, 0.025, i * 0.5 + 0.46, i % 5 === 2 ? 0x6b5a40 : 0x7a6a4e, 4 + 16 + 32);
  }
  function casca(X) {
    var A = X.A, p = X.p, LX = X.LX, LZ = X.LZ, H = X.topo, S = A.queda, m = LX / 2, v = p.feitio % 3, k = 'tenda|' + p.arq + '|', fechada = A.tenda === 2, r = Math.min(p.hx, p.hz);
    p.corDentro = A.paleta.base; X.guarda = geo;
    X.mais(function () {
      Cenario.bloco(X.obra, p.x, p.z, r); X.obra.blocos[X.obra.blocos.length - 1].casa = p;
      X.por(0, geo(k + 'fora|' + v, LONA, function (o) { lona(o, A, v, false); porFora(o, A, v); }), 0, 0, 0, 0, SEM);
      X.caixa(m, LZ / 2, m, LZ / 2, -1.4, fechada ? 1.4 : 1.4, 'piso'); X.caixa(0, LZ / 2, 0.08, LZ / 2, 0, H, 'parede'); X.caixa(LX, LZ / 2, 0.08, LZ / 2, 0, H, 'parede');
      for (var i = 0; i < 2; i++) { var z = i ? LZ : 0; if (fechada || (A.fundoFechado && i)) X.caixa(m, z, m, 0.08, 0, H + 0.6, 'parede'); else { var w = (m - BOCA) / 2; X.caixa(w, z, w, 0.08, 0, H + 0.4, 'parede'); X.caixa(LX - w, z, w, 0.08, 0, H + 0.4, 'parede'); X.caixa(m, z, BOCA, 0.08, 2.15, 0.5, 'parede'); } }
      X.caixa(m / 2, LZ / 2, LZ / 2 + 0.1, m / 2 + 0.1, H - 0.06, S + 0.1, 'telhado', S + 0.06, false, MEIA); X.caixa(LX - m / 2, LZ / 2, LZ / 2 + 0.1, m / 2 + 0.1, H - 0.06, S + 0.1, 'telhado', S + 0.06, false, -MEIA);
    });
    if (fechada) return;
    var op = { luz: X.L, agua: null, longe: null };
    X.mais(function () { X.por(0, geo(k + 'dentro|' + v, { tom: 0.1, escala: 1.1, oc: 0.4, forca: 0.4 }, function (o) { lona(o, A, v, true); }), 0, 0, 0, 0, op); });
    X.mais(function () { X.por(0, geo(k + 'armacao', { tom: 0.14, escala: 0.5 }, function (o) { armacao(o, A); }), 0, 0, 0, 0, op); });
    var Q = SALAS[p.uso] || SALAS['']; Q = Construcoes.moveisEm(p, Q[p.feitio % Q.length]);
    for (var i = 0; i < Q.length; i += 2) (function (i0) { X.mais(function () { if (!i0) Cenario.bloco(X.obra, p.x, p.z, r, 'andar'); X.mobiliar(Q, i0, i0 + 2); }); })(i);
  }
  function planta(nx, nz, fundo) { var L = [], i, meio = nx % 2 ? (nx - 1) / 2 : -1, f = '+', j; for (i = 0; i < nx; i++) f += (i === meio || (meio < 0 && (i === nx / 2 - 1 || i === nx / 2)) ? 'V' : '#') + '+'; L.push(f); for (j = 1; j < nz * 2; j++) L.push(j % 2 ? ((j >> 1) % 2 ? 'J' : '#') + Array(nx * 2).join(' ') + ((j >> 1) % 2 ? 'J' : '#') : Array(nx + 1).join('+ ') + '+'); L.push(fundo ? '+' + Array(nx + 1).join('#+') : f); return L; }
  function tenda(id, nx, nz, H, S, pal, saque, op) { var A = Object.assign({ nx: nx, nz: nz, pe: H / 3, queda: S, tenda: 1, plantas: [planta(nx, nz, op && op.fundoFechado)], teto: 'tenda', piso: 'madeira', paleta: pal, casca: casca, semTrilha: 1 }, op || {}); Construcoes.registrar(id, A, { saque: saque }); }

  // ── o que há dentro de cada uma ─────────────────────────────────────────────────────────────
  // 6 × 10 m: as bocas em z = 0 e z = 10, o corredor de tablado entre x = 2 e x = 4.
  function cama(x, z, q, v) { return ['cama-campanha', x, z, q, 0, { g: (acaso(x * 3 + z) - 0.5) * 0.12, v: v || 0 }]; }
  var FIO = ['fio-de-luz', 3, 5, 0, 0, { y: 2.95, g: 0 }];
  var SALAS = {
    '': [[FIO, ['caixote', 1, 2, 0]]],
    dormitorio: [
      [FIO, cama(1.15, 1.3, 1), cama(1.15, 3.6, 1), cama(1.15, 5.9, 1), cama(1.15, 8.6, 1), cama(4.85, 1.3, 3), cama(4.85, 3.6, 3), cama(4.85, 6.2, 3), ['bau-militar', 0.55, 2.45, 1], ['bau-militar', 0.55, 4.75, 1, 0, { v: 1, vazio: 1 }], ['bau-militar', 5.45, 2.45, 3], ['mala', 5.2, 8.0, 0, 0, { v: 1 }], ['panos', 4.4, 8.8, 0], ['lampiao', 0.55, 2.4, 0, 0, { y: 0.44 }], ['papeis', 3.2, 6.6, 0], ['galao', 5.5, 9.3, 0]],
      // quem dormia aqui saiu correndo no meio da noite: camas atravessadas, a barricada na boca dos fundos
      [FIO, cama(1.15, 1.4, 1), cama(1.5, 3.7, 1), cama(4.85, 1.5, 3), cama(4.6, 4.2, 2), ['cama-triagem', 2.4, 8.9, 1, 0, { v: 1 }], ['bau-militar', 3.5, 8.9, 2], ['bau-militar', 0.55, 2.6, 1], ['bau-militar', 5.45, 2.7, 3, 0, { v: 1, vazio: 1 }], ['cadeira-campanha', 4.2, 7.4, 0, 0, { v: 1 }], ['panos', 2.6, 5.4, 0, 0, { v: 1 }], ['roupas', 1.3, 6.4, 0], ['lampiao', 3.3, 8.85, 0, 0, { y: 0.44 }], ['galao', 0.6, 8.0, 0, 0, { v: 1 }]],
    ],
    rancho: [[FIO, ['mesa-campanha', 1.35, 2.4, 1, 0, { v: 1, g: 0 }], ['mesa-campanha', 1.35, 4.6, 1, 0, { v: 1, g: 0.05 }], ['mesa-campanha', 4.7, 2.4, 1, 0, { v: 1, g: 0 }], ['mesa-campanha', 4.7, 4.8, 1, 0, { v: 1, g: -0.08 }], ['cadeira-campanha', 0.6, 2.2, 1], ['cadeira-campanha', 0.6, 4.7, 1], ['cadeira-campanha', 5.45, 2.6, 3], ['cadeira-campanha', 3.9, 4.0, 1, 0, { v: 1 }], ['fogao-velho', 0.7, 7.6, 1], ['prateleira', 5.7, 7.2, 3, 0, { v: 0 }], ['bacias', 1.0, 9.0, 0], ['galao', 5.3, 9.2, 0], ['galao', 4.8, 9.3, 0, 0, { v: 1 }], ['caixote', 1.8, 9.2, 0]]],
    deposito: [[FIO, ['engradado-municao', 1.1, 1.2, 0], ['engradado-municao', 1.1, 2.6, 0, 0, { v: 1, vazio: 1 }], ['armario-armas', 0.4, 5.2, 1, 0, { v: 1, vazio: 1, g: 0 }], ['palete-dentro', 4.9, 1.6, 0], ['palete-dentro', 4.9, 3.6, 0, 0, { v: 1 }], ['caixote', 5.3, 5.6, 0], ['caixote', 5.2, 6.7, 0, 0, { v: 1 }], ['caixa-cmc', 1.0, 7.4, 0], ['sacos-cimento', 5.0, 8.7, 1], ['bau-militar', 0.6, 8.8, 1], ['lampiao', 5.2, 5.6, 0, 0, { y: 0.62 }]]],
    radio: [[FIO, ['mesa-campanha', 1.0, 2.2, 1, 0, { v: 2, g: 0 }], ['cadeira-campanha', 1.9, 2.2, 3], ['mesa-campanha', 4.9, 2.4, 1, 0, { v: 0, g: 0 }], ['cadeira-campanha', 4.0, 2.6, 1], ['quadro-campanha', 4.9, 5.0, 3, 0, { v: 1, g: -0.4 }], ['arquivo', 0.45, 4.2, 1], ['arquivo', 0.45, 4.95, 1, 0, VAZIO], cama(1.15, 7.6, 1), ['bau-militar', 0.55, 8.8, 1], ['caixote', 5.2, 7.6, 0], ['papeis', 3.0, 3.4, 0, 0, { v: 1 }], ['lampiao', 4.9, 3.1, 0, 0, { y: 0.77 }], ['gerador-dentro', 5, 9, 0]].filter(function (m) { return m[0] !== 'gerador-dentro'; })],
    posto: [[FIO, ['mesa-campanha', 1.45, 3.2, 1, 0, { v: 3, g: 0 }], ['cadeira-campanha', 0.6, 3.2, 1], ['quadro-campanha', 0.75, 6.0, 1, 0, { v: 2, g: 0.15 }], ['mesa-campanha', 5.0, 2.6, 1, 0, { v: 0, g: 0 }], ['cadeira-campanha', 4.1, 2.4, 1, 0, { v: 1 }], ['cortina-azul', 4.9, 5.4, 0, 0, { g: 0 }], ['cama-triagem', 4.7, 7.2, 1, 0, { v: 2, g: 0 }], ['armario-aco', 0.45, 8.0, 1], ['bau-militar', 5.4, 8.9, 0], ['caixa-cmc', 1.0, 9.2, 0], ['papeis', 3.0, 2.0, 0], ['papeis', 2.6, 6.4, 0, 0, { v: 1 }]]],
    // 8 × 14 m: as brancas do hospital, corredor entre x = 2,7 e x = 5,3
    laboratorio: [[['bancada-campanha', 1.05, 3.2, 1, 0, { g: 0 }], ['bancada-campanha', 1.05, 6.2, 1, 0, { g: 0 }], ['bancada-lab', 7.3, 3.4, 3], ['geladeira', 7.4, 5.6, 3], ['armario-remedios', 7.6, 7.2, 3], ['armario-remedios', 7.6, 8.4, 3, 0, VAZIO], ['quadro-campanha', 2.6, 11.4, 2, 0, { v: 0, g: 0.35 }], ['mesa-campanha', 5.4, 11.6, 0, 0, { v: 0, g: 0 }], ['cadeira-campanha', 5.4, 12.5, 2], ['cadeira-campanha', 2.0, 4.6, 3, 0, { v: 1 }], ['cortina-azul', 1.3, 8.4, 0, 0, { g: 0 }], ['cama-triagem', 1.0, 10.0, 1, 0, { v: 2, g: 0 }], ['caixa-cmc', 7.0, 1.0, 0], ['caixa-cmc', 7.0, 10.2, 0, 0, { v: 1, vazio: 1 }], ['galao', 0.6, 12.9, 0], ['galao', 1.1, 13.1, 0], ['papeis', 4.2, 5.0, 0], ['lampiao', 1.0, 5.3, 0, 0, { y: 0.83 }], ['fio-de-luz', 4, 4, 0, 0, { y: 3.3, g: 0 }], ['fio-de-luz', 4, 10, 0, 0, { y: 3.3, g: 0 }]]],
    enfermaria: [[['cama-hospital', 1.2, 1.6, 1], ['cama-hospital', 1.2, 4.2, 1, 0, { v: 1 }], ['cama-hospital', 1.2, 6.8, 1], ['cama-hospital', 1.2, 9.6, 1], ['cama-hospital', 6.8, 1.6, 3], ['cama-hospital', 6.8, 4.4, 3], ['cama-hospital', 6.4, 7.4, 3, 0, { v: 1, g: 0.3 }], ['soro', 0.5, 2.8, 0], ['soro', 0.5, 8.1, 0], ['soro', 7.5, 3.0, 0], ['biombo', 2.4, 5.4, 1], ['cortina-azul', 6.8, 5.9, 0, 0, { g: 0 }], ['armario-remedios', 7.6, 10.4, 3], ['armario-remedios', 0.4, 12.0, 1], ['maca', 5.6, 12.2, 1, 0, { v: 1 }], ['mesa-campanha', 6.9, 12.6, 0, 0, { v: 3 }], ['bacias', 2.4, 12.8, 0], ['papeis', 4.4, 7.8, 0, 0, { v: 1 }], ['panos', 3.0, 9.2, 0], ['fio-de-luz', 4, 4, 0, 0, { y: 3.3, g: 0 }], ['fio-de-luz', 4, 10, 0, 0, { y: 3.3, g: 0 }]]],
    recepcao: [[['mesa-campanha', 2.0, 2.6, 1, 0, { v: 3, g: 0 }], ['cadeira-campanha', 1.1, 2.6, 1], ['cadeiras-espera', 7.1, 3.0, 3], ['cadeiras-espera', 7.1, 5.6, 3], ['quadro-campanha', 1.0, 5.4, 1, 0, { v: 2, g: 0.1 }], ['cortina-azul', 1.3, 7.0, 0, 0, { g: 0 }], ['cortina-azul', 6.7, 7.2, 0, 0, { v: 1, g: 0 }], ['cama-triagem', 1.1, 8.4, 1, 0, { v: 0, g: 0 }], ['cama-triagem', 1.1, 10.2, 1, 0, { v: 2, g: 0 }], ['cama-triagem', 6.9, 8.8, 3, 0, { v: 1 }], ['cama-triagem', 6.9, 10.8, 3, 0, { v: 0, g: 0 }], ['armario-remedios', 7.6, 12.6, 3], ['mala', 6.2, 1.2, 0, 0, { v: 0 }], ['mala', 5.6, 0.9, 1, 0, { v: 1 }], ['brinquedo', 6.4, 4.4, 0], ['maca', 2.0, 12.4, 0], ['papeis', 4.0, 3.8, 0], ['bacias', 0.8, 12.9, 0], ['fio-de-luz', 4, 4, 0, 0, { y: 3.3, g: 0 }], ['fio-de-luz', 4, 10, 0, 0, { y: 3.3, g: 0 }]]],
  };
  Construcoes.uso('comando', { cor: OF.tons.length - 1, barrado: 0x4c5636, tabua: 0x474e35, saque: 'saque-militar', dentro: { parede: 0xa3a592, barra: [1.1, 0x6b7354], piso: ['ceramica', 0x9a998a, 0x8d8c7e], salas: ['publico', 'escritorio'] } }); Construcoes.uso('triagem', { saque: 'saque-hospital' });
  Construcoes.uso('dormitorio', { saque: 'saque-casa' }); Construcoes.uso('rancho', { saque: 'saque-cozinha' }); Construcoes.uso('deposito-militar', { saque: 'saque-militar' }); Construcoes.uso('radio', { saque: 'saque-escritorio' }); SALAS['deposito-militar'] = SALAS.deposito;
  tenda('tenda-militar', 3, 5, 1.92, 1.25, VERDE, 'saque-militar'); tenda('tenda-fechada', 3, 5, 1.92, 1.25, VERDE, 'saque-militar', { tenda: 2 }); tenda('tenda-hospital', 4, 7, 2.1, 1.45, CLARA, 'saque-hospital');

  // ══ o paiol: concreto debaixo de terra, uma porta só, uma lâmpada de emergência que ainda respira ══════════════════
  var CONC = { base: 0x8f8b7d, claro: 0x9d998a, escuro: 0x6b685c, detalhe: 0x474e35, telhado: 0x5b5a35 };
  function cobrirPaiol(X) {
    var LX = X.LX, LZ = X.LZ, H = 3;
    X.peca('paiol-terra', 0, 0, 0, 0, function (o) { // o talude: sobe pelos lados e por trás e passa por cima, com capim ralo
      var i, k, n = 18, m = 13, C = [K.rgb(0xaaa262), K.rgb(0x878b4a), K.rgb(0x9a8460)], j, r; o.variacao = 0;
      function P(a, b) { var u = -4.6 + (LX + 9.2) * a / n, w = 0.25 + (LZ + 4.4) * b / m, fx = Math.max(0, -u, u - LX) / 4.6, fz = Math.max(0, w - LZ) / 4.65, f = Math.min(1, Math.sqrt(fx * fx + fz * fz)), y = (H + 0.62) * (1 - f * f * (1.6 - 0.6 * f)) - 0.45 * f + (K.ruido(u * 0.6, 3, w * 0.6) - 0.5) * 0.35 * (f < 0.98 ? 1 : 0); return [u, y, w]; }
      for (i = 0; i < n; i++) for (k = 0; k < m; k++) q4(o, P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1), 0x7c7842, 0, 1, 0); K.suavizar(o, 0, 1.2);
      for (i = 0; i < o.p.length; i += 3) { // capim seco, manchas verdes e terra à mostra onde é íngreme ou onde a água desceu
        var x = o.p[i], h1 = o.p[i + 1], z1 = o.p[i + 2], v1 = Math.max(0, Math.min(1, K.ruido(x * 0.45, 7, z1 * 0.45) * 2.4 - 0.8)), t1 = Math.max(0, Math.min(1, (K.ruido(x * 0.8 + 9, 2, z1 * 0.8) - 0.45) * 3 + (0.75 - o.n[i + 1]) * 1.1)), b1 = (0.86 + K.ruido(x * 1.7, 5, z1 * 1.7) * 0.28) * (h1 < 0.4 ? 0.85 : 1);
        for (j = 0; j < 3; j++) { r = C[0][j] + (C[1][j] - C[0][j]) * v1; o.c[i + j] = (r + (C[2][j] - r) * t1) * b1; }
      }
      K.superficie(o, 0, 1.5); o.variacao = 0.06;
      for (i = 0; i < n; i++) { var a = P(i, 0), b = P(i + 1, 0); folha(o, [a[0], -0.5, 0.25, b[0], -0.5, 0.25, b[0], b[1], 0.25, a[0], a[1], 0.25], 0x655538, 0, 0, -1); }
      for (i = 0; i < 90; i++) { // capim ralo: cada touceira é um leque de folhas finas que terminam em ponta
        var t = P(1 + acaso(i * 3) * (n - 2), 0.3 + acaso(i * 7) * (m - 1)), g = acaso(i * 5) * 6;
        for (k = 0; k < 6; k++) { var c = Math.cos(g + k * 1.9), s = Math.sin(g + k * 1.9), h = 0.16 + acaso(i * 9 + k) * 0.3, z = 0.05 + acaso(i + k * 11) * 0.2; dupla(o, [t[0] - s * 0.022, t[1] - 0.06, t[2] + c * 0.022, t[0] + s * 0.022, t[1] - 0.06, t[2] - c * 0.022, t[0] + c * z, t[1] + h, t[2] + s * z], (i + k) % 3 ? 0xb5a864 : 0x8b8c4a, c, 0.5, s); }
      }
    });
    X.peca('paiol-frente', 0, 0, 0, 0, function (o) { // muros de ala, testeira com respiro, faixa amarela e preta, a luz vermelha
      var s, i, C = CONC.claro, D = CONC.escuro; for (s = 0; s < 2; s++) { var x = s ? LX : 0, d = s ? 1 : -1; K.perfil(o, s ? [LX, -0.5, LX + 4.3, -0.5, LX + 4.3, 0.35, LX + 1.6, 2.4, LX, 3.7] : [0, -0.5, 0, 3.7, -1.6, 2.4, -4.3, 0.35, -4.3, -0.5], -0.14, 0.24, 'z', C, C, null, 3); }
      cl(o, 0, 3.0, -0.3, LX, 3.75, 0.24, C, 63); cl(o, -0.1, 3.75, -0.36, LX + 0.1, 3.88, 0.3, D, 63); for (i = 0; i < 10; i++) folha(o, [3.4 + i * 0.32, 2.42, -0.108, 3.56 + i * 0.32, 2.42, -0.108, 3.68 + i * 0.32, 2.62, -0.108, 3.52 + i * 0.32, 2.62, -0.108], i % 2 ? 0x232527 : 0xb39a3a, 0, 0, -1);
      for (i = 0; i < 2; i++) { cl(o, 1.6 + i * 6.2, 3.2, -0.34, 2.2 + i * 6.2, 3.5, -0.3, D, 63); for (var k = 0; k < 3; k++) cl(o, 1.65 + i * 6.2, 3.24 + k * 0.09, -0.355, 2.15 + i * 6.2, 3.28 + k * 0.09, -0.34, 0x2b2d2c, 63); }
      cl(o, 5.75, 1.15, -0.2, 6.05, 1.6, -0.1, 0x3b4142, 63); cl(o, 5.79, 1.24, -0.205, 6.01, 1.55, -0.2, 0x232829, 32); cl(o, 5.82, 1.3, -0.21, 5.98, 1.325, -0.205, 0x8f9a94, 32); cil(o, 5.9, 1.48, -0.22, 0.02, 0.02, 0.02, 6, 0xb03a2c, 'z', 1); galho(o, [[5.9, 1.6, -0.14, 0.012], [5.9, 2.9, -0.14, 0.012]], 4, 0x232527);
      cil(o, 5, 3.16, -0.42, 0.09, 0.07, 0.14, 8, 0xa03028, 'y', 3); cl(o, 4.88, 3.1, -0.45, 5.12, 3.16, -0.3, D, 63); Cenas.palavra(o, function (u, w, h) { return [5 - u, 3.45 + w, -0.3 - h]; }, 'PAIOL', 0, 0, 0.32, 0.055, 0x2b2925, 0.004, [0, 0, -1], 0);
    });
    X.caixa(LX / 2, LZ / 2, LX / 2 + 0.1, LZ / 2 + 0.1, 2.86, 0.9, 'laje'); for (var s = -1; s <= 1; s += 2) { X.caixa(s < 0 ? -2.15 : LX + 2.15, LZ / 2 + 1.1, LZ / 2 + 0.9, 2.15, -0.5, 3.6, 'terra', 3.4, false, s < 0 ? MEIA : -MEIA); X.caixa(s < 0 ? -1.2 : LX + 1.2, 0.05, 1.2, 0.2, -1, 3.4, 'concreto'); }
    X.caixa(LX / 2, LZ + 2.1, LX / 2 + 1, 2.1, -0.5, 3.6, 'terra', 3.4, true);
  }
  Construcoes.registrar('paiol', {
    nx: 5, nz: 4, estilo: 2, mold: 3, semVene: 1, semTrilha: 1, teto: 'laje', piso: 'concreto', paleta: CONC, salaPadrao: 'deposito', casca: OF.arquetipo('guarita').casca, corDentro: 0x8a8778,
    plantas: [['+#+#+P+#+#+', '#         #', '+ + + + + +', '#         #', '+ + + + + +', '#         #', '+ + + + + +', '#         #', '+#+#+#+#+#+']], salas: [[[0, 0, 'deposito']]],
    hall: { u0: 0, U: 10, V: 8, alto: 3, breu: 0.8, amb: [0.1, 0.095, 0.1], F: [[5, 2.7, 4.2, 8, 1.5, 0.32, 0.2]] },
    moveis: [['engradado-municao', 1.1, 1.6, 1, 0, { g: 0 }], ['engradado-municao', 1.1, 3.6, 1, 0, { g: 0.05 }], ['engradado-municao', 1.1, 5.6, 1, 0, { v: 1, vazio: 1, g: 0 }], ['armario-armas', 9.55, 2.4, 3, 0, { g: 0 }], ['armario-armas', 9.55, 4.8, 3, 0, { g: 0 }], ['engradado-municao', 3.6, 7.2, 0, 0, { g: 0 }], ['engradado-municao', 6.2, 7.2, 0, 0, { g: 0.04 }], ['bau-militar', 8.4, 7.4, 2], ['caixote', 8.9, 6.6, 0], ['mesa-campanha', 4.9, 3.8, 0, 0, { v: 0, g: 0.05 }], ['papeis', 5.6, 2.4, 0], ['lampada-vermelha', 5, 4.2, 0, 0, { y: 2.6, g: 0, acesa: 2.6 }], ['armacao-do-paiol', 5, 4, 0, 0, { g: 0 }], ['baldes-de-areia', 2.7, 0.12, 0, 0, { g: 0 }], ['aviso-do-paiol', 7.5, 7.88, 2, 0, { g: 0 }]],
    cobrir: cobrirPaiol,
  }, { saque: 'saque-arsenal' });
  K.registrar('lampada-vermelha', 1, function (o) { cl(o, -0.09, 0.14, -0.09, 0.09, 0.2, 0.09, 0x3b4142); K.bolha(o, 0, 0.09, 0, 0.07, 0.08, 0.07, 8, 0xff5a3a, 0, 1); for (var i = 0; i < 4; i++) { var a = i * MEIA; galho(o, [[Math.cos(a) * 0.09, 0.15, Math.sin(a) * 0.09, 0.006], [Math.cos(a) * 0.1, 0.05, Math.sin(a) * 0.1, 0.006], [0, -0.01, 0, 0.006]], 3, ACO); } }, null); Construcoes.movel('lampada-vermelha', null, true);
  // ── o paiol por dentro: as costelas de concreto, a fiação blindada, a faixa do estoque; as caixas, a areia, os avisos ──
  var LISO_P = { tom: 0.1, escala: 0.5, oc: 0.3, forca: 0.6, chao: true }, OCRE = 0xb9952f, GIZ = 0xf4f1e6, RUBRO = 0xa3372a;
  function noMuro(o, texto, x, y, z, alt, g, cor) { Cenas.palavra(o, function (u, w, h) { return [x + u, y + w, z + h]; }, texto, 0, 0, alt, g, cor, 0.003, [0, 0, 1], 0); }
  K.registrar('armacao-do-paiol', 1, function (o) { // ocupa a sala toda, 10 x 8 x 3, com a origem no meio do chão
    var i, k, s, x, w, z, n0 = o.n.length, C = 0xa5a091; o.variacao = 0.03;
    for (i = 0; i < 3; i++) { z = -2.7 + i * 2.45; for (k = 0; k < 12; k++) { x = -4.68 + k * 0.78; w = x + 0.78; folha(o, [x, 2.74, z - 0.13, w, 2.74, z - 0.13, w, 2.74, z + 0.13, x, 2.74, z + 0.13], C, 0, -1, 0); for (s = -1; s <= 1; s += 2) folha(o, [x, 2.74, z + s * 0.13, w, 2.74, z + s * 0.13, w, 3, z + s * 0.13, x, 3, z + s * 0.13], C, 0, 0, s); } // em pedaços: a luz é pintada nos vértices
      for (s = -1; s <= 1; s += 2) { for (k = 0; k < 3; k++) cl(o, s * 4.79 - 0.1, k * 0.914, z - 0.15, s * 4.79 + 0.1, k * 0.914 + 0.914, z + 0.15, C, 63 - 12); K.perfil(o, [s * 4.7, 2.36, s * 4.7, 2.75, s * 4.3, 2.75], z - 0.11, z + 0.11, 'z', C); } } K.superficie(o, n0, 5);
    cl(o, -0.11, 2.8, 0.09, 0.11, 3.0, 0.31, 0x3b4142, 63); galho(o, [[0, 2.9, 0.1, 0.018], [0, 2.7, -0.2, 0.018], [0, 2.7, -2.9, 0.018], [0, 2.9, -3.2, 0.018], [0.3, 2.92, -3.8, 0.018], [1.25, 2.9, -3.86, 0.018], [1.25, 1.55, -3.86, 0.018]], 5, 0x4a5152); cl(o, 1.12, 1.2, -3.89, 1.38, 1.58, -3.78, 0x59605f, 63); cl(o, 1.21, 1.32, -3.78, 1.29, 1.46, -3.75, RUBRO, 63); for (i = 0; i < 3; i++) cl(o, -0.035, 2.68, -2.0 + i * 0.8, 0.035, 2.72, -1.96 + i * 0.8, ACO, 63);
    for (s = -1; s <= 1; s += 2) for (i = 0; i < 9; i++) if (acaso(i * 5 + s) > 0.16) folha(o, [s * 2.7 - 0.05, 0.012, -2.9 + i * 0.62, s * 2.7 + 0.05, 0.012, -2.9 + i * 0.62, s * 2.7 + 0.05, 0.012, -2.9 + i * 0.62 + 0.35 + acaso(i) * 0.22, s * 2.7 - 0.05, 0.012, -2.9 + i * 0.62 + 0.35 + acaso(i) * 0.22], 0x9c8136, 0, 1, 0);
    for (s = -1; s <= 1; s += 2) { cl(o, s * 3 - 0.4, 2.2, 3.82, s * 3 + 0.4, 2.55, 3.89, 0x4d4f49, 63); for (i = 0; i < 4; i++) cl(o, s * 3 - 0.36, 2.235 + i * 0.075, 3.79, s * 3 + 0.36, 2.275 + i * 0.075, 3.83, 0x767a72, 63); }
  }, { tom: 0.12, escala: 0.6, oc: 0.35, forca: 0.6 }); Construcoes.movel('armacao-do-paiol', null, true);
  // 60 x 34 x 26 cm: tábuas, cantoneiras, alça de corda e o losango laranja. `v`: 1 está na frente da pilha (cantoneira e losango), 2 é a de
  // cima (tampa de ripas), 4 e 8 a ponta livre do lado -X e +X (alça). O que a pilha esconde não se faz: a oclusão conta face contra face.
  K.feitoDe(9, [0x9a7c50, 0x8b6e45]);
  function caixaDeDinamite(o, x, y, z, g, v, aberta) {
    K.transformar(o, x, y, z, 0, g, 0); var i, s, M = acaso(x * 9 + y * 5) > 0.5 ? 0x9a7c50 : 0x8b6e45; o.variacao = 0.06;
    for (i = 0; i < 2; i++) { var y0 = 0.012 + i * 0.125, y1 = y0 + 0.118; if (!aberta) { cl(o, -0.3, y0, -0.17, 0.3, y1, 0.17, M, 51); continue; } for (s = -1; s <= 1; s += 2) { cl(o, -0.3, y0, s * 0.16 - 0.01, 0.3, y1, s * 0.16 + 0.01, M, 63); cl(o, s * 0.29 - 0.01, y0, -0.15, s * 0.29 + 0.01, y1, 0.15, M, 63); } }
    if (v & 1) for (s = -1; s <= 1; s += 2) cl(o, s * 0.24 - 0.025, 0, 0.17, s * 0.24 + 0.025, 0.26, 0.183, 0x6f5638, 23);
    if (aberta) { cl(o, -0.28, 0.02, -0.15, 0.28, 0.04, 0.15, 0x5c4730, 4); K.bolha(o, 0.05, 0.09, 0, 0.2, 0.07, 0.12, 7, 0xb7a778, 0.35, 3); K.semTransformar(o); K.transformar(o, x + 0.02, y, z - 0.2, -1.2, g, 0); }
    if (!aberta && !(v & 2)) cl(o, -0.31, 0.262, -0.17, 0.31, 0.278, 0.17, M, 51); else for (i = 0; i < 3; i++) cl(o, -0.31, aberta ? 0 : 0.262, -0.17 + i * 0.115, 0.31, aberta ? 0.016 : 0.278, -0.06 + i * 0.115, M, aberta ? 63 : 55);
    if (aberta) { K.semTransformar(o); K.transformar(o, x, y, z, 0, g, 0); }
    if (v & 1) { folha(o, [-0.1, 0.13, 0.1835, 0, 0.03, 0.1835, 0.1, 0.13, 0.1835, 0, 0.23, 0.1835], 0xc9702a, 0, 0, 1); folha(o, [-0.011, 0.1, 0.185, 0.011, 0.1, 0.185, 0.016, 0.18, 0.185, -0.016, 0.18, 0.185], 0x1f1c18, 0, 0, 1); folha(o, [-0.012, 0.066, 0.185, 0.012, 0.066, 0.185, 0.012, 0.086, 0.185, -0.012, 0.086, 0.185], 0x1f1c18, 0, 0, 1); }
    for (s = -1; s <= 1; s += 2) if (v & (s < 0 ? 4 : 8)) galho(o, [[s * 0.302, 0.19, -0.07, 0.009], [s * 0.325, 0.13, 0, 0.009], [s * 0.302, 0.19, 0.07, 0.009]], 4, 0xb09a68); K.semTransformar(o);
  }
  K.registrar('caixas-de-dinamite', 2, function (o, v) { // no estrado: 0 pilha cheia, 1 o que sobrou, com uma aberta e vazia
    var i, k, f; for (i = 0; i < 5; i++) cl(o, -0.65, 0.1, -0.4 + i * 0.175, 0.65, 0.125, -0.28 + i * 0.175, 0x7a6144, 63); for (i = -1; i <= 1; i++) cl(o, i * 0.58 - 0.05, 0, -0.4, i * 0.58 + 0.05, 0.1, 0.42, 0x5c4730, 51);
    for (f = 0; f < (v ? 1 : 3); f++) for (i = 0; i < 2; i++) for (k = 0; k < 2; k++) if (!(v && k && i)) caixaDeDinamite(o, -0.32 + i * 0.64 + (acaso(f * 7 + i) - 0.5) * 0.03, 0.127 + f * 0.28, k ? -0.2 : 0.18, (acaso(i + f * 3 + k * 5 + v) - 0.5) * 0.09, (k ? 0 : 1) | (v || f === 2 ? 2 : 0) | (i ? 8 : 4), false); if (v) caixaDeDinamite(o, -0.3, 0.407, 0.16, 0.18, 13, true);
  }, LISO_P); Construcoes.movel('caixas-de-dinamite');
  K.registrar('baldes-de-areia', 1, function (o) { // na parede, encostado em +Z: três baldes na régua e o extintor
    var i, x; cl(o, -0.85, 1.12, 0, 0.6, 1.24, 0.03, 0x6f5636, 63); noMuro(o, 'AREIA', -0.15, 1.42, 0.004, 0.15, 0.024, RUBRO);
    for (i = 0; i < 3; i++) { x = -0.62 + i * 0.47; galho(o, [[x, 1.18, 0.03, 0.008], [x, 1.17, 0.17, 0.008], [x, 1.2, 0.18, 0.008]], 4, ACO); K.torno(o, 'y', 11, [[0.74, x, 0.17, 0.1, 0.1, RUBRO, 2], [1.0, x, 0.17, 0.14, 0.14, RUBRO, 2], [1.015, x, 0.17, 0.148, 0.148, 0x7c2a20, 2]], { suave: 0.6, tampas: 1 }); K.bolha(o, x, 0.965, 0.17, 0.133, 0.05, 0.133, 9, 0xb39a68, 0.1, i); galho(o, [[x - 0.14, 1.0, 0.17, 0.006], [x - 0.08, 1.13, 0.17, 0.006], [x, 1.175, 0.17, 0.006], [x + 0.08, 1.13, 0.17, 0.006], [x + 0.14, 1.0, 0.17, 0.006]], 4, ACO); }
    K.torno(o, 'y', 11, [[0.42, 0.98, 0.12, 0.08, 0.08, RUBRO, 2], [0.46, 0.98, 0.12, 0.09, 0.09, RUBRO, 2], [0.88, 0.98, 0.12, 0.09, 0.09, RUBRO, 2], [0.97, 0.98, 0.12, 0.035, 0.035, RUBRO, 2]], { suave: 0.8, tampas: 3 }); cil(o, 0.98, 0.97, 0.12, 0.028, 0.028, 0.06, 8, ACO, 'y', 2); cl(o, 0.965, 1.03, 0.08, 0.995, 1.05, 0.25, 0x2b2d2c, 63); galho(o, [[1.0, 1.0, 0.12, 0.012], [1.12, 0.95, 0.14, 0.012], [1.1, 0.66, 0.17, 0.012], [1.07, 0.55, 0.19, 0.016]], 5, 0x232527); cl(o, 0.91, 0.6, 0.205, 1.05, 0.76, 0.213, 0xcfcab4, 63);
  }, LISO_P); Construcoes.movel('baldes-de-areia', null, true);
  K.registrar('mapa-da-galeria', 1, function (o) { // o plano do Ivo: a Galeria 9 a lápis e os três pilares marcados de amarelo
    var i, P = function (u, w, h) { return [u, w, 0.024 + h]; }, L = [[-0.62, 0.3, -0.2, 0.34], [-0.2, 0.34, 0.12, 0.52], [0.12, 0.52, 0.56, 0.5], [-0.62, 0.42, -0.24, 0.46], [-0.24, 0.46, 0.06, 0.64], [0.06, 0.64, 0.56, 0.62], [-0.02, 0.44, 0.1, 0.18], [0.1, 0.18, 0.4, 0.14], [0.12, 0.5, 0.2, 0.28], [0.2, 0.28, 0.42, 0.24]];
    cl(o, -0.8, 0, 0, 0.8, 1.0, 0.018, 0x6f5636, 63); folha(o, [-0.72, 0.06, 0.022, 0.71, 0.07, 0.022, 0.72, 0.94, 0.022, -0.71, 0.95, 0.022], 0xcfc49c, 0, 0, 1); noMuro(o, 'GALERIA 9', -0.24, 0.83, 0.023, 0.12, 0.018, 0x2f4a5c); L.forEach(function (l) { Cenas.traco(o, P, l[0], l[1], l[2], l[3], 0.014, 0x3a332a, 0.002, 0, 0, 1); });
    [[-0.42, 0.37], [-0.02, 0.51], [0.34, 0.565]].forEach(function (q, k) { folha(o, [q[0] - 0.062, q[1] - 0.062, 0.028, q[0] + 0.062, q[1] - 0.062, 0.028, q[0] + 0.062, q[1] + 0.062, 0.028, q[0] - 0.062, q[1] + 0.062, 0.028], 0x2b2720, 0, 0, 1); folha(o, [q[0] - 0.045, q[1] - 0.045, 0.029, q[0] + 0.045, q[1] - 0.045, 0.029, q[0] + 0.045, q[1] + 0.045, 0.029, q[0] - 0.045, q[1] + 0.045, 0.029], 0xffe45c, 0, 0, 1); noMuro(o, String(k + 1), q[0], q[1] + (k === 1 ? -0.17 : 0.13), 0.026, 0.09, 0.015, RUBRO); });
    for (i = 0; i < 4; i++) K.bolha(o, i & 1 ? 0.68 : -0.68, i & 2 ? 0.9 : 0.11, 0.03, 0.016, 0.016, 0.012, 6, RUBRO, 0, 1); folha(o, [0.42, 0.72, 0.028, 0.62, 0.7, 0.028, 0.64, 0.86, 0.028, 0.44, 0.88, 0.028], 0xd9cf8a, 0, 0, 1);
  }, { tom: 0.05, escala: 0.4 }); Construcoes.movel('mapa-da-galeria', null, true);
  K.registrar('aviso-do-paiol', 2, function (o, v) { // 0 a placa de não acender fogo; 1 a conta das caixas a giz, riscada de cinco em cinco
    var i, k, P = function (u, w, h) { return [u, w, 0.004 + h]; };
    if (v) { noMuro(o, 'CAIXAS', -0.16, 1.6, 0.002, 0.17, 0.028, GIZ); for (i = 0; i < 7; i++) { var x = -0.75 + (i % 4) * 0.38, y = 1.2 - Math.floor(i / 4) * 0.33; for (k = 0; k < (i === 6 ? 3 : 4); k++) Cenas.traco(o, P, x + k * 0.06, y, x + k * 0.06 + 0.012, y + 0.22, 0.025, GIZ, 0.001, 0, 0, 1); if (i < 6) Cenas.traco(o, P, x - 0.04, y + 0.03, x + 0.24, y + 0.19, 0.025, GIZ, 0.002, 0, 0, 1); } return; }
    cl(o, -0.42, 1.35, 0, 0.42, 2.15, 0.02, 0xcfcab4, 63); cl(o, -0.42, 1.93, 0.02, 0.42, 2.15, 0.024, RUBRO, 16); noMuro(o, 'PERIGO', 0, 2.04, 0.025, 0.12, 0.02, 0xe2ddca); noMuro(o, 'SEM FOGO', 0, 1.44, 0.021, 0.1, 0.016, 0x2b2925);
    folha(o, [-0.14, 1.66, 0.022, 0.06, 1.7, 0.022, 0.055, 1.725, 0.022, -0.145, 1.685, 0.022], 0x7a6144, 0, 0, 1); folha(o, [0.05, 1.68, 0.023, 0.14, 1.72, 0.023, 0.11, 1.83, 0.023, 0.055, 1.75, 0.023], 0xc9702a, 0, 0, 1);
    for (i = 0; i < 16; i++) { var a = i * Math.PI / 8, b = a + Math.PI / 8; folha(o, [Math.cos(a) * 0.16, 1.72 + Math.sin(a) * 0.16, 0.025, Math.cos(a) * 0.19, 1.72 + Math.sin(a) * 0.19, 0.025, Math.cos(b) * 0.19, 1.72 + Math.sin(b) * 0.19, 0.025, Math.cos(b) * 0.16, 1.72 + Math.sin(b) * 0.16, 0.025], RUBRO, 0, 0, 1); } Cenas.traco(o, P, -0.12, 1.84, 0.12, 1.6, 0.03, RUBRO, 0.023, 0, 0, 1);
  }, { tom: 0.06, escala: 0.4 }); Construcoes.movel('aviso-do-paiol', null, true);

  // ══ o centro de comando (prédio público de dois andares) ═══════════════════════════════════════
  // Térreo: rádio e escala à esquerda, saguão com a barricada, arquivo e rancho à direita. Em cima, na sala da frente
  // (x 6 a 14, z 0 a 6): a mesa do plano e a escrivaninha do capitão. Quem manda na cena é 85.
  Construcoes.arrumar('comando', { arq: 'publico', dentro: function () { return [
    ['mesa-campanha', 1.0, 2.2, 1, 0, { v: 2, g: 0 }], ['mesa-campanha', 1.0, 4.4, 1, 0, { v: 2, g: 0 }], ['cadeira-campanha', 2.0, 2.2, 3], ['cadeira-campanha', 2.2, 4.6, 3, 0, { v: 1 }], ['quadro-campanha', 4.2, 5.3, 2, 0, { v: 1, g: 0 }], ['arquivo', 5.6, 1.0, 3], ['arquivo', 5.6, 1.8, 3, 0, VAZIO],
    ['mesa-virada', 8.2, 4.6, 0], ['sacos-dentro', 11.6, 4.4, 0, 0, { g: 0 }], ['papeis', 10.0, 2.6, 0, 0, { v: 1 }], ['mural', 13.89, 2.6, 3, 0, { v: 1, y: 1.2 }],
    ['armario-armas', 14.5, 1.6, 1, 0, { g: 0 }], ['engradado-municao', 18.8, 1.2, 3, 0, { g: 0 }], ['engradado-municao', 18.8, 3.2, 3, 0, { v: 1, vazio: 1, g: 0 }], ['bau-militar', 15.0, 5.3, 2], ['caixote', 17.2, 5.0, 0],
    ['cama-campanha', 1.1, 9.4, 0, 0, { g: 0 }], ['cama-campanha', 2.6, 9.4, 0, 0, { g: 0.08 }], ['bau-militar', 1.1, 11.4, 2], ['bau-militar', 2.6, 11.4, 2, 0, { v: 1, vazio: 1 }], ['panos', 4.4, 10.8, 0], ['geladeira', 19.3, 9.2, 3], ['mesa-campanha', 16.4, 10.6, 0, 0, { v: 1, g: 0 }], ['cadeira-campanha', 16.2, 9.6, 0], ['prateleira', 14.3, 9.6, 1, 0, { v: 0 }], ['galao', 18.8, 11.4, 0], ['galao', 18.2, 11.5, 0, 0, { v: 1 }],
    ['mesa-do-plano', 9.0, 2.7, 0, 1, { g: 0 }], ['cadeira-campanha', 7.2, 2.6, 1, 1], ['cadeira-campanha', 9.3, 4.2, 2, 1, { v: 1 }], ['mesa-do-renan', 12.4, 3.4, 3, 1, { g: 0 }], ['cadeira', 13.45, 2.3, 3, 1, { g: 0.7 }], ['quadro-campanha', 6.9, 5.2, 2, 1, { v: 0, g: 0.5 }], ['armario-aco', 13.6, 5.4, 3, 1], ['cama-campanha', 13.4, 1.15, 1, 1, { g: 0 }], ['papeis', 10.4, 4.6, 0, 1], ['papeis', 11.0, 1.4, 0, 1, { v: 1 }],
    ['cama-campanha', 1.1, 1.6, 0, 1, { g: 0 }], ['cama-campanha', 3.0, 1.6, 0, 1, { g: 0 }], ['bau-militar', 1.1, 3.4, 2, 1], ['armario-aco', 5.6, 4.6, 3, 1, VAZIO], ['escrivaninha', 18.4, 1.4, 0, 1], ['arquivo', 14.45, 1.2, 1, 1], ['arquivo', 14.45, 2.0, 1, 1, VAZIO], ['mural', 19.89, 3.4, 3, 1, { v: 2, y: 1.2 }], ['caixa-cmc', 15.6, 4.8, 0, 1], ['maca', 3.0, 10.4, 1, 1, { v: 1 }], ['armario-remedios', 0.4, 9.2, 1, 1], ['colchonete', 17.4, 10.8, 0, 1], ['caixote', 19.2, 9.4, 0, 1]]; } });
  K.registrar('sacos-dentro', 1, function (o) { for (var f = 0; f < 4; f++) for (var i = 0; i < 4 - (f > 2 ? 1 : 0); i++) { K.transformar(o, -0.8 + i * 0.52 + (f % 2) * 0.24, f * 0.155, (acaso(i + f * 5) - 0.5) * 0.05, 0, (acaso(i * 3 + f) - 0.5) * 0.16, 0); K.torno(o, 'x', 5, [[-0.27, 0, 0.08, 0.09, 0.045, 0x8f8464, 2], [-0.2, 0, 0.08, 0.155, 0.088, 0x9c9070, 2], [0.2, 0, 0.08, 0.155, 0.088, 0x8a7f60, 2], [0.27, 0, 0.08, 0.09, 0.045, 0x8f8464, 2]], { suave: 0.7 }); } K.semTransformar(o); }, { tom: 0.12, escala: 0.35, oc: 0.3, forca: 0.6, chao: true }); Construcoes.movel('sacos-dentro', null, false);

  // ══ o galpão da triagem ═════════════════════════════════════════════════════════════════════════
  // A nave (x 0 a 16) tem as filas; atrás da cortina azul, z > 9, fica a ala azul: catres numerados, nenhum copo cheio,
  // o cano da pia arrancado e tampado. O bilhete da entrada explicava; aqui se vê.
  Construcoes.arrumar('triagem', { arq: 'galpao-metal', dentro: function () { var L = [], i, k;
    for (i = 0; i < 4; i++) L.push(['cortina-azul', 1.4 + i * 2.35, 8.7, 0, 0, { v: i === 2 ? 1 : 0, g: 0 }]); for (i = 0; i < 2; i++) L.push(['cortina-azul', 13.0 + i * 2.1, 8.7, 0, 0, { g: 0 }]);
    for (k = 0; k < 2; k++) for (i = 0; i < 6; i++) if (!(k && i === 2)) L.push(['cama-triagem', 1.5 + i * 2.2, 10.6 + k * 2.9, 0, 0, { v: [0, 2, 1, 2, 0, 2, 2, 0, 0, 1, 2, 0][i + k * 6], g: (acaso(i + k * 9) - 0.5) * 0.2 }]);
    return L.concat([['mesa-campanha', 4.4, 2.6, 0, 0, { v: 3, g: 0 }], ['cadeira-campanha', 4.4, 3.5, 2], ['mesa-campanha', 9.6, 2.6, 0, 0, { v: 0, g: 0.05 }], ['cadeira-campanha', 9.4, 3.6, 2, 0, { v: 1 }], ['quadro-campanha', 12.6, 7.4, 2, 0, { v: 2, g: 0.2 }], ['cadeiras-espera', 0.6, 3.4, 1], ['cadeiras-espera', 0.6, 5.8, 1], ['maca', 7.2, 5.8, 1, 0, { v: 1 }], ['mala', 2.8, 6.2, 0, 0, { v: 0 }], ['mala', 3.5, 6.6, 1, 0, { v: 1 }], ['mala', 2.6, 7.2, 0, 0, { v: 3, vazio: 1 }], ['brinquedo', 4.6, 6.8, 0], ['armario-remedios', 15.6, 5.8, 3], ['caixa-cmc', 14.4, 1.2, 0], ['soro', 6.9, 10.4, 0],
      ['luminaria', 5, 5, 0, 0, { y: 6, g: 0 }], ['luminaria', 5, 12, 0, 0, { y: 6, g: 0 }], ['luminaria', 13, 8, 0, 0, { y: 6, g: 0 }], ['escrivaninha', 18.2, 1.2, 0], ['arquivo', 19.6, 2.8, 3], ['armario-remedios', 19.6, 4.2, 3], ['mural', 16.11, 2.0, 1, 0, { v: 1, y: 1.2 }], ['armario-aco', 17.0, 5.6, 2]]); } });
})();
