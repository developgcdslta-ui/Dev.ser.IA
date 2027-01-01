// Malhas · personagem: a fábrica de CORPOS de pele contínua e o sobrevivente (o Afogado: 38).
//
//   Malhas.partes(variante, longe) 'sobrevivente' (padrão) | 'afogado' → { geometrias, medidas, trocas, base, dispose }
//   Malhas.aparencias(variante) lista de tons por parte (hex, na ordem de medidas.ordem) para a cor
//                               da instância: várias roupas e peles sem uma chamada a mais
//   Malhas.trajeDoJogador(B)    veste no boneco de quem joga o que `Inventario` diz que está vestido
//
// O CORPO É UMA MALHA SÓ, em pé e de braços soltos (espaço do corpo: pés em y = 0, frente em +Z). Cada
// vértice segue DOIS ossos: a parte `filho` (0..9, a ordem de BONECO) com peso 0..1 e o pai dela. No ombro,
// cotovelo, quadril, joelho e pescoço o peso vai de 0 a 1 em alguns anéis: a pele dobra em vez de abrir.
// `geometrias` continua uma por parte (posição na articulação do filho); quem junta e desenha é 41-bonecos.
//
// ZONA de cada vértice, lida pelo fragment shader (38): 0 pele, 1 tronco, 2 braço, 3 perna, 4 pano pintado,
// 5 coisa dura, 6 cabelo, 7 rosto, 8 pé. Nas zonas 1 a 3 quem decide o que é pano e o que é pele é o
// pixel, pela altura da manga, da barra e da calça da instância: roupa diferente não custa triângulo.
//
// LUGARES (peças trocáveis): triângulos reservados que o vertex shader lê de uma textura, uma variação por
// linha (cabelo ou capacete, colete ou camisola, mochila). Atributo `peca`: 0 = fixo; 1000 × lugar + coluna.
(function () {
  var K = Malhas.kit, acaso = K.acaso, ruido = K.ruido, rgb = K.rgb;
  var BONECO = {
    altura: 1.8, frente: '+Z',
    quadril: 0.86,                    // altura do quadril (origem do tronco e das pernas)
    quadrilX: 0.095,                  // cada perna fica a ±quadrilX
    pescoco: 0.562,                    // do quadril ao pescoço (origem da cabeça), ao longo do tronco
    ombro: 0.505,                     // do quadril ao ombro, ao longo do tronco
    ombroX: 0.2,                      // cada braço fica a ±ombroX
    braco: 0.29, antebraco: 0.25,     // ombro → cotovelo → punho
    mao: 0.33,                        // cotovelo → centro da mão fechada
    perna: 0.43, canela: 0.43,        // quadril → joelho → sola
    tornozelo: 0.06,                  // da sola ao tornozelo (dobra no vertex shader dos Bonecos)
    olhos: 1.66,                      // altura da câmera em 1ª pessoa
    ordem: ['cabeca', 'tronco', 'bracoE', 'bracoD', 'pernaE', 'pernaD', 'antebracoE', 'antebracoD', 'canelaE', 'canelaD'],
  };
  // Cores do sobrevivente: jaqueta azul-petróleo gasta (contrasta com o mato), mochila de lona.
  var TOM = {
    pele: 0xb58560, cabelo: 0x2a211b, jaqueta: 0x46606b, jaquetaEscura: 0x33474f, gola: 0x7b6a4e, calca: 0x5a5346,
    bota: 0x3b2c21, sola: 0x1d1a17, lona: 0x8a7046, lonaEscura: 0x64502f, alca: 0x3d3527, camisa: 0x9c9482, manta: 0x7d4636,
  };
  var CABECA = 0, TRONCO = 1, Q = BONECO.quadril, OY = Q + BONECO.ombro, NY = Q + BONECO.pescoco;
  // A articulação de cada parte, de pé, e o pai dela (o tronco é o próprio pai).
  var ORIGEM = [[0, NY, 0], [0, Q, 0], [BONECO.ombroX, OY, 0], [-BONECO.ombroX, OY, 0], [BONECO.quadrilX, Q, 0], [-BONECO.quadrilX, Q, 0],
    [BONECO.ombroX, OY - BONECO.braco, 0], [-BONECO.ombroX, OY - BONECO.braco, 0], [BONECO.quadrilX, Q - BONECO.perna, 0], [-BONECO.quadrilX, Q - BONECO.perna, 0]];
  var PAI = [1, 1, 1, 1, 1, 1, 2, 3, 4, 5], BRANCO = [1, 1, 1], VOLTA = 1 / 2.3, RAD = Math.PI / 180;

  // ── o corpo: vértices compartilhados, em espaço do corpo ─────────────────────────────────
  function Corpo(nivel) { this.nivel = nivel; this.v = []; this.t = []; this.liso = 0; }   // `liso` = grupo de suavização: mudar faz vinco
  var CP = Corpo.prototype;
  /** Um vértice. b = filho, w = peso do filho, z = zona, (u, s) = lugar na trama, em metros. */
  CP.ponto = function (x, y, z, b, w, zona, u, s, cor) { this.v.push({ x: x, y: y, z: z, b: b, w: w, zona: zona, u: u, s: s, c: cor || BRANCO, l: this.liso }); return this.v.length - 1; };
  /** Copia o vértice `i` (mesmo lugar e osso) com outro lugar na trama ou outra zona. */
  CP.copia = function (i, zona, u, s) { var a = this.v[i]; return this.ponto(a.x, a.y, a.z, a.b, a.w, zona === undefined ? a.zona : zona, u === undefined ? a.u : u, s === undefined ? a.s : s, a.c); };
  /** Anel (ou tira, se `aberto`) de pontos [x, y, z, peso?, filho?]. No anel, o 1º ponto se repete no fim com o `u` da volta inteira;
   *  `volta` fixa esse total num número inteiro de repetições da trama (1 ÷ TRAMA cada uma): sem emenda no peito. */
  CP.anel = function (pts, b, w, zona, cor, aberto, volta) {
    var I = [], n = pts.length, u = 0, i, a, p;
    for (i = 0; i < n + (aberto ? 0 : 1); i++) {
      p = pts[i % n];
      if (i) { a = pts[i - 1]; u += Math.sqrt((p[0] - a[0]) * (p[0] - a[0]) + (p[1] - a[1]) * (p[1] - a[1]) * 0.25 + (p[2] - a[2]) * (p[2] - a[2])); }
      I.push(this.ponto(p[0], p[1], p[2], p[4] === undefined ? b : p[4], p[3] === undefined ? w : p[3], zona, volta ? i / n * volta : u, p[1], cor));
    }
    return I;
  };
  CP.tri = function (a, b, c) { this.t.push(a, b, c); };
  /** Liga dois anéis do mesmo tamanho. `fora` = para onde a face olha ([x,y,z]); sem ela, para longe do meio. */
  CP.tecer = function (A, B, fora, pula) {
    var V = this.v, i, voto = 0, m = [0, 0, 0], n = A.length, L = [], q, a, b, c, d;
    for (i = 0; i < n; i++) { m[0] += (V[A[i]].x + V[B[i]].x) / (2 * n); m[1] += (V[A[i]].y + V[B[i]].y) / (2 * n); m[2] += (V[A[i]].z + V[B[i]].z) / (2 * n); }
    function lado(a, b, c) {
      var ux = V[b].x - V[a].x, uy = V[b].y - V[a].y, uz = V[b].z - V[a].z, vx = V[c].x - V[a].x, vy = V[c].y - V[a].y, vz = V[c].z - V[a].z;
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      voto += fora ? nx * fora[0] + ny * fora[1] + nz * fora[2] : nx * (V[a].x - m[0]) + ny * (V[a].y - m[1]) + nz * (V[a].z - m[2]);
      if (nx * nx + ny * ny + nz * nz > 1e-14) L.push(a, b, c);
    }
    function d2(a, b) { var x = V[a].x - V[b].x, y = V[a].y - V[b].y, z = V[a].z - V[b].z; return x * x + y * y + z * z; }
    for (i = 0; i < n - 1; i++) {
      if (pula && pula(i)) continue;
      a = A[i]; b = A[i + 1]; c = B[i + 1]; d = B[i];
      if (d2(a, c) <= d2(b, d)) { lado(a, b, c); lado(a, c, d); } else { lado(a, b, d); lado(b, c, d); }
    }
    for (q = 0; q < L.length; q += 3) if (voto >= 0) this.tri(L[q], L[q + 1], L[q + 2]); else this.tri(L[q], L[q + 2], L[q + 1]);
  };
  /** Fecha um anel com um leque virado para `fora`. */
  CP.tampar = function (A, fora) {
    var i, V = this.v, a = V[A[0]], b = V[A[1]], c = V[A[2]], n;
    n = ((b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y)) * fora[0] + ((b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z)) * fora[1] + ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) * fora[2];
    for (i = 1; i < A.length - 2; i++) if (n >= 0) this.tri(A[0], A[i], A[i + 1]); else this.tri(A[0], A[i + 1], A[i]);
  };
  /** Ponta: todos os lados do anel até um vértice. */
  CP.ponta = function (A, x, y, z, b, w, fora) {
    var V = this.v, k = V[A[0]], T = [], i;
    for (i = 0; i < A.length; i++) T.push(this.ponto(x, y, z, b, w, k.zona, V[A[i]].u, y, k.c));
    this.tecer(A, T, fora);
  };
  /** Tira ao longo de uma linha: pts = [[x,y,z, nx,ny,nz], ...] e meia largura na direção (lx,ly,lz) de cada ponto (ou a mesma). */
  CP.fita = function (pts, meia, larga, b, w, zona, cor, fora, desce) {
    var A = [], B = [], i, p, u = 0, q;
    for (i = 0; i < pts.length; i++) {
      p = pts[i]; if (i) { q = pts[i - 1]; u += Math.sqrt((p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) + (p[2] - q[2]) * (p[2] - q[2])); }
      var m = meia.length ? meia[i] : meia, l = larga[0].length ? larga[i] : larga, W = p[3] === undefined ? w : p[3], D = desce || 0;
      A.push(this.ponto(p[0] - l[0] * m, p[1] - l[1] * m, p[2] - l[2] * m, b, W, zona, 0, u, cor)); B.push(this.ponto(p[0] + l[0] * m, p[1] + l[1] * m - D, p[2] + l[2] * m, b, W, zona, 2 * m, u, cor));
    }
    this.tecer(A, B, fora); return [A, B];
  };
  /** Caixa de quinas arredondadas pelo miolo (cx, cy, cz): anéis ao longo de y. aneis = [y, cz, meia largura, meio fundo]. */
  CP.saco = function (aneis, lados, quina, b, w, zona, cores, tampas, cx) {
    var ant = null, i, k, p, C = this, e = 2 / quina, A;
    for (i = 0; i < aneis.length; i++) {
      A = aneis[i]; p = [];
      for (k = 0; k < lados; k++) { var t = (k + 0.5) / lados * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); p.push([(cx || 0) + (s < 0 ? -1 : 1) * Math.pow(Math.abs(s), e) * A[2], A[0], A[1] + (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), e) * A[3]]); }
      var I = C.anel(p, b, w, zona, cores[Math.min(i, cores.length - 1)]);
      if (ant) C.tecer(ant, I); else if (tampas & 1) C.tampar(I, [0, -1, 0]);
      ant = I;
    }
    if (tampas & 2) C.tampar(ant, [0, 1, 0]);
  };
  /** Dedo ou galho: tubo de 3 lados em ponta. pts = [x, y, z, raio]. */
  CP.dedo = function (pts, b, zona, cor, lados) {
    var L = lados || 3, i, k, ant = null, p, A, B, D;
    for (i = 0; i < pts.length; i++) {
      A = pts[Math.max(0, i - 1)]; B = pts[Math.min(pts.length - 1, i + 1)]; D = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      if (i === pts.length - 1 && pts[i][3] <= 0) { this.ponta(ant, pts[i][0], pts[i][1], pts[i][2], b, 1); return; }
      // dois eixos perpendiculares: o de Z e o que sobra
      var l = Math.sqrt(D[0] * D[0] + D[1] * D[1] + D[2] * D[2]) || 1, dx = D[0] / l, dy = D[1] / l, dz = D[2] / l, e = dz, ux = -dx * e, uy = -dy * e, uz = 1 - dz * e, m = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
      ux /= m; uy /= m; uz /= m; var vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
      p = [];
      for (k = 0; k < L; k++) { var c = Math.cos(k * 2 * Math.PI / L + 0.5) * pts[i][3], s = Math.sin(k * 2 * Math.PI / L + 0.5) * pts[i][3]; p.push([pts[i][0] + ux * c + vx * s, pts[i][1] + uy * c + vy * s, pts[i][2] + uz * c + vz * s]); }
      p = this.anel(p, b, 1, zona, cor); if (ant) this.tecer(ant, p); ant = p;
    }
    this.tampar(ant, [D[0], D[1], D[2]]);
  };

  // Normais: média das faces por LUGAR (a volta da trama e a troca de zona não fazem emenda), dentro do grupo.
  CP.normais = function () {
    var V = this.v, T = this.t, mapa = {}, i, k, a, b, c, m, n = [], chave = [];
    for (i = 0; i < V.length; i++) { a = V[i]; k = Math.round(a.x * 5000) + ',' + Math.round(a.y * 5000) + ',' + Math.round(a.z * 5000) + ',' + a.l; if (!mapa[k]) mapa[k] = [0, 0, 0]; chave.push(mapa[k]); }
    for (i = 0; i < T.length; i += 3) {
      a = V[T[i]]; b = V[T[i + 1]]; c = V[T[i + 2]];
      var ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (k = 0; k < 3; k++) { m = chave[T[i + k]]; m[0] += nx; m[1] += ny; m[2] += nz; }
    }
    for (i = 0; i < V.length; i++) { m = chave[i]; var l = Math.sqrt(m[0] * m[0] + m[1] * m[1] + m[2] * m[2]) || 1; n.push([m[0] / l, m[1] / l, m[2] / l]); }
    this.n = n;
  };
  /** Oclusão pintada na cor do vértice (sombra de contato na axila, na virilha, sob o queixo). */
  CP.ocluir = function (alcance, forca) {
    var V = this.v, T = this.t, N = this.n, o = { p: [], n: [], c: [], faces: 0 }, i, a, m, soma = V.map(function () { return [0, 0]; });
    for (i = 0; i < T.length; i++) { a = V[T[i]]; m = N[T[i]]; o.p.push(a.x, a.y, a.z); o.n.push(m[0], m[1], m[2]); o.c.push(1, 1, 1); }
    K.acabar(o, { tom: 0, oc: alcance, forca: forca });
    for (i = 0; i < T.length; i++) { m = soma[T[i]]; m[0] += o.c[i * 3]; m[1]++; }
    for (i = 0; i < V.length; i++) if (soma[i][1]) { m = soma[i][0] / soma[i][1]; V[i].c = [V[i].c[0] * m, V[i].c[1] * m, V[i].c[2] * m]; }
  };
  CP.triangulos = function () { return this.t.length / 3; };

  // O vértice visto do osso `b`: quem está inteiro no pai de `b` (peso 1 nele) é peso 0 em `b`.
  function verDe(a, b) {
    if (a.b === b) return a.w;
    if (PAI[b] === a.b && a.w > 0.999 && b !== TRONCO) return 0;
    if (PAI[b] === PAI[a.b] && a.w < 0.001) return 0;
    if (PAI[a.b] === b && a.w < 0.001) return 1;
    return -1;
  }
  /** Reparte o corpo pelas 10 partes, uma geometria com índice por parte, e reserva os lugares das peças. */
  function repartir(C, lugares) {
    var G = [], i, k, V = C.v, T = C.t, N = C.n, P, L = [];
    for (i = 0; i < 10; i++) G.push({ id: {}, p: [], n: [], c: [], o: [], f: [], t: [], q: [] });
    for (i = 0; i < T.length; i += 3) {
      var b = V[T[i]].b, melhor = b, cand = [V[T[i]].b, V[T[i + 1]].b, V[T[i + 2]].b];
      for (k = 0; k < 3; k++) if (verDe(V[T[i]], cand[k]) >= 0 && verDe(V[T[i + 1]], cand[k]) >= 0 && verDe(V[T[i + 2]], cand[k]) >= 0) { melhor = cand[k]; break; }
      P = G[melhor];
      for (k = 0; k < 3; k++) {
        var j = T[i + k], a = V[j], m = N[j], w = verDe(a, melhor), f = w < 0 ? a.b : melhor, O = ORIGEM[f];
        if (w < 0) w = a.w;
        if (P.id[j] === undefined) { P.id[j] = P.p.length / 3; P.p.push(a.x - O[0], a.y - O[1], a.z - O[2]); P.n.push(m[0], m[1], m[2]); P.c.push(a.c[0], a.c[1], a.c[2]); P.o.push(f, w); P.f.push(a.u, a.s, a.zona); P.q.push(0); }
        P.t.push(P.id[j]);
      }
    }
    (lugares || []).forEach(function (n, l) {
      P = G[l ? TRONCO : CABECA];
      for (i = 0; i < n * 3; i++) { P.t.push(P.p.length / 3); P.p.push(0, l ? 0.3 : 0.2, 0); P.n.push(0, 1, 0); P.c.push(1, 1, 1); P.o.push(l ? TRONCO : CABECA, 1); P.f.push(0, 0, 4); P.q.push((l + 1) * 1000 + i); }
    });
    for (i = 0; i < 10; i++) {
      var g = new THREE.BufferGeometry(), A = function (nome, lista, n) { g.setAttribute(nome, new THREE.Float32BufferAttribute(lista, n)); };
      P = G[i]; A('position', P.p, 3); A('normal', P.n, 3); A('color', P.c, 3); A('parte', P.o, 2); A('feitio', P.f, 3); A('peca', P.q, 1);
      g.setIndex(new THREE.Uint16BufferAttribute(P.t, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); L.push(g);
    }
    return L;
  }
  // A textura de peças: 3 linhas por variação (posição + osso e zona, normal + u, cor + v). A linha 0 é "nada".
  function gravar(lugares, listas, nivel) {
    var W = 3 * Math.max.apply(null, lugares), total = 1, linhas = {}, medidas = {}, l, i;
    for (l = 0; l < listas.length; l++) for (i in listas[l]) { linhas[i] = total++; }
    var dados = new Float32Array(W * total * 3 * 4);
    listas.forEach(function (lista, l) {
      for (var nome in lista) {
        var C = new Corpo(nivel), k, o, a, m, O, n;
        lista[nome](C); C.normais(); C.ocluir(0.05, 0.4);
        n = C.t.length; medidas[nome] = n / 3;
        if (n > lugares[l] * 3 && window.console) console.warn('[bonecos] a peça "' + nome + '" passou do lugar: ' + n / 3 + ' de ' + lugares[l]);
        for (k = 0; k < Math.min(n, lugares[l] * 3); k++) {
          a = C.v[C.t[k]]; m = C.n[C.t[k]]; O = ORIGEM[a.b]; o = (linhas[nome] * 3 * W + k) * 4;
          dados[o] = a.x - O[0]; dados[o + 1] = a.y - O[1]; dados[o + 2] = a.z - O[2]; dados[o + 3] = a.b * 2 + Math.min(1, a.w) + a.zona * 32;
          o += W * 4; dados[o] = m[0]; dados[o + 1] = m[1]; dados[o + 2] = m[2]; dados[o + 3] = a.u;
          o += W * 4; dados[o] = a.c[0]; dados[o + 1] = a.c[1]; dados[o + 2] = a.c[2]; dados[o + 3] = a.s;
        }
      }
    });
    return { largura: W, altura: total * 3, dados: dados, linhas: linhas, medidas: medidas };
  }

  // ── as medidas de um corpo ───────────────────────────────────────────────────────────────
  // T: anéis do tronco [y do quadril, z do meio, meia largura, frente, costas, quina, longe?]. O buraco do braço
  // fica entre os anéis 4 e 6. B e P: anéis do braço e da perna [inclinação°, x, y, raio, raio em z, z, filho 0/1, peso, longe?].
  var MEDIDAS = {
    T: [[-0.045, 0.002, 0.15, 0.104, 0.118, 2.3, 1], [0.05, 0, 0.147, 0.102, 0.104, 2.3], [0.145, 0.002, 0.137, 0.1, 0.088, 2.3, 1], [0.26, 0.003, 0.15, 0.113, 0.096, 2.4],
      [0.35, 0.001, 0.158, 0.118, 0.106, 2.4, 1], [0.445, -0.005, 0.162, 0.105, 0.11, 2.4], [0.53, -0.016, 0.15, 0.078, 0.088, 2.2, 1], [0.598, -0.022, 0.08, 0.064, 0.064, 2, 1]],
    B: [[32, 0.181, -0.048, 0.073, 0.072, -0.006, 0, 0.35], [64, 0.199, -0.082, 0.067, 0.068, -0.002, 0, 0.82, 1], [88, 0.202, -0.15, 0.054, 0.059, 0, 0, 1],
      [90, 0.202, -0.252, 0.046, 0.05, -0.001, 1, 0.14], [90, 0.2, -0.29, 0.046, 0.05, -0.004, 1, 0.5, 1], [90, 0.2, -0.328, 0.046, 0.05, -0.002, 1, 0.86], [90, 0.2, -0.43, 0.04, 0.044, 0, 1, 1], [90, 0.2, -0.532, 0.028, 0.034, 0, 1, 1, 1]],
    P: [[90, 0.094, -0.115, 0.084, 0.098, -0.002, 0, 0.6], [90, 0.096, -0.21, 0.077, 0.089, 0.002, 0, 1, 1], [90, 0.095, -0.35, 0.062, 0.07, 0.004, 0, 1], [90, 0.095, -0.395, 0.058, 0.067, 0.007, 1, 0.18],
      [90, 0.095, -0.43, 0.057, 0.066, 0.009, 1, 0.5, 1], [90, 0.095, -0.468, 0.055, 0.063, 0.005, 1, 0.84], [90, 0.095, -0.56, 0.056, 0.063, -0.01, 1, 1], [90, 0.095, -0.7, 0.045, 0.049, -0.012, 1, 1], [90, 0.095, -0.79, 0.038, 0.044, -0.012, 1, 1, 1]],
    virilha: -0.1, pe: 1,
  };
  function quinar(v, e) { return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), e); }
  /** Ponto da pele do tronco: `a` = ângulo a partir da frente (+Z), para +X; y a partir do quadril; `sobra` = quanto sai da pele. */
  function noTronco(M, a, y, sobra) {
    var T = M.T, i = 0; while (i < T.length - 2 && T[i + 1][0] < y) i++;
    var A = T[i], B = T[i + 1], t = Math.max(0, Math.min(1, (y - A[0]) / (B[0] - A[0]))), c = Math.cos(a), s = Math.sin(a), e = 2 / (A[5] + (B[5] - A[5]) * t), k = sobra || 0;
    var rz = c >= 0 ? A[3] + (B[3] - A[3]) * t : A[4] + (B[4] - A[4]) * t;
    return [quinar(s, e) * (A[2] + (B[2] - A[2]) * t + k), Q + y, A[1] + (B[1] - A[1]) * t + quinar(c, e) * (rz + k)];
  }
  /** O mesmo pelo x (na frente, ou nas costas com `tras`): o que é costurado na roupa sai daqui. */
  function noPeito(M, x, y, sobra, tras) {
    var a = 0, b = Math.PI / 2, i, p, m, s = x < 0 ? -1 : 1;
    for (i = 0; i < 14; i++) { m = (a + b) / 2; p = noTronco(M, m, y, sobra); if (p[0] < x * s) a = m; else b = m; }
    p = noTronco(M, tras ? Math.PI - a : a, y, sobra); p[0] *= s; return p;
  }
  function doAnel(A, s, k, n) {                                        // ponto k de n de um anel de membro
    var f = k * 2 * Math.PI / n, t = A[0] * RAD, c = Math.cos(f) * A[3];
    return [s * (A[1] + c * Math.sin(t)), c * Math.cos(t) + A[2], A[5] + Math.sin(f) * A[4]];
  }

  /**
   * Tronco, braços e pernas numa malha só, com os índices de cada anel em C.aneis. O tronco tem 12 lados (8 de longe) e
   * dois buracos de 8 (6) vértices onde os braços nascem; a barra dele se reparte nas duas pernas pela virilha.
   * `vestido`: a barra da jaqueta e o cano da bota cobrem o quadril e a canela, que não são desenhados.
   */
  function corpo(C, M, vestido) {
    var longe = C.nivel > 0, L = longe ? 8 : 12, T = M.T.filter(function (a) { return !longe || a[6]; }), N = longe ? 6 : 8, i, k, s, R = [], a0 = longe ? 2 : 4, a1 = longe ? 3 : 6, r, F, ant, A, p, cor = null;
    for (i = 0; i < T.length; i++) {
      p = []; for (k = 0; k < L; k++) p.push(noTronco(M, k * 2 * Math.PI / L, T[i][0]));
      R.push(C.anel(p, TRONCO, 1, 1, cor, false, 2 * VOLTA));
      if (i > (vestido ? 1 : 0)) (function (i) {
        var q = L / 4, dentro = i > a0 && i <= a1;
        C.tecer(R[i - 1], R[i], null, dentro ? function (k) { return k === q - 1 || k === q || k === 3 * q - 1 || k === 3 * q; } : null);
      })(i);
    }
    C.aneis = { tronco: R, bracos: [], pernas: [] };
    // braços: o anel 0 é a beira do buraco, do alto do ombro para a frente
    for (s = 1; s >= -1; s -= 2) {
      var q = L / 4, V = function (dk, linha) { return R[linha][((s > 0 ? q + dk : 3 * q - dk) + L) % L]; }, B = longe ? [V(0, a1), V(-1, a1), V(-1, a0), V(0, a0), V(1, a0), V(1, a1)]
        : [V(0, a1), V(-1, a1), V(-1, a0 + 1), V(-1, a0), V(0, a0), V(1, a0), V(1, a0 + 1), V(1, a1)], f0 = s > 0 ? 2 : 3, lista = M.B.filter(function (a) { return !longe || a[8]; });
      ant = []; r = lista[0];
      for (k = 0; k <= N; k++) { var v = C.v[B[k % N]]; ant.push(C.copia(B[k % N], 2, k / N * VOLTA, v.y)); }
      C.aneis.bracos.push([ant]);
      for (i = 0; i < lista.length; i++) {
        r = lista[i]; p = []; for (k = 0; k < N; k++) { A = doAnel(r, s, k, N); A[1] += OY; p.push(A); }
        A = C.anel(p, r[6] ? f0 + 4 : f0, r[7], 2, cor, false, VOLTA); C.tecer(ant, A); C.aneis.bracos[C.aneis.bracos.length - 1].push(A); ant = A;
      }
      // pernas: meia barra do tronco e a virilha
      F = s > 0 ? 4 : 5; B = []; var meia = L / 2;
      for (k = 0; k <= meia; k++) B.push(R[0][s > 0 ? k : (L - k) % L]);
      var vi = C.ponto(0, Q + M.virilha, 0.004, TRONCO, 1, 3, 0, Q + M.virilha, cor), ordem = [];
      for (k = q; k >= 0; k--) ordem.push(B[k]); ordem.push(vi); for (k = meia; k > q; k--) ordem.push(B[k]);
      ant = []; for (k = 0; k <= N; k++) { v = C.v[ordem[k % N]]; ant.push(C.copia(ordem[k % N], 3, k / N * VOLTA, v.y)); }
      lista = M.P.filter(function (a) { return !longe || a[8]; }); C.aneis.pernas.push([ant]);
      for (i = 0; i < lista.length; i++) {
        r = lista[i]; p = []; for (k = 0; k < N; k++) { A = doAnel(r, s, k, N); A[1] += Q; p.push(A); }
        A = C.anel(p, r[6] ? F + 4 : F, r[7], 3, cor, false, VOLTA); if (!vestido || i < lista.length - 1) C.tecer(ant, A); C.aneis.pernas[C.aneis.pernas.length - 1].push(A); ant = A;
      }
    }
  }
  // Pé (ou sapato): do tornozelo ao contorno da sola. Zona 8.
  function pe(C, s, larg, comp, alto) {
    var lado = s > 0 ? 0 : 1, ant = C.aneis.pernas[lado], F = s > 0 ? 8 : 9, N = C.nivel ? 6 : 8, k, p, q, A, B, x0 = s * BONECO.quadrilX, topo = [], base = [];
    ant = ant[ant.length - 1];
    var L = []; for (k = 0; k <= N; k++) L.push(C.copia(ant[k], 8));
    for (k = 0; k < N; k++) {
      var f = k * 2 * Math.PI / N, c = Math.cos(f), z = Math.sin(f), frente = z > 0 ? z : 0;
      // de fora para a frente: o bico é largo e puxa para dentro
      p = s * c * (0.041 + 0.012 * frente) * larg - s * 0.006 * frente; q = z > 0 ? 0.03 + z * 0.125 * comp : 0.0 + z * 0.078;
      topo.push([x0 + p * 0.97, (z > 0.9 ? 0.035 : z > 0.3 ? 0.056 : 0.05) * alto, q - (z > 0.9 ? 0.006 : 0)]); base.push([x0 + p * 1.06, 0.002, q * 1.04]);
    }
    if (C.nivel) { A = C.anel(base, F, 1, 8, null); C.tecer(L, A); return; }
    // o peito do pé: sem ele o sapato era uma cunha
    for (k = 0, p = []; k < N; k++) { var t = topo[k], v = C.v[L[k]], sf = Math.sin(k * 2 * Math.PI / N), g = sf > 0.3 ? 0.52 : 0.4; p.push([v.x + (t[0] - v.x) * 0.8, v.y + (t[1] - v.y) * (sf > 0.3 ? 0.42 : 0.5), v.z + (t[2] - v.z) * g]); }
    A = C.anel(p, F, 1, 8, null); C.tecer(L, A); L = A;
    A = C.anel(topo, F, 1, 8, null); C.tecer(L, A); C.liso++;
    A = C.anel(topo, F, 1, 8, [0.72, 0.7, 0.68]); B = C.anel(base, F, 1, 8, [0.45, 0.44, 0.43]); C.tecer(A, B); C.liso++;
    A = C.anel(base, F, 1, 8, [0.4, 0.4, 0.4]); C.tampar(A, [0, -1, 0]); C.liso++;
  }
  /**
   * Casca por cima de um membro (cano da bota, joelheira, punho): copia os pontos dos anéis dados, colunas de c0 a c1, e
   * os afasta `sobra` do eixo. Usa os mesmos ossos, então dobra junto. cortes = [[anel de cima, anel de baixo, t], ...].
   */
  function casca(C, aneis, cortes, c0, c1, sobra, zona, cor, beira) {
    var ant = null, i, k, n = aneis[0].length - 1, V = C.v, P = [], A, B;
    cortes.forEach(function (q, i) {
      A = aneis[q[0]]; B = aneis[q[1]]; var L = [], cx = 0, cz = 0, t = q[2], e = q[3] === undefined ? sobra : q[3];
      for (k = 0; k < n; k++) { cx += (V[A[k]].x * (1 - t) + V[B[k]].x * t) / n; cz += (V[A[k]].z * (1 - t) + V[B[k]].z * t) / n; }
      for (k = c0; k <= c1; k++) {
        var a = V[A[(k + n) % n]], b = V[B[(k + n) % n]], x = a.x * (1 - t) + b.x * t, y = a.y * (1 - t) + b.y * t, z = a.z * (1 - t) + b.z * t, l = Math.sqrt((x - cx) * (x - cx) + (z - cz) * (z - cz)) || 1;
        // o osso: se os dois anéis olham filhos diferentes, vale o de baixo (o de cima é peso 0 nele)
        var f = b.b, w = b.b === a.b ? a.w * (1 - t) + b.w * t : (PAI[b.b] === a.b ? b.w * t : b.w);
        L.push(C.ponto(x + (x - cx) / l * e, y, z + (z - cz) / l * e, f, w, zona, (k - c0) / n * 0.4, y, cor));
      }
      P.push(L);
    });
    for (i = 1; i < P.length; i++) C.tecer(P[i - 1], P[i], c1 - c0 < n ? [0, 0, 1] : null);
    if (beira) { // borda que volta para a pele: a casca tem espessura
      [0, P.length - 1].forEach(function (q) {
        if (q === 0 && !(beira & 1) || q && !(beira & 2)) return;
        A = aneis[cortes[q][0]]; B = aneis[cortes[q][1]]; C.liso++;
        var L = [], M = [], t = cortes[q][2];
        for (k = c0; k <= c1; k++) { var a = V[A[(k + n) % n]], b = V[B[(k + n) % n]], o = V[P[q][k - c0]]; L.push(C.ponto(o.x, o.y, o.z, o.b, o.w, zona, o.u, o.s, cor)); M.push(C.ponto(a.x * (1 - t) + b.x * t, a.y * (1 - t) + b.y * t, a.z * (1 - t) + b.z * t, o.b, o.w, zona, o.u, o.s + 0.01, cor)); }
        C.tecer(L, M, [0, q ? -1 : 1, 0]); C.liso++;
      });
    }
    return P;
  }

  // ── cabeça ───────────────────────────────────────────────────────────────────────────────
  // O ROSTO DE PERTO É ESCULPIDO: a cabeça básica (H) mais uma soma de montes e covas [x, y, largura, altura, quanto sai],
  // repetidos dos dois lados quando x > 0. A mesma conta dá a malha e a sombra da pintura (38: `rostos`).
  var ROSTO = [
    [0.031, 0.2075, 0.0165, 0.0125, -0.0085], [0.0315, 0.2055, 0.0095, 0.0075, 0.0046], [0.03, 0.233, 0.021, 0.0075, 0.004], [0, 0.236, 0.013, 0.009, 0.002],
    [0.05, 0.179, 0.016, 0.012, 0.0045], [0.047, 0.143, 0.015, 0.018, -0.0042], [0, 0.134, 0.026, 0.016, 0.0065], [0, 0.1398, 0.014, 0.0032, 0.0034], [0, 0.1262, 0.0135, 0.0036, 0.004],
    [0, 0.1328, 0.021, 0.0016, -0.0036], [0, 0.1145, 0.018, 0.0045, -0.0034], [0, 0.096, 0.016, 0.011, 0.007], [0, 0.149, 0.0032, 0.006, -0.0016], [0.0118, 0.1625, 0.0042, 0.0048, 0.0062], [0, 0.29, 0.05, 0.03, 0.003]];
  function nariz(x, y, q) {                                               // dorso que cresce até a ponta; por baixo dela, volta de uma vez
    var t = (0.224 - y) / 0.057, h, w;
    if (y > 0.24 || y < 0.153) return 0;
    h = t < 0 ? 0.004 * (1 + t * 3.5) : t < 1 ? 0.004 + 0.0205 * Math.pow(t, 1.15) : 0.0245 * Math.max(0, (y - 0.153) / 0.014);
    w = 0.0068 + 0.0042 * Math.max(0, Math.min(1, t)); return Math.max(0, h) * Math.exp(-x * x / (w * w)) * (q || 1);
  }
  function esculpir(E, x, y) {
    var i, e, a, b, z = nariz(x, y, E.nariz); x = Math.abs(x);
    for (i = 0; i < E.length; i++) { e = E[i]; a = (x - e[0]) / e[2]; b = (y - e[1]) / e[3]; a = a * a + b * b; if (a < 9) z += e[4] * Math.exp(-a); }
    return z;
  }
  // Anéis do pescoço ao alto da testa: [y na frente, y atrás, z do meio, meia largura, frente, costas, peso, longe?].
  // `relevo(i, graus)` devolve quanto o ponto sai (ou entra) na direção de z: nariz, órbitas, lábios, maçãs.
  var CABECA_J = {
    H: [[-0.075, -0.075, -0.02, 0.062, 0.05, 0.05, 0, 1], [0.02, 0.0, -0.018, 0.053, 0.048, 0.056, 0.5], [0.08, 0.07, -0.004, 0.045, 0.055, 0.066, 1], [0.0845, 0.105, 0.004, 0.051, 0.085, 0.08, 1, 1],
      [0.126, 0.135, 0.002, 0.0655, 0.092, 0.092, 1], [0.158, 0.16, 0, 0.0725, 0.0925, 0.1, 1, 1], [0.19, 0.19, -0.002, 0.077, 0.093, 0.104, 1], [0.216, 0.216, -0.004, 0.078, 0.094, 0.106, 1, 1],
      [0.242, 0.242, -0.006, 0.0785, 0.0985, 0.107, 1], [0.292, 0.29, -0.01, 0.0755, 0.092, 0.1, 1, 1], [0.337, 0.333, -0.016, 0.053, 0.056, 0.066, 1, 1]],
    topo: [0.354, -0.018],
    relevo: { '5,0': 0.021, '6,0': 0.012, '7,0': 0.006, '7,17': -0.008, '7,34': -0.008, '4,0': 0.003, '6,34': 0.003, '3,0': 0.004, '3,17': 0.002 },
    rosto: ROSTO,
  };
  var COLUNAS = [[0, 17, 34, 58, 92, 135, 180, 225, 268, 302, 326, 343], [0, 34, 92, 145, 180, 215, 268, 326]];
  var COLC = [0, 17, 34, 54, 75, 98, 122, 150, 180, 210, 238, 262, 285, 306, 326, 343];
  /** Ponto da cabeça no ângulo `g` (graus, 0 = nariz, + para +X) e altura y; `sobra` = quanto sai da pele. */
  function naCabeca(M, g, y, sobra) {
    var a = g * RAD, c = Math.cos(a), s = Math.sin(a), H = M.H, i = 2, tr = (1 - c) / 2, k = sobra || 0;
    function yde(i) { return H[i][0] + (H[i][1] - H[i][0]) * tr; }
    while (i < H.length - 2 && yde(i + 1) < y) i++;
    var A = H[i], B = H[i + 1], y0 = yde(i), t = Math.max(-0.4, Math.min(1, (y - y0) / (yde(i + 1) - y0))), m = function (q) { return A[q] + (B[q] - A[q]) * t; };
    if (y > H[8][0]) { // do alto da testa para cima o crânio é uma cúpula, e não um cone
      A = H[8]; t = Math.min(1, (y - A[0]) / (M.topo[0] - A[0])); var f = Math.sqrt(Math.max(0, 1 - Math.pow(t, 3.2))), w = k * Math.sqrt(f);
      return [s * (A[3] * f + w), NY + y + k * t * t * t, A[2] + (M.topo[1] - A[2]) * t * t + c * ((c > 0 ? A[4] : A[5]) * f + w)];
    }
    return [s * (m(3) + k), NY + y, m(2) + c * ((c > 0 ? m(4) : m(5)) + k)];
  }
  // Colunas (graus) e alturas do rosto. Do lado e atrás (de `TRAS` em diante) só as alturas marcadas têm ponto novo.
  var COLF = [0, 8, 15, 24, 36, 52, 72, 92, 113, 135, 157, 180, 203, 225, 247, 268, 288, 308, 324, 336, 345, 352], TRAS = [8, 15];
  var ALTURAS = [[0.097], [0.1145, 1], [0.1262], [0.1328], [0.1398], [0.15], [0.158, 1], [0.1665], [0.185], [0.2055, 1], [0.221], [0.234], [0.256, 1], [0.284, 1], [0.312, 1], [0.334, 1], [0.348, 1]];
  // o sobrevivente anda sempre de cabelo ou de capacete: o crânio dele fica escondido e pode ser mais simples
  var COLF_J = COLF.filter(function (g) { return g !== 113 && g !== 157 && g !== 203 && g !== 247; }), ALTURAS_J = ALTURAS.slice(0, 13).concat([[0.292, 1], [0.337, 1]]);
  function cabeca(C, M) {
    var leve = M === CABECA_J, tras = leve ? [8, 11] : TRAS, longe = C.nivel > 0, col = longe ? COLUNAS[1] : leve ? COLF_J : COLF, n = col.length, i, k, ant = null, A, p, a;
    for (i = 0; i < (longe ? M.H.length : 4); i++) {
      var h = M.H[i]; if (longe && !h[7]) continue;
      p = [];
      for (k = 0; k < n; k++) {
        var g = col[k], c = Math.cos(g * RAD), s = Math.sin(g * RAD), y = h[0] + (h[1] - h[0]) * (1 - c) / 2, e = M.relevo[i + ',' + (g > 180 ? 360 - g : g)] || 0;
        if (longe && (g === 34 || g === 326)) e = 0;
        p.push([s * h[3], NY + y, h[2] + c * (c > 0 ? h[4] : h[5]) + e]);
      }
      A = C.anel(p, CABECA, h[6], 0, M.cor);
      if (ant) C.tecer(ant, A); ant = A;
    }
    if (!longe) (leve ? ALTURAS_J : ALTURAS).forEach(function (q) {
      p = col.map(function (g) { var P = naCabeca(M, g, q[0], 0); if (P[2] > 0) P[2] += esculpir(M.rosto, P[0], q[0]) * Math.min(1, P[2] / 0.03); return P; });
      A = C.anel(p, CABECA, 1, 0, M.cor);
      if (!q[1]) for (k = tras[0]; k <= tras[1] - 1; k++) A[k] = ant[k];
      C.tecer(ant, A); ant = A;
    });
    C.ponta(ant, 0, NY + M.topo[0], M.topo[1], CABECA, 1, [0, 1, 0]);
    // rosto: as faces da frente leem a pintura do rosto, posta de frente em (x, y)
    var T = C.t, V = C.v, mapa = {};
    for (i = 0; i < T.length; i += 3) {
      if (V[T[i]].b !== CABECA || V[T[i]].zona !== 0) continue;
      var f = 0; for (k = 0; k < 3; k++) { a = V[T[i + k]]; if (a.w > 0.6 && a.z > -0.012) f++; }
      if (f < 3) continue;
      for (k = 0; k < 3; k++) { var j = T[i + k]; if (mapa[j] === undefined) { mapa[j] = C.copia(j, 7, (V[j].x < 0 ? -1 : 1) * Math.min(0.099, Math.abs(V[j].x) + Math.max(0, 0.055 - V[j].z) * 0.4), V[j].y - NY); V[mapa[j]].c = BRANCO; } T[i + k] = mapa[j]; }
    }
    if (longe) return;
    C.liso++;
    for (var l = -1; l <= 1; l += 2) {                                  // orelhas: concha com volta por trás
      var o = [[0.076, 0.179, 0.005], [0.082, 0.1745, -0.004], [0.089, 0.182, -0.015], [0.0945, 0.202, -0.024], [0.0955, 0.222, -0.026], [0.092, 0.2375, -0.02], [0.084, 0.243, -0.007], [0.078, 0.232, 0.006]], NO = o.length, O = [], D = [];
      for (k = 0; k < NO; k++) { O.push(C.ponto(l * o[k][0], NY + o[k][1], o[k][2], CABECA, 1, 0, o[k][2], o[k][1], M.cor)); D.push(C.ponto(l * (o[k][0] - (k > 0 && k < NO - 1 ? 0.012 : 0)), NY + o[k][1], o[k][2] - 0.006, CABECA, 1, 0, o[k][2], o[k][1], M.cor)); }
      var meio = C.ponto(l * 0.082, NY + 0.21, -0.008, CABECA, 1, 0, 0, 0.2, [M.cor[0] * 0.5, M.cor[1] * 0.45, M.cor[2] * 0.42]);
      for (k = 0; k < NO - 1; k++) if (l > 0) C.tri(meio, O[k], O[k + 1]); else C.tri(meio, O[k + 1], O[k]);
      C.liso++; C.tecer(O, D, [l * 0.3, 0, -1], function (k) { return k > NO - 3 || k < 1; }); C.liso++;
    }
  }
  /** Altura da raiz do cabelo no ângulo `g`, por uma linha quebrada [[graus, y], ...] de 0 a 180, igual dos dois lados. */
  function raizEm(L, g) { var a = g > 180 ? 360 - g : g, i = 1; while (i < L.length - 1 && L[i][0] < a) i++; return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * Math.max(0, Math.min(1, (a - L[i - 1][0]) / (L[i][0] - L[i - 1][0]))); }
  /** Calota de cabelo (ou de pano): `linha(g)` = altura da raiz em cada ângulo. Sai `sobra` da pele e acompanha o crânio: com uma
   *  faixa reta da nuca ao alto, a cabeça furava o cabelo por trás. */
  function calota(C, M, linha, sobra, zona, cor, corBaixo, meio) {
    var longe = C.nivel > 0, col = longe ? COLUNAS[1] : COLC, F = longe ? [0, 0.5, 1] : [0, 0.2, 0.56, 1], ALTO = longe ? [0.337] : [0.326, 0.345], ant = null, A, m = meio || 0.3;
    function anel(yde, k, c) { A = C.anel(col.map(function (g) { return naCabeca(M, g, yde(g), sobra * k); }), CABECA, 1, zona, c, false, 0.55); if (ant) C.tecer(ant, A); ant = A; }
    F.forEach(function (f, i) { anel(function (g) { var y = linha(g); return y + (Math.max(m, y + (longe ? 0 : 0.03)) - y) * f; }, i ? (i === 1 ? 1 : 1.15) : zona === 6 ? 0.3 : 0.8, i || !corBaixo ? cor : corBaixo); });
    ALTO.forEach(function (y) { anel(function () { return y; }, 1.1, cor); });
    C.ponta(ant, 0, NY + M.topo[0] + sobra, M.topo[1], CABECA, 1, [0, 1, 0]);
  }
  /**
   * Mecha molhada: tira colada à cabeça, com a crista no meio e a ponta fina. pts = [ângulo°, y, sobra]; abaixo do
   * queixo ela pende (o ponto usa o corpo do último ângulo). `larg` = meia largura na raiz, em metros.
   */
  function mecha(C, M, pts, larg, cor, simples) {
    var P = pts.map(function (p) { return p.length > 3 ? [p[3], NY + p[1], p[4], p[5]] : naCabeca(M, p[0], p[1], p[2]).concat(1); }), i, A = [], B = [], D = [], n = P.length, u = acaso(pts[0][0]) * 0.3, s = 0;
    for (i = 0; i < n; i++) {
      var a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], g = Math.atan2(P[i][0], P[i][2] + 0.012) * (pts[i].length > 3 && P[i][2] > -0.05 ? 0.55 : 1), nx = Math.sin(g), nz = Math.cos(g), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      var lx = dy * nz, ly = dz * nx - dx * nz, lz = -dy * nx, l = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1, w = i === n - 1 ? 0 : larg * (i ? 1 - 0.3 * i / (n - 1) : pts[0][2] < 0.004 ? 0.3 : 0.6) * (0.8 + 0.4 * acaso(i + pts[0][1] * 99));
      lx *= w / l; ly *= w / l; lz *= w / l; if (i) s += Math.sqrt(dx * dx + dy * dy + dz * dz) / 2;
      A.push(C.ponto(P[i][0] - lx, P[i][1] - ly, P[i][2] - lz, CABECA, P[i][3], 6, u, s, cor)); D.push(C.ponto(P[i][0] + lx, P[i][1] + ly, P[i][2] + lz, CABECA, P[i][3], 6, u + 2 * w, s, cor));
      B.push(C.ponto(P[i][0] + nx * w * 0.42, P[i][1], P[i][2] + nz * w * 0.42, CABECA, P[i][3], 6, u + w, s, cor));
    }
    var F = [P[0][0] * 4, 0, P[0][2] * 4 + 0.05];
    if (simples) C.tecer(A, D, F); else { C.tecer(A, B, F); C.tecer(B, D, F); }
  }

  // ── o sobrevivente ───────────────────────────────────────────────────────────────────────
  var J = rgb(TOM.jaqueta), JE = rgb(TOM.jaquetaEscura), PELE = rgb(TOM.pele), ALCA = rgb(TOM.alca), LONA = rgb(TOM.lona), LONAE = rgb(TOM.lonaEscura), LUGARES_J = [276, 96, 100], CAPA = rgb(0xd2ae45);
  CABECA_J.cor = PELE;
  function deNo(C, M, pts, zona, cor, sobra, tras) {                     // face costurada no peito ou nas costas: 4 pontos [x, y]
    var I = pts.map(function (p, i) { var q = noPeito(M, p[0], p[1], p[2] === undefined ? sobra : p[2], tras); return C.ponto(q[0], q[1], q[2], TRONCO, 1, zona, p[0], p[1], cor); });
    C.tecer([I[0], I[1]], [I[3], I[2]], [0, 0, tras ? -1 : 1]);
  }
  // Mão fechada em volta do cabo da arma: o eixo do que se segura passa em (0, −0,33, 0,012) do antebraço, ao longo de Z.
  function mao(C, s) {
    var lado = s > 0 ? 0 : 1, R = C.aneis.bracos[lado], A = R[R.length - 1], F = s > 0 ? 6 : 7, X = ORIGEM[F][0], Y = ORIGEM[F][1], k, i, cor = PELE, N = 8, p, ant, L = [];
    function P(x, y, z) { return [X + s * x, Y + y, z]; }
    for (k = 0; k <= N; k++) { i = C.copia(A[k], 0); C.v[i].c = cor; L.push(i); }
    ant = L;
    [[-0.268, 0.004, 0.002, 0.022, 0.038], [-0.318, 0.016, 0.006, 0.0165, 0.045]].forEach(function (a) {   // dorso e palma
      p = []; for (k = 0; k < N; k++) { var f = k * Math.PI / 4; p.push(P(a[1] + quinar(Math.cos(f), 0.8) * a[3], a[0], a[2] + quinar(Math.sin(f), 0.8) * a[4])); }
      p = C.anel(p, F, 1, 0, cor); C.tecer(ant, p); ant = p;
    });
    C.tampar(ant, [0, -1, 0]);
    // os dedos (o mínimo e o anelar juntos) dão a volta no cabo e o polegar por cima deles
    for (i = 0; i < 3; i++) {
      var z = 0.042 - i * 0.033, r = 0.0165, d = i === 0 ? 0.004 : 0;
      C.dedo([P(0.017, -0.312, z).concat(r), P(0.012, -0.358 - d, z).concat(r * 1.05), P(-0.026, -0.342, z).concat(r * 0.75)], F, 0, i & 1 ? cor : [cor[0] * 0.94, cor[1] * 0.92, cor[2] * 0.9], 3);
    }
    C.dedo([P(0.004, -0.272, 0.03).concat(0.0165), P(-0.014, -0.305, 0.05).concat(0.0135), P(-0.028, -0.338, 0.04).concat(0.009)], F, 0, cor, 3);
  }
  function sobrevivente() {
    var C = new Corpo(0), M = MEDIDAS, s, i, k, R;
    corpo(C, M, true);
    C.liso++; pe(C, 1, 1.12, 1.03, 1.18); pe(C, -1, 1.12, 1.03, 1.18);
    C.liso++; mao(C, 1); mao(C, -1); C.liso++;
    cabeca(C, CABECA_J); C.liso++;
    // barra da jaqueta: folga em volta do quadril, sem face por dentro
    var a, b, L = 12;
    a = []; b = [];
    for (k = 0; k < L; k++) { a.push(noTronco(M, k * Math.PI / 6, 0.06, 0.003)); b.push(noTronco(M, k * Math.PI / 6, -0.045, 0.025)); b[k][1] -= 0.034; }
    a = C.anel(a, TRONCO, 1, 4, J); b = C.anel(b, TRONCO, 1, 4, J); C.tecer(a, b); C.liso++;
    // gola em pé, aberta na frente, com a dobra para fora
    var G = [[], [], []], g;
    for (k = 0; k <= 10; k++) {
      g = (24 + k * 31.2) * RAD; var fr = Math.max(0, Math.cos(g));
      G[0].push([Math.sin(g) * 0.086, NY + 0.004 - 0.022 * fr, -0.02 + Math.cos(g) * 0.076]); G[1].push([Math.sin(g) * 0.083, NY + 0.066 - 0.016 * fr, -0.02 + Math.cos(g) * 0.076]); G[2].push([Math.sin(g) * 0.071, NY + 0.062 - 0.016 * fr, -0.02 + Math.cos(g) * 0.063]);
    }
    a = C.anel(G[0], TRONCO, 1, 4, JE, true); b = C.anel(G[1], TRONCO, 1, 4, JE, true); C.tecer(a, b); C.liso++;
    a = C.anel(G[1], TRONCO, 1, 4, rgb(TOM.gola), true); b = C.anel(G[2], TRONCO, 1, 4, rgb(TOM.gola), true); C.tecer(a, b, [0, 1, 0]);
    a = b; b = C.anel(G[0].map(function (p) { return [p[0] * 0.8, p[1] - 0.01, -0.02 + (p[2] + 0.02) * 0.8]; }), TRONCO, 1, 4, rgb(TOM.gola), true); C.tecer(a, b, [0, 0.4, 1]); C.liso++;
    // camiseta no decote e o zíper com o puxador
    deNo(C, M, [[-0.034, 0.585, 0.004], [0.034, 0.585, 0.004], [0.006, 0.478, 0.0045], [-0.006, 0.478, 0.0045]], 4, rgb(TOM.camisa), 0.004);
    for (i = 0; i < 3; i++) { var y0 = [-0.05, 0.145, 0.35][i], y1 = [0.145, 0.35, 0.49][i]; deNo(C, M, [[-0.0065, y0], [0.0065, y0], [0.0065, y1], [-0.0065, y1]], 5, rgb(0x8d8f8c), i ? 0.0045 : 0.011); }
    for (s = -1; s <= 1; s += 2) {
      // bolso do peito com aba e bolso de baixo na diagonal
      deNo(C, M, [[s * 0.036, 0.285], [s * 0.098, 0.285], [s * 0.1, 0.335], [s * 0.036, 0.335]], 4, [J[0] * 0.92, J[1] * 0.92, J[2] * 0.92], 0.0055);
      deNo(C, M, [[s * 0.034, 0.327], [s * 0.102, 0.327], [s * 0.103, 0.355], [s * 0.034, 0.355]], 4, JE, 0.01);
      deNo(C, M, [[s * 0.05, 0.03, 0.012], [s * 0.062, 0.025, 0.012], [s * 0.1, 0.105, 0.009], [s * 0.088, 0.11, 0.009]], 4, JE, 0.008);
      // alça da mochila: do alto das costas, por cima do ombro, até a lateral
      var S = [[0.088, 0.44, 1], [0.092, 0.548, 1], [0.094, 0.553, 0], [0.098, 0.45, 0], [0.1, 0.32, 0], [0.128, 0.2, 0]].map(function (p) { var q = noPeito(M, s * p[0], p[1], 0.009, p[2] === 1); return q; });
      C.fita(S, 0.0195, [1, 0, 0], TRONCO, 1, 4, ALCA, [0, 0.8, 0.6]);
      deNo(C, M, [[s * 0.082, 0.345, 0.012], [s * 0.118, 0.345, 0.012], [s * 0.118, 0.367, 0.012], [s * 0.082, 0.367, 0.012]], 5, rgb(0x565a58), 0.013);
      R = C.aneis.bracos[s > 0 ? 0 : 1]; C.liso++;
      casca(C, R, [[7, 8, 0.5], [7, 8, 0.72, 0.0065], [7, 8, 0.98, 0.0055]].slice(1), 0, 8, 0.006, 4, JE, 2); C.liso++;   // punho da jaqueta
      R = C.aneis.pernas[s > 0 ? 0 : 1];
      casca(C, R, [[3, 3, 0], [4, 4, 0], [5, 5, 0], [6, 6, 0], [6, 7, 0.4]], 1, 3, 0.006, 4, rgb(0x6b5f49)); C.liso++;  // joelheira de lona
      casca(C, R, [[7, 8, 0.12], [8, 8, 0], [9, 9, 0]], 0, 8, 0.0085, 5, rgb(TOM.bota), 1);   // cano da bota
      for (i = 0; i < 3; i++) {                                         // cadarço cruzado
        var y = 0.098 + i * 0.034, zf = 0.052 - i * 0.0005 + (i === 0 ? 0.006 : 0), x = ORIGEM[s > 0 ? 8 : 9][0], o = [[x - 0.018, y, zf - 0.006], [x + 0.018, y + (i & 1 ? 0.012 : -0.012), zf - 0.006]];
        C.fita([o[0], [x, y, zf], o[1]], 0.0028, [0, 1, 0], s > 0 ? 8 : 9, 1, 5, rgb(0xb09c74), [0, 0, 1]);
      }
      C.liso++;
    }
    C.normais(); C.ocluir(0.12, 0.55);
    return C;
  }
  // cinza de vértice × base da roupa: a jaqueta das zonas 1 e 2 e a calça da 3 vêm de `base`
  var FRANJA = [[0, 0.288], [17, 0.286], [34, 0.274], [54, 0.252], [70, 0.226], [80, 0.192], [90, 0.196], [98, 0.215], [106, 0.17], [122, 0.128], [150, 0.1], [180, 0.092]];
  function franja(g) { return raizEm(FRANJA, g); }
  var CAB = [0.95, 0.95, 0.95], CABE = [0.62, 0.62, 0.62];
  function capaceteDeObra(C, M, casco, aba, faixa) {
    var col = C.nivel ? COLUNAS[1] : COLC, L = C.nivel ? [[0.258, 0.017], [0.315, 0.024], [0.362, 0.012]] : [[0.258, 0.017], [0.29, 0.0225], [0.325, 0.025], [0.349, 0.026], [0.366, 0.012]], U = L.length - 1, ant = null, A, B, a, b, k;
    L.forEach(function (q, i) { a = col.map(function (g) { var p = naCabeca(M, g, Math.min(q[0], 0.337), q[1]); p[1] = NY + q[0] + (i === U ? 0.01 : 0); if (i === U) { p[0] *= 0.62; p[2] = -0.012 + (p[2] + 0.012) * 0.62; } return p; }); A = C.anel(a, CABECA, 1, 5, casco); if (ant) C.tecer(ant, A); ant = A; });
    C.tampar(ant, [0, 1, 0]); C.liso++;
    a = []; b = []; for (k = 0; k < col.length; k++) { var c = Math.cos(col[k] * RAD); a.push(naCabeca(M, col[k], 0.262, 0.016)); b.push(naCabeca(M, col[k], 0.255 - 0.012 * Math.max(0, c), 0.03 + 0.045 * Math.max(0, c))); }
    A = C.anel(a, CABECA, 1, 5, aba); B = C.anel(b, CABECA, 1, 5, aba); C.tecer(A, B, [0, 1, 0]);
    if (!C.nivel && !faixa) { C.liso++; A = C.anel(a, CABECA, 1, 5, [aba[0] * 0.4, aba[1] * 0.4, aba[2] * 0.4]); B = C.anel(b, CABECA, 1, 5, [aba[0] * 0.4, aba[1] * 0.4, aba[2] * 0.4]); C.tecer(A, B, [0, -1, 0]); }
    if (faixa && !C.nivel) { C.liso++; a = [-0.02, 0.02].map(function (x) { return [x, NY + 0.29, 0.118]; }); b = [-0.017, 0.017].map(function (x) { return [x, NY + 0.33, 0.1]; }); C.tecer(C.anel(a, CABECA, 1, 5, faixa, true), C.anel(b, CABECA, 1, 5, faixa, true), [0, 0, 1]); }
  }
  // Colete por cima do tronco: `perfil` = [y, sobra]. Os vãos dos braços ficam abertos.
  function colete(C, M, perfil, cores, zona) {
    var L = C.nivel ? 8 : 12, ant = null, i, k, p, A;
    for (i = 0; i < perfil.length; i++) {
      p = []; for (k = 0; k < L; k++) p.push(noTronco(M, k * 2 * Math.PI / L, perfil[i][0], perfil[i][1])); A = C.anel(p, TRONCO, 1, zona, cores[i] || cores[cores.length - 1]);
      if (ant) C.tecer(ant, A); ant = A;
    }
  }
  function mochilaBase(C, y0, y1, larg, fundo, cor, escuro) {            // corpo da mochila em 4 anéis e tampa
    C.saco([[Q + y0, -0.165 - fundo * 0.4, larg * 0.9, fundo * 0.75], [Q + y0 + 0.05, -0.17 - fundo * 0.5, larg, fundo], [Q + y1 - 0.05, -0.165 - fundo * 0.5, larg * 0.96, fundo * 0.95], [Q + y1, -0.15 - fundo * 0.35, larg * 0.74, fundo * 0.6]], 8, 3.4, TRONCO, 1, 4, [escuro, cor, cor, escuro], 3); C.liso++;
  }
  function bolso(C, x, y0, y1, larg, z0, fundo, cor, tampa) {
    var F = [0, 0, -1], A, B, D, c = [[x - larg, Q + y0, z0 + 0.02], [x - larg * 0.9, Q + y0, z0 - fundo], [x + larg * 0.9, Q + y0, z0 - fundo], [x + larg, Q + y0, z0 + 0.02]];
    A = C.anel(c, TRONCO, 1, 4, cor, true); B = C.anel(c.map(function (p) { return [p[0], Q + y1, p[2]]; }), TRONCO, 1, 4, cor, true); C.tecer(A, B); C.liso++;
    D = C.anel(c.map(function (p) { return [p[0], Q + y1, p[2]]; }), TRONCO, 1, 4, tampa, true); A = C.anel(c.map(function (p) { return [p[0], Q + y1 + 0.02, z0 + 0.02]; }), TRONCO, 1, 4, tampa, true); C.tecer(D, A, [0, 1, -0.4]); C.liso++;
  }
  var CABECAS_J = {
    cabelo: function (C) {                                               // curto, sem corte há semanas: a franja para um lado e tufos no alto
      var M = CABECA_J, T = [1.25, 1.2, 1.15], L = [[10, 0.333, 0.013, -4, 0.279], [-12, 0.336, 0.013, -27, 0.266], [30, 0.333, 0.013, 20, 0.27], [50, 0.322, 0.012, 48, 0.244], [-46, 0.322, 0.012, -58, 0.236],
        [84, 0.3, 0.01, 76, 0.2], [-84, 0.3, 0.01, -77, 0.198]],
        // atrás: camadas curtas que caem do redemoinho e seguem o crânio, e a nuca que afina
        N = [[118, 0.315, 128, 0.215], [-116, 0.315, -128, 0.21], [150, 0.325, 146, 0.225], [-148, 0.325, -152, 0.22], [180, 0.325, 174, 0.215], [104, 0.262, 112, 0.17], [-104, 0.262, -112, 0.165], [134, 0.24, 130, 0.142], [-136, 0.24, -132, 0.138], [160, 0.235, 164, 0.13], [-164, 0.235, -160, 0.126], [146, 0.15, 142, 0.085], [-148, 0.15, -146, 0.082], [172, 0.15, 170, 0.074], [-172, 0.148, -176, 0.078]];
      calota(C, M, franja, 0.012, 6, CAB, CABE);
      L.forEach(function (m, i) { mecha(C, M, [[m[0], m[1], 0.005], [(m[0] + m[3]) / 2, (m[1] + m[4]) / 2 + 0.01, i < 3 ? 0.018 : i < 5 ? 0.0075 : 0.0035], [m[3], m[4], 0.003]], i < 5 ? 0.018 : 0.021, i % 3 === 1 ? CAB : i % 3 ? CABE : T); });
      N.forEach(function (m, i) { mecha(C, M, i > 10 ? [[m[0], m[1], 0.007], [m[0] * 0.5 + m[2] * 0.5, m[1] * 0.6 + m[3] * 0.4, 0.0075], [m[2], m[3], 0.001]] : [[m[0], m[1], 0.0085], [m[0] * 0.55 + m[2] * 0.45, m[1] * 0.5 + m[3] * 0.5, i > 6 ? 0.0105 : 0.0125], [m[2], m[3], i > 6 ? 0.0085 : 0.0112]], i > 10 ? 0.016 : 0.024, i % 3 === 1 ? CAB : i % 3 ? CABE : T, true); });
      for (var k = 0; k < 3; k++) {                                       // tufos que cruzam o cocuruto
        var a = (-75 + k * 100) * RAD, sx = Math.sin(a), sz = Math.cos(a), b = a + 0.5, e = 0.004 * acaso(k + 4);
        C.fita([[-sx * 0.006, NY + 0.3635, -0.018 - sz * 0.006], [sx * 0.032, NY + 0.3625 + e, -0.017 + sz * 0.032], [Math.sin(b) * 0.066, NY + 0.342, -0.013 + Math.cos(b) * 0.074]], [0.011, 0.02, 0.001], [Math.cos(a), 0, -sx], CABECA, 1, 6, k & 1 ? CAB : T, [sx * 0.3, 1, sz * 0.3]);
      }
    },
    'capacete-de-obra': function (C) { capaceteDeObra(C, CABECA_J, rgb(0xd0a53a), rgb(0xb98f30), rgb(0xd9d5c4)); },
  };
  var TRONCOS_J = {
    'colete-acolchoado': function (C) {
      var a = rgb(0x8d8a63), b = rgb(0x5f5d43); colete(C, MEDIDAS, [[0.0, 0.014], [0.09, 0.036], [0.19, 0.02], [0.33, 0.036], [0.525, 0.01]], [b, a, b, a, a], 4);
    },
    'colete-balistico': function (C) {
      var a = rgb(0x59624f), b = rgb(0x3f4639), s; colete(C, MEDIDAS, [[0.03, 0.012], [0.05, 0.028], [0.34, 0.028], [0.525, 0.01]], [b, a, a, a], 4); C.liso++;
      for (s = -1; s <= 1; s++) deNo(C, MEDIDAS, [[s * 0.075 - 0.032, 0.08], [s * 0.075 + 0.032, 0.08], [s * 0.075 + 0.029, 0.185], [s * 0.075 - 0.029, 0.185]], 4, b, 0.044);
      deNo(C, MEDIDAS, [[-0.075, 0.24], [0.075, 0.24], [0.075, 0.285], [-0.075, 0.285]], 4, b, 0.033);
    },
    // a capa troca a cor da jaqueta (veja `casaco`) e acrescenta a aba comprida
    'capa-de-chuva': function (C) {
      colete(C, MEDIDAS, [[-0.215, 0.085], [-0.045, 0.045], [0.15, 0.012], [0.35, 0.006]], [[CAPA[0] * 0.75, CAPA[1] * 0.75, CAPA[2] * 0.75], CAPA], 4);
    },
  };
  var COSTAS_J = {
    lona: function (C) {
      mochilaBase(C, 0.05, 0.45, 0.125, 0.075, LONA, LONAE); bolso(C, 0, 0.09, 0.22, 0.085, -0.265, 0.05, LONAE, LONA);
      var i, k, A, B, a = [], b = [], c = rgb(TOM.manta);
      for (k = 0; k < 6; k++) { a.push([-0.16, Q + 0.5 + Math.cos(k * Math.PI / 3) * 0.055, -0.175 + Math.sin(k * Math.PI / 3) * 0.055]); b.push([0.16, a[k][1], a[k][2]]); }
      A = C.anel(a, TRONCO, 1, 4, c); B = C.anel(b, TRONCO, 1, 4, c); C.tecer(A, B); C.liso++; C.tampar(C.anel(a, TRONCO, 1, 4, rgb(0x5d3328)), [-1, 0, 0]); C.tampar(C.anel(b, TRONCO, 1, 4, rgb(0x5d3328)), [1, 0, 0]); C.liso++;
      for (i = -1; i <= 1; i += 2) C.fita([[i * 0.085, Q + 0.56, -0.17], [i * 0.085, Q + 0.5, -0.236], [i * 0.085, Q + 0.38, -0.285]], 0.011, [1, 0, 0], TRONCO, 1, 4, ALCA, [0, 0.4, -1]);
    },
    'mochila-escolar': function (C) { var a = rgb(0x7a3b36), b = rgb(0x4d2826); mochilaBase(C, 0.06, 0.47, 0.13, 0.078, a, b); bolso(C, 0, 0.08, 0.25, 0.1, -0.265, 0.045, b, a); },
    'mochila-de-trilha': function (C) {
      var a = rgb(0x3f6a5c), b = rgb(0x2b4640); mochilaBase(C, 0.0, 0.58, 0.14, 0.09, a, b); bolso(C, 0, 0.05, 0.24, 0.095, -0.29, 0.05, b, rgb(0xb07a35));
      bolso(C, 0, 0.32, 0.45, 0.08, -0.285, 0.03, b, rgb(0xb07a35));
    },
    'mochila-militar': function (C) {
      var a = rgb(0x5a5d40), b = rgb(0x3f422e), i; mochilaBase(C, 0.0, 0.56, 0.16, 0.095, a, b);
      for (i = -1; i <= 1; i += 2) bolso(C, i * 0.075, 0.05, 0.2, 0.06, -0.295, 0.045, b, a); bolso(C, 0, 0.28, 0.42, 0.11, -0.29, 0.03, b, a);
    },
  };

  // O 'afogado' é feito em 38-malhas-afogado.js, com as mesmas medidas e a mesma ordem de partes.
  function partes() {
    return K.guardar('partes|sobrevivente', function () {
      var C = sobrevivente(), L = repartir(C, LUGARES_J), Z = gravar(LUGARES_J, [CABECAS_J, TRONCOS_J, COSTAS_J], 0);
      return {
        variante: 'sobrevivente', geometrias: L, medidas: BONECO, trocas: Z, corpo: C.triangulos(), triangulos: C.triangulos() + LUGARES_J[0] + LUGARES_J[1] + LUGARES_J[2],
        base: { pele: 0xffffff, camisa: TOM.jaqueta, calca: TOM.calca }, veste: { cabeca: Z.linhas.cabelo, tronco: 0, costas: Z.linhas.lona, manga: 0.52, barra: 0.79, casaco: null, calca: 0.1, gola: -0.2, agua: -1, rasgo: 0, cabelo: 0x3d2f25, sapato: TOM.bota, careca: 1, lama: 0.09, magreza: 0, rosto: 3, semente: 0.4, estampa: 9, folga: 0.5 },
        cabeca: L[0], tronco: L[1], braco: L[2], perna: L[4], antebraco: L[6], canela: L[8],
        dispose: function () { for (var i = 0; i < L.length; i++) L[i].dispose(); },
      };
    });
  }
  // O que está vestido aparece no corpo. Olha o Inventário de vez em quando (chamado a cada `por` do lote de 1).
  var LUGAR_DE = { cabeca: ['capacete-de-obra'], tronco: ['colete-balistico', 'colete-acolchoado', 'capa-de-chuva'], costas: ['mochila-militar', 'mochila-de-trilha', 'mochila-escolar'] }, conta = 0;
  function usando(lista) { for (var i = 0; i < lista.length; i++) if (Inventario.vestido(lista[i])) return lista[i]; return ''; }
  Malhas.trajeDoJogador = function (V, linhas, ja) {
    if (conta++ % 20 && !ja) return;
    if (typeof Inventario === 'undefined' || typeof Inventario.vestido !== 'function') return;
    V.cabeca = linhas[usando(LUGAR_DE.cabeca)] || linhas.cabelo; V.tronco = linhas[usando(LUGAR_DE.tronco)] || 0; V.costas = linhas[usando(LUGAR_DE.costas)] || linhas.lona;
    var capa = usando(LUGAR_DE.tronco) === 'capa-de-chuva'; V.casaco = capa ? CAPA : null; V.folga = capa ? 0.02 : 0.5; V.sapato = Inventario.vestido('botas-de-borracha') ? 0x4d6b4a : TOM.bota;
  };

  // Tons por parte, na ordem de BONECO.ordem (os dos Afogados: 38-malhas-afogado.js).
  var APARENCIAS = [[0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff]];
  function aparencias() { return APARENCIAS; }

  K.TOM = TOM;
  K.gente = { Corpo: Corpo, ORIGEM: ORIGEM, PAI: PAI, MEDIDAS: MEDIDAS, CABECA_J: CABECA_J, COLUNAS: COLUNAS, corpo: corpo, pe: pe, casca: casca, cabeca: cabeca, naCabeca: naCabeca, esculpir: esculpir, noTronco: noTronco, noPeito: noPeito, deNo: deNo,
    calota: calota, raizEm: raizEm, mecha: mecha, capaceteDeObra: capaceteDeObra, colete: colete, repartir: repartir, gravar: gravar, quinar: quinar };
  Malhas.BONECO = BONECO;
  Malhas.partes = partes;
  Malhas.aparencias = aparencias;
})();
