// Sombra de contato dos personagens: sem ela o corpo parece flutuar. Todas as manchas (jogador e Afogados) saem numa
// chamada só, deitadas na ladeira e esticadas para longe do sol. O jogador deixa a dele em `Jogador.sombra` (posição,
// escala, visível); os Afogados contam os seus em `Afogados.assentar(fn)`.
/* global THREE, Palco, Mundo, Sistemas, Jogador, Afogados, Malhas */
var Sombras = (function () {
  'use strict';
  var MAX = 42, LONGE = 34, malha = null, P, C, n = 0, cam = null, forca = 1, sx = 0, sz = 1, N = { x: 0, y: 1, z: 0 };
  var CANTOS = [-1, -1, 1, -1, 1, 1, -1, 1];

  function criar() {
    var g = new THREE.BufferGeometry(), uv = new Float32Array(MAX * 8), ix = new Uint16Array(MAX * 6), i, k;
    P = new Float32Array(MAX * 12); C = new Float32Array(MAX * 16).fill(1);
    for (i = 0; i < MAX; i++) {
      for (k = 0; k < 4; k++) { uv[i * 8 + k * 2] = (CANTOS[k * 2] + 1) / 2; uv[i * 8 + k * 2 + 1] = (CANTOS[k * 2 + 1] + 1) / 2; }
      [0, 2, 1, 0, 3, 2].forEach(function (v, j) { ix[i * 6 + j] = i * 4 + v; });
    }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(C, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    var m = new THREE.MeshBasicMaterial({ map: mancha(), vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; m.name = 'sombras';
    malha = new THREE.Mesh(g, m);
    malha.name = 'sombras'; malha.frustumCulled = false; malha.matrixAutoUpdate = false; malha.userData.semSombra = true;
    Palco.cena.add(malha);
  }
  /** Miolo escuro sob os pés e a penumbra larga em volta, em preto puro: com qualquer cor, de noite ela ficaria mais clara que o chão. */
  function mancha() {
    var c = document.createElement('canvas'), g, r;
    c.width = c.height = 64; g = c.getContext('2d'); r = g.createRadialGradient(32, 26, 1, 32, 32, 31);
    [[0, 0.82], [0.22, 0.66], [0.5, 0.34], [0.78, 0.1], [1, 0]].forEach(function (q) { r.addColorStop(q[0], 'rgba(0,0,0,' + q[1] + ')'); });
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }
  /** Uma mancha no chão em (x, y, z). `raio` em metros; `peso` 0..1. */
  function por(x, y, z, raio, peso) {
    var dx = x - cam.x, dz = z - cam.z, d = Math.sqrt(dx * dx + dz * dz);
    if (n >= MAX || d > LONGE || peso <= 0) return;
    Mundo.normal(x, z, N);
    var ix = 0, iz = 0, a = Math.min(1, (LONGE - d) / 10) * peso * forca, k, v = n * 4;
    if (Math.abs(y - Mundo.altura(x, z)) < 0.12) { ix = -N.x / N.y; iz = -N.z / N.y; }     // dentro de casa o piso é plano
    for (k = 0; k < 4; k++) {
      var l = CANTOS[k * 2] * raio * 0.82, c = CANTOS[k * 2 + 1] * raio * 1.3 + raio * 0.24, ox = sz * l + sx * c, oz = -sx * l + sz * c, o = (v + k) * 3;
      P[o] = x + ox; P[o + 1] = y + 0.03 + ox * ix + oz * iz; P[o + 2] = z + oz;
      C[(v + k) * 4 + 3] = a;
    }
    n++;
  }
  function atualizar() {
    if (!malha) return;
    var d = Palco.direcaoSol, h = Math.sqrt(d.x * d.x + d.z * d.z) || 1, J = Jogador.sombra;
    sx = -d.x / h; sz = -d.z / h; cam = Jogador.pos; n = 0;
    forca = (Palco.sombraLigada ? 0.5 : 1) * (Palco.clima ? 0.6 + 0.4 * Palco.clima[32] : 1);
    if (J && J.visible) por(J.position.x, J.position.y - 0.05, J.position.z, 0.6 * J.scale.x, 1);
    if (typeof Afogados !== 'undefined') Afogados.assentar(por);
    malha.visible = n > 0; malha.geometry.setDrawRange(0, n * 6);
    if (n) { malha.geometry.attributes.position.needsUpdate = true; malha.geometry.attributes.color.needsUpdate = true; }
  }
  Sistemas.registrar({ nome: 'sombras', ordem: 65, iniciar: criar, atualizar: atualizar });
  return { atualizar: atualizar, get quantas() { return n; } };
})();
