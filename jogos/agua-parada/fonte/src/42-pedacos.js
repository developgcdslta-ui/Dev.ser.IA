// Pedaços: o mundo aparece em quadrados de 64 m em volta do jogador (raio 2 = 5 × 5 pedaços).
// Cada pedaço é UMA malha de terreno (célula de 4 m, cor por vértice). Árvores e pedras de todos os
// pedaços saem de 3 InstancedMesh globais com uma faixa reservada por pedaço: 3 desenhos no total.
// A geração é fatiada: no máximo 3 ms por quadro e um pedaço por vez; o descarte libera a geometria.
var Pedacos = (function () {
  var TAM = 64, CEL = 4, N = 16, V = N + 1, G = N + 3, RAIO = 2, ORC_MS = 3;
  var VAGAS = 26, ARV = 10, PED = 4;
  var P = {
    ativos: Object.create(null), lista: [], fila: [], filaI: 0, centroX: 1e9, centroZ: 1e9, gerados: 0, descartados: 0,
    material: null, troncos: null, copas: null, pedras: null, vagas: [], pronto: false,
    gerando: false, gx: 0, gz: 0, linha: 0,
  };
  var aoGerarFns = [], aoDescartarFns = [];
  var alturas = new Float32Array(G * G); // a grade do pedaço em geração, com 1 célula de margem (normais sem costura)
  var INDICES = (function () {
    var a = new Uint16Array(N * N * 6), k = 0;
    for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
      var p0 = j * V + i, p1 = p0 + V, p2 = p0 + 1, p3 = p1 + 1;
      a[k++] = p0; a[k++] = p1; a[k++] = p2; a[k++] = p1; a[k++] = p3; a[k++] = p2;
    }
    return a;
  })();
  var tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpP = new THREE.Vector3(), tmpS = new THREE.Vector3();
  var EIXO_Y = new THREE.Vector3(0, 1, 0);
  var NADA = new THREE.Matrix4().makeScale(0, 0, 0);
  var cor = new THREE.Color();

  function chave(cx, cz) { return (cx + 512) * 1024 + (cz + 512); }
  function dentroDoMapa(cx, cz) { return cx >= -16 && cx < 16 && cz >= -16 && cz < 16; }

  function iniciar() {
    P.material = new THREE.MeshLambertMaterial({ vertexColors: true, map: Mundo.texChao || null });
    var tronco = new THREE.CylinderGeometry(0.16, 0.24, 2.2, 5, 1, true);
    tronco.translate(0, 1.1, 0);
    var copa = new THREE.IcosahedronGeometry(1.3, 0);
    copa.scale(1, 1.25, 1);
    copa.translate(0, 3.1, 0);
    var pedra = new THREE.DodecahedronGeometry(0.8, 0);
    P.troncos = new THREE.InstancedMesh(tronco, new THREE.MeshLambertMaterial({ color: 0x6b4a30 }), VAGAS * ARV);
    P.copas = new THREE.InstancedMesh(copa, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), VAGAS * ARV);
    P.pedras = new THREE.InstancedMesh(pedra, new THREE.MeshLambertMaterial({ color: 0x84878c, flatShading: true }), VAGAS * PED);
    var todos = [P.troncos, P.copas, P.pedras];
    for (var m = 0; m < todos.length; m++) {
      var inst = todos[m];
      for (var i = 0; i < inst.count; i++) inst.setMatrixAt(i, NADA);
      inst.frustumCulled = false; // as instâncias andam com o jogador: uma esfera fixa ficaria velha
      inst.matrixAutoUpdate = false;
      Palco.cena.add(inst);
    }
    cor.setRGB(0.25, 0.5, 0.25);
    for (var c = 0; c < P.copas.count; c++) P.copas.setColorAt(c, cor);
    for (var v = 0; v < VAGAS; v++) P.vagas.push(false);
    P.pronto = true;
  }

  function corDoChao(x, z, y, inclinacao, saida, o) {
    var k = (Math.sin(x * 0.31) * Math.cos(z * 0.27) + 1) * 0.5;
    var seco = Mundo.plano(x, z);
    var r = 0.3 + k * 0.08 + seco * 0.13, g = 0.52 + k * 0.1 - seco * 0.07, b = 0.22 + k * 0.03 + seco * 0.05;
    var rocha = limitar(Math.max((inclinacao - 0.45) * 2.2, (y - 34) * 0.05), 0, 1);
    saida[o] = r + (0.5 - r) * rocha; saida[o + 1] = g + (0.5 - g) * rocha; saida[o + 2] = b + (0.5 - b) * rocha;
  }

  function finalizar(cx, cz) {
    var x0 = cx * TAM, z0 = cz * TAM;
    var pos = new Float32Array(V * V * 3), nor = new Float32Array(V * V * 3), cores = new Float32Array(V * V * 3), uv = new Float32Array(V * V * 2);
    var o = 0, u = 0;
    for (var j = 0; j < V; j++) for (var i = 0; i < V; i++) {
      var gi = (j + 1) * G + (i + 1);
      var x = x0 + i * CEL, z = z0 + j * CEL, y = alturas[gi];
      var nx = alturas[gi - 1] - alturas[gi + 1], nz = alturas[gi - G] - alturas[gi + G], ny = 2 * CEL;
      var n = Math.sqrt(nx * nx + ny * ny + nz * nz);
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
      nor[o] = nx / n; nor[o + 1] = ny / n; nor[o + 2] = nz / n;
      corDoChao(x, z, y, Math.sqrt(nx * nx + nz * nz) / ny, cores, o);
      uv[u] = x / 6; uv[u + 1] = z / 6;
      o += 3; u += 2;
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(INDICES, 1));
    g.computeBoundingSphere();
    var malha = new THREE.Mesh(g, P.material);
    malha.matrixAutoUpdate = false;
    var grupo = new THREE.Group();
    grupo.matrixAutoUpdate = false;
    grupo.add(malha);
    var vaga = P.vagas.indexOf(false);
    var ped = { cx: cx, cz: cz, chave: chave(cx, cz), grupo: grupo, malha: malha, vaga: vaga, ids: [] };
    var sorte = Sorte.de(Mundo.semente, cx, cz);
    if (vaga >= 0) { P.vagas[vaga] = true; povoar(ped, sorte); }
    Palco.cena.add(grupo);
    P.ativos[ped.chave] = ped;
    P.lista.push(ped);
    P.gerados++;
    for (var f = 0; f < aoGerarFns.length; f++) {
      try { aoGerarFns[f](cx, cz, grupo, sorte); } catch (e) { if (window.console && console.warn) console.warn('[pedaco]', e && e.message ? e.message : e); }
    }
  }

  // Árvores e pedras do pedaço, sorteadas pela semente: iguais em toda visita.
  function povoar(ped, sorte) {
    var x0 = ped.cx * TAM, z0 = ped.cz * TAM;
    var aberto = 1 - Mundo.plano(x0 + TAM / 2, z0 + TAM / 2) * 0.85;
    var nArv = Math.round(ARV * aberto * (0.35 + sorte() * 0.65));
    var i, x, z, y, e, r;
    for (i = 0; i < ARV; i++) {
      var ia = ped.vaga * ARV + i;
      if (i >= nArv) { P.troncos.setMatrixAt(ia, NADA); P.copas.setMatrixAt(ia, NADA); continue; }
      x = x0 + 2 + sorte() * (TAM - 4); z = z0 + 2 + sorte() * (TAM - 4); e = 0.9 + sorte() * 0.9; r = sorte() * 6.2832;
      y = Mundo.altura(x, z);
      tmpP.set(x, y - 0.15, z); tmpQ.setFromAxisAngle(EIXO_Y, r); tmpS.set(e, e, e);
      tmpM.compose(tmpP, tmpQ, tmpS);
      P.troncos.setMatrixAt(ia, tmpM); P.copas.setMatrixAt(ia, tmpM);
      cor.setHSL(0.24 + sorte() * 0.1, 0.42, 0.24 + sorte() * 0.1);
      P.copas.setColorAt(ia, cor);
      ped.ids.push(Colisao.inserirCirculo(x, z, 0.26 * e, y - 1, 9));
    }
    var nPed = Math.round(PED * sorte());
    for (i = 0; i < PED; i++) {
      var ip = ped.vaga * PED + i;
      if (i >= nPed) { P.pedras.setMatrixAt(ip, NADA); continue; }
      x = x0 + 2 + sorte() * (TAM - 4); z = z0 + 2 + sorte() * (TAM - 4); e = 0.6 + sorte() * 1.3; r = sorte() * 6.2832;
      y = Mundo.altura(x, z);
      tmpP.set(x, y + 0.1 * e, z); tmpQ.setFromAxisAngle(EIXO_Y, r); tmpS.set(e, e * 0.7, e);
      tmpM.compose(tmpP, tmpQ, tmpS);
      P.pedras.setMatrixAt(ip, tmpM);
      ped.ids.push(Colisao.inserirCirculo(x, z, 0.7 * e, y - 1, 1 + 0.65 * e));
    }
    marcarInstancias();
  }
  function marcarInstancias() {
    P.troncos.instanceMatrix.needsUpdate = true; P.copas.instanceMatrix.needsUpdate = true; P.pedras.instanceMatrix.needsUpdate = true;
    if (P.copas.instanceColor) P.copas.instanceColor.needsUpdate = true;
  }

  function descartarPedaco(ped) {
    var i;
    for (i = 0; i < aoDescartarFns.length; i++) {
      try { aoDescartarFns[i](ped.cx, ped.cz, ped.grupo); } catch (e) { if (window.console && console.warn) console.warn('[pedaco]', e && e.message ? e.message : e); }
    }
    Palco.cena.remove(ped.grupo);
    ped.malha.geometry.dispose(); // quem criou a geometria é quem libera
    for (i = 0; i < ped.ids.length; i++) Colisao.remover(ped.ids[i]);
    if (ped.vaga >= 0) {
      for (i = 0; i < ARV; i++) { P.troncos.setMatrixAt(ped.vaga * ARV + i, NADA); P.copas.setMatrixAt(ped.vaga * ARV + i, NADA); }
      for (i = 0; i < PED; i++) P.pedras.setMatrixAt(ped.vaga * PED + i, NADA);
      P.vagas[ped.vaga] = false;
      marcarInstancias();
    }
    delete P.ativos[ped.chave];
    P.descartados++;
  }

  /** O jogador mudou de pedaço: solta os que ficaram longe e enfileira os que faltam, de perto para longe. */
  function recentralizar(cx, cz) {
    P.centroX = cx; P.centroZ = cz;
    for (var i = P.lista.length - 1; i >= 0; i--) {
      var ped = P.lista[i];
      if (Math.abs(ped.cx - cx) > RAIO || Math.abs(ped.cz - cz) > RAIO) { descartarPedaco(ped); P.lista.splice(i, 1); }
    }
    if (P.gerando && (Math.abs(P.gx - cx) > RAIO || Math.abs(P.gz - cz) > RAIO)) P.gerando = false;
    P.fila.length = 0; P.filaI = 0;
    for (var r = 0; r <= RAIO; r++) {
      for (var dz = -r; dz <= r; dz++) for (var dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        var x = cx + dx, z = cz + dz;
        if (!dentroDoMapa(x, z) || P.ativos[chave(x, z)] || (P.gerando && P.gx === x && P.gz === z)) continue;
        P.fila.push(x, z);
      }
    }
  }

  /** Gera por até `orcamento` ms. Devolve true se ainda há o que gerar. */
  function gerarAlgum(orcamento) {
    var t0 = agora();
    if (!P.gerando) {
      if (P.filaI >= P.fila.length) return false;
      P.gx = P.fila[P.filaI++]; P.gz = P.fila[P.filaI++];
      P.gerando = true; P.linha = 0;
    }
    var x0 = P.gx * TAM - CEL, z0 = P.gz * TAM - CEL;
    while (P.linha < G) {
      var z = z0 + P.linha * CEL, base = P.linha * G;
      for (var i = 0; i < G; i++) alturas[base + i] = Mundo.altura(x0 + i * CEL, z);
      P.linha++;
      if (agora() - t0 > orcamento) return true;
    }
    finalizar(P.gx, P.gz);
    P.gerando = false;
    return P.filaI < P.fila.length;
  }

  function seguir(x, z) {
    var cx = Math.floor(x / TAM), cz = Math.floor(z / TAM);
    if (cx !== P.centroX || cz !== P.centroZ) recentralizar(cx, cz);
  }

  /** Tudo em volta de (x, z) agora, sem fatiar: só em carregamento, novo jogo, retomada e teleporte. */
  function preparar(x, z) {
    if (!P.pronto) return;
    seguir(x, z);
    var guarda = 0;
    while (gerarAlgum(1e9) && guarda++ < 200) { /* até esvaziar a fila */ }
  }

  function soltarTudo() {
    for (var i = P.lista.length - 1; i >= 0; i--) descartarPedaco(P.lista[i]);
    P.lista.length = 0; P.fila.length = 0; P.filaI = 0; P.gerando = false; P.centroX = 1e9; P.centroZ = 1e9;
  }

  Sistemas.registrar({
    nome: 'pedacos', ordem: 42,
    iniciar: iniciar,
    atualizar: function () {
      if (!P.pronto) return;
      var p = Jogador.pos;
      seguir(p.x, p.z);
      gerarAlgum(ORC_MS);
    },
    descartar: soltarTudo,
  });

  return {
    TAM: TAM,
    aoGerar: function (fn) { aoGerarFns.push(fn); },
    aoDescartar: function (fn) { aoDescartarFns.push(fn); },
    pronto: function (cx, cz) { return !!P.ativos[chave(cx, cz)]; },
    preparar: preparar,
    get total() { return P.lista.length; }, get gerados() { return P.gerados; }, get descartados() { return P.descartados; },
    get pendentes() { return (P.fila.length - P.filaI) / 2 + (P.gerando ? 1 : 0); },
  };
})();
