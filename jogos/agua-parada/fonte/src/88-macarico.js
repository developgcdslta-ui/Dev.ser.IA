// O maçarico na mão enquanto se corta (capítulo 4): a tocha, a mão que a segura e a chama azul. Quem manda no corte é a
// Historia (`Historia.cortando`, `Historia.corteEm`); aqui só se desenha, em 1ª e em 3ª pessoa, sempre apontada para a brasa.
var Macarico = (function () {
  var S = { malha: null, geo: null, k: 0, t: 0 }, PI = Math.PI, BICO = 0.52;       // BICO: da empunhadura à ponta da chama
  var _m = new THREE.Matrix4(), _a = new THREE.Matrix4(), _o = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0);
  /** Deitada ao longo de −Z, empunhadura na origem. */
  function tocha(o, n) {
    var K = Malhas.kit, ACO = 0x8b9294, LATAO = 0xa58443, s, i;
    K.torno(o, 'z', n, [[0.1, 0, 0, 0.012, 0.012, 0x23282a], [0.085, 0, 0, 0.0185, 0.0185, 0x23282a], [0.04, 0, 0, 0.0165, 0.0165, 0x2c3234], [-0.03, 0, 0, 0.0165, 0.0165, 0x23282a], [-0.075, 0, 0, 0.0185, 0.0185, LATAO], [-0.13, 0, 0, 0.0185, 0.0185, LATAO], [-0.145, 0, 0, 0.012, 0.012, LATAO]], { suave: 0.8 });
    for (s = -1; s <= 1; s += 2) { // registros dos dois gases, tubos e mangueiras
      K.cil(o, s * 0.016, 0, -0.1, 0.008, 0.008, 0.022 * s, 6, LATAO, 'x', 2); K.cil(o, s * 0.034, 0, -0.1, 0.014, 0.014, 0.008, 8, s > 0 ? 0x9a3a2c : 0x3f7048, 'x', 3);
      K.galho(o, [[s * 0.008, 0, -0.14, 0.005], [s * 0.008, 0.004, -0.33, 0.005], [s * 0.004, 0, -0.4, 0.005]], 5, s > 0 ? ACO : LATAO, { suave: 1.2 });
      K.galho(o, [[s * 0.008, 0, 0.095, 0.0065], [s * 0.012, -0.02, 0.19, 0.0065], [s * 0.02 + 0.02, -0.13, 0.3, 0.0065], [s * 0.022 + 0.05, -0.42, 0.33, 0.0065], [s * 0.022 + 0.06, -0.8, 0.28, 0.0065]], 5, s > 0 ? 0x7a3128 : 0x35553c, { suave: 1.2 });
    }
    K.torno(o, 'z', n, [[-0.385, 0, 0, 0.012, 0.012, LATAO], [-0.41, 0, 0, 0.016, 0.016, LATAO], [-0.43, 0, 0, 0.012, 0.012, 0xb07a4a], [-0.47, 0, 0, 0.0075, 0.0075, 0xb07a4a]], { suave: 0.8 });
    // a chama: dardo branco por dentro, azul por fora (cor acima de 1: brilha mesmo na sombra)
    for (i = 0; i < 2; i++) { var r = i ? 0.0045 : 0.0095, f = i ? 0.045 : 0.085, q = o.c.length, c = i ? [5, 7, 9] : [0.5, 1.6, 5]; K.torno(o, 'z', 6, [[-0.468, 0, 0, r, r, 0xffffff], [-0.468 - f * 0.35, 0, 0, r * 0.9, r * 0.9, 0xffffff], [-0.468 - f, 0, 0, 0.0006, 0.0006, 0xffffff]], { tampas: 0 }); S.brilho.push([q, o.c.length, c]); }
  }
  function acabar(o, op) {
    var B = S.brilho; Malhas.kit.acabar(o, op);
    B.forEach(function (b) { for (var i = b[0]; i < b[1]; i += 3) { o.c[i] = b[2][0]; o.c[i + 1] = b[2][1]; o.c[i + 2] = b[2][2]; } }); S.brilho = [];
    return Malhas.kit.geometria(o);
  }
  function malha() {
    if (S.malha) return S.malha;
    var K = Malhas.kit, op = { tom: 0.06, escala: 0.05, ferrugem: 0.12, corFerrugem: 0x6b4630, oc: 0.04, forca: 0.5 }, o, m, H = Malhas.maos(), L = [];
    S.brilho = []; o = new K.Obra(); o.variacao = 0.02; tocha(o, 7); S.geo = { longe: acabar(o, op) };
    o = new K.Obra(); o.variacao = 0.02; tocha(o, 12); L.push(acabar(o, op));
    m = H.direitaCabo.clone(); ['mexe1', 'mexe2', 'normal2'].forEach(function (n) { m.deleteAttribute(n); }); m.rotateX(-0.06); L.push(m);   // aqui a mão não solta o cabo: os dedos ficam parados m = H.manga.clone(); m.rotateX(0.62); m.rotateY(0.3); m.translate(0.03, 0.075, 0.02); L.push(m);
    S.geo.perto = Malhas.fundir(L); L.forEach(function (g) { g.dispose(); });
    S.malha = new THREE.Mesh(S.geo.longe, Malhas.material('personagem')); S.malha.name = 'macarico-na-mao'; S.malha.matrixAutoUpdate = false; S.malha.frustumCulled = false; S.malha.visible = false;
    S.malha.onBeforeRender = function (r) { if (S.malha.geometry === S.geo.perto) r.getContext().depthRange(0, 0.05); };
    S.malha.onAfterRender = function (r) { if (S.malha.geometry === S.geo.perto) r.getContext().depthRange(0, 1); };
    Palco.cena.add(S.malha); return S.malha;
  }
  function aoDesenhar(cam) {
    var corta = typeof Historia !== 'undefined' && Historia.cortando, B;
    S.k = corta ? Math.min(1, S.k + 0.07) : Math.max(0, S.k - 0.1);
    if (S.k <= 0) { if (S.malha) S.malha.visible = false; return; }
    var M = malha(), q = Historia.corteEm; S.t++; if (!q || Jogador.modo !== 'ape') { M.visible = false; return; }
    M.visible = true; _p.set(q.x, q.y, q.z);
    if (Jogador.cam === 1) {
      M.geometry = S.geo.perto; var f = 1 - S.k; _o.set(0.17, -0.2 - 0.35 * f * f, -0.36).applyMatrix4(cam.matrixWorld);
      _d.copy(_p).sub(_o); var d = _d.length(); if (d > BICO + 0.02) { _d.normalize(); _o.addScaledVector(_d, Math.min(0.25, d - BICO)); } else { _d.normalize(); _o.addScaledVector(_d, d - BICO); }
    } else {
      if (Jogador.sumido > 0.55) { M.visible = false; return; }
      M.geometry = S.geo.longe; B = Malhas.BONECO; _o.set(0, -B.mao, 0.012).applyMatrix4(Jogador.boneco.matrizes[7]);
    }
    _m.lookAt(_o, _p, CIMA); M.matrix.copy(_m); _a.makeRotationZ(0.03 * Math.sin(S.t * 1.7)); M.matrix.multiply(_a); M.matrix.setPosition(_o.x, _o.y, _o.z); M.matrixWorldNeedsUpdate = true;
  }
  Sistemas.registrar({
    nome: 'macarico', ordem: 88, iniciar: function () { Palco.aoDesenhar(aoDesenhar); }, novaPartida: function () { S.k = 0; },
    descartar: function () { if (S.malha) { Palco.cena.remove(S.malha); S.geo.longe.dispose(); S.geo.perto.dispose(); S.malha = null; S.geo = null; } },
  });
  return { malha: malha, BICO: BICO };
})();
