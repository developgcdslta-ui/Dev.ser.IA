// Malhas: a fábrica de geometria por código de Água Parada. Tudo o que se vê no jogo sai daqui:
// peças de construção, objetos de cenário, partes de personagem, veículos e armas.
//
// Regras que valem para TODA geometria deste módulo (é o que permite fundir qualquer uma com outra):
//   - sem índice, só com os atributos position, normal e color (cor por vértice, linear);
//   - 1 unidade = 1 m, Y para cima; objetos, personagens e veículos olham para +Z;
//     armas apontam para −Z (ficam presas à câmera, que olha para −Z);
//   - um material por família (cenario, personagem, veiculo): fundir não aumenta as chamadas.
// O que `peca`, `objeto`, `partes`, `veiculo` e `arma` devolvem fica em cache e é do módulo:
// não dê `dispose` nelas (use `Malhas.descartar()` ao voltar ao menu). O que `fundir`, `colocada`
// e as primitivas (`caixa`, `prisma`...) devolvem é de quem chamou.
//
// Resumo do que o módulo oferece:
//   Malhas.material(familia)                      'cenario' | 'personagem' | 'veiculo'
//   Malhas.caixa / prisma / cilindro / telhado / rampa / escada      primitivas já pintadas
//   Malhas.pintar(geo, hex, variacao)  Malhas.fundir(lista)  Malhas.colocada(geo, x, y, z, quartos)
//   Malhas.peca(id, paleta, {vao})                ids em Malhas.pecas; paletas em Malhas.PALETAS
//   Malhas.objeto(id, variacao)                   ids em Malhas.objetos (variação 0 ou 1)
//   Malhas.partes()  Malhas.pose(tipo, fase, saida)  Malhas.boneco(pose, x, y, z, rumo, escala, matrizes)
//   Malhas.veiculo(id) → { carroceria, roda, rodas: [{x, y, z, esterca}], raioRoda, assento, ... }
//   Malhas.arma(id)                               ids em Malhas.armas
//   Malhas.triangulos(geo)  Malhas.descartar()
var Malhas = (function () {
  var GRADE = { celula: 2, andar: 3, espessura: 0.2, portaX: 0.55, portaLargura: 0.9, portaAltura: 2.1 };
  var DOIS_PI = Math.PI * 2;

  // Paleta de apocalipse desbotada. Hex de TELA (sRGB): rgb() converte para linear.
  var PALETAS = {
    madeira: { base: 0x8a7253, escuro: 0x5f4c36, claro: 0xa38a66, detalhe: 0x3f3428, telhado: 0x6d4f3e },
    alvenaria: { base: 0xb7ab97, escuro: 0x8b8171, claro: 0xcfc5b1, detalhe: 0x6d5846, telhado: 0x98593f },
    metal: { base: 0x7c8487, escuro: 0x545b5f, claro: 0x99a2a5, detalhe: 0x8b4d2e, telhado: 0x7a4a34 },
    concreto: { base: 0x9a9a93, escuro: 0x6e6f6b, claro: 0xb3b3ac, detalhe: 0x4c4d4a, telhado: 0x7b7c77 },
  };
  var COR = {
    tronco: 0x5b4a39, folha: 0x67754a, folhaSeca: 0x8a8450, folhaEscura: 0x4f5e3f, pinheiro: 0x4a5a44,
    pedra: 0x86857d, ferrugem: 0x8b4d2e, ferrugemEscura: 0x5e3523, metal: 0x7c8487, metalEscuro: 0x3c4043,
    borracha: 0x26272a, vidro: 0x2f3b40, vidroClaro: 0x6f8891, concreto: 0x9a9a93, madeira: 0x8a7253,
    madeiraEscura: 0x5f4c36, tecido: 0x9c9482, colchao: 0xb8ae98, placa: 0x5d7a5a, placaBorda: 0xc9c5b6,
    luz: 0xd9cf9a, lanterna: 0x9c3b30, pele: 0xc9b59c, cabelo: 0x3b332b, camisa: 0xd6d2c6, calca: 0x80838a,
    sapato: 0x2e2a26, cinto: 0x4a4338, azulVelho: 0x5f7786, vermelhoVelho: 0x8e4a40, brancoSujo: 0xc4bfb0,
    verdeVelho: 0x5e6b52, amarelo: 0xb89a45, preto: 0x1f2022,
  };

  var materiais = {};
  var cache = {};
  var coresLineares = {};
  var _pts = [];
  var _m4 = new THREE.Matrix4();
  var _v3 = new THREE.Vector3();

  // ── materiais ────────────────────────────────────────────────────────────────────────────
  // Lambert é o material iluminado mais barato do three; sombreamento chapado dá o low-poly sem
  // precisar duplicar normais à mão. `personagem` e `veiculo` são separados do `cenario` só para o
  // jogo poder mexer num deles (ex.: escurecer os Afogados) sem tocar no resto.
  function material(familia) {
    var m = materiais[familia];
    if (!m) {
      m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
      m.name = 'malhas-' + familia;
      materiais[familia] = m;
    }
    return m;
  }

  // Cor de vértice é linear: THREE.Color(hex) já converte do sRGB de tela.
  function rgb(hex) {
    var c = coresLineares[hex];
    if (!c) { var k = new THREE.Color(hex); c = coresLineares[hex] = [k.r, k.g, k.b]; }
    return c;
  }

  // ── a obra: acumula triângulos soltos com cor ────────────────────────────────────────────
  function Obra() {
    this.p = []; this.n = []; this.c = [];
    this.faces = 0;          // conta faces para a variação de tom ser determinística
    this.variacao = 0.07;    // quanto o tom de cada face foge do tom pedido
    this.m = null;           // Matrix4 aplicada a tudo o que entrar (ou null)
  }

  function transformar(o, x, y, z, rx, ry, rz) {
    if (!o.m) o.m = new THREE.Matrix4();
    _m4.makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'));
    o.m.makeTranslation(x, y, z).multiply(_m4);
  }
  function semTransformar(o) { o.m = null; }

  // Uma face plana e convexa. `pts` = [x,y,z, x,y,z, ...]. O ponto (ix,iy,iz) fica DENTRO do
  // sólido: a face é virada para fora dele, então nenhuma primitiva depende de acertar a ordem
  // dos vértices à mão (face invertida some com o descarte de costas).
  function face(o, pts, quantos, cor, ix, iy, iz) {
    var i, k;
    if (o.m) {
      for (i = 0; i < quantos; i++) {
        _v3.set(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]).applyMatrix4(o.m);
        pts[i * 3] = _v3.x; pts[i * 3 + 1] = _v3.y; pts[i * 3 + 2] = _v3.z;
      }
      _v3.set(ix, iy, iz).applyMatrix4(o.m); ix = _v3.x; iy = _v3.y; iz = _v3.z;
    }
    // normal pelo método de Newell: aguenta ponto repetido (cone = cilindro de raio zero)
    var nx = 0, ny = 0, nz = 0, cx = 0, cy = 0, cz = 0;
    for (i = 0; i < quantos; i++) {
      k = (i + 1) % quantos;
      var ax = pts[i * 3], ay = pts[i * 3 + 1], az = pts[i * 3 + 2];
      var bx = pts[k * 3], by = pts[k * 3 + 1], bz = pts[k * 3 + 2];
      nx += (ay - by) * (az + bz); ny += (az - bz) * (ax + bx); nz += (ax - bx) * (ay + by);
      cx += ax; cy += ay; cz += az;
    }
    var l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (l < 1e-10) return;
    nx /= l; ny /= l; nz /= l; cx /= quantos; cy /= quantos; cz /= quantos;
    var virar = (nx * (cx - ix) + ny * (cy - iy) + nz * (cz - iz)) < 0;
    if (virar) { nx = -nx; ny = -ny; nz = -nz; }
    // leve variação de tom por face, para o plano não ficar chapado
    o.faces++;
    var s = Math.sin(o.faces * 12.9898) * 43758.5453; s -= Math.floor(s);
    var f = 1 + o.variacao * (s * 2 - 1);
    var c = rgb(cor), r = c[0] * f, g = c[1] * f, b = c[2] * f;
    for (i = 1; i < quantos - 1; i++) {
      var j = virar ? i + 1 : i, m = virar ? i : i + 1;
      var e1x = pts[j * 3] - pts[0], e1y = pts[j * 3 + 1] - pts[1], e1z = pts[j * 3 + 2] - pts[2];
      var e2x = pts[m * 3] - pts[0], e2y = pts[m * 3 + 1] - pts[1], e2z = pts[m * 3 + 2] - pts[2];
      var tx = e1y * e2z - e1z * e2y, ty = e1z * e2x - e1x * e2z, tz = e1x * e2y - e1y * e2x;
      if (tx * tx + ty * ty + tz * tz < 1e-16) continue;    // triângulo sem área
      o.p.push(pts[0], pts[1], pts[2], pts[j * 3], pts[j * 3 + 1], pts[j * 3 + 2], pts[m * 3], pts[m * 3 + 1], pts[m * 3 + 2]);
      o.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      o.c.push(r, g, b, r, g, b, r, g, b);
    }
  }

  // Caixa com centro em (x,y,z). `mascara` escolhe as faces: 1 +X, 2 −X, 4 +Y, 8 −Y, 16 +Z, 32 −Z
  // (face que ninguém vê não gasta triângulo).
  function cx(o, x, y, z, lx, ly, lz, cor, mascara) {
    var a = x - lx / 2, b = x + lx / 2, c = y - ly / 2, d = y + ly / 2, e = z - lz / 2, f = z + lz / 2;
    var q = mascara === undefined ? 63 : mascara, P = _pts;
    if (q & 1) { P[0] = b; P[1] = c; P[2] = f; P[3] = b; P[4] = c; P[5] = e; P[6] = b; P[7] = d; P[8] = e; P[9] = b; P[10] = d; P[11] = f; face(o, P, 4, cor, x, y, z); }
    if (q & 2) { P[0] = a; P[1] = c; P[2] = e; P[3] = a; P[4] = c; P[5] = f; P[6] = a; P[7] = d; P[8] = f; P[9] = a; P[10] = d; P[11] = e; face(o, P, 4, cor, x, y, z); }
    if (q & 4) { P[0] = a; P[1] = d; P[2] = f; P[3] = b; P[4] = d; P[5] = f; P[6] = b; P[7] = d; P[8] = e; P[9] = a; P[10] = d; P[11] = e; face(o, P, 4, cor, x, y, z); }
    if (q & 8) { P[0] = a; P[1] = c; P[2] = e; P[3] = b; P[4] = c; P[5] = e; P[6] = b; P[7] = c; P[8] = f; P[9] = a; P[10] = c; P[11] = f; face(o, P, 4, cor, x, y, z); }
    if (q & 16) { P[0] = a; P[1] = c; P[2] = f; P[3] = b; P[4] = c; P[5] = f; P[6] = b; P[7] = d; P[8] = f; P[9] = a; P[10] = d; P[11] = f; face(o, P, 4, cor, x, y, z); }
    if (q & 32) { P[0] = b; P[1] = c; P[2] = e; P[3] = a; P[4] = c; P[5] = e; P[6] = a; P[7] = d; P[8] = e; P[9] = b; P[10] = d; P[11] = e; face(o, P, 4, cor, x, y, z); }
  }
  // Caixa pelos limites (mais fácil de ler nas peças da grade).
  function cl(o, x0, y0, z0, x1, y1, z1, cor, mascara) {
    cx(o, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, cor, mascara);
  }

  // Polígono convexo 2D [u,v, u,v, ...] extrudado de a0 a a1. eixo 'z': (x=u, y=v, z=a);
  // eixo 'x': (x=a, y=v, z=u), que é o perfil lateral de um carro; eixo 'y': (x=u, y=a, z=v).
  // `lados[i]` troca a cor da aresta i (false = não desenha); `tampas`: 1 a de a0, 2 a de a1.
  function perfil(o, pts, a0, a1, eixo, cor, corTampa, lados, tampas) {
    var n = pts.length / 2, i, k, P = _pts, cu = 0, cv = 0, am = (a0 + a1) / 2;
    for (i = 0; i < n; i++) { cu += pts[i * 2]; cv += pts[i * 2 + 1]; }
    cu /= n; cv /= n;
    function por(j, u, v, a) {
      if (eixo === 'x') { P[j * 3] = a; P[j * 3 + 1] = v; P[j * 3 + 2] = u; }
      else if (eixo === 'y') { P[j * 3] = u; P[j * 3 + 1] = a; P[j * 3 + 2] = v; }
      else { P[j * 3] = u; P[j * 3 + 1] = v; P[j * 3 + 2] = a; }
    }
    var ix = eixo === 'x' ? am : cu, iy = eixo === 'x' ? cv : (eixo === 'y' ? am : cv), iz = eixo === 'x' ? cu : (eixo === 'y' ? cv : am);
    for (i = 0; i < n; i++) {
      var cl2 = lados && lados[i] !== undefined && lados[i] !== null ? lados[i] : cor;
      if (cl2 === false) continue;
      k = (i + 1) % n;
      por(0, pts[i * 2], pts[i * 2 + 1], a0); por(1, pts[k * 2], pts[k * 2 + 1], a0);
      por(2, pts[k * 2], pts[k * 2 + 1], a1); por(3, pts[i * 2], pts[i * 2 + 1], a1);
      face(o, P, 4, cl2, ix, iy, iz);
    }
    var t = tampas === undefined ? 3 : tampas, ct = corTampa === undefined || corTampa === null ? cor : corTampa;
    if (t & 1) { for (i = 0; i < n; i++) por(i, pts[i * 2], pts[i * 2 + 1], a0); face(o, P, n, ct, ix, iy, iz); }
    if (t & 2) { for (i = 0; i < n; i++) por(i, pts[i * 2], pts[i * 2 + 1], a1); face(o, P, n, ct, ix, iy, iz); }
  }

  // Tronco de cone de `lados` faces, base em (x,y,z), subindo `h` pelo eixo ('y' padrão, 'x', 'z').
  // rb/rt = raio da base/topo (zero vira ponta). `tampas`: 1 base, 2 topo.
  function cil(o, x, y, z, rb, rt, h, lados, cor, eixo, tampas, giro, corTampa) {
    var i, P = _pts, g = giro || 0, t = tampas === undefined ? 3 : tampas;
    function por(j, ang, r, a) {
      var c = Math.cos(ang) * r, s = Math.sin(ang) * r;
      if (eixo === 'x') { P[j * 3] = x + a; P[j * 3 + 1] = y + c; P[j * 3 + 2] = z + s; }
      else if (eixo === 'z') { P[j * 3] = x + c; P[j * 3 + 1] = y + s; P[j * 3 + 2] = z + a; }
      else { P[j * 3] = x + c; P[j * 3 + 1] = y + a; P[j * 3 + 2] = z + s; }
    }
    var ix = x + (eixo === 'x' ? h / 2 : 0), iy = y + (eixo === 'x' || eixo === 'z' ? 0 : h / 2), iz = z + (eixo === 'z' ? h / 2 : 0);
    for (i = 0; i < lados; i++) {
      var a0 = g + i * DOIS_PI / lados, a1 = g + (i + 1) * DOIS_PI / lados;
      por(0, a0, rb, 0); por(1, a1, rb, 0); por(2, a1, rt, h); por(3, a0, rt, h);
      face(o, P, 4, cor, ix, iy, iz);
    }
    var ct = corTampa === undefined ? cor : corTampa;
    if ((t & 1) && rb > 0) { for (i = 0; i < lados; i++) por(i, g + i * DOIS_PI / lados, rb, 0); face(o, P, lados, ct, ix, iy, iz); }
    if ((t & 2) && rt > 0) { for (i = 0; i < lados; i++) por(i, g + i * DOIS_PI / lados, rt, h); face(o, P, lados, ct, ix, iy, iz); }
  }

  // Barra de seção la × lb entre dois pontos: canos, quadros de bicicleta, escoras, braços de poste.
  function barra(o, x1, y1, z1, x2, y2, z2, la, lb, cor) {
    var dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, l = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (l < 1e-6) return;
    dx /= l; dy /= l; dz /= l;
    // u = perpendicular horizontal (ou X, se a barra é vertical); v = d × u
    var ux, uy, uz;
    if (Math.abs(dy) > 0.95) { ux = 1; uy = 0; uz = 0; } else { ux = dz; uy = 0; uz = -dx; }
    var ul = Math.sqrt(ux * ux + uy * uy + uz * uz); ux /= ul; uy /= ul; uz /= ul;
    var vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
    var vl = Math.sqrt(vx * vx + vy * vy + vz * vz); vx /= vl; vy /= vl; vz /= vl;
    ux *= la / 2; uy *= la / 2; uz *= la / 2; vx *= lb / 2; vy *= lb / 2; vz *= lb / 2;
    var Q = [], s, i;
    for (i = 0; i < 8; i++) {
      var bx = i < 4 ? x1 : x2, by = i < 4 ? y1 : y2, bz = i < 4 ? z1 : z2;
      var su = (i & 1) ? 1 : -1, sv = (i & 2) ? 1 : -1;
      Q.push(bx + su * ux + sv * vx, by + su * uy + sv * vy, bz + su * uz + sv * vz);
    }
    var F = [0, 1, 3, 2, 4, 5, 7, 6, 0, 1, 5, 4, 2, 3, 7, 6, 0, 2, 6, 4, 1, 3, 7, 5], P = _pts;
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, mz = (z1 + z2) / 2;
    for (s = 0; s < 6; s++) {
      for (i = 0; i < 4; i++) { var q = F[s * 4 + i]; P[i * 3] = Q[q * 3]; P[i * 3 + 1] = Q[q * 3 + 1]; P[i * 3 + 2] = Q[q * 3 + 2]; }
      face(o, P, 4, cor, mx, my, mz);
    }
  }

  // Bolha de 3 anéis: copa de árvore, arbusto, pedra. `irregular` (0..0.4) amassa os anéis.
  var BOLHA_T = [-1, -0.5, 0.1, 0.65, 1], BOLHA_R = [0, 0.78, 1, 0.68, 0];
  function bolha(o, x, y, z, rx, ry, rz, lados, cor, irregular, semente) {
    var aneis = [], a, i, P = _pts, irr = irregular || 0, sem = semente || 1;
    for (a = 0; a < 5; a++) {
      var an = [];
      for (i = 0; i < lados; i++) {
        var s = Math.sin((a * 17 + i * 31 + sem * 7) * 12.9898) * 43758.5453; s -= Math.floor(s);
        var f = 1 + irr * (s * 2 - 1), ang = (i + (a & 1) * 0.5) * DOIS_PI / lados;
        an.push(x + Math.cos(ang) * rx * BOLHA_R[a] * f, y + BOLHA_T[a] * ry * (a === 0 || a === 4 ? 1 : f), z + Math.sin(ang) * rz * BOLHA_R[a] * f);
      }
      aneis.push(an);
    }
    for (a = 0; a < 4; a++) {
      var A = aneis[a], B = aneis[a + 1];
      for (i = 0; i < lados; i++) {
        var k = (i + 1) % lados;
        if (a === 0) { P[0] = A[0]; P[1] = A[1]; P[2] = A[2]; P[3] = B[i * 3]; P[4] = B[i * 3 + 1]; P[5] = B[i * 3 + 2]; P[6] = B[k * 3]; P[7] = B[k * 3 + 1]; P[8] = B[k * 3 + 2]; face(o, P, 3, cor, x, y, z); continue; }
        if (a === 3) { P[0] = A[i * 3]; P[1] = A[i * 3 + 1]; P[2] = A[i * 3 + 2]; P[3] = A[k * 3]; P[4] = A[k * 3 + 1]; P[5] = A[k * 3 + 2]; P[6] = B[0]; P[7] = B[1]; P[8] = B[2]; face(o, P, 3, cor, x, y, z); continue; }
        // anéis amassados não são planos: dois triângulos por lado
        P[0] = A[i * 3]; P[1] = A[i * 3 + 1]; P[2] = A[i * 3 + 2]; P[3] = A[k * 3]; P[4] = A[k * 3 + 1]; P[5] = A[k * 3 + 2]; P[6] = B[i * 3]; P[7] = B[i * 3 + 1]; P[8] = B[i * 3 + 2];
        face(o, P, 3, cor, x, y, z);
        P[0] = A[k * 3]; P[1] = A[k * 3 + 1]; P[2] = A[k * 3 + 2]; P[3] = B[k * 3]; P[4] = B[k * 3 + 1]; P[5] = B[k * 3 + 2]; P[6] = B[i * 3]; P[7] = B[i * 3 + 1]; P[8] = B[i * 3 + 2];
        face(o, P, 3, cor, x, y, z);
      }
    }
  }

  function geometria(o) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }

  // ── primitivas públicas (apoiadas no chão, centradas em X e Z) ───────────────────────────
  function caixa(lx, ly, lz, cor) { var o = new Obra(); cx(o, 0, ly / 2, 0, lx, ly, lz, cor); return geometria(o); }
  function prisma(lados, raio, altura, cor) { var o = new Obra(); cil(o, 0, 0, 0, raio, raio, altura, lados, cor); return geometria(o); }
  function cilindro(raioBase, raioTopo, altura, lados, cor) { var o = new Obra(); cil(o, 0, 0, 0, raioBase, raioTopo, altura, lados || 6, cor); return geometria(o); }
  // Telhado de duas águas maciço: cumeeira ao longo de X, beirais em ±lz/2.
  function telhado(lx, altura, lz, cor, corEmpena) {
    var o = new Obra(); perfil(o, [-lz / 2, 0, lz / 2, 0, 0, altura], -lx / 2, lx / 2, 'x', cor, corEmpena); return geometria(o);
  }
  // Rampa: sobe `ly` ao longo de +Z (começa em z = −lz/2).
  function rampa(lx, ly, lz, cor) { var o = new Obra(); perfil(o, [-lz / 2, 0, lz / 2, 0, lz / 2, ly], -lx / 2, lx / 2, 'x', cor); return geometria(o); }
  function degraus(o, x0, x1, y0, z0, ly, lz, quantos, cor, corEspelho) {
    var i, h = ly / quantos, p = lz / quantos, P = _pts;
    for (i = 0; i < quantos; i++) {
      var ya = y0 + i * h, yb = ya + h, za = z0 + i * p, zb = za + p;
      P[0] = x0; P[1] = ya; P[2] = za; P[3] = x1; P[4] = ya; P[5] = za; P[6] = x1; P[7] = yb; P[8] = za; P[9] = x0; P[10] = yb; P[11] = za;
      face(o, P, 4, corEspelho, (x0 + x1) / 2, ya, za + 1);
      P[0] = x0; P[1] = yb; P[2] = za; P[3] = x1; P[4] = yb; P[5] = za; P[6] = x1; P[7] = yb; P[8] = zb; P[9] = x0; P[10] = yb; P[11] = zb;
      face(o, P, 4, cor, (x0 + x1) / 2, yb - 1, (za + zb) / 2);
    }
  }
  // Escada maciça: sobe `ly` ao longo de +Z em `quantos` degraus.
  function escada(lx, ly, lz, quantos, cor) {
    var o = new Obra(), n = quantos || 8;
    degraus(o, -lx / 2, lx / 2, 0, -lz / 2, ly, lz, n, cor, cor);
    perfil(o, [-lz / 2, 0, lz / 2, 0, lz / 2, ly], -lx / 2, lx / 2, 'x', cor, cor, [null, null, false]);
    return geometria(o);
  }

  // Pinta (ou repinta) uma geometria inteira e a deixa no formato do módulo: sem índice, só
  // position/normal/color. Serve para trazer uma primitiva do three (BoxGeometry etc.) para cá.
  // Devolve a geometria pronta (é OUTRA se a original tinha índice; a original é descartada).
  function pintar(geo, cor, variacao) {
    var g = geo;
    if (g.index) { g = geo.toNonIndexed(); geo.dispose(); }
    var nomes = Object.keys(g.attributes), i;
    for (i = 0; i < nomes.length; i++) if (nomes[i] !== 'position' && nomes[i] !== 'normal' && nomes[i] !== 'color') g.deleteAttribute(nomes[i]);
    if (!g.attributes.normal) g.computeVertexNormals();
    var n = g.attributes.position.count, v = variacao === undefined ? 0.07 : variacao, c = rgb(cor), a = new Float32Array(n * 3);
    for (i = 0; i < n; i += 3) {
      var s = Math.sin((i / 3 + 1) * 12.9898) * 43758.5453; s -= Math.floor(s);
      // dois triângulos seguidos (um quadrilátero) levam o mesmo tom
      var t = Math.floor(i / 6), s2 = Math.sin((t + 1) * 12.9898) * 43758.5453; s2 -= Math.floor(s2);
      var f = 1 + v * (s2 * 2 - 1), k;
      for (k = 0; k < 3 && i + k < n; k++) { a[(i + k) * 3] = c[0] * f; a[(i + k) * 3 + 1] = c[1] * f; a[(i + k) * 3 + 2] = c[2] * f; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  }

  // Funde várias geometrias do módulo numa só (1 chamada de desenho). Não descarta as originais.
  function fundir(lista) {
    if (!lista || !lista.length) return new THREE.BufferGeometry();
    var g = null;
    try { g = THREE.mergeGeometries(lista, false); } catch (e) { g = null; }
    if (!g) {
      // rede de segurança: junta à mão o que as três tiras têm em comum
      var o = new Obra(), i, k;
      for (i = 0; i < lista.length; i++) {
        var p = lista[i].attributes.position, nn = lista[i].attributes.normal, c = lista[i].attributes.color;
        for (k = 0; k < p.count; k++) {
          o.p.push(p.getX(k), p.getY(k), p.getZ(k));
          if (nn) o.n.push(nn.getX(k), nn.getY(k), nn.getZ(k)); else o.n.push(0, 1, 0);
          if (c) o.c.push(c.getX(k), c.getY(k), c.getZ(k)); else o.c.push(1, 1, 1);
        }
      }
      g = geometria(o);
    }
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }

  // Cópia de uma geometria girada em quartos de volta (em torno de Y, pela origem da célula) e
  // movida. É assim que uma parede vai para as arestas da grade: giro 0 fica ao longo de X em z=0;
  // giro 1 fica ao longo de Z em x=0. As outras duas arestas são as mesmas, uma célula adiante.
  function colocada(geo, x, y, z, quartos) {
    var g = geo.clone();
    if (quartos) g.rotateY(-quartos * Math.PI / 2);
    g.translate(x || 0, y || 0, z || 0);
    return g;
  }

  function triangulos(geo) {
    if (!geo) return 0;
    if (geo.index) return Math.floor(geo.index.count / 3);
    return geo.attributes.position ? Math.floor(geo.attributes.position.count / 3) : 0;
  }

  function descartar() {
    var k, nomes = Object.keys(cache), i;
    for (i = 0; i < nomes.length; i++) {
      var v = cache[nomes[i]];
      if (v && v.dispose) v.dispose();
      else if (v) for (k in v) if (v[k] && v[k].dispose) v[k].dispose();
    }
    cache = {};
    nomes = Object.keys(materiais);
    for (i = 0; i < nomes.length; i++) materiais[nomes[i]].dispose();
    materiais = {};
  }

  function paletaDe(p) {
    if (p && typeof p === 'object') return p;
    return PALETAS[p] || PALETAS.madeira;
  }

  // ── kit de peças de construção ───────────────────────────────────────────────────────────
  // A célula vai de (0,0,0) a (2,3,2); a origem é o canto de menor X e Z, no nível do piso.
  // Peça de ARESTA (parede, cerca, portão): ao longo de X, de x=0 a x=2, centrada em z=0.
  // Peça de CÉLULA (piso, teto, fundação, escada, telhado): ocupa x 0..2, z 0..2.
  // Peça de VÉRTICE (pilar): centrada em x=0, z=0.
  var E = GRADE.espessura / 2, R = 0.45;     // meia espessura da parede; altura da faixa de baixo
  var PECAS = {
    // Toda parede tem a mesma faixa escura de 45 cm embaixo (rente, sem saliência), para as
    // variações casarem lado a lado.
    'parede': function (o, p) {
      cl(o, 0, R, -E, 2, 3, E, p.base, 63 - 8);
      cl(o, 0, 0, -E, 2, R, E, p.escuro, 1 + 2 + 16 + 32);
    },
    'parede-janela': function (o, p) {
      cl(o, 0, 0, -E, 2, R, E, p.escuro, 1 + 2 + 16 + 32);
      cl(o, 0, R, -E, 2, 1, E, p.base, 1 + 2 + 16 + 32 + 4);
      cl(o, 0, 2.1, -E, 2, 3, E, p.base);
      cl(o, 0, 1, -E, 0.5, 2.1, E, p.base, 1 + 2 + 16 + 32);
      cl(o, 1.5, 1, -E, 2, 2.1, E, p.base, 1 + 2 + 16 + 32);
      cl(o, 0.42, 0.94, -E - 0.06, 1.58, 1.0, E + 0.06, p.claro, 4 + 16 + 32);   // peitoril
      cl(o, 0.97, 1, -0.03, 1.03, 2.1, 0.03, p.detalhe, 16 + 32);           // cruz da janela
      cl(o, 0.5, 1.52, -0.03, 1.5, 1.58, 0.03, p.detalhe, 16 + 32);
    },
    'parede-porta': function (o, p) {
      var x0 = GRADE.portaX, x1 = x0 + GRADE.portaLargura, h = GRADE.portaAltura;
      cl(o, 0, 0, -E, x0, R, E, p.escuro, 1 + 2 + 16 + 32);
      cl(o, 0, R, -E, x0, 3, E, p.base, 63 - 8);
      cl(o, x1, 0, -E, 2, R, E, p.escuro, 1 + 2 + 16 + 32);
      cl(o, x1, R, -E, 2, 3, E, p.base, 63 - 8);
      cl(o, x0, h, -E, x1, 3, E, p.base, 4 + 8 + 16 + 32);
      cl(o, x0 - 0.06, h, -E - 0.03, x1 + 0.06, h + 0.1, E + 0.03, p.detalhe, 63 - 4);   // verga
    },
    // A folha da porta tem a DOBRADIÇA na origem (gira em Y); no vão da 'parede-porta' ela fica em
    // x = GRADE.portaX.
    'porta': function (o, p) {
      var l = GRADE.portaLargura, h = GRADE.portaAltura;
      cl(o, 0, 0.02, -0.03, l, h - 0.02, 0.03, p.escuro);
      cl(o, 0.08, 1.15, -0.04, l - 0.08, 1.9, 0.04, p.claro, 16 + 32 + 4 + 8);
      cl(o, 0.08, 0.15, -0.04, l - 0.08, 1.0, 0.04, p.claro, 16 + 32 + 4 + 8);
      cl(o, l - 0.14, 1.02, -0.07, l - 0.08, 1.1, 0.07, p.detalhe);     // maçaneta
    },
    'meia-parede': function (o, p) {
      cl(o, 0, 0, -E, 2, R, E, p.escuro, 1 + 2 + 16 + 32);
      cl(o, 0, R, -E, 2, 1, E, p.base, 1 + 2 + 16 + 32);
      cl(o, 0, 1, -E - 0.04, 2, 1.07, E + 0.04, p.claro);
    },
    'piso': function (o, p) {
      var i;
      cl(o, 0, -0.1, 0, 2, -0.01, 2, p.escuro, 63 - 4);
      for (i = 0; i < 4; i++) cl(o, i * 0.5, -0.01, 0, i * 0.5 + 0.5, 0, 2, i % 2 ? p.base : p.claro, 4);   // tábuas
    },
    'teto': function (o, p) {
      cl(o, 0, 2.86, 0, 2, 2.98, 2, p.claro);
      cl(o, 0.94, 2.78, 0, 1.06, 2.86, 2, p.escuro, 63 - 4);      // viga
    },
    // Módulo de 2 m ao longo da cumeeira (X). O vão (em células, ao longo de Z) vem em opcoes.vao.
    // Põe-se no nível ACIMA do último andar: a base do telhado está em y=0.
    'telhado': function (o, p, op) {
      var v = op.vao * 2, h = v * 0.25, b = 0.3, g = 0.12;
      // duas placas inclinadas com beiral; g = espessura
      perfil(o, [-b, -b * 0.5, v / 2, h, v / 2, h + g, -b, -b * 0.5 + g], 0, 2, 'x', p.telhado, p.escuro, [p.escuro, false, p.telhado, p.escuro]);
      perfil(o, [v + b, -b * 0.5, v / 2, h, v / 2, h + g, v + b, -b * 0.5 + g], 0, 2, 'x', p.telhado, p.escuro, [p.escuro, false, p.telhado, p.escuro]);
      cl(o, 0, h + g - 0.03, v / 2 - 0.09, 2, h + g + 0.06, v / 2 + 0.09, p.detalhe, 63 - 8);   // cumeeira
    },
    // O triângulo de parede que fecha a ponta do telhado (aresta ao longo de Z, em x=0).
    'empena': function (o, p, op) {
      var v = op.vao * 2, h = v * 0.25;
      perfil(o, [0, 0, v, 0, v / 2, h], -E, E, 'x', p.base, p.base, [false]);
    },
    // Sobe 3 m ao longo de +Z ocupando duas células (z de 0 a 4), com 10 degraus.
    'escada': function (o, p) {
      degraus(o, 0.14, 1.86, 0, 0, 3, 4, 10, p.claro, p.escuro);
      var s;
      for (s = 0; s < 2; s++) {
        var xa = s ? 1.86 : 0.08, xb = xa + 0.06;
        perfil(o, [0, -0.25, 4, 2.75, 4, 3.25, 0, 0.3], xa, xb, 'x', p.detalhe, p.base, [null, false, null, false]);
      }
      // fundo (quem passa por baixo vê a escada fechada)
      _pts[0] = 0.14; _pts[1] = -0.05; _pts[2] = 0; _pts[3] = 1.86; _pts[4] = -0.05; _pts[5] = 0; _pts[6] = 1.86; _pts[7] = 2.95; _pts[8] = 4; _pts[9] = 0.14; _pts[10] = 2.95; _pts[11] = 4;
      face(o, _pts, 4, p.escuro, 1, 3, 1);
    },
    'pilar': function (o, p) {
      cl(o, -0.14, 0, -0.14, 0.14, 3, 0.14, p.base, 63 - 8);
      cl(o, -0.19, 0, -0.19, 0.19, 0.25, 0.19, p.escuro, 63 - 8);
      cl(o, -0.19, 2.85, -0.19, 0.19, 3, 0.19, p.escuro);
    },
    'cerca': function (o, p) {
      cl(o, 0.44, 0, -0.06, 0.56, 1.25, 0.06, p.escuro, 63 - 8);
      cl(o, 1.44, 0, -0.06, 1.56, 1.25, 0.06, p.escuro, 63 - 8);
      cl(o, 0, 0.9, -0.03, 2, 1.05, 0.03, p.base);
      cl(o, 0, 0.4, -0.03, 2, 0.55, 0.03, p.claro);
    },
    // Folha de portão de 2 m com a dobradiça na origem.
    'portao': function (o, p) {
      cl(o, 0, 0.1, -0.04, 0.1, 1.3, 0.04, p.escuro);
      cl(o, 1.9, 0.1, -0.04, 2, 1.3, 0.04, p.escuro);
      cl(o, 0.1, 1.08, -0.03, 1.9, 1.2, 0.03, p.base, 4 + 8 + 16 + 32);
      cl(o, 0.1, 0.2, -0.03, 1.9, 0.32, 0.03, p.base, 4 + 8 + 16 + 32);
      barra(o, 0.1, 0.3, 0, 1.9, 1.1, 0, 0.05, 0.1, p.claro);        // travessa diagonal
    },
    // Bloco sob o piso (vai de −1,5 m até a face de baixo do piso). Use sempre com um 'piso' em cima.
    'fundacao': function (o, p) {
      cl(o, 0, -1.5, 0, 2, -0.1, 2, p.base, 63 - 8);
      cl(o, -0.04, -0.45, -0.04, 2.04, -0.3, 2.04, p.escuro, 1 + 2 + 16 + 32 + 4);
    },
  };

  function peca(id, paleta, opcoes) {
    var fazer = PECAS[id];
    if (!fazer) return null;
    var vao = opcoes && Number.isFinite(opcoes.vao) ? Math.max(1, Math.round(opcoes.vao)) : 1;
    var nome = typeof paleta === 'string' ? paleta : (paleta ? null : 'madeira');
    var chave = nome ? 'peca|' + id + '|' + nome + '|' + vao : null;
    if (chave && cache[chave]) return cache[chave];
    var o = new Obra();
    fazer(o, paletaDe(paleta), { vao: vao });
    var g = geometria(o);
    if (chave) cache[chave] = g;      // paleta avulsa (objeto) não entra no cache: é de quem pediu
    return g;
  }

  // ── objetos de cenário (origem no chão, no centro; frente = +Z) ──────────────────────────
  function carcaca(o, cores, comDetalhes) {
    // Sedã: perfil lateral (z, y) extrudado na largura. Serve ao veículo e à sucata.
    var hw = 0.85, s, k;
    perfil(o, [-2.15, 0.32, 2.1, 0.32, 2.2, 0.55, 2.15, 0.78, 0.95, 0.92, -1.45, 0.92, -2.2, 0.82, -2.2, 0.5], -hw, hw, 'x', cores.lataria);
    perfil(o, [-1.4, 0.92, 0.9, 0.92, 0.35, 1.4, -0.95, 1.4], -0.74, 0.74, 'x', cores.lataria, cores.vidro, [false, cores.vidro, cores.lataria, cores.vidro]);
    cl(o, -0.77, 1.4, -1.0, 0.77, 1.45, 0.4, cores.lataria);                       // teto
    cl(o, -0.87, 0.3, 2.1, 0.87, 0.48, 2.27, cores.parachoque, 63 - 32);
    cl(o, -0.87, 0.3, -2.27, 0.87, 0.48, -2.15, cores.parachoque, 63 - 16);
    for (s = -1; s <= 1; s += 2) {
      cl(o, s * 0.745 - 0.02, 0.92, -0.3, s * 0.745 + 0.02, 1.4, -0.2, cores.lataria, s > 0 ? 1 + 16 + 32 : 2 + 16 + 32);   // coluna
      for (k = -1; k <= 1; k += 2) {
        var zc = k * 1.3, x0 = s > 0 ? hw - 0.05 : -hw - 0.012, x1 = s > 0 ? hw + 0.012 : -hw + 0.05;
        perfil(o, [zc - 0.44, 0.32, zc + 0.44, 0.32, zc + 0.38, 0.62, zc + 0.2, 0.76, zc - 0.2, 0.76, zc - 0.38, 0.62], x0, x1, 'x', cores.caixaRoda, cores.caixaRoda, [false], s > 0 ? 2 : 1);
      }
      if (comDetalhes) {
        cl(o, s * 0.6 - 0.17, 0.6, 2.17, s * 0.6 + 0.17, 0.72, 2.215, cores.farol, 63 - 32);
        cl(o, s * 0.62 - 0.15, 0.64, -2.225, s * 0.62 + 0.15, 0.76, -2.19, cores.lanterna, 63 - 16);
      }
    }
  }
  function rodaEm(o, x, y, z, raio, largura, lados, corPneu, corCalota) {
    cil(o, x - largura / 2, y, z, raio, raio, largura, lados, corPneu, 'x', 3, Math.PI / lados);
    cil(o, x - largura / 2 - 0.006, y, z, raio * 0.6, raio * 0.6, largura + 0.012, lados, corCalota, 'x', 3, Math.PI / lados);
  }

  var OBJETOS = {
    'arvore': function (o, v) {
      if (v === 1) {                       // pinheiro ressecado
        cil(o, 0, 0, 0, 0.2, 0.1, 2.6, 5, COR.tronco, 'y', 0);
        cil(o, 0, 1.4, 0, 1.5, 0.5, 1.3, 6, COR.pinheiro, 'y', 1);
        cil(o, 0, 2.6, 0, 1.15, 0.35, 1.3, 6, COR.folhaEscura, 'y', 1, 0.5);
        cil(o, 0, 3.8, 0, 0.8, 0, 1.6, 6, COR.pinheiro, 'y', 1);
        return;
      }
      cil(o, 0, 0, 0, 0.26, 0.17, 2.4, 5, COR.tronco, 'y', 0);
      barra(o, 0, 1.7, 0, 0.75, 2.7, 0.2, 0.13, 0.13, COR.tronco);
      bolha(o, -0.25, 3.5, 0, 1.6, 1.25, 1.5, 6, COR.folha, 0.22, 3);
      bolha(o, 0.95, 3.0, 0.35, 1.0, 0.8, 1.0, 5, COR.folhaSeca, 0.22, 8);
    },
    'arbusto': function (o, v) {
      bolha(o, 0, 0.42, 0, 0.75, 0.5, 0.7, 6, v === 1 ? COR.folhaSeca : COR.folhaEscura, 0.25, 5 + v);
      bolha(o, 0.5, 0.3, 0.25, 0.45, 0.36, 0.45, 5, COR.folha, 0.25, 11 + v);
    },
    'pedra': function (o, v) {
      bolha(o, 0, 0.3, 0, 0.75, 0.48, 0.6, 6, COR.pedra, 0.3, 2 + v * 5);
      if (v === 1) bolha(o, 0.6, 0.18, 0.3, 0.4, 0.28, 0.35, 5, COR.pedra, 0.3, 9);
    },
    'poste': function (o) {
      cil(o, 0, 0, 0, 0.16, 0.14, 0.5, 6, COR.concreto, 'y', 2);
      cil(o, 0, 0.5, 0, 0.09, 0.06, 5.6, 6, COR.metal, 'y', 2);
      barra(o, 0, 5.9, 0, 0, 6.05, 1.3, 0.07, 0.07, COR.metal);
      cl(o, -0.14, 5.93, 1.05, 0.14, 6.02, 1.6, COR.metalEscuro);
      cl(o, -0.1, 5.89, 1.12, 0.1, 5.93, 1.54, COR.luz, 63 - 4);
    },
    'placa': function (o) {
      cil(o, 0, 0, 0, 0.05, 0.05, 2.6, 5, COR.metal, 'y', 2);
      cl(o, -0.65, 1.7, 0.05, 0.65, 2.5, 0.09, COR.placaBorda);
      cl(o, -0.59, 1.76, 0.09, 0.59, 2.44, 0.1, COR.placa, 16);
      cl(o, -0.45, 2.02, 0.1, 0.45, 2.1, 0.105, COR.placaBorda, 16);
      cl(o, -0.3, 1.86, 0.1, 0.25, 1.93, 0.105, COR.placaBorda, 16);
    },
    // Carro abandonado: a carcaça do sedã enferrujada, arriada, sem duas rodas.
    'sucata': function (o) {
      transformar(o, 0, -0.14, 0, 0.03, 0, 0.05);
      carcaca(o, { lataria: COR.ferrugem, vidro: COR.metalEscuro, parachoque: COR.ferrugemEscura, caixaRoda: COR.preto, farol: COR.luz, lanterna: COR.lanterna }, false);
      cil(o, 0.68, 0.3, 1.3, 0.3, 0.3, 0.2, 6, COR.borracha, 'x', 2, 0, COR.ferrugemEscura);      // só sobraram dois pneus
      cil(o, -0.88, 0.3, -1.3, 0.3, 0.3, 0.2, 6, COR.borracha, 'x', 1, 0, COR.ferrugemEscura);
      semTransformar(o);
    },
    'barril': function (o, v) {
      var c = v === 1 ? COR.azulVelho : COR.ferrugem;
      cil(o, 0, 0, 0, 0.29, 0.29, 0.9, 8, c, 'y', 2, 0, COR.metalEscuro);
      cil(o, 0, 0.28, 0, 0.31, 0.31, 0.05, 8, COR.metalEscuro, 'y', 0);
      cil(o, 0, 0.6, 0, 0.31, 0.31, 0.05, 8, COR.metalEscuro, 'y', 0);
    },
    'caixote': function (o) {
      cl(o, -0.38, 0, -0.38, 0.38, 0.76, 0.38, COR.madeira, 63 - 8);
      cl(o, -0.41, 0.06, -0.41, 0.41, 0.17, 0.41, COR.madeiraEscura, 1 + 2 + 16 + 32 + 4);
      cl(o, -0.41, 0.59, -0.41, 0.41, 0.7, 0.41, COR.madeiraEscura, 1 + 2 + 16 + 32 + 4);
      barra(o, -0.36, 0.17, 0.395, 0.36, 0.59, 0.395, 0.03, 0.09, COR.madeiraEscura);
    },
    'caixa-dagua': function (o) {
      var s, t;
      for (s = -1; s <= 1; s += 2) for (t = -1; t <= 1; t += 2) barra(o, s * 1.0, 0, t * 1.0, s * 0.8, 4, t * 0.8, 0.14, 0.14, COR.metalEscuro);
      barra(o, -0.95, 1.0, 0.95, 0.85, 3.2, 0.85, 0.07, 0.07, COR.ferrugemEscura);
      barra(o, 0.95, 1.0, -0.95, -0.85, 3.2, -0.85, 0.07, 0.07, COR.ferrugemEscura);
      cl(o, -1.1, 4, -1.1, 1.1, 4.14, 1.1, COR.madeiraEscura);
      cil(o, 0, 4.14, 0, 1.0, 1.0, 1.7, 8, COR.ferrugem, 'y', 0);
      cil(o, 0, 5.84, 0, 1.08, 0, 0.5, 8, COR.metal, 'y', 1);
    },
    'bomba': function (o) {
      cl(o, -0.55, 0, -0.35, 0.55, 0.14, 0.35, COR.concreto, 63 - 8);
      cl(o, -0.35, 0.14, -0.22, 0.35, 1.55, 0.22, COR.vermelhoVelho, 63 - 8);
      cl(o, -0.27, 1.0, 0.22, 0.27, 1.4, 0.235, COR.vidro, 63 - 32);
      cl(o, -0.27, 0.35, 0.22, 0.27, 0.85, 0.235, COR.brancoSujo, 63 - 32);
      cl(o, -0.4, 1.55, -0.25, 0.4, 1.8, 0.25, COR.brancoSujo, 63 - 8);
      barra(o, 0.38, 1.25, 0, 0.5, 0.55, 0.06, 0.05, 0.05, COR.preto);
      cl(o, 0.36, 1.2, -0.05, 0.46, 1.38, 0.1, COR.metalEscuro);
    },
    'mesa': function (o) {
      var s, t;
      cl(o, -0.7, 0.72, -0.4, 0.7, 0.78, 0.4, COR.madeira);
      for (s = -1; s <= 1; s += 2) for (t = -1; t <= 1; t += 2) cl(o, s * 0.62 - 0.04, 0, t * 0.32 - 0.04, s * 0.62 + 0.04, 0.72, t * 0.32 + 0.04, COR.madeiraEscura, 1 + 2 + 16 + 32);
    },
    'cama': function (o) {
      var s, t;
      cl(o, -0.5, 0.22, -1.0, 0.5, 0.36, 1.0, COR.madeiraEscura);
      cl(o, -0.47, 0.36, -0.97, 0.47, 0.52, 0.95, COR.colchao, 63 - 8);
      cl(o, -0.47, 0.52, -0.97, 0.47, 0.535, 0.3, COR.azulVelho, 63 - 8);       // cobertor
      cl(o, -0.3, 0.52, 0.5, 0.3, 0.62, 0.88, COR.brancoSujo, 63 - 8);          // travesseiro
      cl(o, -0.52, 0.2, 1.0, 0.52, 1.0, 1.06, COR.madeira);                     // cabeceira
      for (s = -1; s <= 1; s += 2) for (t = -1; t <= 1; t += 2) cl(o, s * 0.44 - 0.04, 0, t * 0.92 - 0.04, s * 0.44 + 0.04, 0.22, t * 0.92 + 0.04, COR.madeiraEscura, 1 + 2 + 16 + 32);
    },
    // Armário fechado (contêiner): duas portas e puxadores.
    'armario': function (o) {
      cl(o, -0.5, 0.06, -0.27, 0.5, 1.9, 0.25, COR.madeiraEscura, 63 - 8);
      cl(o, -0.47, 0.12, 0.25, -0.01, 1.84, 0.28, COR.madeira, 63 - 32);
      cl(o, 0.01, 0.12, 0.25, 0.47, 1.84, 0.28, COR.madeira, 63 - 32);
      cl(o, -0.09, 0.9, 0.28, -0.05, 1.1, 0.31, COR.metalEscuro, 63 - 32);
      cl(o, 0.05, 0.9, 0.28, 0.09, 1.1, 0.31, COR.metalEscuro, 63 - 32);
      cl(o, -0.53, 1.9, -0.29, 0.53, 1.95, 0.3, COR.madeira);
      cl(o, -0.46, 0, -0.23, 0.46, 0.06, 0.21, COR.preto, 1 + 2 + 16 + 32);
    },
    // Estante aberta (contêiner): prateleiras com alguns volumes em cima.
    'estante': function (o) {
      var i;
      cl(o, -0.5, 0, -0.18, -0.46, 1.8, 0.18, COR.metalEscuro);
      cl(o, 0.46, 0, -0.18, 0.5, 1.8, 0.18, COR.metalEscuro);
      for (i = 0; i < 4; i++) cl(o, -0.46, 0.12 + i * 0.54, -0.18, 0.46, 0.16 + i * 0.54, 0.18, COR.metal, 4 + 8 + 16 + 32);
      cl(o, -0.46, 0.1, -0.18, 0.46, 1.8, -0.165, COR.metalEscuro, 16 + 32);
      cl(o, -0.38, 0.7, -0.12, -0.1, 0.95, 0.1, COR.madeira, 63 - 8);
      cl(o, 0.05, 1.24, -0.1, 0.36, 1.42, 0.1, COR.verdeVelho, 63 - 8);
      cl(o, 0.1, 0.16, -0.12, 0.4, 0.4, 0.12, COR.brancoSujo, 63 - 8);
    },
  };

  function objeto(id, variacao) {
    var fazer = OBJETOS[id];
    if (!fazer) return null;
    var v = variacao === 1 ? 1 : 0, chave = 'objeto|' + id + '|' + v;
    if (cache[chave]) return cache[chave];
    var o = new Obra();
    fazer(o, v);
    return (cache[chave] = geometria(o));
  }

  // ── personagem em 6 partes rígidas ───────────────────────────────────────────────────────
  // Cada parte tem a origem NA ARTICULAÇÃO: cabeça no pescoço, tronco no quadril, braço no ombro,
  // perna no quadril. Braço e perna servem aos dois lados. As cores são claras e neutras de
  // propósito: a cor da INSTÂNCIA multiplica a do vértice e dá o tom de cada tipo de Afogado.
  var BONECO = {
    altura: 1.8, frente: '+Z',
    quadril: 0.86,            // altura do quadril (origem do tronco e das pernas)
    quadrilX: 0.1,            // cada perna fica a ±quadrilX
    pescoco: 0.6,             // do quadril ao pescoço (origem da cabeça), ao longo do tronco
    ombro: 0.53,              // do quadril ao ombro, ao longo do tronco
    ombroX: 0.265,            // cada braço fica a ±ombroX
    braco: 0.66, perna: 0.86, // comprimentos
    olhos: 1.66,              // altura da câmera em 1ª pessoa
    ordem: ['cabeca', 'tronco', 'bracoE', 'bracoD', 'pernaE', 'pernaD'],
  };
  function partes() {
    if (cache.partes) return cache.partes;
    var o = new Obra();
    cl(o, -0.055, 0, -0.055, 0.055, 0.08, 0.055, COR.pele, 1 + 2 + 16 + 32);
    cl(o, -0.12, 0.07, -0.125, 0.12, 0.31, 0.125, COR.pele);
    cl(o, -0.13, 0.25, -0.135, 0.13, 0.34, 0.11, COR.cabelo);         // cabelo: tampa e nuca
    cl(o, -0.13, 0.12, -0.135, 0.13, 0.25, -0.06, COR.cabelo, 63 - 4);
    cl(o, -0.075, 0.185, 0.125, -0.03, 0.215, 0.13, COR.preto, 16);   // olhos (dizem para onde olha)
    cl(o, 0.03, 0.185, 0.125, 0.075, 0.215, 0.13, COR.preto, 16);
    var cabeca = geometria(o);
    o = new Obra();
    perfil(o, [-0.16, 0.08, 0.16, 0.08, 0.21, 0.6, -0.21, 0.6], -0.11, 0.11, 'z', COR.camisa);
    cl(o, -0.17, 0, -0.115, 0.17, 0.09, 0.115, COR.cinto);
    var tronco = geometria(o);
    o = new Obra();
    cl(o, -0.055, -0.28, -0.06, 0.055, 0.06, 0.06, COR.camisa);
    cl(o, -0.045, -0.57, -0.05, 0.045, -0.28, 0.05, COR.pele, 1 + 2 + 16 + 32);
    cl(o, -0.05, -0.66, -0.055, 0.05, -0.57, 0.055, COR.pele);
    var braco = geometria(o);
    o = new Obra();
    cl(o, -0.08, -0.44, -0.085, 0.08, 0.02, 0.085, COR.calca, 63 - 8);
    cl(o, -0.068, -0.78, -0.075, 0.068, -0.44, 0.075, COR.calca, 1 + 2 + 16 + 32);
    cl(o, -0.075, -0.86, -0.09, 0.075, -0.78, 0.17, COR.sapato);
    var perna = geometria(o);
    cache.partes = {
      cabeca: cabeca, tronco: tronco, braco: braco, perna: perna,
      geometrias: [cabeca, tronco, braco, braco, perna, perna],     // na ordem de BONECO.ordem
      medidas: BONECO,
      dispose: function () { cabeca.dispose(); tronco.dispose(); braco.dispose(); perna.dispose(); },
    };
    return cache.partes;
  }

  // Escreve em `saida` os ângulos (radianos) da pose. `fase` vai de 0 a 1 (um ciclo de passada,
  // um golpe inteiro, ou do em pé ao chão em 'caido'). Não aloca nada: pode rodar por instância.
  // Todos são `rotation.x` da parte: num membro pendurado (braço, perna), NEGATIVO leva para a
  // frente; no tronco e na cabeça, positivo inclina para a frente. bracoEz/bracoDz abrem os braços
  // (rotation.z). `altura` é o sobe-e-desce do corpo (m) e `tombo` deita o corpo todo pelos pés.
  function pose(tipo, fase, saida) {
    var s = saida, a = fase * DOIS_PI, sn = Math.sin(a), cs = Math.cos(a), k;
    s.bracoE = 0; s.bracoD = 0; s.pernaE = 0; s.pernaD = 0; s.bracoEz = 0.07; s.bracoDz = -0.07;
    s.tronco = 0; s.cabeca = 0; s.altura = 0; s.tombo = 0;
    if (tipo === 'andando') {
      s.pernaE = sn * 0.5; s.pernaD = -sn * 0.5; s.bracoE = -sn * 0.38; s.bracoD = sn * 0.38;
      s.tronco = 0.05; s.altura = (Math.abs(cs) - 1) * 0.035;
    } else if (tipo === 'correndo') {
      s.pernaE = sn * 0.95; s.pernaD = -sn * 0.95; s.bracoE = -sn * 0.9 - 0.25; s.bracoD = sn * 0.9 - 0.25;
      s.tronco = 0.24; s.cabeca = -0.12; s.altura = (Math.abs(cs) - 1) * 0.07;
    } else if (tipo === 'atacando') {
      k = Math.sin(Math.min(1, Math.max(0, fase)) * Math.PI);        // sobe e desce uma vez
      s.bracoD = -(0.5 + 1.9 * k); s.bracoE = -(0.9 + 0.5 * k); s.bracoDz = -0.07 + 0.25 * k;
      s.tronco = 0.1 + 0.28 * k; s.pernaE = -0.3 * k; s.pernaD = 0.25 * k; s.cabeca = -0.1 * k;
    } else if (tipo === 'caido') {
      k = Math.min(1, Math.max(0, fase)); k = k * k * (3 - 2 * k);    // cai devagar, depois depressa
      s.tombo = -Math.PI / 2 * k; s.bracoEz = 0.07 + 1.1 * k; s.bracoDz = -0.07 - 0.8 * k;
      s.pernaE = -0.25 * k; s.pernaD = 0.12 * k; s.cabeca = -0.2 * k; s.altura = 0.11 * k;
    } else {                                                          // 'parado': só respira
      s.bracoE = sn * 0.035; s.bracoD = -sn * 0.035; s.tronco = 0.015 + cs * 0.01; s.altura = sn * 0.006;
    }
    return s;
  }

  // Monta as 6 matrizes de um boneco (na ordem de BONECO.ordem) a partir de uma pose, para
  // `setMatrixAt` das 6 InstancedMesh. (x,y,z) = pés; rumo = rotation.y; não aloca nada.
  var _raiz = new THREE.Matrix4(), _peito = new THREE.Matrix4(), _a = new THREE.Matrix4(), _b = new THREE.Matrix4();
  function parteEm(base, x, y, z, rx, rz, alvo) {
    _a.makeTranslation(x, y, z);
    alvo.multiplyMatrices(base, _a);
    if (rz) { _b.makeRotationZ(rz); alvo.multiply(_b); }
    if (rx) { _b.makeRotationX(rx); alvo.multiply(_b); }
  }
  function boneco(s, x, y, z, rumo, escala, matrizes) {
    var e = escala || 1;
    _raiz.makeTranslation(x, y, z);
    _a.makeRotationY(rumo || 0); _raiz.multiply(_a);
    if (s.tombo) { _a.makeRotationX(s.tombo); _raiz.multiply(_a); }
    if (e !== 1) { _a.makeScale(e, e, e); _raiz.multiply(_a); }
    parteEm(_raiz, 0, BONECO.quadril + s.altura, 0, s.tronco, 0, _peito);
    matrizes[1].copy(_peito);
    parteEm(_peito, 0, BONECO.pescoco, 0, s.cabeca, 0, matrizes[0]);
    parteEm(_peito, BONECO.ombroX, BONECO.ombro, 0, s.bracoE - s.tronco * 0.5, s.bracoEz, matrizes[2]);
    parteEm(_peito, -BONECO.ombroX, BONECO.ombro, 0, s.bracoD - s.tronco * 0.5, s.bracoDz, matrizes[3]);
    parteEm(_raiz, BONECO.quadrilX, BONECO.quadril + s.altura, 0, s.pernaE, 0, matrizes[4]);
    parteEm(_raiz, -BONECO.quadrilX, BONECO.quadril + s.altura, 0, s.pernaD, 0, matrizes[5]);
    return matrizes;
  }

  // ── veículos: carroceria (1 geometria) + roda (1 geometria repetida) ─────────────────────
  // A roda tem o eixo em X e o centro na origem: gira com rotation.x, esterça com rotation.y.
  var CORES_CARRO = { lataria: COR.azulVelho, vidro: COR.vidro, parachoque: COR.metalEscuro, caixaRoda: COR.preto, farol: COR.luz, lanterna: COR.lanterna };
  var VEICULOS = {
    'bicicleta': function (o) {
      var t = 0.035, q = COR.vermelhoVelho;
      barra(o, 0, 0.3, -0.05, 0, 0.88, -0.2, t, t, q);                // tubo do selim
      barra(o, 0, 0.8, -0.18, 0, 0.84, 0.38, t, t, q);                // tubo de cima
      barra(o, 0, 0.3, -0.05, 0, 0.8, 0.39, t * 1.2, t * 1.2, q);     // tubo de baixo
      barra(o, 0, 0.76, 0.4, 0, 1.0, 0.34, t * 1.2, t * 1.2, COR.metalEscuro);
      barra(o, 0.035, 0.78, 0.4, 0.035, 0.34, 0.52, t, t, COR.metal); // garfo
      barra(o, -0.035, 0.78, 0.4, -0.035, 0.34, 0.52, t, t, COR.metal);
      barra(o, 0.035, 0.3, -0.05, 0.035, 0.34, -0.52, t, t, q);
      barra(o, -0.035, 0.3, -0.05, -0.035, 0.34, -0.52, t, t, q);
      barra(o, 0.035, 0.8, -0.18, 0.035, 0.34, -0.52, t, t, q);
      barra(o, -0.035, 0.8, -0.18, -0.035, 0.34, -0.52, t, t, q);
      barra(o, -0.26, 1.0, 0.34, 0.26, 1.0, 0.34, t, t, COR.metalEscuro);   // guidão
      cl(o, -0.065, 0.88, -0.34, 0.065, 0.93, -0.08, COR.preto);            // selim
      barra(o, -0.11, 0.3, -0.05, 0.11, 0.3, -0.05, 0.03, 0.03, COR.metalEscuro);
      cl(o, 0.09, 0.14, -0.09, 0.17, 0.17, 0.01, COR.preto);                // pedais
      cl(o, -0.17, 0.43, -0.11, -0.09, 0.46, -0.01, COR.preto);
      return { raio: 0.34, largura: 0.045, lados: 10, calota: COR.metal,
        rodas: [{ x: 0, y: 0.34, z: 0.52, esterca: true }, { x: 0, y: 0.34, z: -0.52, esterca: false }],
        assento: { x: 0, y: 0.93, z: -0.2 }, comprimento: 1.75, largura2: 0.55 };
    },
    'moto': function (o) {
      barra(o, 0, 0.5, -0.45, 0, 0.72, 0.42, 0.08, 0.1, COR.metalEscuro);   // quadro
      cl(o, -0.14, 0.26, -0.22, 0.14, 0.58, 0.22, COR.metal);               // motor
      perfil(o, [-0.08, 0.7, 0.42, 0.72, 0.4, 0.9, 0.1, 0.96, -0.1, 0.88], -0.15, 0.15, 'x', COR.verdeVelho);   // tanque
      cl(o, -0.13, 0.76, -0.72, 0.13, 0.86, -0.08, COR.preto);              // banco
      barra(o, 0, 0.8, -0.7, 0, 0.66, -0.98, 0.16, 0.04, COR.verdeVelho);   // para-lama traseiro
      barra(o, 0.09, 0.3, 0.7, 0.09, 0.98, 0.42, 0.045, 0.045, COR.metal);  // garfo
      barra(o, -0.09, 0.3, 0.7, -0.09, 0.98, 0.42, 0.045, 0.045, COR.metal);
      barra(o, -0.33, 1.02, 0.4, 0.33, 1.02, 0.4, 0.04, 0.04, COR.metalEscuro);   // guidão
      cl(o, -0.09, 0.82, 0.46, 0.09, 0.98, 0.58, COR.metalEscuro);          // farol
      cl(o, -0.07, 0.84, 0.58, 0.07, 0.96, 0.59, COR.luz, 16);
      barra(o, 0.09, 0.4, -0.2, 0.09, 0.3, -0.7, 0.045, 0.07, COR.metalEscuro);   // balança
      barra(o, -0.09, 0.4, -0.2, -0.09, 0.3, -0.7, 0.045, 0.07, COR.metalEscuro);
      barra(o, 0.18, 0.3, 0.1, 0.2, 0.42, -0.85, 0.08, 0.08, COR.ferrugem);       // escapamento
      return { raio: 0.3, largura: 0.13, lados: 10, calota: COR.metal,
        rodas: [{ x: 0, y: 0.3, z: 0.7, esterca: true }, { x: 0, y: 0.3, z: -0.7, esterca: false }],
        assento: { x: 0, y: 0.86, z: -0.3 }, comprimento: 2.0, largura2: 0.7 };
    },
    'sedan': function (o) {
      carcaca(o, CORES_CARRO, true);
      return { raio: 0.32, largura: 0.2, lados: 8, calota: COR.metal,
        rodas: [{ x: 0.78, y: 0.32, z: 1.3, esterca: true }, { x: -0.78, y: 0.32, z: 1.3, esterca: true },
          { x: 0.78, y: 0.32, z: -1.3, esterca: false }, { x: -0.78, y: 0.32, z: -1.3, esterca: false }],
        assento: { x: 0.36, y: 0.75, z: 0.0 }, comprimento: 4.5, largura2: 1.75 };
    },
    'picape': function (o) {
      var hw = 0.92, s, k, L = COR.verdeVelho;
      perfil(o, [-0.4, 0.4, 2.4, 0.4, 2.5, 0.66, 2.45, 0.98, 1.3, 1.08, -0.4, 1.08], -hw, hw, 'x', L);
      perfil(o, [-0.38, 1.08, 1.25, 1.08, 0.8, 1.66, -0.32, 1.66], -0.82, 0.82, 'x', L, COR.vidro, [false, COR.vidro, L, COR.vidro]);
      cl(o, -0.85, 1.66, -0.38, 0.85, 1.71, 0.85, L);
      // o fundo da caçamba fica acima do topo das rodas (0,78), senão o pneu atravessa
      cl(o, -hw, 0.4, -2.5, hw, 0.82, -0.4, L, 63 - 16);
      cl(o, -hw, 0.82, -2.5, -hw + 0.08, 1.08, -0.4, L, 63 - 8);
      cl(o, hw - 0.08, 0.82, -2.5, hw, 1.08, -0.4, L, 63 - 8);
      cl(o, -hw + 0.08, 0.82, -2.5, hw - 0.08, 1.08, -2.42, L, 63 - 8 - 1 - 2);   // tampa traseira
      cl(o, -0.94, 0.36, 2.4, 0.94, 0.56, 2.58, COR.metalEscuro, 63 - 32);
      cl(o, -0.94, 0.36, -2.6, 0.94, 0.54, -2.48, COR.metalEscuro, 63 - 16);
      for (s = -1; s <= 1; s += 2) {
        for (k = -1; k <= 1; k += 2) {
          var zc = k > 0 ? 1.55 : -1.5, x0 = s > 0 ? hw - 0.05 : -hw - 0.012, x1 = s > 0 ? hw + 0.012 : -hw + 0.05;
          perfil(o, [zc - 0.52, 0.4, zc + 0.52, 0.4, zc + 0.45, 0.74, zc + 0.24, 0.9, zc - 0.24, 0.9, zc - 0.45, 0.74], x0, x1, 'x', COR.preto, COR.preto, [false], s > 0 ? 2 : 1);
        }
        cl(o, s * 0.66 - 0.17, 0.74, 2.45, s * 0.66 + 0.17, 0.88, 2.5, COR.luz, 63 - 32);
        cl(o, s * 0.8 - 0.1, 0.72, -2.52, s * 0.8 + 0.1, 0.92, -2.5, COR.lanterna, 63 - 16);
      }
      return { raio: 0.39, largura: 0.24, lados: 8, calota: COR.metal,
        rodas: [{ x: 0.84, y: 0.39, z: 1.55, esterca: true }, { x: -0.84, y: 0.39, z: 1.55, esterca: true },
          { x: 0.84, y: 0.39, z: -1.5, esterca: false }, { x: -0.84, y: 0.39, z: -1.5, esterca: false }],
        assento: { x: 0.4, y: 0.9, z: 0.35 }, comprimento: 5.2, largura2: 1.9 };
    },
  };

  function veiculo(id) {
    var fazer = VEICULOS[id];
    if (!fazer) return null;
    var chave = 'veiculo|' + id;
    if (cache[chave]) return cache[chave];
    var o = new Obra(), d = fazer(o), carroceria = geometria(o);
    o = new Obra();
    rodaEm(o, 0, 0, 0, d.raio, d.largura, d.lados, COR.borracha, d.calota);
    var roda = geometria(o);
    cache[chave] = {
      carroceria: carroceria, roda: roda, rodas: d.rodas, raioRoda: d.raio, assento: d.assento,
      comprimento: d.comprimento, largura: d.largura2, frente: '+Z',
      dispose: function () { carroceria.dispose(); roda.dispose(); },
    };
    return cache[chave];
  }

  // ── armas na mão (1ª pessoa): origem na empunhadura, cano para −Z, cima = +Y ─────────────
  var ARMAS = {
    'pistola': function (o) {
      barra(o, 0, -0.105, 0.03, 0, 0.0, 0.0, 0.03, 0.045, COR.preto);       // cabo inclinado
      cl(o, -0.016, 0.0, -0.16, 0.016, 0.042, 0.04, COR.metalEscuro);       // ferrolho
      cl(o, -0.013, -0.018, -0.14, 0.013, 0.0, 0.0, COR.preto, 63 - 4);
      cl(o, -0.006, -0.05, -0.075, 0.006, -0.018, -0.068, COR.preto);       // guarda-mato
      cl(o, -0.004, 0.042, -0.155, 0.004, 0.05, -0.145, COR.metal);         // mira
    },
    'escopeta': function (o) {
      perfil(o, [0.05, -0.02, 0.34, -0.1, 0.36, -0.02, 0.34, 0.02, 0.05, 0.035], -0.02, 0.02, 'x', COR.madeiraEscura);   // coronha
      barra(o, 0, -0.1, 0.045, 0, 0.0, 0.01, 0.032, 0.045, COR.madeiraEscura);
      cl(o, -0.022, -0.015, -0.2, 0.022, 0.04, 0.06, COR.metalEscuro);      // caixa
      cil(o, 0, 0.022, -0.78, 0.014, 0.014, 0.58, 5, COR.metalEscuro, 'z', 1);   // cano
      cil(o, 0, -0.008, -0.66, 0.013, 0.013, 0.46, 5, COR.metal, 'z', 1);   // tubo
      cl(o, -0.026, -0.03, -0.5, 0.026, 0.008, -0.32, COR.madeira);         // telha (bomba)
    },
    'fuzil': function (o) {
      perfil(o, [0.06, -0.03, 0.33, -0.08, 0.33, 0.025, 0.06, 0.035], -0.018, 0.018, 'x', COR.madeiraEscura);   // coronha
      barra(o, 0, -0.1, 0.04, 0, -0.01, 0.01, 0.03, 0.042, COR.preto);
      cl(o, -0.02, -0.02, -0.24, 0.02, 0.04, 0.07, COR.metalEscuro);        // caixa
      barra(o, 0, -0.02, -0.1, 0, -0.17, -0.15, 0.024, 0.05, COR.preto);    // carregador
      cl(o, -0.022, -0.012, -0.5, 0.022, 0.03, -0.24, COR.madeira, 63 - 16);   // guarda-mão
      cil(o, 0, 0.012, -0.82, 0.01, 0.01, 0.32, 4, COR.metalEscuro, 'z', 1);
      cl(o, -0.004, 0.02, -0.8, 0.004, 0.05, -0.785, COR.metalEscuro, 63 - 8);  // massa de mira
    },
    'pe-de-cabra': function (o) {
      cil(o, 0, 0, -0.52, 0.013, 0.013, 0.64, 5, COR.vermelhoVelho, 'z', 3);
      barra(o, 0, 0, -0.52, 0, 0.035, -0.59, 0.024, 0.022, COR.vermelhoVelho);    // gancho
      barra(o, 0, 0.035, -0.59, 0, 0.1, -0.57, 0.03, 0.014, COR.metal);
      barra(o, 0, 0, 0.12, 0, -0.012, 0.19, 0.03, 0.012, COR.metal);              // ponta chata
    },
    'facao': function (o) {
      cl(o, -0.014, -0.018, -0.03, 0.014, 0.018, 0.1, COR.madeiraEscura);
      cl(o, -0.02, -0.028, -0.045, 0.02, 0.03, -0.03, COR.metalEscuro);           // guarda
      perfil(o, [-0.045, -0.022, -0.47, -0.035, -0.54, 0.0, -0.5, 0.036, -0.045, 0.024], -0.004, 0.004, 'x', COR.metal, COR.metal);
    },
  };

  function arma(id) {
    var fazer = ARMAS[id];
    if (!fazer) return null;
    var chave = 'arma|' + id;
    if (cache[chave]) return cache[chave];
    var o = new Obra();
    o.variacao = 0.05;
    fazer(o);
    return (cache[chave] = geometria(o));
  }

  return {
    GRADE: GRADE, PALETAS: PALETAS, CORES: COR, BONECO: BONECO,
    material: material,
    caixa: caixa, prisma: prisma, cilindro: cilindro, telhado: telhado, rampa: rampa, escada: escada,
    pintar: pintar, fundir: fundir, colocada: colocada,
    peca: peca, pecas: Object.keys(PECAS),
    objeto: objeto, objetos: Object.keys(OBJETOS),
    partes: partes, pose: pose, boneco: boneco,
    veiculo: veiculo, veiculos: Object.keys(VEICULOS),
    arma: arma, armas: Object.keys(ARMAS),
    triangulos: triangulos, descartar: descartar,
  };
})();
