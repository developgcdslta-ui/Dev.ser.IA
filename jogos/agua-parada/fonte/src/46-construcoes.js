// Construções: arquétipos de prédio em DADOS (planta em texto e lista de móveis), montados com as
// peças de `Malhas` e fundidos na obra do pedaço (45-cenario.js). As mesmas plantas dão a colisão:
// parede, janela (a bala passa pelo vão), piso, laje, telhado e móvel. As portas têm malha própria
// (uma InstancedMesh para todas as próximas), abrem, fecham e ficam guardadas na partida.
//
// Como ler uma planta: caractere em posição par/ímpar é ARESTA da grade de 2 m; os espaços no meio
// das células são só o piso. A primeira linha é a FRENTE do prédio.
//   # parede   J janela   P porta com folha   V vão sem folha   G portão aberto   M meia parede
var Construcoes = (function () {
  var CEL = 2, ANDAR = 3, ESP = 0.1, ACIMA = 0.1; // o piso fica 10 cm acima do patamar
  var GP = Malhas.GRADE;

  // Cores de reboco desbotado (o campo `cor` do mapa). Cada uma é uma paleta de Malhas.
  var REBOCO = [
    { base: 0xb3a68c, escuro: 0x857962, claro: 0xc9bfa6, detalhe: 0x5f4c36, telhado: 0x8f5238 },
    { base: 0x8d9ea0, escuro: 0x66716f, claro: 0xb4bdb8, detalhe: 0x4b4a42, telhado: 0x7f4a35 },
    { base: 0xae8b78, escuro: 0x7a6152, claro: 0xc8ad9a, detalhe: 0x55453a, telhado: 0x8a5a42 },
    { base: 0x929d82, escuro: 0x687058, claro: 0xb5bca2, detalhe: 0x4f4b39, telhado: 0x935a3c },
    { base: 0xb59d68, escuro: 0x83714c, claro: 0xcdb98a, detalhe: 0x5e4a30, telhado: 0x7c4632 },
    { base: 0xb7b2a3, escuro: 0x86806f, claro: 0xd0cbbb, detalhe: 0x4f5a5c, telhado: 0x85503a },
  ];
  var TABUA = { base: 0x6b5236, escuro: 0x4a3826, claro: 0x7d6344, detalhe: 0x3a2e22, telhado: 0x7a4a34 };
  var OFICINA = { base: 0x9c978a, escuro: 0x55606a, claro: 0xb3ae9f, detalhe: 0x4a4338, telhado: 0x6f7476 };

  // moveis: [id, x, z, quartos (0 = de frente para o fundo, 1 = +X, 2 = para a rua, 3 = −X), andar]
  var ARQ = {
    'casa-terrea': {
      nx: 5, nz: 4, teto: 'telhado', piso: 'madeira', varanda: [2, 8],
      plantas: [[
        '+#+J+P+#+J+',
        'J     #   #',
        '+ + + + + +',
        '#     P   J',
        '+#+#+V+#+#+',
        '#     P   #',
        '+ + + + + +',
        'J     #   #',
        '+J+#+P+#+J+']],
      moveis: [['sofa', 0.62, 2.7, 1], ['mesa', 2.5, 2.6, 1], ['estante', 5.7, 1.0, 3], ['caixote', 0.65, 0.6, 1],
        ['fogao', 2.5, 7.55, 2], ['geladeira', 3.35, 7.55, 2], ['armario', 0.4, 5.1, 1], ['mesa', 2.6, 5.6, 0],
        ['cama', 9.3, 2.85, 0], ['armario', 7.1, 0.42, 0], ['cama', 9.3, 5.15, 2], ['estante', 7.0, 7.7, 2], ['caixote', 6.6, 4.6, 0]],
    },
    'sobrado': {
      nx: 4, nz: 5, teto: 'telhado', piso: 'madeira', escada: [3, 1],
      plantas: [[
        '+J+P+#+J+',
        '#       #',
        '+ + + + +',
        '#       #',
        '+ + + + +',
        'J       #',
        '+#+V+#+#+',
        '#   #   J',
        '+ + + + +',
        '#   P   #',
        '+J+#+#+P+'], [
        '+J+J+#+J+',
        '#   #   #',
        '+ + + +M+',
        'J   # M #',
        '+ + + + +',
        '#   P M #',
        '+#+#+ + +',
        '#   P   J',
        '+ + + + +',
        '#   #   #',
        '+J+#+#+J+']],
      moveis: [['sofa', 0.62, 2.4, 1], ['estante', 0.35, 4.9, 1], ['mesa', 3.2, 3.0, 0], ['fogao', 2.6, 9.55, 2], ['geladeira', 3.4, 9.55, 2], ['mesa', 1.6, 7.6, 0], ['armario', 5.2, 6.4, 0],
        ['cama', 0.7, 1.2, 2, 1], ['armario', 3.6, 3.6, 3, 1], ['cama', 0.7, 8.8, 0, 1], ['estante', 3.0, 6.32, 0, 1], ['caixote', 7.3, 9.3, 2, 1]],
    },
    'loja': {
      nx: 4, nz: 6, teto: 'laje', piso: 'concreto', letreiro: 1,
      plantas: [[
        '+J+P+J+J+',
        '#       #',
        '+ + + + +',
        '#       #',
        '+ + + + +',
        '#       #',
        '+ + + + +',
        '#       #',
        '+#+#+#+P+',
        '#       #',
        '+ + + + +',
        '#       J',
        '+#+#+P+#+']],
      moveis: [['estante', 0.32, 2.4, 1], ['estante', 0.32, 3.6, 1], ['estante', 0.32, 4.8, 1], ['estante', 3.9, 4.0, 1], ['estante', 3.5, 4.0, 3], ['estante', 3.9, 5.2, 1], ['estante', 3.5, 5.2, 3],
        ['mesa', 6.9, 2.6, 1], ['mesa', 6.9, 4.0, 1], ['estante', 7.68, 5.6, 3], ['estante', 1.0, 8.32, 0], ['estante', 2.2, 8.32, 0], ['caixote', 0.7, 11.2, 0], ['caixote', 1.6, 11.3, 0], ['armario', 7.6, 9.0, 3]],
    },
    'mercadinho': {
      nx: 8, nz: 6, teto: 'laje', piso: 'concreto', letreiro: 1,
      plantas: [[
        '+J+J+P+P+J+J+J+J+',
        '#               #',
        '+ + + + + + + + +',
        '#               #',
        '+ + + + + + + + +',
        '#               #',
        '+ + + + + + + + +',
        '#               #',
        '+#+#+#+#+#+P+#+#+',
        '#               J',
        '+ + + + + + + + +',
        '#               #',
        '+#+P+#+G+G+#+#+J+']],
      moveis: [['estante', 2.2, 3.2, 1], ['estante', 1.8, 3.2, 3], ['estante', 2.2, 4.4, 1], ['estante', 1.8, 4.4, 3], ['estante', 2.2, 5.6, 1], ['estante', 1.8, 5.6, 3],
        ['estante', 7.2, 3.2, 1], ['estante', 6.8, 3.2, 3], ['estante', 7.2, 4.4, 1], ['estante', 6.8, 4.4, 3], ['estante', 7.2, 5.6, 1], ['estante', 6.8, 5.6, 3],
        ['mesa', 11.4, 2.4, 1], ['mesa', 13.4, 2.4, 1], ['geladeira', 15.5, 4.2, 3], ['geladeira', 15.5, 5, 3], ['geladeira', 15.5, 5.8, 3], ['caixote', 1, 9, 0], ['caixote', 2, 8.8, 0], ['caixote', 12.8, 11.2, 0], ['estante', 14.5, 8.32, 0]],
    },
    'oficina': {
      nx: 6, nz: 5, teto: 'telhado', piso: 'concreto', paleta: OFICINA, letreiro: 4,
      plantas: [[
        '+G+G+#+J+P+#+',
        '#       #   #',
        '+ + + + + + +',
        '#       P   J',
        '+ + + + +#+#+',
        '#       #   #',
        '+ + + + + + +',
        'J       P   #',
        '+ + + + + + +',
        '#       #   #',
        '+#+J+#+#+#+J+']],
      moveis: [['estante', 0.32, 5.4, 1], ['estante', 0.32, 8.4, 1], ['mesa', 4.6, 9.4, 2], ['pneus', 6.9, 9.2, 0], ['pneus', 7.2, 1.4, 0], ['barril', 0.6, 9.4, 0], ['barril', 6.0, 9.5, 0], ['caixote', 7.4, 4.6, 0],
        ['mesa', 10.2, 2.9, 0], ['armario', 11.6, 1.0, 3], ['estante', 9.0, 4.32, 0], ['estante', 10.4, 4.32, 0], ['caixote', 11.3, 8.6, 0]],
    },
    'galpao': {
      nx: 10, nz: 8, teto: 'telhado', piso: 'terra', paleta: TABUA, pe: 2, // pé-direito de dois níveis
      plantas: [[
        '+#+#+J+#+G+G+#+J+#+#+',
        '#                   #', '+ + + + + + + + + + +', '#                   #', '+ + + + + + + + + + +', 'J                   J', '+ + + + + + + + + + +',
        '#                   #', '+ + + + + + + + + + +', '#                   #', '+ + + + + + + + + + +', 'J                   J', '+ + + + + + + + + + +',
        '#                   #', '+ + + + + + + + + + +', '#                   #',
        '+#+#+P+#+#+#+#+J+#+#+']],
      moveis: [['feno', 1.0, 9.6, 1], ['feno', 1.0, 10.9, 1], ['feno', 1.8, 10.3, 1], ['feno', 1.2, 14.9, 0], ['feno', 2.5, 14.9, 0], ['feno', 1.9, 14.2, 0], ['caixote', 18.9, 14.9, 0], ['caixote', 18.0, 15.2, 0], ['caixote', 19.1, 13.9, 0],
        ['barril', 19.2, 6.4, 0], ['barril', 19.2, 7.2, 0], ['mesa', 18.9, 10.4, 1], ['estante', 0.32, 4.6, 1], ['estante', 0.32, 5.8, 1], ['armario', 13.4, 15.55, 2]],
    },
    'posto': {
      nx: 5, nz: 4, larg: 16, prof: 18, ox: 3, oz: 10, teto: 'laje', piso: 'concreto', letreiro: 1, cobertura: 1,
      plantas: [[
        '+J+J+P+J+#+',
        'J     #   #',
        '+ + + + + +',
        '#     P   J',
        '+#+#+V+#+#+',
        '#     #   #',
        '+ + + + + +',
        '#     P   #',
        '+#+J+#+P+#+']],
      moveis: [['estante', 0.32, 2.5, 1], ['estante', 2.2, 2.4, 1], ['mesa', 5.3, 1.7, 3], ['geladeira', 1.2, 3.55, 2], ['geladeira', 0.45, 3.55, 2], ['estante', 1.0, 4.32, 0], ['caixote', 0.7, 7.3, 0], ['barril', 5.5, 4.6, 0], ['mesa', 9.2, 1.2, 3], ['armario', 7.2, 0.42, 0], ['caixote', 9.3, 7.2, 0]],
    },
  };
  ARQ.casa = ARQ['casa-terrea'];

  var B = { lista: null, porPedaco: new Map(), portas: [], malhaPortas: null, trocadas: Object.create(null), pecas: Object.create(null), relogio: 0, mexendo: false, geoPorta: null };

  // ── a lista de prédios do mapa ─────────────────────────────────────────────────────────────
  function chave(cx, cz) { return (cx + 512) * 1024 + cz + 512; }
  function novo(id, arq, x, z, rumo, giro, cor) {
    var A = ARQ[arq];
    if (!A) return;
    var r = -(rumo || 0) * Math.PI / 2 + (giro || 0) * Math.PI / 180;
    if (Math.abs(r - Math.round(r / (Math.PI / 2)) * Math.PI / 2) < 1e-9) r = Math.round(r / (Math.PI / 2)) * Math.PI / 2;
    var L = A.larg || A.nx * CEL, P = A.prof || A.nz * CEL, c = Math.cos(r), s = Math.sin(r);
    if (Math.abs(c) < 1e-9) c = 0; if (Math.abs(s) < 1e-9) s = 0;
    var p = { id: id, arq: arq, A: A, x: x, z: z, rumo: r, c: c, s: s, hx: L / 2, hz: P / 2, cor: cor, i: B.lista.length, y: 0 };
    B.lista.push(p);
    var k = chave(Math.floor(x / 64), Math.floor(z / 64)), l = B.porPedaco.get(k);
    if (l) l.push(p); else B.porPedaco.set(k, [p]);
  }
  function listar(m) {
    if (B.lista) return;
    B.lista = [];
    for (var i = 0; i < m.pois.length; i++) { var p = m.pois[i]; if (p.montar && p.arq) novo(p.id, p.arq, p.x, p.z, p.rumo, p.giro, (p.x * 7 + p.z) % 6 < 0 ? 0 : Math.abs(p.x + p.z) % 6); }
    for (i = 0; i < m.casas.length; i++) { var c = m.casas[i]; novo('casa-' + i, c[0], c[1], c[2], c[3], 0, c[4]); }
  }
  /** Retângulos que Estradas precisa nivelar, um por prédio. */
  function patamares(m) {
    listar(m);
    return B.lista.map(function (p) { return { x: p.x, z: p.z, hx: p.hx + 0.3, hz: p.hz + 0.3, rumo: p.rumo }; });
  }
  /** O ponto está dentro de um prédio, a menos de `margem` metros da parede, ou no pátio dele? */
  function ocupa(x, z, margem) {
    if (!B.lista) listar(Estradas.mapa());
    var m = Number.isFinite(margem) ? margem : 0;
    for (var dz = -1; dz <= 1; dz++) for (var dx = -1; dx <= 1; dx++) {
      var l = B.porPedaco.get(chave(Math.floor(x / 64) + dx, Math.floor(z / 64) + dz));
      if (l) for (var i = 0; i < l.length; i++) {
        var p = l[i], ex = x - p.x, ez = z - p.z;
        if (Math.abs(ex * p.c - ez * p.s) <= p.hx + m && Math.abs(ex * p.s + ez * p.c) <= p.hz + m) return true;
        var q = PATIO[p.arq]; // no pátio, o mato só avança pela beirada
        if (q && Math.abs(ex * p.c - ez * p.s) <= q[1] - 1 && Math.abs(ex * p.s + ez * p.c - q[0]) <= q[2] - 1) return true;
      }
    }
    return false;
  }
  /** (x, y, z) está debaixo de teto? Vale para a chuva, o som e a luz. */
  function dentro(x, y, z) {
    if (!B.lista) listar(Estradas.mapa());
    for (var dz = -1; dz <= 1; dz++) for (var dx = -1; dx <= 1; dx++) {
      var l = B.porPedaco.get(chave(Math.floor(x / 64) + dx, Math.floor(z / 64) + dz));
      if (l) for (var i = 0; i < l.length; i++) {
        var p = l[i], A = p.A, ex = x - p.x, ez = z - p.z, lx = ex * p.c - ez * p.s + p.hx, lz = ex * p.s + ez * p.c + p.hz, base = Mundo.altura(p.x, p.z) - 0.5;
        if (y < base) continue;
        if (A.cobertura && lx >= 0 && lx <= 16 && lz >= 0 && lz <= 9.4 && y < base + 5.2) return true;
        lx -= A.ox || 0; lz -= A.oz || 0;
        if (lx >= 0 && lz >= 0 && lx <= A.nx * CEL && lz <= A.nz * CEL && y < base + 0.6 + ANDAR * A.plantas.length * (A.pe || 1)) return true;
      }
    }
    return false;
  }
  var PATIO = { posto: [-5, 15, 14], oficina: [-9.5, 8.5, 9], mercadinho: [-10, 9.5, 5.5] }; // [centro para a frente, meia largura, meia fundura]
  function sombras(cx, cz, r) {
    if (!B.lista) listar(Estradas.mapa());
    var l = B.porPedaco.get(chave(cx, cz));
    if (l) for (var i = 0; i < l.length; i++) {
      var q = PATIO[l[i].arq];
      if (q) r.push({ patio: true, x: l[i].x + q[0] * l[i].s, z: l[i].z + q[0] * l[i].c, hx: q[1], hz: q[2], rumo: l[i].rumo });
      var p = l[i], A = p.A, w = A.nx * CEL / 2, h = A.nz * CEL / 2, lx = (A.ox || 0) + w - p.hx, lz = (A.oz || 0) + h - p.hz;
      if (!q) { // terra pisada em volta da casa e a trilha da porta até a rua
        r.push({ solo: true, x: p.x - 1.2 * p.s, z: p.z - 1.2 * p.c, hx: w * 1.45 + 1, hz: h * 1.5 + 1.5, rumo: p.rumo, forca: 1 });
        if (p.i > 7 && A.nx < 8) { var ps = A.nz + 4.2, pl = (p.arq === 'loja' || p.arq === 'sobrado') ? -1 : 0; r.push({ solo: true, x: p.x - ps * p.s + pl * p.c, z: p.z - ps * p.c - pl * p.s, hx: 1.3, hz: 4.6, rumo: p.rumo, forca: 1 }); }
      }
      r.push({ x: p.x + lx * p.c + lz * p.s, z: p.z - lx * p.s + lz * p.c, hx: w * 1.25 + 0.6, hz: h * 1.25 + 0.6, rumo: p.rumo, forca: 1 });
      if (A.cobertura) r.push({ x: p.x + (4.7 - p.hz) * p.s, z: p.z + (4.7 - p.hz) * p.c, hx: 9.4, hz: 5.8, rumo: p.rumo, forca: 0.75 });
    }
  }

  // Volume de cada prédio para a sombra no chão: um caixote e, se for o caso, as duas águas do telhado.
  function vultos(cx, cz, mais) {
    var l = B.porPedaco.get(chave(cx, cz));
    if (l) for (var i = 0; i < l.length; i++) {
      var p = l[i], A = p.A, w = A.nx * CEL, h = A.nz * CEL, alt = ANDAR * A.plantas.length * (A.pe || 1), y = Mundo.altura(p.x, p.z) + ACIMA;
      var lx = (A.ox || 0) + w / 2 - p.hx, lz = (A.oz || 0) + h / 2 - p.hz, x = p.x + lx * p.c + lz * p.s, z = p.z - lx * p.s + lz * p.c;
      mais(bloco(1, 1, 1, 0), x, y, z, p.rumo, w + 0.2, alt + (A.teto === 'telhado' ? 0 : 0.5), h + 0.2);
      if (A.teto === 'telhado') mais(cumeeira(), x, y + alt - 0.1, z, p.rumo, w + 0.2, h / 4 + 0.2, h + 0.8);
      if (A.cobertura) mais(bloco(1, 1, 1, 0), p.x + (4.7 - p.hz) * p.s, y + 4.9, p.z + (4.7 - p.hz) * p.c, p.rumo, 16, 0.5, 9.4);
    }
  }
  function cumeeira() {
    if (B.pecas.cumeeira) return B.pecas.cumeeira;
    var g = new THREE.BufferGeometry(), a = -0.5, b = 0.5;
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, 0, a, a, 1, 0, b, 1, 0, a, 0, a, b, 1, 0, b, 0, a, a, 0, b, b, 0, b, b, 1, 0, a, 0, b, b, 1, 0, a, 1, 0, a, 0, a, a, 0, b, a, 1, 0, b, 0, a, b, 1, 0, b, 0, b], 3));
    return (B.pecas.cumeeira = g);
  }

  // ── montagem ───────────────────────────────────────────────────────────────────────────────
  // Peças de paleta própria não ficam no cache de Malhas: guardamos aqui e soltamos em `descartar`.
  function peca(id, pal, nome, vao, variacao) {
    var op = vao || variacao ? { vao: vao || 1, variacao: variacao || 0 } : undefined;
    if (typeof pal === 'string') return Malhas.peca(id, pal, op);
    var k = id + '|' + nome + '|' + (vao || 0) + '|' + (variacao || 0);
    return B.pecas[k] || (B.pecas[k] = Malhas.peca(id, pal, op));
  }
  function bloco(lx, ly, lz, hex) { var k = 'b' + lx + '|' + ly + '|' + lz + '|' + hex; return B.pecas[k] || (B.pecas[k] = Malhas.caixa(lx, ly, lz, hex)); }

  // Parede no meio de uma fila: as pontas (e o fundo) ficam encostadas em outra peça. Tirar esses
  // triângulos uma vez, na peça guardada, corta perto de metade do custo da casca.
  function semPontas(id, pal, nome, variacao) {
    var k = 'corte|' + id + '|' + nome + '|' + (variacao || 0);
    if (B.pecas[k]) return B.pecas[k];
    var g = peca(id, pal, nome, 0, variacao), P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, p = [], n = [], c = [], i, q;
    for (i = 0; i < P.length; i += 9) {
      var x = (P[i] + P[i + 3] + P[i + 6]) / 3, y = (P[i + 1] + P[i + 4] + P[i + 7]) / 3;
      if (Math.abs(N[i]) > 0.95 && (x < 0.02 || x > 1.98)) continue;
      if (Math.abs(N[i + 1]) > 0.95 && (y < 0.02 || y > 2.97)) continue;
      for (q = 0; q < 9; q++) { p.push(P[i + q]); n.push(N[i + q]); c.push(C[i + q]); }
    }
    var r = new THREE.BufferGeometry();
    r.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); r.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return (B.pecas[k] = r);
  }
  // Tom médio das faces de uma peça que olham para o lado dado: as versões de longe usam a cor da de perto.
  function tomDe(g, eixo, y0, y1) {
    var P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, r = 0, v = 0, b = 0, n = 0;
    for (var i = 0; i < P.length; i += 3) { if (Math.abs(N[i + eixo]) < 0.4 || P[i + 1] < y0 || P[i + 1] > y1) continue; r += C[i]; v += C[i + 1]; b += C[i + 2]; n++; }
    return n ? [r / n, v / n, b / n] : [0.3, 0.27, 0.22];
  }
  function chapa(faces) { // [[x0,y0,x1,y1,z,cor], ...] de frente para −Z e a cópia de costas não existe
    var p = [], n = [], c = [];
    faces.forEach(function (f) { var q = [f[0], f[1], f[2], f[3], f[2], f[1], f[0], f[1], f[0], f[3], f[2], f[3]]; for (var i = 0; i < 12; i += 2) { p.push(q[i], q[i + 1], f[4]); n.push(0, 0, -1); c.push(f[5][0], f[5][1], f[5][2]); } });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return g;
  }
  // Parede vista de longe: só a face de fora, com o vão pintado de escuro. `lado` −1 = fora é −Z.
  var VAO = [0.035, 0.034, 0.03];
  function paredeLonge(t, pal, nome, lado) {
    var k = 'longe|' + t + '|' + nome + '|' + lado;
    if (B.pecas[k]) return B.pecas[k];
    var g = peca('parede', pal, nome), cima = tomDe(g, 2, 0.5, 9), baixo = tomDe(g, 2, -1, 0.4), f = [[0, 0.45, 2, 3, -0.1, cima], [0, 0, 2, 0.45, -0.1, baixo]], x0 = GP.portaX, x1 = x0 + GP.portaLargura;
    if (t === 'J') f.push([0.5, 1, 1.5, 2.1, -0.15, VAO]);
    if (t === 'P') f.push([x0, 0, x1, GP.portaAltura, -0.15, [0.1, 0.066, 0.036]]);
    if (t === 'V') f.push([x0, 0, x1, GP.portaAltura, -0.15, VAO]);
    if (t === 'G') f = [[0, 0, 2, 2.6, -0.02, VAO], [0, 2.6, 2, 3, -0.1, cima]];
    var r = chapa(f);
    if (lado > 0) { r.rotateY(Math.PI); r.translate(2, 0, 0); }
    return (B.pecas[k] = r);
  }
  function telhadoLonge(LX, LZ, pal, nome) {
    var k = 'longe|telhado|' + LX + '|' + LZ + '|' + nome;
    if (B.pecas[k]) return B.pecas[k];
    var c = tomDe(peca('telhado', pal, nome, LZ / CEL), 1, -1, 99), e = tomDe(peca('empena', pal, nome, LZ / CEL), 0, -1, 99), h = LZ * 0.25 + 0.12, b = 0.3, ny = LZ / 2, nz = LZ * 0.25, l = Math.sqrt(ny * ny + nz * nz), p = [], n = [], cc = [];
    function tri(v, nx, nyy, nzz, cor) { for (var i = 0; i < 9; i++) p.push(v[i]); for (i = 0; i < 3; i++) { n.push(nx, nyy, nzz); cc.push(cor[0], cor[1], cor[2]); } }
    var y0 = -b * 0.5 + 0.12, A = [0, y0, -b], D = [LX, y0, -b], T = [0, h, LZ / 2], U = [LX, h, LZ / 2], F = [0, y0, LZ + b], G = [LX, y0, LZ + b];
    tri(A.concat(T, U), 0, ny / l, -nz / l, c); tri(A.concat(U, D), 0, ny / l, -nz / l, c); tri(F.concat(G, U), 0, ny / l, nz / l, c); tri(F.concat(U, T), 0, ny / l, nz / l, c);
    tri([-0.1, 0, 0, -0.1, 0, LZ, -0.1, h - 0.12, LZ / 2], -1, 0, 0, e); tri([LX + 0.1, 0, LZ, LX + 0.1, 0, 0, LX + 0.1, h - 0.12, LZ / 2], 1, 0, 0, e);
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    return (B.pecas[k] = g);
  }
  // Piso inteiro do prédio: tábuas corridas (ou cimento queimado) com a beirada escura junto às paredes.
  var TOM_PISO = { madeira: [0x8a7253, 0xa38a66, 0x7d674a, 0x94805d], concreto: [0x8f8d84, 0x97958b, 0x888679, 0x929085], terra: [0x5f4d38, 0x65523c, 0x5a4934, 0x614f39] };
  function assoalho(LX, LZ, tipo) {
    var k = 'piso|' + LX + '|' + LZ + '|' + tipo;
    if (B.pecas[k]) return B.pecas[k];
    var fx = tipo === 'madeira' ? 0.5 : 2, n = Math.round(LZ / fx), xs = [0, 0.6, LX / 2, LX - 0.6, LX], p = [], nn = [], c = [], cor = new THREE.Color(), i, j, q;
    for (j = 0; j < n; j++) for (i = 0; i < 4; i++) {
      cor.set(TOM_PISO[tipo][(j * 7 + (tipo === 'madeira' ? 0 : i * 3)) % 4]);
      var z0 = j * fx, z1 = z0 + fx, V = [xs[i], z0, xs[i], z1, xs[i + 1], z1, xs[i], z0, xs[i + 1], z1, xs[i + 1], z0];
      for (q = 0; q < 12; q += 2) {
        var m = Math.min(V[q], LX - V[q], V[q + 1], LZ - V[q + 1]), t = 0.55 + 0.45 * Math.min(1, m / 0.6);
        p.push(V[q], 0, V[q + 1]); nn.push(0, 1, 0); c.push(cor.r * t, cor.g * t, cor.b * t);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return (B.pecas[k] = g);
  }

  function planta(p, a) { return p.A.plantas[Math.min(a, p.A.plantas.length - 1)]; }
  function arestaX(pl, i, j) { return pl[j * 2].charAt(i * 2 + 1); } // ao longo de X, na linha j
  function arestaZ(pl, i, j) { return pl[j * 2 + 1].charAt(i * 2); } // ao longo de Z, na coluna i
  function escadaEm(A, a, i, j) { return A.escada && a > 0 && i === A.escada[0] && (j === A.escada[1] || j === A.escada[1] + 1); }

  function montar(obra, p) {
    var A = p.A, nx = A.nx, nz = A.nz, ox = (A.ox || 0) - p.hx, oz = (A.oz || 0) - p.hz, y0 = Mundo.altura(p.x, p.z) + ACIMA;
    var sorte = Sorte.de(Mundo.semente, 46, p.i), nome = A.paleta ? p.arq : 'r' + p.cor, pal = A.paleta || REBOCO[p.cor % REBOCO.length], andares = A.plantas.length, pe = A.pe || 1, a, i, j, n;
    p.y = y0;
    var MEIA = Math.PI / 2, opFora = {}, opDentro = { tom: 0.62 }, opPiso = { tom: 0.74 }, SO_PERTO = { longe: null }, muitas = 0;
    for (i = 0; i < A.moveis.length; i++) if (A.moveis[i][0] === 'estante') muitas++;
    Cenario.bloco(obra, p.x, p.z, Math.min(p.hx, p.hz));
    function mx(lx, lz) { return p.x + (ox + lx) * p.c + (oz + lz) * p.s; }
    function mz(lx, lz) { return p.z - (ox + lx) * p.s + (oz + lz) * p.c; }
    function por(cam, g, lx, y, lz, q, op, ex, ey, ez) { Cenario.por(obra, cam, g, mx(lx, lz), y0 + y, mz(lx, lz), p.rumo + q * MEIA, ex || 1, ey || 1, ez || 1, op); }
    function caixa(lx, lz, hx, hz, y, alt, tipo, sobe, meia) { // caixa de colisão no espaço do prédio
      obra.ids.push(Colisao.inserirCaixa({ x: mx(lx, lz), z: mz(lx, lz), lx: hx, lz: hz, y: y0 + y, altura: alt, rumo: p.rumo + (meia ? Math.PI : 0), tipo: tipo, sobe: sobe || 0 }));
    }
    // uma aresta: (lx, lz) = começo; aoLongoDeZ; (dx, dz) = lado de dentro, só nas paredes de fora
    function aresta(t, lx, lz, deZ, y, fora, dx, dz, nivel, inteira) {
      var q = deZ ? -1 : 0, op = opDentro, w = GP.portaLargura, px = GP.portaX;
      if (fora) { op = opFora[dx + '|' + dz + '|' + nivel]; if (!op) op = opFora[dx + '|' + dz + '|' + nivel] = { dx: dx * p.c + dz * p.s, dz: -dx * p.s + dz * p.c, dentro: 0.6, pe: nivel ? null : y0 }; }
      if (fora) op = Object.assign({ longe: paredeLonge(t, pal, nome, deZ ? (dx > 0 ? 1 : -1) : (dz > 0 ? -1 : 1)) }, op);
      var cam = fora ? 0 : 1, id = t === '#' ? 'parede' : t === 'J' ? 'parede-janela' : t === 'M' ? 'meia-parede' : 'parede-porta', gasta = fora && t === '#' && (lx * 5 + lz * 11 + nivel * 3 + p.i * 7) % 9 < 2 ? 1 + (p.i + lx / 2) % 2 : 0; // reboco caído num pano ou noutro
      if (t === 'G') por(cam, bloco(deZ ? 0.2 : 2, 0.4, deZ ? 0.2 : 0.2, pal.detalhe), lx + (deZ ? 0 : 1), 2.6 + y, lz + (deZ ? 1 : 0), 0, Object.assign({}, op, { longe: null }), 1, 1, deZ ? 10 : 1);
      if (t === 'G') por(0, bloco(0.001, 0.001, 0.001, 0), lx, y, lz, q, { longe: op.longe }); // de longe, o vão é uma mancha escura
      else por(cam, inteira || t === 'M' ? peca(id, pal, nome, 0, gasta) : semPontas(id, pal, nome, gasta), lx, y, lz, q, op);
      function parte(d0, d1, yb, alt, tipo) { var m = (d0 + d1) / 2, h = (d1 - d0) / 2; caixa(lx + (deZ ? 0 : m), lz + (deZ ? m : 0), deZ ? ESP : h, deZ ? h : ESP, y + yb, alt, tipo || 'parede'); }
      if (t === 'J') {
        parte(0, 2, 0, 1); parte(0, 2, 2.1, 0.9); parte(0, 0.5, 1, 1.1); parte(1.5, 2, 1, 1.1);
        if (fora && sorte() < 0.34) { // janela tampada com tábua: sinal de quem passou por aqui
          for (var k = 0; k < 3; k++) { var tt = bloco(1.35, 0.17, 0.04, k % 2 ? 0x6b5236 : 0x7a6247), fo = 0.17; por(0, tt, lx + (deZ ? -dx * fo : 1), y + 1.08 + k * 0.33 + (sorte() - 0.5) * 0.06, lz + (deZ ? 1 : -dz * fo), q, SO_PERTO); }
        }
      } else if (t === 'P' || t === 'V') {
        // o vão livre da colisão é 8 cm mais largo de cada lado que o desenho: passar é fácil
        parte(0, px - 0.08, 0, 3); parte(px + w + 0.08, 2, 0, 3); parte(0, 2, GP.portaAltura, 3 - GP.portaAltura);
        if (t === 'P') porta(obra, p, mx(lx + (deZ ? 0 : px), lz + (deZ ? px : 0)), y0 + y, mz(lx + (deZ ? 0 : px), lz + (deZ ? px : 0)), p.rumo + q * MEIA, w, fora, sorte());
      } else if (t === 'G') parte(0, 2, 2.6, 0.4);
      else if (t === 'M') parte(0, 2, 0, 1.07);
      return id;
    }
    function solta(v) { return v === ' ' || v === 'G' || v === 'M'; } // a vizinha deixa a ponta à vista
    // paredes cegas seguidas viram uma caixa só
    function corrida(pl, deZ, i0, j0, passos, y) {
      var ini = -1;
      for (var k = 0; k <= passos; k++) {
        var t = k < passos ? (deZ ? arestaZ(pl, i0, k) : arestaX(pl, k, j0)) : ' ';
        if (t === '#') { if (ini < 0) ini = k; continue; }
        if (ini < 0) continue;
        var c0 = ini * CEL - ESP, c1 = k * CEL + ESP, m = (c0 + c1) / 2, h = (c1 - c0) / 2;
        if (deZ) caixa(i0 * CEL, m, ESP, h, y, 3, 'parede'); else caixa(m, j0 * CEL, h, ESP, y, 3, 'parede');
        ini = -1;
      }
    }
    for (a = 0; a < andares; a++) for (n = 0; n < pe; n++) {
      var pl = planta(p, a), y = (a * pe + n) * ANDAR;
      for (j = 0; j <= nz; j++) for (i = 0; i < nx; i++) {
        var t = arestaX(pl, i, j), f = j === 0 || j === nz;
        if (n && f) t = '#'; // o segundo nível do galpão é parede cega
        if (t === ' ' || (n && !f)) continue;
        aresta(t, i * CEL, j * CEL, false, y, f, 0, j === 0 ? 1 : -1, a + n, solta(arestaX(pl, i - 1, j)) || solta(arestaX(pl, i + 1, j)));
        if (n) caixa(i * CEL + 1, j * CEL, 1 + ESP, ESP, y, 3, 'parede');
      }
      for (i = 0; i <= nx; i++) for (j = 0; j < nz; j++) {
        t = arestaZ(pl, i, j); f = i === 0 || i === nx;
        if (n && f) t = '#';
        if (t === ' ' || (n && !f)) continue;
        aresta(t, i * CEL, j * CEL, true, y, f, i === 0 ? 1 : -1, 0, a + n, solta(j ? arestaZ(pl, i, j - 1) : '#') || solta(j < nz - 1 ? arestaZ(pl, i, j + 1) : '#'));
        if (n) caixa(i * CEL, j * CEL + 1, ESP, 1 + ESP, y, 3, 'parede');
      }
      if (!n) { for (j = 0; j <= nz; j++) corrida(pl, false, 0, j, nx, y); for (i = 0; i <= nx; i++) corrida(pl, true, i, 0, nz, y); }
      // cantos
      for (i = 0; i < 4; i++) por(0, peca('pilar', p.arq === 'galpao' ? 'madeira' : 'concreto'), i & 1 ? nx * CEL : 0, y, i & 2 ? nz * CEL : 0, 0, { tom: 0.92, pe: y ? null : y0, longe: null });
      if (!n) { // piso, forro e o buraco da escada
        var LX0 = nx * CEL, LZ0 = nz * CEL;
        if (!a) por(0, assoalho(LX0, LZ0, A.piso), 0, 0, 0, 0, { tom: 0.74, longe: null });
        else for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) if (!escadaEm(A, a, i, j)) por(1, peca('piso', A.piso), i * CEL, y, j * CEL, 0, opPiso);
        if (pe === 1 && a === andares - 1) por(1, bloco(LX0 - 0.1, 0.08, LZ0 - 0.1, A.teto === 'laje' ? 0x8d8a80 : 0x7d6344), LX0 / 2, y + 2.86, LZ0 / 2, 0, { tom: 0.55 });
        if (pe === 1 && a === andares - 1) for (i = 1; i < nx; i++) por(1, bloco(0.1, 0.1, LZ0 - 0.2, 0x5f4c36), i * CEL, y + 2.77, LZ0 / 2, 0, { tom: 0.55 });
      }
      if (a) { // laje do andar de cima, com o buraco da escada
        for (j = 0; j < nz; j++) {
          var ini = -1;
          for (i = 0; i <= nx; i++) {
            var tem = i < nx && !escadaEm(A, a, i, j);
            if (tem) { if (ini < 0) ini = i; continue; }
            if (ini >= 0) { caixa((ini + i) * CEL / 2, j * CEL + 1, (i - ini) * CEL / 2, 1, y - 0.14, 0.14, 'piso'); ini = -1; }
          }
        }
      }
    }
    var LX = nx * CEL, LZ = nz * CEL, topo = andares * pe * ANDAR;
    por(0, bloco(LX + 0.24, 1.4, LZ + 0.24, 0x6e6f6b), LX / 2, -1.42, LZ / 2, 0, { tom: 0.8 }); // baldrame
    caixa(LX / 2, LZ / 2, LX / 2 + ESP, LZ / 2 + ESP, -1.4, 1.4, 'piso');
    if (A.escada) {
      var ex = A.escada[0] * CEL, ez = A.escada[1] * CEL;
      por(1, peca('escada', 'madeira'), ex, 0, ez, 0, opDentro);
      caixa(ex + 1, ez + 2, 0.94, 2, 0, 3, 'madeira', 3);
    }
    // cobertura
    if (A.teto === 'telhado') {
      var alt = nz * CEL * 0.25;
      for (i = 0; i < nx; i++) por(0, peca('telhado', pal, nome, nz), i * CEL, topo, 0, 0, { tom: 0.94 + sorte() * 0.1, longe: i ? null : telhadoLonge(LX, LZ, pal, nome) });
      por(0, peca('empena', pal, nome, nz), 0, topo, 0, 0, SO_PERTO); por(0, peca('empena', pal, nome, nz), LX, topo, 0, 0, SO_PERTO);
      caixa(LX / 2, LZ / 4 - 0.15, LX / 2 + 0.1, LZ / 4 + 0.15, topo - 0.12, alt + 0.24, 'telhado', alt + 0.15);
      caixa(LX / 2, LZ * 0.75 + 0.15, LX / 2 + 0.1, LZ / 4 + 0.15, topo - 0.12, alt + 0.24, 'telhado', alt + 0.15, true);
    } else {
      caixa(LX / 2, LZ / 2, LX / 2 + ESP, LZ / 2 + ESP, topo - 0.14, 0.2, 'laje');
      por(0, bloco(LX, 0.08, LZ, 0x77756c), LX / 2, topo - 0.02, LZ / 2, 0, { tom: 0.9 });
      for (i = 0; i < 4; i++) { // platibanda
        var h2 = i === 0 ? 0.85 : 0.5, eX = i < 2;
        por(0, bloco(1, 1, 1, pal.base), eX ? LX / 2 : (i === 2 ? 0 : LX), topo, eX ? (i ? LZ : 0) : LZ / 2, 0, { tom: 0.95 }, eX ? LX + 0.24 : 0.22, h2, eX ? 0.22 : LZ + 0.2);
        por(0, bloco(1, 1, 1, pal.claro), eX ? LX / 2 : (i === 2 ? 0 : LX), topo + h2, eX ? (i ? LZ : 0) : LZ / 2, 0, { tom: 0.85 }, eX ? LX + 0.34 : 0.32, 0.07, eX ? 0.32 : LZ + 0.3);
        caixa(eX ? LX / 2 : (i === 2 ? 0 : LX), eX ? (i ? LZ : 0) : LZ / 2, eX ? LX / 2 + 0.12 : 0.12, eX ? 0.12 : LZ / 2, topo, h2, 'parede');
      }
    }
    if (A.letreiro) {
      var corL = [0x7a4038, 0x4f6a72, 0x5e6b52, 0x8a6a34][p.i % 4], lt = A.teto === 'telhado' ? 2.3 : 3.02, wl = Math.min(LX - 1.5, 6), xl = A.letreiro > 1 ? LX - 2.6 : LX / 2; if (A.letreiro > 1) wl = 3.6;
      por(0, bloco(1, 1, 1, corL), xl, lt + 0.06, -0.2, 0, null, wl, 0.62, 0.1); por(0, bloco(1, 1, 1, 0xb7b09c), xl - wl * 0.06, lt + 0.3, -0.26, 0, { tom: 0.9 }, wl * 0.62, 0.14, 0.02);
    }
    if (A.varanda) { // alpendre: laje, dois esteios e um pano de telha
      var v0 = A.varanda[0], v1 = A.varanda[1], vm = (v0 + v1) / 2, vl = v1 - v0;
      por(0, bloco(1, 1, 1, 0x8d8a80), vm, -0.5, -1.1, 0, opPiso, vl, 0.48, 2.1); caixa(vm, -1.1, vl / 2, 1.05, -1, 0.98, 'piso');
      for (i = 0; i < 2; i++) { var vx = i ? v1 - 0.18 : v0 + 0.18; por(0, bloco(0.13, 2.5, 0.13, 0x6b5236), vx, 0, -1.95, 0, { pe: y0 }); obra.ids.push(Colisao.inserirCirculo(mx(vx, -1.95), mz(vx, -1.95), 0.09, y0 - 1, 3.5, 'madeira')); }
      por(0, bloco(1, 1, 1, 0x5f4c36), vm, 2.42, -1.95, 0, null, vl, 0.12, 0.12);
      inclinado(obra, bloco(1, 0.09, 2.5, pal.telhado), p, mx(vm, -1.08), y0 + 2.56, mz(vm, -1.08), -0.16, vl + 0.4);
    }
    if (p.arq === 'casa-terrea' && p.cor % 2 === 0) { // caixa-d'água de quintal, em cima de um tablado
      por(0, bloco(1.3, 1.9, 1.3, pal.escuro), LX + 1.1, -0.1, LZ - 1.2, 0, { pe: y0 }); por(0, tanque(), LX + 1.1, 1.8, LZ - 1.2, 0, null); caixa(LX + 1.1, LZ - 1.2, 0.65, 0.65, -1, 3.8, 'parede');
    }
    if (A.teto === 'laje') por(0, tanque(), LX - 1.6, topo + 0.06, LZ - 1.6, 0, null);
    if (p.arq === 'galpao') for (i = 1; i < 5; i++) for (j = 0; j < 2; j++) { // esteios do vão
      var gx = i * 4, gz = j ? 11 : 5; por(1, bloco(0.26, 6.6, 0.26, 0x5a4a37), gx, 0, gz, 0, { tom: 0.75, pe: y0 }); obra.ids.push(Colisao.inserirCirculo(mx(gx, gz), mz(gx, gz), 0.17, y0 - 1, 7.5, 'madeira'));
      if (i < 4) por(1, bloco(4, 0.24, 0.16, 0x5a4a37), gx + 2, 5.7, gz, 0, { tom: 0.7 });
    }
    if (A.cobertura) cobertura(obra, p, por, caixa, mx, mz, y0);
    // móveis
    for (i = 0; i < A.moveis.length; i++) {
      var mo = A.moveis[i], g = Cenario.geometria(mo[0], 0), b = g.boundingBox; if (mo[0] === 'estante' && muitas > 5 && Malhas.triangulos(g) > 120) g = B.pecas.estanteLeve || (B.pecas.estanteLeve = Cenario.leve(g, 0.07)); // loja cheia de prateleira
      var my = (mo[4] || 0) * ANDAR, cam = mo[0] === 'feno' ? 1 : 1, tr = (sorte() - 0.5) * (mo[0] === 'mesa' || mo[0] === 'caixote' ? 0.4 : 0.05), qr = mo[3] * MEIA;
      Cenario.por(obra, cam, g, mx(mo[1], mo[2]), y0 + my, mz(mo[1], mo[2]), p.rumo + qr + tr, 1, 1, 1, { tom: 0.66, pe: y0 + my - 0.25 });
      var cq = Math.cos(qr), sq = Math.sin(qr), bx = (b.min.x + b.max.x) / 2, bz = (b.min.z + b.max.z) / 2, vira = mo[3] & 1, bw = (b.max.x - b.min.x) / 2, bd = (b.max.z - b.min.z) / 2;
      caixa(mo[1] + bx * cq + bz * sq, mo[2] - bx * sq + bz * cq, vira ? bd : bw, vira ? bw : bd, my, b.max.y, 'movel');
    }
  }
  function tanque() { return B.pecas.tanque || (B.pecas.tanque = Malhas.fundir([Malhas.cilindro(0.55, 0.68, 0.72, 9, 0x5f7f92), Malhas.colocada(Malhas.cilindro(0.72, 0.5, 0.14, 9, 0x6d8c9c), 0, 0.72, 0, 0)])); }
  var mt = new THREE.Matrix4(), mb = new THREE.Matrix4();
  function inclinado(obra, g, p, x, y, z, angulo, larg) {
    mt.makeRotationY(p.rumo); mt.setPosition(x, y, z); mb.makeRotationX(angulo); mt.multiply(mb); mb.makeScale(larg, 1, 1); mt.multiply(mb);
    Cenario.porMatriz(obra, 0, g, mt, null);
  }

  // A cobertura do posto: laje alta com testeira vermelha, pilares, ilhas e bombas.
  function cobertura(obra, p, por, caixa, mx, mz, y0) {
    var dx = p.A.ox, dz = p.A.oz, i, U = bloco(1, 1, 1, 0xb7b2a3), V = bloco(1, 1, 1, 0x8e4a40), K = bloco(1, 1, 1, 0x8d8a80);
    por(0, U, 8 - dx, 4.75, 4.6 - dz, 0, { tom: 0.8 }, 15.6, 0.3, 9); por(0, V, 8 - dx, 4.62, 4.6 - dz, 0, null, 16, 0.62, 0.12, 0);
    for (i = 0; i < 2; i++) { por(0, V, 8 - dx, 4.62, (i ? 9.15 : 0.05) - dz, 0, null, 16.1, 0.7, 0.14); por(0, V, (i ? 15.95 : 0.05) - dx, 4.62, 4.6 - dz, 0, null, 0.14, 0.7, 9.2); por(0, U, 8 - dx, 4.86, (i ? 9.24 : -0.04) - dz, 0, { tom: 0.95 }, 16.1, 0.14, 0.06); }
    caixa(8 - dx, 4.6 - dz, 8, 4.6, 4.62, 0.7, 'laje');
    por(0, K, 8 - dx, -0.25, 4.6 - dz, 0, { tom: 0.8 }, 16.6, 0.2, 9.8); caixa(8 - dx, 4.6 - dz, 8.3, 4.9, -1.2, 1.15, 'piso'); // pátio de concreto
    for (i = 0; i < 4; i++) {
      var lx = (i & 1 ? 12.6 : 3.4) - dx, lz = (i & 2 ? 6.7 : 2.4) - dz;
      if (i < 2) { por(0, K, lx, -0.06, 4.55 - dz, 0, { tom: 1.05 }, 1.3, 0.16, 6.4); caixa(lx, 4.55 - dz, 0.65, 3.2, -1, 1.1, 'piso'); por(0, bloco(1, 1, 1, 0xa8842f), lx, 0.1, 1.42 - dz, 0, null, 1.3, 0.03, 0.12); }
      var g = Cenario.geometria('pilar-posto'); por(0, g, lx, -0.05, (i & 2 ? 4.9 : 4.2) - dz + (i & 2 ? 2.7 : -2.7), 0, null, 1, 1.02, 1); obra.ids.push(Colisao.inserirCirculo(mx(lx, (i & 2 ? 7.6 : 1.5) - dz), mz(lx, (i & 2 ? 7.6 : 1.5) - dz), 0.42, y0 - 1, 5.7, 'metal'));
      var bo = Cenario.geometria('bomba'); por(0, bo, lx, 0.08, (i & 2 ? 5.7 : 3.4) - dz, i & 1 ? 1 : -1, { pe: y0 - 0.1 }); caixa(lx, (i & 2 ? 5.7 : 3.4) - dz, 0.36, 0.52, 0, 1.9, 'metal');
    }
  }

  // ── portas ─────────────────────────────────────────────────────────────────────────────────
  var MAX_PORTAS = 40, PERTO = 52, ABRE = 1.75, NADA = new THREE.Matrix4().makeScale(0, 0, 0), corI = new THREE.Color();
  function porta(obra, p, x, y, z, rumo, w, fora, s) {
    var n = obra.portas ? obra.portas.length : 0;
    if (!obra.portas) { obra.portas = []; obra.aoSair = tirarPortas; }
    p.nPortas = (p.nPortas || 0); if (obra.predio !== p) { obra.predio = p; p.nPortas = 0; }
    var id = p.id + ':' + p.nPortas++;
    // aberta de saída: a primeira casa convida a entrar; nas outras, uma parte ficou aberta na fuga
    var ab = p.id === 'casa-do-sitio' && id === 'casa-do-sitio:0' ? 1 : (s < (fora ? 0.22 : 0.45) ? 1 : 0), de = B.trocadas[id];
    var q = { id: id, x: x + Math.cos(rumo) * w / 2, y: y, z: z - Math.sin(rumo) * w / 2, hx: x, hz: z, rumo: rumo, larg: w, aberta: false, padrao: !!ab, sentido: s * 97 % 1 < 0.5 ? 1 : -1, ang: 0, alvo: 0, forma: 0, tom: 0.75 + (s * 31 % 1) * 0.35, d2: 0, viva: true, vez: n };
    if (de !== undefined) { ab = de ? 1 : 0; if (de) q.sentido = de; }
    q.aberta = !!ab; q.ang = q.alvo = ab ? ABRE * q.sentido : 0;
    if (!ab) fechar(q);
    obra.portas.push(q); B.portas.push(q); B.relogio = 0;
  }
  function fechar(q) { if (!q.forma) q.forma = Colisao.inserirCaixa({ x: q.x, z: q.z, lx: q.larg / 2 + 0.09, lz: 0.05, y: q.y, altura: GP.portaAltura, rumo: q.rumo, tipo: 'porta' }); }
  function tirarPortas(obra) {
    for (var i = 0; i < obra.portas.length; i++) { var q = obra.portas[i], k = B.portas.indexOf(q); if (q.forma) Colisao.remover(q.forma); q.forma = 0; q.viva = false; if (k >= 0) B.portas.splice(k, 1); }
    obra.portas.length = 0; B.relogio = 0;
  }
  /** A porta mais próxima de (x, y, z) dentro de `alcance` metros, ou null. Porta: { id, x, y, z, aberta }. */
  function portaPerto(x, y, z, alcance) {
    var m = alcance * alcance, r = null;
    for (var i = 0; i < B.portas.length; i++) {
      var q = B.portas[i], dx = q.x - x, dz = q.z - z, d = dx * dx + dz * dz;
      if (d < m && Math.abs(q.y - y) < 1.6) { m = d; r = q; }
    }
    return r;
  }
  /** Abre ou fecha. Abre para longe de quem usa; não fecha em cima de quem está no vão (false). */
  function usarPorta(q) {
    if (!q || !q.viva) return false;
    var p = Jogador.pos, nx = Math.sin(q.rumo), nz = Math.cos(q.rumo), lado = (p.x - q.x) * nx + (p.z - q.z) * nz;
    if (q.aberta) {
      var longe = Math.abs((p.x - q.x) * nz - (p.z - q.z) * nx);
      if (Math.abs(lado) < 0.5 && longe < q.larg / 2 + 0.3 && Math.abs(p.y - q.y) < 2) return false;
      q.aberta = false; q.alvo = 0; fechar(q);
    } else {
      q.aberta = true; q.sentido = lado >= 0 ? 1 : -1; q.alvo = ABRE * q.sentido;
      if (q.forma) { Colisao.remover(q.forma); q.forma = 0; }
    }
    if (q.aberta === q.padrao) delete B.trocadas[q.id]; else B.trocadas[q.id] = q.aberta ? q.sentido : 0;
    B.mexendo = true;
    if (typeof Som !== 'undefined') { if (Som.porta) Som.porta(q.aberta, q.x, q.z); else if (Som.tocar) Som.tocar('porta', 0.6, q.x, q.z); else if (Som.pouso) Som.pouso(); }
    Eventos.emitir('barulho', q.x, q.z, q.aberta ? 7 : 9, 'porta');
    return true;
  }
  function criarPortas() {
    B.geoPorta = Malhas.peca('porta', 'madeira');
    var m = B.malhaPortas = new THREE.InstancedMesh(B.geoPorta, Malhas.material('cenario'), MAX_PORTAS);
    m.name = 'portas'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true;
    corI.setRGB(1, 1, 1);
    for (var i = 0; i < MAX_PORTAS; i++) { m.setMatrixAt(i, NADA); m.setColorAt(i, corI); }
    m.count = 0;
    Palco.cena.add(m);
  }
  function porD(a, b) { return a.d2 - b.d2; }
  function desenharPortas() {
    if (!B.malhaPortas) criarPortas();
    var m = B.malhaPortas, n = 0;
    for (var i = 0; i < B.portas.length && n < MAX_PORTAS; i++) {
      var q = B.portas[i];
      if (q.d2 > PERTO * PERTO) break; // a lista está em ordem de distância
      mt.makeRotationY(q.rumo + q.ang); mt.setPosition(q.hx, q.y, q.hz);
      m.setMatrixAt(n, mt); corI.setRGB(q.tom, q.tom, q.tom); m.setColorAt(n, corI); n++;
    }
    m.count = n; m.visible = n > 0;
    m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
  }

  Cenario.fornecer(function (cx, cz, obra) {
    if (!B.lista) listar(Estradas.mapa());
    var l = B.porPedaco.get(chave(cx, cz));
    if (l) for (var i = 0; i < l.length; i++) obra.passos.push(passo(l[i]));
  });
  function passo(p) { return function (obra) { montar(obra, p); }; }

  Sistemas.registrar({
    nome: 'construcoes', ordem: 46,
    novaPartida: function () { aplicar(null); },
    atualizar: function (dt) {
      var p = Jogador.pos, i, q;
      if (Entrada.apertou && B.portas.length) {
        q = portaPerto(p.x, p.y, p.z, 1.9);
        // só consome o Ⓧ se há porta ao alcance: longe delas ele é de quem vier depois
        if (q && Entrada.apertou('interagir')) usarPorta(q);
      }
      if (B.mexendo) {
        B.mexendo = false;
        for (i = 0; i < B.portas.length; i++) { q = B.portas[i]; if (q.ang === q.alvo) continue; var d = q.alvo - q.ang, v = 6.5 * dt; if (Math.abs(d) <= v) q.ang = q.alvo; else { q.ang += d > 0 ? v : -v; B.mexendo = true; } }
        desenharPortas();
      }
      B.relogio -= dt;
      if (B.relogio > 0) return;
      B.relogio = 0.5;
      for (i = 0; i < B.portas.length; i++) { q = B.portas[i]; q.d2 = (q.x - p.x) * (q.x - p.x) + (q.z - p.z) * (q.z - p.z); }
      if (B.portas.length > 1) B.portas.sort(porD);
      desenharPortas();
    },
    salvar: function () { return { p: B.trocadas }; }, // só as portas que saíram do estado de origem
    carregar: function (d) { aplicar(d && d.p && typeof d.p === 'object' ? d.p : null); },
    descartar: function () {
      for (var k in B.pecas) if (B.pecas[k] && B.pecas[k].dispose) B.pecas[k].dispose();
      B.pecas = Object.create(null);
      if (B.malhaPortas) { Palco.cena.remove(B.malhaPortas); B.malhaPortas.dispose(); B.malhaPortas = null; }
    },
  });
  // Troca o estado de todas as portas, inclusive as que já estão de pé (retomar com o mundo carregado).
  function aplicar(t) {
    B.trocadas = Object.create(null);
    if (t) for (var k in t) if (t[k] === 0 || t[k] === 1 || t[k] === -1) B.trocadas[k] = t[k];
    for (var i = 0; i < B.portas.length; i++) {
      var q = B.portas[i], de = B.trocadas[q.id], ab = de === undefined ? q.padrao : de !== 0;
      if (de) q.sentido = de;
      q.aberta = ab; q.ang = q.alvo = ab ? ABRE * q.sentido : 0;
      if (ab) { if (q.forma) Colisao.remover(q.forma); q.forma = 0; } else fechar(q);
    }
    B.relogio = 0;
  }

  // Monta o prédio numa obra de mentira e desfaz: deixa todas as peças prontas no cache.
  function ensaiar(p) {
    var falsa = { itens: [[], [], []], conta: [0, 0, 0], ids: [], blocos: [], portas: null, predio: null };
    montar(falsa, p);
    for (var i = 0; i < falsa.ids.length; i++) Colisao.remover(falsa.ids[i]);
    if (falsa.portas) tirarPortas(falsa);
    return falsa;
  }
  /** No carregamento: um ensaio de cada tipo de prédio em cada cor que o mapa usa. */
  function aquecer() {
    if (!B.lista) listar(Estradas.mapa());
    var feitos = Object.create(null);
    for (var i = 0; i < B.lista.length; i++) { var p = B.lista[i], k = p.arq + '|' + (p.A.paleta ? 0 : p.cor); if (!feitos[k]) { feitos[k] = true; ensaiar(p); } }
  }

  /** Resumo da casa do sítio (ou do prédio `id`) para os testes. */
  function diagnostico(id) {
    if (!B.lista) listar(Estradas.mapa());
    var r = { ativas: 0, triangulos: 0, y: null, chao: null, noPedaco: true }, p = null, i;
    for (i = 0; i < B.lista.length; i++) if (B.lista[i].id === (id || 'casa-do-sitio')) p = B.lista[i];
    if (!p || !Pedacos.pronto(Math.floor(p.x / 64), Math.floor(p.z / 64))) return r;
    r.ativas = 1; r.y = p.y; r.chao = Mundo.altura(p.x, p.z); r.x = p.x; r.z = p.z;
    var falsa = ensaiar(p); r.triangulos = (falsa.conta[0] + falsa.conta[1]) / 3; r.fora = falsa.conta[0] / 3; r.longe = falsa.conta[2] / 3;
    return r;
  }
  if (window.__PULSY_TEST__) {
    window.__PULSY_TEST__.construcoes = diagnostico;
    window.__PULSY_TEST__.predios = {
      lista: function () { listar(Estradas.mapa()); return B.lista.map(function (p) { return { id: p.id, arq: p.arq, x: p.x, z: p.z, hx: p.hx, hz: p.hz, rumo: p.rumo, y: p.y }; }); },
      portas: function () { return B.portas.map(function (q) { return { id: q.id, x: q.x, y: q.y, z: q.z, rumo: q.rumo, aberta: q.aberta, padrao: q.padrao }; }); },
      usar: function (id) { for (var i = 0; i < B.portas.length; i++) if (B.portas[i].id === id) return usarPorta(B.portas[i]); return null; },
      perto: function (x, y, z, a) { var q = portaPerto(x, y, z, a); return q ? q.id : null; },
      ocupa: ocupa, dentro: dentro, trocadas: function () { return JSON.parse(JSON.stringify(B.trocadas)); },
    };
  }

  return {
    aquecer: aquecer, vultos: vultos, patamares: patamares, sombras: sombras, ocupa: ocupa, dentro: dentro, portaPerto: portaPerto, usarPorta: usarPorta, diagnostico: diagnostico,
    get portas() { return B.portas.length; },
  };
})();
