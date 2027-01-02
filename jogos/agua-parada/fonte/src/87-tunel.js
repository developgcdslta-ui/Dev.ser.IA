// O Morro do Mirante e o túnel que o atravessa, na saída norte da cidade.
//
// O RELEVO é um campo de alturas: uma só por ponto. O morro entra em `Mundo.chao` DEPOIS da estrada e do rio, como uma altura
// a mais tirada de uma grade de 4 m (a da malha do chão, com a mesma diagonal: o que se pisa é o que se vê). Onde a galeria
// passa há duas superfícies: `Mundo.terreno` (malha, mato) é o alto do morro; `Mundo.altura` (pés, rodas, balas) é a pista lá
// embaixo, e o alto vira uma fila de caixas em rampa, a tampa, que é também o teto de quem está dentro.
//
//   Tunel.relevo(x, z, y, malha)   a altura com o morro
//   Tunel.dentro(x, z)             0 fora ou na boca, até 1 no meio: o quanto a galeria escurece ali
//   Tunel.coberto(x, y, z)         debaixo da abóbada (chuva, lanterna, câmera)
//   Tunel.topo(x, z)               o alto do morro, por cima da galeria (mato, árvore)
//   Tunel.encoberto(x, y, z)       em cima da tampa, e não na pista
//   Tunel.furar(cx, cz, indices)   os índices do pedaço de chão sem as células das duas bocas
//   Tunel.portao(v)                quanto a boca sul está aberta (0..1): a claridade entra por ela
var Tunel = (function () {
  'use strict';
  var X = 480, ZS = -144, ZN = -220;            // eixo, boca sul, boca norte
  var LADO = 4.5, PE = 3, FLECHA = 2.6, CALCADA = 0.5; // meia largura, pé-direito, flecha da abóbada, rodapé de serviço
  var MIRANTE = { z: -168.5, fundo: -177, y: 0 };
  var FUNDO = 4.6, ALTO = 9.1, BLOCO = 9;       // portal: fundo, altura e meia largura do bloco
  var X0 = -80, Z0 = -224, CEL = 4, NX = 277, NZ = 22, X1 = X0 + (NX - 1) * CEL, Z1 = Z0 + (NZ - 1) * CEL;
  var H = null, T = { malha: null, aberto: 0, plano: false }, U = { value: Palco.tunel };

  // ── o morro ────────────────────────────────────────────────────────────────────────────────
  // Corte da encosta ao lado da estrada, de norte (−224) a sul (−140): paredão nas bocas, manso em cima.
  var PERFIL = [0, 0, 8.4, 10.8, 12.9, 14.9, 16.7, 18.2, 19.3, 20, 20.3, 20.2, 19.9, 19.3, 18.4, 17.2, 15.8, 14, 11.6, 8.6, 0, 0];
  function passa(a, b, v) { var t = limitar((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function morro(x, k) {
    var z = Z0 + k * CEL, d = Math.abs(x - X), S = Math.sin, C = Math.cos;
    // a crista: uns 15 a 24 m, com selas e esporões; o pé vai e vem para a encosta não ser uma rampa de régua
    var alto = 18.5 + S(x * 0.0175 + 1.1) * 3 + S(x * 0.041 + 0.4) * 2 + S(x * 0.0067) * 1.6;
    var esp = S(x * 0.071 + 2) * 0.5 + S(x * 0.133 + z * 0.02) * 0.3 + S(x * 0.031 - 1) * 0.35;
    var ls = 30 + esp * 9, ln = 29 - S(x * 0.063) * 7 - S(x * 0.117 + 2) * 4, s = Z1 - 0.5 + Math.min(0, esp) * 4 - z, n = z - Z0 - 0.5;
    var a = limitar(s / ls, 0, 1), b = limitar(n / ln, 0, 1);
    a = a * (1.75 - 0.75 * a); b = b * (1.75 - 0.75 * b);               // sobe logo do pé e arredonda em cima
    var fora = alto * a * b * (1 + 0.07 * S(x * 0.19 + z * 0.13) + 0.06 * C(x * 0.11 - z * 0.23)) + (a * b > 0.02 && a * b < 0.98 ? S(x * 0.9 + z * 1.7) * 0.5 : 0);
    var p = PERFIL[k], g = passa(10, 17, d) * (1 - passa(26, 48, d)); // os paredões dos dois lados da boca
    if (p > 0 && d > 9) p += g * (4.6 + S(x * 0.9) * 1.5 + S(x * 2.3 + z) * 0.6) * (1 - passa(ZS - 24, ZS - 40, z) * (1 - passa(ZN + 40, ZN + 24, z)));
    if (z === ZS && d > 11) p = 1.1 + S(x * 0.7) * 0.9 + g * 1.2; else if (z === ZN && d > 11) p = 1 + S(x * 0.8 + 1) * 0.8;
    var m = passa(18, 62, d); p += (fora - p) * m;
    return k === 0 || k === NZ - 1 ? 0 : Math.max(0, p) * passa(X0 + 4, X0 + 74, x);   // a leste vai até o fim do mapa; a oeste morre antes do rio
  }
  function preparar() { H = new Float32Array(NX * NZ); for (var k = 0; k < NZ; k++) for (var i = 0; i < NX; i++) H[k * NX + i] = morro(X0 + i * CEL, k); }
  function noCorredor(x, z) { return x > X - 5 && x < X + 5 && z <= ZS && z >= ZN; }
  function relevo(x, z, y, malha) {
    if (z >= Z1 || z <= Z0 || x <= X0) return y;
    if (!malha && noCorredor(x, z)) return y;
    if (!H) preparar(); if (T.plano) return y;
    var u = Math.min((x - X0) / CEL, NX - 1.001), v = (z - Z0) / CEL, i = Math.floor(u), k = Math.floor(v), o = k * NX + i; u -= i; v -= k;
    if (u + v < 1) { var h = H[o]; return y + h + (H[o + 1] - h) * u + (H[o + NX] - h) * v; }
    var q = H[o + NX + 1]; return y + q + (H[o + NX] - q) * (1 - u) + (H[o + 1] - q) * (1 - v);
  }
  function topo(x, z) { return Mundo.terreno(x, z); }
  function pista(z) { return Mundo.altura(X, z > ZS ? ZS : z < ZN ? ZN : z); }

  // As duas fileiras de células das bocas têm um degrau de 8 m no meio da pista: saem da malha, e o portal ocupa o lugar.
  var furados = {};
  function furar(cx, cz, I) {
    if (cx !== 7 || (cz !== -3 && cz !== -4)) return I;
    if (furados[cz]) return furados[cz];
    var L = [], i, j, k, x, z; // seis índices por célula, linha a linha
    for (j = 0; j < 16; j++) for (i = 0; i < 16; i++) { x = cx * 64 + i * CEL + 2; z = cz * 64 + j * CEL + 2; if (Math.abs(x - X) < 8 && ((z < ZS && z > ZS - CEL) || (z > ZN && z < ZN + CEL))) continue; for (k = 0; k < 6; k++) L.push(I[(j * 16 + i) * 6 + k]); }
    return (furados[cz] = new I.constructor(L));
  }

  // ── quem está onde ─────────────────────────────────────────────────────────────────────────
  function claridade(z) { return Math.min(1, U.value[4] * Math.exp((z - ZS) * 0.1) + U.value[5] * Math.exp((ZN - z) * 0.1)); }
  function dentro(x, z) { return Math.abs(x - X) < LADO + 0.2 && z < ZS && z > ZN ? 1 - claridade(z) : 0; }
  function coberto(x, y, z) { return Math.abs(x - X) < LADO + 0.2 && z < ZS && z > ZN && y < pista(z) + PE + FLECHA; }
  function encoberto(x, y, z) { return noCorredor(x, z) && y > pista(z) + 6; }
  /** Perto do túnel, a caixa em que a chuva não cai é a galeria: [x, z, meia largura, meio fundo, cos, sen, teto]. */
  function caixaDaChuva(x, z, q) {
    if (Math.abs(x - X) > 40 || z > ZS + 40 || z < ZN - 40) return false;
    q[0] = X; q[1] = (ZS + ZN) / 2; q[2] = LADO; q[3] = (ZS - ZN) / 2; q[4] = 1; q[5] = 0; q[6] = pista(z) + PE + FLECHA; return true;
  }
  /** Há parede, portal ou galeria aqui? Mato, árvore e pedra do terreno não nascem ali. No alto da tampa, nascem. */
  function ocupa(x, z, m) {
    var d = Math.abs(x - X); m = m || 0;
    if (z > ZS + 6 + m || z < ZN - 6 - m || d > 40) return false;
    if (z > ZS - FUNDO - m || z < ZN + FUNDO + m) return d < BLOCO + 6 + m;
    return d < 7 + m && z > MIRANTE.fundo - 2 - m && z < MIRANTE.z + 2 + m;
  }
  function doMorro(x, z) { return z < ZS - FUNDO && z > ZN + FUNDO && Math.abs(x - X) < 30; }

  /** Encosta que veículo não sobe: do pé do morro para dentro, e a beira do rio, tomada de pedra. */
  function ingreme(x, z) {
    if (z < -600) return Serra.ingreme(x, z);
    if (z > -141 || z < -223 || x < -112) return 0;
    if (x < -40) return Math.max(0, 6 - Math.abs(z + 180));
    return Math.abs(x - X) > BLOCO - 0.5 ? Math.max(0, relevo(x, z, 0, true) - 2.4) : 0;
  }

  // ── colisão: parede, ombro da abóbada, tampa e portais ─────────────────────────────────────
  function colidir() {
    var z, s, i, a, b, y; function caixa(x0, x1, y0, y1, z0, z1, sobe, tipo) { Colisao.inserirCaixa({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, lx: (x1 - x0) / 2, lz: (z1 - z0) / 2, y: y0, altura: y1 - y0, sobe: sobe || 0, rumo: 0, tipo: tipo || 'pedra' }); }
    for (z = ZN; z < ZS; z += CEL) {
      a = pista(z); b = pista(z + CEL); y = Math.max(a, b);
      for (s = -1; s <= 1; s += 2) { caixa(s > 0 ? X + LADO : X - LADO - 1.6, s > 0 ? X + LADO + 1.6 : X - LADO, y - 1.5, y + 6, z, z + CEL); caixa(s > 0 ? X + 3.3 : X - LADO, s > 0 ? X + LADO : X - 3.3, y + 4.3, y + 6, z, z + CEL); }
      if (z >= ZN + CEL && z < ZS - CEL) { // a tampa: rampa de 4 m, com o fundo na abóbada
        a = topo(X, z); b = topo(X, z + CEL); y += PE + FLECHA - 0.1;
        Colisao.inserirCaixa({ x: X, z: z + CEL / 2, lx: 5.05, lz: CEL / 2, y: y, altura: Math.max(a, b) - y, sobe: Math.abs(a - b), rumo: a > b ? Math.PI : 0, tipo: 'terra' });
      }
    }
    // os portais: blocos maciços, com o vão no meio
    for (i = 0; i < 2; i++) {
      var zf = i ? ZN : ZS, zi = i ? ZN + FUNDO : ZS - FUNDO; y = pista(zf); a = Math.min(zf, zi); b = Math.max(zf, zi);
      caixa(X - BLOCO, X - LADO, y - 2, y + ALTO, a, b); caixa(X + LADO, X + BLOCO, y - 2, y + ALTO, a, b); caixa(X - LADO, X + LADO, y + PE + FLECHA - 0.05, y + ALTO, a, b);
    }
    // o mirante: laje, mureta de três lados
    y = MIRANTE.y; caixa(X - 6, X + 6, y - 6, y, MIRANTE.z, MIRANTE.fundo); caixa(X - 6, X + 6, y, y + 0.95, MIRANTE.z - 0.3, MIRANTE.z);
  }

  // ── a obra: galeria, portais e mirante numa malha só ───────────────────────────────────────
  var K, folha, cl, CO = 0x99958a, CE = 0x7f7c73, CL = 0xaaa698, ACO = 0x5f6663, FE = 0x6b4a35, AM = 0xb9952f, ARCO = 10;
  function noArco(i, m) { var t = Math.PI * i / ARCO; return [-(LADO + m) * Math.cos(t), PE + (FLECHA + m) * Math.sin(t)]; }
  function lousa(o, lado, z0, y0) { return lado < 0 ? function (u, v, h) { return [X - LADO + 0.012 + h, y0 + v, z0 - u]; } : function (u, v, h) { return [X + LADO - 0.012 - h, y0 + v, z0 + u]; }; }
  function forro(o) { // paredes, abóbada, rodapés e piso, de 4 em 4 m
    var z, i, s, a, b, q, r;
    function tira(x0, y0, x1, y1, cor, nx, ny) { folha(o, [X + x0, a + y0, z, X + x1, a + y1, z, X + x1, b + y1, z + CEL, X + x0, b + y0, z + CEL], cor, nx, ny, 0); }
    o.variacao = 0.02;
    for (z = ZN; z < ZS; z += CEL) {
      a = pista(z); b = pista(z + CEL);
      for (s = -1; s <= 1; s += 2) { tira(s * LADO, 0.28, s * LADO, 1.35, 0x6f6f66, -s, 0); tira(s * LADO, 1.35, s * LADO, PE, CO, -s, 0); tira(s * (LADO - CALCADA), 0.28, s * LADO, 0.28, 0x8b877b, 0, 1); tira(s * (LADO - CALCADA), -0.05, s * (LADO - CALCADA), 0.28, Math.round(z / 4) % 3 ? 0x77746a : 0x9a8440, -s, 0); }
      for (i = 0; i < ARCO; i++) { q = noArco(i, 0); r = noArco(i + 1, 0); tira(q[0], q[1], r[0], r[1], i > 2 && i < ARCO - 3 ? 0x6d6a61 : 0x86827a, 0, PE - 3 - (q[1] - 1)); }
      tira(-LADO, 0, LADO, 0, 0x4a4a46, 0, 1);
    }
    K.suavizar(o, 0, 0.45);
  }
  function anel(o, z, larg, m, cor, y) { // costela: arco saliente, com metade dos lados do forro e as costas enterradas nele
    var i, k, P = [[-LADO, 0.28]], Q = [[-(LADO - m), 0.28]]; for (i = 0; i <= ARCO; i += 2) { P.push(noArco(i, 0.3)); Q.push(noArco(i, -m)); } P.push([LADO, 0.28]); Q.push([LADO - m, 0.28]);
    for (i = 0; i < P.length - 1; i++) { var p0 = P[i], p1 = P[i + 1], q0 = Q[i], q1 = Q[i + 1], mx = (q0[0] + q1[0]) / 2, my = (q0[1] + q1[1]) / 2;
      folha(o, [X + q0[0], y + q0[1], z, X + q1[0], y + q1[1], z, X + q1[0], y + q1[1], z + larg, X + q0[0], y + q0[1], z + larg], cor, -mx, 2.2 - my, 0);
      for (k = 0; k < 2; k++) folha(o, [X + q0[0], y + q0[1], z + k * larg, X + q1[0], y + q1[1], z + k * larg, X + p1[0], y + p1[1], z + k * larg, X + p0[0], y + p0[1], z + k * larg], cor, 0, 0, k ? 1 : -1); }
  }
  function miolo(o) {
    var z, i, s, y; function em(z) { return pista(z); }
    for (z = -153; z >= -212; z -= 14.5) anel(o, z - 0.25, 0.5, 0.2, 0x8f8b80, em(z));
    for (i = 0; i < 9; i++) for (s = -1; s <= 1; s += 2) { // luminárias mortas, uma ou outra pendurada pelo fio
      z = ZS - 5.5 - i * 8; y = em(z) + 4.62; var solta = K.acaso(i * 3 + s) > 0.8; if (K.acaso(i * 7 + s * 2) > 0.88) continue;
      if (solta) { K.barra(o, X + s * 3.0, y + 0.3, z - 0.55, X + s * 3.0, y - 1.05, z + 0.2, 0.2, 0.1, 0x767a74); K.barra(o, X + s * 3.0, y + 0.3, z + 0.5, X + s * 3.0, y - 1.05, z + 0.2, 0.02, 0.02, 0x222222); }
      else { cl(o, X + s * 3.0 - 0.13, y, z - 0.65, X + s * 3.0 + 0.13, y + 0.16, z + 0.65, 0x767a74, 63 - 4); cl(o, X + s * 3.0 - 0.09, y - 0.03, z - 0.55, X + s * 3.0 + 0.09, y, z + 0.55, 0xa9b0a2, 8); }
    }
    for (z = ZS - 4; z > ZN + 4; z -= 12) { var z2 = Math.max(z - 12, ZN + 4); K.barra(o, X - LADO + 0.1, em(z) + 2.62, z, X - LADO + 0.1, em(z2) + 2.62, z2, 0.16, 0.09, 0x4d524f); }
    // nicho de socorro, hidrante, placas de saída e o que se escreveu no escuro
    [-160, -190].forEach(function (z, i) { var s = i & 1 ? 1 : -1, y = em(z), x = X + s * (LADO - 0.02), P = lousa(o, s, z, y);
      cl(o, Math.min(x, x - s * 0.16), y + 0.95, z - 0.4, Math.max(x, x - s * 0.16), y + 1.85, z + 0.4, 0x8a3527, 63); K.traco(o, P, -0.28, 1.4, 0.28, 1.4, 0.72, 0x2a2523, 0.17, -s, 0, 0);
      K.traco(o, P, -0.75, 2.35, 0.75, 2.35, 0.42, 0x2f5a44, 0.02, -s, 0, 0); K.palavra(o, P, ['SAIDA 14 M', 'SAIDA 31 M'][i], 0, 2.35, 0.19, 0.03, 0xc9ccb8, 0.03, [-s, 0, 0], 0); });
    function fala(z, s, v, alt, g, cor, txt, mao) { K.palavra(o, lousa(o, s, z, em(z)), txt, 0, v, alt, g, cor, 0.004, [-s, 0, 0], mao); }
    fala(-154.5, 1, 1.75, 0.62, 0.085, 0x8c2f24, 'A LUZ ACABOU', 0.16); fala(-170, -1, 1.7, 0.75, 0.11, 0x2f5f8a, 'SIGA O RIO', 0.2); fala(-178, 1, 1.5, 0.34, 0.045, 0xc9c6b6, 'FOMOS AO NORTE', 0.14);
    fala(-194, 1, 1.8, 0.85, 0.13, 0xb9952f, 'SEDE', 0.22);
    for (i = 0; i < 11; i++) K.traco(o, lousa(o, -1, -188.5, em(-188.5)), -1.3 + i * 0.1 + Math.floor(i / 5) * 0.09, 1.25, -1.28 + i * 0.1 + Math.floor(i / 5) * 0.09, 1.5, 0.018, 0xc9c6b6, 0.004, 1, 0, 0);
  }
  // o portal olha para +Z local; `norte` é o de trás, aberto e mais simples
  function portal(o, norte) {
    var nele = o.n.length, i, s, q, r, y = pista(norte ? ZN : ZS), B = BLOCO, topoF = ALTO - 1.15; K.transformar(o, X, y, norte ? ZN : ZS, 0, norte ? Math.PI : 0, 0);
    function f(x0, y0, x1, y1, z, cor) { folha(o, [x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z], cor, 0, 0, 1); }
    o.variacao = 0.015;
    for (s = -1; s <= 1; s += 2) { f(s > 0 ? LADO : -B, 0, s > 0 ? B : -LADO, PE, 0, CO); f(s > 0 ? LADO : -B, PE, s > 0 ? B : -LADO, topoF, 0, CO); folha(o, [s * B, 0, 0, s * B, 0, -FUNDO, s * B, ALTO, -FUNDO, s * B, ALTO, 0], CE, s, 0, 0); }
    for (i = 0; i < ARCO; i++) { q = noArco(i, 0); r = noArco(i + 1, 0); folha(o, [q[0], q[1], 0, r[0], r[1], 0, r[0], topoF, 0, q[0], topoF, 0], CO, 0, 0, 1); }
    // arco de aduelas saliente, com a pedra de fecho
    var L0 = [-LADO + 0.012, 0], M0 = [-(LADO + 0.75), 0], P = [L0], Q = [M0], h = 0.22; for (i = 0; i <= ARCO; i++) { P.push(noArco(i, -0.012)); Q.push(noArco(i, 0.75)); } P.push([LADO - 0.012, 0]); Q.push([LADO + 0.75, 0]);
    for (i = 0; i < P.length - 1; i++) { var a = P[i], b = P[i + 1], c = Q[i + 1], d = Q[i], cor = i % 2 ? CL : 0xb3af9f;
      folha(o, [a[0], a[1], h, b[0], b[1], h, c[0], c[1], h, d[0], d[1], h], cor, 0, 0, 1); folha(o, [c[0], c[1], h, d[0], d[1], h, d[0], d[1], 0, c[0], c[1], 0], CE, c[0] + d[0], c[1] + d[1] - 3, 0);
      folha(o, [a[0], a[1], h, b[0], b[1], h, b[0], b[1], -0.12, a[0], a[1], -0.12], 0x77746a, -a[0] - b[0], 3 - a[1] - b[1], 0); }
    K.perfil(o, [-0.42, PE + FLECHA - 0.12, 0.42, PE + FLECHA - 0.12, 0.6, PE + FLECHA + 1.0, -0.6, PE + FLECHA + 1.0], 0, 0.42, 'z', 0xb3af9f);
    // pilares, cornija, platibanda e a base
    for (s = -1; s <= 1; s += 2) { var x0 = s > 0 ? 6.6 : -7.9, x1 = x0 + 1.3; cl(o, x0, 0, 0, x1, topoF - 0.35, 0.38, CL, 63 - 32); cl(o, x0 - 0.12, topoF - 0.35, 0, x1 + 0.12, topoF, 0.5, 0xb3af9f, 63 - 32); cl(o, x0 - 0.1, 0, 0, x1 + 0.1, 0.55, 0.5, CE, 63 - 32); cl(o, x0 + 0.22, 1.1, 0.38, x1 - 0.22, 5.9, 0.4, CO, 16); }
    cl(o, -B - 0.25, topoF, -0.2, B + 0.25, topoF + 0.3, 0.72, 0xb3af9f, 63 - 32); cl(o, -B - 0.1, topoF + 0.3, -0.35, B + 0.1, ALTO, 0.5, CL, 63); cl(o, -B, topoF + 0.4, -FUNDO, B, ALTO - 0.05, -0.35, CE, 4 + 32);
    // muros de ala, que descem segurando o corte da pedra
    for (s = -1; s <= 1; s += 2) { K.perfil(o, [s * B, 0, s * 16.5, 0, s * 16.5, 2.1, s * 12.6, 3.6, s * B, 7.2], -3.4, 0.05, 'z', CO, CO); K.barra(o, s * (B - 0.1), 7.28, -0.05, s * 12.65, 3.68, -0.05, 0.6, 0.22, CL); K.barra(o, s * 12.55, 3.7, -0.05, s * 16.6, 2.16, -0.05, 0.6, 0.22, CL); for (i = 0; i < 4; i++) f(s * (10 + i * 1.6) - 0.07, 0.8, s * (10 + i * 1.6) + 0.07, 0.94, 0.056, 0x1f1f1d); }
    // o letreiro, em letra de metal; o acento é do U
    var w = 16, alt = 0.92, e = alt / 4, passo = e * 2.9, ini = -(w * passo - e * 0.9) / 2, Pl = function (u, v, z) { return [u, v, z]; }, Nz = [0, 0, 1], yl = 7.0, k;
    for (k = norte ? 1 : 0; k < 2; k++) { var cl2 = k ? 0x3b4644 : 0x67645b, zz = k ? 0.1 : 0.008, dd = k ? 0 : 0.055; K.palavra(o, Pl, 'TUNEL DO MIRANTE', dd, yl - dd, alt, 0.14, cl2, zz, Nz, 0); K.traco(o, Pl, ini + passo + e * 0.8 + dd, yl + e * 2.35 - dd, ini + passo + e * 1.6 + dd, yl + e * 3.05 - dd, 0.12, cl2, zz, 0, 0, 1); }
    // mato que escorre da platibanda
    for (i = 0; i < (norte ? 9 : 17); i++) { // tufos em cima e cipós de folha miúda, mais nas pontas do que no meio do letreiro
      var u = K.acaso(i * 5 + 1) * 2 - 1, zv = 0.78, yv = topoF + 0.3, cm = [0x4d5a2c, 0x5f6b34, 0x79763d, 0x3f4c27][i & 3]; u = (u < 0 ? -1 : 1) * Math.pow(Math.abs(u), 0.55) * (B - 0.2);
      for (k = 0; k < 2; k++) { var la = 0.1 + K.acaso(i * 7 + k) * 0.12, ha = 0.25 + K.acaso(i * 3 + k) * 0.4, dx = (k - 0.5) * 0.35; folha(o, [u + dx - la, ALTO - 0.04, 0.1 + k * 0.2, u + dx + la, ALTO - 0.04, 0.1 + k * 0.2, u + dx + la * 0.4, ALTO + ha, 0.2 + k * 0.2], cm, 0, 0.3, 1); }
      if (i % 5 === 4) continue; var nf = 3 + Math.floor(K.acaso(i * 11 + 2) * K.acaso(i * 3) * 9);
      folha(o, [u - 0.12, ALTO - 0.02, 0.1, u + 0.12, ALTO - 0.02, 0.1, u + 0.16, topoF + 0.28, zv, u - 0.16, topoF + 0.28, zv], cm, 0, 1, 1);
      for (k = 0; k < nf; k++) { var fx = u + (k & 1 ? 1 : -1) * 0.05 + Math.sin(k * 1.3 + i) * 0.05, fy = yv - k * 0.27, fl = 0.15 * (1 - k / nf * 0.45); folha(o, k & 1 ? [fx - fl, fy + 0.06, zv, fx + 0.02, fy - 0.3, zv - 0.03, fx + fl, fy + 0.02, zv + 0.02] : [fx - fl, fy - 0.05, zv, fx, fy - 0.32, zv - 0.03, fx + fl, fy + 0.1, zv + 0.02], cm, 0, 0.3, 1); }
    }
    if (!norte) { // a moldura de aço do portão: ombreiras e o tímpano rebitado por cima das folhas
      for (s = -1; s <= 1; s += 2) cl(o, s > 0 ? 4 : -LADO, 0, -1.02, s > 0 ? LADO : -4, 3.98, -0.72, ACO, 63 - 32);
      cl(o, -4.3, 3.95, -1.05, 4.3, 4.2, -0.68, 0x545b58, 63);
      for (i = 0; i < ARCO; i++) { q = noArco(i, 0); r = noArco(i + 1, 0); if (r[1] < 4.2 && q[1] < 4.2) continue; for (k = 0; k < 2; k++) folha(o, [q[0], 4.18, k ? -0.96 : -0.9, r[0], 4.18, k ? -0.96 : -0.9, r[0], Math.max(4.18, r[1]), k ? -0.96 : -0.9, q[0], Math.max(4.18, q[1]), k ? -0.96 : -0.9], i % 2 ? 0x656c69 : 0x6d7471, 0, 0, k ? -1 : 1); }
      for (i = -3; i <= 3; i++) { var hy = PE + FLECHA * Math.sqrt(1 - (i * 1.05 / LADO) * (i * 1.05 / LADO)); cl(o, i * 1.05 - 0.06, 4.2, -0.9, i * 1.05 + 0.06, hy, -0.8, ACO, 63 - 32 - 8); }
      // placa do desvio, no pilar da direita
      cl(o, 6.72, 2.3, 0.4, 7.78, 3.75, 0.44, 0xb9952f, 63 - 32); cl(o, 6.79, 2.37, 0.44, 7.71, 3.68, 0.445, 0x24251f, 16); K.palavra(o, Pl, 'PARE', 7.25, 3.38, 0.27, 0.045, 0xd8b13a, 0.45, Nz, 0); K.palavra(o, Pl, 'INTERDITADO', 7.25, 2.85, 0.105, 0.018, 0xc9c6b6, 0.45, Nz, 0);
    }
    K.semTransformar(o);
    if (norte) for (i = nele; i < o.n.length; i += 3) if (Math.abs(o.n[i]) > 0.5) { o.c[i] *= 0.42; o.c[i + 1] *= 0.44; o.c[i + 2] *= 0.5; } // o sol vem do sul: o morro faz sombra nesta boca
  }
  // Laje de concreto debruçada sobre a cidade: mureta, banco, luneta de moeda e a placa.
  function mirante(o) {
    var z = MIRANTE.z, zf = MIRANTE.fundo, y = MIRANTE.y, i, s; K.transformar(o, X, y, 0, 0, 0, 0); o.variacao = 0.02;
    cl(o, -6, -6, zf, 6, 0, z, CO, 1 + 2 + 16); cl(o, -6, -0.02, zf, 6, 0, z, 0x8d897d, 4); cl(o, -6.12, -0.42, zf, 6.12, -0.06, z + 0.12, CL, 63 - 4);
    for (i = 0; i < 9; i++) { var x = -5.9 + i * 1.44; cl(o, x, 0, z - 0.28, x + 0.28, 0.82, z, CL, 63 - 8); } cl(o, -6.05, 0.82, z - 0.34, 6.05, 0.98, z + 0.06, 0xb3af9f, 63);
    for (s = -1; s <= 1; s += 2) { for (i = 0; i < 4; i++) { var q = z - 1.5 - i * 1.3; cl(o, s > 0 ? 5.72 : -6, 0, q, s > 0 ? 6 : -5.72, 0.82, q + 0.28, CL, 63 - 8); } cl(o, s > 0 ? 5.66 : -6.05, 0.82, z - 5.5, s > 0 ? 6.05 : -5.66, 0.98, z, 0xb3af9f, 63); }
    cl(o, -4.6, 0, z - 4.3, -4.3, 0.42, z - 3.7, CE, 63 - 8); cl(o, -2.6, 0, z - 4.3, -2.3, 0.42, z - 3.7, CE, 63 - 8); cl(o, -4.9, 0.42, z - 4.35, -2, 0.54, z - 3.65, CL, 63);
    K.cil(o, 1.6, 0, z - 1.1, 0.09, 0.07, 1.15, 7, 0x3f4745, 'y', 3); K.barra(o, 1.6, 1.32, z - 1.5, 1.6, 1.24, z - 0.72, 0.3, 0.26, 0x4f6a5c); K.barra(o, 1.52, 1.25, z - 0.74, 1.52, 1.23, z - 0.6, 0.11, 0.11, 0x24282a); K.barra(o, 1.7, 1.25, z - 0.74, 1.7, 1.23, z - 0.6, 0.11, 0.11, 0x24282a);
    cl(o, 3.3, 0, z - 4.8, 3.42, 2.3, z - 4.68, 0x5c4730, 63 - 8); cl(o, 5.18, 0, z - 4.8, 5.3, 2.3, z - 4.68, 0x5c4730, 63 - 8); cl(o, 3.1, 1.25, z - 4.86, 5.5, 2.2, z - 4.8, 0x4a5a3c, 63);
    var N = [0, 0, -1], P = function (u, v, h) { return [-u, v, z - 4.86 - h]; }; K.palavra(o, P, 'MIRANTE', -4.3, 1.86, 0.36, 0.055, 0xd3cdb0, 0.01, N, 0); K.palavra(o, P, 'VISTA DA CIDADE', -4.3, 1.46, 0.16, 0.026, 0xd3cdb0, 0.01, N, 0);
    K.semTransformar(o);
  }
  // Coordenada ao longo da superfície (m), para manchas e juntas: na galeria, (z, perímetro); no resto, pela face.
  function esticar(o) {
    var n = o.p.length / 3, uv = new Float32Array(n * 3), i, k, j;
    for (i = 0; i < n; i += 3) { var nx = 0, ny = 0, nz = 0; for (k = 0; k < 3; k++) { nx += o.n[(i + k) * 3]; ny += o.n[(i + k) * 3 + 1]; nz += o.n[(i + k) * 3 + 2]; }
      for (k = 0; k < 3; k++) { j = (i + k) * 3; var x = o.p[j] - X, y = o.p[j + 1], z = o.p[j + 2], u, v;
        if (Math.abs(nz) > 1.5) { u = x; v = y; } else if (Math.abs(x) < LADO + 0.01 && z < ZS && z > ZN && y < pista(z) + 5.8 && !(ny > 1.5)) { var h = y - pista(z), t = h > PE ? Math.atan2(h - PE, LADO - Math.abs(x) + 0.5 > 0 ? Math.abs(x) : 0.001) : 0; u = z; v = h > PE ? PE + t * 3.6 : h; if (x > 0) v = 17.3 - v; } else if (ny > 1.5) { u = x; v = z; } else { u = z; v = y; }
        uv[(i + k) * 3] = u; uv[(i + k) * 3 + 1] = v; uv[(i + k) * 3 + 2] = Math.abs(ny) > 1.5 && !(Math.abs(x) < LADO + 0.01 && y > pista(z) + 1) ? 0 : 1; } }
    return uv;
  }
  // Com as texturas de verdade (31; só no pacote): rocha onde é rocha (`face.z` −1), terra no piso dela (−2); o resto sai da cor: cimento no que é cinza de cimento, madeira no marrom de tábua. Ferro e tinta ficam como estão.
  var DE_VERDADE = [' { float mx = max( vColor.r, max( vColor.g, vColor.b ) ), mn = min( vColor.r, min( vColor.g, vColor.b ) ), mK = vFace.z < -1.5 ? 5.0 : vFace.z < -0.5 ? 8.0 : vColor.r >= vColor.g && vColor.g >= vColor.b && mx - mn < mx * 0.42 && mx > 0.05 ? 2.0 : vColor.g > vColor.r * 0.55 && vColor.g < vColor.r * 0.8 && vColor.b < vColor.r * 0.45 && mx < 0.2 ? 3.0 : -1.0;',
    '  if ( mK > 0.0 ) { vec3 u = vec3( vFace.xy * ( mK > 7.5 ? vec2( 0.25 ) : mK > 2.5 && mK < 3.5 ? vec2( 1.1111, 0.5556 ) : vec2( 0.41667 ) ), mK ); diffuseColor.rgb *= texture( matCor, u ).rgb * 4.67 * ( mK > 7.5 ? 1.25 : 1.0 ); if ( mK > 7.5 ) u.z = 5.0; if ( mK < 4.5 || mK > 7.5 ) relV = ( texture( matRel, u ).rg * 2.0 - 1.0 ) * ( mK > 7.5 ? 1.5 : 1.0 ); } }'].join('\n');
  // A inclinação vem em metros de `face`; as derivadas dizem para que lado do mundo isso cai, em qualquer parede ou abóbada.
  var RELEVO = ['if ( relV != vec2( 0.0 ) ) { vec3 p1 = dFdx( - vViewPosition ), p2 = dFdy( - vViewPosition ), q1 = cross( p2, normal ), q2 = cross( normal, p1 ); vec2 u1 = dFdx( vFace.xy ), u2 = dFdy( vFace.xy ); float de = dot( p1, q1 );',
    ' if ( abs( de ) > 1e-12 ) { vec3 gr = ( ( q1 * u1.x + q2 * u2.x ) * relV.x + ( q1 * u1.y + q2 * u2.y ) * relV.y ) / de; normal = normalize( normal - gr / max( 1.0, length( gr ) / 1.6 ) ); } }'].join('\n');
  function material() {
    var m = Malhas.material('cenario').clone(); m.name = 'tunel';
    m.onBeforeCompile = function (sh) {
      sh.uniforms.texSolo = { value: Mundo.texSolo };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 face;\nvarying vec3 vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vFace = face;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D texSolo;\nvarying vec3 vFace;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n { vec4 a = texture2D( texSolo, vFace.xy * 0.043 ), b = texture2D( texSolo, vFace.xy * 0.37 );'
          + ' float e = texture2D( texSolo, vec2( vFace.x * 0.31, vFace.y * 0.021 ) ).a, f = texture2D( texSolo, vec2( vFace.x * 0.9 + 0.3, vFace.y * 0.05 ) ).a;'
          + ' float pa = min( abs( vFace.z ), 1.0 ), suja = smoothstep( 0.5, 0.72, mix( a.a, e, 0.62 * pa ) ), fio = smoothstep( 0.6, 0.76, f ) * smoothstep( 0.4, 0.6, a.a ) * pa;'
          + ' diffuseColor.rgb *= 0.72 + 0.3 * a.a + 0.34 * b.g; diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.44, 0.42, 0.36 ), suja * 0.8 ); diffuseColor.rgb *= 1.0 - 0.4 * fio;'
          + ' vec2 j = abs( fract( vFace.xy / vec2( 2.4, 1.2 ) ) - 0.5 ); vec2 w = fwidth( vFace.xy ) / vec2( 2.4, 1.2 ); float l = max( smoothstep( 0.5 - 0.008 - w.x, 0.5, j.x ), 0.0 ) * ( 1.0 - smoothstep( 0.05, 0.2, w.x ) ); diffuseColor.rgb *= 1.0 - 0.28 * l * step( -0.5, vFace.z ); }' + (Materiais.ligado ? DE_VERDADE : ''));
      if (Materiais.ligado) { Materiais.ligar(sh); sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'vec2 relV = vec2( 0.0 );\nvoid main() {').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + RELEVO); }
    };
    m.customProgramCacheKey = function () { return 'tunel-3'; };
    return m;
  }
  function erguer() {
    var o = new K.Obra(), partes = {}, n = 0; function conta(nome) { var t = o.p.length / 9; partes[nome] = t - n; n = t; }
    forro(o); conta('forro'); miolo(o); conta('miolo'); portal(o, false); conta('sul'); portal(o, true); conta('norte'); mirante(o); conta('mirante');
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(o.n), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(o.c), 3)); g.setAttribute('face', new THREE.BufferAttribute(esticar(o), 3));
    g.computeBoundingSphere(); var m = new THREE.Mesh(g, material()); m.name = 'tunel'; m.matrixAutoUpdate = false; m.userData.semSombra = true; m.visible = false; Palco.cena.add(m); T.malha = m; T.partes = partes;
  }

  // ── a cada quadro: só três contas ──────────────────────────────────────────────────────────
  function portao(v) { T.aberto = limitar((v - 0.9) / 0.1, 0, 1); }
  function atualizar() {
    var c = Palco.camera.position, dx = c.x - X, dz = c.z - (ZS + ZN) / 2, perto = dx * dx + dz * dz < 190 * 190, V = U.value;
    if (T.malha) T.malha.visible = perto;
    if (Serra.perto(c.x, c.z)) { var N = Serra.mina; V[0] = N.X; V[1] = N.ZB - 1.2; V[2] = N.ZF - 1.4; V[3] = N.LARGA + 1.2; V[4] = 1; V[5] = -N.LADO; V[6] = 14.7; V[7] = 0.11; return; } // as duas galerias nunca se veem juntas
    V[0] = X; V[1] = ZS - 0.92; V[2] = ZN; V[3] = perto ? 4.9 : 0; V[4] = 0.05 + 0.95 * T.aberto; V[5] = 1; V[6] = -1.7; V[7] = 0.035;
  }
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.tunel = { partes: function () { return T.partes; }, dentro: dentro, coberto: coberto, topo: topo, encoberto: encoberto, ingreme: ingreme, semMorro: function (sim) { T.plano = !!sim; }, luz: function () { return Array.from(U.value); } };
  Sistemas.registrar({ nome: 'tunel', ordem: 47.5, iniciar: function () {
    K = Malhas.kit || Malhas; K.traco = Cenas.traco; K.palavra = Cenas.palavra; folha = K.folha; cl = K.cl;
    MIRANTE.y = topo(X, MIRANTE.fundo) + 0.06; colidir(); Colisao.semRodas(ingreme); Colisao.semVau(Agua.correnteza); erguer(); var V = U.value; V[0] = X; V[1] = ZS - 0.92; V[2] = ZN; V[4] = 0.05; V[5] = 1; V[6] = -1.7; V[7] = 0.035;
  }, atualizar: atualizar });

  // Quem pergunta por galeria pergunta aqui; na serra, quem responde é a da mina (13-serra.js).
  var S = Serra;
  return { relevo: relevo, topo: topo, ocupa: ocupa, doMorro: doMorro, claridade: claridade, portao: portao, material: material,
    dentro: function (x, z) { return x < -560 ? S.dentro(x, z) : dentro(x, z); }, coberto: function (x, y, z) { return x < -560 ? S.coberto(x, y, z) : coberto(x, y, z); }, encoberto: function (x, y, z) { return x < -560 ? S.encoberto(x, y, z) : encoberto(x, y, z); },
    furar: function (cx, cz, I) { return S.furar(cx, cz, furar(cx, cz, I)); }, caixa: function (x, z, q) { return x < -560 ? S.caixa(x, z, q) : caixaDaChuva(x, z, q); } };
})();
