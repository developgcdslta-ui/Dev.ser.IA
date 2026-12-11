// Galeria de conferência do módulo Malhas (NÃO entra no jogo: fica em fonte/testes/).
//
// Como rodar: crie um projeto de rascunho com uma casca.html mínima (a CSP do Console, um
// <canvas id="jogo"> e os dois marcadores do montador), copie fonte/src/32-malhas.js para o
// src/ do rascunho e este arquivo como src/99-galeria.js, e monte a partir de modelo-3d/:
//     npm run montar -- --projeto <rascunho> --saida <rascunho>/galeria.html
// Abra galeria.html no navegador: as teclas 1 a 8 trocam de grupo (peças, casa, casa por
// trás, primitivas, objetos, personagem, veículos, armas). Num roteiro do Playwright: window.__galeria.mostrar('casa')
// devolve a contagem de triângulos de cada item do grupo.
var Galeria = (function () {
  var tela = document.getElementById('jogo');
  var render = new THREE.WebGLRenderer({ canvas: tela, antialias: true });
  var cena = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(40, 1, 0.05, 400);
  var grupo = new THREE.Group();
  var chao = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: 0x6f7260 }));
  var caixaTudo = new THREE.Box3(), centro = new THREE.Vector3(), tam = new THREE.Vector3();
  var proprias = [];     // geometrias que a galeria criou (fundidas, colocadas): ela descarta

  cena.background = new THREE.Color(0xaab4b8);
  chao.rotation.x = -Math.PI / 2;
  cena.add(chao, grupo, new THREE.HemisphereLight(0xdfe6ea, 0x5a5446, 1.25));
  var sol = new THREE.DirectionalLight(0xfff1d8, 1.9);
  sol.position.set(5, 10, 7);
  cena.add(sol);

  function ajustar() {
    var l = window.innerWidth, a = window.innerHeight;
    render.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    render.setSize(l, a, false);
    camera.aspect = l / a; camera.updateProjectionMatrix();
  }
  function limpar() {
    var i;
    while (grupo.children.length) grupo.remove(grupo.children[0]);
    for (i = 0; i < proprias.length; i++) proprias[i].dispose();
    proprias.length = 0;
  }
  function malha(geo, familia, x, y, z, ry) {
    var m = new THREE.Mesh(geo, Malhas.material(familia));
    m.position.set(x || 0, y || 0, z || 0); m.rotation.y = ry || 0;
    grupo.add(m);
    return m;
  }
  function enquadrar(dx, dy, dz, folga) {
    caixaTudo.setFromObject(grupo);
    caixaTudo.getCenter(centro); caixaTudo.getSize(tam);
    var raio = Math.max(tam.x, tam.y * 1.4, tam.z) * (folga || 0.75);
    camera.position.set(centro.x + dx * raio, centro.y + dy * raio, centro.z + dz * raio);
    camera.lookAt(centro);
  }

  var GRUPOS = {
    pecas: function (info) {
      var ids = Malhas.pecas, paletas = ['madeira', 'alvenaria', 'metal', 'concreto'], i, g;
      for (i = 0; i < ids.length; i++) {
        var op = ids[i] === 'telhado' || ids[i] === 'empena' ? { vao: 2 } : null;
        g = Malhas.peca(ids[i], paletas[i % 4], op);
        info[ids[i]] = Malhas.triangulos(g);
        malha(g, 'cenario', (i % 5) * 3.6, ids[i] === 'fundacao' ? 1.6 : 0.1, Math.floor(i / 5) * 5.5 + (ids[i] === 'escada' ? 3 : 0), ids[i] === 'empena' ? Math.PI / 2 : (ids[i] === 'escada' ? Math.PI : 0));
      }
      chao.position.y = 0;
      enquadrar(0.3, 0.7, 1.0, 1.0);
    },
    casa: function (info) {
      var L = [], i, k, p = 'madeira', q = 'alvenaria';
      function por(id, x, y, z, giro, pal, op) { var g = Malhas.colocada(Malhas.peca(id, pal || q, op), x, y, z, giro); L.push(g); proprias.push(g); }
      for (i = 0; i < 4; i++) {
        for (k = 0; k < 3; k++) { por('piso', i * 2, 0, k * 2, 0, p); por('fundacao', i * 2, 0, k * 2, 0, 'concreto'); por('teto', i * 2, 0, k * 2, 0, p); }
        por(i === 1 ? 'parede-janela' : 'parede', i * 2, 0, 0, 0);
        por(i === 1 ? 'parede-porta' : (i === 0 || i === 3 ? 'parede-janela' : 'parede'), i * 2, 0, 6, 0);
        por('telhado', i * 2, 3, 0, 0, q, { vao: 3 });
      }
      for (k = 0; k < 3; k++) { por('parede', 0, 0, k * 2, 1); por(k === 1 ? 'parede-janela' : 'parede', 8, 0, k * 2, 1); }
      por('empena', 0, 3, 0, 0, q, { vao: 3 }); por('empena', 8, 3, 0, 0, q, { vao: 3 });
      por('pilar', 0, 0, 0, 0, 'concreto'); por('pilar', 8, 0, 0, 0, 'concreto'); por('pilar', 0, 0, 6, 0, 'concreto'); por('pilar', 8, 0, 6, 0, 'concreto');
      for (i = -1; i < 5; i++) por('cerca', i * 2, 0, 10, 0, p);
      por('escada', 13, 0, 6, 2, p); por('meia-parede', 9, 0, 9, 1, q); por('portao', 10, 0, 10, 0, p);
      var casa = Malhas.fundir(L);
      proprias.push(casa);
      info.casaFundida = Malhas.triangulos(casa);
      malha(casa, 'cenario', 0, 0.1, 0, 0);
      // a folha da porta fica solta (abre por código), na dobradiça do vão
      malha(Malhas.peca('porta', p), 'cenario', 2 + Malhas.GRADE.portaX, 0.1, 6, 0.9);
      malha(Malhas.objeto('arvore', 0), 'cenario', -3, 0, 2, 0);
      malha(Malhas.objeto('barril', 0), 'cenario', 9, 0, 7, 0);
      malha(Malhas.objeto('caixote'), 'cenario', 6.6, 0, 7.2, 0.3);
      enquadrar(0.55, 0.45, 1.0, 0.8);
    },
    // A mesma casa vista por trás e de baixo: confere a outra água, a empena e o beiral.
    'casa-fundos': function (info) {
      GRUPOS.casa(info);
      enquadrar(-0.75, 0.12, -0.8, 0.62);
    },
    // As primitivas soltas e uma primitiva do three trazida por `pintar`, todas fundidas numa só.
    primitivas: function (info) {
      var L = [Malhas.caixa(1, 1, 1, 0x9a9a93), Malhas.prisma(6, 0.6, 1.4, 0x8b4d2e), Malhas.cilindro(0.6, 0.3, 1.5, 8, 0x7c8487),
        Malhas.telhado(2, 0.8, 1.6, 0x98593f, 0xb7ab97), Malhas.rampa(1.2, 1, 2, 0x9a9a93), Malhas.escada(1.2, 1.2, 2, 6, 0x8a7253),
        Malhas.pintar(new THREE.SphereGeometry(0.6, 8, 5), 0x67754a), Malhas.pintar(new THREE.BoxGeometry(1, 0.5, 1), 0x5f7786)], i;
      var nomes = ['caixa', 'prisma', 'cilindro', 'telhado', 'rampa', 'escada', 'pintar-esfera', 'pintar-caixa'];
      for (i = 0; i < L.length; i++) { info[nomes[i]] = Malhas.triangulos(L[i]); L[i].translate(i * 2.4, i >= 6 ? 0.6 : 0, 0); proprias.push(L[i]); }
      var tudo = Malhas.fundir(L);
      proprias.push(tudo);
      info.fundida = Malhas.triangulos(tudo);
      info.atributos = Object.keys(tudo.attributes).join(',');
      malha(tudo, 'cenario', 0, 0, 0, 0);
      enquadrar(-0.25, 0.5, -1.0, 1.05);
    },
    objetos: function (info) {
      var ids = Malhas.objetos, i, n = 0, v, g;
      for (i = 0; i < ids.length; i++) {
        for (v = 0; v < (ids[i] === 'arvore' || ids[i] === 'pedra' || ids[i] === 'barril' ? 2 : 1); v++) {
          g = Malhas.objeto(ids[i], v);
          info[ids[i] + (v ? '-' + v : '')] = Malhas.triangulos(g);
          malha(g, 'cenario', (n % 6) * 4.2, 0, Math.floor(n / 6) * 5.5, 0.5);
          n++;
        }
      }
      enquadrar(0.3, 0.7, 1.0, 0.95);
    },
    personagem: function (info) {
      var P = Malhas.partes(), poses = [['parado', 0.25], ['andando', 0.25], ['correndo', 0.25], ['atacando', 0.5], ['caido', 0.5], ['caido', 1]];
      var cores = [0xffffff, 0xb9c9a8, 0x9fb3c8, 0xc8a48f, 0xa9a9a9, 0x8fa890], inst = [], i, k;
      var M = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
      var s = {}, cor = new THREE.Color();
      for (k = 0; k < 6; k++) { inst[k] = new THREE.InstancedMesh(P.geometrias[k], Malhas.material('personagem'), poses.length * 2); grupo.add(inst[k]); }
      for (i = 0; i < poses.length * 2; i++) {
        var j = i % poses.length, lado = i >= poses.length;
        Malhas.pose(poses[j][0], poses[j][1], s);
        Malhas.boneco(s, j * 1.8, 0, lado ? 0 : 4, lado ? Math.PI / 2 : 0.35, 1, M);
        for (k = 0; k < 6; k++) { inst[k].setMatrixAt(i, M[k]); inst[k].setColorAt(i, cor.set(cores[j])); }
      }
      for (k = 0; k < 6; k++) { inst[k].instanceMatrix.needsUpdate = true; inst[k].instanceColor.needsUpdate = true; inst[k].frustumCulled = false; }
      info.cabeca = Malhas.triangulos(P.cabeca); info.tronco = Malhas.triangulos(P.tronco);
      info.braco = Malhas.triangulos(P.braco); info.perna = Malhas.triangulos(P.perna);
      info.bonecoInteiro = info.cabeca + info.tronco + 2 * info.braco + 2 * info.perna;
      camera.position.set(4.5, 4.2, 13.5); camera.lookAt(4.5, 0.6, 2.2);
    },
    veiculos: function (info) {
      var ids = Malhas.veiculos, i, k;
      for (i = 0; i < ids.length; i++) {
        var v = Malhas.veiculo(ids[i]), x = [0, 2.2, 5.4, 9.2][i];
        info[ids[i]] = Malhas.triangulos(v.carroceria); info[ids[i] + '-roda'] = Malhas.triangulos(v.roda);
        malha(v.carroceria, 'veiculo', x, 0, 0, 0.0);
        for (k = 0; k < v.rodas.length; k++) malha(v.roda, 'veiculo', x + v.rodas[k].x, v.rodas[k].y, v.rodas[k].z, 0);
        // a mesma coisa vista de trás, na fila do fundo
        malha(v.carroceria, 'veiculo', x, 0, -7, Math.PI);
        for (k = 0; k < v.rodas.length; k++) malha(v.roda, 'veiculo', x - v.rodas[k].x, v.rodas[k].y, -7 - v.rodas[k].z, 0);
      }
      enquadrar(0.75, 0.5, 0.9, 1.05);
    },
    armas: function (info) {
      var ids = Malhas.armas, i;
      for (i = 0; i < ids.length; i++) {
        var g = Malhas.arma(ids[i]);
        info[ids[i]] = Malhas.triangulos(g);
        // de lado, como numa parede de ferramentas; a fila de trás mostra o outro lado
        malha(g, 'cenario', 0, 2.3 - i * 0.26, 0, Math.PI / 2);
        malha(g, 'cenario', 1.3, 2.3 - i * 0.26, 0, -Math.PI / 2);
      }
      camera.position.set(0.35, 1.95, 2.3); camera.lookAt(0.35, 1.72, 0);
    },
  };

  function mostrar(nome) {
    var info = {};
    limpar();
    if (GRUPOS[nome]) GRUPOS[nome](info);
    render.render(cena, camera);
    return info;
  }

  var NOMES = Object.keys(GRUPOS);
  window.addEventListener('resize', ajustar);
  window.addEventListener('keydown', function (e) { var n = Number(e.key); if (n >= 1 && n <= NOMES.length) mostrar(NOMES[n - 1]); });
  ajustar();
  (function quadro() { render.render(cena, camera); window.requestAnimationFrame(quadro); })();
  // Conferências sem olho: cache, paleta avulsa, poses sem NaN, descarte.
  function teste() {
    var r = {}, s = {}, tipos = ['parado', 'andando', 'correndo', 'atacando', 'caido', 'outro'], i, f, k, ok = true;
    r.mesmoMaterial = Malhas.material('cenario') === Malhas.material('cenario') && Malhas.material('cenario') !== Malhas.material('veiculo');
    r.cachePeca = Malhas.peca('parede', 'metal') === Malhas.peca('parede', 'metal');
    var avulsa = Malhas.peca('parede', { base: 0x445566, escuro: 0x223344, claro: 0x667788, detalhe: 0x111111, telhado: 0x333333 });
    r.paletaAvulsa = Malhas.triangulos(avulsa) === 18 && avulsa !== Malhas.peca('parede', 'metal'); avulsa.dispose();
    r.idRuim = Malhas.peca('nada') === null && Malhas.objeto('nada') === null && Malhas.veiculo('nada') === null && Malhas.arma('nada') === null;
    for (i = 0; i < tipos.length; i++) for (f = 0; f <= 10; f++) { Malhas.pose(tipos[i], f / 10, s); for (k in s) if (!Number.isFinite(s[k])) ok = false; }
    r.posesFinitas = ok; r.camposDaPose = Object.keys(s).join(',');
    r.rodasSedan = Malhas.veiculo('sedan').rodas.length; r.medidas = Malhas.partes().medidas.altura;
    var caixaP = new THREE.Box3(), M = [], P = Malhas.partes(), topo = 0, base = 9;
    for (i = 0; i < 6; i++) M.push(new THREE.Matrix4());
    Malhas.boneco(Malhas.pose('parado', 0, s), 0, 0, 0, 0, 1, M);
    for (i = 0; i < 6; i++) { P.geometrias[i].computeBoundingBox(); caixaP.copy(P.geometrias[i].boundingBox).applyMatrix4(M[i]); topo = Math.max(topo, caixaP.max.y); base = Math.min(base, caixaP.min.y); }
    r.bonecoDe = Math.round(base * 100) / 100; r.bonecoAte = Math.round(topo * 100) / 100;
    limpar(); Malhas.descartar();
    r.depoisDeDescartar = Malhas.triangulos(Malhas.peca('piso')) === 18;
    mostrar('casa');
    return r;
  }
  window.__galeria = { mostrar: mostrar, grupos: NOMES, teste: teste };
  mostrar('casa');
  return { mostrar: mostrar };
})();
