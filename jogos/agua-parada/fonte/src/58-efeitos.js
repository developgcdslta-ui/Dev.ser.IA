// Efeitos: o que faz o combate aparecer. Clarão e traçante, faísca, poeira, respingo de água, cápsula, lasca
// e marca de impacto. Tudo em reservas de tamanho fixo e no máximo 4 chamadas de desenho, e só enquanto
// houver algo à mostra:
//   1 partículas (pontos)   2 brilho aditivo (clarão, traçantes e faíscas em risco)   3 manchas no chão e na
//   parede   4 miudezas que caem e quicam (cápsula, cartucho, pente vazio, lasca de madeira, caco)
// Reserva cheia: o mais velho dá lugar ao novo. Nada de textura: a forma sai da cor por vértice ou do ponto.
// Nunca há sangue: Afogado solta água.
var Efeitos = (function () {
  var MAX_P = 220, MAX_T = 14, MAX_M = 48, MAX_C = 30, MAX_F = 22;
  var LADOS = 7;                       // a mancha é um leque de 7 lados com a borda transparente
  var TRI_CLARAO = 78;                 // clarão: estrela de frente e labareda ao longo do cano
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
    faisca: [2.6, 1.5, 0.5, 1, 0.022, 0, 0.24, 9, 1.5],
    poeira: [0.36, 0.29, 0.2, 0.5, 0.16, 1.0, 0.85, 0.5, 4],
    terra: [0.13, 0.095, 0.06, 1, 0.034, 0, 0.7, 10, 0.8],
    serragem: [0.5, 0.36, 0.2, 0.5, 0.1, 0.7, 0.55, 0.8, 4],
    lasca: [0.22, 0.14, 0.08, 1, 0.045, 0, 0.6, 10, 1],
    reboco: [0.5, 0.46, 0.4, 0.6, 0.14, 0.7, 0.6, 1.2, 4],
    agua: [0.2, 0.27, 0.29, 0.85, 0.026, 0, 0.6, 9.5, 0.6],
    nevoa: [0.36, 0.43, 0.45, 0.4, 0.14, 1.1, 0.36, 0.6, 3],
    fumaca: [0.55, 0.55, 0.55, 0.13, 0.05, 0.55, 0.7, -0.5, 3],
    fio: [0.6, 0.6, 0.6, 0.12, 0.022, 0.16, 0.75, -0.55, 1.6],
    fogo: [1.9, 0.52, 0.07, 0.66, 0.13, 1.0, 0.42, -1.8, 1.4],
    folha: [0.13, 0.16, 0.06, 1, 0.05, 0, 0.8, 5, 2.5],
    // explosão e fogo no chão: o rolo escuro que sobe, a chama miúda do pavio
    fumo: [0.06, 0.056, 0.052, 0.3, 0.6, 1.1, 1.9, -1.1, 2.4], pavio: [2.2, 0.95, 0.22, 0.75, 0.035, 0.08, 0.17, -2.2, 1.5],
  };
  var CORES_P = new Float32Array(MAX_P * 3);
  // ── brilho ───────────────────────────────────────────────────────────────────────────────
  var brilho = null, bPos, bCor;
  var clarao = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 1, t: 1, dura: 0.06, tam: 0.3, giro: 0, forma: 0, vira: 0 };
  var fumega = { t: 0, proxima: 0, x: 0, y: 0, z: 0 };         // o fio de fumaça que sobra na boca do cano
  // faíscas em risco: posição e velocidade; o risco é o caminho do último instante
  var FX = new Float32Array(MAX_F * 3), FV = new Float32Array(MAX_F * 3), FT = new Float32Array(MAX_F), FD = new Float32Array(MAX_F), proxF = 0;
  var T0 = new Float32Array(MAX_T * 3), T1 = new Float32Array(MAX_T * 3), TT = new Float32Array(MAX_T), TD = new Float32Array(MAX_T), proxT = 0;
  // ── manchas ──────────────────────────────────────────────────────────────────────────────
  var manchas = null, mPos, mCor, MT = new Float32Array(MAX_M), MD = new Float32Array(MAX_M), MA = new Float32Array(MAX_M), MR = new Float32Array(MAX_M), MG = new Float32Array(MAX_M);
  var MC = new Float32Array(MAX_M * 3), MB = new Float32Array(MAX_M * 9), proxM = 0, vivasM = 0;
  // ── cápsulas ─────────────────────────────────────────────────────────────────────────────
  var capsulas = null, CX = new Float32Array(MAX_C), CY = new Float32Array(MAX_C), CZ = new Float32Array(MAX_C), CVX = new Float32Array(MAX_C), CVY = new Float32Array(MAX_C), CVZ = new Float32Array(MAX_C);
  var CT = new Float32Array(MAX_C), CG = new Float32Array(MAX_C), CCH = new Float32Array(MAX_C), CTIPO = new Uint8Array(MAX_C), CQ = new Uint8Array(MAX_C), proxC = 0, vivasC = 0;
  // miudezas: [raio, comprimento, cor, segundos, quique, giro]
  var MIUDOS = {
    curta: [0.0048, 0.02, 0xc9a24a, 5, 0.42, 15], longa: [0.0056, 0.044, 0xc9a24a, 5, 0.42, 13], cartucho: [0.0104, 0.058, 0x9a3a2a, 6, 0.32, 9], granada: [0.021, 0.06, 0xb89a45, 6, 0.3, 7],
    pente: [0.017, 0.12, 0x26292a, 7, 0.16, 3], cilindro: [0.034, 0.22, 0x7d3a2e, 7, 0.16, 2], lasca: [0.0045, 0.05, 0xb08a5a, 2.2, 0.2, 17], caco: [0.009, 0.014, 0x8d8778, 2.4, 0.25, 12], vidro: [0.011, 0.02, 0x6f7f58, 4, 0.3, 15],
  };
  var NOMES_M = Object.keys(MIUDOS), corM = new THREE.Color(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), corE = new THREE.Vector3();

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

    var nb = (TRI_CLARAO + MAX_T * 2 + MAX_F) * 3;
    g = new THREE.BufferGeometry();
    bPos = dinamico(new Float32Array(nb * 3), 3); bCor = dinamico(new Float32Array(nb * 3), 3);
    g.setAttribute('position', bPos); g.setAttribute('color', bCor);
    brilho = malha(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), 'brilho', 7);

    g = new THREE.BufferGeometry();
    mPos = dinamico(new Float32Array(MAX_M * LADOS * 9), 3); mCor = dinamico(new Float32Array(MAX_M * LADOS * 12), 4);
    g.setAttribute('position', mPos); g.setAttribute('color', mCor);
    manchas = malha(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 'manchas', 2);

    var c = Malhas.prisma(6, 1, 1, 0xffffff);
    c.translate(0, -0.5, 0);
    capsulas = new THREE.InstancedMesh(c, Malhas.material('cenario'), MAX_C);
    capsulas.name = 'efeitos-capsulas'; capsulas.frustumCulled = false; capsulas.matrixAutoUpdate = false; capsulas.visible = false;
    for (i = 0; i < MAX_C; i++) { capsulas.setMatrixAt(i, NADA); capsulas.setColorAt(i, corM.set(0xffffff)); }
    capsulas.instanceColor.setUsage(THREE.DynamicDrawUsage);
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
    for (i = 0; i < MAX_F; i++) FT[i] = FD[i] = 0;
    fumega.t = 0;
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

  /**
   * Clarão na boca da arma, virado para (dx, dy, dz). Um de cada vez: o novo substitui o velho. A forma é
   * sorteada a cada tiro sem repetir a última: estrela, línguas compridas ou bola rasgada.
   */
  function acender(x, y, z, dx, dy, dz, tamanho) {
    if (!garantir()) return;
    clarao.x = x; clarao.y = y; clarao.z = z; clarao.dx = dx; clarao.dy = dy; clarao.dz = dz;
    clarao.t = 0; clarao.tam = tamanho * (0.85 + sorte() * 0.3); clarao.giro = sorte() * 6.28; clarao.dura = 0.055;
    clarao.forma = (clarao.forma + 1 + Math.floor(sorte() * 2)) % 3;
    soltar('luz', 1, x, y, z, 0, 0, 0, 0, 0); tam[(proxP + MAX_P - 1) % MAX_P] = tamanho * 4.2;
    soltar('fumaca', 3 + Math.round(tamanho * 14), x + dx * tamanho, y + dy * tamanho, z + dz * tamanho, dx * 0.9, 0.3, dz * 0.9, 1.2, 0.25);
    fumega.t = 0.55 + tamanho * 2; fumega.proxima = 0.07; fumega.x = x; fumega.y = y; fumega.z = z;
  }
  /** O clarão acompanha a boca da arma enquanto dura (a câmera se mexe). */
  function seguir(x, y, z, dx, dy, dz) {
    fumega.x = x; fumega.y = y; fumega.z = z;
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

  /**
   * Miudeza que cai, gira e quica: sai de (x, y, z) com a velocidade (vx, vy, vz). `tipo` em MIUDOS:
   * 'curta' (padrão), 'longa', 'cartucho', 'granada', 'pente', 'cilindro', 'lasca', 'caco'.
   */
  function capsula(x, y, z, vx, vy, vz, tipo) {
    if (!garantir()) return;
    var i = proxC, k = NOMES_M.indexOf(tipo); proxC = (proxC + 1) % MAX_C;
    if (k < 0) k = 0;
    var T = MIUDOS[NOMES_M[k]];
    CTIPO[i] = k; CQ[i] = 0;
    CX[i] = x; CY[i] = y; CZ[i] = z; CT[i] = T[3] * (0.8 + sorte() * 0.4); CG[i] = sorte() * 6;
    CVX[i] = vx + s1() * 0.15; CVY[i] = vy; CVZ[i] = vz + s1() * 0.15;
    CCH[i] = Colisao.pisoEm(x, z, y) + T[0];
    capsulas.setColorAt(i, corM.set(T[2])); capsulas.instanceColor.needsUpdate = true;
    capsulas.visible = true;
  }
  /** `n` faíscas em risco saindo de (x, y, z) para (dx, dy, dz). */
  function riscar(n, x, y, z, dx, dy, dz, forca) {
    if (!garantir()) return;
    for (var k = 0; k < n; k++) {
      var i = proxF; proxF = (proxF + 1) % MAX_F;
      var f = forca * (0.4 + sorte() * 0.9);
      FX[i * 3] = x; FX[i * 3 + 1] = y; FX[i * 3 + 2] = z;
      FV[i * 3] = (dx + s1() * 0.85) * f; FV[i * 3 + 1] = (dy + s1() * 0.85) * f; FV[i * 3 + 2] = (dz + s1() * 0.85) * f;
      FT[i] = 0; FD[i] = 0.12 + sorte() * 0.2;
    }
  }

  // Material do que foi atingido: dá a cor da poeira, a marca e o som.
  function material(alvo) {
    var m = alvo.material || alvo.tipo || '';
    if (m === 'terreno' || m === 'terra' || m === 'grama') return 'terra';
    if (m.indexOf('madeira') >= 0 || m === 'arvore' || m === 'circulo' || m === 'tronco' || m === 'porta') return 'madeira';
    if (m.indexOf('metal') >= 0 || m === 'veiculo' || m === 'sucata' || m === 'cerca') return 'metal';
    return 'parede';
  }
  /** Dentro do túnel o chão é a pista, e não o morro de cima. */
  function normalDoChao(x, y, z, n) { if (typeof Tunel !== 'undefined' && Tunel.coberto(x, y, z)) { n.x = 0; n.y = 1; n.z = 0; return n; } return Mundo.normal(x, z, n); }
  /** Normal da superfície atingida: a do raio, a do terreno, ou a face mais de frente para quem atirou. */
  function normalDe(alvo, dx, dy, dz, saida) {
    if (Number.isFinite(alvo.nx) && Number.isFinite(alvo.ny) && Number.isFinite(alvo.nz)) { saida.x = alvo.nx; saida.y = alvo.ny; saida.z = alvo.nz; return saida; }
    if (material(alvo) === 'terra') return normalDoChao(alvo.x, Number.isFinite(alvo.y) ? alvo.y : Mundo.altura(alvo.x, alvo.z), alvo.z, saida);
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
    var k, n;
    if (m === 'terra') {                                          // jorro de terra e poeira que fica no ar
      soltar('terra', Math.round(9 * q), x, y, z, nx * 0.7 - dx * 0.25, 1.35, nz * 0.7 - dz * 0.25, 2.9, 0.45);
      soltar('poeira', Math.round(6 * q), x, y, z, nx * 0.6, 1, nz * 0.6, 1.9, 0.45);
      marcar(alvo.x, alvo.y, alvo.z, nx, ny, nz, 0.13, 0x4a3a26, 0.45, 14); marcar(alvo.x, alvo.y, alvo.z, nx, ny, nz, 0.055, 0x15100a, 0.9, 14);
    } else if (m === 'madeira') {                                 // lascas que voam e caem, serragem, miolo claro no furo
      n = Math.round(6 * q);
      for (k = 0; k < n; k++) capsula(x, y, z, nx * (1 + sorte() * 1.8) + s1() * 0.9, 0.5 + sorte() * 1.9, nz * (1 + sorte() * 1.8) + s1() * 0.9, 'lasca');
      soltar('serragem', 3 + Math.round(2 * q), x, y, z, nx, ny + 0.25, nz, 1.3, 0.4);
      marcar(alvo.x, alvo.y, alvo.z, nx, ny, nz, 0.058, 0xc09a66, 0.85, 20); marcar(alvo.x, alvo.y, alvo.z, nx, ny, nz, 0.03, 0x0d0806, 1, 20);
    } else if (m === 'metal') {                                   // chuva de faíscas em risco e a chapa amassada, com a tinta aberta
      riscar(Math.round(15 * q), x, y, z, nx - dx * 0.2, ny + 0.3, nz - dz * 0.2, 6.5);
      soltar('faisca', Math.round(3 * q), x, y, z, nx, ny + 0.35, nz, 3.6, 0.8); soltar('luz', 1, x, y, z, 0, 0, 0, 0, 0); tam[(proxP + MAX_P - 1) % MAX_P] = 0.28 * q;
      marcar(alvo.x, alvo.y, alvo.z, nx, ny, nz, 0.05, 0xaab0b0, 0.75, 20); marcar(alvo.x, alvo.y, alvo.z, nx, ny, nz, 0.026, 0x08090a, 1, 20);
    } else {
      soltar('reboco', Math.round(6 * q), x, y, z, nx, ny + 0.2, nz, 1.7, 0.45); riscar(Math.round(3 * q), x, y, z, nx, ny + 0.3, nz, 4);
      n = Math.round(4 * q); for (k = 0; k < n; k++) capsula(x, y, z, nx * (0.8 + sorte() * 1.4) + s1() * 0.7, 0.4 + sorte() * 1.4, nz * (0.8 + sorte() * 1.4) + s1() * 0.7, 'caco');
      marcar(alvo.x, alvo.y, alvo.z, nx, ny, nz, 0.085, 0xb9b2a2, 0.6, 20); marcar(alvo.x, alvo.y, alvo.z, nx, ny, nz, 0.034, 0x191613, 1, 20);
    }
    return m;
  }

  /** Respingo de água de um Afogado atingido; `forca` 0..1. (dx, dz) = para onde vai o golpe. */
  function respingo(x, y, z, dx, dz, forca) {
    var n = Math.round(7 + forca * 11);
    soltar('agua', n, x, y, z, dx * 0.7, 0.5, dz * 0.7, 2.2 + forca * 1.8, 0.6);
    soltar('agua', Math.round(n * 0.4), x, y, z, -dx * 0.5, 0.6, -dz * 0.5, 1.8, 0.5);
    soltar('agua', Math.round(n * 0.35), x, y, z, dx * 0.1, 1.5, dz * 0.1, 2.0 + forca, 0.35);   // coroa para cima, que chove de volta
    soltar('nevoa', 2 + Math.round(forca * 3), x, y, z, dx * 0.4, 0.25, dz * 0.4, 1.2, 0.35);
  }
  /** Poça no chão embaixo do corpo caído. */
  function poca(x, z, raio, segundos) {
    normalDoChao(x, Mundo.altura(x, z), z, _n);
    marcar(x, Mundo.altura(x, z) + 0.01, z, _n.x, _n.y, _n.z, raio, 0x26333a, 0.62, segundos, 3);
  }

  var _cam = { x: 0, y: 0, z: 0 };
  function vert(o, x, y, z, r, g, b) {
    var p = bPos.array, c = bCor.array; o *= 3;
    p[o] = x; p[o + 1] = y; p[o + 2] = z; c[o] = r; c[o + 1] = g; c[o + 2] = b;
  }
  // Estrela de `pontas` com o centro branco e a borda preta (no aditivo, preto = nada), no plano (u, w).
  // Miolo quase branco e pequeno, meio laranja e ponta que se apaga: 3 triângulos por gomo, sem borda dura.
  function ponta(k, tri, r, cava, giro) { k %= tri; return (k & 1) ? r * cava : r * (0.68 + 0.32 * Math.sin(k * 2.3 + giro * 3)); }
  function estrela(o, tri, x, y, z, ux, uy, uz, wx, wy, wz, r, brilhoC, giro, cava) {
    var B = brilhoC, M = 0.42, a = 0.55 * B, b = 0.25 * B, c = 0.055 * B;
    for (var k = 0; k < tri; k++) {
      var a0 = giro + k / tri * 6.2832, a1 = giro + (k + 1) / tri * 6.2832, r0 = ponta(k, tri, r, cava, giro), r1 = ponta(k + 1, tri, r, cava, giro);
      var c0 = Math.cos(a0) * r0, s0 = Math.sin(a0) * r0, c1 = Math.cos(a1) * r1, s1b = Math.sin(a1) * r1;
      var ax = ux * c0 + wx * s0, ay = uy * c0 + wy * s0, az = uz * c0 + wz * s0, bx = ux * c1 + wx * s1b, by = uy * c1 + wy * s1b, bz = uz * c1 + wz * s1b;
      vert(o++, x, y, z, 2.4 * B, 1.8 * B, 0.95 * B); vert(o++, x + ax * M, y + ay * M, z + az * M, a, b, c); vert(o++, x + bx * M, y + by * M, z + bz * M, a, b, c);
      vert(o++, x + ax * M, y + ay * M, z + az * M, a, b, c); vert(o++, x + ax, y + ay, z + az, 0, 0, 0); vert(o++, x + bx, y + by, z + bz, 0, 0, 0);
      vert(o++, x + ax * M, y + ay * M, z + az * M, a, b, c); vert(o++, x + bx, y + by, z + bz, 0, 0, 0); vert(o++, x + bx * M, y + by * M, z + bz * M, a, b, c);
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
      // estrela de 7 pontas · 5 línguas compridas e desiguais · bola rasgada, quase cheia
      var F = C.forma, n1 = F === 1 ? 10 : 14, cava = F === 0 ? 0.46 : F === 1 ? 0.3 : 0.8, abre = F === 1 ? 1.3 : F === 2 ? 0.95 : 1.15, longa = F === 2 ? 1.15 : F === 1 ? 2.1 : 1.6;
      o = estrela(o, n1, C.x, C.y, C.z, ux, 0, uz, wx, wy, wz, r * abre, luz, F === 1 ? 0.5 + C.giro * 0.12 : C.giro, cava);
      o = estrela(o, 12, C.x + C.dx * r * longa * 0.45, C.y + C.dy * r * longa * 0.45, C.z + C.dz * r * longa * 0.45, C.dx * longa, C.dy * longa, C.dz * longa, wx * 0.42, wy * 0.42, wz * 0.42, r, luz * 0.8, 0, F === 1 ? 0.5 : 0.7);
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
    for (i = 0; i < MAX_F; i++) {
      if (FT[i] >= FD[i]) { vert(o++, 0, 0, 0, 0, 0, 0); vert(o++, 0, 0, 0, 0, 0, 0); vert(o++, 0, 0, 0, 0, 0, 0); continue; }
      viva = true; j = i * 3; FT[i] += dt;
      FV[j + 1] -= 9 * dt; FX[j] += FV[j] * dt; FX[j + 1] += FV[j + 1] * dt; FX[j + 2] += FV[j + 2] * dt;
      var fx = FX[j], fy = FX[j + 1], fz = FX[j + 2], cx = fx - _cam.x, cy = fy - _cam.y, cz = fz - _cam.z, rr = 0.03, B = 1 - FT[i] / FD[i];
      var tx = FV[j + 1] * cz - FV[j + 2] * cy, ty = FV[j + 2] * cx - FV[j] * cz, tz = FV[j] * cy - FV[j + 1] * cx, tq = 0.0045 / (Math.sqrt(tx * tx + ty * ty + tz * tz) || 1);
      vert(o++, fx + tx * tq, fy + ty * tq, fz + tz * tq, 3.2 * B, 1.9 * B, 0.7 * B); vert(o++, fx - tx * tq, fy - ty * tq, fz - tz * tq, 3.2 * B, 1.9 * B, 0.7 * B);
      vert(o++, fx - FV[j] * rr, fy - FV[j + 1] * rr, fz - FV[j + 2] * rr, 0.5 * B, 0.12 * B, 0);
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

    if (fumega.t > 0) { fumega.t -= dt; fumega.proxima -= dt; if (fumega.proxima <= 0) { fumega.proxima = 0.045; soltar('fio', 1, fumega.x, fumega.y + 0.004, fumega.z, 0, 1, 0, 0.35, 0.25); } }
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
      if (CQ[i] > 6) continue;                                   // parada no chão
      var T = MIUDOS[NOMES_M[CTIPO[i]]];
      CVY[i] -= 9.8 * dt; CX[i] += CVX[i] * dt; CY[i] += CVY[i] * dt; CZ[i] += CVZ[i] * dt; CG[i] += T[5] * dt * (CQ[i] ? 0.6 : 1);
      if (CY[i] < CCH[i]) {
        CY[i] = CCH[i]; CQ[i]++;
        if (CVY[i] < -0.7 && CQ[i] < 5) { CVY[i] *= -T[4]; CVX[i] = CVX[i] * 0.55 + s1() * 0.25; CVZ[i] = CVZ[i] * 0.55 + s1() * 0.25; }
        else { CVX[i] = 0; CVZ[i] = 0; CVY[i] = 0; CQ[i] = 9; }
      }
      _e.set(CQ[i] > 6 ? 1.5708 : CG[i], CG[i] * 0.7, 0, 'YXZ'); _m.compose(_v.set(CX[i], CY[i], CZ[i]), _q.setFromEuler(_e), corE.set(T[0], T[1], T[0]));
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
    respingo: respingo, poca: poca, riscar: riscar, soltar: soltar, limpar: limpar, preparar: garantir,
  };
})();
