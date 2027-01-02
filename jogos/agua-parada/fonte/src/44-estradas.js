// Estradas: lê o grafo de `ativos/dados/mapa.json`, aplaina o relevo por onde a estrada passa e
// desenha o asfalto e o chão batido, uma malha por pedaço.
//
// O chão: cada trecho tem um PERFIL (altura a cada 8 m ao longo do eixo, tirada do relevo cru e
// alisada). `ajustar` puxa o relevo para o perfil na faixa e devolve o relevo aos poucos no talude.
// O mesmo mecanismo nivela os PATAMARES (terreno sob prédio e lote de base). Tudo sai de um índice
// de células de 32 m: longe de estrada e de prédio custa uma leitura de vetor.
// A malha: tiras cortadas em estações fixas do trecho (a cada 4 m), então dois pedaços vizinhos
// dividem os mesmos vértices. É um decalque: transparente, sem gravar profundidade, desenhado por
// ordem (terra, rua, rodovia, remendos), por isso nada cintila nos cruzamentos.
//
// CIDADE: rua nas zonas `cidade` e `industrial` ganha asfalto urbano, meio-fio de 12 cm, calçada dos dois lados,
// esquina redonda com rampa e um cruzamento inteiriço (a MESA). `degrau` põe a calçada em `Mundo.altura`, então pé,
// roda, objeto e sombra sobem nela; `terreno` é o mesmo chão sem ela (é o que 42-pedacos desenha por baixo).
// Os pisos vêm de 31-texturas-da-rua, no mesmo desenho: `aux` diz a cada ponto qual piso é e a distância da beira.
var Estradas = (function () {
  var RODOVIA = 0, RUA = 1, TERRA = 2, RUINA = 3;
  var NOMES = ['rodovia', 'rua', 'terra', ''];
  var ACOST = [1.75, 0.8, 1, 0];     // o que passa do asfalto de cada lado
  var FOLGA = [5, 5, 4.5, 0];        // chão ainda plano além do acostamento (cobre a célula do terreno)
  var TALUDE = [16, 11, 9, 0];       // onde o chão volta ao relevo
  var PASSO_PERFIL = 8, PASSO = 4, CEL = 32, LADO = 64, METADE = 1024;
  var ALTO = 0.045;                  // o decalque fica acima do terreno, que é facetado
  // 1 = cidade, 2 = distrito: largura da calçada e raio da esquina
  var CALC = [0, 3, 2], RAIO = [0, 3, 5], ALTURA = 0.12, SAIA = 0.7, CAIMENTO = 2.5, T = TexturasDaRua;
  var E = { zonas: [], passeios: null, patios: null, malhaU: null, pronto: false, cru: false, mapa: null, nos: {}, trechos: [], patamares: [], indice: null, fatias: new Map(), material: null, textura: null, ativas: [] };

  // ── o mapa: lido na hora, sem promessa ─────────────────────────────────────────────────────
  // A altura do chão é usada antes de qualquer `then`, e o leitor de gzip do navegador só entrega
  // depois. Este descompactador (RFC 1951) resolve os poucos KB do mapa em cerca de 1 ms.
  function inflar(b, i) {
    var LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
    var LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
    var DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
    var ORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
    var buf = 0, n = 0, s = [], fim = 0;
    function bits(q) { while (n < q) { buf |= b[i++] << n; n += 8; } var v = buf & ((1 << q) - 1); buf >>>= q; n -= q; return v; }
    function tabela(comp) {
      var c = new Uint16Array(16), o = new Uint16Array(16), v = [], k;
      for (k = 0; k < comp.length; k++) c[comp[k]]++;
      c[0] = 0;
      for (k = 1; k < 16; k++) o[k] = o[k - 1] + c[k - 1];
      for (k = 0; k < comp.length; k++) if (comp[k]) v[o[comp[k]]++] = k;
      return { c: c, v: v };
    }
    function ler(t) {
      var cod = 0, pri = 0, ind = 0;
      for (var k = 1; k < 16; k++) { cod |= bits(1); var q = t.c[k]; if (cod - q < pri) return t.v[ind + cod - pri]; ind += q; pri = (pri + q) << 1; cod <<= 1; }
      throw new Error('mapa corrompido');
    }
    while (!fim) {
      fim = bits(1); var tipo = bits(2), k, a = [], T, D;
      if (tipo === 0) { buf = 0; n = 0; var q = b[i] | b[i + 1] << 8; i += 4; while (q--) s.push(b[i++]); continue; }
      if (tipo === 1) { for (k = 0; k < 288; k++) a.push(k < 144 ? 8 : k < 256 ? 9 : k < 280 ? 7 : 8); T = tabela(a); a = []; for (k = 0; k < 30; k++) a.push(5); D = tabela(a); }
      else {
        var nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4;
        for (k = 0; k < 19; k++) a.push(0);
        for (k = 0; k < nc; k++) a[ORD[k]] = bits(3);
        var C = tabela(a); a = [];
        while (a.length < nl + nd) { k = ler(C); if (k < 16) { a.push(k); continue; } var val = k === 16 ? a[a.length - 1] : 0, r = k === 16 ? 3 + bits(2) : k === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) a.push(val); }
        T = tabela(a.slice(0, nl)); D = tabela(a.slice(nl));
      }
      while ((k = ler(T)) !== 256) {
        if (k < 256) { s.push(k); continue; }
        k -= 257; var len = LB[k] + bits(LX[k]), dd = ler(D), de = s.length - DB[dd] - bits(dd < 4 ? 0 : (dd >> 1) - 1);
        while (len--) s.push(s[de++]);
      }
    }
    return new Uint8Array(s);
  }
  function lerMapa() {
    var lista = document.querySelectorAll('script[data-ativo]'), el = null, i;
    for (i = 0; i < lista.length; i++) if (lista[i].getAttribute('data-ativo') === 'dados/mapa.json') el = lista[i];
    if (!el) throw new Error('falta dados/mapa.json');
    var bin = atob(el.textContent.replace(/\s+/g, '')), b = new Uint8Array(bin.length);
    for (i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    if (el.getAttribute('data-gz') === '1') { // cabeçalho gzip: 10 bytes e, se a marca pedir, o nome
      var p = 10;
      if (b[3] & 8) { while (b[p++]) { /* nome */ } }
      b = inflar(b, p);
    }
    return JSON.parse(new TextDecoder('utf-8').decode(b));
  }
  function mapa() {
    if (!E.mapa) {
      try { E.mapa = lerMapa(); } catch (e) {
        if (window.console && console.warn) console.warn('[mapa]', e && e.message ? e.message : e);
        E.mapa = { nos: {}, trechos: [], pois: [], casas: [], lotes: [], objetos: [], cercas: [], postes: [] };
      }
    }
    return E.mapa;
  }

  // ── preparo: perfis, patamares, índice e fatias (uma vez, na primeira altura pedida) ───────
  function preparar() {
    var m = mapa(), id, i, k, t;
    E.pronto = true; E.cru = true; // enquanto prepara, `ajustar` devolve o relevo cru
    for (id in m.nos) E.nos[id] = { id: id, x: m.nos[id][0], z: m.nos[id][1], ramos: [], soma: 0, conta: 0, h: 0 };
    for (i = 0; i < m.trechos.length; i++) {
      var d = m.trechos[i], a = E.nos[d[0]], b = E.nos[d[1]];
      if (!a || !b || d[2] === RUINA) continue; // a ponte caída não tem pista nem aterro
      var L = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.z - a.z) * (b.z - a.z)), n = Math.max(2, Math.round(L / PASSO_PERFIL));
      t = { i: E.trechos.length, a: a, b: b, tipo: d[2], larg: d[3], L: L, ux: (b.x - a.x) / L, uz: (b.z - a.z) / L, n: n, h: new Float32Array(n + 1), cru: new Float32Array(n + 1),
        nucleo: d[3] / 2 + ACOST[d[2]], plano: 0, alcance: 0, pontaA: null, pontaB: null, largA: d[3], largB: d[3], urb: 0, w: 0, u0: 0, u1: 0, lados: null, corteA: 0, corteB: 0, desbA: 0, desbB: 0 };
      if (d[2] === RUA) urbano(t, m);
      t.plano = t.nucleo + FOLGA[d[2]] + (t.urb ? 3 : 0); t.alcance = t.plano + TALUDE[d[2]];
      for (k = 0; k <= n; k++) {
        var x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n; // média dos dois lados: menos corte e aterro
        t.cru[k] = t.h[k] = (Mundo.altura(x, z) * 2 + Mundo.altura(x - t.uz * 9, z + t.ux * 9) + Mundo.altura(x + t.uz * 9, z - t.ux * 9)) / 4;
      }
      E.trechos.push(t);
      a.ramos.push(ramo(t, 0)); b.ramos.push(ramo(t, 1));
    }
    alisar();
    for (id in E.nos) emparelhar(E.nos[id]);
    E.passeios = new Array(LADO * LADO); E.patios = new Array(LADO * LADO);
    for (id in E.nos) cruzamento(E.nos[id]);
    for (i = 0; i < E.trechos.length; i++) if (E.trechos[i].urb) { t = E.trechos[i]; espalhar(E.passeios, t, Math.min(t.a.x, t.b.x), Math.max(t.a.x, t.b.x), Math.min(t.a.z, t.b.z), Math.max(t.a.z, t.b.z), t.larg / 2 + t.w + SAIA); }
    for (i = 0; m.chao && i < m.chao.length; i++) if (m.chao[i][5] >= 4) { var q = m.chao[i], gq = q[4] * Math.PI / 180, rq = Math.sqrt(q[2] * q[2] + q[3] * q[3]); espalhar(E.patios, { x: q[0], z: q[1], hx: q[2], hz: q[3], c: Math.cos(gq), s: Math.sin(gq) }, q[0], q[0], q[1], q[1], rq); }
    E.indice = new Array(LADO * LADO);
    for (i = 0; i < E.trechos.length; i++) { t = E.trechos[i]; indexar(t, t.alcance); }
    // patamares: a altura é a da estrada na porta quando ela passa perto, senão a média do terreno
    E.cru = false;
    var lista = typeof Construcoes !== 'undefined' && Construcoes.patamares ? Construcoes.patamares(m) : [];
    for (i = 0; i < (m.lotes || []).length; i++) { var r = m.lotes[i].ret; lista.push({ x: (r[0] + r[1]) / 2, z: (r[2] + r[3]) / 2, hx: (r[1] - r[0]) / 2, hz: (r[3] - r[2]) / 2, rumo: 0, borda: 0 }); }
    for (i = 0; i < lista.length; i++) {
      var p = lista[i], c = Math.cos(p.rumo), s = Math.sin(p.rumo), f = p.hz + 3;
      p.c = c; p.s = s; p.tipo = -1; p.plano = 5.2; p.alcance = 5.2 + 9;
      // frente (−Z local), centro e fundos
      p.h = (Mundo.terreno(p.x - s * f, p.z - c * f) * 2 + Mundo.terreno(p.x, p.z) + Mundo.terreno(p.x + s * f * 0.7, p.z + c * f * 0.7)) / 4 + (p.sobe || 0);
      f = p.hz + 1; if (calcadaPerto(p.x - s * f, p.z - c * f, 3)) p.h = Mundo.terreno(p.x - s * f, p.z - c * f) + ALTURA + (p.sobe || 0); // na cidade, a soleira fica no nível da calçada
    }
    for (i = 0; i < lista.length; i++) { E.patamares.push(lista[i]); indexar(lista[i], lista[i].alcance + Math.sqrt(lista[i].hx * lista[i].hx + lista[i].hz * lista[i].hz)); }
    fatiar();
  }
  function ramo(t, ponta) { return { t: t, ponta: ponta, ux: ponta ? -t.ux : t.ux, uz: ponta ? -t.uz : t.uz, par: null, principal: false }; }

  // Laplaciano no grafo: a ponta de cada trecho é o nó, dividido com os vizinhos.
  function alisar() {
    var v, i, k, t, id, no;
    for (v = 0; v < 60; v++) {
      for (id in E.nos) { E.nos[id].soma = 0; E.nos[id].conta = 0; }
      for (i = 0; i < E.trechos.length; i++) { t = E.trechos[i]; t.a.soma += t.h[1] * 0.92 + t.cru[0] * 0.08; t.a.conta++; t.b.soma += t.h[t.n - 1] * 0.92 + t.cru[t.n] * 0.08; t.b.conta++; }
      for (id in E.nos) { no = E.nos[id]; if (no.conta) no.h = Serra.FIXO[id] || no.soma / no.conta; }
      for (i = 0; i < E.trechos.length; i++) {
        t = E.trechos[i]; t.h[0] = t.a.h; t.h[t.n] = t.b.h;
        for (k = 1; k < t.n; k++) t.h[k] = (t.h[k - 1] + t.h[k + 1]) * 0.46 + t.cru[k] * 0.08;
      }
    }
  }

  // Quem continua em quem no nó. O par principal passa por cima; os outros chegam por baixo dele.
  function emparelhar(no) {
    var r = no.ramos, i, j;
    for (;;) {
      var melhor = 1e9, a = null, b = null;
      for (i = 0; i < r.length; i++) for (j = i + 1; j < r.length; j++) {
        if (r[i].par || r[j].par || r[i].t.tipo !== r[j].t.tipo) continue;
        var esq = r[i].ux * r[j].ux + r[i].uz * r[j].uz;
        if (esq > 0.35) continue;
        var nota = r[i].t.tipo * 10 + esq + Math.abs(r[i].t.larg - r[j].t.larg) * 0.05;
        if (nota < melhor) { melhor = nota; a = r[i]; b = r[j]; }
      }
      if (!a) break;
      a.par = b; b.par = a;
      if (!no.principal) { no.principal = a; a.principal = b.principal = true; }
      var l = Math.max(a.t.larg, b.t.larg);
      ligar(a, b, l); ligar(b, a, l);
    }
    for (i = 0; i < r.length; i++) if (!r[i].par) ligar(r[i], null, r[i].t.larg);
  }
  // Ponta de trecho: `esquadro` = quanto a borda avança por metro de afastamento (a meia-esquadria).
  function ligar(r, par, larg) {
    var no = r.ponta ? r.t.b : r.t.a, p = { esquadro: 0, some: 0, avanco: 0, principal: r.principal }, i, outro = false;
    if (par) {
      var bx = r.ux + par.ux, bz = r.uz + par.uz, m = Math.sqrt(bx * bx + bz * bz);
      // o afastamento + do trecho fica à direita de quem vai de A para B: (−uz, ux)
      if (m > 1e-3) p.esquadro = (bx * r.t.ux + bz * r.t.uz) / (bx * -r.t.uz + bz * r.t.ux);
    } else {
      for (i = 0; i < no.ramos.length; i++) if (no.ramos[i] !== r && no.ramos[i].t.tipo <= r.t.tipo) outro = true;
      if (!outro) p.some = 3;                  // ponta solta: o asfalto acaba aos poucos
      else if (!no.principal) p.avanco = 6;    // e o chão batido que continua dali entra por baixo dele
    }
    if (r.ponta) { r.t.pontaB = p; r.t.largB = larg; } else { r.t.pontaA = p; r.t.largA = larg; }
  }

  function indexar(o, alcance) {
    var trecho = o.tipo >= 0, R = alcance + CEL * 0.71, cz, cx;
    var x0 = trecho ? Math.min(o.a.x, o.b.x) : o.x, x1 = trecho ? Math.max(o.a.x, o.b.x) : o.x, z0 = trecho ? Math.min(o.a.z, o.b.z) : o.z, z1 = trecho ? Math.max(o.a.z, o.b.z) : o.z;
    for (cz = Math.max(0, Math.floor((z0 - alcance + METADE) / CEL)); cz <= Math.min(LADO - 1, Math.floor((z1 + alcance + METADE) / CEL)); cz++) {
      for (cx = Math.max(0, Math.floor((x0 - alcance + METADE) / CEL)); cx <= Math.min(LADO - 1, Math.floor((x1 + alcance + METADE) / CEL)); cx++) {
        var x = (cx + 0.5) * CEL - METADE, z = (cz + 0.5) * CEL - METADE, d;
        if (trecho) { var s = limitar((x - o.a.x) * o.ux + (z - o.a.z) * o.uz, 0, o.L); d = Math.sqrt(Math.pow(x - o.a.x - o.ux * s, 2) + Math.pow(z - o.a.z - o.uz * s, 2)); }
        else d = Math.sqrt((x - o.x) * (x - o.x) + (z - o.z) * (z - o.z));
        if (d > R) continue;
        var k = cz * LADO + cx;
        (E.indice[k] || (E.indice[k] = [])).push(o);
      }
    }
  }
  function daCelula(x, z) {
    var cx = Math.floor((x + METADE) / CEL), cz = Math.floor((z + METADE) / CEL);
    cx = cx < 0 ? 0 : (cx >= LADO ? LADO - 1 : cx); cz = cz < 0 ? 0 : (cz >= LADO ? LADO - 1 : cz); // a margem da malha passa da borda do mapa
    return E.indice[cz * LADO + cx];
  }

  /** Altura do chão com as estradas e os patamares. É chamada DENTRO de Mundo.altura: barata e pura. */
  function ajustar(x, z, y, malha) {
    if (!E.pronto) preparar();
    if (E.cru) return y;
    var lista = daCelula(x, z);
    if (lista === undefined) return y;
    var somaP = 0, somaH = 0, W = 0, livre = 1e9; // `livre`: quanto falta para a calçada; nela, manda a rua e não o prédio ao lado
    for (var i = 0; i < lista.length; i++) {
      var o = lista[i], h, fora, ex, ez, s;
      if (o.tipo >= 0) {
        ex = x - o.a.x; ez = z - o.a.z; s = ex * o.ux + ez * o.uz;
        s = s < 0 ? 0 : (s > o.L ? o.L : s);
        ex -= o.ux * s; ez -= o.uz * s;
        fora = ex * ex + ez * ez;
        if (fora >= o.alcance * o.alcance) continue;
        fora = Math.sqrt(fora);
        if (o.urb && fora - o.larg / 2 - o.w < livre) livre = fora - o.larg / 2 - o.w;
        var f = s / o.L * o.n, k = f | 0;
        if (k >= o.n) k = o.n - 1;
        h = o.h[k] + (o.h[k + 1] - o.h[k]) * (f - k);
        var w = fora <= o.plano ? 1 : 1 - (fora - o.plano) / (o.alcance - o.plano);
        w = w * w * (3 - 2 * w);
        if (w > W) W = w;
        fora = fora > o.nucleo ? fora - o.nucleo : 0;
        w = w / (fora * fora + 12);  // mistura larga: no cruzamento, uma rampa entra na outra sem degrau
        somaP += w; somaH += w * h;
      } else {
        ex = x - o.x; ez = z - o.z;
        var lx = Math.abs(ex * o.c - ez * o.s) - o.hx, lz = Math.abs(ex * o.s + ez * o.c) - o.hz;
        if (lx < 0) lx = 0; if (lz < 0) lz = 0;
        if (lx === 0 && lz === 0) return malha && livre < 4.5 && somaP > 0 ? Math.min(o.h, somaH / somaP + 0.1) : o.h; // debaixo do prédio: nível exato (a malha não pode furar a calçada)
        fora = lx * lx + lz * lz;
        if (fora >= o.alcance * o.alcance || livre <= 0) continue;
        fora = Math.sqrt(fora);
        w = fora <= o.plano ? 1 : 1 - (fora - o.plano) / (o.alcance - o.plano);
        w = w * w * (3 - 2 * w);
        if (w > W) W = w;
        w = w / (fora * fora + 0.02) * (livre < 2.5 ? livre * 0.4 : 1);
        somaP += w; somaH += w * o.h;
      }
    }
    if (W > 0) y += (somaH / somaP - y) * W;
    return malha || livre > SAIA ? y : y + degrau(x, z);
  }

  // ── cidade: onde há calçada, esquinas e mesas de cruzamento (contas feitas uma vez, em `preparar`) ─────────
  function smooth(a, b, v) { v = limitar((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  /** 1 na cidade, 2 no distrito, 0 fora (retângulos de `zonas` do mapa). */
  function zonaUrbana(x, z) { for (var i = 0; i < E.zonas.length; i++) { var r = E.zonas[i]; if (x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]) return r[4]; } return 0; }
  /** Marca o trecho de rua que passa por cidade: `u0..u1` é a parte com calçada. */
  function urbano(t, m) {
    if (!E.zonas.length) (m.zonas || []).forEach(function (q) { var k = q.id === 'cidade' ? 1 : q.id === 'industrial' ? 2 : 0; if (k) E.zonas.push(q.ret[0].concat(k)); });
    var de = -1, ate = -1, k = 0;
    for (var s = 0; s <= t.L; s += 0.5) { var q = zonaUrbana(t.a.x + t.ux * s, t.a.z + t.uz * s); if (q) { if (de < 0) de = s; ate = s; k = q; } }
    if (de < 0 || ate - de < 20) return;
    t.urb = k; t.w = CALC[k]; t.u0 = de < 1 ? 0 : de; t.u1 = ate > t.L - 1 ? t.L : ate;
    t.lados = [0, 1].map(function () { return { a: t.u0, b: t.L - t.u1, capA: t.u0 > 0, capB: t.u1 < t.L }; }); // 0 = lado −, 1 = lado +; a e b são distâncias das duas pontas
  }
  function espalhar(indice, o, x0, x1, z0, z1, alcance) {
    for (var cz = Math.max(0, Math.floor((z0 - alcance + METADE) / CEL)); cz <= Math.min(LADO - 1, Math.floor((z1 + alcance + METADE) / CEL)); cz++)
      for (var cx = Math.max(0, Math.floor((x0 - alcance + METADE) / CEL)); cx <= Math.min(LADO - 1, Math.floor((x1 + alcance + METADE) / CEL)); cx++) (indice[cz * LADO + cx] || (indice[cz * LADO + cx] = [])).push(o);
  }
  function chega(r) { return r.t.urb && (r.ponta ? r.t.u1 === r.t.L : r.t.u0 === 0); }
  /** Lado do trecho que fica à direita (+1) ou à esquerda (−1) de quem sai do nó pelo ramo. */
  function ladoDe(r, sinal) { return r.t.lados[(sinal > 0) !== (r.ponta === 1) ? 1 : 0]; }
  function parar(r, sinal, s, cai) { var l = ladoDe(r, sinal); if (r.ponta) { l.b = s; l.capB = cai; } else { l.a = s; l.capA = cai; } }
  // Encontro das linhas que correm a `o` metros além do meio-fio de dois ramos separados pelo ângulo `th`:
  // [distância pelo primeiro, distância pelo segundo], a partir do nó.
  function encontro(th, ar, aq, o) { var s = Math.sin(th), c = Math.cos(th); if (Math.abs(s) < 0.06) return [0, 0]; return [((aq + o) + (ar + o) * c) / s, ((ar + o) + (aq + o) * c) / s]; }
  function cruzamento(no) {
    no.cantos = []; no.mesa = null;
    var R = no.ramos.slice().sort(function (a, b) { return Math.atan2(a.uz, a.ux) - Math.atan2(b.uz, b.ux); }), U = R.filter(chega), i;
    if (!U.length) return;
    function giro(r, q) { var g = Math.atan2(q.uz, q.ux) - Math.atan2(r.uz, r.ux); return g <= 1e-4 ? g + Math.PI * 2 : g; }
    for (i = 0; i < R.length; i++) {
      var r = R[i], q = R[(i + 1) % R.length], th = giro(r, q), tr = chega(r), tq = chega(q);
      if (tr && tq && r !== q) { no.cantos.push(canto(no, r, q, th)); continue; }
      // de um lado há calçada, do outro não (chão batido, rodovia, fora da cidade): ela acaba num caimento
      if (tr) parar(r, 1, r === q ? 0.5 : fimDe(r, q, th), true);
      if (tq) parar(q, -1, r === q ? 0.5 : fimDe(q, r, th), true);
    }
    if (U.length < 2) { // emenda com rua de fora: o asfalto da cidade acaba aos poucos por cima do outro
      for (i = 0; i < no.ramos.length; i++) if (no.ramos[i] !== U[0] && no.ramos[i].t.tipo === RUA) { var p = no.ramos[i], pt = p.ponta ? p.t.pontaB : p.t.pontaA; pt.avanco = 7; pt.esquadro = 0; if (U[0].ponta) U[0].t.desbB = 6; else U[0].t.desbA = 6; }
      return;
    }
    // a mesa: um asfalto só, até onde começa a calçada reta de cada ramo
    var pts = [], corte = U.map(function () { return 2; }), pares = [];
    for (i = 0; i < U.length; i++) { r = U[i]; q = U[(i + 1) % U.length]; var c = null; no.cantos.forEach(function (k) { if (k.r === r && k.q === q) c = k; }); if (!c) c = canto(no, r, q, giro(r, q), true); pares.push(c); corte[i] = Math.max(corte[i], c.ir); corte[(i + 1) % U.length] = Math.max(corte[(i + 1) % U.length], c.iq); }
    for (i = 0; i < U.length; i++) {
      r = U[i]; q = U[(i + 1) % U.length]; c = pares[i]; var a = r.t.larg / 2, b = q.t.larg / 2, d = corte[i], e = corte[(i + 1) % U.length];
      if (r.ponta) r.t.corteB = d; else r.t.corteA = d;
      // [x, z, o lado que segue (0 meio-fio, 1 boca da rua, 2 beira sem calçada), x e z de 1 m para dentro da pista, metros até a beira ali]
      x = no.x + r.ux * d; z = no.z + r.uz * d;
      pts.push([x + r.uz * a, z - r.ux * a, 1, x + r.uz * (a - 1), z - r.ux * (a - 1), 1], [x, z, 1, x, z, a], [x - r.uz * a, z + r.ux * a, c.solto ? 2 : 0, x - r.uz * (a - 1), z + r.ux * (a - 1), 1]);
      c.secoes.forEach(function (h) { var x = h[0], z = h[1], u = pts[pts.length - 1]; if (Math.abs(x - u[0]) + Math.abs(z - u[1]) > 0.05) pts.push([x, z, c.solto ? 2 : 0, h[9] || h[9] === 0 ? h[9] : x + h[7], h[9] || h[9] === 0 ? h[10] : z + h[8], 1]); });
      u = pts[pts.length - 1]; x = no.x + q.ux * e + q.uz * b; z = no.z + q.uz * e - q.ux * b;
      if (Math.abs(x - u[0]) + Math.abs(z - u[1]) < 0.05) pts.pop();
    }
    var u, x, z;
    no.mesa = pts; no.nu = U.length;
  }
  /** Até onde vai a calçada do ramo `r` quando o vizinho `v` não tem calçada: antes da faixa que ele ocupa. */
  function fimDe(r, v, th) {
    if (th > 2.6 && th < 3.7) return 0.5;
    var av = v.t.tipo === RODOVIA ? v.t.nucleo + 0.4 : v.t.larg / 2 + 0.8, a = r.t.larg / 2, s = Math.sin(th), c = Math.cos(th);
    return Math.max(0.5, (av + a * c) / s, (av + (a + r.t.w) * c) / s);
  }
  var ARCO = [1, 1, 0.1, 0.1, 1, 1], NARCO = 5; // altura do meio-fio ao longo da esquina: a rampa fica no meio
  function alturaNoArco(t) { t = limitar(t, 0, 1) * NARCO; var i = Math.min(NARCO - 1, Math.floor(t)); return ARCO[i] + (ARCO[i + 1] - ARCO[i]) * (t - i); }
  /** A calçada que dobra do ramo `r` para o `q`. Cada seção = [meio-fio x, z, fundo x, z, saia x, z, altura, de frente x, z]. */
  function canto(no, r, q, th, solto) {
    var ar = r.t.larg / 2, aq = q.t.larg / 2, w = r.t.w || 2, R = RAIO[r.t.urb], c = { no: no, r: r, q: q, th: th, w: w, R: R, arco: th < 2.6, x: 0, z: 0, a0: 0, abre: 0, ir: 2, iq: 2, secoes: [], solto: !!solto }, i;
    function ponto(o) { var e = encontro(th, ar, aq, o); return [no.x + r.ux * e[0] - r.uz * (ar + o), no.z + r.uz * e[0] + r.ux * (ar + o)]; }
    if (c.arco) {
      var P = encontro(th, ar, aq, 0), T0 = R / Math.tan(th / 2);
      c.ir = P[0] + T0; c.iq = P[1] + T0;
      c.x = no.x + r.ux * c.ir - r.uz * (ar + R); c.z = no.z + r.uz * c.ir + r.ux * (ar + R);
      c.a0 = Math.atan2(-r.ux, r.uz); var a1 = Math.atan2(q.ux, -q.uz); c.abre = a1 - c.a0; while (c.abre > Math.PI) c.abre -= Math.PI * 2; while (c.abre < -Math.PI) c.abre += Math.PI * 2;
      var f = ponto(w), s = ponto(w + SAIA), dentro = R - w;
      for (i = 0; i <= NARCO; i++) {
        var g = c.a0 + c.abre * i / NARCO, dx = Math.cos(g), dz = Math.sin(g);
        c.secoes.push([c.x + dx * R, c.z + dz * R, dentro > 0.05 ? c.x + dx * dentro : f[0], dentro > 0.05 ? c.z + dz * dentro : f[1], dentro > SAIA ? c.x + dx * (dentro - SAIA) : s[0], dentro > SAIA ? c.z + dz * (dentro - SAIA) : s[1], ARCO[i], dx, dz]);
      }
    } else {
      var l = encontro(th, ar, aq, w + SAIA); c.ir = Math.max(2, l[0] + 0.05); c.iq = Math.max(2, l[1] + 0.05);
      var A = ponto(0), I = ponto(-1), B = ponto(w), D = ponto(w + SAIA), nx = r.uz - q.uz, nz = q.ux - r.ux, m = Math.sqrt(nx * nx + nz * nz) || 1;
      c.secoes.push(secaoReta(no, r, 1, c.ir), [A[0], A[1], B[0], B[1], D[0], D[1], 1, nx / m, nz / m, I[0], I[1]], secaoReta(no, q, -1, c.iq));
    }
    if (!solto) { parar(r, 1, c.ir, false); parar(q, -1, c.iq, false); espalhar(E.passeios, c, no.x, no.x, no.z, no.z, Math.max(c.ir, c.iq) + 8); }
    return c;
  }
  function secaoReta(no, r, sinal, s) {
    var a = r.t.larg / 2, w = r.t.w || 2, nx = -r.uz * sinal, nz = r.ux * sinal, x = no.x + r.ux * s, z = no.z + r.uz * s;
    return [x + nx * a, z + nz * a, x + nx * (a + w), z + nz * (a + w), x + nx * (a + w + SAIA), z + nz * (a + w + SAIA), 1, -nx, -nz];
  }

  // ── a calçada como conta: `e` = metros além do meio-fio, `k` = quanto da altura ela tem ali ────────────────
  var PS = { e: 0, k: 0, w: 3, urb: 1 };
  function passeio(x, z) {
    var cx = Math.floor((x + METADE) / CEL), cz = Math.floor((z + METADE) / CEL), l = cx >= 0 && cz >= 0 && cx < LADO && cz < LADO && E.passeios ? E.passeios[cz * LADO + cx] : undefined;
    if (l === undefined) return false;
    var melhor = 1e9; // na saia de uma e no piso de outra (o fundo da esquina), vale o piso
    for (var i = 0; i < l.length; i++) {
      var o = l[i], e, s, k = 1, dx, dz;
      if (o.lados) {
        dx = x - o.a.x; dz = z - o.a.z; e = dz * o.ux - dx * o.uz; s = dx * o.ux + dz * o.uz;
        var c = o.lados[e > 0 ? 1 : 0]; e = Math.abs(e) - o.larg / 2;
        if (e < -0.14 || e > o.w + SAIA || s < c.a || s > o.L - c.b) continue;
        if (c.capA) k = Math.min(k, (s - c.a) / CAIMENTO); if (c.capB) k = Math.min(k, (o.L - c.b - s) / CAIMENTO);
      } else {
        dx = x - o.no.x; dz = z - o.no.z; s = dx * o.r.ux + dz * o.r.uz;
        var s2 = dx * o.q.ux + dz * o.q.uz;
        if (s > o.ir || s2 > o.iq || dx * dx + dz * dz > 900) continue;
        if (o.arco) {
          dx = x - o.x; dz = z - o.z; e = o.R - Math.sqrt(dx * dx + dz * dz);
          if (e < -0.14 || e > o.w + SAIA) continue;
          s = Math.atan2(dz, dx) - o.a0; while (s > Math.PI) s -= 6.283185307; while (s < -Math.PI) s += 6.283185307;
          k = alturaNoArco(s / o.abre); k += (1 - k) * limitar(e / o.w, 0, 1);
        } else {
          e = dz * o.r.ux - dx * o.r.uz - o.r.t.larg / 2; s = dx * o.q.uz - dz * o.q.ux - o.q.t.larg / 2;
          e = o.th > Math.PI ? Math.max(e, s) : Math.min(e, s);
          if (e < -0.14 || e > o.w + SAIA) continue;
        }
      }
      if (e >= melhor) continue;
      melhor = e; PS.e = e; PS.k = k; PS.w = o.w; PS.urb = o.lados ? o.urb : o.r.t.urb;
      if (e <= o.w) return true;
    }
    return melhor < 1e9;
  }
  /** Quanto a calçada sobe o chão em (x, z). O meio-fio desenhado é reto; para pé e roda são 24 cm de rampa. */
  function degrau(x, z) {
    if (!passeio(x, z)) return 0;
    var e = PS.e, k = e < 0.12 ? smooth(-0.12, 0.12, e) : e > PS.w ? 1 - (e - PS.w) / SAIA : 1;
    return ALTURA * PS.k * k;
  }
  /** Há calçada (ou rua de cidade) a menos de `folga` metros? Só para plantio e soleira: não olha onde ela falha. */
  function calcadaPerto(x, z, folga) {
    var l = daCelula(x, z);
    if (l) for (var i = 0; i < l.length; i++) if (l[i].urb && distanciaAoEixo(l[i], x, z) <= l[i].larg / 2 + l[i].w + folga) return true;
    return false;
  }
  function patioEm(x, z, folga) {
    var cx = Math.floor((x + METADE) / CEL), cz = Math.floor((z + METADE) / CEL), l = cx >= 0 && cz >= 0 && cx < LADO && cz < LADO && E.patios ? E.patios[cz * LADO + cx] : undefined;
    if (l) for (var i = 0; i < l.length; i++) { var o = l[i], dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.c - dz * o.s) <= o.hx + folga && Math.abs(dx * o.s + dz * o.c) <= o.hz + folga) return true; }
    return false;
  }
  /** Calçada ou pátio de cidade: mato e árvore não nascem ali. */
  function pavimento(x, z, margem) { if (!E.pronto) preparar(); var m = Number.isFinite(margem) ? margem : 0; return calcadaPerto(x, z, m > 1 ? m : 0) || patioEm(x, z, m * 0.5); }

  // Quanto o chão de (x, z) é de cidade: 1 nas quadras, 0 no pasto. Cai aos poucos longe da última rua. Numa grade de 16 m.
  var GU = { x: 0, z: -192, nx: 58, nz: 72, v: null };
  function miolo(x, z) {
    if (!E.pronto) preparar();
    if (!GU.v) {
      GU.v = new Float32Array(GU.nx * GU.nz);
      var ruas = E.trechos.filter(function (t) { return t.urb; });
      for (var j = 0; j < GU.nz; j++) for (var i = 0; i < GU.nx; i++) {
        var px = GU.x + i * 16, pz = GU.z + j * 16, d = 1e9, dentro = -1e9, k;
        for (k = 0; k < ruas.length; k++) d = Math.min(d, distanciaAoEixo(ruas[k], px, pz));
        for (k = 0; k < E.zonas.length; k++) { var r = E.zonas[k]; dentro = Math.max(dentro, Math.min(px - r[0], r[1] - px, pz - r[2], r[3] - pz)); }
        GU.v[j * GU.nx + i] = i && j && i < GU.nx - 1 && j < GU.nz - 1 ? (1 - smooth(48, 100, d)) * smooth(-45, 5, dentro) : 0;
      }
    }
    var u = (x - GU.x) / 16, v = (z - GU.z) / 16;
    if (u < 0 || v < 0 || u >= GU.nx - 1 || v >= GU.nz - 1) return 0;
    i = Math.floor(u); j = Math.floor(v); u -= i; v -= j; k = j * GU.nx + i;
    var a = GU.v[k] + (GU.v[k + 1] - GU.v[k]) * u, b = GU.v[k + GU.nx] + (GU.v[k + GU.nx + 1] - GU.v[k + GU.nx]) * u;
    return a + (b - a) * v;
  }

  function distanciaAoEixo(o, x, z) {
    var ex = x - o.a.x, ez = z - o.a.z, s = limitar(ex * o.ux + ez * o.uz, 0, o.L);
    ex -= o.ux * s; ez -= o.uz * s;
    return Math.sqrt(ex * ex + ez * ez);
  }
  /** Há pista ou acostamento a menos de `margem` metros de (x, z)? */
  function ocupa(x, z, margem) {
    if (!E.pronto) preparar();
    var lista = daCelula(x, z), m = Number.isFinite(margem) ? margem : 0;
    if (!lista) return false;
    for (var i = 0; i < lista.length; i++) if (lista[i].tipo >= 0 && distanciaAoEixo(lista[i], x, z) <= lista[i].nucleo + m) return true;
    return false;
  }
  /** '' | 'rodovia' | 'rua' | 'terra': o que se pisa em (x, z). A mais nobre ganha no cruzamento. */
  function tipoEm(x, z) {
    if (!E.pronto) preparar();
    var lista = daCelula(x, z), t = RUINA;
    if (lista) for (var i = 0; i < lista.length; i++) if (lista[i].tipo >= 0 && lista[i].tipo < t && distanciaAoEixo(lista[i], x, z) <= lista[i].larg / 2) t = lista[i].tipo;
    if (t !== RUINA) return NOMES[t];
    if (passeio(x, z) && PS.e >= 0 && PS.e <= PS.w && PS.k > 0.3) return 'rua';             // calçada: concreto, soa e rola como a rua
    return patioEm(x, z, 0) && !(typeof Construcoes !== 'undefined' && Construcoes.dentro && Construcoes.dentro(x, Mundo.altura(x, z) + 1, z)) ? 'rua' : '';
  }

  /** Quanto a pista fica acima do terreno em (x, z): é onde o pé e a roda encostam. Na beirada desce em 30 cm. */
  function capa(x, z) {
    if (!E.pronto) preparar();
    var lista = daCelula(x, z), k = 0;
    if (lista) for (var i = 0; i < lista.length && k < 1; i++) if (lista[i].tipo >= 0) k = Math.max(k, Math.min(1, (lista[i].larg / 2 - distanciaAoEixo(lista[i], x, z)) / 0.3));
    if (k < 1 && lista) { if (passeio(x, z) && PS.e <= PS.w) k = Math.max(k, PS.e > -0.14 ? Math.min(1, PS.k * 3) : 0); if (k < 1 && patioEm(x, z, -0.3)) k = 1; } else if (!lista && patioEm(x, z, -0.3)) k = 1;
    return k * ALTO;
  }

  // ── fatias: cada estação de 4 m tem um pedaço dono ─────────────────────────────────────────
  function chave(cx, cz) { return (cx + 512) * 1024 + cz + 512; }
  function donoDe(x, z) { return chave(Math.floor(x / 64), Math.floor(z / 64)); }
  function fatiar() {
    for (var i = 0; i < E.trechos.length; i++) {
      var t = E.trechos[i], n = t.urb ? t.n : Math.ceil(t.L / PASSO), ds = t.urb ? t.L / t.n : PASSO; // na cidade, um passo é um nó do perfil (8 m)
      for (var k = 0; k < n; k++) {
        var s = Math.min(t.L, (k + 0.5) * ds), d;
        // perto do nó, tudo é do pedaço do nó: o cruzamento sai inteiro da mesma malha, na ordem certa
        if (s < 16) d = donoDe(t.a.x, t.a.z); else if (s > t.L - 16) d = donoDe(t.b.x, t.b.z); else d = donoDe(t.a.x + t.ux * s, t.a.z + t.uz * s);
        var l = E.fatias.get(d);
        if (!l) E.fatias.set(d, l = []);
        var perto = s < 16 ? t.pontaA : (s > t.L - 16 ? t.pontaB : null);
        l.push({ t: t, k: k, n: n, ordem: (TERRA - t.tipo) * 2 + (t.urb ? 1.5 : perto && perto.principal ? 1 : 0) });
      }
    }
    E.fatias.forEach(function (l) { l.sort(function (a, b) { return a.ordem - b.ordem || a.t.i - b.t.i || a.k - b.k; }); });
    for (var id in E.nos) {
      var no = E.nos[id];
      if (no.ramos.length > 2 || (no.ramos.length === 2 && no.principal && !no.ramos[0].par)) { var c = donoDe(no.x, no.z), lc = E.fatias.get(c); if (lc) (lc.nos || (lc.nos = [])).push(no); }
      if (no.mesa || no.cantos.length) { var lm = E.fatias.get(donoDe(no.x, no.z)); if (lm) (lm.mesas || (lm.mesas = [])).push(no); }
    }
  }

  // ── a textura: um atlas em U (rodovia, rua, terra, decalques); em V repete a cada 16 m ─────
  var TL = 1024, TA = 1024, METROS_V = 16;
  var AT = [{ x: 4, l: 440 }, { x: 456, l: 250 }, { x: 716, l: 140 }, { x: 866, l: 154 }]; // px
  function pintarTextura() {
    var tela = document.createElement('canvas'); tela.width = TL; tela.height = TA;
    var g = tela.getContext('2d'), r = Sorte.de(4401, 1, 7), PM = TA / METROS_V, i, k;
    g.lineCap = 'round'; g.lineJoin = 'round';
    function cor(a, v) { var q = 1 + (Math.round(r() * 15) / 15 - 0.5) * v; return 'rgb(' + Math.round(a[0] * q) + ',' + Math.round(a[1] * q) + ',' + Math.round(a[2] * q) + ')'; }
    // desenha três vezes, uma acima e uma abaixo: o que sai por um lado entra pelo outro
    function volta(fn) { for (var v = -1; v <= 1; v++) { g.save(); g.translate(0, v * TA); fn(); g.restore(); } }
    function manchas(x0, l, quantas, c, a0, a1, rmax) {
      for (var q = 0; q < quantas; q++) {
        var x = x0 + r() * l, y = r() * TA, rx = 6 + r() * rmax, ry = rx * (0.8 + r() * 2.6), al = a0 + r() * (a1 - a0);
        volta(function () { var gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, 'rgba(' + c + ',' + al + ')'); gr.addColorStop(1, 'rgba(' + c + ',0)'); g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); });
      }
    }
    function rachadura(x, y, ang, passos, larg, estilo, x0, x1) {
      var p = [x, y];
      for (var q = 0; q < passos; q++) { ang += (r() - 0.5) * 1.3; x = limitar(x + Math.cos(ang) * 11, x0, x1); y += Math.sin(ang) * 11; p.push(x, y); }
      volta(function () { g.strokeStyle = estilo; g.lineWidth = larg; g.beginPath(); g.moveTo(p[0], p[1]); for (var q = 2; q < p.length; q += 2) g.lineTo(p[q], p[q + 1]); g.stroke(); });
      return p;
    }
    function pedrisco(x0, l, n, cores) { for (var q = 0; q < n; q++) { var x = x0 + r() * l, y = r() * TA, s = 0.8 + r() * r() * 2.4; g.fillStyle = cor(cores[Math.floor(r() * cores.length)], 0.3); g.fillRect(x, y, s, s * (0.7 + r() * 0.5)); } }
    function asfalto(x0, l, tom) {
      g.fillStyle = 'rgb(' + tom + ')'; g.fillRect(x0, 0, l, TA);
      manchas(x0, l, 46, '30,30,32', 0.08, 0.3, 46); manchas(x0, l, 40, '126,120,108', 0.06, 0.2, 50);
      pedrisco(x0, l, l * 40, [[94, 94, 93], [70, 70, 71], [108, 105, 99], [60, 60, 62]]);
    }
    function trincas(x0, l, n) {
      for (var q = 0; q < n; q++) {
        var x = x0 + r() * l, y = r() * TA, p = rachadura(x, y, r() * 6.3, 7 + r() * 16, 0.9 + r() * 0.9, 'rgba(26,26,27,0.7)', x0, x0 + l);
        for (var b = 4; b < p.length - 4; b += 6) if (r() < 0.7) rachadura(p[b], p[b + 1], r() * 6.3, 3 + r() * 5, 0.8, 'rgba(28,28,29,0.55)', x0, x0 + l);
      }
      // rachadura selada com piche: larga, preta e torta
      for (q = 0; q < n * 0.2; q++) rachadura(x0 + r() * l, r() * TA, 1.57 + (r() - 0.5), 16 + r() * 22, 2.3, 'rgba(38,38,40,0.62)', x0, x0 + l);
      // mato nascendo na trinca
      for (q = 0; q < n * 3; q++) { x = x0 + r() * l; y = r() * TA; g.fillStyle = 'rgba(' + (92 + r() * 30) + ',' + (98 + r() * 26) + ',54,0.75)'; for (var h = 0; h < 7; h++) g.fillRect(x + (r() - 0.5) * 9, y + (r() - 0.5) * 9, 2, 2); }
    }
    function faixa(x, larg, c, cheio, vazio) {
      for (var y = 0; y < TA; y += cheio + vazio) {
        g.fillStyle = 'rgba(' + c + ',0.8)'; g.fillRect(x - larg / 2, y, larg, Math.min(cheio, TA - y));
      }
      // o tempo comeu a tinta: riscos e bolhas de asfalto por cima
      for (var q = 0; q < TA * 0.55; q++) { var cz = Math.round(66 + r() * 24); g.fillStyle = 'rgba(' + cz + ',' + cz + ',' + cz + ',' + (0.35 + r() * 0.6) + ')'; g.fillRect(x - larg / 2 + r() * larg - 2, r() * TA, 1.5 + r() * 4, 1 + r() * 6); }
    }
    var a = AT[0], ppm = a.l / (12 + 2 * ACOST[0]), ac = ACOST[0] * ppm, bl = a.l - 2 * ac;
    // rodovia: cascalho, pista, trilhas de pneu, faixa dupla no meio e bordas brancas
    g.fillStyle = 'rgb(118,104,84)'; g.fillRect(a.x - 4, 0, a.l + 8, TA);
    pedrisco(a.x - 4, ac + 8, 5200, [[134, 122, 102], [104, 92, 74], [152, 142, 124], [82, 74, 62]]); pedrisco(a.x + a.l - ac - 4, ac + 8, 5200, [[134, 122, 102], [104, 92, 74], [152, 142, 124], [82, 74, 62]]);
    asfalto(a.x + ac, bl, '90,90,90');
    for (i = 0; i < 4; i++) { var tx = a.x + ac + bl * [0.14, 0.34, 0.66, 0.86][i]; var gt = g.createLinearGradient(tx - 20, 0, tx + 20, 0); gt.addColorStop(0, 'rgba(38,38,40,0)'); gt.addColorStop(0.5, 'rgba(38,38,40,0.34)'); gt.addColorStop(1, 'rgba(38,38,40,0)'); g.fillStyle = gt; g.fillRect(tx - 20, 0, 40, TA); }
    faixa(a.x + a.l / 2 - 5.2, 4.4, '196,158,66', TA, 0); faixa(a.x + a.l / 2 + 5.2, 4.4, '196,158,66', 4 * PM, 4 * PM);
    faixa(a.x + ac + 9, 4, '188,186,176', TA, 0); faixa(a.x + a.l - ac - 9, 4, '188,186,176', TA, 0);
    trincas(a.x + ac, bl, 26);
    // rua: asfalto mais claro e gasto, com sarjeta de concreto quebrado
    a = AT[1]; ppm = a.l / (8 + 2 * ACOST[1]); ac = ACOST[1] * ppm; bl = a.l - 2 * ac;
    g.fillStyle = 'rgb(112,100,82)'; g.fillRect(a.x - 4, 0, a.l + 8, TA);
    pedrisco(a.x - 4, a.l + 8, 3000, [[130, 118, 98], [98, 88, 72], [146, 136, 118]]);
    asfalto(a.x + ac, bl, '100,99,95');
    for (k = 0; k < 2; k++) for (i = 0; i < 16; i++) { if (r() < 0.12) continue; var gx = k ? a.x + a.l - ac - 1 : a.x + ac - 11; g.fillStyle = cor([142, 138, 128], 0.2); g.fillRect(gx, i * PM + 1, 12, PM - 2.5); g.fillStyle = 'rgba(30,30,30,0.4)'; g.fillRect(k ? gx - 2 : gx + 12, i * PM, 2.5, PM); }
    trincas(a.x + ac + 4, bl - 8, 20);
    // terra: chão batido, duas trilhas de roda e o capim no meio
    a = AT[2]; g.fillStyle = 'rgb(128,104,76)'; g.fillRect(a.x - 4, 0, a.l + 8, TA);
    manchas(a.x, a.l, 40, '92,72,50', 0.12, 0.35, 34); manchas(a.x, a.l, 36, '158,134,102', 0.1, 0.3, 30);
    pedrisco(a.x, a.l, 6500, [[146, 122, 92], [104, 84, 60], [160, 142, 114], [88, 72, 52]]);
    for (i = 0; i < 2; i++) for (k = 0; k < 3; k++) { var xt = a.x + a.l * (i ? 0.7 : 0.3), amp = 3 + k * 2; volta(function () { g.strokeStyle = 'rgba(82,62,43,' + (0.36 - k * 0.09) + ')'; g.lineWidth = 9 + k * 7; g.beginPath(); for (var y = -20; y <= TA + 20; y += 32) g.lineTo(xt + Math.sin(y / TA * 6.2832 * (2 + i)) * amp, y); g.stroke(); }); }
    for (i = 0; i < 900; i++) { var xc = a.x + a.l * 0.5 + (r() - 0.5) * a.l * 0.2, yc = r() * TA; g.strokeStyle = 'rgba(' + (104 + r() * 40) + ',' + (104 + r() * 30) + ',58,0.75)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(xc, yc); g.lineTo(xc + (r() - 0.5) * 6, yc - 3 - r() * 7); g.stroke(); }

    // ── por ponto: borda comida pelo mato (o alfa) e grão fino. A cor não vai a preto onde some:
    // por isso DataTexture (o canvas perde a cor de ponto transparente e a borda escurece ao longe).
    var img = g.getImageData(0, 0, TL, TA).data, dados = new Uint8Array(TL * TA * 4), RN = 64, rn = new Float32Array(RN * RN), x, y, o;
    dados.set(img);
    for (i = 0; i < rn.length; i++) rn[i] = r();
    function ruido(u, v) { var ix = Math.floor(u), iy = Math.floor(v), fx = u - ix, fy = v - iy, x0 = ix & 63, x1 = (ix + 1) & 63, y0 = (iy & 63) * 64, y1 = ((iy + 1) & 63) * 64; return (rn[y0 + x0] * (1 - fx) + rn[y0 + x1] * fx) * (1 - fy) + (rn[y1 + x0] * (1 - fx) + rn[y1 + x1] * fx) * fy; }
    var some = [46, 26, 34];
    for (i = 0; i < 3; i++) {
      a = AT[i];
      for (y = 0; y < TA; y++) for (x = a.x - 4; x < a.x + a.l + 4; x++) {
        o = (y * TL + x) * 4;
        var gr = 1 + (rn[(x * 7 + y * 13) & 4095] - 0.5) * 0.16; // grão
        dados[o] *= gr; dados[o + 1] *= gr; dados[o + 2] *= gr;
        var bd = Math.min(x - a.x, a.x + a.l - 1 - x), al = 255;
        if (bd < some[i] * 1.5) { var nn = ruido(x / 9, y / 16) * 0.6 + ruido(x / 3, y / 4) * 0.4; al = limitar((bd / some[i] - nn * 0.75) * 2.6, 0, 1) * 255; if (bd <= 1) al = 0; }
        dados[o + 3] = al;
      }
    }
    // decalques em 6 quadros: 0 remendo, 1 terra pisada, 2-3 buraco, 4 sombra de contato (e óleo), 5 trinca de jacaré
    a = AT[3]; var AH = TA / 6;
    for (i = 0; i < 6; i++) for (y = 0; y < AH; y++) for (x = 0; x < a.l; x++) {
      o = ((Math.floor(i * AH) + y) * TL + a.x + x) * 4;
      var u = x / a.l * 2 - 1, v = y / AH * 2 - 1, n1 = ruido(x / 12 + i * 9, y / 12), n2 = ruido(x / 3 + i * 5, y / 3), d, c0, c1, c2;
      if (i === 1) { d = Math.pow(u * u * u * u + v * v * v * v, 0.25) + (n1 - 0.5) * 0.5 + (n2 - 0.5) * 0.14; al = limitar((0.9 - d) * 3.2, 0, 1) * 0.92; var ns = 0.82 + n2 * 0.2 + (ruido(x / 1.3, y / 1.3) - 0.5) * 0.24 + (n1 - 0.5) * 0.24; c0 = 126 * ns; c1 = 105 * ns; c2 = 77 * ns; }
      else if (i < 1) { d = Math.max(Math.abs(u), Math.abs(v)) + (n1 - 0.5) * 0.12; al = limitar((0.86 - d) * 24, 0, 1); var bor = limitar((d - 0.76) * 14, 0, 1); c0 = c1 = 52 + n2 * 20 - bor * 20; c2 = c0 + 1; }
      else if (i < 4) { d = Math.sqrt(u * u + v * v) + (n1 - 0.5) * 0.75 + (n2 - 0.5) * 0.12; al = limitar((0.86 - d) * 9, 0, 1); var f = limitar((0.66 - d) * 6, 0, 1); c0 = 44 + f * (74 + n2 * 34); c1 = 43 + f * (56 + n2 * 28); c2 = 43 + f * (32 + n2 * 22); if (v < 0 && d > 0.36 && d < 0.66) { c0 *= 0.5; c1 *= 0.5; c2 *= 0.5; } }
      else if (i === 4) { d = Math.pow(u * u * u * u + v * v * v * v, 0.25) + (n1 - 0.5) * 0.06; d = limitar((0.98 - d) * 2.3, 0, 1); al = d * d * (3 - 2 * d) * 0.7; c0 = c1 = c2 = 22; }
      else { d = Math.sqrt(u * u + v * v) + (n1 - 0.5) * 0.3; var cel = Math.min(Math.abs(Math.sin(x / 7 + n1 * 5)), Math.abs(Math.sin(y / 8 + n1 * 6))); al = limitar((0.92 - d) * 4, 0, 1) * (cel < 0.2 ? 0.85 : 0.12); c0 = c1 = c2 = 28; }
      dados[o] = c0; dados[o + 1] = c1; dados[o + 2] = c2; dados[o + 3] = al * 255;
    }
    var tex = new THREE.DataTexture(dados, TL, TA, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  // ── a malha de um pedaço ───────────────────────────────────────────────────────────────────
  var NENHUMA = [];
  var buf = { p: [], n: [], u: [], c: [], a: [], i: [] }; // reaproveitado entre pedaços
  function vertice(x, z, u, v, nx, nz, tom, alfa) {
    var k = buf.p.length / 3;
    buf.p.push(x, ajustar(x, z, 0, true) + ALTO, z);
    buf.n.push(nx, 1, nz); buf.u.push(u, v); buf.c.push(tom, tom, tom, alfa); buf.a.push(0, 0, 0, 0);
    return k;
  }
  function quad(a, b, c, d) { buf.i.push(a, b, c, b, d, c); } // a,b = estação de trás (esq., dir.); c,d = a da frente
  var COL = [0, 0, 0, 0, 0];
  function estacao(f, k) {
    var t = f.t, s0 = Math.min(t.L, k * PASSO), a = AT[t.tipo], v, j;
    var kA = limitar(s0 / 12, 0, 1), kB = limitar((t.L - s0) / 12, 0, 1), larg = t.larg + (t.largA - t.larg) * (1 - kA) + (t.largB - t.larg) * (1 - kB);
    var A = larg / 2, T = A + ACOST[t.tipo], uA = ACOST[t.tipo] / (t.larg + 2 * ACOST[t.tipo]);
    var sorte = Math.sin(t.i * 91.7 + k * 12.9898) * 43758.5453; sorte -= Math.floor(sorte);
    var tom = 0.92 + sorte * 0.14, alfa = 1;
    if (t.pontaA.some && s0 < t.pontaA.some) alfa = 0; if (t.pontaB.some && t.L - s0 < t.pontaB.some) alfa = 0;
    var dh = (ajustar(t.a.x + t.ux * Math.min(t.L, s0 + 3), t.a.z + t.uz * Math.min(t.L, s0 + 3), 0) - ajustar(t.a.x + t.ux * Math.max(0, s0 - 3), t.a.z + t.uz * Math.max(0, s0 - 3), 0)) / 6;
    for (j = 0; j < 5; j++) {
      var af = j === 0 ? -T : j === 1 ? -A : j === 2 ? 0 : j === 3 ? A : T, s = s0;
      var ini = af * t.pontaA.esquadro - t.pontaA.avanco, fim = t.L + af * t.pontaB.esquadro + t.pontaB.avanco;
      if (k === 0) s = ini; else if (s < ini) s = ini;
      if (k === f.n) s = fim; else if (s > fim) s = fim;
      v = j === 0 ? 0 : j === 1 ? uA : j === 2 ? 0.5 : j === 3 ? 1 - uA : 1;
      COL[j] = vertice(t.a.x + t.ux * s - t.uz * af, t.a.z + t.uz * s + t.ux * af, (a.x + v * a.l) / TL, s / METROS_V + t.i * 0.37, -dh * t.ux, -dh * t.uz, tom * (j === 0 || j === 4 ? 0.94 : 1), alfa);
    }
  }
  // O asfalto da rua que chega entra pelo acostamento da estrada principal.
  function boca(no, r) {
    var p = no.principal || null, t = r.t, A = t.larg / 2, meio = p ? p.t.larg / 2 : A, nuc = p ? p.t.nucleo : A + 1;
    var sen = p ? Math.max(0.5, Math.abs(r.ux * p.uz - r.uz * p.ux)) : 1, a = AT[RUA], ini = (meio - 0.5) / sen, fim = (nuc + 1.6) / sen, l = [], j;
    for (j = 0; j < 3; j++) {
      var s = ini + (fim - ini) * j / 2, h = A + (1 - j / 2) * 1.3, v = s / METROS_V + t.i * 0.37 + 0.2, x = no.x + r.ux * s, z = no.z + r.uz * s, al = j === 1 ? 1 : (j ? 1 : 0.9);
      l.push(vertice(x - r.uz * h, z + r.ux * h, (a.x + a.l * 0.12) / TL, v, 0, 0, 0.96, 0), vertice(x - r.uz * (h - 0.7), z + r.ux * (h - 0.7), (a.x + a.l * 0.16) / TL, v, 0, 0, 0.96, al),
        vertice(x + r.uz * (h - 0.7), z - r.ux * (h - 0.7), (a.x + a.l * 0.84) / TL, v, 0, 0, 0.96, al), vertice(x + r.uz * h, z - r.ux * h, (a.x + a.l * 0.88) / TL, v, 0, 0, 0.96, 0));
    }
    // o lado + (−uz, ux) fica à direita de quem sai do nó: a ordem inverte em relação à estação
    for (j = 0; j < 2; j++) for (var q = 0; q < 3; q++) quad(l[j * 4 + q + 1], l[j * 4 + q], l[j * 4 + q + 5], l[j * 4 + q + 4]);
    if (t.urb) for (j = 0; j < l.length; j++) { var k = l[j], pu = pisoDaRua(t), mu = T.METROS[pu], ex = buf.p[k * 3] - t.a.x, ez = buf.p[k * 3 + 2] - t.a.z; buf.a[k * 4] = pu + 1; buf.a[k * 4 + 1] = 64; buf.u[k * 2] = pu ? (ez * t.ux - ex * t.uz) / mu : buf.p[k * 3] / mu; buf.u[k * 2 + 1] = pu ? (ex * t.ux + ez * t.uz) / mu : buf.p[k * 3 + 2] / mu; } // o mesmo asfalto da rua da cidade
  }
  function decalque(f) {
    var t = f.t, r = Sorte.de(Mundo.semente, 44 + t.i, f.k), sorteio = r();
    if (t.tipo === TERRA || sorteio > 0.4) return;
    var q = [0, 0, 2, 3, 5, 5][Math.floor(r() * 6)], h = (q < 2 ? 0.9 : 0.5) + r() * (q > 3 ? 1.3 : 0.8), s = (f.k + 0.5) * PASSO, af = (r() * 2 - 1) * (t.larg / 2 - h - 0.3), g = q < 2 ? (r() - 0.5) * 0.12 : r() * 6.28, a = AT[3], l = [], j;
    if (s < 6 || s > t.L - 6) return;
    var x = t.a.x + t.ux * s - t.uz * af, z = t.a.z + t.uz * s + t.ux * af, comp = q < 2 ? 1 + r() * 1.2 : 1, c = Math.cos(g), se = Math.sin(g);
    for (j = 0; j < 4; j++) {
      var e = (j & 1 ? 1 : -1) * h, d = (j & 2 ? 1 : -1) * h * comp, e2 = e * c - d * se, d2 = e * se + d * c;
      l.push(vertice(x - t.uz * e2 + t.ux * d2, z + t.ux * e2 + t.uz * d2, (a.x + 3 + (j & 1 ? a.l - 6 : 0)) / TL, (q + (j & 2 ? 0.98 : 0.02)) / 6, 0, 0, 1, 1));
    }
    quad(l[0], l[1], l[2], l[3]);
  }

  // Decalque de chão: sombra de contato embaixo de casa, carro e caixa, ou (solo) a terra pisada em
  // volta da casa. { x, z, hx, hz, rumo, forca, solo }.
  function sombra(o) {
    var c = Math.cos(o.rumo), s = Math.sin(o.rumo), a = AT[3], nx = Math.max(1, Math.ceil(o.hx / 4)), nz = Math.max(1, Math.ceil(o.hz / 4)), i, j, l = [];
    for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) {
      var lx = (i / nx * 2 - 1) * o.hx, lz = (j / nz * 2 - 1) * o.hz, x = o.x + lx * c + lz * s, z = o.z - lx * s + lz * c;
      var v = vertice(x, z, (a.x + 2 + (a.l - 4) * i / nx) / TL, ((o.solo ? 1.02 : 4.02) + 0.96 * j / nz) / 6, 0, 0, o.solo ? 1 : 0.5, o.forca);
      buf.p[v * 3 + 1] = Mundo.altura(x, z) + ALTO; // pode estar fora da estrada
      l.push(v);
    }
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { var k = j * (nx + 1) + i; quad(l[k + nx + 1], l[k + nx + 2], l[k], l[k + 1]); }
  }

  // Pátio: asfalto velho em volta do posto e da oficina, por baixo das estradas e com a borda comida.
  function patio(o) {
    var c = Math.cos(o.rumo), s = Math.sin(o.rumo), a = AT[RUA], M = 6.4, nx = Math.max(2, Math.ceil(o.hx * 2 / M * 2)), nz = Math.max(2, Math.ceil(o.hz / 2)), i, j, l = [];
    for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) {
      var ai = i === 0 ? 0.8 : i === nx ? nx - 0.8 : i, aj = j === 0 ? 0 : j;
      if (i === 1 && nx > 2) ai = 1.1; if (i === nx - 1 && nx > 2) ai = nx - 1.1;
      var lx = (ai / nx * 2 - 1) * o.hx, lz = (aj / nz * 2 - 1) * o.hz, x = o.x + lx * c + lz * s, z = o.z - lx * s + lz * c, m = Math.abs(((lx + 200 * M) / M) % 2 - 1);
      var v = vertice(x, z, (a.x + a.l * (0.17 + 0.66 * m)) / TL, lz / METROS_V + 0.4, 0, 0, o.tom || 0.97, i && j && i < nx && j < nz ? 1 : 0);
      buf.p[v * 3 + 1] = Mundo.altura(x, z) + ALTO; l.push(v);
    }
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { var k = j * (nx + 1) + i; quad(l[k + nx + 1], l[k + nx + 2], l[k], l[k + 1]); }
  }

  // ── cidade: a malha ────────────────────────────────────────────────────────────────────────
  // `aux` por ponto: [0 = atlas das estradas, senão camada + 1 · metros até a beira × 16 · marca · comprimento × 16]
  function ponto(x, y, z, u, v, nx, ny, nz, tom, alfa, piso, beira, marca, ao) {
    var k = buf.p.length / 3;
    buf.p.push(x, y, z); buf.n.push(nx, ny, nz); buf.u.push(u, v); buf.c.push(tom, tom, tom, alfa); buf.a.push(piso + 1, Math.min(255, beira * 16), marca, limitar(ao * 16, 0, 255));
    return k;
  }
  function rolo(a, b, c) { var v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); }
  /** Asfalto da cidade entre os cortes das mesas: três pontos por estação (beira, eixo, beira). */
  var EST = [0, 0, 0];
  function estacaoUrbana(t, s, piso, alfa) {
    var A = t.larg / 2, tom = 0.95 + rolo(t.i, Math.round(s), 1) * 0.1, dh = (ajustar(t.a.x + t.ux * Math.min(t.L, s + 3), t.a.z + t.uz * Math.min(t.L, s + 3), 0) - ajustar(t.a.x + t.ux * Math.max(0, s - 3), t.a.z + t.uz * Math.max(0, s - 3), 0)) / 6;
    for (var j = 0; j < 3; j++) {
      var af = (j - 1) * A, x = t.a.x + t.ux * s - t.uz * af, z = t.a.z + t.uz * s + t.ux * af, m = T.METROS[piso];
      EST[j] = ponto(x, ajustar(x, z, 0, true) + ALTO, z, piso ? af / m : x / m, piso ? s / m : z / m, -dh * t.ux, 1, -dh * t.uz, tom, alfa, piso, j === 1 ? A : 0, t.urb - 1, 0);
    }
  }
  function pisoDaRua(t) { return t.urb === 2 && t.larg >= 10 && rolo(t.i, 5, 2) < 0.62 ? T.CONCRETO : T.ASFALTO; }
  function ruaUrbana(f) {
    var t = f.t, ds = t.L / t.n, a = Math.max(t.corteA, f.k * ds), b = Math.min(t.L - t.corteB, (f.k + 1) * ds), piso = pisoDaRua(t), q = [a, b], i, e0, e1, e2;
    if (b - a < 0.02) return;
    if (t.desbA > a && t.desbA < b) q.push(t.desbA); if (t.L - t.desbB > a && t.L - t.desbB < b) q.push(t.L - t.desbB);
    q.sort(function (x, y) { return x - y; });
    for (i = 0; i < q.length; i++) {
      e0 = EST[0]; e1 = EST[1]; e2 = EST[2];
      estacaoUrbana(t, q[i], piso, Math.min(t.desbA ? limitar(q[i] / t.desbA, 0, 1) : 1, t.desbB ? limitar((t.L - q[i]) / t.desbB, 0, 1) : 1));
      if (i) { quad(e0, e1, EST[0], EST[1]); quad(e1, e2, EST[1], EST[2]); }
    }
    for (i = 0; i < 2; i++) { // onde não há calçada, a beira velha: sarjeta quebrada e terra
      var c = t.lados[i], g = [[Math.max(a, t.corteA), Math.min(b, c.a + (c.capA ? 1.5 : 0))], [Math.max(a, t.L - c.b - (c.capB ? 1.5 : 0)), Math.min(b, t.L - t.corteB)]];
      for (var k = 0; k < 2; k++) if (g[k][1] - g[k][0] > 0.1) { var p = secaoDoTrecho(t, i, g[k][0]), r = secaoDoTrecho(t, i, g[k][1]); beira(i ? p : r, i ? r : p); }
    }
  }
  function secaoDoTrecho(t, lado, s) {
    var g = lado ? 1 : -1, nx = -t.uz * g, nz = t.ux * g, a = t.larg / 2, x = t.a.x + t.ux * s, z = t.a.z + t.uz * s;
    return [x + nx * a, z + nz * a, x + nx * (a + t.w), z + nz * (a + t.w), x + nx * (a + t.w + SAIA), z + nz * (a + t.w + SAIA), 1, -nx, -nz];
  }
  // Asfalto que acaba sem guia: a terra avança sobre ele. De `p` para `r`, com o asfalto à esquerda de quem anda.
  function beira(p, r) {
    var a = AT[TERRA], u = (a.x + a.l * 0.37) / TL, l = [];
    [p, r].forEach(function (h) {
      var v = (Math.abs(p[7]) > Math.abs(p[8]) ? h[1] : h[0]) / METROS_V;
      for (var j = 0; j < 3; j++) { var d = j ? (j - 1) * -1.5 : 0.75; l.push(vertice(h[0] + h[7] * d, h[1] + h[8] * d, u + j * a.l * 0.14 / TL, v, 0, 0, 1, j === 1 ? 1 : 0)); }
    });
    for (var k = 0; k < 6; k++) tingir(l[k]);
    quad(l[0], l[1], l[3], l[4]); quad(l[1], l[2], l[4], l[5]);
  }
  /** Puxa o chão batido do atlas para a cor da terra das quadras. */
  function tingir(k) { buf.c[k * 4] *= 1.06; buf.c[k * 4 + 1] *= 1.26; buf.c[k * 4 + 2] *= 1.5; }
  // O cruzamento: junto do meio-fio, uma fita de 1 m com a distância certa (a sarjeta acompanha a curva); no miolo, um leque.
  function mesa(no) {
    var P = no.mesa, m = T.METROS[0], n = P.length, i, j, urb = no.cantos.length ? no.cantos[0].r.t.urb - 1 : 0, fora = [], perto = [];
    function por(x, z, d) { return ponto(x, ajustar(x, z, 0, true) + ALTO, z, x / m, z / m, 0, 1, 0, 0.99, 1, 0, d, urb, 0); }
    var c = por(no.x, no.z, 6);
    for (i = 0; i < n; i++) { var p = P[i]; perto.push(por(p[3], p[4], p[5])); fora.push(p[5] > 1 ? -1 : por(p[0], p[1], 0)); }
    for (i = 0; i < n; i++) {
      j = (i + 1) % n;
      buf.i.push(c, perto[j], perto[i]);
      if (P[i][2] === 1) continue;
      buf.i.push(perto[i], perto[j], fora[i], perto[j], fora[j], fora[i]);
      if (P[i][2] === 2) { var a = P[i], b = P[j], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.sqrt(dx * dx + dz * dz), k = [dz / l, -dx / l]; if (l < 0.3) continue; if ((no.x - a[0]) * k[0] + (no.z - a[1]) * k[1] < 0) { k[0] = -k[0]; k[1] = -k[1]; } beira([b[0], b[1], 0, 0, 0, 0, 1, k[0], k[1]], [a[0], a[1], 0, 0, 0, 0, 1, k[0], k[1]]); }
    }
  }
  /**
   * Um pano de calçada entre as seções `p` e `r`: cara do meio-fio, piso e a saia de terra que desce para a quadra.
   * `esq` = a rua fica à esquerda de quem anda de p para r. `op`: { piso, tom, marca, ao, uv(x, z) → UV }.
   */
  var UV = [0, 0];
  function pano(p, r, esq, op) {
    var l = [], j, h, comp = Math.sqrt((r[0] - p[0]) * (r[0] - p[0]) + (r[1] - p[1]) * (r[1] - p[1])), a = AT[TERRA];
    for (j = 0; j < 2; j++) {
      h = j ? r : p;
      var yc = ajustar(h[0], h[1], 0, true) + ALTO, yf = ajustar(h[2], h[3], 0, true) + ALTO, ys = ajustar(h[4], h[5], 0, true) + 0.01, k = h[6], kf = op.arco ? 1 : k, al = op.arco ? 1 : limitar(k * 1.6, 0, 1), ao = op.ao + (j ? comp : 0), w = op.w;
      op.uv(h[0], h[1]); var u = UV[0], v = UV[1];
      l.push(ponto(h[0], yc - 0.01, h[1], u, v, h[7], 0.15, h[8], op.tom * 0.8, al, op.piso, 0, op.marca, ao), ponto(h[0], yc + ALTURA * k, h[1], u + 0.02, v, h[7], 0.35, h[8], op.tom, al, op.piso, 0, op.marca, ao));
      l.push(ponto(h[0], yc + ALTURA * k, h[1], u, v, h[7] * (op.arco ? 1 - k : 0) * 0.05, 1, h[8] * (op.arco ? 1 - k : 0) * 0.05, op.tom, al, op.piso, 0, op.marca, ao));
      op.uv(h[2], h[3]);
      l.push(ponto(h[2], yf + ALTURA * kf, h[3], UV[0], UV[1], 0, 1, 0, op.tom * 0.94, al, op.piso, w, op.marca, ao));
      var tu = (a.x + a.l * 0.36) / TL, tv = ((h[2] + h[3]) % 16 + 16) / METROS_V;
      l.push(ponto(h[2], yf + ALTURA * kf, h[3], tu, tv, 0, 1, 0, 0.92, al, -1, 0, 0, 0), ponto(h[4], ys, h[5], tu + a.l * 0.12 / TL, tv, 0, 1, 0, 1, 0, -1, 0, 0, 0));
      tingir(l[l.length - 1]); tingir(l[l.length - 2]);
    }
    // 0 pé, 1 quina (cara) · 2 quina, 3 fundo (piso) · 4 fundo, 5 barra (saia)
    if (esq) { quad(l[0], l[1], l[6], l[7]); quad(l[2], l[3], l[8], l[9]); quad(l[4], l[5], l[10], l[11]); }
    else { quad(l[1], l[0], l[7], l[6]); quad(l[3], l[2], l[9], l[8]); quad(l[5], l[4], l[11], l[10]); }
  }
  // Cada dono fez a sua calçada: o piso muda a cada 16 ou 24 m, como em toda cidade do interior.
  function pisoDaCalcada(t, lado, k) {
    var r = rolo(t.i * 3 + lado, Math.floor((k + lado) / (2 + (t.i & 1))), 7);
    return t.urb === 2 ? (r < 0.4 ? T.PLACAS : T.CIMENTADO) : r < 0.46 ? T.PLACAS : r < 0.76 ? T.LADRILHO : T.CIMENTADO;
  }
  function calcadaReta(f) {
    var t = f.t, ds = t.L / t.n, lado, i;
    for (lado = 0; lado < 2; lado++) {
      var c = t.lados[lado], a = Math.max(c.a, f.k * ds), b = Math.min(t.L - c.b, (f.k + 1) * ds), q = [a, b];
      if (b - a < 0.02) continue;
      if (c.capA && c.a + CAIMENTO > a && c.a + CAIMENTO < b) q.push(c.a + CAIMENTO); if (c.capB && t.L - c.b - CAIMENTO > a && t.L - c.b - CAIMENTO < b) q.push(t.L - c.b - CAIMENTO);
      q.sort(function (x, y) { return x - y; });
      var piso = pisoDaCalcada(t, lado, f.k), m = T.METROS[piso], caiado = t.urb === 1 && t.larg >= 10 && rolo(t.i, lado, Math.floor(f.k / 3)) < 0.55 ? 1 : 0;
      var op = { piso: piso, tom: 0.9 + rolo(t.i, lado, Math.floor(f.k / 2) + 9) * 0.2, marca: caiado + (t.urb - 1) * 2, ao: 0, w: t.w, arco: false, uv: function (x, z) { var dx = x - t.a.x, dz = z - t.a.z; UV[0] = (Math.abs(dz * t.ux - dx * t.uz) - t.larg / 2) / m; UV[1] = (dx * t.ux + dz * t.uz) / m; } };
      for (i = 0; i + 1 < q.length; i++) {
        var p = secaoDoTrecho(t, lado, q[i]), r = secaoDoTrecho(t, lado, q[i + 1]);
        [[p, q[i]], [r, q[i + 1]]].forEach(function (h) { var k = 1; if (c.capA) k = Math.min(k, (h[1] - c.a) / CAIMENTO); if (c.capB) k = Math.min(k, (t.L - c.b - h[1]) / CAIMENTO); h[0][6] = Math.max(0, k); });
        op.ao = q[i] - Math.floor(q[i]); pano(p, r, lado === 1, op);
      }
    }
  }
  function calcadaDaEsquina(c) {
    var r = c.r, no = c.no, m = T.METROS[T.PLACAS], ao = 0;
    var op = { piso: T.PLACAS, tom: 1, marca: (r.t.urb - 1) * 2, ao: 0, w: c.w, arco: c.arco, uv: function (x, z) { var dx = x - no.x, dz = z - no.z; UV[0] = (dz * r.ux - dx * r.uz - r.t.larg / 2) / m; UV[1] = (dx * r.ux + dz * r.uz) / m; } };
    for (var i = 0; i + 1 < c.secoes.length; i++) { op.ao = ao; pano(c.secoes[i], c.secoes[i + 1], false, op); ao = (ao + 0.94) % 1; }
  }

  // ── o que se vê no chão da cidade: tinta, ferro, remendo, folha ────────────────────────────────────────────
  /** Um quadro de 31-texturas deitado em (x, z): `v` cresce para (ux, uz), `u` para a direita. `alto` = segue a calçada. */
  function chapa(nome, x, z, ux, uz, hu, hv, tom, alfa, alto, ate) {
    var q = T.QUADROS[nome], l = [], j;
    for (j = 0; j < 4; j++) {
      var a = (j & 1 ? 1 : -1) * hu, b = (j & 2 ? 1 : -1) * hv, px = x - uz * a + ux * b, pz = z + ux * a + uz * b, y = (alto ? Mundo.altura(px, pz) : ajustar(px, pz, 0, true)) + ALTO;
      l.push(ponto(px, y, pz, (q[1] + (j & 1 ? q[3] * (ate || 1) - 0.5 : 0.5)) / T.LADO, (q[2] + (j & 2 ? q[4] - 0.5 : 0.5)) / T.LADO, 0, 1, 0, tom, alfa, q[0], 0, 0, 0));
    }
    quad(l[0], l[1], l[2], l[3]);
  }
  function chapaNaCara(nome, x, z, nx, nz, meio, y0, y1) { // na cara do meio-fio, olhando para (nx, nz)
    var q = T.QUADROS[nome], l = [], y = ajustar(x, z, 0, true) + ALTO, j;
    for (j = 0; j < 4; j++) { var a = (j & 2 ? 1 : -1) * meio, b = j & 1; l.push(ponto(x + nz * a + nx * 0.006, y + (b ? y1 : y0), z - nx * a + nz * 0.006, (q[1] + (j & 2 ? q[3] : 0)) / T.LADO, (q[2] + (b ? 0.5 : q[4] - 0.5)) / T.LADO, nx, 0.1, nz, 1, 1, q[0], 0, 0, 0)); }
    quad(l[1], l[0], l[3], l[2]);
  }
  function miudezas(f) {
    var t = f.t, r = Sorte.de(Mundo.semente, 4400 + t.i, f.k), ds = t.L / t.n, s0 = f.k * ds, A = t.larg / 2, i, s, d = r();
    function em(nome, s, af, giro, hu, hv, alfa, alto) { var x = t.a.x + t.ux * s - t.uz * af, z = t.a.z + t.uz * s + t.ux * af, c = Math.cos(giro), e = Math.sin(giro); chapa(nome, x, z, t.ux * c - t.uz * e, t.uz * c + t.ux * e, hu, hv, 1, alfa, alto); }
    function livre(s, folga) { return s > t.corteA + folga && s < t.L - t.corteB - folga; }
    if (f.alto) { // na calçada
      for (i = 0; i < 2; i++) {
        var g = i ? 1 : -1, c = t.lados[i], q = r(), h = r(), v = r(); s = s0 + ds * (0.25 + v * 0.5);
        if (s < c.a + 3.5 || s > t.L - c.b - 3.5) continue;
        if (q < 0.13) em('buraco', s, g * (A + 0.75 + h * (t.w - 1.5)), v * 6.28, 0.4 + h * 0.35, 0.4 + v * 0.35, 1, true);
        else if (q < 0.21) em('placa', s, g * (A + t.w * 0.5), 0, t.w * 0.36, 0.9, 1, true);
        else if (q < 0.4) em('folhas', s, g * (A + t.w - 0.35), g > 0 ? -1.5708 : 1.5708, 1.5, 0.34, 0.95, true);
        else if (q < 0.62) em('mato', s, g * (A + 0.17), 1.5708, 1.4, 0.13, 1, true);
      }
      return;
    }
    s = s0 + ds * (0.3 + r() * 0.4); var af = (r() * 2 - 1) * (A - 1.7), a1 = r(), a2 = r(), ind = t.urb === 2;
    if (livre(s, 1.5)) {
      if (d < 0.17) em('remendo', s, af, r() < 0.5 ? 0 : 1.5708, 0.8 + a1, 0.6 + a2 * 0.7, 1);
      else if (d < 0.3) em('trinca', s, af, a1 * 6.28, 1 + a1, 0.7 + a2 * 0.6, 1);
      else if (d < (ind ? 0.48 : 0.38)) em('oleo', s, (a1 < 0.5 ? -1 : 1) * A * 0.5 + a2 - 0.5, a1 * 6.28, 0.5 + a2 * 0.6, 0.5 + a2 * 0.6, 1);
      else if (d < 0.56) em('lama', s, (a1 < 0.5 ? -1 : 1) * (A - 1.25 - a2 * 0.6), a1 * 6.28, 0.9 + a2 * 0.6, 0.8 + a1 * 0.5, 1);
      else if (d < 0.63) em('buraco', s, af, a1 * 6.28, 0.35 + a2 * 0.4, 0.35 + a1 * 0.4, 1);
      else if (d < (ind ? 0.8 : 0.68)) em('marcas', s, af * 0.6, 1.5708 + (a1 - 0.5) * 0.5, 2.6 + a2 * 1.2, 0.85, 0.9);
    }
    if (f.k % 5 === 2 && livre(s0 + 2, 1)) em('tampa', s0 + 2, (t.i & 1 ? 1 : -1) * A * 0.42, a1 * 6.28, 0.4, 0.4, 1);
    for (i = 0; i < 2; i++) if (r() < 0.42) { s = s0 + ds * (0.2 + r() * 0.6); if (s > t.lados[i].a + 2 && s < t.L - t.lados[i].b - 2) em(r() < 0.55 ? 'folhas' : 'lixo', s, (i ? 1 : -1) * (A - 0.36), i ? 1.5708 : -1.5708, 1.3 + r() * 0.8, 0.4, 0.95); else r(); }
    if (t.larg >= 10) for (i = 0; i < 2; i++) { s = s0 + ds * (0.25 + i * 0.5); if (r() > 0.1 && livre(s, 5.6)) em(ind ? 'amarela' : 'traco', s, 0, 0, ind ? 0.09 : 0.12, ds * (ind ? 0.25 : 0.14), 0.9); }
  }
  function tintaDoCruzamento(no) { // faixa de pedestre, linha de parar e PARE
    if (no.nu < 3) return;
    for (var i = 0; i < no.ramos.length; i++) {
      var r = no.ramos[i], t = r.t; if (!chega(r)) continue;
      var D = r.ponta ? t.corteB : t.corteA, A = t.larg / 2, em = function (nome, s, af, giro, hu, hv, ate) { var x = no.x + r.ux * s - r.uz * af, z = no.z + r.uz * s + r.ux * af, c = Math.cos(giro), e = Math.sin(giro); chapa(nome, x, z, r.ux * c - r.uz * e, r.uz * c + r.ux * e, hu, hv, 1, 0.92, false, ate); };
      em('zebra', D + 1.9, 0, 0, A - 0.5, 1.45, Math.min(1, (t.larg - 1) / 8));
      em('linha', D + 3.95, -A / 2, 1.5708, 0.17, A / 2 - 0.35);
      if (t.larg < 10) em('pare', D + 6.4, -A / 2, 0, 0.95, 1.5); else em('seta', D + 6.6, -A / 2, 0, 0.42, 1.5);
    }
  }
  function ferroDaEsquina(c) { // boca de lobo antes da esquina e piso tátil na rampa
    if (!c.arco) return;
    var s = secaoReta(c.no, c.r, 1, c.ir + 1.1), g = c.a0 + c.abre / 2, dx = Math.cos(g), dz = Math.sin(g), d = c.R - 0.62;
    chapa('grelha', s[0] + s[7] * 0.27, s[1] + s[8] * 0.27, s[7], s[8], 0.46, 0.23, 1, 1, false);
    chapaNaCara('boca', s[0], s[1], s[7], s[8], 0.5, 0.0, ALTURA - 0.012);
    if (c.r.t.urb === 1) chapa('tatil', c.x + dx * d, c.z + dz * d, dx, dz, 0.46, 0.3, 1, 1, true);
  }
  // Pátio novo (tipos 4, 5 e 6 de `chao`): asfalto, concreto em placas, pedra da praça.
  function piso(o) {
    var tipo = o.chao === 5 ? T.CONCRETO : o.chao === 6 ? T.MOSAICO : T.ASFALTO, c = Math.cos(o.rumo), s = Math.sin(o.rumo), m = T.METROS[tipo], i, j, l = [], reto = Math.abs(s) < 0.02 && c > 0, LX = linhas(o.hx, o.x), LZ = linhas(o.hz, o.z), r = Sorte.de(Mundo.semente, Math.round(o.x * 4), Math.round(o.z * 4));
    function linhas(h, meio) {   // grande e reto: as linhas caem na grade de 4 m da terra, senão ela fura o piso onde o chão dobra
      if (reto && h > 8) { var w = [-h, -h + 0.8], q; for (q = Math.ceil((meio - h + 1.8) / 4) * 4; q < meio + h - 1.8; q += 4) w.push(q - meio); w.push(h - 0.8, h); return w; }
      var b = Math.min(0.8, h * 0.4), n = Math.max(1, Math.ceil((h - b) * 2 / (h > 24 ? 7 : 4.5))), v = [-h], k; for (k = 0; k <= n; k++) v.push(-h + b + (h - b) * 2 * k / n); v.push(h); return v; }
    function mundo(lx, lz) { UV[0] = o.x + lx * c + lz * s; UV[1] = o.z - lx * s + lz * c; }
    for (j = 0; j < LZ.length; j++) for (i = 0; i < LX.length; i++) {
      mundo(LX[i], LZ[j]); var x = UV[0], z = UV[1], b = Math.min(o.hx - Math.abs(LX[i]), o.hz - Math.abs(LZ[j]));
      l.push(ponto(x, ajustar(x, z, Mundo.terreno(x, z), true) + ALTO, z, LX[i] / m, LZ[j] / m, 0, 1, 0, 0.98, tipo === T.ASFALTO && b < 0.01 ? 0 : 1, tipo, tipo === T.ASFALTO ? 15 : Math.min(15, b), 0, 0));
    }
    for (j = 0; j + 1 < LZ.length; j++) for (i = 0; i + 1 < LX.length; i++) { var k = j * LX.length + i; quad(l[k + LX.length], l[k + LX.length + 1], l[k], l[k + 1]); }
    function em(nome, lx, lz, giro, hu, hv, alfa) { mundo(lx, lz); var g = giro + o.rumo; chapa(nome, UV[0], UV[1], Math.sin(g), Math.cos(g), hu, hv, 1, alfa); }
    var area = o.hx * o.hz * 4, n;
    if (o.chao === 6) return;
    if (o.chao === 4 && Math.min(o.hx, o.hz) >= 3.6) { // vagas de 2,6 × 5 m encostadas nos lados compridos
      var deita = o.hz > o.hx, comp = deita ? o.hz : o.hx, fundo = deita ? o.hx : o.hz, quantas = Math.min(32, Math.floor((comp * 2 - 1.6) / 2.6)), lados = fundo >= 8.2 ? 2 : 1;
      for (j = 0; j < lados; j++) for (i = 0; i <= quantas; i++) if (r() > 0.09) { var p = (i - quantas / 2) * 2.6, f = (fundo - 3.4) * (j ? 1 : -1); if (deita) em('linha', f, p, 1.5708, 0.08, 2.4, 0.85); else em('linha', p, f, 0, 0.08, 2.4, 0.85); }
      if (fundo >= 9) for (i = 0; i < Math.min(3, comp / 12); i++) { p = (i + 0.5) / Math.min(3, Math.ceil(comp / 12)) * comp * 2 - comp; em('seta', deita ? 0 : p, deita ? p : 0, deita ? 0 : 1.5708, 0.4, 1.4, 0.8); }
    }
    for (n = Math.min(16, 2 + Math.floor(area / 90)); n > 0; n--) {
      var a = r(), px = (r() * 2 - 1) * (o.hx - 2), pz = (r() * 2 - 1) * (o.hz - 2), g = r() * 6.28, e = r();
      if (o.hx < 2.6 || o.hz < 2.6) break;
      if (a < 0.4) em('oleo', px, pz, g, 0.5 + e * 0.7, 0.5 + e * 0.7, 1);
      else if (a < 0.62) em(o.chao === 5 ? 'pneu' : 'remendo', px, pz, o.chao === 5 ? (e - 0.5) * 0.5 : 0, o.chao === 5 ? 0.95 : 0.9 + e, o.chao === 5 ? 1.9 : 0.7 + e * 0.5, 0.95);
      else if (a < 0.74) em('marcas', px, pz, g, 1.9, 0.9, 0.85);
      else if (a < 0.86) em('trinca', px, pz, g, 1.2 + e * 0.6, 0.8 + e * 0.4, 1);
      else em('buraco', px, pz, g, 0.4 + e * 0.4, 0.4 + e * 0.4, 1);
    }
    if (o.chao === 5 && Math.min(o.hx, o.hz) >= 7) { em('xis', o.hx - 2.4, -o.hz + 2.4, 0, 1.5, 1.5, 0.85); em('carga', -o.hx * 0.3, -o.hz + 3, 3.1416, 1.6, 0.6, 0.8); }
  }

  function malhaDoPedaco(l, sombras) {
    var i, j, ant = null, antes = [0, 0, 0, 0, 0];
    buf.p.length = 0; buf.n.length = 0; buf.u.length = 0; buf.c.length = 0; buf.a.length = 0; buf.i.length = 0;
    for (i = 0; i < sombras.length; i++) if (sombras[i].patio) patio(sombras[i]); else if (sombras[i].chao) piso(sombras[i]);
    for (i = 0; i < l.length; i++) {
      var f = l[i];
      if (f.t.urb) { ruaUrbana(f); ant = null; continue; }
      if (!ant || ant.t !== f.t || ant.k !== f.k - 1) estacao(f, f.k);
      for (j = 0; j < 5; j++) antes[j] = COL[j];
      estacao(f, f.k + 1);
      for (j = 0; j < 4; j++) quad(antes[j], antes[j + 1], COL[j], COL[j + 1]);
      ant = f;
    }
    if (l.nos) for (i = 0; i < l.nos.length; i++) for (j = 0; j < l.nos[i].ramos.length; j++) { var r = l.nos[i].ramos[j]; if (!r.principal && r.t.tipo === RUA && l.nos[i].principal && l.nos[i].principal.t.tipo !== TERRA) boca(l.nos[i], r); }
    var M = l.mesas || NENHUMA;
    for (i = 0; i < M.length; i++) if (M[i].mesa) { mesa(M[i]); tintaDoCruzamento(M[i]); }
    for (i = 0; i < l.length; i++) if (l[i].t.urb) miudezas(l[i]); else decalque(l[i]);
    for (i = 0; i < sombras.length; i++) if (sombras[i].solo) sombra(sombras[i]); // a terra pisada passa por baixo da calçada
    // três passadas (asfalto, calçada, sombras): a calçada é mais alta e tapa a rua atrás dela, também na divisa de dois pedaços
    var c1 = buf.i.length, c2;
    for (i = 0; i < l.length; i++) if (l[i].t.urb) calcadaReta(l[i]);
    for (i = 0; i < M.length; i++) for (j = 0; j < M[i].cantos.length; j++) calcadaDaEsquina(M[i].cantos[j]);
    for (i = 0; i < l.length; i++) if (l[i].t.urb) { l[i].alto = true; miudezas(l[i]); l[i].alto = false; }
    for (i = 0; i < M.length; i++) for (j = 0; j < M[i].cantos.length; j++) ferroDaEsquina(M[i].cantos[j]);
    c2 = buf.i.length;
    for (i = 0; i < sombras.length; i++) if (!sombras[i].patio && !sombras[i].chao && !sombras[i].solo) sombra(sombras[i]);
    for (i = 0; i < buf.n.length; i += 3) { var nx = buf.n[i], ny = buf.n[i + 1], nz = buf.n[i + 2], nl = 127 / Math.sqrt(nx * nx + ny * ny + nz * nz); buf.n[i] = nx * nl; buf.n[i + 1] = ny * nl; buf.n[i + 2] = nz * nl; }
    for (i = 0; i < buf.c.length; i++) buf.c[i] = Math.min(255, buf.c[i] * ((i & 3) === 3 ? 255 : 127.5));
    return { cortes: [0, c1, c2, buf.i.length], p: new Float32Array(buf.p), n: quatro(buf.n), u: new Float32Array(buf.u), c: new Uint8Array(buf.c), a: new Uint8Array(buf.a), i: new Uint16Array(buf.i) };
  }

  // ── uma malha só para todos os pedaços ───────────────────────────────────────────────────
  // Uma chamada de desenho em vez de uma por pedaço (eram 9 a 12 na Vila). Cada pedaço ocupa uma faixa dos
  // vértices, enviada uma vez quando nasce; o índice é refeito só quando muda o conjunto de pedaços à vista.
  // Por vértice, 32 bytes: posição e UV em Float32; normal, cor (metade do valor: há tom acima de 1) e `aux` em bytes.
  var CAMPOS = [['position', 'p', 3, Float32Array, false], ['normal', 'n', 4, Int8Array, true], ['uv', 'u', 2, Float32Array, false], ['color', 'c', 4, Uint8Array, true], ['aux', 'a', 4, Uint8Array, false]];
  function quatro(n) { var r = new Int8Array(n.length / 3 * 4); for (var i = 0, k = 0; i < n.length; i += 3, k += 4) { r[k] = n[i]; r[k + 1] = n[i + 1]; r[k + 2] = n[i + 2]; } return r; }
  var U = { malha: null, vagas: 0, indices: 0, marca: -1 }, frusto = new THREE.Frustum(), _vp = new THREE.Matrix4();
  function criarMalha(vertices, indices) {
    var g = new THREE.BufferGeometry(), i;
    U.vagas = vertices; U.indices = indices; U.marca = -1;
    for (i = 0; i < CAMPOS.length; i++) g.setAttribute(CAMPOS[i][0], new THREE.BufferAttribute(new CAMPOS[i][3](vertices * CAMPOS[i][2]), CAMPOS[i][2], CAMPOS[i][4]).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(indices), 1).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0, 0);
    if (U.malha) { U.malha.geometry.dispose(); U.malha.geometry = g; return; }
    var m = U.malha = new THREE.Mesh(g, E.material);
    m.name = 'estrada'; m.matrixAutoUpdate = false; m.receiveShadow = true; m.userData.semSombra = true; m.visible = false;
    m.frustumCulled = false; // quem corta é `escolher`
    m.renderOrder = -0.5;    // antes das sombras de disco e de qualquer outro transparente
    Palco.cena.add(m);
  }
  function escrever(a, inteiro) {
    for (var k = 0; k < CAMPOS.length; k++) {
      var at = U.malha.geometry.attributes[CAMPOS[k][0]], d = a.dados[CAMPOS[k][1]], w = CAMPOS[k][2];
      at.array.set(d, a.de * w);
      if (inteiro) { at.clearUpdateRanges(); at.addUpdateRange(0, at.array.length); } else at.addUpdateRange(a.de * w, d.length);
      at.needsUpdate = true;
    }
  }
  /** Acha uma faixa livre de vértices para `a`; sem lugar, junta as faixas (e cresce, se preciso). */
  function alojar(a) {
    var n = a.dados.p.length / 3, L = E.ativas, i, de = 0, achou = false, somaV = n, somaI = a.dados.i.length;
    for (i = 0; i < L.length; i++) { somaV += L[i].n; somaI += L[i].dados.i.length; }
    a.n = n;
    for (i = 0; i <= L.length; i++) { // L fica em ordem de `de`
      if ((i < L.length ? L[i].de : U.vagas) - de >= n) { achou = true; break; }
      if (i < L.length) de = L[i].de + L[i].n;
    }
    a.de = de; L.splice(Math.min(i, L.length), 0, a);
    if (U.malha && achou && somaI <= U.indices) { escrever(a, false); U.marca = -1; return; }
    if (!U.malha || somaV > U.vagas || somaI > U.indices) criarMalha(Math.min(65535, Math.max(16384, Math.ceil(somaV * 1.5))), Math.max(49152, Math.ceil(somaI * 1.5)));
    for (i = 0, de = 0; i < L.length; i++) { L[i].de = de; de += L[i].n; escrever(L[i], true); }
    U.marca = -1;
  }
  /** Antes de cada desenho: o índice passa a ter só os pedaços à vista. Sem mudança, não envia nada. */
  function escolher(camera) {
    if (!U.malha) return;
    _vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frusto.setFromProjectionMatrix(_vp);
    var L = E.ativas, marca = 17, i, k, n = 0;
    for (i = 0; i < L.length; i++) { L[i].vista = frusto.intersectsSphere(L[i].esfera); marca = Math.imul(marca ^ (L[i].vista ? i + 1 : 0), 16777619) ^ i; }
    marca = marca >>> 0;
    if (marca === U.marca) return;
    U.marca = marca;
    var ix = U.malha.geometry.index, v = ix.array;
    for (var c = 0; c < 3; c++) for (i = 0; i < L.length; i++) if (L[i].vista) { var d = L[i].dados.i, de = L[i].de, fim = L[i].dados.cortes[c + 1]; for (k = L[i].dados.cortes[c]; k < fim; k++) v[n++] = d[k] + de; }
    U.malha.geometry.setDrawRange(0, n); U.malha.visible = n > 0;
    if (n) { ix.clearUpdateRanges(); ix.addUpdateRange(0, n); ix.needsUpdate = true; }
  }
  Palco.aoDesenhar(escolher);

  // Acrescenta ao material das estradas os pisos em camadas: qual piso, sarjeta, meio-fio e beira roída saem de `aux`.
  var TERRA_GLSL = (function () { var c = new THREE.Color(0x85765f); return 'vec3( ' + c.r.toFixed(4) + ', ' + c.g.toFixed(4) + ', ' + c.b.toFixed(4) + ' )'; })(); // a terra batida de 42-pedacos
  function pisosNoMaterial(m) {
    var antes = m.onBeforeCompile;
    m.onBeforeCompile = function (sh, r) {
      if (antes) antes.call(m, sh, r);
      sh.uniforms.pisos = { value: T.textura() };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aux;\nvarying vec4 vAux;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAux = aux;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n#define SAI_NA_NEVOA\nuniform highp sampler2DArray pisos;\nvarying vec4 vAux;')
        .replace('#include <map_fragment>', [
          'float piso = vAux.x, cobre = vColor.a, junta = 0.0;', // `junta`: a água da chuva corre na sarjeta e enche a cova do piso
          'if ( piso < 0.5 ) diffuseColor *= texture2D( map, vMapUv );',
          'else {',
          '  vec4 q = texture( pisos, vec3( vMapUv, piso - 1.0 ) );',
          '  if ( piso > 6.5 ) diffuseColor *= q;',
          '  else {',
          '    vec4 ma = textureLod( texSolo, vXZ * 0.029, nivel - 5.11 );',
          '    float e = vAux.y * 0.0625, man = smoothstep( 0.25, 0.75, ma.a ), fino = texture2D( texSolo, vXZ * 0.37 ).a;',
          '    vec3 c = q.rgb * ( 0.8 + 0.4 * man );',
          '    junta = ( 0.5 - q.a ) * 0.22 + ( piso < 1.5 ? 0.16 * ( 1.0 - smoothstep( 0.3, 0.9, e ) ) : 0.0 );',
          '    if ( piso < 1.5 || ( piso > 4.5 && piso < 5.5 && vAux.z > 0.5 ) ) {',          // pista
          '      if ( vAux.z > 0.5 ) c *= 1.0 - 0.3 * ( smoothstep( 0.55, 0.1, abs( e - 1.5 ) ) + smoothstep( 0.55, 0.1, abs( e - 3.4 ) ) ) * ( 0.55 + 0.45 * fino );', // trilho de pneu de caminhão
          '      float sj = 1.0 - smoothstep( 0.40, 0.45, e + ( fino - 0.5 ) * 0.1 );',         // sarjeta de cimento
          '      c = mix( c, vec3( 0.26, 0.235, 0.19 ) * ( 0.45 + 0.5 * q.a + 0.4 * fino ), sj * 0.8 );',
          '      c = mix( c, vec3( 0.2, 0.145, 0.085 ) * ( 0.55 + 0.9 * fino ), ( 1.0 - smoothstep( 0.05, 1.7, e ) ) * smoothstep( 0.35, 0.7, ma.a * 0.6 + fino * 0.4 ) * 0.75 );', // terra que a chuva trouxe
          '      c *= 1.0 - 0.55 * ( 1.0 - smoothstep( 0.0, 0.17, e ) );',
          '    } else if ( piso < 4.5 ) {',                                                    // calçada: a guia na beira
          '      float mf = 1.0 - smoothstep( 0.125, 0.14, e );',
          '      vec3 g = vec3( 0.36, 0.335, 0.285 ) * ( 0.55 + 0.5 * fino + 0.35 * q.a );',
          '      if ( mod( vAux.z, 2.0 ) > 0.5 ) g = mix( g, vec3( 0.62, 0.6, 0.53 ), smoothstep( 0.4, 0.56, fino * 0.55 + ma.a * 0.45 ) * 0.85 );', // caiada
          '      g *= 1.0 - 0.6 * smoothstep( 0.485, 0.492, abs( fract( vAux.w * 0.0625 ) - 0.5 ) );',
          '      c = mix( c, vec3( 0.13, 0.115, 0.07 ), 0.4 * smoothstep( 0.5, 0.75, man ) * ( 1.0 - q.a ) );',
          '      float fu = e - ( vAux.z > 1.5 ? 2.0 : 3.0 ) + 0.34;', // no fundo, a terra da quadra avança sobre o piso
          '      c = mix( c, ' + TERRA_GLSL + ' * ( 0.5 + 0.9 * fino ), smoothstep( 0.0, 0.12, fu + ( fino - 0.5 ) * 0.5 + ( ma.a - 0.5 ) * 0.9 ) * 0.92 );',
          '      c = mix( c, g, mf ) * ( 1.0 - 0.5 * ( smoothstep( 0.125, 0.14, e ) - smoothstep( 0.15, 0.2, e ) ) );',
          '    } else if ( piso > 5.5 ) {',                                                    // praça: moldura de pedra
          '      float mo = 1.0 - smoothstep( 0.3, 0.315, e );',
          '      c = mix( c, vec3( 0.3, 0.28, 0.24 ) * ( 0.55 + 0.7 * fino ), mo ) * ( 1.0 - 0.45 * ( smoothstep( 0.29, 0.31, e ) - smoothstep( 0.32, 0.37, e ) ) );',
          '    } else c *= 0.72 + 0.28 * smoothstep( 0.0, 0.7, e );',
          '    diffuseColor.rgb *= c;',
          '    if ( cobre < 0.996 ) cobre = smoothstep( 0.36, 0.5, cobre + ( fino - 0.5 ) * 0.9 * ( 1.0 - cobre ) );', // borda roída, não esfumada
          '  }',
          '}'].join('\n'))
        .replace('nivel - 2.56 ).a * 0.35;', 'nivel - 2.56 ).a * 0.35 + junta;')
        .replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.rgb * 2.0;\ndiffuseColor.a *= cobre;');
      if (Materiais.ligado) { // brita de verdade no asfalto e torrão na estrada de terra (31, `Materiais`); a pintura, a trinca e o remendo seguem os de sempre. A luz do relevo já vem na cor
        Materiais.ligar(sh);
        sh.fragmentShader = sh.fragmentShader.replace('if ( piso < 0.5 ) diffuseColor *= texture2D( map, vMapUv );', [
          'float mK = piso < 0.5 ? ( vMapUv.x < ' + (AT[2].x / TL - 0.01).toFixed(4) + ' ? 7.0 : vMapUv.x < ' + (AT[3].x / TL - 0.01).toFixed(4) + ' ? 5.0 : fract( vMapUv.y ) > 0.1667 && fract( vMapUv.y ) < 0.3333 ? 5.0 : -1.0 ) : piso < 1.5 ? 7.0 : piso > 5.5 || piso > 2.5 && piso < 3.5 ? -1.0 : 2.0; vec3 mC = vec3( 1.0 );',
          'if ( mK > 0.0 ) { float mM = mK > 6.0 ? 2.0 : 2.4; vec3 mU = vec3( vXZ / mM, mK ); mC = texture( matCor, mU ).rgb * 4.67; }',
          'if ( piso < 0.5 ) diffuseColor *= texture2D( map, vMapUv );'].join('\n'))
          .replace('diffuseColor.rgb *= vColor.rgb * 2.0;', 'diffuseColor.rgb *= vColor.rgb * 2.0 * mC;');
      }
    };
    m.customProgramCacheKey = function () { return 'estradas-pisos-4'; };
  }
  function pintar() {
    if (E.material) return;
    E.textura = pintarTextura();
    E.material = new THREE.MeshLambertMaterial({ map: E.textura, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    E.material.name = 'estradas';
    if (typeof Pedacos.receberSombra === 'function') Pedacos.receberSombra(E.material); // árvore e casa fazem sombra na pista
    pisosNoMaterial(E.material);
  }
  /**
   * Marca, na malha de chão do pedaço, os cantos que ficam debaixo de piso opaco (solo.w + 2): célula com os três cantos marcados
   * não gasta a conta da terra. Na praça da matriz era metade da tela pintada duas vezes. Confere de meio em meio metro.
   */
  var TP = 128, tapado = new Uint8Array(TP * TP), altoDoPiso = new Float32Array(TP * TP), furava = 0, lisas = [];   // lisas: só para os testes
  var escondida = new Uint8Array(TP * TP), mascara = new Uint8Array(TP * TP), altoDaPista = new Float32Array(TP * TP);
  /**
   * Meio metro por meio metro, onde a pista opaca esconde a terra (Pedacos.cobrir). Vale para toda estrada: do desenho dela só conta
   * o miolo, que é opaco com certeza; da beira roída para fora a terra aparece. Terra acima da pista (barranco, morro do túnel) ou
   * bem abaixo dela (ponte) continua pintada.
   */
  // A pista corre por cima da divisa de dois pedaços: a máscara de cada um junta a pista dele e a dos vizinhos (só com a própria, ao lado
  // do comboio metade da rodovia pagava o chão inteiro por baixo). Anda aos poucos, na folga do quadro: ninguém vê a máscara atrasar.
  var ME = { fila: [], cx: 0, cz: 0, l: null, a: 0, i: 0, n: 0 }, BEIRA = [53, 30, 39];
  function pedirMascara(cx, cz) { for (var i = 0; i < ME.fila.length; i += 2) if (ME.fila[i] === cx && ME.fila[i + 1] === cz) return; ME.fila.push(cx, cz); if (ME.l && ME.cx === cx && ME.cz === cz) ME.l = null; }
  function mascararTudo() { var c = Palco.camera.position, x = Math.floor(c.x / Pedacos.TAM), z = Math.floor(c.z / Pedacos.TAM); for (var j = -3; j <= 3; j++) for (var i = -3; i <= 3; i++) pedirMascara(x + i, z + j); }
  function encosta(a, cx, cz) { var L = Pedacos.TAM, b = a.caixa; return b.max.x > cx * L + 0.5 && b.min.x < cx * L + L - 0.5 && b.max.z > cz * L + 0.5 && b.min.z < cz * L + L - 0.5; }
  function pedirEmVolta(a) { for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) if ((i || j) && encosta(a, a.cx + i, a.cz + j)) pedirMascara(a.cx + i, a.cz + j); }
  function comecarMascara() { // o pedido mais perto da câmera; o pedaço que ainda está nascendo espera
    var c = Palco.camera.position, L = Pedacos.TAM, m = 1e9, q = -1, i, F = ME.fila;
    for (i = F.length - 2; i >= 0; i -= 2) {
      var g = Pedacos.chaoVivo(F[i], F[i + 1]); if (g === undefined) { F.splice(i, 2); if (q > i) q -= 2; continue; }
      var d = Math.abs((F[i] + 0.5) * L - c.x) + Math.abs((F[i + 1] + 0.5) * L - c.z); if (g && d < m) { m = d; q = i; }
    }
    if (q < 0) return false;
    ME.cx = F[q]; ME.cz = F[q + 1]; F.splice(q, 2); ME.l = []; ME.a = ME.i = ME.n = 0; mascara.fill(0);
    for (i = 0; i < E.ativas.length; i++) if (encosta(E.ativas[i], ME.cx, ME.cz)) ME.l.push(E.ativas[i].dados);
    return true;
  }
  /** Um triângulo da pista na máscara: meio metro por ponto, e a altura mais alta dela ali. */
  function mascararTriangulo(d, i) {
    var a = d.i[i], b = d.i[i + 1], c = d.i[i + 2], pa = d.a[a * 4]; if (pa > 6 || d.c[a * 4 + 3] < 254 || d.c[b * 4 + 3] < 254 || d.c[c * 4 + 3] < 254) return;
    var L = Pedacos.TAM, q = TP / L, x0 = ME.cx * L, z0 = ME.cz * L, e0 = 0, e1 = 1, ua = d.u[a * 2], ub = d.u[b * 2] - ua, uc = d.u[c * 2] - ua, t;
    var ax = (d.p[a * 3] - x0) * q - 0.5, az = (d.p[a * 3 + 2] - z0) * q - 0.5, bx = (d.p[b * 3] - x0) * q - 0.5, bz = (d.p[b * 3 + 2] - z0) * q - 0.5, ex = (d.p[c * 3] - x0) * q - 0.5, ez = (d.p[c * 3 + 2] - z0) * q - 0.5;
    var D = (bx - ax) * (ez - az) - (bz - az) * (ex - ax); if (Math.abs(D) < 1e-6) return;
    if (pa < 1) { // atlas das estradas: a faixa da coluna em que este triângulo cai
      var m = (ua + ub / 3 + uc / 3) * TL; for (t = 0; t < 3; t++) if (m >= AT[t].x && m <= AT[t].x + AT[t].l) break;
      if (t > 2) return; e0 = (AT[t].x + BEIRA[t]) / TL; e1 = (AT[t].x + AT[t].l - BEIRA[t]) / TL;
    }
    var ya = d.p[a * 3 + 1], yb = d.p[b * 3 + 1] - ya, yc = d.p[c * 3 + 1] - ya, j1 = Math.min(TP - 1, Math.floor(Math.max(az, bz, ez))), i0 = Math.max(0, Math.ceil(Math.min(ax, bx, ex))), i1 = Math.min(TP - 1, Math.floor(Math.max(ax, bx, ex)));
    for (var j = Math.max(0, Math.ceil(Math.min(az, bz, ez))); j <= j1; j++) for (var k = i0; k <= i1; k++) {
      var u = ((k - ax) * (ez - az) - (j - az) * (ex - ax)) / D, v = ((bx - ax) * (j - az) - (bz - az) * (k - ax)) / D; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
      if (pa < 1) { var uv = ua + ub * u + uc * v; if (uv < e0 || uv > e1) continue; }
      var w = j * TP + k, y = ya + yb * u + yc * v;
      if (!mascara[w]) { mascara[w] = 1; altoDaPista[w] = y; ME.n++; } else if (y > altoDaPista[w]) altoDaPista[w] = y;
    }
  }
  /** Esconde a terra que está até 30 cm abaixo da pista (por cima do túnel ela fica). */
  function fecharMascara(g) {
    var P = g.attributes.position.array, V = Math.round(Math.sqrt(P.length / 3)), q = (V - 1) / TP;
    escondida.fill(0);
    var agua = typeof Agua !== 'undefined' ? Agua.esconder(ME.cx, ME.cz, escondida, TP) : 0; // o leito debaixo da água funda
    if (ME.n + agua < 60) { Pedacos.cobrir(ME.cx, ME.cz, null); return; }
    if (ME.n) for (var j = 0; j < TP; j++) for (var k = 0; k < TP; k++) {
      var w = j * TP + k; if (!mascara[w]) continue;
      var u = (k + 0.5) * q, v = (j + 0.5) * q, a = Math.floor(u), b = Math.floor(v), o = (b * V + a) * 3 + 1, y1 = P[o + V * 3], y2 = P[o + 3]; u -= a; v -= b;
      var y = u + v <= 1 ? P[o] + (y2 - P[o]) * u + (y1 - P[o]) * v : P[o + V * 3 + 3] + (y1 - P[o + V * 3 + 3]) * (1 - u) + (y2 - P[o + V * 3 + 3]) * (1 - v);
      y -= altoDaPista[w]; if (y < 0 && y > -0.3) escondida[w] = 255;
    }
    Pedacos.cobrir(ME.cx, ME.cz, escondida);
  }
  /** Até `orcamento` ms de máscara. Devolve true se ainda falta. */
  function mascararUmPouco(orcamento) {
    var t0 = performance.now(), g;
    while (ME.l || comecarMascara()) {
      for (; ME.a < ME.l.length; ME.a++, ME.i = 0) for (var d = ME.l[ME.a]; ME.i < d.cortes[2]; ME.i += 3) { mascararTriangulo(d, ME.i); if (ME.i % 48 === 0 && performance.now() - t0 > orcamento) { ME.i += 3; return true; } }
      g = Pedacos.chaoVivo(ME.cx, ME.cz); if (g) fecharMascara(g); ME.l = null;
      if (performance.now() - t0 > orcamento) return ME.fila.length > 0;
    }
    return false;
  }
  function chaoDe(grupo) { for (var i = 0; i < grupo.children.length; i++) if (grupo.children[i].name === 'chao') return grupo.children[i].geometry; return null; }
  function taparChao(cx, cz, d, grupo) {
    var g = chaoDe(grupo), i, j, k, n = 0, L = Pedacos.TAM, q = TP / L, x0 = cx * L, z0 = cz * L, lim = d.cortes[2];
    if (!g) return;
    tapado.fill(0);
    for (i = 0; i < lim; i += 3) {
      var a = d.i[i], b = d.i[i + 1], c = d.i[i + 2], pa = d.a[a * 4]; if (pa < 1 || pa > 6 || d.c[a * 4 + 3] < 254 || d.c[b * 4 + 3] < 254 || d.c[c * 4 + 3] < 254) continue;
      var ax = (d.p[a * 3] - x0) * q - 0.5, az = (d.p[a * 3 + 2] - z0) * q - 0.5, bx = (d.p[b * 3] - x0) * q - 0.5, bz = (d.p[b * 3 + 2] - z0) * q - 0.5, ex = (d.p[c * 3] - x0) * q - 0.5, ez = (d.p[c * 3 + 2] - z0) * q - 0.5, D = (bx - ax) * (ez - az) - (bz - az) * (ex - ax);
      if (Math.abs(D) < 1e-6) continue;
      var j1 = Math.min(TP - 1, Math.floor(Math.max(az, bz, ez))), i0 = Math.max(0, Math.ceil(Math.min(ax, bx, ex))), i1 = Math.min(TP - 1, Math.floor(Math.max(ax, bx, ex)));
      for (j = Math.max(0, Math.ceil(Math.min(az, bz, ez))); j <= j1; j++) for (k = i0; k <= i1; k++) {
        var u = ((k - ax) * (ez - az) - (j - az) * (ex - ax)) / D, v = ((bx - ax) * (j - az) - (bz - az) * (k - ax)) / D;
        if (u >= -1e-4 && v >= -1e-4 && u + v <= 1.0001) { var yp = d.p[a * 3 + 1] + (d.p[b * 3 + 1] - d.p[a * 3 + 1]) * u + (d.p[c * 3 + 1] - d.p[a * 3 + 1]) * v, w = j * TP + k; if (!tapado[w]) { tapado[w] = 1; n++; altoDoPiso[w] = yp; } else if (yp > altoDoPiso[w]) altoDoPiso[w] = yp; }
      }
    }
    if (n < 200) return;
    var ix = g.index.array, P = g.attributes.position.array, S = g.attributes.solo, nv = P.length / 3, bom = new Uint8Array(ix.length / 3), voto = new Uint8Array(nv), baixo = new Uint8Array(ix.length / 3), votoB = new Uint8Array(nv), desce = new Float32Array(nv), t;
    for (t = 0; t < bom.length; t++) { // a célula inteira está tapada? (triângulos retos de 4 m, alinhados com a grade)
      a = ix[t * 3]; b = ix[t * 3 + 1]; c = ix[t * 3 + 2];
      ax = (P[a * 3] - x0) * q - 0.5; az = (P[a * 3 + 2] - z0) * q - 0.5; bx = (P[b * 3] - x0) * q - 0.5; bz = (P[b * 3 + 2] - z0) * q - 0.5; ex = (P[c * 3] - x0) * q - 0.5; ez = (P[c * 3 + 2] - z0) * q - 0.5;
      D = (bx - ax) * (ez - az) - (bz - az) * (ex - ax); if (Math.abs(D) < 1e-6) continue;
      var ok = 1, okB = 1, passa = -9, fz = Math.min(TP - 1, Math.floor(Math.max(az, bz, ez) + 0.6)), kx = Math.min(TP - 1, Math.floor(Math.max(ax, bx, ex) + 0.6));
      // passa um quarto de metro da beira: piso que acaba dentro da última amostra deixava uma tira lisa à vista
      for (j = Math.max(0, Math.ceil(Math.min(az, bz, ez) - 0.6)); j <= fz; j++) for (k = Math.max(0, Math.ceil(Math.min(ax, bx, ex) - 0.6)); k <= kx; k++) {
        u = ((k - ax) * (ez - az) - (j - az) * (ex - ax)) / D; v = ((bx - ax) * (j - az) - (bz - az) * (k - ax)) / D;
        if (u < -0.07 || v < -0.07 || u + v > 1.07) continue;
        var fora = j > Math.max(az, bz, ez) || k > Math.max(ax, bx, ex) || j < Math.min(az, bz, ez) || k < Math.min(ax, bx, ex);
        if (!tapado[j * TP + k]) { ok = 0; if (!fora) okB = 0; continue; }
        if (fora) continue;
        var so = P[a * 3 + 1] + (P[b * 3 + 1] - P[a * 3 + 1]) * u + (P[c * 3 + 1] - P[a * 3 + 1]) * v - altoDoPiso[j * TP + k]; if (so > 0.6 || so < -0.6) ok = okB = 0; else if (so > passa) passa = so;      // túnel e ponte: terra e piso são coisas separadas
      }
      if (passa > -0.01) { desce[a] = Math.max(desce[a], passa + 0.012); desce[b] = Math.max(desce[b], passa + 0.012); desce[c] = Math.max(desce[c], passa + 0.012); }
      bom[t] = ok; if (ok) { voto[a]++; voto[b]++; voto[c]++; }
      baixo[t] = okB; if (okB) { votoB[a]++; votoB[b]++; votoB[c]++; }
    }
    // célula à vista não pode ter os três cantos marcados: solta o que menos ajuda
    function soltar(bom, voto) { for (t = 0; t < bom.length; t++) { a = ix[t * 3]; b = ix[t * 3 + 1]; c = ix[t * 3 + 2]; if (!bom[t] && voto[a] && voto[b] && voto[c]) voto[voto[a] <= voto[b] && voto[a] <= voto[c] ? a : voto[b] <= voto[c] ? b : c] = 0; } }
    // duas contas: `voto` diz o que não se pinta (o piso passa da beira); `votoB`, o que desce (basta o piso cobrir por dentro)
    soltar(bom, voto); soltar(baixo, votoB);
    if (window.__PULSY_TEST__) for (t = 0; t < bom.length; t++) { a = ix[t * 3]; b = ix[t * 3 + 1]; c = ix[t * 3 + 2]; if (voto[a] && voto[b] && voto[c]) lisas.push([cx, cz, P[a * 3], P[a * 3 + 2], P[b * 3], P[b * 3 + 2], P[c * 3], P[c * 3 + 2]]); }
    // terra acima do piso taparia o piso: o canto que está debaixo dele desce o que for preciso (só na malha que se desenha)
    for (i = 0; i < nv; i++) {
      if (desce[i] > 0) { k = Math.floor((P[i * 3] - x0) * q); j = Math.floor((P[i * 3 + 2] - z0) * q); furava = Math.max(furava, desce[i]); if (votoB[i] || tapado[Math.min(TP - 1, j) * TP + Math.min(TP - 1, k)]) P[i * 3 + 1] -= desce[i]; }
      if (voto[i]) S.array[i * 4 + 3] += 2;
    }
  }
  // Debaixo de casa não há estrada, pátio nem mancha de sombra: por serem malhas largas, de cantos longe um do outro, passavam até
  // 40 cm acima do piso, e um terço das casas tinha uma placa de terra escura no meio da sala. Aqui se tira o que fura o piso, e o que está inteiro debaixo dele.
  function vazar(d, todas) {
    // só as casas que encostam no retângulo da malha, cada uma com a caixa dela alinhada ao mapa: na cidade são umas 100 em volta
    var casas = [], P0 = d.p, u, bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9;
    for (u = 0; u < P0.length; u += 3) { if (P0[u] < bx0) bx0 = P0[u]; if (P0[u] > bx1) bx1 = P0[u]; if (P0[u + 2] < bz0) bz0 = P0[u + 2]; if (P0[u + 2] > bz1) bz1 = P0[u + 2]; }
    for (u = 0; u < todas.length; u++) {
      var H = todas[u]; if (H.length < 11) { var ca = Math.abs(H[4]), sa = Math.abs(H[5]), ex0 = H[2] * ca + H[3] * sa, ez0 = H[2] * sa + H[3] * ca; H.push(H[0] - ex0, H[0] + ex0, H[1] - ez0, H[1] + ez0); }
      if (H[8] >= bx0 && H[7] <= bx1 && H[10] >= bz0 && H[9] <= bz1) casas.push(H);
    }
    if (!casas.length) return d;
    var N = [], nv = d.p.length / 3, novo = { p: [], n: [], u: [], c: [], a: [] }, W = { p: 3, n: 4, u: 2, c: 4, a: 4 }, cortes = [0], mexeu = false, q, i, c, k, lado;
    function canto(v) { // um canto do triângulo, ou um dos já criados
      var o = v < nv ? d : novo, b = v < nv ? v : v - nv; return [o.p[b * 3], o.p[b * 3 + 2], v, o.p[b * 3 + 1]];
    }
    function meio(A, B, t) {
      var id = nv + novo.p.length / 3, x, j; for (x in W) { var oa = A[2] < nv ? d[x] : novo[x], ob = B[2] < nv ? d[x] : novo[x], ka = (A[2] < nv ? A[2] : A[2] - nv) * W[x], kb = (B[2] < nv ? B[2] : B[2] - nv) * W[x]; for (j = 0; j < W[x]; j++) novo[x].push(x === 'a' && (j === 0 || j === 2) ? oa[ka + j] : oa[ka + j] + (ob[kb + j] - oa[ka + j]) * t); }
      return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, id, A[3] + (B[3] - A[3]) * t];
    }
    function dist(P, h) { var ex = P[0] - h[0], ez = P[1] - h[1], x = ex * h[4] - ez * h[5], z = ex * h[5] + ez * h[4]; return (lado < 2 ? (lado ? -x : x) - h[2] : (lado === 3 ? -z : z) - h[3]); } // > 0: fora por este lado
    function leque(P, saida) { // o filete que sobra debaixo de uma parede não se desenha
      var ar = 0, j; for (j = 1; j < P.length - 1; j++) ar += Math.abs((P[j][0] - P[0][0]) * (P[j + 1][1] - P[0][1]) - (P[j + 1][0] - P[0][0]) * (P[j][1] - P[0][1])) / 2; var lg = 0; for (j = 0; j < P.length; j++) lg = Math.max(lg, Math.abs(P[j][0] - P[(j + 1) % P.length][0]) + Math.abs(P[j][1] - P[(j + 1) % P.length][1])); if (ar < 0.06 || ar < lg * 0.14) return;
      for (j = 1; j < P.length - 1; j++) saida.push([P[0], P[j], P[j + 1]]); }
    for (q = 0; q < 3; q++) {
      for (i = d.cortes[q]; i < d.cortes[q + 1]; i += 3) {
        var ia = d.i[i] * 3, ib = d.i[i + 1] * 3, ic = d.i[i + 2] * 3, x0 = Math.min(P0[ia], P0[ib], P0[ic]), x1 = Math.max(P0[ia], P0[ib], P0[ic]), z0 = Math.min(P0[ia + 2], P0[ib + 2], P0[ic + 2]), z1 = Math.max(P0[ia + 2], P0[ib + 2], P0[ic + 2]);
        for (c = 0; c < casas.length; c++) if (x1 >= casas[c][7] && x0 <= casas[c][8] && z1 >= casas[c][9] && z0 <= casas[c][10]) break;
        if (c === casas.length) { N.push(d.i[i], d.i[i + 1], d.i[i + 2]); continue; } // quase todos: não encosta em casa nenhuma
        var T = [[canto(d.i[i]), canto(d.i[i + 1]), canto(d.i[i + 2])]], alto = Math.max(P0[ia + 1], P0[ib + 1], P0[ic + 1]);
        for (; c < casas.length && T.length; c++) {
          var h = casas[c]; if (x1 < h[7] || x0 > h[8] || z1 < h[9] || z0 > h[10]) continue;
          var S = [];
          for (k = 0; k < T.length; k++) {
            var P = T[k], longe = false, debaixo = true;
            for (lado = 0; lado < 4 && debaixo; lado++) debaixo = dist(P[0], h) < 1e-3 && dist(P[1], h) < 1e-3 && dist(P[2], h) < 1e-3;
            if (debaixo) { mexeu = true; continue; } // inteiro debaixo de um piso: ninguém vê
            for (lado = 0; lado < 4 && !longe; lado++) longe = dist(P[0], h) > -1e-3 && dist(P[1], h) > -1e-3 && dist(P[2], h) > -1e-3;
            if (longe || alto <= h[6]) { S.push(P); continue; } // fora da casa, ou todo abaixo do piso
            var guarda = novo.p.length, S0 = S.length;
            for (lado = 0; lado < 4 && P.length > 2; lado++) {
              var F = [], D = [], j;
              for (j = 0; j < P.length; j++) { var A = P[j], B = P[(j + 1) % P.length], da = dist(A, h), db = dist(B, h); (da > 0 ? F : D).push(A); if (da > 0 !== db > 0) { var M = meio(A, B, da / (da - db)); F.push(M); D.push(M); } }
              if (F.length > 2) leque(F, S); P = D;
            }
            var fura = false; if (P.length > 2) for (j = 0; j < P.length; j++) if (P[j][3] > h[6]) fura = true;
            if (!fura) { S.length = S0; S.push(T[k]); for (var x in W) novo[x].length = guarda / 3 * W[x]; } else mexeu = true; // não entrou na casa, ou passa por baixo do piso: fica inteiro
          }
          T = S;
        }
        for (k = 0; k < T.length; k++) N.push(T[k][0][2], T[k][1][2], T[k][2][2]);
      }
      cortes.push(N.length);
    }
    if (!mexeu || nv + novo.p.length / 3 > 65535) return d;
    // joga fora os vértices que ficaram sem uso (o miolo das manchas)
    var usa = new Int32Array(nv + novo.p.length / 3).fill(-1), n = 0, R = { cortes: cortes, i: new Uint16Array(N.length) }, y;
    for (i = 0; i < N.length; i++) { if (usa[N[i]] < 0) usa[N[i]] = n++; R.i[i] = usa[N[i]]; }
    for (y in W) { R[y] = new d[y].constructor(n * W[y]); for (i = 0; i < usa.length; i++) if (usa[i] >= 0) for (k = 0; k < W[y]; k++) R[y][usa[i] * W[y] + k] = i < nv ? d[y][i * W[y] + k] : novo[y][(i - nv) * W[y] + k]; }
    return R;
  }
  function aoGerar(cx, cz, grupo) {
    obra.d = null;
    if (!E.pronto) preparar();
    var l = E.fatias.get(chave(cx, cz)) || NENHUMA, sombras = typeof Cenario !== 'undefined' ? Cenario.sombras(cx, cz) : NENHUMA;
    Pedacos.cobrir(cx, cz, null); pedirMascara(cx, cz);   // a vaga guardava a máscara do pedaço que saiu
    if (!l.length && !sombras.length) return;
    if (!E.material) pintar();
    var d = malhaDoPedaco(l, sombras);
    if (!d.i.length) return;
    if (grupo) taparChao(cx, cz, d, grupo);
    obra.d = d;
  }
  // Duas etapas de `finalizar`, uma por vez no orçamento do quadro: a malha e o recorte das casas.
  var obra = { d: null };
  function recortar(cx, cz) {
    var d = obra.d; obra.d = null; if (!d) return;
    if (typeof Construcoes !== 'undefined' && Construcoes.pisosEm) { var casas = Construcoes.pisosEm(cx, cz); if (casas.length) d = vazar(d, casas); if (!d.i.length) return; }
    var caixa = new THREE.Box3().setFromArray(d.p), a = { cx: cx, cz: cz, dados: d, de: 0, n: 0, vista: false, caixa: caixa, esfera: caixa.getBoundingSphere(new THREE.Sphere()) };
    alojar(a); pedirEmVolta(a);
  }
  function aoDescartar(cx, cz) {
    for (var i = E.ativas.length - 1; i >= 0; i--) if (E.ativas[i].cx === cx && E.ativas[i].cz === cz) { pedirEmVolta(E.ativas[i]); E.ativas.splice(i, 1); U.marca = -1; }
  }
  Pedacos.aoGerar(aoGerar); Pedacos.aoGerar(recortar);
  Pedacos.aoDescartar(aoDescartar);

  Sistemas.registrar({
    nome: 'estradas', ordem: 44,
    aquece: function () { return T.tarefas(); }, // os pisos da cidade: uma camada por vez, durante a carga
    descartar: function () { // os pedaços já soltaram as geometrias (ordem 42)
      if (U.malha) { Palco.cena.remove(U.malha); U.malha.geometry.dispose(); U.malha = null; U.vagas = U.indices = 0; }
      if (E.material) { E.material.dispose(); E.textura.dispose(); T.descartar(); E.material = null; E.textura = null; }
    },
  });
  Sistemas.registrar({ nome: 'mascara', ordem: 45.5, // depois das casas (45): fica com a folga que sobrar delas
    atualizar: function () { if (!ME.l && !ME.fila.length) return; var ms = Folga.pedir('mascara', 2); if (ms) mascararUmPouco(ms); Folga.gastar(); } });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.estradas = {
    /** Num quadrado de 80 m: pontos de terra escondida, os que não têm pista em cima, e quanto do eixo das estradas está coberto. */
    mascarar: function () { while (mascararUmPouco(1e3)); }, mascarasNaFila: function () { return ME.fila.length / 2 + (ME.l ? 1 : 0); },
    terraEscondida: function (x0, z0) {
      var W = window.__PULSY_TEST__.pedacos, x, z, n = 0, soltos = 0, eixo = 0, coberto = 0;
      for (z = z0 - 40; z < z0 + 40; z += 0.5) for (x = x0 - 40; x < x0 + 40; x += 0.5) if (W.escondida(x + 0.25, z + 0.25)) { n++; if (!ocupa(x + 0.25, z + 0.25, 0.3) && !pavimento(x + 0.25, z + 0.25, 0)) soltos++; }
      E.trechos.forEach(function (t) { for (var s = 8; s < t.L - 8; s += 1) { x = t.a.x + t.ux * s; z = t.a.z + t.uz * s; if (Math.abs(x - x0) < 40 && Math.abs(z - z0) < 40) { eixo++; if (W.escondida(x, z)) coberto++; } } });
      return [n, soltos, eixo ? coberto / eixo : -1];
    },
    resumo: function () { var tri = 0; for (var i = 0; i < E.ativas.length; i++) tri += E.ativas[i].dados.i.length / 3; return { nos: Object.keys(E.nos).length, trechos: E.trechos.length, patamares: E.patamares.length, malhas: E.ativas.length, triangulos: tri }; },
    trechos: function () { return E.trechos.map(function (t) { return { a: [t.a.x, t.a.z], b: [t.b.x, t.b.z], L: t.L, tipo: NOMES[t.tipo], larg: t.larg }; }); },
    malhas: function () { return E.ativas.map(function (a) { return { cx: a.cx, cz: a.cz, p: Array.from(a.dados.p) }; }); },
    ocupa: ocupa, tipoEm: tipoEm, miolo: miolo, terreno: function (x, z) { return Mundo.terreno(x, z); },
    furava: function () { var r = furava; furava = 0; return r; },
    /** Metros quadrados de terra marcada como tapada sem piso nenhum por cima, no pedaço (cx, cz): conta de 10 em 10 cm. */
    tiraLisa: function (cx, cz) {
      var D0 = [], L = Pedacos.TAM, n = 0, q = L * 10, m = new Uint8Array(q * q), marcadas = 0, i; E.ativas.forEach(function (a) { if (Math.abs(a.cx - cx) < 2 && Math.abs(a.cz - cz) < 2) D0.push(a.dados); }); if (!D0.length) return null;   // o piso do vizinho passa um pouco da divisa
      function pinta(x, z, v) { var D = (x[1] - x[0]) * (z[2] - z[0]) - (z[1] - z[0]) * (x[2] - x[0]), j, k; if (Math.abs(D) < 1e-6) return;
        for (j = Math.max(0, Math.ceil(Math.min.apply(null, z) * 10 - 0.5)); j < q && (j + 0.5) / 10 <= Math.max.apply(null, z); j++) for (k = Math.max(0, Math.ceil(Math.min.apply(null, x) * 10 - 0.5)); k < q && (k + 0.5) / 10 <= Math.max.apply(null, x); k++) {
          var px = (k + 0.5) / 10 - x[0], pz = (j + 0.5) / 10 - z[0], u = (px * (z[2] - z[0]) - pz * (x[2] - x[0])) / D, w = ((x[1] - x[0]) * pz - (z[1] - z[0]) * px) / D; if (u >= -1e-3 && w >= -1e-3 && u + w <= 1.001) m[j * q + k] |= v; } }
      D0.forEach(function (d) { for (i = 0; i < d.cortes[2]; i += 3) { var t = [d.i[i], d.i[i + 1], d.i[i + 2]]; pinta(t.map(function (v) { return d.p[v * 3] - cx * L; }), t.map(function (v) { return d.p[v * 3 + 2] - cz * L; }), 1); } });
      lisas.forEach(function (l) { if (l[0] !== cx || l[1] !== cz) return; marcadas++; pinta([l[2] - cx * L, l[4] - cx * L, l[6] - cx * L], [l[3] - cz * L, l[5] - cz * L, l[7] - cz * L], 2); });
      for (i = 0; i < m.length; i++) if (m[i] === 2) n++;
      return [n / 100, marcadas];
    },
    /** Calçada em (x, z): { e: metros além do meio-fio, k: altura 0..1, w: largura } ou null. */
    calcada: function (x, z) { return passeio(x, z) ? { e: PS.e, k: PS.k, w: PS.w, urb: PS.urb } : null; },
    /** Desenha pisos de `chao` só para o teste: põe na lista do mapa. */ porChao: function (l) { var m = mapa(); m.chao = (m.chao || []).concat(l); },
    memoria: function () { var b = 0; if (U.malha) for (var k in U.malha.geometry.attributes) b += U.malha.geometry.attributes[k].array.byteLength; return { vagas: U.vagas, indices: U.indices, bytes: b, naTela: U.malha ? U.malha.geometry.drawRange.count / 3 : 0 }; },
  };

  /** Metros além do meio-fio se (x, z) está na calçada (ou na saia dela), senão −1. */
  function calcadaEm(x, z) { if (!E.pronto) preparar(); return passeio(x, z) && PS.k > 0.3 ? Math.max(0, PS.e) : -1; }
  return { ajustar: ajustar, mascararTudo: mascararTudo, pavimento: pavimento, calcadaEm: calcadaEm, miolo: miolo, get larguraDaCalcada() { return PS.w; }, pintar: pintar, ocupa: ocupa, tipoEm: tipoEm, capa: capa, mapa: mapa, get ativas() { return E.ativas.length; } };
})();
