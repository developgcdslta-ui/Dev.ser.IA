// Bonecos: um lote de personagens de 6 partes rígidas (as de `Malhas.partes()`), cada parte numa
// InstancedMesh com o material 'personagem'. O jogador usa um lote de 1; os Afogados usarão o mesmo
// esquema com 40. As geometrias são do cache de Malhas: `descartar` não dá dispose nelas.
var Bonecos = (function () {
  var NADA = new THREE.Matrix4().makeScale(0, 0, 0);
  var cor = new THREE.Color();

  function criar(capacidade, cena) {
    var P = Malhas.partes(), mat = Malhas.material('personagem');
    var n = Math.max(1, Math.floor(Number.isFinite(capacidade) ? capacidade : 1)), k, i;
    var B = { capacidade: n, malhas: [], matrizes: [], pose: {}, cena: cena, visivel: true };
    for (k = 0; k < 6; k++) {
      var inst = new THREE.InstancedMesh(P.geometrias[k], mat, n);
      inst.name = 'boneco-' + P.medidas.ordem[k];
      for (i = 0; i < n; i++) inst.setMatrixAt(i, NADA);
      inst.frustumCulled = false; // as instâncias andam pelo mundo: uma esfera fixa ficaria velha
      inst.matrixAutoUpdate = false;
      B.malhas.push(inst);
      B.matrizes.push(new THREE.Matrix4());
      cena.add(inst);
    }

    /** Põe o boneco `i` de pés em (x, y, z), olhando para `rumo`, na pose `tipo` em `fase` (0..1). Não aloca. */
    B.por = function (i, tipo, fase, x, y, z, rumo, escala) {
      if (i < 0 || i >= n) return;
      Malhas.boneco(Malhas.pose(tipo, fase, B.pose), x, y, z, rumo, escala || 1, B.matrizes);
      for (var q = 0; q < 6; q++) { B.malhas[q].setMatrixAt(i, B.matrizes[q]); B.malhas[q].instanceMatrix.needsUpdate = true; }
    };
    B.esconder = function (i) {
      if (i < 0 || i >= n) return;
      for (var q = 0; q < 6; q++) { B.malhas[q].setMatrixAt(i, NADA); B.malhas[q].instanceMatrix.needsUpdate = true; }
    };
    /** Tom do boneco `i` (multiplica a cor do vértice). */
    B.tingir = function (i, hex) {
      if (i < 0 || i >= n) return;
      cor.set(hex);
      for (var q = 0; q < 6; q++) { B.malhas[q].setColorAt(i, cor); B.malhas[q].instanceColor.needsUpdate = true; }
    };
    /** Liga ou desliga o desenho do lote inteiro. */
    B.mostrar = function (sim) {
      B.visivel = !!sim;
      for (var q = 0; q < 6; q++) B.malhas[q].visible = B.visivel;
    };
    B.descartar = function () {
      for (var q = 0; q < 6; q++) { B.cena.remove(B.malhas[q]); B.malhas[q].dispose(); }
      B.malhas.length = 0;
    };
    return B;
  }

  return { criar: criar };
})();

