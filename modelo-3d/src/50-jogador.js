// Jogador: o robô do GLB com as animações do arquivo (AnimationMixer), andar relativo à câmera,
// pulo com gravidade, colisão com o chão e os obstáculos, e a câmera em 3ª pessoa.
var Jogador = (function () {
  var J = {
    raiz: null, mixer: null, acoes: {}, atual: null, sombra: null,
    pos: new THREE.Vector3(0, 0, 0), vy: 0, noChao: true, rumo: 0, velocidade: 0,
    yaw: Math.PI, pitch: 0.42, dist: 6.2, passoT: 0,
  };
  var mov = { x: 0, y: 0 };
  var giro = { yaw: 0, pitch: 0 };
  var alvo = new THREE.Vector3();
  var desejada = new THREE.Vector3();
  var ANDAR = 4.2, CORRER = 7.4, PULO = 7.2, GRAVIDADE = -20, RAIO = 0.42;

  function montar(gltf, texSombra) {
    J.raiz = gltf.scene;
    Palco.materialLeve(J.raiz);
    J.raiz.traverse(function (o) { if (o.isMesh) o.frustumCulled = false; });
    Palco.cena.add(J.raiz);
    J.mixer = new THREE.AnimationMixer(J.raiz);
    (gltf.animations || []).forEach(function (clip) { J.acoes[clip.name] = J.mixer.clipAction(clip); });
    if (J.acoes.comemorar) { J.acoes.comemorar.setLoop(THREE.LoopRepeat, Infinity); }
    J.sombra = Mundo.criarSombra(0.7, texSombra);
    Palco.cena.add(J.sombra);
    tocar('parado', 0);
  }

  function tocar(nome, fade) {
    var a = J.acoes[nome];
    if (!a || a === J.atual) return;
    a.reset().setEffectiveWeight(1).play();
    if (J.atual && fade > 0) J.atual.crossFadeTo(a, fade, false);
    else if (J.atual) J.atual.stop();
    J.atual = a;
  }

  /** Põe o robô em (x, z). Com y acima do chão (save feito no meio do pulo), ele continua caindo dali. */
  function posicionar(x, z, rumo, y) {
    var chao = Mundo.altura(x, z);
    J.pos.set(x, chao, z);
    J.vy = 0; J.noChao = true; J.rumo = Number.isFinite(rumo) ? rumo : 0; J.velocidade = 0;
    if (Number.isFinite(y) && y > chao + 0.05) { J.pos.y = y; J.noChao = false; }
    J.yaw = J.rumo + Math.PI;
    aplicarTransformacao();
    cameraImediata();
  }

  function aplicarTransformacao() {
    J.raiz.position.copy(J.pos);
    J.raiz.rotation.y = J.rumo;
    var chao = Mundo.altura(J.pos.x, J.pos.z);
    J.sombra.position.set(J.pos.x, chao + 0.04, J.pos.z);
    var acima = J.pos.y - chao;
    var s = limitar(1 - acima * 0.12, 0.45, 1);
    J.sombra.scale.set(s, 1, s);
  }

  /** Um passo da simulação (dt em segundos). Devolve true se algo audível aconteceu. */
  function atualizar(dt, controlando) {
    if (controlando) Entrada.movimento(mov); else { mov.x = 0; mov.y = 0; }
    Entrada.camera(dt, giro);
    J.yaw += giro.yaw;
    J.pitch = limitar(J.pitch + giro.pitch, 0.12, 1.05);

    var forca = Math.min(1, Math.hypot(mov.x, mov.y));
    var correndo = controlando && Entrada.segurado('b');
    var vmax = (correndo ? CORRER : ANDAR) * forca;
    J.velocidade = misturar(J.velocidade, vmax, suave(10, dt));
    if (forca > 0.05) {
      // frente da câmera = (-sen yaw, -cos yaw); direita = (cos yaw, -sen yaw)
      var fx = -Math.sin(J.yaw), fz = -Math.cos(J.yaw);
      var rx = Math.cos(J.yaw), rz = -Math.sin(J.yaw);
      var dx = rx * mov.x + fx * -mov.y;
      var dz = rz * mov.x + fz * -mov.y;
      var n = Math.hypot(dx, dz) || 1;
      J.rumo = anguloMisturar(J.rumo, Math.atan2(dx / n, dz / n), suave(12, dt));
    }
    J.pos.x += Math.sin(J.rumo) * J.velocidade * dt;
    J.pos.z += Math.cos(J.rumo) * J.velocidade * dt;
    Mundo.colidir(J.pos, RAIO);

    var chao = Mundo.altura(J.pos.x, J.pos.z);
    var pousou = false;
    if (J.noChao) {
      // desce rampas sem "voar"; sobe sempre
      if (J.pos.y - chao > 0.6) J.noChao = false; else J.pos.y = chao;
    }
    if (!J.noChao) {
      J.vy += GRAVIDADE * dt;
      J.pos.y += J.vy * dt;
      if (J.pos.y <= chao) { J.pos.y = chao; J.vy = 0; J.noChao = true; pousou = true; }
    }

    // animação: a velocidade do passo acompanha a do corpo
    if (J.velocidade > 0.4) {
      tocar('andar', 0.2);
      if (J.acoes.andar) J.acoes.andar.timeScale = limitar(J.velocidade / ANDAR, 0.6, 1.9);
      J.passoT += dt * J.velocidade;
      if (J.passoT > 1.6 && J.noChao) { J.passoT = 0; Som.passo(); }
    } else if (J.atual !== J.acoes.comemorar) {
      tocar('parado', 0.25);
    }
    J.mixer.update(dt);
    aplicarTransformacao();
    if (pousou) Som.pouso();
    atualizarCamera(dt);
  }

  function pular() {
    if (!J.noChao) return false;
    J.vy = PULO; J.noChao = false; J.pos.y += 0.02;
    Som.pulo();
    return true;
  }

  function cameraAtras() { J.yaw = J.rumo + Math.PI; }

  function calcularCamera(saida) {
    alvo.set(J.pos.x, J.pos.y + 1.45, J.pos.z);
    var cp = Math.cos(J.pitch);
    saida.set(alvo.x + Math.sin(J.yaw) * cp * J.dist, alvo.y + Math.sin(J.pitch) * J.dist, alvo.z + Math.cos(J.yaw) * cp * J.dist);
    var chao = Mundo.altura(saida.x, saida.z) + 0.7;
    if (saida.y < chao) saida.y = chao;
    return saida;
  }

  function atualizarCamera(dt) {
    calcularCamera(desejada);
    Palco.camera.position.lerp(desejada, suave(9, dt));
    Palco.camera.lookAt(alvo);
  }

  function cameraImediata() {
    calcularCamera(desejada);
    Palco.camera.position.copy(desejada);
    Palco.camera.lookAt(alvo);
  }

  /** Câmera do título: gira devagar em volta do robô parado. */
  function cameraVitrine(t) {
    J.yaw = J.rumo + Math.PI + Math.sin(t * 0.15) * 0.9;
    J.pitch = 0.32;
    J.mixer.update(1 / 60);
    atualizarCamera(1 / 30);
  }

  function comemorar() { tocar('comemorar', 0.2); J.velocidade = 0; }

  return {
    montar: montar, posicionar: posicionar, atualizar: atualizar, pular: pular, cameraAtras: cameraAtras,
    cameraVitrine: cameraVitrine, comemorar: comemorar, parar: function () { J.velocidade = 0; tocar('parado', 0.15); },
    get pos() { return J.pos; }, get rumo() { return J.rumo; },
    get camera() { return { yaw: J.yaw, pitch: J.pitch }; },
    definirCamera: function (yaw, pitch) {
      if (Number.isFinite(yaw)) J.yaw = yaw;
      if (Number.isFinite(pitch)) J.pitch = limitar(pitch, 0.12, 1.05);
      cameraImediata();
    },
  };
})();
