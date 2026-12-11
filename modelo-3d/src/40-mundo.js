// Mundo: terreno por função (a mesma fórmula serve à malha e à colisão), árvores e pedras em
// InstancedMesh (220 árvores = 2 chamadas de desenho) e cristais do GLB, também instanciados.
var Mundo = (function () {
  var M = {
    dados: null, tamanho: 160, limite: 70, cristais: [], instCristais: null, sombraCristal: null,
    obstaculos: [], grade: Object.create(null), CELULA: 4,
  };
  var tmpM = new THREE.Matrix4();
  var tmpQ = new THREE.Quaternion();
  var tmpP = new THREE.Vector3();
  var tmpS = new THREE.Vector3();
  var EIXO_Y = new THREE.Vector3(0, 1, 0);

  /** Altura do chão em (x, z). Clareira no começo, morros e montanhas na borda (limite do mapa). */
  function altura(x, z) {
    var d = Math.sqrt(x * x + z * z);
    var h = Math.sin(x * 0.07) * 2.2 + Math.cos(z * 0.06) * 2.0 + Math.sin((x + z) * 0.13) * 0.8 + Math.cos((x - z) * 0.21) * 0.35;
    var centro = Math.max(0, 1 - d / 12);
    h *= 1 - centro * 0.85;
    var borda = Math.max(0, d - 60);
    return h + borda * borda * 0.06;
  }

  function terreno(texChao) {
    var S = 110; // 110×110 quadrados ≈ 24 mil triângulos (o terreno é o maior gasto de triângulos)
    var g = new THREE.PlaneGeometry(M.tamanho, M.tamanho, S, S);
    g.rotateX(-Math.PI / 2);
    var pos = g.attributes.position;
    var cores = new Float32Array(pos.count * 3);
    var grama = new THREE.Color(0x6fae4a), gramaEsc = new THREE.Color(0x4d8a3a), terra = new THREE.Color(0xa58552), pedra = new THREE.Color(0x8c8f93);
    var c = new THREE.Color();
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i); var z = pos.getZ(i);
      var y = altura(x, z);
      pos.setY(i, y);
      var inclinacao = Math.abs(altura(x + 0.8, z) - y) + Math.abs(altura(x, z + 0.8) - y);
      var k = (Math.sin(x * 0.31) * Math.cos(z * 0.27) + 1) * 0.5;
      c.copy(grama).lerp(gramaEsc, k * 0.7);
      if (y < -1.6) c.lerp(terra, limitar((-1.6 - y) * 0.6, 0, 0.8));
      if (inclinacao > 0.9 || y > 6) c.lerp(pedra, limitar(Math.max(inclinacao - 0.9, (y - 6) * 0.2), 0, 1));
      cores[i * 3] = c.r; cores[i * 3 + 1] = c.g; cores[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    g.computeVertexNormals();
    // A textura de detalhe repete 40×; a cor vem dos vértices (barato e sem costura).
    var uv = g.attributes.uv;
    for (var j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 40, uv.getY(j) * 40);
    var mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: texChao });
    var malha = new THREE.Mesh(g, mat);
    malha.matrixAutoUpdate = false;
    return malha;
  }

  function ceu() {
    // Esfera de dentro para fora com degradê por vértice: o céu custa 1 desenho e nada de textura.
    // Pequena e presa à câmera (Palco.definirCeu): nunca passa do plano de fundo, e é desenhada
    // primeiro sem gravar profundidade, então tudo o que vem depois fica na frente dela.
    var R = 40;
    var g = new THREE.SphereGeometry(R, 16, 10);
    var p = g.attributes.position;
    var cores = new Float32Array(p.count * 3);
    var alto = new THREE.Color(0x3f7fcf), horizonte = new THREE.Color(COR_NEBLINA), c = new THREE.Color();
    for (var i = 0; i < p.count; i++) {
      var k = limitar(p.getY(i) / R, 0, 1);
      c.copy(horizonte).lerp(alto, Math.pow(k, 0.6));
      cores[i * 3] = c.r; cores[i * 3 + 1] = c.g; cores[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    var m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
    var malha = new THREE.Mesh(g, m);
    malha.renderOrder = -1;
    malha.frustumCulled = false;
    return malha;
  }

  function registrarObstaculo(x, z, raio) {
    var o = { x: x, z: z, r: raio };
    M.obstaculos.push(o);
    var cx = Math.floor(x / M.CELULA); var cz = Math.floor(z / M.CELULA);
    var chave = cx + ',' + cz;
    (M.grade[chave] || (M.grade[chave] = [])).push(o);
  }

  function arvores(lista) {
    var tronco = new THREE.CylinderGeometry(0.18, 0.26, 1.6, 6);
    tronco.translate(0, 0.8, 0);
    var copa = new THREE.IcosahedronGeometry(1.15, 0);
    copa.translate(0, 2.35, 0);
    var iTronco = new THREE.InstancedMesh(tronco, new THREE.MeshLambertMaterial({ color: 0x7a5534 }), lista.length);
    var iCopa = new THREE.InstancedMesh(copa, new THREE.MeshLambertMaterial({ color: 0x3f8f45, flatShading: true }), lista.length);
    var corCopa = new THREE.Color();
    for (var i = 0; i < lista.length; i++) {
      var a = lista[i]; // [x, z, escala, rumo]
      tmpP.set(a[0], altura(a[0], a[1]) - 0.1, a[1]);
      tmpQ.setFromAxisAngle(EIXO_Y, a[3]);
      tmpS.set(a[2], a[2], a[2]);
      tmpM.compose(tmpP, tmpQ, tmpS);
      iTronco.setMatrixAt(i, tmpM);
      iCopa.setMatrixAt(i, tmpM);
      corCopa.setHSL(0.27 + (a[3] % 1) * 0.06, 0.45, 0.32 + (a[2] - 0.8) * 0.15);
      iCopa.setColorAt(i, corCopa);
      registrarObstaculo(a[0], a[1], 0.32 * a[2]);
    }
    iTronco.computeBoundingSphere(); iCopa.computeBoundingSphere();
    return [iTronco, iCopa];
  }

  function pedras(lista) {
    var g = new THREE.DodecahedronGeometry(0.8, 0);
    var inst = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0x8d9096, flatShading: true }), lista.length);
    for (var i = 0; i < lista.length; i++) {
      var a = lista[i];
      tmpP.set(a[0], altura(a[0], a[1]) + 0.15 * a[2], a[1]);
      tmpQ.setFromAxisAngle(EIXO_Y, a[3]);
      tmpS.set(a[2], a[2] * 0.75, a[2]);
      tmpM.compose(tmpP, tmpQ, tmpS);
      inst.setMatrixAt(i, tmpM);
      registrarObstaculo(a[0], a[1], 0.7 * a[2]);
    }
    inst.computeBoundingSphere();
    return inst;
  }

  function texturaSombra() {
    var c = document.createElement('canvas');
    c.width = c.height = 64;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    grad.addColorStop(0, 'rgba(0,0,0,0.55)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  /** Sombra de disco: um quadrado com degradê. Custa quase nada (o shadow map custa caro). */
  function criarSombra(raio, tex) {
    var g = new THREE.PlaneGeometry(raio * 2, raio * 2);
    g.rotateX(-Math.PI / 2);
    var m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false });
    return new THREE.Mesh(g, m);
  }

  function cristais(gltf, lista, texSombra) {
    // Tira a geometria do GLB e desenha os 12 com UMA InstancedMesh.
    var origem = null;
    gltf.scene.traverse(function (o) { if (o.isMesh && !origem) origem = o; });
    Palco.materialLeve(origem);
    var inst = new THREE.InstancedMesh(origem.geometry, origem.material, lista.length);
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    M.cristais = lista.map(function (a) { return { x: a[0], z: a[1], y: altura(a[0], a[1]) + 1.0, pego: false }; });
    inst.frustumCulled = false; // eles se mexem: a esfera calculada uma vez ficaria velha
    M.instCristais = inst;
    // sombras dos cristais: outra InstancedMesh de discos
    var disco = criarSombra(0.45, texSombra);
    var sombras = new THREE.InstancedMesh(disco.geometry, disco.material, lista.length);
    for (var i = 0; i < M.cristais.length; i++) {
      var k = M.cristais[i];
      tmpP.set(k.x, altura(k.x, k.z) + 0.05, k.z); tmpQ.identity(); tmpS.set(1, 1, 1);
      tmpM.compose(tmpP, tmpQ, tmpS);
      sombras.setMatrixAt(i, tmpM);
    }
    sombras.computeBoundingSphere();
    M.sombraCristal = sombras;
    return [inst, sombras];
  }

  function atualizarCristais(t) {
    if (!M.instCristais) return;
    for (var i = 0; i < M.cristais.length; i++) {
      var k = M.cristais[i];
      if (k.pego) tmpS.set(0, 0, 0); else tmpS.set(1, 1, 1);
      tmpP.set(k.x, k.y + Math.sin(t * 2 + i) * 0.15, k.z);
      tmpQ.setFromAxisAngle(EIXO_Y, t * 1.5 + i);
      tmpM.compose(tmpP, tmpQ, tmpS);
      M.instCristais.setMatrixAt(i, tmpM);
      if (M.sombraCristal && k.pego) { tmpP.set(k.x, -999, k.z); tmpS.set(0, 0, 0); tmpM.compose(tmpP, tmpQ, tmpS); M.sombraCristal.setMatrixAt(i, tmpM); M.sombraCristal.instanceMatrix.needsUpdate = true; }
    }
    M.instCristais.instanceMatrix.needsUpdate = true;
  }

  /** Empurra um círculo (x, z, raio) para fora das árvores e pedras. Usa a grade: só olha o vizinho. */
  function colidir(pos, raio) {
    var cx = Math.floor(pos.x / M.CELULA); var cz = Math.floor(pos.z / M.CELULA);
    for (var dx = -1; dx <= 1; dx++) {
      for (var dz = -1; dz <= 1; dz++) {
        var lista = M.grade[(cx + dx) + ',' + (cz + dz)];
        if (!lista) continue;
        for (var i = 0; i < lista.length; i++) {
          var o = lista[i];
          var ex = pos.x - o.x; var ez = pos.z - o.z;
          var min = raio + o.r;
          var d2 = ex * ex + ez * ez;
          if (d2 < min * min && d2 > 1e-6) {
            var d = Math.sqrt(d2);
            pos.x = o.x + ex / d * min; pos.z = o.z + ez / d * min;
          }
        }
      }
    }
    var dist = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
    if (dist > M.limite) { pos.x *= M.limite / dist; pos.z *= M.limite / dist; }
  }

  function montar(dados, gltfCristal, texChao) {
    M.dados = dados;
    M.tamanho = dados.tamanho || 160;
    var cena = Palco.cena;
    var texSombra = texturaSombra();
    var malhaCeu = ceu();
    cena.add(malhaCeu);
    Palco.definirCeu(malhaCeu);
    cena.add(terreno(texChao));
    arvores(dados.arvores || []).forEach(function (o) { cena.add(o); });
    cena.add(pedras(dados.pedras || []));
    cristais(gltfCristal, dados.cristais || [], texSombra).forEach(function (o) { cena.add(o); });
    atualizarCristais(0);
    return texSombra;
  }

  function reiniciarCristais(pegos) {
    for (var i = 0; i < M.cristais.length; i++) M.cristais[i].pego = !!(pegos && pegos.indexOf(i) >= 0);
    if (M.sombraCristal) {
      for (var j = 0; j < M.cristais.length; j++) {
        var k = M.cristais[j];
        tmpP.set(k.x, k.pego ? -999 : altura(k.x, k.z) + 0.05, k.z); tmpQ.identity();
        tmpS.set(k.pego ? 0 : 1, k.pego ? 0 : 1, k.pego ? 0 : 1);
        tmpM.compose(tmpP, tmpQ, tmpS);
        M.sombraCristal.setMatrixAt(j, tmpM);
      }
      M.sombraCristal.instanceMatrix.needsUpdate = true;
    }
    atualizarCristais(0);
  }

  return {
    altura: altura, montar: montar, colidir: colidir, atualizarCristais: atualizarCristais, reiniciarCristais: reiniciarCristais,
    criarSombra: criarSombra, get cristais() { return M.cristais; }, get dados() { return M.dados; },
  };
})();