// Jogador: o boneco de Malhas (6 partes rígidas), andar, correr, pular e a câmera em 1ª e 3ª pessoa.
// Lê AÇÕES da Entrada, nunca botões. Em 1ª pessoa o corpo não é desenhado.
var Jogador = (function () {
  var INICIO_X = -760, INICIO_Z = 700, RUMO_INICIAL = Math.PI; // de frente para o norte, rumo à Vila
  var ANDAR = 4.2, CORRER = 7.4, PULO = 6.6, GRAVIDADE = -20, OLHO = 1.62;
  var CICLO = 3.9 / (Math.PI * 2); // ciclos de passada por metro (o som do passo usa a mesma conta)
  var J = {
    boneco: null, sombra: null, respiro: 0,
    pos: new THREE.Vector3(INICIO_X, 0, INICIO_Z), vx: 0, vz: 0, vy: 0, noChao: true, rumo: RUMO_INICIAL,
    yaw: RUMO_INICIAL + Math.PI, pitch: 0.22, cam: 3, dist: 5.2, passoT: 0, modo: 'ape', pronto: false,
  };
  var corpo = { x: 0, y: 0, z: 0, raio: 0.4, altura: 1.8 };
  var mov = { x: 0, y: 0 };
  var giro = { yaw: 0, pitch: 0 };
  var alvo = new THREE.Vector3();
  var desejada = new THREE.Vector3();

  function iniciar() {
    J.boneco = Bonecos.criar(1, Palco.cena);
    J.sombra = Mundo.criarSombra(0.6);
    Palco.cena.add(J.sombra);
    J.pronto = true;
    posicionar(INICIO_X, INICIO_Z, RUMO_INICIAL);
  }

  /** Põe o jogador em (x, z). Com y acima do chão (save no meio do pulo), ele continua caindo dali. */
  function posicionar(x, z, rumo, y) {
    x = limitar(x, -1020, 1020); z = limitar(z, -1020, 1020);
    var chao = Mundo.altura(x, z);
    J.pos.set(x, chao, z);
    J.vx = 0; J.vz = 0; J.vy = 0; J.noChao = true; J.passoT = 0;
    J.rumo = Number.isFinite(rumo) ? rumo : RUMO_INICIAL;
    if (Number.isFinite(y) && y > chao + 0.05) { J.pos.y = y; J.noChao = false; }
    J.yaw = J.rumo + Math.PI;
    if (!J.pronto) return;
    aplicarTransformacao();
    apontarCamera(true, 0);
  }

  function aplicarTransformacao() {
    var vel = Math.sqrt(J.vx * J.vx + J.vz * J.vz);
    var tipo = vel < 0.4 ? 'parado' : (vel > (ANDAR + CORRER) / 2 ? 'correndo' : 'andando');
    var fase = tipo === 'parado' ? J.respiro : J.passoT * CICLO;
    J.boneco.por(0, tipo, fase - Math.floor(fase), J.pos.x, J.pos.y, J.pos.z, J.rumo, 1);
    J.boneco.mostrar(J.cam === 3);
    var chao = Mundo.altura(J.pos.x, J.pos.z);
    J.sombra.position.set(J.pos.x, chao + 0.05, J.pos.z);
    var s = limitar(1 - (J.pos.y - chao) * 0.12, 0.45, 1);
    J.sombra.scale.set(s, 1, s);
  }

  function definirCamera(cam) {
    J.cam = cam === 1 ? 1 : 3;
    J.pitch = limitar(J.pitch, J.cam === 1 ? -1.25 : -0.3, J.cam === 1 ? 1.25 : 1.1);
    if (J.cam === 1) J.rumo = J.yaw + Math.PI;
    if (!J.pronto) return;
    aplicarTransformacao();
    apontarCamera(true, 0);
  }

  /** Um passo da simulação (dt em segundos, no máximo 1/30). */
  function atualizar(dt) {
    Entrada.mover(mov);
    Entrada.olhar(dt, giro);
    J.yaw += giro.yaw;
    if (J.yaw > 1000 || J.yaw < -1000) J.yaw = J.yaw % (Math.PI * 2);
    J.pitch = limitar(J.pitch + giro.pitch, J.cam === 1 ? -1.25 : -0.3, J.cam === 1 ? 1.25 : 1.1);
    if (Entrada.apertou('camera')) { definirCamera(J.cam === 1 ? 3 : 1); Som.menu(); }
    if (Entrada.apertou('pular')) pular();

    var forca = Math.min(1, Math.sqrt(mov.x * mov.x + mov.y * mov.y));
    if (Entrada.apertou('agachar')) J.agachado = !J.agachado;
    if (Entrada.acao('correr')) J.agachado = false; // correr levanta
    var vmax = Entrada.acao('correr') ? CORRER : (J.agachado ? ANDAR * 0.5 : ANDAR);
    // frente de quem olha = (-sen yaw, -cos yaw); direita = (cos yaw, -sen yaw)
    var fx = -Math.sin(J.yaw), fz = -Math.cos(J.yaw);
    var rx = Math.cos(J.yaw), rz = -Math.sin(J.yaw);
    var dx = rx * mov.x - fx * mov.y;
    var dz = rz * mov.x - fz * mov.y;
    var k = suave(10, dt);
    J.vx = misturar(J.vx, dx * vmax, k);
    J.vz = misturar(J.vz, dz * vmax, k);
    if (J.cam === 1) J.rumo = J.yaw + Math.PI;                       // 1ª pessoa: o corpo acompanha o olhar
    else if (forca > 0.05) J.rumo = anguloMisturar(J.rumo, Math.atan2(dx, dz), suave(12, dt));

    corpo.x = J.pos.x; corpo.y = J.pos.y; corpo.z = J.pos.z;
    Colisao.mover(corpo, J.vx * dt, J.vz * dt);
    J.pos.x = corpo.x; J.pos.z = corpo.z;

    var chao = Colisao.pisoEm(J.pos.x, J.pos.z, J.pos.y + 1);
    var pousou = false;
    if (J.noChao) {
      if (J.pos.y - chao > 0.6) J.noChao = false; else J.pos.y = chao; // desce rampa sem "voar"; sobe sempre
    }
    if (!J.noChao) {
      J.vy += GRAVIDADE * dt;
      J.pos.y += J.vy * dt;
      if (J.pos.y <= chao) { J.pos.y = chao; J.vy = 0; J.noChao = true; pousou = true; }
    }

    var vel = Math.sqrt(J.vx * J.vx + J.vz * J.vz);
    if (vel > 0.4) {
      J.passoT += dt * vel;
      if (J.noChao && Math.sin(J.passoT * 3.9) * Math.sin((J.passoT - dt * vel) * 3.9) < 0) Som.passo();
    } else J.passoT = 0;
    J.respiro += dt * 0.3;
    if (J.respiro > 1) J.respiro -= 1;
    aplicarTransformacao();
    if (pousou) Som.pouso();
    apontarCamera(false, dt);
  }

  function pular() {
    if (!J.noChao) return false;
    J.vy = PULO; J.noChao = false; J.pos.y += 0.02;
    Som.pulo();
    return true;
  }

  // Para onde se olha: (-sen yaw · cos pitch, -sen pitch, -cos yaw · cos pitch). Pitch positivo = para baixo.
  function apontarCamera(imediato, dt) {
    var cp = Math.cos(J.pitch), sp = Math.sin(J.pitch);
    var ox = -Math.sin(J.yaw) * cp, oy = -sp, oz = -Math.cos(J.yaw) * cp;
    var cam = Palco.camera;
    if (J.cam === 1) {
      cam.position.set(J.pos.x, J.pos.y + OLHO, J.pos.z);
      alvo.set(cam.position.x + ox, cam.position.y + oy, cam.position.z + oz);
    } else {
      alvo.set(J.pos.x, J.pos.y + 1.5, J.pos.z);
      desejada.set(alvo.x - ox * J.dist, alvo.y - oy * J.dist, alvo.z - oz * J.dist);
      var chao = Mundo.altura(desejada.x, desejada.z) + 0.5;
      if (desejada.y < chao) desejada.y = chao;
      if (imediato) cam.position.copy(desejada); else cam.position.lerp(desejada, suave(14, dt));
    }
    cam.lookAt(alvo);
  }

  /** Câmera do título: gira devagar em volta do personagem parado, sempre em 3ª pessoa. */
  function cameraVitrine(t) {
    var cam = J.cam, yaw = J.yaw, pitch = J.pitch;
    J.cam = 3; J.yaw = J.rumo + Math.PI + Math.sin(t * 0.15) * 0.9; J.pitch = 0.28;
    J.boneco.mostrar(true);
    apontarCamera(true, 0);
    J.cam = cam; J.yaw = yaw; J.pitch = pitch;
  }

  /** De onde e para onde sai o tiro (os olhos e a direção do olhar). */
  function mira(saidaOrigem, saidaDirecao) {
    var cp = Math.cos(J.pitch);
    saidaOrigem.set(J.pos.x, J.pos.y + OLHO, J.pos.z);
    saidaDirecao.set(-Math.sin(J.yaw) * cp, -Math.sin(J.pitch), -Math.cos(J.yaw) * cp);
  }

  function teleportar(x, z) {
    posicionar(x, z, J.rumo);
    Pedacos.preparar(J.pos.x, J.pos.z);
    posicionar(x, z, J.rumo);
  }

  /** Resumo do corpo para os testes (aloca; não é para rodar por quadro). */
  function diagnostico() {
    var b = J.boneco, caixa = new THREE.Box3(), m = new THREE.Matrix4(), P = Malhas.partes(), mat = Malhas.material('personagem');
    var r = { partes: b.malhas.length, capacidade: b.capacidade, instanciadas: true, material: true, geometrias: true, visivel: b.visivel, base: 1e9, topo: -1e9 };
    for (var k = 0; k < b.malhas.length; k++) {
      var inst = b.malhas[k];
      if (!inst.isInstancedMesh || inst.count !== b.capacidade || !inst.parent) r.instanciadas = false;
      if (inst.material !== mat) r.material = false;
      if (inst.geometry !== P.geometrias[k]) r.geometrias = false;
      if (!inst.visible) r.visivel = false;
      inst.getMatrixAt(0, m);
      if (!inst.geometry.boundingBox) inst.geometry.computeBoundingBox();
      caixa.copy(inst.geometry.boundingBox).applyMatrix4(m);
      r.base = Math.min(r.base, caixa.min.y - J.pos.y); r.topo = Math.max(r.topo, caixa.max.y - J.pos.y);
    }
    r.base = Math.round(r.base * 100) / 100; r.topo = Math.round(r.topo * 100) / 100;
    return r;
  }
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.jogador = diagnostico;

  function num(v, padrao, min, max) { return Number.isFinite(v) ? limitar(v, min, max) : padrao; }

  Sistemas.registrar({
    nome: 'jogador', ordem: 50,
    iniciar: iniciar,
    novaPartida: function () {
      J.pitch = 0.22;
      posicionar(INICIO_X, INICIO_Z, RUMO_INICIAL);
    },
    atualizar: atualizar,
    aoPausar: function () { J.vx = 0; J.vz = 0; },
    salvar: function () {
      var r = function (v) { return Math.round(v * 100) / 100; };
      return { p: [r(J.pos.x), r(J.pos.y), r(J.pos.z)], r: r(J.rumo), cam: J.cam, yaw: r(J.yaw), pitch: r(J.pitch) };
    },
    carregar: function (d) {
      if (!d || !Array.isArray(d.p) || d.p.length !== 3 || !Number.isFinite(d.p[0]) || !Number.isFinite(d.p[2])) return; // save antigo: fica no começo
      posicionar(num(d.p[0], INICIO_X, -1020, 1020), num(d.p[2], INICIO_Z, -1020, 1020), num(d.r, RUMO_INICIAL, -1e4, 1e4), num(d.p[1], NaN, -500, 500));
      J.yaw = num(d.yaw, J.rumo + Math.PI, -1e4, 1e4);
      J.pitch = num(d.pitch, 0.22, -1.25, 1.25);
      definirCamera(d.cam === 1 ? 1 : 3);
    },
  });

  return {
    posicionar: posicionar, teleportar: teleportar, mira: mira, cameraVitrine: cameraVitrine, definirCamera: definirCamera,
    redesenhar: function () { if (J.pronto) { aplicarTransformacao(); apontarCamera(true, 0); } },
    olharPara: function (yaw, pitch) { J.yaw = yaw; J.pitch = limitar(pitch, J.cam === 1 ? -1.25 : -0.3, J.cam === 1 ? 1.25 : 1.1); if (J.cam === 1) J.rumo = J.yaw + Math.PI; if (J.pronto) { aplicarTransformacao(); apontarCamera(true, 0); } },
    get boneco() { return J.boneco; },
    get pos() { return J.pos; }, get rumo() { return J.rumo; }, get modo() { return J.modo; },
    get cam() { return J.cam; }, get yaw() { return J.yaw; }, get pitch() { return J.pitch; },
  };
})();
