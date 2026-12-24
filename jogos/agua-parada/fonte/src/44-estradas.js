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
var Estradas = (function () {
  var RODOVIA = 0, RUA = 1, TERRA = 2, RUINA = 3;
  var NOMES = ['rodovia', 'rua', 'terra', ''];
  var ACOST = [1.75, 0.8, 1, 0];     // o que passa do asfalto de cada lado
  var FOLGA = [5, 5, 4.5, 0];        // chão ainda plano além do acostamento (cobre a célula do terreno)
  var TALUDE = [16, 11, 9, 0];       // onde o chão volta ao relevo
  var PASSO_PERFIL = 8, PASSO = 4, CEL = 32, LADO = 64, METADE = 1024;
  var ALTO = 0.045;                  // o decalque fica acima do terreno, que é facetado
  var E = { pronto: false, cru: false, mapa: null, nos: {}, trechos: [], patamares: [], indice: null, fatias: new Map(), material: null, textura: null, ativas: [] };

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
        nucleo: d[3] / 2 + ACOST[d[2]], plano: 0, alcance: 0, pontaA: null, pontaB: null, largA: d[3], largB: d[3] };
      t.plano = t.nucleo + FOLGA[d[2]]; t.alcance = t.plano + TALUDE[d[2]];
      for (k = 0; k <= n; k++) {
        var x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n; // média dos dois lados: menos corte e aterro
        t.cru[k] = t.h[k] = (Mundo.altura(x, z) * 2 + Mundo.altura(x - t.uz * 9, z + t.ux * 9) + Mundo.altura(x + t.uz * 9, z - t.ux * 9)) / 4;
      }
      E.trechos.push(t);
      a.ramos.push(ramo(t, 0)); b.ramos.push(ramo(t, 1));
    }
    alisar();
    for (id in E.nos) emparelhar(E.nos[id]);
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
      p.h = (Mundo.altura(p.x - s * f, p.z - c * f) * 2 + Mundo.altura(p.x, p.z) + Mundo.altura(p.x + s * f * 0.7, p.z + c * f * 0.7)) / 4 + (p.sobe || 0);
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
      for (id in E.nos) { no = E.nos[id]; if (no.conta) no.h = no.soma / no.conta; }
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
  function ajustar(x, z, y) {
    if (!E.pronto) preparar();
    if (E.cru) return y;
    var lista = daCelula(x, z);
    if (lista === undefined) return y;
    var somaP = 0, somaH = 0, W = 0;
    for (var i = 0; i < lista.length; i++) {
      var o = lista[i], h, fora, ex, ez, s;
      if (o.tipo >= 0) {
        ex = x - o.a.x; ez = z - o.a.z; s = ex * o.ux + ez * o.uz;
        s = s < 0 ? 0 : (s > o.L ? o.L : s);
        ex -= o.ux * s; ez -= o.uz * s;
        fora = ex * ex + ez * ez;
        if (fora >= o.alcance * o.alcance) continue;
        fora = Math.sqrt(fora);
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
        if (lx === 0 && lz === 0) return o.h; // debaixo do prédio: nível exato
        fora = lx * lx + lz * lz;
        if (fora >= o.alcance * o.alcance) continue;
        fora = Math.sqrt(fora);
        w = fora <= o.plano ? 1 : 1 - (fora - o.plano) / (o.alcance - o.plano);
        w = w * w * (3 - 2 * w);
        if (w > W) W = w;
        w = w / (fora * fora + 0.02);
        somaP += w; somaH += w * o.h;
      }
    }
    return W > 0 ? y + (somaH / somaP - y) * W : y;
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
    return NOMES[t];
  }

  /** Quanto a pista fica acima do terreno em (x, z): é onde o pé e a roda encostam. Na beirada desce em 30 cm. */
  function capa(x, z) {
    if (!E.pronto) preparar();
    var lista = daCelula(x, z), k = 0;
    if (lista) for (var i = 0; i < lista.length && k < 1; i++) if (lista[i].tipo >= 0) k = Math.max(k, Math.min(1, (lista[i].larg / 2 - distanciaAoEixo(lista[i], x, z)) / 0.3));
    return k * ALTO;
  }

  // ── fatias: cada estação de 4 m tem um pedaço dono ─────────────────────────────────────────
  function chave(cx, cz) { return (cx + 512) * 1024 + cz + 512; }
  function donoDe(x, z) { return chave(Math.floor(x / 64), Math.floor(z / 64)); }
  function fatiar() {
    for (var i = 0; i < E.trechos.length; i++) {
      var t = E.trechos[i], n = Math.ceil(t.L / PASSO);
      for (var k = 0; k < n; k++) {
        var s = Math.min(t.L, (k + 0.5) * PASSO), d;
        // perto do nó, tudo é do pedaço do nó: o cruzamento sai inteiro da mesma malha, na ordem certa
        if (s < 16) d = donoDe(t.a.x, t.a.z); else if (s > t.L - 16) d = donoDe(t.b.x, t.b.z); else d = donoDe(t.a.x + t.ux * s, t.a.z + t.uz * s);
        var l = E.fatias.get(d);
        if (!l) E.fatias.set(d, l = []);
        var perto = s < 16 ? t.pontaA : (s > t.L - 16 ? t.pontaB : null);
        l.push({ t: t, k: k, n: n, ordem: (TERRA - t.tipo) * 2 + (perto && perto.principal ? 1 : 0) });
      }
    }
    E.fatias.forEach(function (l) { l.sort(function (a, b) { return a.ordem - b.ordem || a.t.i - b.t.i || a.k - b.k; }); });
    for (var id in E.nos) {
      var no = E.nos[id];
      if (no.ramos.length > 2 || (no.ramos.length === 2 && no.principal && !no.ramos[0].par)) { var c = donoDe(no.x, no.z), lc = E.fatias.get(c); if (lc) (lc.nos || (lc.nos = [])).push(no); }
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
  var buf = { p: [], n: [], u: [], c: [], i: [] }; // reaproveitado entre pedaços
  function vertice(x, z, u, v, nx, nz, tom, alfa) {
    var k = buf.p.length / 3;
    buf.p.push(x, ajustar(x, z, 0) + ALTO, z);
    buf.n.push(nx, 1, nz); buf.u.push(u, v); buf.c.push(tom, tom, tom, alfa);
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

  function malhaDoPedaco(l, sombras) {
    var i, j, ant = null, antes = [0, 0, 0, 0, 0];
    buf.p.length = 0; buf.n.length = 0; buf.u.length = 0; buf.c.length = 0; buf.i.length = 0;
    for (i = 0; i < sombras.length; i++) if (sombras[i].patio) patio(sombras[i]);
    for (i = 0; i < l.length; i++) {
      var f = l[i];
      if (!ant || ant.t !== f.t || ant.k !== f.k - 1) estacao(f, f.k);
      for (j = 0; j < 5; j++) antes[j] = COL[j];
      estacao(f, f.k + 1);
      for (j = 0; j < 4; j++) quad(antes[j], antes[j + 1], COL[j], COL[j + 1]);
      ant = f;
    }
    if (l.nos) for (i = 0; i < l.nos.length; i++) for (j = 0; j < l.nos[i].ramos.length; j++) { var r = l.nos[i].ramos[j]; if (!r.principal && r.t.tipo === RUA && l.nos[i].principal && l.nos[i].principal.t.tipo !== TERRA) boca(l.nos[i], r); }
    for (i = 0; i < l.length; i++) decalque(l[i]);
    for (i = 0; i < sombras.length; i++) if (!sombras[i].patio) sombra(sombras[i]);
    return { p: new Float32Array(buf.p), n: new Float32Array(buf.n), u: new Float32Array(buf.u), c: new Float32Array(buf.c), i: new Uint16Array(buf.i) };
  }

  // ── uma malha só para todos os pedaços ───────────────────────────────────────────────────
  // Uma chamada de desenho em vez de uma por pedaço (eram 9 a 12 na Vila). Cada pedaço ocupa uma faixa dos
  // vértices, enviada uma vez quando nasce; o índice é refeito só quando muda o conjunto de pedaços à vista.
  var CAMPOS = [['position', 'p', 3], ['normal', 'n', 3], ['uv', 'u', 2], ['color', 'c', 4]];
  var U = { malha: null, vagas: 0, indices: 0, marca: -1 }, frusto = new THREE.Frustum(), _vp = new THREE.Matrix4();
  function criarMalha(vertices, indices) {
    var g = new THREE.BufferGeometry(), i;
    U.vagas = vertices; U.indices = indices; U.marca = -1;
    for (i = 0; i < CAMPOS.length; i++) g.setAttribute(CAMPOS[i][0], new THREE.BufferAttribute(new Float32Array(vertices * CAMPOS[i][2]), CAMPOS[i][2]).setUsage(THREE.DynamicDrawUsage));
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
    if (!U.malha || somaV > U.vagas || somaI > U.indices) criarMalha(Math.min(65535, Math.max(8192, Math.ceil(somaV * 1.5))), Math.max(24576, Math.ceil(somaI * 1.5)));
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
    for (i = 0; i < L.length; i++) if (L[i].vista) { var d = L[i].dados.i, de = L[i].de; for (k = 0; k < d.length; k++) v[n++] = d[k] + de; }
    U.malha.geometry.setDrawRange(0, n); U.malha.visible = n > 0;
    if (n) { ix.clearUpdateRanges(); ix.addUpdateRange(0, n); ix.needsUpdate = true; }
  }
  Palco.aoDesenhar(escolher);

  function pintar() {
    if (E.material) return;
    E.textura = pintarTextura();
    E.material = new THREE.MeshLambertMaterial({ map: E.textura, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    E.material.name = 'estradas';
    if (typeof Pedacos.receberSombra === 'function') Pedacos.receberSombra(E.material); // árvore e casa fazem sombra na pista
  }
  function aoGerar(cx, cz) {
    if (!E.pronto) preparar();
    var l = E.fatias.get(chave(cx, cz)) || NENHUMA, sombras = typeof Cenario !== 'undefined' ? Cenario.sombras(cx, cz) : NENHUMA;
    if (!l.length && !sombras.length) return;
    if (!E.material) pintar();
    var d = malhaDoPedaco(l, sombras);
    if (!d.i.length) return;
    alojar({ cx: cx, cz: cz, dados: d, de: 0, n: 0, vista: false, esfera: new THREE.Box3().setFromArray(d.p).getBoundingSphere(new THREE.Sphere()) });
  }
  function aoDescartar(cx, cz) {
    for (var i = E.ativas.length - 1; i >= 0; i--) if (E.ativas[i].cx === cx && E.ativas[i].cz === cz) { E.ativas.splice(i, 1); U.marca = -1; }
  }
  Pedacos.aoGerar(aoGerar);
  Pedacos.aoDescartar(aoDescartar);

  Sistemas.registrar({
    nome: 'estradas', ordem: 44,
    descartar: function () { // os pedaços já soltaram as geometrias (ordem 42)
      if (U.malha) { Palco.cena.remove(U.malha); U.malha.geometry.dispose(); U.malha = null; U.vagas = U.indices = 0; }
      if (E.material) { E.material.dispose(); E.textura.dispose(); E.material = null; E.textura = null; }
    },
  });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.estradas = {
    resumo: function () { var tri = 0; for (var i = 0; i < E.ativas.length; i++) tri += E.ativas[i].dados.i.length / 3; return { nos: Object.keys(E.nos).length, trechos: E.trechos.length, patamares: E.patamares.length, malhas: E.ativas.length, triangulos: tri }; },
    trechos: function () { return E.trechos.map(function (t) { return { a: [t.a.x, t.a.z], b: [t.b.x, t.b.z], L: t.L, tipo: NOMES[t.tipo], larg: t.larg }; }); },
    malhas: function () { return E.ativas.map(function (a) { return { cx: a.cx, cz: a.cz, p: Array.from(a.dados.p) }; }); },
    ocupa: ocupa, tipoEm: tipoEm,
  };

  return { ajustar: ajustar, pintar: pintar, ocupa: ocupa, tipoEm: tipoEm, capa: capa, mapa: mapa, get ativas() { return E.ativas.length; } };
})();
