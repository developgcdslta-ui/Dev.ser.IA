// Texturas da rua: o que se pisa nas cidades, pintado por código. São oito folhas de 512 × 512 numa textura só, em
// camadas (cada camada se repete sozinha, sem vazar na vizinha): seis pisos que ladrilham e duas folhas de decalque.
// Quem usa é 44-estradas, no mesmo desenho das estradas. Aqui não há geometria.
//   0 asfalto · 1 calçada em placas · 2 ladrilho hidráulico · 3 cimentado velho · 4 pátio de concreto · 5 pedra da praça
//   6 tinta no chão · 7 ferro, folha, óleo e buraco
// Nos pisos o alfa é a COVA do ponto (0 fundo, 1 alto); nos decalques é a transparência.
var TexturasDaRua = (function () {
  var L = 512, CAMADAS = 8, METROS = [8, 6, 3, 6, 8, 4]; // quantos metros cada piso cobre antes de repetir
  // [camada, x, y, largura, altura] em pontos; o eixo Y do quadro é o comprimento (ao longo da rua)
  var Q = {
    zebra: [6, 0, 0, 512, 160], traco: [6, 4, 168, 24, 200], linha: [6, 36, 168, 24, 200], pare: [6, 68, 168, 180, 240], seta: [6, 256, 168, 84, 236], tatil: [6, 348, 168, 156, 104],
    carga: [6, 256, 412, 248, 92], amarela: [6, 348, 280, 24, 124], xis: [6, 380, 280, 124, 124],
    tampa: [7, 2, 2, 124, 124], grelha: [7, 130, 2, 124, 60], boca: [7, 130, 66, 124, 28], folhas: [7, 258, 2, 252, 60], lixo: [7, 258, 66, 252, 60], oleo: [7, 2, 130, 124, 124], lama: [7, 130, 130, 188, 188], remendo: [7, 322, 130, 188, 124],
    buraco: [7, 2, 258, 124, 124], mato: [7, 130, 322, 188, 28], pneu: [7, 2, 386, 60, 124], placa: [7, 322, 258, 188, 124], trinca: [7, 66, 386, 188, 124], marcas: [7, 258, 386, 252, 124],
  };
  var dados = null, tex = null, feitas = 0, rn = null;

  function cinza(v, q) { v = Math.round(v); return 'rgb(' + v + ',' + Math.round(v * (1 - q)) + ',' + Math.round(v * (1 - q * 2.2)) + ')'; }
  /** Ruído de valor que fecha no ladrilho. `k` inteiro = manchas por 8 pontos do ladrilho de 64. */
  function n(x, y, k) {
    var u = x * k / 8, v = y * k / 8, ix = Math.floor(u), iy = Math.floor(v), fx = u - ix, fy = v - iy, x0 = ix & 63, x1 = (ix + 1) & 63, y0 = (iy & 63) * 64, y1 = ((iy + 1) & 63) * 64;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    return (rn[y0 + x0] * (1 - fx) + rn[y0 + x1] * fx) * (1 - fy) + (rn[y1 + x0] * (1 - fx) + rn[y1 + x1] * fx) * fy;
  }
  /** Manchas grandes que fecham: `p` células por ladrilho (potência de 2 até 64). */
  function largo(x, y, p) { return n(x, y, p / 64); }
  function tela() { var c = document.createElement('canvas'); c.width = c.height = L; var g = c.getContext('2d', { willReadFrequently: true }); g.lineCap = g.lineJoin = 'round'; return g; }
  // desenha nove vezes: o que sai por um lado entra pelo outro
  function volta(g, x, y, folga, fn) {
    for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
      var a = x + i * L, b = y + j * L;
      if (a < -folga || a > L + folga || b < -folga || b > L + folga) continue;
      g.save(); g.translate(a, b); fn(); g.restore();
    }
  }
  function mancha(g, r, c, a0, a1, r0, r1) {
    var x = r() * L, y = r() * L, rx = r0 + r() * (r1 - r0), ry = rx * (0.6 + r() * 0.8), al = a0 + r() * (a1 - a0);
    volta(g, x, y, Math.max(rx, ry), function () { var gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, 'rgba(' + c + ',' + al + ')'); gr.addColorStop(0.5, 'rgba(' + c + ',' + al * 0.55 + ')'); gr.addColorStop(1, 'rgba(' + c + ',0)'); g.scale(rx, ry); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); });
  }
  /** Rachadura: um risco escuro com a beira clara do lado do sol. */
  function racha(g, r, x, y, ang, passos, passo, larg, escuro) {
    var p = [0, 0], a = 0, b = 0, q, alto = passos * passo;
    for (q = 0; q < passos; q++) { ang += (r() - 0.5) * 1.25; a += Math.cos(ang) * passo; b += Math.sin(ang) * passo; p.push(a, b); }
    volta(g, x, y, alto, function () {
      for (var f = 0; f < 2; f++) { g.strokeStyle = f ? 'rgba(24,23,22,' + escuro + ')' : 'rgba(190,184,170,' + escuro * 0.3 + ')'; g.lineWidth = larg * (f ? 1 : 1.1); g.beginPath(); g.moveTo(p[0] + (f ? 0 : 1.1), p[1] + (f ? 0 : -1.1)); for (var i = 2; i < p.length; i += 2) g.lineTo(p[i] + (f ? 0 : 1.1), p[i + 1] + (f ? 0 : -1.1)); g.stroke(); }
    });
    return [x + a, y + b, ang];
  }
  function matinho(g, r, x, y, quantos, raio) {
    volta(g, x, y, raio + 10, function () { for (var i = 0; i < quantos; i++) { var a = r() * 6.28, d = r() * raio, px = Math.cos(a) * d, py = Math.sin(a) * d, v = 70 + r() * 62; g.strokeStyle = 'rgba(' + Math.round(v * 0.98) + ',' + Math.round(v * 1.02) + ',' + Math.round(v * 0.5) + ',0.9)'; g.lineWidth = 0.9 + r(); g.beginPath(); g.moveTo(px, py); g.lineTo(px + (r() - 0.5) * 7, py + (r() - 0.5) * 7); g.stroke(); } });
  }
  function grao(g, r, quantos, tons, max) { for (var i = 0; i < quantos; i++) { var c = tons[Math.floor(r() * tons.length)], s = 0.7 + r() * r() * max; g.fillStyle = cinza(c * (0.9 + r() * 0.2), 0.03); g.fillRect(r() * L, r() * L, s, s * (0.7 + r() * 0.6)); } }

  /** Copia a tela para a camada `k`. `fn(x, y, o, cor)` mexe na cor (cor[0..2]) e devolve a cova. */
  function gravar(k, g, fn) {
    var px = g.getImageData(0, 0, L, L).data, base = k * L * L * 4, cor = [0, 0, 0];
    for (var y = 0; y < L; y++) for (var x = 0; x < L; x++) {
      var o = (y * L + x) * 4; cor[0] = px[o]; cor[1] = px[o + 1]; cor[2] = px[o + 2];
      var a = fn(x, y, px[o + 3], cor);
      dados[base + o] = limitar(cor[0], 0, 255); dados[base + o + 1] = limitar(cor[1], 0, 255); dados[base + o + 2] = limitar(cor[2], 0, 255); dados[base + o + 3] = limitar(a, 0, 1) * 255;
    }
  }
  function vezes(c, k) { c[0] *= k; c[1] *= k; c[2] *= k; }
  function puxar(c, r, g, b, k) { c[0] += (r - c[0]) * k; c[1] += (g - c[1]) * k; c[2] += (b - c[2]) * k; }

  // ── pisos ────────────────────────────────────────────────────────────────────────────────
  function asfalto() {
    var g = tela(), r = Sorte.de(4410, 0, 1), i, p;
    g.fillStyle = 'rgb(97,95,91)'; g.fillRect(0, 0, L, L);
    for (i = 0; i < 26; i++) mancha(g, r, '62,61,60', 0.12, 0.34, 24, 90);
    for (i = 0; i < 22; i++) mancha(g, r, '134,128,116', 0.08, 0.24, 20, 80);
    grao(g, r, 15000, [70, 82, 116, 128, 60, 142], 1.9);
    for (i = 0; i < 7; i++) { p = racha(g, r, r() * L, r() * L, r() * 6.28, 9 + Math.floor(r() * 14), 9, 0.9 + r() * 0.7, 0.62); if (r() < 0.6) racha(g, r, p[0], p[1], p[2] + 1.2, 6, 7, 0.8, 0.5); }
    for (i = 0; i < 2; i++) racha(g, r, r() * L, r() * L, r() * 6.28, 16, 11, 3.2, 0.34); // selada com piche
    gravar(0, g, function (x, y, a, c) { var f = n(x, y, 4), m = largo(x, y, 8); vezes(c, 0.86 + f * 0.16 + (n(x, y, 8) - 0.5) * 0.2 + (m - 0.5) * 0.14); return 0.35 + (c[0] - 60) / 130 + (m - 0.5) * 0.5; });
  }
  function placas() {
    var g = tela(), r = Sorte.de(4410, 1, 1), N = 4, T = L / N, i, j;
    var tomDe = [];
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var t = 142 + (r() - 0.5) * 30, trocada = r() < 0.16; if (trocada) t += 20; tomDe.push(t); g.fillStyle = cinza(t, 0.045); g.fillRect(i * T, j * T, T, T); }
    for (i = 0; i < 26; i++) mancha(g, r, '92,88,78', 0.1, 0.3, 18, 70);
    for (i = 0; i < 14; i++) mancha(g, r, '176,170,156', 0.08, 0.24, 14, 50);
    grao(g, r, 9000, [104, 120, 160, 172, 92], 1.5);
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
      var x0 = i * T, y0 = j * T, q = r();
      if (q < 0.34) { var p = racha(g, r, x0 + T * (0.1 + r() * 0.3), y0 + 4, 1.2 + r() * 0.7, 9, T / 9, 1.3, 0.75); if (r() < 0.5) racha(g, r, x0 + T * 0.5, y0 + T * 0.5, r() * 0.9, 5, 11, 1.0, 0.65); if (r() < 0.6) matinho(g, r, p[0], p[1], 14, 7); }
      else if (q < 0.5) { // canto quebrado: terra à mostra
        var cx = x0 + (r() < 0.5 ? 0 : T), cy = y0 + (r() < 0.5 ? 0 : T), R = 20 + r() * 22; volta(g, cx, cy, R + 4, function () { g.fillStyle = 'rgb(52,45,36)'; g.beginPath(); for (var k = 0; k < 11; k++) { var a = k / 11 * 6.283, d = R * (0.62 + ((k * 7 + i * 3 + j) % 5) * 0.09); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.fill(); g.fillStyle = 'rgb(104,88,66)'; g.beginPath(); for (k = 0; k < 11; k++) { a = k / 11 * 6.283; d = R * (0.5 + ((k * 7 + i * 3 + j) % 5) * 0.09); g.lineTo(Math.cos(a) * d + 1, Math.sin(a) * d - 1); } g.fill(); });
        matinho(g, r, cx, cy, 40, R * 0.75);
      }
    }
    // juntas: fundo escuro, com terra, e mato em pontos soltos
    for (i = 0; i < N; i++) { g.fillStyle = 'rgba(46,42,35,0.9)'; g.fillRect(i * T - 1.6, 0, 3.2, L); g.fillRect(0, i * T - 1.6, L, 3.2); if (!i) { g.fillRect(L - 1.6, 0, 1.6, L); g.fillRect(0, L - 1.6, L, 1.6); } }
    for (i = 0; i < 26; i++) { var no = Math.floor(r() * N) * T, ao = r() * L; matinho(g, r, i & 1 ? no : ao, i & 1 ? ao : no, 5 + Math.floor(r() * 16), 5); }
    gravar(1, g, function (x, y, a, c) {
      var u = Math.min(x % T, T - x % T), v = Math.min(y % T, T - y % T), d = Math.min(u, v), m = largo(x, y, 8);
      vezes(c, 0.88 + n(x, y, 4) * 0.1 + n(x, y, 8) * 0.12 + (m - 0.5) * 0.16); if (d < 9) vezes(c, 0.86 + d * 0.0155); // beira gasta e suja
      return d < 3 ? 0.1 : 0.45 + (m - 0.5) * 0.7;
    });
  }
  function ladrilho() {
    var g = tela(), r = Sorte.de(4410, 2, 1), i;
    g.fillStyle = 'rgb(128,122,112)'; g.fillRect(0, 0, L, L); // o desenho sai ponto a ponto; aqui só o que é irregular
    for (i = 0; i < 20; i++) mancha(g, r, '84,78,68', 0.12, 0.36, 24, 90);
    for (i = 0; i < 10; i++) mancha(g, r, '168,160,146', 0.1, 0.24, 20, 60);
    for (i = 0; i < 3; i++) racha(g, r, r() * L, r() * L, r() * 6.28, 16, 13, 1.8, 0.7);
    var N = 16, T = L / N, falta = [], tom = [];
    for (i = 0; i < N * N; i++) { falta.push(r() < 0.028); tom.push(0.9 + r() * 0.2); }
    falta[3 * N + 5] = falta[3 * N + 6] = falta[4 * N + 5] = falta[4 * N + 6] = falta[5 * N + 6] = falta[11 * N + 12] = falta[12 * N + 12] = true;
    for (i = 0; i < 12; i++) { var c0 = Math.floor(r() * N) * T, d0 = r() * L; matinho(g, r, i & 1 ? c0 : d0, i & 1 ? d0 : c0, 8, 5); }
    gravar(2, g, function (x, y, a, c) {
      var i0 = Math.floor(x / T), j0 = Math.floor(y / T), k = j0 * N + i0, u = x % T, v = y % T, borda = Math.min(u, T - 1 - u, v, T - 1 - v), m = largo(x, y, 8);
      if (falta[k] && borda > 1 + n(x, y, 8) * 4) { puxar(c, 98, 84, 64, 0.9); vezes(c, 0.72 + n(x, y, 8) * 0.42); if (v > T - 6) vezes(c, 0.7); return 0.05; }
      // quatro quadros em relevo por peça e um losango no encontro das peças: dois cinzas, um puxado para o barro
      var p = Math.abs(u - T / 2) + Math.abs(v - T / 2), sulco = Math.min(Math.abs(u - T / 2), Math.abs(v - T / 2)), quina = T - p, tm = tom[k] * (0.86 + n(x, y, 8) * 0.2 + (m - 0.5) * 0.3);
      if (quina < 11) puxar(c, 116, 80, 62, 0.62);
      vezes(c, tm * 1.05);
      if (borda < 1.2) vezes(c, 0.66); else if (sulco < 1.3 && quina > 11) vezes(c, 0.74); else if (sulco < 2.6 && quina > 11) vezes(c, 1.1); else if (Math.abs(quina - 11) < 1.1) vezes(c, 0.72);
      return borda < 1.2 ? 0.4 : 0.5 + (m - 0.5) * 0.6;
    });
  }
  function cimentado() {
    var g = tela(), r = Sorte.de(4410, 3, 1), i, p;
    g.fillStyle = 'rgb(134,129,118)'; g.fillRect(0, 0, L, L);
    for (i = 0; i < 40; i++) mancha(g, r, '86,81,71', 0.12, 0.34, 20, 80);
    for (i = 0; i < 22; i++) mancha(g, r, '170,163,148', 0.1, 0.3, 14, 60);
    grao(g, r, 12000, [96, 112, 150, 168, 82], 1.9);
    for (i = 0; i < 9; i++) { p = racha(g, r, r() * L, r() * L, r() * 6.28, 12 + Math.floor(r() * 12), 11, 1.4 + r() * 0.8, 0.8); racha(g, r, p[0], p[1], p[2] + 1.3, 7, 9, 1.1, 0.7); if (r() < 0.7) matinho(g, r, p[0], p[1], 22, 9); }
    gravar(3, g, function (x, y, a, c) {
      var m = largo(x, y, 8) * 0.55 + largo(x, y, 16) * 0.3 + n(x, y, 1) * 0.15, f = n(x, y, 8);
      vezes(c, 0.84 + n(x, y, 4) * 0.14 + f * 0.14);
      var furo = limitar((m + (n(x, y, 2) - 0.5) * 0.1 - 0.63) * 26, 0, 1); // o cimento acabou: terra, brita e capim
      if (furo > 0) { var t = 0.62 + f * 0.62, verde = limitar((largo(x + 90, y, 16) - 0.45) * 5, 0, 1) * (n(x, y, 4) > 0.52 ? 1 : 0.25); puxar(c, (112 - verde * 26) * t, (95 - verde * 2) * t, (70 - verde * 18) * t, furo); if (furo < 1) vezes(c, 0.55 + furo * 0.4); }
      return 0.5 + (0.63 - m) * 1.6;
    });
  }
  function concreto() {
    var g = tela(), r = Sorte.de(4410, 4, 1), T = L / 2, i, j;
    for (j = 0; j < 2; j++) for (i = 0; i < 2; i++) { g.fillStyle = cinza(138 + (r() - 0.5) * 22, 0.05); g.fillRect(i * T, j * T, T, T); }
    for (i = 0; i < 34; i++) mancha(g, r, '92,88,80', 0.1, 0.28, 24, 100);
    for (i = 0; i < 18; i++) mancha(g, r, '172,167,154', 0.08, 0.26, 20, 80);
    for (i = 0; i < 9; i++) mancha(g, r, '44,40,36', 0.3, 0.6, 5, 24); // pingos de óleo
    for (i = 0; i < 4; i++) mancha(g, r, '132,86,56', 0.1, 0.24, 14, 44); // ferrugem escorrida
    grao(g, r, 12000, [104, 122, 158, 170, 90], 1.7);
    for (i = 0; i < 5; i++) { var p = racha(g, r, r() * L, r() * L, r() * 6.28, 18, 11, 1.4, 0.75); if (r() < 0.5) racha(g, r, p[0], p[1], p[2] - 1.3, 8, 9, 1.0, 0.6); }
    racha(g, r, T * 0.2, T * 1.1, 0.7, 12, 10, 1.6, 0.8); racha(g, r, T * 1.9, T * 0.8, 2.4, 9, 10, 1.6, 0.8);
    for (i = 0; i < 2; i++) { g.fillStyle = 'rgba(34,32,30,0.92)'; g.fillRect(i * T - 2, 0, 4, L); g.fillRect(0, i * T - 2, L, 4); if (!i) { g.fillRect(L - 2, 0, 2, L); g.fillRect(0, L - 2, L, 2); } }
    for (i = 0; i < 20; i++) { var no = (i & 2 ? 1 : 0) * T, ao = r() * L; matinho(g, r, i & 1 ? no : ao, i & 1 ? ao : no, 6 + Math.floor(r() * 20), 6); }
    gravar(4, g, function (x, y, a, c) { // vassourado: riscos finos atravessados
      var u = Math.min(x % T, T - x % T), v = Math.min(y % T, T - y % T), d = Math.min(u, v), m = largo(x, y, 8), alt = ((x < T) !== (y < T)) ? n(x * 0.25, y, 8) : n(x, y * 0.25, 8);
      vezes(c, 0.85 + alt * 0.12 + n(x, y, 8) * 0.12 + (m - 0.5) * 0.2); if (d < 14) vezes(c, 0.85 + d * 0.0107);
      return d < 4 ? 0.1 : 0.45 + (m - 0.5) * 0.8;
    });
  }
  // A praça: pedrinhas de duas cores. O desenho é a flor do café (cinco pétalas) dentro de um laço que nunca fecha, e
  // o laço de um quadro emenda no do vizinho. Feito para este jogo.
  function mosaico() {
    var g = tela(), r = Sorte.de(4410, 5, 1), P = 46, T = L / P, i, j, cx = [], cy = [], tom = [], cor = [];
    g.fillStyle = 'rgb(96,90,78)'; g.fillRect(0, 0, L, L);
    function escuro(x, y) { // x, y em 0..1 do ladrilho de 4 m; dois motivos por ladrilho, em xadrez
      for (var q = 0; q < 5; q++) {
        var mx = q < 1 ? 0.5 : (q & 1 ? 0 : 1), my = q < 1 ? 0.5 : (q > 2 ? 1 : 0), dx = x - mx, dy = y - my, d = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx) + (q ? 0.63 : 0);
        if (d < 0.035) return false;
        if (d < 0.075 + 0.075 * Math.abs(Math.cos(a * 2.5))) return true;
      }
      var s = 0.045 * Math.sin((x - y) * 6.2832 * 2), e = 0.045 * Math.sin((x + y) * 6.2832 * 2);
      var d1 = Math.abs(((x + y + s + 2) % 1) - 0.5), d2 = Math.abs(((x - y + e + 2) % 1) - 0.5);
      return d1 < 0.038 || d2 < 0.038;
    }
    for (j = 0; j < P; j++) for (i = 0; i < P; i++) { cx.push((i + 0.5 + (r() - 0.5) * 0.42) * T); cy.push((j + 0.5 + (r() - 0.5) * 0.42) * T); tom.push(0.84 + r() * 0.3); cor.push(escuro((i + 0.5) / P, (j + 0.5) / P) !== (r() < 0.025) ? 1 : 0); }
    var some = []; for (i = 0; i < P * P; i++) some.push(false);
    for (i = 0; i < 5; i++) { var bx = Math.floor(r() * P), by = Math.floor(r() * P), R = 1.2 + r() * 2; for (j = 0; j < 40; j++) { var ex = bx + Math.round((r() - 0.5) * 2 * R), ey = by + Math.round((r() - 0.5) * 2 * R); some[((ey + P) % P) * P + (ex + P) % P] = true; } }
    gravar(5, g, function (x, y, a, c) {
      var i0 = Math.floor(x / T), j0 = Math.floor(y / T), d1 = 1e9, d2 = 1e9, k = 0, sx = 0, sy = 0;
      for (var b = -1; b <= 1; b++) for (var e = -1; e <= 1; e++) {
        var ii = i0 + e, jj = j0 + b, iw = (ii + P) % P, jw = (jj + P) % P, q = jw * P + iw, dx = x - cx[q] - (ii - iw) * T, dy = y - cy[q] - (jj - jw) * T, d = Math.max(Math.abs(dx), Math.abs(dy)) * 0.6 + Math.sqrt(dx * dx + dy * dy) * 0.4;
        if (d < d1) { d2 = d1; d1 = d; k = q; sx = dx; sy = dy; } else if (d < d2) d2 = d;
      }
      var m = largo(x, y, 8), junta = d2 - d1, f = n(x, y, 8);
      if (some[k]) { vezes(c, 0.78 + f * 0.5); return 0.05; }
      if (junta < 1.5) { vezes(c, 0.56 + f * 0.3); return 0.15; }
      var t = tom[k] * (0.88 + f * 0.16 + (m - 0.5) * 0.24) * (1 + (sy - sx) * 0.016);
      if (cor[k]) { c[0] = 74 * t; c[1] = 72 * t; c[2] = 72 * t; } else { c[0] = 176 * t; c[1] = 167 * t; c[2] = 148 * t; }
      return 0.6 + (m - 0.5) * 0.5;
    });
  }

  // ── decalques ────────────────────────────────────────────────────────────────────────────
  /** Come a tinta: `gasto` 0 nova, 1 quase nada. Devolve quanto dela resta no ponto. */
  function tinta(x, y, gasto) { var v = n(x, y, 1) * 0.45 + n(x, y, 4) * 0.3 + n(x, y, 8) * 0.25; return limitar((v - gasto * 0.62 - 0.12) * 7, 0, 1); }
  function letras(g, texto, q, esticar) { // letra de chão: alta e estreita, em traço reto
    var F = { P: [0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0.5, 1, 0.5, 0, 0.5], A: [0, 1, 0, 0.12, 0, 0.12, 0.22, 0, 0.22, 0, 0.78, 0, 0.78, 0, 1, 0.12, 1, 0.12, 1, 1, 0, 0.58, 1, 0.58], R: [0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0.5, 1, 0.5, 0, 0.5, 0.35, 0.5, 1, 1], E: [0, 0, 0, 1, 0, 0, 1, 0, 0, 0.5, 0.8, 0.5, 0, 1, 1, 1], C: [1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 1], G: [1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0.55, 1, 0.55, 0.6, 0.55] };
    var w = q[3] / texto.length, i, k;
    g.strokeStyle = 'rgb(214,210,196)'; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.lineWidth = esticar;
    for (i = 0; i < texto.length; i++) { var f = F[texto[i]], x0 = q[1] + w * i + w * 0.2, lw = w * 0.6, y0 = q[2] + 12, lh = q[4] - 24, m = esticar / 2; g.beginPath(); for (k = 0; k < f.length; k += 4) { var xa = x0 + f[k] * lw, ya = y0 + f[k + 1] * lh, xb = x0 + f[k + 2] * lw, yb = y0 + f[k + 3] * lh, dx = xb - xa, dy = yb - ya, dl = Math.sqrt(dx * dx + dy * dy); dx *= m / dl; dy *= m / dl; g.moveTo(xa - dx, ya - dy); g.lineTo(xb + dx, yb + dy); } g.stroke(); }
    g.lineCap = g.lineJoin = 'round';
  }
  function folhaDeTinta() {
    var g = tela(), q, i; // fundo transparente
    q = Q.zebra; for (i = 0; i < 8; i++) { g.fillStyle = 'rgb(216,213,202)'; g.fillRect(q[1] + i * 64 + 14, q[2] + 6, 36, q[4] - 12); }
    q = Q.traco; g.fillStyle = 'rgb(206,166,66)'; g.fillRect(q[1] + 5, q[2] + 4, q[3] - 10, q[4] - 8);
    q = Q.amarela; g.fillRect(q[1] + 5, q[2], q[3] - 10, q[4]);
    q = Q.linha; g.fillStyle = 'rgb(210,207,196)'; g.fillRect(q[1] + 4, q[2] + 2, q[3] - 8, q[4] - 4);
    letras(g, 'PARE', Q.pare, 13); letras(g, 'CARGA', Q.carga, 12);
    q = Q.seta; g.fillStyle = 'rgb(210,207,196)'; g.fillRect(q[1] + 35, q[2] + 84, 14, q[4] - 90); g.beginPath(); g.moveTo(q[1] + 42, q[2] + 6); g.lineTo(q[1] + 74, q[2] + 90); g.lineTo(q[1] + 10, q[2] + 90); g.fill();
    q = Q.xis; g.strokeStyle = 'rgb(206,166,66)'; g.lineWidth = 9; g.strokeRect(q[1] + 8, q[2] + 8, q[3] - 16, q[4] - 16); g.beginPath(); g.moveTo(q[1] + 8, q[2] + 8); g.lineTo(q[1] + q[3] - 8, q[2] + q[4] - 8); g.moveTo(q[1] + q[3] - 8, q[2] + 8); g.lineTo(q[1] + 8, q[2] + q[4] - 8); g.stroke();
    q = Q.tatil; g.fillStyle = 'rgb(146,124,80)'; g.fillRect(q[1], q[2], q[3], q[4]);
    for (var y = 0; y < 8; y++) for (var x = 0; x < 12; x++) { var px = q[1] + 6.5 + x * 13, py = q[2] + 6.5 + y * 13; g.fillStyle = 'rgba(60,46,24,0.8)'; g.beginPath(); g.arc(px + 1.2, py - 1.2, 4.2, 0, 7); g.fill(); g.fillStyle = 'rgb(166,143,98)'; g.beginPath(); g.arc(px, py, 3.7, 0, 7); g.fill(); }
    gravar(6, g, function (x, y, a, c) {
      if (y >= Q.tatil[2] && y < Q.tatil[2] + Q.tatil[4] && x >= Q.tatil[1]) { vezes(c, 0.7 + n(x, y, 8) * 0.3 + n(x, y, 2) * 0.2); return a ? limitar((n(x, y, 1) * 0.6 + n(x, y, 4) * 0.4 - 0.18) * 9, 0, 1) : 0; }
      var dura = y < 162 ? 0.36 : y < 370 && x < 66 ? 0.4 : 0.3; // a cor vai até a borda; quem some é o alfa
      if (!a) { if (x < 32 || (y >= 280 && x >= 340 && y < 410)) { c[0] = 196; c[1] = 160; c[2] = 70; } else c[0] = c[1] = c[2] = 200; }
      vezes(c, 0.8 + n(x, y, 8) * 0.28);
      return a / 255 * tinta(x, y, dura) * 0.86;
    });
  }
  function folhaDeSujeira() {
    var g = tela(), r = Sorte.de(4410, 7, 1), q, i, k, cx, cy;
    // tampa de ferro com xadrez e o nome de quem cuidava da água da cidade
    q = Q.tampa; cx = q[1] + 62; cy = q[2] + 62;
    g.fillStyle = 'rgb(34,31,29)'; g.beginPath(); g.arc(cx, cy, 60, 0, 7); g.fill(); g.fillStyle = 'rgb(84,74,65)'; g.beginPath(); g.arc(cx, cy, 55, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, 36, 0, 7); g.clip(); for (i = -5; i < 6; i++) for (k = -5; k < 6; k++) { g.fillStyle = (i + k) & 1 ? 'rgb(112,98,84)' : 'rgb(52,46,42)'; g.fillRect(cx + i * 9 - 4, cy + k * 9 - 4, 8, 8); } g.restore();
    g.strokeStyle = 'rgb(44,39,36)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 38, 0, 7); g.stroke(); g.fillStyle = 'rgb(140,122,102)'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var tx = 'ESGOTO · SANTA AURORA · '; for (i = 0; i < tx.length; i++) { g.save(); g.translate(cx, cy); g.rotate(i / tx.length * 6.2832); g.fillText(tx[i], 0, -46.5); g.restore(); }
    q = Q.grelha; g.fillStyle = 'rgb(118,112,102)'; g.fillRect(q[1], q[2], q[3], q[4]); g.fillStyle = 'rgb(16,15,15)'; g.fillRect(q[1] + 7, q[2] + 7, q[3] - 14, q[4] - 14); g.fillStyle = 'rgb(92,72,56)'; for (i = 0; i < 11; i++) g.fillRect(q[1] + 10 + i * 10, q[2] + 6, 5, q[4] - 12); g.fillRect(q[1] + 7, q[2] + 27, q[3] - 14, 5);
    q = Q.boca; g.fillStyle = 'rgb(120,115,105)'; g.fillRect(q[1], q[2], q[3], q[4]); g.fillStyle = 'rgb(10,10,10)'; g.fillRect(q[1] + 7, q[2] + 6, q[3] - 14, q[4] - 8);
    // folhas secas, papel e tampinha empurrados pela enxurrada contra o meio-fio (o meio-fio fica do lado y = 0)
    function folhas(q, lixo) {
      for (i = 0; i < 230; i++) {
        var u = r(), y = q[2] + 3 + Math.pow(r(), 2.2) * (q[4] - 12) * (0.35 + 0.65 * Math.sin(u * 3.14)), x = q[1] + 6 + u * (q[3] - 12), s = 2.2 + r() * 3.4, t = r(), cr = t < 0.45 ? [116, 82, 44] : t < 0.75 ? [146, 112, 58] : t < 0.9 ? [84, 66, 42] : [104, 108, 58];
        g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = 'rgba(20,16,10,0.55)'; g.beginPath(); g.ellipse(0.8, 1, s * 1.1, s * 0.62, 0, 0, 7); g.fill(); g.fillStyle = 'rgb(' + cr + ')'; g.beginPath(); g.ellipse(0, 0, s, s * 0.5, 0, 0, 7); g.fill(); g.restore();
      }
      if (lixo) for (i = 0; i < 9; i++) { x = q[1] + 16 + r() * (q[3] - 32); y = q[2] + 8 + r() * 30; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = 'rgba(20,18,16,0.5)'; g.fillRect(-7, -4, 16, 12); g.fillStyle = ['rgb(196,190,176)', 'rgb(168,162,148)', 'rgb(132,62,48)', 'rgb(70,96,104)', 'rgb(190,170,120)'][i % 5]; if (i % 3) g.fillRect(-8, -5, 11 + r() * 7, 6 + r() * 5); else { g.beginPath(); g.ellipse(0, 0, 8, 3.4, 0, 0, 7); g.fill(); } g.restore(); }
    }
    folhas(Q.folhas, false); folhas(Q.lixo, true);
    q = Q.mato; for (i = 0; i < 300; i++) { x = q[1] + 5 + r() * (q[3] - 10); y = q[2] + 14 + (r() - 0.5) * 9 + Math.sin(x * 0.06) * 3; k = 66 + r() * 66; g.strokeStyle = 'rgb(' + Math.round(k) + ',' + Math.round(k * 1.03) + ',' + Math.round(k * 0.5) + ')'; g.lineWidth = 1.2 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 9, y + (r() - 0.5) * 9); g.stroke(); }
    var x, y;
    gravar(7, g, function (x, y, a, c) {
      function em(q) { return x >= q[1] - 2 && x < q[1] + q[3] + 2 && y >= q[2] - 2 && y < q[2] + q[4] + 2; }
      function uv(q) { u = (x + 0.5 - q[1]) / q[3] * 2 - 1; v = (y + 0.5 - q[2]) / q[4] * 2 - 1; }
      var u, v, d, f = n(x, y, 8), m = n(x, y, 1), h = n(x, y, 2), t, s;
      if (em(Q.oleo)) { uv(Q.oleo); d = Math.sqrt(u * u + v * v) + (m - 0.5) * 0.9 + (h - 0.5) * 0.3; c[0] = 26; c[1] = 24; c[2] = 23; s = limitar((0.62 - d) * 3.4, 0, 1); return s * s * 0.72 + limitar((0.2 - Math.abs(d - 0.7)) * 1.2, 0, 1) * 0.2; }
      if (em(Q.lama)) { // poça que secou: barro claro, rachado em placas, com a marca de até onde a água foi
        uv(Q.lama); d = Math.sqrt(u * u + v * v) + (largo(x, y, 16) - 0.5) * 0.9 + (h - 0.5) * 0.16; t = Math.min(Math.abs(Math.sin(x * 0.29 + h * 7)), Math.abs(Math.sin(y * 0.27 + m * 7)));
        t = (0.84 + f * 0.26) * (t < 0.17 && d < 0.6 ? 0.62 : 1); c[0] = 136 * t; c[1] = 119 * t; c[2] = 92 * t; s = limitar((0.8 - d) * 4, 0, 1); return s * (0.42 + 0.36 * limitar((d - 0.42) * 4, 0, 1)) * (0.72 + f * 0.4);
      }
      if (em(Q.remendo)) { uv(Q.remendo); d = Math.max(Math.abs(u), Math.abs(v)) + (m - 0.5) * 0.09; s = limitar((0.93 - d) * 26, 0, 1); t = 0.86 + f * 0.26 + (h - 0.5) * 0.16; t *= 1 - limitar((d - 0.83) * 12, 0, 1) * 0.5; c[0] = 66 * t; c[1] = 65 * t; c[2] = 65 * t; return s * 0.94; }
      if (em(Q.buraco)) { // piso quebrado até a terra, com a quina clara e capim no fundo
        uv(Q.buraco); d = Math.sqrt(u * u + v * v) + (m - 0.5) * 0.72 + (h - 0.5) * 0.26; s = limitar((0.76 - d) * 16, 0, 1); t = 0.7 + f * 0.56; k = limitar((0.62 - d) * 9, 0, 1); if (n(x + 40, y, 4) > 0.56 && d < 0.5) { c[0] = 92 * t; c[1] = 96 * t; c[2] = 48 * t; } else { c[0] = 112 * t; c[1] = 94 * t; c[2] = 69 * t; }
        t = 0.5 + 0.5 * k; if (v + u < 0) t = Math.max(t, 0.8); vezes(c, t); return s;
      }
      if (em(Q.pneu)) { uv(Q.pneu); s = Math.exp(-Math.pow((Math.abs(u) - 0.52) * 5.4, 2)); t = 0.62 + 0.38 * (((y + (x >> 2) * 3) % 9) < 5 ? 1 : 0.3); c[0] = c[1] = c[2] = 26; return s * t * limitar((1 - Math.abs(v)) * 3, 0, 1) * (0.35 + f * 0.5) * 0.8; }
      if (em(Q.marcas)) { uv(Q.marcas); c[0] = c[1] = c[2] = 30; s = Math.exp(-Math.pow((Math.abs(v + u * u * 0.12) - 0.5) * 7.5, 2)); return s * limitar((1 - Math.abs(u)) * 1.6, 0, 1) * (0.25 + f * 0.6) * 0.85; }
      if (em(Q.placa)) { uv(Q.placa); d = Math.max(Math.abs(u), Math.abs(v)); s = limitar((0.96 - d) * 40, 0, 1); t = (0.86 + f * 0.22 + (h - 0.5) * 0.18) * (1 - limitar((d - 0.9) * 14, 0, 1) * 0.55); c[0] = 148 * t; c[1] = 141 * t; c[2] = 128 * t; return s * 0.95; }
      if (em(Q.trinca)) { uv(Q.trinca); d = Math.sqrt(u * u + v * v) + (m - 0.5) * 0.4; t = Math.min(Math.abs(Math.sin(x * 0.21 + h * 5.4)), Math.abs(Math.sin(y * 0.2 + m * 6))); c[0] = c[1] = 27; c[2] = 26; return limitar((0.92 - d) * 3.4, 0, 1) * (t < 0.15 ? 0.84 : 0.1); }
      if (a < 250) { t = y < 130 && x > 254 ? [98, 78, 48] : y < 130 ? [60, 54, 48] : [92, 96, 48]; puxar(c, t[0], t[1], t[2], 1 - a / 255); }
      vezes(c, 0.76 + f * 0.36); return a / 255;
    });
  }

  var PINTORES = [asfalto, placas, ladrilho, cimentado, concreto, mosaico, folhaDeTinta, folhaDeSujeira];
  function pintarUma() {
    if (feitas >= CAMADAS) return;
    if (!dados) { dados = new Uint8Array(L * L * 4 * CAMADAS); rn = new Float32Array(4096); var s = Sorte.de(4409, 3, 1); for (var i = 0; i < 4096; i++) rn[i] = s(); }
    PINTORES[feitas++]();
  }
  /** A textura pronta (pinta o que faltar). */
  function textura() {
    while (feitas < CAMADAS) pintarUma();
    if (tex) return tex;
    tex = new THREE.DataArrayTexture(dados, L, L, CAMADAS);
    tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType; tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
    return tex;
  }
  /** Uma tarefa curta por camada, para a carga em fatias. */
  function tarefas() { var l = []; for (var i = 0; i < CAMADAS; i++) l.push(pintarUma); return l; }
  function descartar() { if (tex) { tex.dispose(); tex = null; } }

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.texturasDaRua = {
    folha: function (k) { textura(); var c = document.createElement('canvas'); c.width = c.height = L; var g = c.getContext('2d'), d = g.createImageData(L, L); d.data.set(dados.subarray(k * L * L * 4, (k + 1) * L * L * 4)); if (k < 6) for (var i = 3; i < d.data.length; i += 4) d.data[i] = 255; g.putImageData(d, 0, 0); return c.toDataURL('image/png'); },
    tempos: function () { var r = []; feitas = 0; while (feitas < CAMADAS) { var t = performance.now(); pintarUma(); r.push(Math.round(performance.now() - t)); } return r; },
  };
  return { ASFALTO: 0, PLACAS: 1, LADRILHO: 2, CIMENTADO: 3, CONCRETO: 4, MOSAICO: 5, METROS: METROS, LADO: L, QUADROS: Q, textura: textura, tarefas: tarefas, descartar: descartar };
})();

