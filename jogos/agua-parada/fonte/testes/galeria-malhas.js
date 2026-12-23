// Galeria de conferência do módulo Malhas (NÃO entra no jogo: fica em fonte/testes/).
//
// Como rodar: crie um projeto de rascunho com uma casca.html mínima (a CSP do Console, um
// <canvas id="jogo"> e os dois marcadores do montador), copie fonte/src/32-malhas.js e os
// fonte/src/33 a 37-malhas-*.js para o src/ do rascunho e este arquivo como src/99-galeria.js, e monte
// a partir de modelo-3d/:
//     npm run montar -- --projeto <rascunho> --saida <rascunho>/galeria.html
// Abra galeria.html no navegador: as setas ← → trocam de grupo. Num roteiro do Playwright:
// window.__galeria.mostrar('casa') devolve a contagem de triângulos de cada item do grupo, e
// window.__galeria.olhar(x, y, z, ax, ay, az, fov) põe a câmera em (x,y,z) olhando para (ax,ay,az).
// A luz imita a da direção visual: sol baixo e quente, sombra fria, ACES.
var Galeria = (function () {
  var tela = document.getElementById('jogo');
  var render = new THREE.WebGLRenderer({ canvas: tela, antialias: true });
  var cena = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(40, 1, 0.02, 400);
  var grupo = new THREE.Group();
  var chao = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: 0x716b47 }));
  var caixaTudo = new THREE.Box3(), centro = new THREE.Vector3(), tam = new THREE.Vector3();
  var proprias = [];     // geometrias que a galeria criou (fundidas, colocadas): ela descarta

  render.toneMapping = THREE.ACESFilmicToneMapping;
  render.toneMappingExposure = 1.05;
  cena.background = new THREE.Color(0x9fa9a6);
  cena.fog = new THREE.Fog(0x9fa9a6, 40, 160);
  chao.rotation.x = -Math.PI / 2;
  cena.add(chao, grupo, new THREE.HemisphereLight(0x9fb4c8, 0x4a4632, 3.0));
  var sol = new THREE.DirectionalLight(0xffd9a0, 3.4);
  sol.position.set(-7, 6.2, 9);
  cena.add(sol);

  function ajustar() {
    var l = window.innerWidth, a = window.innerHeight;
    render.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    render.setSize(l, a, false);
    camera.aspect = l / a; camera.updateProjectionMatrix();
  }
  function limpar() {
    var i;
    while (grupo.children.length) { var f = grupo.children[0]; grupo.remove(f); if (f.isInstancedMesh) f.dispose(); }
    for (i = 0; i < proprias.length; i++) proprias[i].dispose();
    proprias.length = 0;
  }
  function malha(geo, familia, x, y, z, ry) {
    var m = new THREE.Mesh(geo, Malhas.material(familia));
    m.position.set(x || 0, y || 0, z || 0); m.rotation.y = ry || 0;
    grupo.add(m);
    return m;
  }
  function olhar(x, y, z, ax, ay, az, fov) {
    camera.fov = fov || 40; camera.updateProjectionMatrix();
    camera.position.set(x, y, z); camera.lookAt(ax, ay, az);
  }
  function enquadrar(dx, dy, dz, folga) {
    caixaTudo.setFromObject(grupo);
    caixaTudo.getCenter(centro); caixaTudo.getSize(tam);
    var raio = Math.max(tam.x, tam.y * 1.4, tam.z) * (folga || 0.75);
    olhar(centro.x + dx * raio, centro.y + dy * raio, centro.z + dz * raio, centro.x, centro.y, centro.z);
  }
  // Um lote instanciado de bonecos, como o do jogo. itens = [tipo, fase, x, z, rumo, tons, mira, arma]
  function bonecos(variante, itens) {
    var P = Malhas.partes(variante), n = P.geometrias.length, inst = [], M = [], i, k, s = {}, cor = new THREE.Color(), mArma = new THREE.Matrix4();
    for (k = 0; k < n; k++) { inst[k] = new THREE.InstancedMesh(P.geometrias[k], Malhas.material('personagem'), itens.length); inst[k].frustumCulled = false; grupo.add(inst[k]); M.push(new THREE.Matrix4()); }
    for (i = 0; i < itens.length; i++) {
      var t = itens[i];
      Malhas.pose(t[0], t[1], s, t[6]);
      Malhas.boneco(s, t[2], 0, t[3], t[4], 1, M);
      for (k = 0; k < n; k++) { inst[k].setMatrixAt(i, M[k]); inst[k].setColorAt(i, cor.set(t[5] ? t[5][k] : 0xffffff)); }
      if (t[7]) { var a = malha(Malhas.arma(t[7]), 'personagem'); Malhas.armaNaMao(s, M, mArma, t[7]); a.matrixAutoUpdate = false; a.matrix.copy(mArma); }
    }
    for (k = 0; k < n; k++) { inst[k].instanceMatrix.needsUpdate = true; if (inst[k].instanceColor) inst[k].instanceColor.needsUpdate = true; }
  }
  function contarBoneco(variante, info) {
    var P = Malhas.partes(variante), t = 0, i;
    for (i = 0; i < P.geometrias.length; i++) { info[variante + '-' + P.medidas.ordem[i]] = Malhas.triangulos(P.geometrias[i]); t += Malhas.triangulos(P.geometrias[i]); }
    info[variante] = t;
  }
  // Fila de geometrias de uma lista de ids, com todas as variações.
  function fila(ids, info, passoX, passoZ, porFila, giro) {
    var i, v, n = 0;
    for (i = 0; i < ids.length; i++) for (v = 0; v < Malhas.variacoes(ids[i]); v++) {
      var g = Malhas.objeto(ids[i], v);
      info[ids[i] + (v ? '-' + v : '')] = Malhas.triangulos(g);
      malha(g, 'cenario', (n % porFila) * passoX, 0, -Math.floor(n / porFila) * passoZ, giro);
      n++;
    }
  }

  var MATO = ['arbusto', 'touceira', 'tronco-caido', 'toco', 'pedra'], MOBILIA = ['mesa', 'cadeira', 'cama', 'fogao', 'geladeira', 'sofa', 'armario', 'estante'];
  var GRANDES = ['sucata', 'caminhao-tombado', 'poste', 'caixa-dagua'];
  var sombreada = false;
  var GRUPOS = {
    personagem: function (info) {
      contarBoneco('sobrevivente', info);
      bonecos('sobrevivente', [['parado', 0.25, 0, 0, 0.35], ['parado', 0.25, 1.1, 0, Math.PI / 2 + 0.2], ['parado', 0.25, 2.2, 0, Math.PI + 0.3], ['andando', 0.2, 3.4, 0, 0.9], ['correndo', 0.22, 4.7, 0, 0.9]]);
      olhar(2.3, 1.35, 6.2, 2.3, 0.9, 0, 36);
    },
    rosto: function (info) {
      bonecos('sobrevivente', [['parado', 0.25, 0, 0, -0.15]]); bonecos('afogado', [['parado-afogado', 0.25, 0.75, 0, -0.1, Malhas.aparencias('afogado')[1]]]);
      olhar(0.35, 1.62, 1.9, 0.36, 1.5, 0, 34);
    },
    afogados: function (info) {
      var A = Malhas.aparencias('afogado');
      contarBoneco('afogado', info);
      bonecos('afogado', [['parado-afogado', 0.1, 0, 0, 0.2, A[0]], ['arrastando', 0.1, 1.2, 0, 0.5, A[1]], ['arrastando', 0.6, 2.4, 0, -0.4, A[2]], ['perseguindo', 0.2, 3.6, 0, 0.4, A[3]], ['agarrando', 0.5, 4.8, 0, -0.5, A[4]], ['atacando', 0.35, 6.0, 0, -0.2, A[5]]]);
      olhar(3, 1.5, 7.4, 3, 0.85, 0, 38);
    },
    poses: function (info) {
      var T = [['parado', 0], ['andando', 0], ['andando', 0.25], ['andando', 0.5], ['correndo', 0], ['correndo', 0.25], ['correndo', 0.5], ['ferido', 0.25], ['agachado', 0], ['agachado-andando', 0.25], ['pulando', 0.5],
        ['golpeando', 0.05, 'machado'], ['golpeando', 0.32, 'machado'], ['golpeando', 0.52, 'machado'], ['mirando', 0, 'fuzil'], ['mirando', 0, 'escopeta', 0.35], ['mirando-curta', 0, 'pistola'], ['caindo', 0.45], ['caindo', 1], ['caido', 0.45], ['caido', 1]], L = [], i;
      for (i = 0; i < T.length; i++) L.push([T[i][0], T[i][1], (i % 11) * 1.25, i < 11 ? -3.2 : 0, i < 11 ? 1.1 : (T[i][0].indexOf('mirando') === 0 ? 0.9 : 1.1), null, T[i][3], T[i][2]]);
      bonecos('sobrevivente', L);
      olhar(6.2, 2.6, 11, 6.2, 0.75, -1.4, 40);
    },
    armas: function (info) {
      var ids = Malhas.armas, i;
      chao.visible = false;
      for (i = 0; i < ids.length; i++) {
        var g = Malhas.arma(ids[i]), f = Math.floor(i / 6), y = 1.3 - (i % 6) * 0.27;
        info[ids[i]] = Malhas.triangulos(g);
        malha(g, 'personagem', f * 1.35, y, 0, Math.PI / 2 - 0.25);      // de lado, cano para a esquerda
      }
      olhar(0.55, 0.75, 2.6, 0.55, 0.62, 0, 34);
    },
    maos: function (info) {
      var m = Malhas.maos(), k, L = ['pistola', 'fuzil', 'facao', 'escopeta'], i;
      for (k in m) if (m[k] && m[k].isBufferGeometry) info['maos-' + k] = Malhas.triangulos(m[k]);
      chao.visible = false;
      for (i = 0; i < L.length; i++) {
        var a = Malhas.armaInfo(L[i]), x = (i % 2) * 0.8, y = -Math.floor(i / 2) * 0.55;
        malha(Malhas.arma(L[i]), 'personagem', x, y, 0, 0.5);
        malha(m[a.maoD], 'personagem', x, y, 0, 0.5);
        if (a.maoE) { var g = malha(m[a.maoE], 'personagem', 0, 0, 0, 0.5); g.position.set(x + a.apoio.x * Math.cos(0.5) + a.apoio.z * Math.sin(0.5), y + a.apoio.y, a.apoio.z * Math.cos(0.5) - a.apoio.x * Math.sin(0.5)); }
      }
      olhar(0.3, 0.35, 1.4, 0.4, -0.25, -0.2, 45);
    },
    // O que o jogador vê em 1ª pessoa: arma e mãos presas à câmera.
    'primeira-pessoa': function (info) { primeira('fuzil'); },
    arvores: function (info) { fila(['arvore'], info, 5.6, 8, 6, 0.4); (function () { for (var v = 0; v < 5; v++) { var g = Malhas.objeto('arvore-longe', v); info['longe-' + v] = Malhas.triangulos(g); malha(g, 'cenario', v * 5.6 + 2, 0, -16, 0.4); } })(); olhar(10.5, 1.8, 20, 10.8, 3.3, 0, 48); },
    mato: function (info) { fila(MATO, info, 2.7, 3, 6, 0.4); olhar(6.2, 3.0, 9.5, 6.6, 0.1, -1.2, 48); },
    objetos: function (info) {
      var ids = [], i;
      for (i = 0; i < Malhas.objetos.length; i++) if (['arvore', 'arvore-longe'].concat(MATO, MOBILIA, GRANDES).indexOf(Malhas.objetos[i]) < 0) ids.push(Malhas.objetos[i]);
      fila(ids, info, 3.1, 4.4, 6, 0.45); olhar(7.8, 4.2, 11.5, 7.8, 0.9, -2.6, 40);
    },
    grandes: function (info) { fila(GRANDES, info, 8.5, 9, 5, 0.6); olhar(13, 4.2, 21, 13, 2.2, 0, 44); },
    mobilia: function (info) { fila(MOBILIA, info, 2.3, 3, 4, 0.4); olhar(3.5, 3.1, 7.6, 3.5, 0.7, -1.2, 40); },
    veiculos: function (info) {
      var ids = Malhas.veiculos, i, k, X = [0, 2.0, 5.2, 9.2, 14], f;
      for (i = 0; i < ids.length; i++) {
        var v = Malhas.veiculo(ids[i]);
        info[ids[i]] = Malhas.triangulos(v.carroceria); info[ids[i] + '-roda'] = Malhas.triangulos(v.roda);
        for (f = 0; f < 2; f++) {                    // na fila do fundo, de costas
          var g = new THREE.Group(), m = new THREE.Mesh(v.carroceria, Malhas.material('veiculo'));
          g.add(m);
          for (k = 0; k < v.rodas.length; k++) { m = new THREE.Mesh(v.roda, Malhas.material('veiculo')); m.position.set(v.rodas[k].x, v.rodas[k].y, v.rodas[k].z); if (v.rodas[k].x < 0) m.rotation.y = Math.PI; g.add(m); }
          g.position.set(X[i], 0, -f * 9); g.rotation.y = f ? Math.PI + 0.5 : -0.5;
          grupo.add(g);
        }
      }
      olhar(6.5, 4.6, 14.5, 7, 0.6, -2.5, 42);
    },
    pecas: function (info) {
      var ids = Malhas.pecas, paletas = ['alvenaria', 'madeira', 'metal', 'concreto'], i, g, n = 0, v;
      for (i = 0; i < ids.length; i++) for (v = 0; v < Malhas.variacoesPeca(ids[i]); v++) {
        var op = { vao: ids[i] === 'telhado' || ids[i] === 'empena' ? 2 : 1, variacao: v };
        g = Malhas.peca(ids[i], ids[i] === 'porta' || ids[i] === 'piso' || ids[i] === 'cerca' || ids[i] === 'portao' || ids[i] === 'teto' ? 'madeira' : 'alvenaria', op);
        info[ids[i] + (v ? '-' + v : '')] = Malhas.triangulos(g);
        malha(g, 'cenario', (n % 7) * 3.3, ids[i] === 'fundacao' ? 1.6 : 0.05, -Math.floor(n / 7) * 6, ids[i] === 'empena' ? -Math.PI / 2 : 0.15);
        n++;
      }
      for (i = 0; i < 4; i++) { info['parede-' + paletas[i]] = Malhas.triangulos(Malhas.peca('parede', paletas[i])); malha(Malhas.peca('parede', paletas[i]), 'cenario', i * 3.3, 0.05, 5, 0.15); malha(Malhas.peca('parede-janela', paletas[i]), 'cenario', 13.2 + i * 2.6, 0.05, 5, 0.15); }
      olhar(10.5, 8, 21, 10.8, 0.9, -1.5, 42);
    },
    casa: function (info) {
      var L = [], i, k, p = 'madeira', q = 'alvenaria', t0 = performance.now();
      function por(id, x, y, z, giro, pal, op) { var g = Malhas.colocada(Malhas.peca(id, pal || q, op), x, y, z, giro); L.push(g); proprias.push(g); }
      for (i = 0; i < 4; i++) {
        for (k = 0; k < 3; k++) { por('piso', i * 2, 0, k * 2, 0, p); por('fundacao', i * 2, 0, k * 2, 0, 'concreto'); por('teto', i * 2, 0, k * 2, 0, p); }
        por(i === 1 ? 'parede-janela' : 'parede', i * 2, 0, 0, 0, q, { variacao: i % 3 });
        por(i === 1 ? 'parede-porta' : (i === 0 || i === 3 ? 'parede-janela' : 'parede'), i * 2, 0, 6, 0, q, { variacao: i === 0 ? 2 : (i === 2 ? 1 : 0) });
        por('telhado', i * 2, 3, 0, 0, q, { vao: 3, variacao: i === 2 ? 1 : 0 });
      }
      for (k = 0; k < 3; k++) { por('parede', 0, 0, k * 2, 1, q, { variacao: k }); por(k === 1 ? 'parede-janela' : 'parede', 8, 0, k * 2, 1, q, { variacao: k === 2 ? 1 : 0 }); }
      por('empena', 0, 3, 0, 0, q, { vao: 3 }); por('empena', 8, 3, 0, 0, q, { vao: 3 });
      por('pilar', 0, 0, 0, 0, 'concreto'); por('pilar', 8, 0, 0, 0, 'concreto'); por('pilar', 0, 0, 6, 0, 'concreto'); por('pilar', 8, 0, 6, 0, 'concreto');
      for (i = -1; i < 5; i++) por('cerca', i * 2, 0, 10, 0, p, { variacao: i === 3 ? 1 : 0 });
      por('escada', 13, 0, 6, 2, p); por('meia-parede', 9, 0, 9, 1, q); por('portao', 10, 0, 10, 0, p);
      info.msPecas = Math.round(performance.now() - t0);
      var casa = Malhas.fundir(L);
      proprias.push(casa);
      info.casaFundida = Malhas.triangulos(casa);
      if (sombreada) { t0 = performance.now(); Malhas.sombrear(casa, { alcance: 0.9, forca: 0.55 }); info.msSombrear = Math.round(performance.now() - t0); }
      malha(casa, 'cenario', 0, 0.1, 0, 0);
      // a folha da porta fica solta (abre por código), na dobradiça do vão
      malha(Malhas.peca('porta', p), 'cenario', 2 + Malhas.GRADE.portaX, 0.1, 6, 0.9);
      malha(Malhas.objeto('arvore', 0), 'cenario', -4, 0, 2, 0);
      malha(Malhas.objeto('barril', 0), 'cenario', 9, 0, 7, 0);
      malha(Malhas.objeto('caixote'), 'cenario', 6.6, 0, 7.2, 0.3);
      malha(Malhas.objeto('arbusto', 1), 'cenario', 0.4, 0, 7.1, 0.3); malha(Malhas.objeto('touceira', 0), 'cenario', 5.2, 0, 6.8, 0.3); malha(Malhas.objeto('touceira', 1), 'cenario', -1.0, 0, 5, 0.3);
      olhar(2.2, 2.0, 18, 4, 1.9, 5, 44);
    },
    // A mesma casa vista por trás e de baixo: confere a outra água, a empena e o beiral.
    'casa-fundos': function (info) { GRUPOS.casa(info); olhar(-7, 1.7, -8, 3, 1.9, 2, 44); },
    'casa-dentro': function (info) { GRUPOS.casa(info); olhar(7.4, 1.7, 0.6, 1.5, 1.2, 4.6, 62); },
    // Por dentro com a oclusão pintada na casa já fundida (Malhas.sombrear).
    'casa-sombreada': function (info) { sombreada = true; GRUPOS.casa(info); sombreada = false; olhar(7.4, 1.7, 0.6, 1.5, 1.2, 4.6, 62); },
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
  };
  // Um item só, de perto: 'objeto:arvore:2', 'veiculo:sedan', 'arma:pistola', 'peca:parede:1:metal', 'pp:pistola'.
  function solto(nome, info) {
    var q = nome.split(':'), g, v = Number(q[2]) || 0, k;
    if (q[0] === 'pp') { primeira(q[1]); return; }
    if (q[0] === 'veiculo') {
      var V = Malhas.veiculo(q[1]);
      malha(V.carroceria, 'veiculo'); for (k = 0; k < V.rodas.length; k++) malha(V.roda, 'veiculo', V.rodas[k].x, V.rodas[k].y, V.rodas[k].z, V.rodas[k].x < 0 ? Math.PI : 0);
      g = V.carroceria;
    } else { g = q[0] === 'objeto' ? Malhas.objeto(q[1], v) : (q[0] === 'arma' ? Malhas.arma(q[1]) : Malhas.peca(q[1], q[3] || 'alvenaria', { variacao: v, vao: 2 })); malha(g, 'cenario'); }
    info[nome] = Malhas.triangulos(g);
    chao.visible = q[0] !== 'arma';
    enquadrar(-0.9, 0.45, 1.1, 1.0);
  }
  function primeira(id) {
    var m = Malhas.maos(), a = Malhas.armaInfo(id), g = new THREE.Group(), p = a.primeira, e, k;
    function por(geo, v) { e = new THREE.Mesh(geo, Malhas.material('personagem')); if (v) e.position.set(v.x, v.y, v.z); g.add(e); }
    por(Malhas.arma(id)); por(m[a.maoD]); if (a.maoE) por(m[a.maoE], a.apoio);
    g.position.set(p.x, p.y, p.z); g.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0, 'YXZ');
    var cam = new THREE.Group(); cam.position.set(0, 1.62, 8); cam.add(g); grupo.add(cam);
    for (k = 0; k < 4; k++) malha(Malhas.objeto('arvore', k), 'cenario', -9 + k * 6, 0, -8 - k * 2, k);
    bonecos('afogado', [['arrastando', 0.2, 0.6, 2, 0.1, Malhas.aparencias('afogado')[0]], ['perseguindo', 0.2, -1.6, 0, 0.3, Malhas.aparencias('afogado')[3]]]);
    olhar(0, 1.62, 8, 0, 1.62, 0, 62);
  }

  function mostrar(nome) {
    var info = {};
    limpar(); chao.visible = true;
    if (GRUPOS[nome]) GRUPOS[nome](info); else if (nome.indexOf(':') > 0) solto(nome, info);
    render.render(cena, camera);
    return info;
  }

  var NOMES = Object.keys(GRUPOS), atual = 0;
  window.addEventListener('resize', ajustar);
  window.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : (e.key === 'ArrowLeft' ? -1 : 0); if (d) { atual = (atual + d + NOMES.length) % NOMES.length; mostrar(NOMES[atual]); } });
  ajustar();
  (function quadro() { render.render(cena, camera); window.requestAnimationFrame(quadro); })();
  // Conferências sem olho: cache, paleta avulsa, variações, atributos, poses sem NaN e com o pé no
  // chão, altura do boneco, descarte e tempo de fazer tudo.
  function teste() {
    var r = {}, s = {}, tipos = Malhas.poses.concat(['outro']), i, f, k, ok = true, t0 = performance.now(), todas = [], v;
    Malhas.descartar();
    for (i = 0; i < Malhas.objetos.length; i++) for (v = 0; v < Malhas.variacoes(Malhas.objetos[i]); v++) todas.push(Malhas.objeto(Malhas.objetos[i], v));
    r.msObjetos = Math.round(performance.now() - t0); t0 = performance.now();
    todas = todas.concat(Malhas.partes().geometrias, Malhas.partes('afogado').geometrias); r.msPartes = Math.round(performance.now() - t0); t0 = performance.now();
    for (i = 0; i < Malhas.armas.length; i++) todas.push(Malhas.arma(Malhas.armas[i]));
    r.msArmas = Math.round(performance.now() - t0); t0 = performance.now();
    for (i = 0; i < Malhas.veiculos.length; i++) todas.push(Malhas.veiculo(Malhas.veiculos[i]).carroceria, Malhas.veiculo(Malhas.veiculos[i]).roda);
    r.msVeiculos = Math.round(performance.now() - t0); t0 = performance.now();
    for (i = 0; i < Malhas.pecas.length; i++) for (k in Malhas.PALETAS) todas.push(Malhas.peca(Malhas.pecas[i], k));
    r.msPecas = Math.round(performance.now() - t0);
    r.geometrias = todas.length; r.formato = true; r.valoresFinitos = true;
    for (i = 0; i < todas.length; i++) {
      if (Object.keys(todas[i].attributes).sort().join() !== 'color,normal,position' || todas[i].index) r.formato = false;
      for (k in todas[i].attributes) { var a = todas[i].attributes[k].array; for (f = 0; f < a.length; f++) if (!Number.isFinite(a[f]) || (k === 'color' && (a[f] < 0 || a[f] > 1.2))) r.valoresFinitos = k + i; }
    }
    r.mesmoMaterial = Malhas.material('cenario') === Malhas.material('cenario') && Malhas.material('cenario') !== Malhas.material('veiculo');
    r.cachePeca = Malhas.peca('parede', 'metal') === Malhas.peca('parede', 'metal');
    var avulsa = Malhas.peca('parede', { base: 0x445566, escuro: 0x223344, claro: 0x667788, detalhe: 0x111111, telhado: 0x333333 });
    r.paletaAvulsa = Malhas.triangulos(avulsa) > 18 && avulsa !== Malhas.peca('parede', 'metal'); avulsa.dispose();
    r.idRuim = Malhas.peca('nada') === null && Malhas.objeto('nada') === null && Malhas.veiculo('nada') === null && Malhas.arma('nada') === null && Malhas.armaInfo('nada') === null && Malhas.variacoes('nada') === 0;
    r.rodasSedan = Malhas.veiculo('sedan').rodas.length;
    // o pé mais baixo de cada pose fica no chão (menos no pulo e no ar da corrida)
    var caixaP = new THREE.Box3(), M = [], P = Malhas.partes(), topo, base; r.pes = {};
    for (i = 0; i < 10; i++) M.push(new THREE.Matrix4());
    for (i = 0; i < tipos.length; i++) {
      var pior = 0;
      for (f = 0; f <= 20; f++) {
        Malhas.pose(tipos[i], f / 20, s); for (k in s) if (!Number.isFinite(s[k])) ok = false;
        Malhas.boneco(s, 0, 0, 0, 0, 1, M); base = 9;
        for (k = 8; k < 10; k++) { var pos = P.geometrias[k].attributes.position, vv = new THREE.Vector3(), q; for (q = 0; q < pos.count; q++) { vv.fromBufferAttribute(pos, q).applyMatrix4(M[k]); base = Math.min(base, vv.y); } }
        if (Math.abs(base) > Math.abs(pior)) pior = base;
      }
      r.pes[tipos[i]] = Math.round(pior * 1000) / 1000;
    }
    r.posesFinitas = ok; r.camposDaPose = Object.keys(s).length;
    topo = 0; base = 9;
    Malhas.boneco(Malhas.pose('parado', 0, s), 0, 0, 0, 0, 1, M);
    for (i = 0; i < 10; i++) { P.geometrias[i].computeBoundingBox(); caixaP.copy(P.geometrias[i].boundingBox).applyMatrix4(M[i]); topo = Math.max(topo, caixaP.max.y); base = Math.min(base, caixaP.min.y); }
    r.bonecoDe = Math.round(base * 100) / 100; r.bonecoAte = Math.round(topo * 100) / 100;
    limpar(); Malhas.descartar();
    r.depoisDeDescartar = Malhas.triangulos(Malhas.peca('piso')) > 18;
    mostrar('casa');
    return r;
  }
  window.__galeria = { mostrar: mostrar, olhar: olhar, grupos: NOMES, teste: teste };
  mostrar(NOMES[0]);
  return { mostrar: mostrar };
})();
