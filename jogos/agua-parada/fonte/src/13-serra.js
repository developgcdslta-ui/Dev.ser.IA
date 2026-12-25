// Serra do Corisco (capítulo 6) · o RELEVO das duas obras grandes: o vale que a barragem fecha e o morro que a mina fura.
// Só contas, sem malha: é chamada DENTRO de Mundo.altura. A barragem é desenhada em 89-represa.js, com a galeria.
//
//   Serra.bruto(x, z, y)          o relevo cru com o vale, as ombreiras e o pátio da mina: estrada e rio já nascem nele
//   Serra.relevo(x, z, y, malha)  por último: a crista (pista a 52 m) e o piso da galeria. `malha` = o que se desenha por baixo
//   Serra.represa(x, z)           quanto somar à distância da beira do lago: ele encosta na barragem e não passa dela
//   Serra.coberto, .encoberto, .dentro, .caixa, .ocupa, .topo   o mesmo que 87-tunel.js responde, para a galeria
var Serra = (function () {
  var LAGO = 49.93, CR = 52.05, X0 = -180, X1 = 20, ZC = -880, MEIA = 4, PE = 27;   // a crista vai de X0 a X1; PE = o pátio da casa de força
  // A Galeria 9: a boca olha para o sul. Corredor de ZB a ZC9, câmara daí até ZF; tudo em múltiplos de 4, como a malha do chão.
  var MX = -620, ZB = -656, ZCAM = -708, ZF = -728, LADO = 2.3, LARGA = 7, PATIO = 10.7, AGUA = 9.0, ALTO = 3.1, ALTA = 5.4;
  var FIXO = { 'n-represa-oeste': 52, 'n-forca': PE, 'n-desvio-forca': 31, 'n-mina': PATIO, 'n-torre': 25.5 };             // nós de estrada com altura certa
  function passa(a, b, v) { v = limitar((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function linha(L, v) { for (var i = 1; i < L.length; i++) if (v < L[i][0] || i === L.length - 1) { var a = L[i - 1], b = L[i]; return a[1] + (b[1] - a[1]) * limitar((v - a[0]) / (b[0] - a[0]), 0, 1); } return 0; }
  function longe(x, z, x0, x1, z0, z1) { var dx = Math.max(x0 - x, x - x1, 0), dz = Math.max(z0 - z, z - z1, 0); return Math.sqrt(dx * dx + dz * dz); }

  var PISO = [[-868, 26.4], [-846, 25], [-800, 20.6], [-760, 15.6], [-700, 9]], OESTE = [[-828, -138], [-804, -98], [-760, -86]], LESTE = [[-868, -50], [-800, -56], [-740, -58]];
  var LADEIRA = [[0, 8.6], [20, 6.8], [35, 6.4], [48, 6.8], [62, 7.7], [80, 9], [100, 10], [128, 10.7]], DESCIDA = [[0, 32.5], [18, 37], [34, 37.8], [100, PE], [115, PE]];
  /** Um corredor de A a B: devolve o quanto se andou nele (s) e a distância ao eixo (d). */
  function corre(x, z, ax, az, bx, bz, o) { var ux = bx - ax, uz = bz - az, L = Math.sqrt(ux * ux + uz * uz); ux /= L; uz /= L; o.s = limitar((x - ax) * ux + (z - az) * uz, 0, L); x -= ax + ux * o.s; z -= az + uz * o.s; o.d = Math.sqrt(x * x + z * z); return o; }
  var CO = { s: 0, d: 0 };
  function bruto(x, z, y) {
    if (x < -480 && x > -640 && z < -530 && z > -660 && corre(x, z, -520, -560, -620, -640, CO).d < 40) // a ladeira da vila dos mineiros: a encosta foi aplainada para as casas
      y += (linha(LADEIRA, CO.s) - y) * (1 - passa(23, 40, CO.d)) * passa(4, 22, CO.s) * (1 - passa(104, 124, CO.s));
    if (z > -590) { var t = Math.sqrt((x + 392) * (x + 392) + (z + 528) * (z + 528)); return t < 60 ? Math.max(y, 27 - 0.42 * Math.max(0, t - 15)) : y; } // o morro da torre de rádio
    if (z < -790 && z > -915 && x > -245 && x < 90) { // as ombreiras: dois ombros de terra na altura da crista
      y = Math.max(y, 52 - 0.9 * longe(x, z, -216, -170, -892, -858), 52 - 0.8 * longe(x, z, 22, 52, -896, -862));
    }
    if (z > -886 && z < -700 && x > -200 && x < 30) { // o vale: fundo chato com o pátio a oeste, paredes de pedra, saída aos poucos para o sul
      var f = linha(PISO, z), o = linha(OESTE, z), l = linha(LESTE, z), d = Math.max(o - x, 0) * 0.95 + Math.max(x - l, 0) * 0.72;
      f += Math.max(0, PE - f) * (1 - passa(-98, -91, x)) * (1 - passa(-826, -819, z)); // em rampa: degrau seco não cabe na malha de 4 m, e o capim ficava no ar
      d += d > 1 ? Math.sin(x * 0.31 + z * 0.17) * 0.9 + Math.sin(z * 0.23 - x * 0.11) * 0.8 : 0;
      f += d + (1 - passa(-884, -876, z)) * 60 + passa(-770, -716, z) * 40;
      if (f < y) y = f;
    }
    if (x > -240 && x < -90 && z < -716 && z > -860 && corre(x, z, -202, -746, -122, -828, CO).d < 44) { // o corte da estrada da casa de força, e o aterro com que ela sai da outra
      var hd = linha(DESCIDA, CO.s); y = Math.min(y, hd + Math.max(0, CO.d - 5.5) * 0.85 + (1 - passa(0, 16, CO.s)) * 6);
      if (y < hd) y += (hd - y) * (1 - passa(7, 20, CO.d)) * passa(4, 16, CO.s) * (1 - passa(36, 60, CO.s));
    }
    if (x > -668 && x < -572 && z > -700 && z < -612) { // o pátio da mina e o corte por cima da boca
      var p = 1 - passa(0, 16, longe(x, z, -646, -596, ZB, -630)); y += (PATIO - y) * p;
      var dx = Math.abs(x - MX), h = PATIO + 6.6 * passa(ZB, ZB - 4.4, z) + Math.max(0, ZB - 4 - z) * 0.17 + Math.sin(x * 0.8) * 0.4 * passa(3, 7, dx);
      if (z < ZB + 0.01) y = Math.max(y, y + (h - y) * (1 - passa(12, 32, dx)));
    }
    return y;
  }
  function represa(x, z) { // negativo: o lago avança até a parede; positivo: aqui embaixo não há lago
    var v = 0; if (z < -874 && z > -930) v = -21 * passa(X0 - 2, X0 + 12, x) * (1 - passa(X1 - 12, X1 + 2, x));
    return v * (1 - passa(-884, -878, z)) + 90 * passa(-884, -876, z) * passa(-200, -176, x) * (1 - passa(22, 62, x));
  }

  // ── a galeria ─────────────────────────────────────────────────────────────────────────────────
  function piso(z) { return PATIO + 0.02 - limitar((ZB - z) / (ZB - ZCAM), 0, 1) * 1.8 - passa(ZCAM, ZCAM - 5, z) * 0.55; }
  function meia(z) { return z < ZCAM ? LARGA : LADO; }
  function teto(z) { return piso(z) + (z < ZCAM ? ALTA : ALTO); }
  function noVao(x, z, m) { return z <= ZB && z >= ZF - m && Math.abs(x - MX) <= meia(z - m) + m; }
  function naCrista(x, z) { return z < -875.9 && z > -884.1 && x > X0 && x < X1; }
  function relevo(x, z, y, malha) {
    if (malha) return y;
    if (naCrista(x, z)) return CR;
    return x < -600 && noVao(x, z, 0.35) ? piso(z) : y;
  }
  function perto(x, z) { return x < -560 && x > -680 && z < -610 && z > -790; }
  function claridade(z) { return Math.exp((z - ZB) * 0.1); }
  function dentro(x, z) { return noVao(x, z, 0.2) ? 1 - claridade(z) : 0; }
  function coberto(x, y, z) { return noVao(x, z, 0.2) && y < teto(z) + 0.4; }
  function encoberto(x, y, z) { return noVao(x, z, 0.35) && y > teto(z) + 1; }
  /** A água da câmara: a fonte. Seca (null) para quem anda em cima do morro. */
  function agua(x, z) { return z < -700 && z > ZF && noVao(x, z, 0) && piso(z) < AGUA ? AGUA : null; }
  function caixa(x, z, q) { // onde a chuva não cai: a câmara ou o corredor, o que estiver mais perto
    if (!perto(x, z)) return false;
    var c = z < ZCAM + 6; q[0] = MX; q[1] = c ? (ZCAM + ZF) / 2 : (ZB + ZCAM) / 2; q[2] = c ? LARGA : LADO; q[3] = c ? (ZCAM - ZF) / 2 : (ZB - ZCAM) / 2; q[4] = 1; q[5] = 0; q[6] = teto(z) + 0.6; return true;
  }
  /** Mato, árvore e pedra não nascem na boca da mina, na crista nem no pé da barragem. */
  function ocupa(x, z, m) {
    m = m || 0;
    if (perto(x, z)) return longe(x, z, -646, -596, ZB - 1, -632) <= m || (z < ZB && z > ZB - 7 && Math.abs(x - MX) < 7 + m);
    return z < -858 + m && z > -888 - m && x > X0 - 8 - m && x < X1 + 6 + m;
  }
  function ingreme(x, z) { // parede do vale e encosta da mina: roda não sobe
    if (perto(x, z)) return z < ZB - 0.5 && z > ZB - 9 && Math.abs(x - MX) < 26 ? 4 : 0;
    return 0;
  }
  // A fileira de células da boca tem o degrau do corte no meio do vão: sai da malha, e o portal ocupa o lugar.
  var furado = null;
  function furar(cx, cz, I) {
    if (cx !== -10 || cz !== -11) return I;
    if (furado) return furado;
    var L = [], i, j, k; for (j = 0; j < 16; j++) for (i = 0; i < 16; i++) { if (Math.abs(cx * 64 + i * 4 + 2 - MX) < 4 && cz * 64 + j * 4 + 2 < ZB && cz * 64 + j * 4 + 2 > ZB - 4) continue; for (k = 0; k < 6; k++) L.push(I[(j * 16 + i) * 6 + k]); }
    return (furado = new I.constructor(L));
  }

  return {
    LAGO: LAGO, CRISTA: CR, X0: X0, X1: X1, ZC: ZC, MEIA: MEIA, PE: PE, FIXO: FIXO, bruto: bruto, relevo: relevo, represa: represa,
    mina: { X: MX, ZB: ZB, ZCAM: ZCAM, ZF: ZF, LADO: LADO, LARGA: LARGA, PATIO: PATIO, AGUA: AGUA, ALTO: ALTO, ALTA: ALTA }, piso: piso, teto: teto, meia: meia,
    perto: perto, claridade: claridade, dentro: dentro, coberto: coberto, encoberto: encoberto, agua: agua, caixa: caixa, ocupa: ocupa, ingreme: ingreme, furar: furar, noVao: noVao, naCrista: naCrista, passa: passa,
  };
})();