// Materiais de verdade: textura com relevo para parede, madeira, telha, terra, mato e asfalto. SÓ no cartucho em pacote:
// são 21 MB em ETC2 (o computador, que não lê ETC2, descomprime), feitos por fonte/texturas/gerar.py (pasta ativos/comum). Sem o arquivo (o cartucho de um HTML só) ou se
// a leitura falhar, `ligado` fica falso e cada material usa o desenho por código de sempre: todo uso tem de ter essa reserva.
// A carga começa com o Palco e acaba antes de qualquer programa de vídeo compilar (80-jogo), então quem monta shader pode perguntar
// por `ligado` dentro do onBeforeCompile. `cor` guarda a cor (sobre 0,214 linear = a cor que a malha já tem; o tijolo é cor de
// verdade) e a altura no alfa; `relevo`, a inclinação da superfície em U e em V.
var Materiais = (function () {
  var NOMES = ['reboco', 'tijolo', 'concreto', 'madeira', 'telha', 'terra', 'mato', 'asfalto', 'rocha'], COM_RELEVO = [0, 1, 2, 3, 4, 8], // a camada 5 do relevo é a da rocha; no que é deitado a luz do relevo já vem na cor
    ARQ = NOMES.map(function (n) { return 'mat-' + n + '/cor.tex'; }).concat(COM_RELEVO.map(function (n) { return 'mat-' + NOMES[n] + '/relevo.tex'; })), M = { ligado: false, cor: null, relevo: null, mb: 0, ms: 0 }, acabou = false, filas = [];
  var GLSL = ['', 'uniform mediump sampler2DArray matCor;', 'uniform mediump sampler2DArray matRel;', ''].join('\n');
  var MANCHA = ['uniform sampler2D matMancha;', 'float mancha( vec2 p, vec3 g ) { return texture2D( matMancha, p * 0.0625 ).r * 0.4 + 0.42 + 0.07 * sin( g.x * 0.061 + 1.3 ) * sin( g.z * 0.053 ); }', ''].join('\n');

  // .tex: 'PTX1', formato do three, lado, camadas, níveis; depois cada nível com todas as camadas (16 bytes por bloco de 4 × 4).
  // Um arquivo por material; aqui viram uma textura em camadas, na ordem de NOMES.
  function juntar(bs, srgb) {
    var c = new DataView(bs[0]), lado = c.getUint32(8, true), niveis = c.getUint32(16, true), n = bs.length, de = 20, l = [], i, k;
    for (k = 0; k < n; k++) { c = new DataView(bs[k]); if (c.getUint32(0, false) !== 0x50545831 || c.getUint32(8, true) !== lado || c.getUint32(12, true) !== 1 || c.getUint32(16, true) !== niveis) throw new Error('textura inválida'); }
    for (i = 0; i < niveis; i++) {
      var d = Math.max(1, lado >> i), t = Math.ceil(d / 4) * Math.ceil(d / 4) * 16, D = new Uint8Array(t * n);
      for (k = 0; k < n; k++) { if (de + t > bs[k].byteLength) throw new Error('textura cortada'); D.set(new Uint8Array(bs[k], de, t), k * t); }
      l.push({ data: D, width: d, height: d }); de += t; M.mb += t * n / 1048576;
    }
    var x = new THREE.CompressedArrayTexture(l, lado, lado, n, c.getUint32(4, true), THREE.UnsignedByteType);
    x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter;
    x.anisotropy = srgb ? 2 : 1; x.needsUpdate = true; return x;
  }
  // Placa de computador quase nunca lê ETC2: ali cada bloco é aberto aqui, para a RAM da placa (85 MB, que no computador sobram).
  var MOD = [[2, 8], [5, 17], [9, 29], [13, 42], [18, 60], [24, 80], [33, 106], [47, 183]], DIST = [3, 6, 11, 16, 23, 32, 41, 64];
  var EAC = '-3-6-9-f258e-3-7-a-d269c-2-5-8-d147c-2-4-6-d135c-3-6-8-c257b-3-7-9-b268a-4-7-8-b367a-3-5-8-b247a-2-6-8-a1579-2-5-8-a1479-2-4-8-a1379-2-5-7-a1469-3-4-7-a2369-1-2-3-a0129-4-6-8-93578-3-5-7-92468'.match(/-?[0-9a-f]/g).map(function (h) { return parseInt(h, 16); });
  function teto(v) { return v < 0 ? 0 : v > 255 ? 255 : v; }
  function blocoCor(b, o, D, d, passo) {
    var b0 = b[o], b1 = b[o + 1], b2 = b[o + 2], b3 = b[o + 3], alto = b[o + 4] << 8 | b[o + 5], baixo = b[o + 6] << 8 | b[o + 7], x, y, k, i, c, q, P = null;
    if (!(b3 & 2)) c = [(b0 >> 4) * 17, (b1 >> 4) * 17, (b2 >> 4) * 17, (b0 & 15) * 17, (b1 & 15) * 17, (b2 & 15) * 17];
    else {
      var r = b0 >> 3, g = b1 >> 3, z = b2 >> 3, r2 = r + ((b0 & 7) ^ 4) - 4, g2 = g + ((b1 & 7) ^ 4) - 4, z2 = z + ((b2 & 7) ^ 4) - 4;
      if (r2 < 0 || r2 > 31) { c = [(b0 >> 1 & 12 | b0 & 3) * 17, (b1 >> 4) * 17, (b1 & 15) * 17, (b2 >> 4) * 17, (b2 & 15) * 17, (b3 >> 4) * 17]; q = DIST[b3 >> 1 & 6 | b3 & 1]; P = [[0, 0], [3, q], [3, 0], [3, -q]]; }
      else if (g2 < 0 || g2 > 31) {
        c = [b0 >> 3 & 15, b0 << 1 & 14 | b1 >> 4 & 1, b1 & 8 | b1 << 1 & 6 | b2 >> 7, b2 >> 3 & 15, b2 << 1 & 14 | b3 >> 7, b3 >> 3 & 15];
        q = DIST[b3 & 4 | b3 << 1 & 2 | ((c[0] << 8 | c[1] << 4 | c[2]) >= (c[3] << 8 | c[4] << 4 | c[5]) ? 1 : 0)]; c = c.map(function (v) { return v * 17; }); P = [[0, q], [0, -q], [3, q], [3, -q]];
      } else if (z2 < 0 || z2 > 31) {
        var s6 = function (v) { return v << 2 | v >> 4; }, s7 = function (v) { return v << 1 | v >> 6; }, b4 = b[o + 4], b5 = b[o + 5], b6 = b[o + 6], b7 = b[o + 7];
        var O = [s6(b0 >> 1 & 63), s7((b0 & 1) << 6 | b1 >> 1 & 63), s6((b1 & 1) << 5 | b2 & 24 | b2 << 1 & 6 | b3 >> 7)], H = [s6(b3 >> 1 & 62 | b3 & 1), s7(b4 >> 1), s6((b4 & 1) << 5 | b5 >> 3)], V = [s6((b5 & 7) << 3 | b6 >> 5), s7((b6 & 31) << 2 | b7 >> 6), s6(b7 & 63)];
        for (y = 0; y < 4; y++) for (x = 0; x < 4; x++) for (k = 0; k < 3; k++) D[d + y * passo + x * 4 + k] = teto((x * (H[k] - O[k]) + y * (V[k] - O[k]) + 4 * O[k] + 2) >> 2);
        return;
      } else c = [r, g, z, r2, g2, z2].map(function (v) { return v << 3 | v >> 2; });
    }
    for (x = 0; x < 4; x++) for (y = 0; y < 4; y++) {
      i = x * 4 + y; var a = alto >> i & 1, l = baixo >> i & 1, de, som;
      if (P) { de = P[a * 2 + l][0]; som = P[a * 2 + l][1]; } else { var meio = (b3 & 1 ? y : x) > 1; de = meio ? 3 : 0; som = MOD[meio ? b3 >> 2 & 7 : b3 >> 5][l] * (a ? -1 : 1); }
      for (k = 0; k < 3; k++) D[d + y * passo + x * 4 + k] = teto(c[de + k] + som);
    }
  }
  function blocoEac(b, o, D, d, passo, onze) {
    var base = b[o], m = b[o + 1] >> 4, tb = (b[o + 1] & 15) * 8, x, y, n = 0;
    for (x = 0; x < 4; x++) for (y = 0; y < 4; y++) { var bit = 45 - 3 * n++, by = 5 - (bit >> 3), v = ((b[o + 2 + by - 1] || 0) << 8 | b[o + 2 + by]) >> (bit & 7) & 7, e = EAC[tb + v]; if (by === 0) v = b[o + 2] >> (bit & 7) & 7; e = EAC[tb + v]; D[d + y * passo + x * 4] = onze ? teto((base * 8 + 4 + e * (m ? m * 8 : 1)) >> 3) : teto(base + e * m); }
  }
  /** Só o primeiro nível, camada por camada com folga entre elas; os outros a placa faz. */
  function descomprimir(x, cor) {
    var L = x.image.width, n = x.image.depth, b = x.mipmaps[0].data, D = new Uint8Array(L * L * 4 * n), k = 0;
    return new Promise(function (ok, mal) {
      (function uma() {
        try {
          for (var j = 0, o = k * L * L; j < L; j += 4) for (var i = 0; i < L; i += 4, o += 16) { var d = (k * L * L + j * L + i) * 4; if (cor) { blocoEac(b, o, D, d + 3, L * 4, false); blocoCor(b, o + 8, D, d, L * 4); } else { blocoEac(b, o, D, d, L * 4, true); blocoEac(b, o + 8, D, d + 1, L * 4, true); } }
        } catch (e) { mal(e); return; }
        if (++k < n) { setTimeout(uma, 0); return; }
        var t = new THREE.DataArrayTexture(D, L, L, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = x.colorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
        t.generateMipmaps = true; t.anisotropy = x.anisotropy; t.needsUpdate = true; x.mipmaps = []; M.mb += L * L * 4 * n * 4 / 3 / 1048576 - b.length * 4 / 3 / 1048576; ok(t);
      })();
    });
  }
  function fechar() { acabou = true; while (filas.length) filas.shift()(); }
  function comecar() {
    var t0 = performance.now(), l = Ativos.lista();
    if (ARQ.some(function (a) { return l.indexOf(a) < 0; })) { fechar(); return; }
    var direto = M.direto = Palco.tem('WEBGL_compressed_texture_etc');
    Promise.all(ARQ.map(function (a) { return Ativos.bytes(a); })).then(function (b) {
      var l = [juntar(b.slice(0, NOMES.length), true), juntar(b.slice(NOMES.length), false)]; ARQ.forEach(Ativos.descartar);
      return direto ? l : Promise.all([descomprimir(l[0], true), descomprimir(l[1], false)]);
    }).then(function (l) {
      if (acabou) return; // demorou demais: o jogo já abriu com o desenho por código
      M.cor = l[0]; M.relevo = l[1]; M.ligado = true; M.ms = performance.now() - t0; fechar();
    }).catch(function (e) { M.cor = M.relevo = null; if (window.console) console.warn('[materiais]', e && e.message); fechar(); });
    setTimeout(function () { if (!acabou) fechar(); }, 12000);
  }
  /** `fn()` já, se a leitura acabou (bem ou mal); senão, quando acabar. */
  function esperar(fn) { if (acabou) fn(); else filas.push(fn); }
  // Onde o reboco descascou, para casas (32) e fachadas (76): duas manchas do grão já somadas, num ladrilho de 16 m. Era uma conta de três leituras por ponto.
  function mancha() {
    if (M.mancha) return M.mancha;
    var L = 512, D = new Uint8Array(L * L), le = Mundo.ruido, x, y;
    for (y = 0; y < L; y++) for (x = 0; x < L; x++) D[y * L + x] = limitar((le(x / L * 5 + 0.11, y / L * 5 + 0.11) * 0.7 + le(x / L * 2 + 0.37, y / L + 0.37) * 0.3 - 0.03 - 0.42) * 2.5, 0, 1) * 255; // só a faixa que decide alguma coisa (0,42 a 0,82), para a beira não fazer degrau
    var t = M.mancha = new THREE.DataTexture(D, L, L, THREE.RedFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }
  /** Põe as texturas no shader `sh`. `descasca`: também a mancha do reboco. Chame só com `ligado`. */
  function ligar(sh, descasca) { sh.uniforms.matCor = { value: M.cor }; sh.uniforms.matRel = { value: M.relevo }; if (descasca) sh.uniforms.matMancha = { value: mancha() }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + GLSL + (descasca ? MANCHA : '')); }

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.materiais = M;
  return { REBOCO: '0.0', TIJOLO: '1.0', CONCRETO: '2.0', MADEIRA: '3.0', TELHA: '4.0', TERRA: '5.0', MATO: '6.0', ASFALTO: '7.0', ROCHA: '8.0', comecar: comecar, esperar: esperar, ligar: ligar, get ligado() { return M.ligado; } };
})();
