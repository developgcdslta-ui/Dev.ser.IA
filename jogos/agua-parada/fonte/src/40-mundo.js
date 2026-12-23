// Mundo: o Vale do Corisco como FUNÇÃO. A mesma fórmula serve à malha, à colisão e ao save:
// nada do terreno é guardado. Mapa de 2048 × 2048 m, origem no centro, Z cresce para o sul.
var Mundo = (function () {
  var SEMENTE = 20261211;
  var METADE = 1024;
  // Centros das regiões (glossário): [x, z, raio, id]. A ordem é a do número da zona.
  var ZONAS = [
    [-700, 620, 250, 1], [-420, 260, 190, 2], [300, 120, 270, 3],
    [560, 640, 220, 4], [620, -420, 240, 5], [-300, -700, 330, 6],
  ];
  var M = { ceu: null, texSombra: null, texChao: null, zonaAtual: -1, relogio: 0 };
  // Fases das ondas tiradas da semente: outro número, outro vale.
  var fase = (function () { var s = Sorte.de(SEMENTE, 7, 11); var f = []; for (var i = 0; i < 8; i++) f.push(s() * 6.2832); return f; })();

  /** 0 = relevo solto, 1 = centro de uma região (mais plano, para caber rua e prédio). */
  function plano(x, z) {
    var w = 0;
    for (var i = 0; i < ZONAS.length; i++) {
      var c = ZONAS[i];
      var dx = x - c[0], dz = z - c[1];
      var d = Math.sqrt(dx * dx + dz * dz) / c[2];
      if (d < 1) { var k = 1 - d; k = k * k * (3 - 2 * k); if (k > w) w = k; }
    }
    return w;
  }

  /** Altura do chão em (x, z), em metros. Determinística; a serra sobe para o norte (z negativo). */
  function altura(x, z) {
    var ondas = Math.sin(x * 0.011 + fase[0]) * 5.5 + Math.cos(z * 0.013 + fase[1]) * 5.0
      + Math.sin((x + z) * 0.027 + fase[2]) * 2.2 + Math.cos((x - z) * 0.034 + fase[3]) * 1.6
      + Math.sin(x * 0.083 + fase[4]) * Math.cos(z * 0.077 + fase[5]) * 0.7;
    var s = limitar((-z - 180) / 760, 0, 1);
    var serra = s * s * 58 + s * (Math.sin(x * 0.006 + fase[6]) * 9 + Math.cos(x * 0.019 + z * 0.015 + fase[7]) * 5);
    var y = serra + ondas * (1 + s * 1.3) * (1 - plano(x, z) * 0.86);
    return typeof Estradas !== 'undefined' ? Estradas.ajustar(x, z, y) : y; // a estrada aplaina o chão por onde passa
  }

  /** Há estrada ou construção em (x, z)? Mato, árvore e pedra não nascem ali. `margem` em metros. */
  function ocupado(x, z, margem) {
    if (typeof Estradas !== 'undefined' && Estradas.ocupa(x, z, margem)) return true;
    return typeof Construcoes !== 'undefined' && !!Construcoes.ocupa && Construcoes.ocupa(x, z, margem);
  }

  /** Número da região em (x, z): a de centro mais próximo dentro do raio, ou 0 (ermo). */
  function zona(x, z) {
    var melhor = 0, menor = 1;
    for (var i = 0; i < ZONAS.length; i++) {
      var c = ZONAS[i];
      var dx = x - c[0], dz = z - c[1];
      var d = Math.sqrt(dx * dx + dz * dz) / c[2];
      if (d < menor) { menor = d; melhor = c[3]; }
    }
    return melhor;
  }

  function normal(x, z, saida) {
    var nx = altura(x - 1, z) - altura(x + 1, z);
    var nz = altura(x, z - 1) - altura(x, z + 1);
    var n = Math.sqrt(nx * nx + 4 + nz * nz);
    saida.x = nx / n; saida.y = 2 / n; saida.z = nz / n;
    return saida;
  }

  function ceu() {
    // Esfera de dentro para fora com degradê por vértice: 1 desenho, nenhuma textura. Presa à câmera.
    var R = 40;
    var g = new THREE.SphereGeometry(R, 16, 10);
    var p = g.attributes.position;
    var cores = new Float32Array(p.count * 3);
    var alto = new THREE.Color(0x4a78b4), horizonte = new THREE.Color(COR_NEBLINA), c = new THREE.Color();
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
  function criarSombra(raio) {
    var g = new THREE.PlaneGeometry(raio * 2, raio * 2);
    g.rotateX(-Math.PI / 2);
    var m = new THREE.MeshBasicMaterial({ map: M.texSombra, transparent: true, depthWrite: false, fog: false });
    return new THREE.Mesh(g, m);
  }

  Sistemas.registrar({
    nome: 'mundo', ordem: 40,
    iniciar: function () {
      M.texSombra = texturaSombra();
      M.ceu = ceu();
      Palco.cena.add(M.ceu);
      Palco.definirCeu(M.ceu);
    },
    novaPartida: function () { M.zonaAtual = -1; M.relogio = 0; },
    // Duas vezes por segundo basta para saber se o jogador trocou de região.
    atualizar: function (dt) {
      M.relogio -= dt;
      if (M.relogio > 0) return;
      M.relogio = 0.5;
      var p = Jogador.pos;
      var z = zona(p.x, p.z);
      if (z !== M.zonaAtual) { var antes = M.zonaAtual; M.zonaAtual = z; Eventos.emitir('entrou-zona', z, 0, 0, antes); }
    },
  });

  return {
    semente: SEMENTE, METADE: METADE, altura: altura, ocupado: ocupado, zona: zona, normal: normal, plano: plano, criarSombra: criarSombra,
    nomeZona: function (id) { var n = t('zonas'); return n[id] || n[0]; },
    get texChao() { return M.texChao; }, set texChao(v) { M.texChao = v; },
  };
})();
