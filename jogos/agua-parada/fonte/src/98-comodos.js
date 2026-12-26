// Cômodos: o que faz de uma sala a casa de alguém. Cortina nas janelas, tapete debaixo da mesa, lâmpada pendurada no meio do
// cômodo, azulejo na cozinha da Vila e a folha seca que entrou pela janela quebrada. Nada aqui guarda coisa nem barra ninguém, e
// tudo entra no FIM da lista de móveis (Construcoes.moveisEm): a chave dos recipientes, que está nos saves, não muda.
var Comodos = (function () {
  var K = Malhas.kit, COR = Malhas.CORES, cl = K.cl, folha = K.folha, cil = K.cil, acaso = K.acaso;
  var PANOS = [0xa07a4e, 0x5a7488, 0x9a5c4c, 0xa89d80], TAPETES = [[0x7a4438, 0xa99a78, 0x4b4034], [0x4f6470, 0xb0a78c, 0x7a4438], [0x6a6a4c, 0x8a5a4c, 0xb0a78c]];
  var AZULEJOS = [0xb4bdb8, 0xb9b39c, 0xa3b4ba];
  K.feitoDe(10, PANOS.concat(0x4f6470, 0x7a4438, 0x6a6a4c, 0xa99a78, 0xb0a78c)); K.feitoDe(4.5, AZULEJOS); K.feitoDe(8.5, [0x8b9a90, 0xb7b7a6]);
  var LISO = { tom: 0.03, escala: 0.6, oc: 0.04, forca: 0 }, MANSO = { tom: 0.1, escala: 0.4, oc: 0.14, forca: 0.5 };
  function por(id, n, fazer, acab) { K.registrar(id, n, fazer, acab); Construcoes.movel(id, null, true); }

  // Cortina (costas em −Z, origem no piso, no meio da janela de 1 m): varão e dois panos franzidos. v = cor + 4 × jeito:
  // 0 as duas abertas, 1 uma arrancada do varão, 2 uma puxada até o meio.
  por('cortina', 12, function (o, v) {
    var c = PANOS[v % 4], j = v >> 2, s, i, Y = j === 1 ? 2.21 : 2.24;
    cl(o, -0.8, 2.25, 0.06, 0.8, 2.275, 0.085, 0x4a3522, 4 + 8 + 16);
    for (s = -1; s <= 1; s += 2) {
      var cai = j === 1 && s > 0, larg = j === 2 && s < 0 ? 0.6 : 0.26, n = j === 2 && s < 0 ? 3 : 2, x0 = s * 0.76;
      for (i = 0; i < n; i++) {
        var a = x0 - s * larg * i / n, b = x0 - s * larg * (i + 1) / n, za = i % 2 ? 0.105 : 0.045, zb = i % 2 ? 0.045 : 0.105, ya = 0.72 + acaso(v * 5 + i) * 0.05, yb = 0.72 + acaso(v * 5 + i + 1) * 0.05, ta = cai ? 2.24 - i * 0.16 : Y, tb = cai ? 2.24 - (i + 1) * 0.16 : Y;
        K.folhaDupla(o, [a, ya, za + 0.01, b, yb, zb + 0.01, b, tb, zb * 0.8 + 0.015, a, ta, za * 0.8 + 0.015], c, 0, 0, 1);
      }
    }
  }, MANSO);
  // Tapete de 1,9 × 1,3 m, rente ao piso, com a ponta dobrada numa das variações.
  por('tapete', 6, function (o, v) {
    var C = TAPETES[v % 3], y = 0.006, d = v > 2, i, s;
    folha(o, [-0.95, y, -0.65, 0.95, y, -0.65, 0.95, y, d ? 0.3 : 0.65, d ? 0.6 : 0.95, y, 0.65, -0.95, y, 0.65], C[0], 0, 1, 0);
    for (s = -1; s <= 1; s += 2) folha(o, [-0.84, y + 0.002, s * 0.5 - 0.045, d ? 0.7 : 0.84, y + 0.002, s * 0.5 - 0.045, d ? 0.6 : 0.84, y + 0.002, s * 0.5 + 0.045, -0.84, y + 0.002, s * 0.5 + 0.045], C[1], 0, 1, 0);
    for (i = 0; i < 3; i++) folha(o, [-0.5 + i * 0.5 - 0.17, y + 0.002, 0, -0.5 + i * 0.5, y + 0.002, -0.24, -0.5 + i * 0.5 + 0.17, y + 0.002, 0, -0.5 + i * 0.5, y + 0.002, 0.24], C[i % 2 ? 2 : 1], 0, 1, 0);
    if (d) folha(o, [0.95, y + 0.004, 0.3, 0.6, y + 0.004, 0.65, 0.62, y + 0.05, 0.33], C[2], 0, 1, 0);
  }, { tom: 0.16, escala: 0.5 });
  // Lâmpada no fio (origem no forro): 0 nua, 1 com o prato esmaltado, 2 só o bocal.
  por('lampada-no-fio', 3, function (o, v) {
    cil(o, 0, -0.52, 0, 0.007, 0.007, 0.52, 3, COR.preto, 'y', 0); cil(o, 0, -0.58, 0, 0.022, 0.018, 0.07, 4, COR.preto, 'y', v === 2 ? 1 : 0);
    if (v === 1) for (var i = 0; i < 7; i++) { var a = i * Math.PI / 3.5, b = a + Math.PI / 3.5, m = a + Math.PI / 7; K.folhaDupla(o, [Math.cos(a) * 0.17, -0.62, Math.sin(a) * 0.17, Math.cos(b) * 0.17, -0.62, Math.sin(b) * 0.17, 0, -0.52, 0], 0x8b9a90, Math.cos(m) * 0.5, 0.86, Math.sin(m) * 0.5); }
    if (v < 2) cil(o, 0, -0.67, 0, 0.026, 0.036, 0.05, 5, 0xc9c3a8, 'y', 1), cil(o, 0, -0.62, 0, 0.036, 0.018, 0.045, 5, 0xc9c3a8, 'y', 0);
  }, LISO);
  // Azulejo de 2 m de parede (costas em −Z, a partir da ponta): v % 3 = cor; de 3 em diante, baixo, para debaixo da janela.
  por('azulejo-da-cozinha', 9, function (o, v) {
    var h = v > 2 && v < 6 ? 0.92 : 1.5, c = AZULEJOS[v % 3], i, P = v > 5 ? [[-1, -0.53], [0.53, 1]] : [[-1, 1]]; // de 6 em diante: os dois lados de uma porta
    for (i = 0; i < P.length; i++) {
      folha(o, [P[i][0], 0.12, 0.024, P[i][1], 0.12, 0.024, P[i][1], h, 0.024, P[i][0], h, 0.024], c, 0, 0, 1);
      folha(o, [P[i][0], h, 0.024, P[i][1], h, 0.024, P[i][1], h + 0.03, 0.002, P[i][0], h + 0.03, 0.002], [0x6a8086, 0x7d6a4c, 0x59707c][v % 3], 0, 0.6, 1);
    }
  }, LISO);
  // O que o vento trouxe: folhas secas e caco de reboco.
  por('cisco', 3, function (o, v) {
    for (var i = 0; i < 6; i++) {
      var k = i * 7 + v * 31, x = (acaso(k) - 0.5) * 1.3, z = acaso(k + 1) * acaso(k + 2) * 1.1, a = acaso(k + 3) * 6.3, r = 0.035 + acaso(k + 4) * 0.04, c = Math.cos(a) * r, s = Math.sin(a) * r, y = 0.01 + acaso(k + 5) * 0.02;
      folha(o, [x - c * 1.5, 0.008, z - s * 1.5, x + s * 0.7, y, z - c * 0.7, x + c * 1.5, 0.009, z + s * 1.5, x - s * 0.7, y, z + c * 0.7], [0x7a5a34, 0x8a6a3c, 0x6b5a3a, 0x8f8874][i % 4], 0, 1, 0);
    }
  }, LISO);

  var LAR = { 'casa-terrea': 1, casa: 1, sobrado: 1, 'fazenda-casa': 1, 'casa-colada': 1, 'sobrado-colado': 1 }, MESA = { mesa: 1, 'mesa-simples': 1 }, SOFA = { sofa: 1, 'sofa-velho': 1 }, FRENTE = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  var ALTO = { armario: 1, 'guarda-roupa': 1, geladeira: 1, refrigerador: 1, estante: 1, prateleira: 1, 'armario-aco': 1, beliche: 1 };
  /** O que se põe a mais no prédio `p`, cuja lista de móveis é M: mais móveis, no mesmo formato. */
  var FEITOS = window.__PULSY_TEST__ ? Object.create(null) : null;
  function enfeites(p, M) {
    var OF = Construcoes.oficina, A = p.A, L = [], a, i, j, k;
    if (A.hall || !A.plantas || A.igreja || A.alas) return L; // os prédios de salas grandes já estão no teto de triângulos
    var luz = OF.iluminar(p), nx = A.nx, nz = A.nz;
    for (a = 0; a < A.plantas.length && a < 3; a++) {
      var lar = LAR[p.arq] || (A.lar && a > 0), pl = A.plantas[a], An = luz.andares[a], sala = An.sala, cozinha = Object.create(null), tapete = Object.create(null), cor = Math.floor(OF.acaso(p.i, a, 61) * 4);
      var aqui = M.filter(function (m) { return (m[4] || 0) === a; });
      var naSala = function (x, z) { return x > 0.1 && z > 0.1 && x < nx * 2 - 0.1 && z < nz * 2 - 0.1 ? sala[Math.floor(z / 2) * nx + Math.floor(x / 2)] : -1; };
      var livre = function (x, z, r, so) { return !aqui.some(function (m) { return (!so || so[m[0]]) && Math.abs(m[1] - x) < r && Math.abs(m[2] - z) < r; }); };
      if (lar) aqui.forEach(function (m) {
        if (m[0] === 'fogao') cozinha[naSala(m[1], m[2])] = 1;
        var f = SOFA[m[0]] ? 1.05 : MESA[m[0]] ? 0 : -1; if (f < 0) return;
        var x = m[1] + FRENTE[m[3] & 3][0] * f, z = m[2] + FRENTE[m[3] & 3][1] * f, s = naSala(m[1], m[2]), q = f && m[3] & 1 ? 1 : 0, hx = q ? 0.72 : 1.02, hz = q ? 1.02 : 0.72;
        if (s < 0 || tapete[s] || [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]].some(function (c) { return naSala(x + c[0], z + c[1]) !== s; })) return;
        tapete[s] = 1; if (OF.acaso(p.i, s + a * 9, 62) < 0.8) L.push(['tapete', x, z, q, a, { v: Math.floor(OF.acaso(p.i, s, 63) * 6) % 6, g: (OF.acaso(p.i, s, 64) - 0.5) * 0.24 }]);
      });
      // as arestas de fora: [aresta, x e z do meio, quartos (para dentro)]
      var B = []; for (i = 0; i < nx; i++) B.push([OF.arestaX(pl, i, 0), i * 2 + 1, 0, 0, i * 2, 0, false], [OF.arestaX(pl, i, nz), i * 2 + 1, nz * 2, 2, i * 2, nz * 2, false]);
      for (j = 0; j < nz; j++) B.push([OF.arestaZ(pl, 0, j), 0, j * 2 + 1, 1, 0, j * 2, true], [OF.arestaZ(pl, nx, j), nx * 2, j * 2 + 1, 3, nx * 2, j * 2, true]);
      B.forEach(function (b, n) {
        var d = FRENTE[b[3]], x = b[1] + d[0] * 0.104, z = b[2] + d[1] * 0.104, s = naSala(b[1] + d[0] * 0.5, b[2] + d[1] * 0.5), q = OF.acaso(p.i + n * 3, a + 5, 65);
        if (cozinha[s] && '#JP'.indexOf(b[0]) >= 0) L.push(['azulejo-da-cozinha', x, z, b[3], a, { v: (cor % 3) + (b[0] === 'J' ? 3 : b[0] === 'P' ? 6 : 0), g: 0 }]);
        if (b[0] !== 'J') return;
        if (lar && !OF.tampada(p, a, b[4], b[5], b[6]) && q < 0.78 && livre(b[1], b[2], 0.95, ALTO)) L.push(['cortina', x, z, b[3], a, { v: (cor + s) % 4 + (q < 0.12 ? 4 : q < 0.3 ? 8 : 0), g: 0 }]);
        if (!A.colado && OF.acaso(p.i + n, a + 2, 66) < (lar ? 0.45 : 0.6)) L.push(['cisco', b[1] + d[0] * 0.35, b[2] + d[1] * 0.35, b[3], a, { v: n % 3, g: 0 }]);
      });
      if (lar) for (k = 0; k < An.S.length; k++) { // paredes de dentro da cozinha, e a lâmpada no meio de cada cômodo
        var S = An.S[k], cx = (S.x0 + S.x1) / 2, cz = (S.z0 + S.z1) / 2, ci = Math.floor(cx / 2 - 0.01), cj = Math.floor(cz / 2 - 0.01), vao = false;
        if (cozinha[k]) for (i = 0; i <= nx; i++) for (j = 0; j <= nz; j++) {
          var tx = i < nx && j > 0 && j < nz ? OF.arestaX(pl, i, j) : ' ', tz = j < nz && i > 0 && i < nx ? OF.arestaZ(pl, i, j) : ' ', X2 = i * 2, Z2 = j * 2, u;
          for (u = -1; u <= 1; u += 2) {
            if ((tx === '#' || tx === 'P' || tx === 'V') && naSala(X2 + 1, Z2 + u * 0.5) === k) L.push(['azulejo-da-cozinha', X2 + 1, Z2 + u * 0.104, u > 0 ? 0 : 2, a, { v: cor % 3 + (tx === '#' ? 0 : 6), g: 0 }]);
            if ((tz === '#' || tz === 'P' || tz === 'V') && naSala(X2 + u * 0.5, Z2 + 1) === k) L.push(['azulejo-da-cozinha', X2 + u * 0.104, Z2 + 1, u > 0 ? 1 : 3, a, { v: cor % 3 + (tz === '#' ? 0 : 6), g: 0 }]);
          }
        }
        if (S.area < (A.colado ? 13 : 8) || sala[cj * nx + ci] !== k) continue;
        if (A.escada && !a && ci === A.escada[0]) vao = true;
        (A.escadas || []).forEach(function (e) { if (e.de === a && Math.abs(e.i - ci) < 2 && Math.abs(e.j - cj) < 2) vao = true; });
        if (!vao && !aqui.some(function (m) { return (m[0] === 'luminaria' || m[0] === 'ventilador') && Math.abs(m[1] - cx) + Math.abs(m[2] - cz) < 2; })) L.push(['lampada-no-fio', cx + (ci * 2 + 1 === cx ? 0.3 : 0), cz, 0, a, { y: 2.86, v: [0, 1, 1, 2][Math.floor(OF.acaso(p.i, k, 67) * 4) % 4], g: 0 }]);
      }
    }
    if (FEITOS) FEITOS[p.id] = [M, L, p.arq];
    return L;
  }
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.comodos = {
    feitos: FEITOS, // id do prédio → [móveis, o que os cômodos puseram a mais]
    malha: function (id, v) { return Malhas.objeto(id, v); }, cena: function () { return Palco.cena; }
  };
  return { enfeites: enfeites };
})();
