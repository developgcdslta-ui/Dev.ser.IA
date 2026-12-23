// Efeitos: o que faz o combate aparecer. Clarão e traçante, faísca, poeira, respingo de água, cápsula
// e marca de impacto. Tudo em reservas de tamanho fixo e no máximo 4 chamadas de desenho, e só enquanto
// houver algo à mostra:
//   1 partículas (pontos)   2 brilho aditivo (clarão + traçantes)   3 manchas no chão e na parede   4 cápsulas
// Reserva cheia: o mais velho dá lugar ao novo. Nada de textura: a forma sai da cor por vértice ou do ponto.
// Nunca há sangue: Afogado solta água.
var Efeitos = (function () {
  var MAX_P = 180, MAX_T = 14, MAX_M = 36, MAX_C = 14;
  var LADOS = 7;                       // a mancha é um leque de 7 lados com a borda transparente
  var TRI_CLARAO = 26;                 // clarão: estrela de frente e labareda ao longo do cano
  var pronto = false, cenaDona = null, tela = $('jogo');

  // ── partículas ───────────────────────────────────────────────────────────────────────────
  var px = new Float32Array(MAX_P), py = new Float32Array(MAX_P), pz = new Float32Array(MAX_P);
  var vx = new Float32Array(MAX_P), vy = new Float32Array(MAX_P), vz = new Float32Array(MAX_P);
  var idade = new Float32Array(MAX_P), dura = new Float32Array(MAX_P), peso = new Float32Array(MAX_P), freio = new Float32Array(MAX_P);
  var tam = new Float32Array(MAX_P), cresce = new Float32Array(MAX_P), chaoP = new Float32Array(MAX_P), opaco = new Float32Array(MAX_P);
  var aPos, aCor, aTam, pontos = null, proxP = 0, vivasP = 0;
  // cor (linear) e jeito de cada tipo: [r, g, b, opacidade, tamanho, cresce/s, dura, peso, freio]
  var TIPOS = {
    luz: [2.6, 1.6, 0.7, 0.5, 1, 0, 0.055, 0, 0],
    faisca: [2.6, 1.5, 0.5, 1, 0.035, 0, 0.28, 9, 1.5],
    poeira: [0.36, 0.29, 0.2, 0.55, 0.16, 0.9, 0.7, 0.6, 4],
    lasca: [0.22, 0.14, 0.08, 1, 0.045, 0, 0.6, 10, 1],
    reboco: [0.5, 0.46, 0.4, 0.6, 0.14, 0.7, 0.6, 1.2, 4],
    agua: [0.2, 0.27, 0.29, 0.85, 0.026, 0, 0.6, 9.5, 0.6],
    nevoa: [0.36, 0.43, 0.45, 0.4, 0.14, 1.1, 0.36, 0.6, 3],
    fumaca: [0.5, 0.5, 0.5, 0.11, 0.05, 0.5, 0.6, -0.5, 3],
    fogo: [2.4, 0.95, 0.2, 0.8, 0.16, 1.1, 0.5, -1.5, 1.6],
    folha: [0.13, 0.16, 0.06, 1, 0.05, 0, 0.8, 5, 2.5],
  };
  var CORES_P = new Float32Array(MAX_P * 3);
  // ── brilho ───────────────────────────────────────────────────────────────────────────────
  var brilho = null, bPos, bCor;
  var clarao = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 1, t: 1, dura: 0.06, tam: 0.3, giro: 0 };
  var T0 = new Float32Array(MAX_T * 3), T1 = new Float32Array(MAX_T * 3), TT = new Float32Array(MAX_T), TD = new Float32Array(MAX_T), proxT = 0;
  // ── manchas ──────────────────────────────────────────────────────────────────────────────
  var manchas = null, mPos, mCor, MT = new Float32Array(MAX_M), MD = new Float32Array(MAX_M), MA = new Float32Array(MAX_M), MR = new Float32Array(MAX_M), MG = new Float32Array(MAX_M);
  var MC = new Float32Array(MAX_M * 3), MB = new Float32Array(MAX_M * 9), proxM = 0, vivasM = 0;
  // ── cápsulas ─────────────────────────────────────────────────────────────────────────────
  var capsulas = null, CX = new Float32Array(MAX_C), CY = new Float32Array(MAX_C), CZ = new Float32Array(MAX_C), CVX = new Float32Array(MAX_C), CVY = new Float32Array(MAX_C), CVZ = new Float32Array(MAX_C);
  var CT = new Float32Array(MAX_C), CG = new Float32Array(MAX_C), CCH = new Float32Array(MAX_C), proxC = 0, vivasC = 0;

  var sorte = Sorte.de(58, 1, 1);
  var _m = new THREE.Matrix4(), _e = new THREE.Euler(), NADA = new THREE.Matrix4().makeScale(0, 0, 0);
  var _n = { x: 0, y: 1, z: 0 };
  function s1() { return sorte() * 2 - 1; }

  function dinamico(v, n) { var a = new THREE.BufferAttribute(v, n); a.setUsage(THREE.DynamicDrawUsage); return a; }
  function malha(geo, mat, nome, ordem) {
    var m = nome === 'particulas' ? new THREE.Points(geo, mat) : new THREE.Mesh(geo, mat);
    m.name = 'efeitos-' + nome; mat.name = m.name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = ordem;
    cenaDona.add(m);
    return m;
  }

  function garantir() {
    if (pronto) return true;
    if (typeof Palco === 'undefined' || !Palco.cena) return false;
    cenaDona = Palco.cena;
    var g = new THREE.BufferGeometry(), i, k;
    aPos = dinamico(new Float32Array(MAX_P * 3), 3); aCor = dinamico(new Float32Array(MAX_P * 4), 4); aTam = dinamico(new Float32Array(MAX_P), 1);
    g.setAttribute('position', aPos); g.setAttribute('cor', aCor); g.setAttribute('tam', aTam);
    pontos = malha(g, new THREE.ShaderMaterial({
      uniforms: { alto: { value: 400 } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 cor; attribute float tam; uniform float alto; varying vec4 vc;\n'
        + 'void main(){ vc = cor; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p;\n'
        + 'gl_PointSize = clamp(tam * alto * projectionMatrix[1][1] / max(0.1, -p.z), 1.0, alto * (tam < 0.06 ? 0.024 : 0.32)); }',
      fragmentShader: 'varying vec4 vc;\nvoid main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard;\n'
        + 'gl_FragColor = vec4(vc.rgb, vc.a * (vc.a > 0.8 ? 1.0 : 1.0 - r));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    }), 'particulas', 6);

    var nb = (TRI_CLARAO + MAX_T * 2) * 3;
    g = new THREE.BufferGeometry();
    bPos = dinamico(new Float32Array(nb * 3), 3); bCor = dinamico(new Float32Array(nb * 3), 3);
    g.setAttribute('position', bPos); g.setAttribute('color', bCor);
    brilho = malha(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), 'brilho', 7);

    g = new THREE.BufferGeometry();
    mPos = dinamico(new Float32Array(MAX_M * LADOS * 9), 3); mCor = dinamico(new Float32Array(MAX_M * LADOS * 12), 4);
    g.setAttribute('position', mPos); g.setAttribute('color', mCor);
    manchas = malha(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 'manchas', 2);

    var c = Malhas.prisma(5, 0.0045, 0.018, 0xc9a24a);
    c.translate(0, -0.011, 0);
    capsulas = new THREE.InstancedMesh(c, Malhas.material('cenario'), MAX_C);
    capsulas.name = 'efeitos-capsulas'; capsulas.frustumCulled = false; capsulas.matrixAutoUpdate = false; capsulas.visible = false;
    for (i = 0; i < MAX_C; i++) capsulas.setMatrixAt(i, NADA);
    cenaDona.add(capsulas);
    pronto = true;
    limpar();
    return true;
  }

  function limpar() {
    var i;
    for (i = 0; i < MAX_P; i++) { idade[i] = 1; dura[i] = 0; }
    for (i = 0; i < MAX_T; i++) TT[i] = TD[i] = 0;
    for (i = 0; i < MAX_M; i++) { MT[i] = 1; MD[i] = 0; }
    for (i = 0; i < MAX_C; i++) { CT[i] = 0; if (capsulas) capsulas.setMatrixAt(i, NADA); }
    clarao.t = 1; vivasP = vivasM = vivasC = 0;
    if (!pronto) return;
    aTam.array.fill(0); aTam.needsUpdate = true;
    mPos.array.fill(0); mPos.needsUpdate = true;
    capsulas.instanceMatrix.needsUpdate = true;
    pontos.visible = brilho.visible = manchas.visible = capsulas.visible = false;
  }

  /** `n` partículas do tipo em (x, y, z), indo para (dx, dy, dz) com `forca` m/s e `abre` de espalhamento (0..1). */
  function soltar(tipo, n, x, y, z, dx, dy, dz, forca, abre) {
    var T = TIPOS[tipo];
    if (!T || !garantir()) return;
    var chao = Mundo.altura(x, z);
    for (var k = 0; k < n; k++) {
      var i = proxP; proxP = (proxP + 1) % MAX_P;
      var f = forca * (0.45 + sorte() * 0.75), c = 0.85 + sorte() * 0.3;
      px[i] = x; py[i] = y; pz[i] = z;
      vx[i] = (dx + s1() * abre) * f; vy[i] = (dy + s1() * abre) * f; vz[i] = (dz + s1() * abre) * f;
      idade[i] = 0; dura[i] = T[6] * (0.7 + sorte() * 0.6); peso[i] = T[7]; freio[i] = T[8];
      tam[i] = T[4] * (0.7 + sorte() * 0.6); cresce[i] = T[5]; opaco[i] = T[3]; chaoP[i] = chao;
      CORES_P[i * 3] = T[0] * c; CORES_P[i * 3 + 1] = T[1] * c; CORES_P[i * 3 + 2] = T[2] * c;
    }
  }

  /** Clarão na boca da arma, virado para (dx, dy, dz). Um de cada vez: o novo substitui o velho. */
  function acender(x, y, z, dx, dy, dz, tamanho) {
    if (!garantir()) return;
    clarao.x = x; clarao.y = y; clarao.z = z; clarao.dx = dx; clarao.dy = dy; clarao.dz = dz;
    clarao.t = 0; clarao.tam = tamanho; clarao.giro = sorte() * 6.28; clarao.dura = 0.055;
    soltar('luz', 1, x, y, z, 0, 0, 0, 0, 0); tam[(proxP + MAX_P - 1) % MAX_P] = tamanho * 4.2;
    soltar('fumaca', 3, x, y, z, dx * 0.7, 0.35, dz * 0.7, 1.1, 0.25);
  }
  /** O clarão acompanha a boca da arma enquanto dura (a câmera se mexe). */
  function seguir(x, y, z, dx, dy, dz) {
    if (clarao.t >= clarao.dura) return;
    clarao.x = x; clarao.y = y; clarao.z = z; clarao.dx = dx; clarao.dy = dy; clarao.dz = dz;
  }
  function tracar(x0, y0, z0, x1, y1, z1) {
    if (!garantir()) return;
    var i = proxT; proxT = (proxT + 1) % MAX_T;
    var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < 1.5) return;
    T0[i * 3] = x0; T0[i * 3 + 1] = y0; T0[i * 3 + 2] = z0; T1[i * 3] = x1; T1[i * 3 + 1] = y1; T1[i * 3 + 2] = z1;
    TT[i] = 0; TD[i] = 0.05 + Math.min(d, 60) / 420;
  }

  /** Mancha: disco irregular de raio `r` colado na superfície de normal (nx, ny, nz), por `segundos`. */
  function marcar(x, y, z, nx, ny, nz, r, hex, alfa, segundos, crescendo) {
    if (!garantir()) return;
    var i = proxM; proxM = (proxM + 1) % MAX_M;
    // base do plano: um eixo qualquer fora da normal e o produto vetorial dele
    var ax = Math.abs(ny) > 0.9 ? 1 : 0, ay = Math.abs(ny) > 0.9 ? 0 : 1;
    var ux = ay * nz, uy = -ax * nz, uz = ax * ny - ay * nx, m = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
    ux /= m; uy /= m; uz /= m;
    var wx = ny * uz - nz * uy, wy = nz * ux - nx * uz, wz = nx * uy - ny * ux;
    var b = i * 9;
    MB[b] = x + nx * 0.012; MB[b + 1] = y + ny * 0.012; MB[b + 2] = z + nz * 0.012;
    MB[b + 3] = ux; MB[b + 4] = uy; MB[b + 5] = uz; MB[b + 6] = wx; MB[b + 7] = wy; MB[b + 8] = wz;
    MT[i] = 0; MD[i] = segundos; MA[i] = alfa; MR[i] = r; MG[i] = crescendo || 0;
    MC[i * 3] = ((hex >> 16) & 255) / 255; MC[i * 3 + 1] = ((hex >> 8) & 255) / 255; MC[i * 3 + 2] = (hex & 255) / 255;
    for (var k = 0; k < 3; k++) MC[i * 3 + k] = Math.pow(MC[i * 3 + k], 2.2);
    desenharMancha(i);
    manchas.visible = true;
  }
  function desenharMancha(i) {
    var viva = MT[i] < MD[i], p = mPos.array, c = mCor.array, o = i * LADOS * 9, q = i * LADOS * 12, b = i * 9;
    var r = MR[i] * (MG[i] > 0 ? limitar(0.25 + MT[i] / MG[i] * 0.75, 0.25, 1) : 1);
    var a = viva ? MA[i] * limitar((MD[i] - MT[i]) / (MD[i] * 0.35), 0, 1) : 0;
    for (var k = 0; k < LADOS; k++) {
      for (var v = 0; v < 3; v++) {
        var ang = (k + (v === 2 ? 1 : 0)) % LADOS / LADOS * 6.2832, rr = v === 0 || !viva ? 0 : r * (0.8 + 0.28 * Math.sin(ang * 3 + i * 1.7));
        var cu = Math.cos(ang) * rr, cw = Math.sin(ang) * rr, j = o + (k * 3 + v) * 3, h = q + (k * 3 + v) * 4;
        for (var e = 0; e < 3; e++) { p[j + e] = MB[b + e] + MB[b + 3 + e] * cu + MB[b + 6 + e] * cw; c[h + e] = MC[i * 3 + e]; }
        c[h + 3] = v === 0 ? a : 0;
      }
    }
    mPos.needsUpdate = true; mCor.needsUpdate = true;
  }

  /** Cápsula ejetada da arma em (x, y, z), para a direita (rx, rz) de quem atira. */
  function capsula(x, y, z, rx, rz) {
    if (!garantir()) return;
    var i = proxC; proxC = (proxC + 1) % MAX_C;
    CX[i] = x; CY[i] = y; CZ[i] = z; CT[i] = 4; CG[i] = sorte() * 6;
    CVX[i] = rx * (1.3 + sorte() * 0.8) + s1() * 0.3; CVY[i] = 1.6 + sorte() * 0.9; CVZ[i] = rz * (1.3 + sorte() * 0.8) + s1() * 0.3;
    CCH[i] = Colisao.pisoEm(x, z, y) + 0.008;
    capsulas.visible = true;
  }

  // Material do que foi atingido: dá a cor da poeira, a marca e o som.
  function material(alvo) {
    var m = alvo.material || alvo.tipo || '';
    if (m === 'terreno' || m === 'terra' || m === 'grama') return 'terra';
    if (m.indexOf('madeira') >= 0 || m === 'arvore' || m === 'circulo' || m === 'tronco' || m === 'porta') return 'madeira';
    if (m.indexOf('metal') >= 0 || m === 'veiculo' || m === 'sucata' || m === 'cerca') return 'metal';
    return 'parede';
  }
  /** Normal da superfície atingida: a do raio, a do terreno, ou a face mais de frente para quem atirou. */
  function normalDe(alvo, dx, dy, dz, saida) {
    if (Number.isFinite(alvo.nx) && Number.isFinite(alvo.ny) && Number.isFinite(alvo.nz)) { saida.x = alvo.nx; saida.y = alvo.ny; saida.z = alvo.nz; return saida; }
    if (material(alvo) === 'terra') return Mundo.normal(alvo.x, alvo.z, saida);
    saida.x = 0; saida.y = 0; saida.z = 0;
    if (Math.abs(dx) > Math.abs(dz)) saida.x = dx > 0 ? -1 : 1; else saida.z = dz > 0 ? -1 : 1;
    return saida;
  }
  /** Tiro ou golpe que bateu no cenário. `alvo` é o que Colisao.raio devolveu. Devolve o nome do material. */
  function impacto(alvo, dx, dy, dz, forte) {
    var m = material(alvo), x = alvo.x, y = alvo.y, z = alvo.z;
    normalDe(alvo, dx, dy, dz, _n);
    var nx = _n.x, ny = _n.y, nz = _n.z, q = forte ? 1 : 0.6;
    x += nx * 0.03; y += ny * 0.03; z += nz * 0.03;
    if (m === 'terra') {
      soltar('poeira', Math.round(6 * q), x, y, z, nx * 0.6, 1, nz * 0.6, 1.9, 0.45);
      soltar('lasca', Math.round(5 * q), x, y, z, nx, 1.3, nz, 2.8, 0.6);
      marcar(alvo.x, alvo.y, alvo.z, nx, ny, nz, 0.1, 0x2e2418, 0.7, 14);
    } else if (m === 'madeira') {
      soltar('lasca', Math.round(8 * q), x, y, z, nx, ny + 0.4, nz, 2.6, 0.7);
      soltar('poeira', 3, x, y, z, nx, ny + 0.2, nz, 1, 0.4);
      marcar(alvo.x, alvo.y, alvo.z, nx, ny, nz, 0.05, 0x17100a, 0.95, 20);
    } else if (m === 'metal') {
      soltar('faisca', Math.round(14 * q), x, y, z, nx, ny + 0.35, nz, 4.4, 0.8);
      marcar(alvo.x, alvo.y, alvo.z, nx, ny, nz, 0.045, 0x101113, 0.95, 20);
    } else {
      soltar('reboco', Math.round(6 * q), x, y, z, nx, ny + 0.2, nz, 1.7, 0.45);
      soltar('faisca', Math.round(3 * q), x, y, z, nx, ny + 0.3, nz, 3, 0.8);
      marcar(alvo.x, alvo.y, alvo.z, nx, ny, nz, 0.065, 0x2a2723, 0.9, 20);
    }
    return m;
  }

  /** Respingo de água de um Afogado atingido; `forca` 0..1. (dx, dz) = para onde vai o golpe. */
  function respingo(x, y, z, dx, dz, forca) {
    var n = Math.round(7 + forca * 11);
    soltar('agua', n, x, y, z, dx * 0.7, 0.5, dz * 0.7, 2.2 + forca * 1.8, 0.6);
    soltar('agua', Math.round(n * 0.4), x, y, z, -dx * 0.5, 0.6, -dz * 0.5, 1.8, 0.5);
    soltar('nevoa', 2 + Math.round(forca * 3), x, y, z, dx * 0.4, 0.25, dz * 0.4, 1.2, 0.35);
  }
  /** Poça no chão embaixo do corpo caído. */
  function poca(x, z, raio, segundos) {
    Mundo.normal(x, z, _n);
    marcar(x, Mundo.altura(x, z) + 0.01, z, _n.x, _n.y, _n.z, raio, 0x26333a, 0.62, segundos, 3);
  }

  var _cam = { x: 0, y: 0, z: 0 };
  function vert(o, x, y, z, r, g, b) {
    var p = bPos.array, c = bCor.array; o *= 3;
    p[o] = x; p[o + 1] = y; p[o + 2] = z; c[o] = r; c[o + 1] = g; c[o + 2] = b;
  }
  // Estrela de `pontas` com o centro branco e a borda preta (no aditivo, preto = nada), no plano (u, w).
  function estrela(o, tri, x, y, z, ux, uy, uz, wx, wy, wz, r, brilhoC, giro, cava) {
    for (var k = 0; k < tri; k++) {
      var a0 = giro + k / tri * 6.2832, a1 = giro + (k + 1) / tri * 6.2832, r0 = (k & 1) ? r * cava : r * (0.8 + 0.2 * Math.sin(k * 2.3 + giro)), r1 = (k & 1) ? r * (0.8 + 0.2 * Math.sin((k + 1 === tri ? 0 : k + 1) * 2.3 + giro)) : r * cava;
      vert(o++, x, y, z, 2.6 * brilhoC, 1.7 * brilhoC, 0.75 * brilhoC);
      vert(o++, x + (ux * Math.cos(a0) + wx * Math.sin(a0)) * r0, y + (uy * Math.cos(a0) + wy * Math.sin(a0)) * r0, z + (uz * Math.cos(a0) + wz * Math.sin(a0)) * r0, 0, 0, 0);
      vert(o++, x + (ux * Math.cos(a1) + wx * Math.sin(a1)) * r1, y + (uy * Math.cos(a1) + wy * Math.sin(a1)) * r1, z + (uz * Math.cos(a1) + wz * Math.sin(a1)) * r1, 0, 0, 0);
    }
    return o;
  }

  function atualizarBrilho(dt) {
    var o = 0, viva = false, k, i, C = clarao;
    if (C.t < C.dura) {
      viva = true;
      var luz = 1 - C.t / C.dura * 0.6, r = C.tam * (0.75 + C.t / C.dura * 0.5);
      // plano de frente (perpendicular ao cano) e plano deitado ao longo do cano, para se ver de lado
      var m = Math.sqrt(C.dx * C.dx + C.dz * C.dz) || 1, ux = C.dz / m, uz = -C.dx / m;
      var wx = C.dy * uz, wy = C.dz * ux - C.dx * uz, wz = -C.dy * ux;
      o = estrela(o, 14, C.x, C.y, C.z, ux, 0, uz, wx, wy, wz, r, luz, C.giro, 0.42);
      o = estrela(o, 12, C.x + C.dx * r * 0.7, C.y + C.dy * r * 0.7, C.z + C.dz * r * 0.7, C.dx * 1.6, C.dy * 1.6, C.dz * 1.6, wx * 0.45, wy * 0.45, wz * 0.45, r, luz * 0.8, 0, 0.7);
      C.t += dt;
    }
    while (o < TRI_CLARAO * 3) vert(o++, 0, 0, 0, 0, 0, 0);
    for (i = 0; i < MAX_T; i++) {
      if (TT[i] >= TD[i]) { for (k = 0; k < 6; k++) vert(o++, 0, 0, 0, 0, 0, 0); continue; }
      viva = true;
      var j = i * 3, f1 = limitar((TT[i] + 0.016) / (TD[i] - 0.03), 0, 1), f0 = limitar(f1 - 0.45, 0, 1), L = 1 - TT[i] / TD[i] * 0.5;
      var ex = T1[j] - T0[j], ey = T1[j + 1] - T0[j + 1], ez = T1[j + 2] - T0[j + 2];
      var ax = T0[j] + ex * f0, ay = T0[j + 1] + ey * f0, az = T0[j + 2] + ez * f0, bx = T0[j] + ex * f1, by = T0[j + 1] + ey * f1, bz = T0[j + 2] + ez * f1;
      // largura sempre de frente para a câmera
      var vxx = ax - _cam.x, vyy = ay - _cam.y, vzz = az - _cam.z, sx = ey * vzz - ez * vyy, sy = ez * vxx - ex * vzz, sz = ex * vyy - ey * vxx, q = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
      var g = 0.012 / q; sx *= g; sy *= g; sz *= g;
      vert(o++, ax - sx, ay - sy, az - sz, 0, 0, 0); vert(o++, ax + sx, ay + sy, az + sz, 0, 0, 0); vert(o++, bx + sx, by + sy, bz + sz, 1.8 * L, 1.25 * L, 0.6 * L);
      vert(o++, ax - sx, ay - sy, az - sz, 0, 0, 0); vert(o++, bx + sx, by + sy, bz + sz, 1.8 * L, 1.25 * L, 0.6 * L); vert(o++, bx - sx, by - sy, bz - sz, 1.8 * L, 1.25 * L, 0.6 * L);
      TT[i] += dt;
    }
    if (viva || brilho.visible) { bPos.needsUpdate = true; bCor.needsUpdate = true; }
    brilho.visible = viva;
  }

  function atualizar(dt) {
    if (!pronto) return;
    var cam = Palco.camera, i, n = 0;
    if (cam) { _cam.x = cam.position.x; _cam.y = cam.position.y; _cam.z = cam.position.z; }
    var P = aPos.array, C = aCor.array, S = aTam.array;
    for (i = 0; i < MAX_P; i++) {
      if (idade[i] >= dura[i]) { S[i] = 0; continue; }
      n++;
      idade[i] += dt;
      var fr = Math.max(0, 1 - freio[i] * dt);
      vx[i] *= fr; vz[i] *= fr; vy[i] = vy[i] * fr - peso[i] * dt;
      px[i] += vx[i] * dt; py[i] += vy[i] * dt; pz[i] += vz[i] * dt;
      if (py[i] < chaoP[i] + 0.01) { py[i] = chaoP[i] + 0.01; vx[i] *= 0.5; vz[i] *= 0.5; vy[i] = 0; }
      var f = idade[i] / dura[i], a = opaco[i] * (f > 0.6 ? (1 - f) / 0.4 : 1);
      if (opaco[i] >= 1) a = f < 0.95 ? 1 : 0.81;
      P[i * 3] = px[i]; P[i * 3 + 1] = py[i]; P[i * 3 + 2] = pz[i];
      C[i * 4] = CORES_P[i * 3]; C[i * 4 + 1] = CORES_P[i * 3 + 1]; C[i * 4 + 2] = CORES_P[i * 3 + 2]; C[i * 4 + 3] = Math.max(0, a);
      tam[i] += cresce[i] * dt * (1 - f); S[i] = idade[i] >= dura[i] ? 0 : tam[i];
    }
    if (n || vivasP) { aPos.needsUpdate = aCor.needsUpdate = aTam.needsUpdate = true; }
    vivasP = n; pontos.visible = n > 0;
    pontos.material.uniforms.alto.value = tela.height * 0.5; // metros → pixels do ponto

    atualizarBrilho(dt);

    n = 0;
    for (i = 0; i < MAX_M; i++) {
      if (MT[i] >= MD[i]) continue;
      n++;
      var antes = MT[i]; MT[i] += dt;
      // só refaz a mancha enquanto ela muda: crescendo ou sumindo
      if (antes < MG[i] || MT[i] > MD[i] * 0.65) desenharMancha(i);
    }
    vivasM = n; manchas.visible = n > 0;

    n = 0;
    for (i = 0; i < MAX_C; i++) {
      if (CT[i] <= 0) continue;
      n++; CT[i] -= dt;
      if (CT[i] <= 0) { capsulas.setMatrixAt(i, NADA); capsulas.instanceMatrix.needsUpdate = true; continue; }
      if (CVX[i] === 0 && CVZ[i] === 0 && CY[i] <= CCH[i]) continue; // parada no chão
      CVY[i] -= 9.8 * dt; CX[i] += CVX[i] * dt; CY[i] += CVY[i] * dt; CZ[i] += CVZ[i] * dt; CG[i] += 14 * dt;
      if (CY[i] < CCH[i]) { CY[i] = CCH[i]; if (CVY[i] < -1) { CVY[i] *= -0.35; CVX[i] *= 0.5; CVZ[i] *= 0.5; } else { CVX[i] = 0; CVZ[i] = 0; CVY[i] = 0; } }
      _e.set(CVX[i] === 0 ? 1.57 : CG[i], CG[i] * 0.7, 0); _m.makeRotationFromEuler(_e); _m.setPosition(CX[i], CY[i], CZ[i]);
      capsulas.setMatrixAt(i, _m); capsulas.instanceMatrix.needsUpdate = true;
    }
    vivasC = n; capsulas.visible = n > 0;
  }

  Sistemas.registrar({
    nome: 'efeitos', ordem: 58,
    iniciar: garantir,
    novaPartida: function () { garantir(); limpar(); },
    atualizar: atualizar,
    descartar: function () {
      if (!pronto) return;
      [pontos, brilho, manchas].forEach(function (m) { cenaDona.remove(m); m.geometry.dispose(); m.material.dispose(); });
      cenaDona.remove(capsulas); capsulas.geometry.dispose(); capsulas.dispose();
      pronto = false;
    },
  });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.efeitos = function () {
    return { particulas: vivasP, manchas: vivasM, capsulas: vivasC, clarao: clarao.t < clarao.dura, teto: [MAX_P, MAX_T, MAX_M, MAX_C],
      chamadas: pronto ? [pontos, brilho, manchas, capsulas].filter(function (m) { return m.visible; }).length : 0 };
  };

  return {
    clarao: acender, seguirClarao: seguir, tracante: tracar, marca: marcar, capsula: capsula, impacto: impacto,
    respingo: respingo, poca: poca, soltar: soltar, limpar: limpar, preparar: garantir,
  };
})();
