// Água: o rio, a represa, os açudes e as poças. Tudo o que é parado e escuro no vale.
//
//   Agua.nivel(x, z)   altura da superfície da água em (x, z), em metros, ou null se ali é seco
//   Agua.fundo(x, z)   profundidade em (x, z), em metros: 0 no seco, uns 5 cm numa poça, até 1,05 no rio
//   Agua.margem(x, z)  distância até a beira do rio, açude ou represa: negativa dentro d'água (poça não conta)
//   Agua.escavar(x, z, y)  o leito e o barranco; é chamada DENTRO de Mundo.altura: pura e barata
//   Agua.perto(x, z)   distância até o centro da poça ou a beira mais próxima, para o som de ambiente (até ~60 m)
//
// Rio e represa saem de `rio` e `agua` do mapa.json; os açudes, da lista daqui; as poças, da semente de
// cada pedaço (mais as do comboio, à mão). O nível do rio só desce, do norte para o sul, e o relevo se
// abre num vale até ele. As estradas passam por cima, em aterro: Estradas.ajustar vem depois.
// UMA chamada de desenho para toda a água: a malha é refeita quando o jogador troca de pedaço.
var Agua = (function () {
  var CEL = 32, LADO = 64, METADE = 1024, TAM = 64, ALCANCE = 46, FUNDO = 1.05, PASSO = 9;
  var MAX_TRI = 1700, N_POCA = 11;
  // [x, z, meio-eixo em x, meio-eixo em z, giro]
  var ACUDES = [[-757, 588, 19, 12, 0.35], [-300, 352, 21, 13, -0.4], [-610, 560, 13, 9, 0.9], [-880, 470, 24, 15, 0.2], [-560, 452, 15, 10, -0.7], [-166, 33, 9.5, 6, 0.15], [-142, 24, 8, 5.4, -0.3]];   // os dois últimos são os tanques do Pesqueiro
  // Poças postas à mão: no comboio, na valeta da rodovia, no pátio do posto e no quintal do sítio.
  // [x, z, comprimento, largura, rumo em graus (0 = ao longo de x)]
  var FIXAS = [[-758.6, 697.6, 1.9, 1.0, 4], [-753.4, 704.6, 1.5, 0.9, 30], [-764.8, 709.6, 5.5, 1.1, 4], [-742, 708.8, 7, 1.2, 4], [-775, 691.2, 5, 1.0, 4], [-728.5, 695.6, 1.7, 1.1, 12], [-717.4, 704.2, 1.3, 0.9, 80], [-748, 690.2, 6, 1.15, 4], [-711.5, 707.2, 9.5, 1.35, 4],
    [-693, 541.5, 2.2, 1.3, 20], [-708.4, 532.4, 1.5, 1.0, 60], [-683, 600, 1.3, 0.8, 90], [-551, 682, 2.3, 1.4, 15], [-566, 683.5, 1.6, 1.0, 70], [-424, 266, 2.4, 1.5, 30], [-415, 254, 1.5, 1.1, 100], [-430.5, 251, 1.7, 1.1, 10]];
  var A = { pronto: false, fazendo: false, rio: [], lagos: [], indice: null, pocas: new Map(), malha: null, cx: 1e9, cz: 1e9, corpos: 0, total: 0, mudou: 0 };
  var o = { s: 1e9, nivel: 0, ret: false, rio: false };                                       // resposta de `beira`, reaproveitada

  function degrau(a, b, v) { v = limitar((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }

  // ── corpos d'água ──────────────────────────────────────────────────────────────────────────
  function preparar() {
    A.pronto = true; A.fazendo = true;                                 // enquanto prepara, o relevo é o cru
    var m = typeof Estradas !== 'undefined' ? Estradas.mapa() : {}, R = m.rio || [], i, k, p, n, seg;
    var ondas = Sorte.de(Mundo.semente, 47, 1), f0 = ondas() * 6.28, f1 = ondas() * 6.28, andou = 0;
    for (i = 0; i < R.length - 1; i++) {
      var a = R[i], b = R[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.sqrt(dx * dx + dz * dz), q = Math.max(1, Math.round(L / PASSO));
      for (k = i ? 1 : 0; k <= q; k++) {
        var t = k / q, x = a[0] + dx * t, z = a[1] + dz * t; andou += L / q;
        // curvas pequenas entre os pontos do mapa, que ficam onde estão
        var solto = Math.sin(Math.PI * t), v = (Math.sin(andou * 0.031 + f0) * 6 + Math.sin(andou * 0.083 + f1) * 2.2) * solto;
        A.rio.push({ x: x - dz / L * v, z: z + dx / L * v, w: (a[2] + (b[2] - a[2]) * t) / 2 * (0.9 + 0.12 * Math.sin(andou * 0.11 + f1)), y: 0, nx: 0, nz: 0 });
      }
    }
    // Nível: a descida que menos mexe no terreno (regressão monótona: blocos que subiriam viram um só, na média).
    var blocos = [];
    for (i = 0; i < A.rio.length; i++) {
      p = A.rio[i]; var e = A.rio[Math.max(0, i - 1)], d = A.rio[Math.min(A.rio.length - 1, i + 1)], ux = d.x - e.x, uz = d.z - e.z, l = Math.sqrt(ux * ux + uz * uz) || 1;
      p.nx = -uz / l; p.nz = ux / l;
      for (n = 0, k = -2; k <= 2; k++) n += Mundo.altura(p.x + p.nx * k * (p.w * 0.5 + 7), p.z + p.nz * k * (p.w * 0.5 + 7)) / 5;
      blocos.push({ y: n - 2, n: 1 });
      while (blocos.length > 1 && blocos[blocos.length - 1].y > blocos[blocos.length - 2].y) { var B1 = blocos.pop(), B0 = blocos[blocos.length - 1]; B0.y = (B0.y * B0.n + B1.y * B1.n) / (B0.n + B1.n); B0.n += B1.n; }
    }
    for (i = 0, k = 0; k < blocos.length; k++) for (n = 0; n < blocos[k].n; n++) A.rio[i++].y = blocos[k].y;
    for (k = 0; k < 30; k++) for (i = A.rio.length - 2; i > 0; i--) A.rio[i].y = (A.rio[i - 1].y + A.rio[i].y + A.rio[i + 1].y) / 3; // sem degrau na água; a média não quebra a descida
    if (m.agua && m.agua.ret) {
      var r = m.agua.ret;
      A.lagos.push({ x: (r[0] + r[1]) / 2, z: (r[2] + r[3]) / 2, hx: (r[1] - r[0]) / 2, hz: (r[3] - r[2]) / 2, c: 1, s: 0, ret: true, y: Serra.LAGO });
    }
    for (i = 0; i < ACUDES.length; i++) {
      var u = ACUDES[i], c = Math.cos(u[4]), s = Math.sin(u[4]), baixo = 1e9;
      for (k = 0; k < 12; k++) { var g = k * Math.PI / 6, ex = Math.cos(g) * (u[2] + 3), ez = Math.sin(g) * (u[3] + 3); baixo = Math.min(baixo, Mundo.altura(u[0] + ex * c - ez * s, u[1] + ex * s + ez * c)); }
      A.lagos.push({ x: u[0], z: u[1], hx: u[2], hz: u[3], c: c, s: s, ret: false, y: baixo - 0.3, giro: u[4] });
    }
    A.indice = new Array(LADO * LADO);
    for (i = 0; i < A.rio.length - 1; i++) { seg = { a: A.rio[i], b: A.rio[i + 1], lago: null }; indexar(seg, (seg.a.x + seg.b.x) / 2, (seg.a.z + seg.b.z) / 2, PASSO * 0.6 + Math.max(seg.a.w, seg.b.w) + ALCANCE, 0, 0); }
    for (i = 0; i < A.lagos.length; i++) { p = A.lagos[i]; indexar({ lago: p }, p.x, p.z, ALCANCE, p.ret ? p.hx : Math.max(p.hx, p.hz), p.ret ? p.hz : Math.max(p.hx, p.hz)); }
    A.fazendo = false;
  }
  function indexar(corpo, x, z, r, ex, ez) {
    for (var cz = Math.max(0, Math.floor((z - ez - r + METADE) / CEL)); cz <= Math.min(LADO - 1, Math.floor((z + ez + r + METADE) / CEL)); cz++)
      for (var cx = Math.max(0, Math.floor((x - ex - r + METADE) / CEL)); cx <= Math.min(LADO - 1, Math.floor((x + ex + r + METADE) / CEL)); cx++) { var k = cz * LADO + cx; (A.indice[k] || (A.indice[k] = [])).push(corpo); }
  }
  /** Distância com sinal até a beira d'água mais próxima (em `o.s`, negativa dentro) e o nível dela (`o.nivel`). */
  function beira(x, z) {
    o.s = 1e9;
    if (!A.pronto) preparar();
    if (A.fazendo) return o;
    var cx = Math.floor((x + METADE) / CEL), cz = Math.floor((z + METADE) / CEL);
    var lista = A.indice[limitar(cz, 0, LADO - 1) * LADO + limitar(cx, 0, LADO - 1)];
    if (lista === undefined) return o;
    for (var i = 0; i < lista.length; i++) {
      var c = lista[i], g = c.lago, s, y;
      if (g) {
        var dx = x - g.x, dz = z - g.z, lx = dx * g.c + dz * g.s, lz = dz * g.c - dx * g.s;
        if (g.ret) { var qx = Math.abs(lx) - g.hx, qz = Math.abs(lz) - g.hz; s = Math.sqrt(Math.max(qx, 0) * Math.max(qx, 0) + Math.max(qz, 0) * Math.max(qz, 0)) + Math.min(0, Math.max(qx, qz)); s += Serra.represa(x, z) + Math.sin(x * 0.07) * 2.5 + Math.sin(z * 0.09 + x * 0.03) * 2; } else {
          var k0 = Math.sqrt(lx * lx / (g.hx * g.hx) + lz * lz / (g.hz * g.hz)), k1 = Math.sqrt(lx * lx / Math.pow(g.hx, 4) + lz * lz / Math.pow(g.hz, 4));
          s = k1 < 1e-6 ? -Math.min(g.hx, g.hz) : k0 * (k0 - 1) / k1; // elipse, boa perto da beira
          s = Math.max(s, -Math.min(g.hx, g.hz)) + Math.sin(Math.atan2(lz, lx) * 3 + g.x) * 0.9;
        }
        y = g.y;
      } else {
        var a = c.a, b = c.b, ex = b.x - a.x, ez = b.z - a.z, t = limitar(((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez), 0, 1), px = x - a.x - ex * t, pz = z - a.z - ez * t;
        s = Math.sqrt(px * px + pz * pz) - (a.w + (b.w - a.w) * t); y = a.y + (b.y - a.y) * t;
      }
      if (s < o.s) { o.s = s; o.nivel = y; o.ret = !!(g && g.ret); o.rio = !g; }
    }
    return o;
  }
  /** O relevo com o leito e o barranco: dentro, o fundo; fora, o terreno desce até a água sem fazer paredão. */
  function escavar(x, z, y) {
    beira(x, z);
    var s = o.s, n = o.nivel;
    if (s > ALCANCE) return y;
    if (s <= 0) return n - FUNDO * (1 - Math.pow(1 - Math.min(1, -s / 5.5), 2));
    var teto = n + 0.05 + s * 0.2 + s * s * 0.016, chao = n + Math.min(0.5, s * 0.2);
    if (y > teto) { var k = degrau(ALCANCE - 14, ALCANCE, s); y = teto + (y - teto) * k; }
    if (y < chao) y += (chao - y) * (1 - degrau(5, 32, s));
    return y;
  }

  // ── poças ──────────────────────────────────────────────────────────────────────────────────
  function chave(cx, cz) { return (cx + 512) * 1024 + cz + 512; }
  /** Altura do chão DESENHADO: a mesma célula de 4 m e a mesma diagonal de 42-pedacos. */
  function naMalha(x, z) {
    var i = Math.floor(x / 4), j = Math.floor(z / 4), u = x / 4 - i, v = z / 4 - j, b = Mundo.terreno(i * 4 + 4, j * 4), c = Mundo.terreno(i * 4, j * 4 + 4), a;
    if (u + v < 1) { a = Mundo.terreno(i * 4, j * 4); return a + (b - a) * u + (c - a) * v; }
    a = Mundo.terreno(i * 4 + 4, j * 4 + 4); return a + (c - a) * (1 - u) + (b - a) * (1 - v);
  }
  function porPoca(l, x, z, rx, rz, giro, naPista) {
    var c = Math.cos(giro), s = Math.sin(giro), y = naMalha(x, z), k;
    for (k = 0; k < 4; k++) { var ex = k < 2 ? (k ? -rx : rx) : 0, ez = k < 2 ? 0 : (k === 3 ? -rz : rz); var bx = x + ex * c - ez * s, bz = z + ex * s + ez * c; if (Math.abs(naMalha(bx, bz) - y) > (naPista ? 0.1 : 0.16) || Estradas.calcadaEm(x + (bx - x) * 1.2, z + (bz - z) * 1.2) >= 0) return false; } // ladeira não junta água
    l.push({ x: x, z: z, rx: rx, rz: rz, c: c, s: s, y: y + (naPista ? 0.05 : 0.0), pista: naPista });
    return true;
  }
  function pocasDe(cx, cz) {
    var id = chave(cx, cz), l = A.pocas.get(id), i, k;
    if (l) return l;
    l = [];
    if (A.pocas.size > 220) A.pocas.clear();
    A.pocas.set(id, l);
    if (typeof Estradas === 'undefined') return l;
    for (i = 0; i < FIXAS.length; i++) { var f = FIXAS[i]; if (Math.floor(f[0] / TAM) === cx && Math.floor(f[1] / TAM) === cz) porPoca(l, f[0], f[1], f[2], f[3], f[4] * Math.PI / 180, Estradas.ocupa(f[0], f[1], 0)); }
    var s = Sorte.de(Mundo.semente + 47, cx, cz), quer = 2 + Math.floor(s() * 3);
    for (k = 0; k < 16 && quer > 0; k++) {
      var x = (cx + 0.08 + s() * 0.84) * TAM, z = (cz + 0.08 + s() * 0.84) * TAM, r = 0.7 + s() * s() * 1.9, e = 0.55 + s() * 0.35, g = s() * 3.14;
      var pista = Estradas.ocupa(x, z, 0), livre = !pista && !Estradas.ocupa(x, z, 3);
      if (!pista && (!livre || k < 5 || (typeof Construcoes !== 'undefined' && Construcoes.ocupa && Construcoes.ocupa(x, z, r + 1)))) continue; // as primeiras tentativas são só para a pista
      if (beira(x, z).s < 5) continue;
      if (pista) r = Math.min(r, 1.3);
      if (porPoca(l, x, z, r, r * e, g, pista)) quer--;
    }
    return l;
  }
  /** Poça que cobre (x, z), ou null. `folga` aumenta a poça, em metros. */
  function pocaEm(x, z, folga) {
    var l = pocasDe(Math.floor(x / TAM), Math.floor(z / TAM));
    for (var i = 0; i < l.length; i++) { var p = l[i], dx = x - p.x, dz = z - p.z, u = (dx * p.c + dz * p.s) / (p.rx * 0.86 + folga), v = (dz * p.c - dx * p.s) / (p.rz * 0.86 + folga); if (u * u + v * v < 1) return p; }
    return null;
  }

  function nivel(x, z) {
    if (x < -600 && z < -700 && z > -730) return Serra.agua(x, z);       // a fonte, dentro da mina
    beira(x, z);
    if (o.s < 1.5 && !(A.vazio && o.ret)) { var n = o.nivel; if (Mundo.altura(x, z) < n) return n; }
    var p = pocaEm(x, z, 0);
    return p ? Math.max(p.y, Mundo.altura(x, z)) + 0.02 : null;
  }
  function fundo(x, z) {
    beira(x, z);
    if (o.s < 1.5 && !(A.vazio && o.ret)) { var n = o.nivel, d = n - Mundo.altura(x, z); if (d > 0) return d; }
    return pocaEm(x, z, 0) ? 0.05 : 0;
  }
  function margem(x, z) { return beira(x, z).s; }
  /** Pontos da beira do rio e dos açudes dentro do quadrado de canto (x0, z0) e lado `l`: onde o mato alto nasce. */
  function beiras(x0, z0, l) {
    var L = [], i, k; beira(0, 0);
    function por(x, z) { if (x >= x0 && x < x0 + l && z >= z0 && z < z0 + l) L.push([x, z]); }
    for (i = 0; i < A.rio.length; i++) { var a = A.rio[i]; if (a.x < x0 - 30 || a.x > x0 + l + 30 || a.z < z0 - 30 || a.z > z0 + l + 30) continue; for (k = -1; k <= 1; k += 2) por(a.x + a.nx * k * (a.w - 0.6), a.z + a.nz * k * (a.w - 0.6)); }
    for (i = 0; i < A.lagos.length; i++) { var g = A.lagos[i]; if (g.ret) continue; for (k = 0; k < 16; k++) { var q = k * Math.PI / 8 + 0.2, lx = Math.cos(q) * (g.hx - 0.7), lz = Math.sin(q) * (g.hz - 0.7); por(g.x + lx * g.c - lz * g.s, g.z + lx * g.s + lz * g.c); } }
    return L;
  }
  /** O meio do rio arrasta: quanto (x, z) passou dos 3,5 m de beira. Quem está numa ponte (acima da água) não conta, nem o pé da represa. */
  function correnteza(x, z, y) { if (z < -800) return 0; beira(x, z); return o.s < -3.5 && o.rio && !(y > o.nivel + 0.3) ? -3.5 - o.s : 0; }
  /** Nada nasce dentro d'água nem dentro de poça (para Mundo.ocupado). */
  function ocupa(x, z, folga) { if (A.calada) return false; var f = Number.isFinite(folga) ? folga : 0; return beira(x, z).s < 0.3 + f * 0.6 || !!pocaEm(x, z, Math.min(f, 0.5) * 0.5); }
  /** O que mais ocupa o lugar, sem contar a própria água: para quem nasce nela. */
  function ocupadoPorOutro(x, z, folga) { A.calada = true; var r = Mundo.ocupado(x, z, folga); A.calada = false; return r; }
  /** Quanto o chão é lama em (x, z), pela água por perto: 0..1. */
  function lama(x, z) { beira(x, z); return o.s > 5 ? 0 : 1 - degrau(0.4, 5, o.s); }
  function perto(x, z) {
    var d = Math.max(0, beira(x, z).s), cx = Math.floor(x / TAM), cz = Math.floor(z / TAM);
    var l = pocasDe(cx, cz);
    for (var i = 0; i < l.length; i++) d = Math.min(d, Math.max(0, Math.sqrt((l[i].x - x) * (l[i].x - x) + (l[i].z - z) * (l[i].z - z)) - l[i].rx));
    return d;
  }

  // ── a malha: tudo o que há em volta do jogador, numa geometria só ─────────────────────────────
  // aAgua = [borda (0 = beira, 1 = longe dela), profundidade, 1 corpo grande | 0 poça, sorte]
  // aCor  = cor do lixo que boia (alfa 0 = é água)
  var P = new Float32Array(MAX_TRI * 9), D = new Float32Array(MAX_TRI * 12), C = new Uint8Array(MAX_TRI * 12), nv = 0, cheio = false;
  var ralo = null; // quando há, os corpos d'água vão para ele e não para a malha (`esconder`)
  function v(x, y, z, borda, prof, grande, sorte, cor) {
    if (ralo) { ralo(x, z, borda); return; }
    var a = nv * 3, b = nv * 4;
    P[a] = x; P[a + 1] = y; P[a + 2] = z; D[b] = borda; D[b + 1] = prof; D[b + 2] = grande; D[b + 3] = sorte;
    C[b] = cor ? cor >> 16 & 255 : 0; C[b + 1] = cor ? cor >> 8 & 255 : 0; C[b + 2] = cor ? cor & 255 : 0; C[b + 3] = cor ? 255 : 0;
    nv++;
  }
  function cabe(n) { if (ralo || nv + n * 3 <= MAX_TRI * 3) return true; cheio = true; return false; }
  // fora da beira é seco mesmo que o chão esteja mais baixo (o corte de uma estrada ao pé da barragem)
  function borda(x, z, p) { var s = beira(x, z).s, b = p / 0.4; return limitar(s > 0.5 ? Math.min(b, -s * 0.4) : b, -1, 1); }
  function corpo(x, z, y) { var p = y - Mundo.terreno(x, z); v(x, y, z, borda(x, z, p), p, 1, 0, 0); }
  // Trecho do rio: seis pontos de uma margem à outra, medidos uma vez só: [x, z, borda, profundidade]
  var CORTE = [-1.0, -0.82, -0.35, 0.35, 0.82, 1.0];
  function corte(a) {
    if (a.corte) return a.corte;
    a.corte = new Float32Array(24);
    for (var k = 0; k < 6; k++) { var f = CORTE[k] * a.w + (k ? k === 5 ? 2.5 : 0 : -2.5), x = a.x + a.nx * f, z = a.z + a.nz * f, p = a.y - Mundo.altura(x, z); a.corte[k * 4] = x; a.corte[k * 4 + 1] = z; a.corte[k * 4 + 2] = borda(x, z, p); a.corte[k * 4 + 3] = p; }
    return a.corte;
  }
  function doCorte(c, k, y) { v(c[k * 4], y, c[k * 4 + 1], c[k * 4 + 2], c[k * 4 + 3], 1, 0, 0); }
  // Beira da poça, medida uma vez só: N_POCA + 1 pontos (x, y, z) e, no fim, a altura do meio
  function anelDe(p) {
    if (p.anel) return p.anel;
    p.anel = new Float32Array(N_POCA * 3 + 4);
    for (var w = 0; w <= N_POCA; w++) { var t = w / N_POCA * 6.2832, lx = Math.cos(t) * p.rx * 1.15, lz = Math.sin(t) * p.rz * 1.15, x = p.x + lx * p.c - lz * p.s, z = p.z + lx * p.s + lz * p.c; p.anel[w * 3] = x; p.anel[w * 3 + 1] = naMalha(x, z) + (p.pista ? 0.055 : 0.012); p.anel[w * 3 + 2] = z; }
    p.anel[N_POCA * 3 + 3] = naMalha(p.x, p.z) + (p.pista ? 0.055 : 0.012);
    return p.anel;
  }
  // quatro cantos em volta (a e b na altura ya, c e d na yb)
  function quadro(ax, az, bx, bz, cx, cz, dx, dz, ya, yb) { if (!cabe(2)) return; corpo(ax, az, ya); corpo(bx, bz, ya); corpo(cx, cz, yb); corpo(ax, az, ya); corpo(cx, cz, yb); corpo(dx, dz, yb); }
  function tabua(x, y, z, comp, larg, giro, cor, alto) { // lixo: uma chapa boiando, um pouco torta
    if (!cabe(2)) return;
    var c = Math.cos(giro), s = Math.sin(giro), ux = c * comp, uz = s * comp, wx = -s * larg, wz = c * larg, t = alto || 0.02;
    v(x - ux - wx, y + t * 0.4, z - uz - wz, 1, 1, 1, 0, cor); v(x - ux + wx, y + t, z - uz + wz, 1, 1, 1, 0, cor); v(x + ux + wx, y + t * 1.6, z + uz + wz, 1, 1, 1, 0, cor);
    v(x - ux - wx, y + t * 0.4, z - uz - wz, 1, 1, 1, 0, cor); v(x + ux + wx, y + t * 1.6, z + uz + wz, 1, 1, 1, 0, cor); v(x + ux - wx, y + t, z + uz - wz, 1, 1, 1, 0, cor);
  }
  var LIXO = [0x6b5a42, 0x7d6a4c, 0x4d5a3a, 0x9aa3a0, 0x8a4b36, 0x57633f];
  function lixo(x, z, y, s) {
    var t = s();
    if (Mundo.altura(x, z) > y - 0.12) return;
    if (t < 0.4) tabua(x, y, z, 0.5 + s() * 0.7, 0.07 + s() * 0.06, s() * 3.14, LIXO[Math.floor(s() * 2)], 0.03);
    else if (t < 0.75) for (var i = 0; i < 3; i++) tabua(x + (s() - 0.5) * 1.6, y, z + (s() - 0.5) * 1.6, 0.05 + s() * 0.1, 0.05 + s() * 0.05, s() * 3.14, LIXO[2 + (s() < 0.5 ? 0 : 3)], 0.015); // folhas
    else tabua(x, y, z, 0.15, 0.07, s() * 3.14, LIXO[3 + Math.floor(s() * 2)], 0.05);     // garrafa, lata
  }
  /** Os rios e os lagos a menos de `longe` do ponto. */
  function corpos(px, pz, longe) {
    var i, k, j, s;
    for (i = 0; i < A.rio.length - 1; i++) {
      var a = A.rio[i], b = A.rio[i + 1];
      if (Math.abs(a.x - px) > longe || Math.abs(a.z - pz) > longe) continue;
      var ca = corte(a), cb = corte(b);
      for (k = 0; k < 5 && cabe(2); k++) { doCorte(ca, k, a.y); doCorte(ca, k + 1, a.y); doCorte(cb, k + 1, b.y); doCorte(ca, k, a.y); doCorte(cb, k + 1, b.y); doCorte(cb, k, b.y); }
      s = Sorte.de(Mundo.semente, i, 471);
      if (!ralo && s() < 0.35) { k = (s() * 2 - 1) * a.w * 0.8; lixo(a.x + a.nx * k, a.z + a.nz * k, a.y, s); }
    }
    for (i = 0; i < A.lagos.length; i++) {
      var g = A.lagos[i];
      if (Math.abs(g.x - px) > longe + g.hx || Math.abs(g.z - pz) > longe + g.hz) continue;
      if (g.ret) { // a última fileira acaba dentro da barragem
        if (A.vazio) continue; var fz = g.z + g.hz + 23;
        for (var x = g.x - g.hx - 6; x < g.x + g.hx + 6; x += 15) for (var z = g.z - g.hz - 6; z < fz; z += 15) if (Math.abs(x - px) < longe && Math.abs(z - pz) < longe) { var zb = Math.min(z + 15, fz); quadro(x, z, x, zb, x + 15, zb, x + 15, z, g.y, g.y); }
      } else {
        var AN = [0, 0.55, 0.88, 1.0], N = 18;
        for (j = 0; j < 3; j++) for (k = 0; k < N; k++) {
          var q0 = k / N * 6.2832, q1 = (k + 1) / N * 6.2832, r0 = AN[j], r1 = AN[j + 1], e0 = 0, e1 = j === 2 ? 2.4 : 0;
          function em(q, r, e) { var lx = Math.cos(q) * (g.hx * r + e), lz = Math.sin(q) * (g.hz * r + e); return [g.x + lx * g.c - lz * g.s, g.z + lx * g.s + lz * g.c]; }
          var p0 = em(q0, r0, e0), p1 = em(q0, r1, e1), p2 = em(q1, r1, e1), p3 = em(q1, r0, e0);
          if (j) quadro(p0[0], p0[1], p3[0], p3[1], p2[0], p2[1], p1[0], p1[1], g.y, g.y); else if (cabe(1)) { corpo(p0[0], p0[1], g.y); corpo(p2[0], p2[1], g.y); corpo(p1[0], p1[1], g.y); }
        }
        s = Sorte.de(Mundo.semente, i, 472);
        if (!ralo) for (k = 0; k < 5; k++) { var t = s() * 6.28, rr = Math.sqrt(s()) * 0.85, lx = Math.cos(t) * g.hx * rr, lz = Math.sin(t) * g.hz * rr; lixo(g.x + lx * g.c - lz * g.s, g.z + lx * g.s + lz * g.c, g.y, s); }
      }
    }
  }
  /**
   * Debaixo da água funda (alfa 0,97) ninguém vê o leito: marca em `m` (meio metro por ponto, `n` × `n` no pedaço) onde ela o esconde
   * com certeza, e ali o chão só grava a profundidade (44, máscara da pista). Sem isto cada ponto do açude pagava os dois sombreadores.
   */
  function esconder(cx, cz, m, n) {
    if (!A.pronto) preparar();
    var x0 = cx * TAM, z0 = cz * TAM, q = n / TAM, T = [], achou = 0, i, j;
    for (i = 0; i < 9 && !achou; i++) if (beira(x0 + TAM * (i % 3) / 2, z0 + TAM * Math.floor(i / 3) / 2).s < 24) achou = 1;
    if (!achou || A.fazendo) return 0;
    achou = 0;
    ralo = function (x, z, b) {
      T.push((x - x0) * q - 0.5, (z - z0) * q - 0.5, b); if (T.length < 9) return;
      var ax = T[0], az = T[1], ab = T[2], bx = T[3] - ax, bz = T[4] - az, bb = T[5] - ab, ex = T[6] - ax, ez = T[7] - az, eb = T[8] - ab, D = bx * ez - bz * ex; T.length = 0;
      if (Math.max(ab, ab + bb, ab + eb) < 0.8 || Math.abs(D) < 1e-6) return; // 0,8: o que a beira torta do sombreador não come
      var i0 = Math.max(0, Math.ceil(ax + Math.min(0, bx, ex))), i1 = Math.min(n - 1, Math.floor(ax + Math.max(0, bx, ex))), j1 = Math.min(n - 1, Math.floor(az + Math.max(0, bz, ez)));
      for (j = Math.max(0, Math.ceil(az + Math.min(0, bz, ez))); j <= j1; j++) for (i = i0; i <= i1; i++) {
        var u = ((i - ax) * ez - (j - az) * ex) / D, w = (bx * (j - az) - bz * (i - ax)) / D; if (u < -1e-4 || w < -1e-4 || u + w > 1.0001 || ab + bb * u + eb * w < 0.8) continue;
        if (!m[j * n + i]) { m[j * n + i] = 255; achou++; }
      }
    };
    try { corpos(x0 + TAM / 2, z0 + TAM / 2, TAM / 2 + 32); } finally { ralo = null; }
    return achou;
  }
  function refazer(px, pz) {
    var i, k, j;
    nv = 0; cheio = false; corpos(px, pz, 200);
    if (Serra.perto(px, pz)) { var N = Serra.mina, yf = N.AGUA; for (k = 0; k < 4; k++) for (j = 0; j < 4; j++) { // a água da Galeria 9
      var xa = N.X - N.LARGA + k * 3.5, za = N.ZF + j * 5.6; if (!cabe(2)) break; [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]].forEach(function (q) { var zz = za + q[1] * 5.6; v(xa + q[0] * 3.5, yf, zz, limitar((yf - Serra.piso(zz)) / 0.3, -1, 1), Math.max(0, yf - Serra.piso(zz)), 1, 0, 0); }); } }
    A.corpos = nv;
    // poças, de perto para longe: na qualidade baixa só as primeiras são desenhadas
    var cx = Math.floor(px / TAM), cz = Math.floor(pz / TAM);
    for (var anel = 0; anel <= 2; anel++) for (j = -anel; j <= anel; j++) for (i = -anel; i <= anel; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== anel) continue;
      var l = pocasDe(cx + i, cz + j);
      for (k = 0; k < l.length; k++) if (cabe(N_POCA)) {
        var p = l[k], so = (p.x * 0.37 + p.z * 0.71) % 1, ys = anelDe(p), yc = ys[N_POCA * 3 + 3], w;
        for (w = 0; w < N_POCA; w++) { v(p.x, yc, p.z, 1, 0.12, 0, so, 0); v(ys[w * 3 + 3], ys[w * 3 + 4], ys[w * 3 + 5], 0, 0, 0, so, 0); v(ys[w * 3], ys[w * 3 + 1], ys[w * 3 + 2], 0, 0, 0, so, 0); }
      }
    }
    A.total = nv; A.mudou++;
    var at = A.malha.geometry.attributes;
    Pedacos.enviar(at.position, faixas[0], nv * 3); Pedacos.enviar(at.aAgua, faixas[1], nv * 4); Pedacos.enviar(at.aCor, faixas[2], nv * 4);
  }
  var faixas = [{ start: 0, count: 0 }, { start: 0, count: 0 }, { start: 0, count: 0 }];

  // ── material ───────────────────────────────────────────────────────────────────────────────
  // Escreve cor de TELA, como o céu: o reflexo é a própria função do céu e da névoa olhada ao contrário
  // (a serra vem junto), escurecida rente ao horizonte (o barranco e o mato da outra margem) e mais forte
  // de lado que de cima. Sem segundo desenho da cena.
  function material() {
    return new THREE.ShaderMaterial({
      name: 'agua', transparent: true, depthWrite: false, fog: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, side: THREE.DoubleSide,
      defines: { ARV: N_ARV, ONDAS: N_ONDA },
      uniforms: Palco.uniformes({ solo: { value: Mundo.texSolo }, texSombra: { value: Pedacos.texSombra }, ceuDados: Palco.ceuDados, vento: Vegetacao.vento, arvA: U.arvA, arvB: U.arvB, arvC: U.arvC, arvX: U.arvX, arvZ: U.arvZ, arvL: U.arvL, arvT: U.arvT, ondas: U.ondas, mexida: U.mexida, roda: U.roda }),
      vertexShader: [
        'attribute vec4 aAgua; attribute vec4 aCor; varying vec4 vAgua; varying vec4 vCor; varying vec2 vXZ; varying vec3 vHora; uniform vec4 clima[ 9 ];', '#include <fog_pars_vertex>',
        'void main() {', '  vAgua = aAgua; vCor = aCor; vXZ = position.xz; vHora = pow( clima[ 1 ].rgb, vec3( 0.4545 ) );', '  vec4 mvPosition = viewMatrix * vec4( position, 1.0 );', '  gl_Position = projectionMatrix * mvPosition;', '#include <fog_vertex>', '}'].join('\n'),
      fragmentShader: [
        'uniform sampler2D solo; uniform sampler2D texSombra; uniform float tempo; varying vec4 vAgua; varying vec4 vCor; varying vec2 vXZ; varying vec3 vHora;', 'uniform vec4 ceuDados[ 7 ]; uniform vec4 arvA[ ARV ]; uniform vec4 arvX[ ARV / 4 ]; uniform vec4 arvZ[ ARV / 4 ]; uniform vec4 arvL[ ARV / 4 ]; uniform vec4 arvT[ ARV / 4 ]; uniform vec4 arvB[ ARV ]; uniform vec3 arvC[ ARV ]; uniform vec4 ondas[ ONDAS ]; uniform float mexida; uniform vec3 roda;', '#include <fog_pars_fragment>', Vegetacao.VENTO_GLSL,
        // anéis da chuva: em cada casa da malha uma gota cai, abre e some, fora de compasso com as outras
        'vec3 anel( vec2 p, float ritmo ) {',
        '  vec2 casa = floor( p ); vec3 s = fract( casa.xyx * vec3( 0.1031, 0.1030, 0.0973 ) ); s += dot( s, s.yzx + 33.33 ); vec2 k = fract( ( s.xx + s.yz ) * s.zy );',
        '  float vez = tempo * ritmo + k.x * 7.0, f = fract( vez ); k = 0.3 + 0.4 * fract( k + floor( vez ) * vec2( 0.37, 0.61 ) );',
        '  vec2 v = fract( p ) - k; float l = length( v ), a = ( l - f * 0.3 ) * 34.0, e = max( 1.0 - a * a * 0.033, 0.0 );',
        '  return vec3( v / max( l, 0.01 ) * sin( a ), 1.0 ) * ( e * e * ( 1.0 - f ) );',
        '}',
        'void main() {',
        '  float nd = length( vNevoa ); vec3 d = vNevoa / max( nd, 0.001 );',
        '  float grande = vAgua.z, liso = 1.0 / ( 1.0 + nd * 0.05 );',
        '  vec2 som = texture2D( texSombra, vXZ * ' + (1 / Pedacos.periodoSombra).toFixed(8) + ' ).rg;',
        '  float sol = 1.0 - som.r * 0.9;',
        '  float n1 = texture2D( solo, vXZ * 0.052 + vAgua.w ).a, n2 = texture2D( solo, vXZ * 0.31 + tempo * 0.0011 * grande ).a;',
        '  float borda = vAgua.x + ( n1 - 0.5 ) * mix( 1.15, 0.5, grande ) + ( n2 - 0.5 ) * 0.3;',
        '  float agua = smoothstep( 0.16, 0.3, borda ), lama = smoothstep( mix( 0.02, -0.5, grande ), 0.2, borda );',
        '  if ( lama < 0.02 && vCor.a < 0.5 ) discard;',
        '  float a = mix( lama * mix( 0.62, 0.8, grande ), 0.97, agua );',
        '  if ( nd >= fogFar && vCor.a < 0.5 ) { gl_FragColor = vec4( nevoaCor( d ), a ); return; }', // além da vista (60 m na tempestade) só a névoa chega: nada do resto se vê
        '  vec3 hora = vHora, luz = ( vec3( 0.52, 0.55, 0.58 ) + vec3( 0.56, 0.47, 0.34 ) * mix( 0.55, sol, clima[ 8 ].x ) ) * ( 1.0 - 0.3 * som.g ) * hora;',
        // água parada: o reflexo mal treme, até a rajada passar por cima (a mesma do capim) e arrepiar a pele dela
        '  vec2 o1 = texture2D( solo, vXZ * 0.17 + vec2( tempo * 0.006, tempo * 0.004 ) ).ga - 0.5, o2 = texture2D( solo, vXZ * 0.043 - vec2( tempo * 0.003, 0.0 ) ).ag - 0.5;',
        '  vec3 r = normalize( vec3( d.x + ( o1.x * 0.07 + o2.x * 0.05 ) * liso, max( -d.y, 0.0 ) + 0.012 + abs( o1.y ) * 0.05 * liso, d.z + ( o1.y * 0.07 + o2.y * 0.05 ) * liso ) );',
        '  float placa = smoothstep( 0.57, 0.66, n1 * 0.72 + n2 * 0.28 + ( 1.0 - smoothstep( 0.2, 1.3, vAgua.y ) ) * 0.05 ) * grande;',
        '  float raj = rajadaEm( vXZ, tempo ) * grande * ( 1.0 - placa * 0.8 ); vec2 arr = vec2( 0.0 );',
        '  if ( nd < 90.0 ) { vec2 q = vXZ + o2 * 2.2; float f1 = 1.0 - smoothstep( 30.0, 90.0, nd ), f2 = 1.0 - smoothstep( 9.0, 34.0, nd );',
        '    arr = ( vec2( 0.89, 0.45 ) * cos( dot( q, vec2( 1.87, 0.95 ) ) - tempo * 1.5 ) + vec2( 0.55, 0.83 ) * cos( dot( q, vec2( 1.9, 2.9 ) ) - tempo * 2.1 ) ) * 0.018 * f1;',
        '    if ( nd < 34.0 ) arr += ( vec2( 0.97, 0.24 ) * cos( dot( q, vec2( 7.3, 1.8 ) ) - tempo * 3.4 ) + vec2( 0.62, 0.78 ) * cos( dot( q, vec2( 7.1, 8.9 ) ) - tempo * 4.1 ) + vec2( 0.95, -0.31 ) * cos( dot( q, vec2( 12.6, -4.1 ) ) - tempo * 4.9 ) ) * 0.014 * f2;',
        '    arr *= ( 0.35 + 1.15 * raj ) * mix( 0.12, 1.0, grande ); }',
        // quem pisa, cai ou salta: um punhado de rodas que abrem e morrem
        '  float crista = 0.0;',
        '  if ( mexida > 0.5 && nd < 40.0 && distance( vXZ, roda.xy ) < roda.z ) for ( int i = 0; i < ONDAS; i ++ ) { float id = tempo - ondas[ i ].z; if ( id < 0.0 || id > 3.2 || ondas[ i ].w <= 0.0 ) continue;',
        '    vec2 v = vXZ - ondas[ i ].xy; float l = length( v ), a = ( l - id * 1.15 ) * 8.5, k = exp( -a * a * 0.05 ) * ( 1.0 - id / 3.2 ) * ondas[ i ].w / ( 1.0 + l * 0.7 ); arr += v / max( l, 0.05 ) * sin( a ) * k * 0.34; crista += max( cos( a ), 0.0 ) * k; }',
        '  r = normalize( r + vec3( arr.x, abs( arr.x + arr.y ) * 0.35, arr.y ) );',
        '  vec3 pingo = vec3( 0.0 );',
        '  if ( clima[ 8 ].y > 0.01 && nd < 26.0 ) { pingo = ( anel( vXZ * 2.3, 1.3 ) + anel( vXZ * 1.7 + 7.3, 1.0 ) + anel( vXZ * 3.1 + 3.1, 1.6 ) ) * clima[ 8 ].y * ( 1.0 - smoothstep( 9.0, 26.0, nd ) ); r = normalize( r + vec3( pingo.x, abs( pingo.x + pingo.y ) * 0.6, pingo.y ) * 0.42 ); }',
        '  vec3 refl = nevoaCor( r ) + clima[ 8 ].z * vec3( 0.2, 0.22, 0.26 );',
        // cada coisa do reflexo só se lê onde aparece: na divisa o peso dela já é zero
        '  if ( r.y > 0.05 ) refl = mix( refl, ceuDados[ 1 ].rgb * vec3( 0.93, 0.94, 0.96 ), smoothstep( 0.45, 0.7, texture2D( solo, r.xz / ( r.y + 0.2 ) * 0.085 + vec2( 0.0011, -0.0006 ) * tempo ).a ) * smoothstep( 0.05, 0.3, r.y ) * 0.6 );',
        '  if ( r.y < 0.27 ) { float giro = atan( r.x, r.z ), mato = texture2D( solo, vec2( giro * 0.8, 0.3 ) ).a * 0.7 + texture2D( solo, vec2( giro * 3.7, 0.7 ) ).b * 0.3;', // o que cresce na outra margem, de cabeça para baixo
        '  refl *= mix( 1.0, 0.55, ( 1.0 - smoothstep( 0.02, 0.07 + 0.2 * mato, r.y ) ) * mix( 0.45, 1.0, grande ) ); }',
        // as árvores da margem: copa de bola achatada e tronco, procurados na direção do reflexo
        '  float rh = max( length( r.xz ), 0.05 ); vec2 ru = r.xz / rh; float sobe = r.y / rh;',
        '  if ( grande > 0.5 ) for ( int g4 = 0; g4 < ARV / 4; g4 ++ ) {', // quatro de uma vez: quase todo ponto não vê nenhuma
        '   vec4 tx = arvX[ g4 ] - vXZ.x, tz = arvZ[ g4 ] - vXZ.y, a4 = tx * ru.x + tz * ru.y, d4 = tx * ru.y - tz * ru.x, v4 = step( abs( d4 ), arvL[ g4 ] ) * step( 0.5, a4 ) * step( a4 * sobe, arvT[ g4 ] );',
        '   if ( dot( v4, v4 ) > 0.5 ) for ( int k = 0; k < 4; k ++ ) { if ( v4[ k ] < 0.5 ) continue; int i = g4 * 4 + k; vec4 A = arvA[ i ]; float ao = a4[ k ], de = d4[ k ], al = ao * sobe;',
        '    vec4 B = arvB[ i ]; float gr = ( texture2D( solo, vec2( de, al ) * 0.21 + A.xy * 0.13 ).b - 0.45 ) * 1.5;',
        '    vec2 e = vec2( de / A.w, ( al - A.z ) / B.x ); float copa = 1.0 - smoothstep( 0.72, 1.05, length( e ) + gr * 0.55 ), tr = ( 1.0 - smoothstep( B.y * 0.7, B.y * 1.4 + ao * 0.006, abs( de + sin( al * 0.9 + A.x ) * 0.12 ) ) ) * step( al, A.z ) * step( B.z, al );',
        '    vec3 cor = mix( vec3( 0.2, 0.17, 0.14 ), arvC[ i ] * ( 0.62 + 0.5 * clamp( e.y * 0.6 + 0.5 + gr, 0.0, 1.0 ) ), copa ) * luz; float lg = clamp( ( nd + ao - fogNear ) / ( fogFar - fogNear ), 0.0, 1.0 );',
        '    refl = mix( refl, cor, max( copa, tr * 0.8 ) * ( 1.0 - lg * lg ) * 0.86 ); } }',
        '  float F = 1.0 - clamp( -d.y - dot( d.xz, arr ) * 1.6, 0.0, 1.0 ); F = 0.1 + 0.8 * F * F * F;',
        '  vec3 turva = mix( mix( vec3( 0.17, 0.145, 0.105 ), vec3( 0.34, 0.29, 0.19 ), grande ), vec3( 0.13, 0.145, 0.10 ), smoothstep( 0.03, 0.55, vAgua.y ) ) * luz;',
        '  vec3 c = mix( turva, refl * mix( 0.78, 0.72 + 0.28 * sol, grande ), F );',
        '  float g = max( dot( r, nevoa[ 0 ] ), 0.0 );',
        '  if ( g > 0.8 ) c += ceuDados[ 6 ].rgb * ( pow( g, 420.0 ) * 0.9 + pow( g, 36.0 ) * 0.13 ) * sol * ceuDados[ 3 ].w;',
        '  if ( ceuDados[ 2 ].w > 0.01 ) { g = max( dot( r, ceuDados[ 4 ].xyz ), 0.0 ); c += vec3( 0.62, 0.74, 0.95 ) * ( pow( g, 300.0 ) * 0.9 + pow( g, 24.0 ) * 0.1 ) * ceuDados[ 2 ].w * sol; }', // o rastro da lua
        '  c += hora * ( pingo.z * 0.1 + crista * 0.16 ) * agua; c *= 1.0 - 0.1 * raj;',
        // nata de limo em placas, na água grande e perto da beira; espuma suja encostada na lama
        '  if ( placa > 0.01 ) { float folha = nd > 24.0 ? 0.5 : mix( 0.5, texture2D( solo, vXZ * 0.83 ).b * 0.6 + texture2D( solo, vXZ.yx * 2.3 ).b * 0.4, 1.0 - smoothstep( 5.0, 24.0, nd ) );', // perto, o tapete é de folhinhas
        '  c = mix( c, mix( vec3( 0.17, 0.21, 0.09 ), vec3( 0.46, 0.52, 0.25 ), smoothstep( 0.25, 0.75, folha ) ) * luz * ( 0.9 + 0.4 * o1.x ), placa * mix( 0.8, smoothstep( 0.2, 0.42, folha ), 0.45 ) ); }',
        '  if ( borda > 0.2 && borda < 0.5 ) { float esp = smoothstep( 0.2, 0.3, borda ) * ( 1.0 - smoothstep( 0.32, 0.5, borda ) ) * smoothstep( 0.5, 0.62, texture2D( solo, vXZ * 0.9 ).g );',
        '  c = mix( c, vec3( 0.70, 0.68, 0.58 ) * luz, esp * 0.3 * mix( 0.35, 1.0, grande ) ); }',
        '  vec3 barro = vec3( 0.235, 0.18, 0.12 ) * luz + refl * 0.1 * F;', // a beira molhada
        '  c = mix( barro, c, agua );',
        '  if ( vCor.a > 0.5 ) { c = vCor.rgb * luz * ( 0.75 + 0.5 * n2 ); a = 1.0; }',
        '  float cl = noTunel( cameraPosition + vNevoa ).x; c *= cl;', // o escuro da mina apaga o céu na água, não as lâmpadas
        '  c += ( vec3( 0.05 ) + turva ) * min( luzesDePerto( cameraPosition + vNevoa, vec3( 0.0, 1.0, 0.0 ) ), vec3( 1.2 ) ) * 0.75;',
        '  if ( cl < 0.5 ) { vec2 q = ( cameraPosition + vNevoa ).xz - vec2( -620.0, -723.4 ); float b = dot( q, q ); c += vec3( 0.16, 0.36, 0.4 ) * ( exp( -b * 0.22 ) + 0.34 * exp( -b * 0.022 ) ) * ( 0.65 + 0.7 * n2 + o1.x ) * ( 0.88 + 0.12 * sin( tempo * 0.9 ) ); }', // a fonte clareia a água por baixo
        '  float nf = clamp( ( nd - fogNear ) / ( fogFar - fogNear ), 0.0, 1.0 ); nf = nf * ( 1.6 - 0.6 * nf );',
        '  if ( nf > 0.0 ) c = mix( c, nevoaCor( d ), nf );', '  gl_FragColor = vec4( c, a );', '}'].join('\n'),
    });
  }

  // o que o reflexo precisa saber: as árvores perto da beira (arvA: x, z, altura do meio da copa sobre a água, raio; arvX a arvT: as mesmas, quatro a quatro: x, z, largura e topo que o reflexo alcança; arvB: meia altura
  // da copa, grossura do tronco, pé sobre a água; arvC: cor) e as rodas de quem mexe na água (x, z, quando, força)
  var N_ARV = 8, N_ONDA = 8, U = { arvA: { value: [] }, arvB: { value: [] }, arvC: { value: [] }, arvX: { value: [] }, arvZ: { value: [] }, arvL: { value: [] }, arvT: { value: [] }, ondas: { value: [] }, mexida: { value: 0 }, roda: { value: new THREE.Vector3() } }, proxOnda = 0, vistoEm = -9, olhou = { x: 9, z: 9 }, copas = [];
  (function () { for (var i = 0; i < N_ARV; i++) { U.arvA.value.push(new THREE.Vector4()); U.arvB.value.push(new THREE.Vector4()); U.arvC.value.push(new THREE.Vector3()); if (i % 4 === 0) [U.arvX, U.arvZ, U.arvL, U.arvT].forEach(function (u) { u.value.push(new THREE.Vector4(-1, -1, -1, -1)); }); } for (i = 0; i < N_ONDA; i++) U.ondas.value.push(new THREE.Vector4(0, 0, -99, 0)); })();
  function agoraDaAgua() { return A.malha ? A.malha.material.uniforms.tempo.value : 0; }
  var ultima = -99;
  /** Mexeram na água em (x, z): uma roda que abre. `forca` 0,4 devagar, 1 andando, 2 queda. */
  function onda(x, z, forca) { ultima = agoraDaAgua(); U.ondas.value[proxOnda].set(x, z, agoraDaAgua(), forca); proxOnda = (proxOnda + 1) % N_ONDA; }
  /** O círculo que contém todas as rodas vivas: fora dele a água nem faz a conta. */
  function cercarOndas() {
    var l = U.ondas.value, t = agoraDaAgua(), x = 0, z = 0, n = 0, r = 0, i;
    for (i = 0; i < N_ONDA; i++) if (l[i].w > 0 && t - l[i].z < 3.2) { x += l[i].x; z += l[i].y; n++; }
    if (n) { x /= n; z /= n; for (i = 0; i < N_ONDA; i++) if (l[i].w > 0 && t - l[i].z < 3.2) r = Math.max(r, Math.sqrt((l[i].x - x) * (l[i].x - x) + (l[i].y - z) * (l[i].y - z)) + (t - l[i].z) * 1.15 + 1.2); }
    U.roda.value.set(x, z, r);
  }
  /** A copa de cada árvore, medida nas folhas da própria malha. */
  function copaDe(v) {
    if (copas[v]) return copas[v];
    var g = Malhas.objeto('arvore', v), p = g.attributes.position, u = g.attributes.uv, c = g.attributes.color, i, n = 0, x = 0, y0 = 1e9, y1 = -1e9, r = 0, R = 0, G = 0, B = 0, m = 0;
    for (i = 0; i < p.count; i++) { m++; if (u && u.getX(i) + u.getY(i) <= 0.0055) continue; n++; x = Math.sqrt(p.getX(i) * p.getX(i) + p.getZ(i) * p.getZ(i)); r += x; y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); R += c.getX(i); G += c.getY(i); B += c.getZ(i); }
    if (!n) return (copas[v] = { y: 2, r: 0.5, h: 0.5, c: [0.2, 0.2, 0.15] });
    return (copas[v] = { y: (y0 + y1) / 2, h: (y1 - y0) / 2, r: r / n * 1.35, c: [Math.pow(R / n, 0.4545) * 0.8, Math.pow(G / n, 0.4545) * 0.8, Math.pow(B / n, 0.4545) * 0.8] });
  }
  var perto8 = [];
  function verArvores(cam) {
    var cx = cam.position.x, cz = cam.position.z, e = cam.matrixWorld.elements, fx = -e[8], fz = -e[10], l = Math.sqrt(fx * fx + fz * fz) || 1; fx /= l; fz /= l;
    perto8.length = 0;
    Pedacos.cadaArvore(function (a) { var dx = a.x - cx, dz = a.z - cz, d = dx * dx + dz * dz; if (d > 12100 || (dx * fx + dz * fz) < Math.sqrt(d) * 0.35) return; if (a.beira === undefined) { beira(a.x, a.z); a.beira = o.ret && A.vazio ? 1e9 : o.s; a.agua = o.nivel; } if (a.beira > 48) return; a.longe = d; perto8.push(a); });
    perto8.sort(function (a, b) { return a.longe - b.longe; });
    for (var i = 0; i < N_ARV; i++) {
      var a = perto8[i], g = i >> 2, n = i % 4; if (!a) { U.arvA.value[i].w = 0; U.arvL.value[g].setComponent(n, -1); continue; }
      var c = copaDe(a.v), e = a.e; U.arvA.value[i].set(a.x, a.z, a.y - a.agua + c.y * e, c.r * e); U.arvB.value[i].set(c.h * e, 0.13 * e, Math.max(0, a.y - a.agua), 0); U.arvC.value[i].set(c.c[0], c.c[1], c.c[2]);
      U.arvX.value[g].setComponent(n, a.x); U.arvZ.value[g].setComponent(n, a.z); U.arvL.value[g].setComponent(n, c.r * e * 1.5); U.arvT.value[g].setComponent(n, a.y - a.agua + c.y * e + c.h * e * 1.5);
    }
  }

  function iniciar() {
    var g = new THREE.BufferGeometry(), p = new THREE.BufferAttribute(P, 3), d = new THREE.BufferAttribute(D, 4), c = new THREE.BufferAttribute(C, 4, true);
    [p, d, c].forEach(function (a) { a.setUsage(THREE.DynamicDrawUsage); });
    g.setAttribute('position', p); g.setAttribute('aAgua', d); g.setAttribute('aCor', c);
    A.malha = new THREE.Mesh(g, material());
    A.malha.name = 'agua'; A.malha.frustumCulled = false; A.malha.matrixAutoUpdate = false; A.malha.renderOrder = -0.4; // logo acima do asfalto
    A.malha.userData.semSombra = true; A.malha.visible = false;
    Palco.cena.add(A.malha);
    Palco.aoDesenhar(function (camera, q) {
      var p = camera.position, cx = Math.floor(p.x / TAM), cz = Math.floor(p.z / TAM);
      if (cx !== A.cx || cz !== A.cz) { A.cx = cx; A.cz = cz; refazer(p.x, p.z); }
      U.mexida.value = Math.abs(agoraDaAgua() - ultima) < 3.2 ? 1 : 0; if (U.mexida.value) cercarOndas();
      var e = camera.matrixWorld.elements; if (A.corpos && (Math.abs(agoraDaAgua() - vistoEm) > 0.25 || Math.abs(e[8] - olhou.x) + Math.abs(e[10] - olhou.z) > 0.15)) { vistoEm = agoraDaAgua(); olhou.x = e[8]; olhou.z = e[10]; verArvores(camera); }
      var n = Math.min(A.total, A.corpos + (Number.isFinite(q.pocas) ? q.pocas : 40) * N_POCA * 3);
      A.malha.geometry.setDrawRange(0, n);
      A.malha.visible = n > 0;
    });
  }
  Sistemas.registrar({ nome: 'agua', ordem: 47, iniciar: iniciar });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.agua = {
    nivel: nivel, fundo: fundo, margem: margem, perto: perto, pocas: function (cx, cz) { return pocasDe(cx, cz); },
    rio: function () { beira(0, 0); return A.rio.map(function (p) { return [p.x, p.z, p.w, p.y]; }); }, lagos: function () { beira(0, 0); return A.lagos.map(function (l) { return { x: l.x, z: l.z, y: l.y, hx: l.hx, hz: l.hz }; }); },
    esconder: function (cx, cz) { var m = new Uint8Array(128 * 128), t = performance.now(), n = esconder(cx, cz, m, 128); return { n: n, ms: performance.now() - t, m: m }; },
    esvaziar: function (sim) { Agua.vazio = sim; }, roda: function () { return U.roda.value.toArray(); },
    ondas: function () { return U.ondas.value.filter(function (v) { return v.w > 0 && agoraDaAgua() - v.z < 3.2; }).map(function (v) { return [v.x, v.y, v.w]; }); }, arvores: function () { return U.arvA.value.filter(function (a) { return a.w > 0; }).map(function (a) { return a.toArray(); }); },
    onda: onda, refletidas: function () { return U.arvA.value.filter(function (a) { return a.w > 0; }).length; },
    malha: function () { return { triangulos: A.total / 3, corpos: A.corpos / 3, desenha: A.malha.geometry.drawRange.count / 3, cheia: cheio, vezes: A.mudou }; },
  };
  return { onda: onda, beiras: beiras, esconder: esconder, ocupadoPorOutro: ocupadoPorOutro, nivel: nivel, fundo: fundo, margem: margem, correnteza: correnteza, escavar: escavar, ocupa: ocupa, lama: lama, perto: perto, get corpos() { beira(0, 0); return A.lagos; }, get rio() { beira(0, 0); return A.rio; }, get mudou() { return A.mudou; },
    /** Depois do final das comportas, a represa é só o leito. */
    get vazio() { return !!A.vazio; }, set vazio(sim) { if (!!A.vazio !== !!sim) { A.vazio = !!sim; A.cx = 1e9; Estradas.mascararTudo(); } } };
})();
