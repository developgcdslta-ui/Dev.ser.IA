// Palco: o renderizador three (WebGL2), a câmera, as luzes e a QUALIDADE automática.
//
// Orçamento medido no Galaxy S10 (Mali-G76) com three r186 nos cartuchos oficiais, a 60 qps:
//   ~40–50 chamadas de desenho e ~50 mil triângulos na tela, sem shadow map, Lambert/Toon.
//   Sombra em tempo real (PCF) + antisserrilhado custaram ~5 qps num jogo 3D oficial (GPU no limite).
// Por isso este modelo: Lambert, neblina para cortar distância, instâncias, sombra de disco.
var QUALIDADES = {
  alta: { nome: 'alta', pr: 2, prCheia: 1.75, longe: 120 },
  media: { nome: 'media', pr: 1.5, prCheia: 1.3, longe: 95 },
  baixa: { nome: 'baixa', pr: 1, prCheia: 1, longe: 70 },
};
var ORDEM_QUALIDADE = ['baixa', 'media', 'alta'];
var COR_NEBLINA = 0xa9cdea; // a mesma no fundo, na neblina e no horizonte do céu: o longe some sem costura
// Automática: janelas de 2 s; 2 janelas ruins (média > 20,5 ms) descem um nível, 5 boas sobem.
var AUTO_Q = { janelaMs: 2000, ruimMs: 20.5, boaMs: 17.6, janelasRuins: 2, janelasBoas: 5 };

var Palco = (function () {
  var P = {
    renderer: null, cena: null, camera: null, canvas: null, sol: null, ceu: null,
    escolha: 'auto', q: QUALIDADES.media, tela: 'cabin', perdido: false,
    auto: { inicio: 0, soma: 0, n: 0, ruins: 0, boas: 0 },
    medida: { qps: 0, ms: 0, quadros: 0, desde: 0 },
  };

  function criar(canvas) {
    P.canvas = canvas;
    // three r163+ exige WebGL2. Contexto criado por nós: dá para recusar com mensagem clara.
    var gl = null;
    try {
      gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: true, stencil: false, powerPreference: 'high-performance' });
    } catch (e) { gl = null; }
    if (!gl) return false;
    P.renderer = new THREE.WebGLRenderer({ canvas: canvas, context: gl, antialias: false, alpha: false, powerPreference: 'high-performance' });
    P.renderer.outputColorSpace = THREE.SRGBColorSpace;
    P.renderer.toneMapping = THREE.NoToneMapping;
    P.renderer.info.autoReset = true;

    P.cena = new THREE.Scene();
    P.cena.background = new THREE.Color(COR_NEBLINA);
    P.cena.fog = new THREE.Fog(COR_NEBLINA, P.q.longe * 0.3, P.q.longe);
    P.camera = new THREE.PerspectiveCamera(62, 1, 0.1, P.q.longe + 5);

    var ceu = new THREE.HemisphereLight(0xdcefff, 0x5b6b3a, 1.6);
    P.cena.add(ceu);
    P.sol = new THREE.DirectionalLight(0xfff1d6, 1.9);
    P.sol.position.set(30, 60, 20);
    P.cena.add(P.sol);

    // Perder o contexto acontece (troca de app, pouca memória). Sem preventDefault ele não volta.
    canvas.addEventListener('webglcontextlost', protegido(function (ev) { ev.preventDefault(); P.perdido = true; }, 'contexto'), false);
    canvas.addEventListener('webglcontextrestored', protegido(function () { P.perdido = false; redimensionar(); }, 'contexto'), false);
    window.addEventListener('resize', protegido(redimensionar, 'resize'));
    redimensionar();
    return true;
  }

  function redimensionar() {
    if (!P.renderer) return;
    var w = Math.max(1, window.innerWidth);
    var h = Math.max(1, window.innerHeight);
    var dpr = window.devicePixelRatio || 1;
    var teto = P.tela === 'full' ? P.q.prCheia : P.q.pr;
    P.renderer.setPixelRatio(Math.min(dpr, teto, 2));
    P.renderer.setSize(w, h, false);
    P.camera.aspect = w / h;
    // Tela quase quadrada (cabine): abre o campo de visão para não ficar "dentro de um tubo".
    P.camera.fov = w / h < 1.25 ? 68 : 60;
    P.camera.updateProjectionMatrix();
  }

  function aplicarQualidade(nome) {
    P.q = QUALIDADES[nome] || QUALIDADES.media;
    if (P.cena) { P.cena.fog.far = P.q.longe; P.cena.fog.near = P.q.longe * 0.3; }
    if (P.camera) { P.camera.far = P.q.longe + 5; P.camera.updateProjectionMatrix(); }
    redimensionar();
  }

  /** 'auto' | 'alta' | 'media' | 'baixa' — a escolha do jogador (fica nas preferências). */
  function escolher(escolha) {
    P.escolha = QUALIDADES[escolha] ? escolha : 'auto';
    aplicarQualidade(P.escolha === 'auto' ? (P.q.nome || 'media') : P.escolha);
    P.auto.inicio = 0; P.auto.ruins = 0; P.auto.boas = 0;
  }

  /** Chamado a cada quadro de JOGO (não nos menus): mede e ajusta a qualidade automática. */
  function medir(dtMs) {
    var m = P.medida;
    var t = agora();
    m.quadros++;
    if (!m.desde) m.desde = t;
    if (t - m.desde >= 500) { m.qps = m.quadros * 1000 / (t - m.desde); m.ms = (t - m.desde) / m.quadros; m.quadros = 0; m.desde = t; }
    if (P.escolha !== 'auto') return;
    var a = P.auto;
    if (!a.inicio) { a.inicio = t; a.soma = 0; a.n = 0; return; }
    a.soma += dtMs; a.n++;
    if (t - a.inicio < AUTO_Q.janelaMs) return;
    var media = a.soma / Math.max(1, a.n);
    a.inicio = t; a.soma = 0; a.n = 0;
    var i = ORDEM_QUALIDADE.indexOf(P.q.nome);
    if (media > AUTO_Q.ruimMs) { a.boas = 0; if (++a.ruins >= AUTO_Q.janelasRuins && i > 0) { a.ruins = 0; aplicarQualidade(ORDEM_QUALIDADE[i - 1]); } }
    else if (media < AUTO_Q.boaMs) { a.ruins = 0; if (++a.boas >= AUTO_Q.janelasBoas && i < ORDEM_QUALIDADE.length - 1) { a.boas = 0; aplicarQualidade(ORDEM_QUALIDADE[i + 1]); } }
  }

  /** Esquece a medida (depois de pausa ou menu, o 1º quadro chega com um dt enorme). */
  function zerarMedida() { P.auto.inicio = 0; P.medida.desde = 0; P.medida.quadros = 0; }

  function desenhar() {
    if (!P.renderer || P.perdido) return;
    if (P.ceu) P.ceu.position.copy(P.camera.position);
    P.renderer.render(P.cena, P.camera);
  }

  /** O Console trocou cabine ↔ tela cheia: muda o teto do pixel ratio e re-mede. */
  function modoTela(modo) {
    P.tela = modo === 'full' ? 'full' : 'cabin';
    redimensionar();
  }

  /**
   * Os GLB chegam com MeshStandardMaterial (PBR), caro no celular. Troca por Lambert mantendo cor,
   * textura e brilho próprio. Faça isso em todo modelo importado, a não ser que precise do PBR.
   */
  function materialLeve(raiz) {
    var feitos = new Map();
    raiz.traverse(function (o) {
      if (!o.isMesh) return;
      var lista = Array.isArray(o.material) ? o.material : [o.material];
      var novos = lista.map(function (m) {
        if (!m || !m.isMeshStandardMaterial) return m;
        if (feitos.has(m)) return feitos.get(m);
        var leve = new THREE.MeshLambertMaterial({
          color: m.color, map: m.map, emissive: m.emissive, emissiveMap: m.emissiveMap,
          emissiveIntensity: m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0 ? 0.6 : 1,
          vertexColors: m.vertexColors, transparent: m.transparent, opacity: m.opacity, side: m.side, alphaTest: m.alphaTest,
        });
        leve.name = m.name;
        feitos.set(m, leve);
        m.dispose();
        return leve;
      });
      o.material = Array.isArray(o.material) ? novos : novos[0];
    });
    return raiz;
  }

  function info() {
    var r = P.renderer ? P.renderer.info.render : { calls: 0, triangles: 0 };
    return {
      qps: Math.round(P.medida.qps), ms: Math.round(P.medida.ms * 10) / 10, desenhos: r.calls, triangulos: r.triangles,
      qualidade: P.q.nome, escolha: P.escolha, pr: P.renderer ? P.renderer.getPixelRatio() : 0, tela: P.tela,
      geometrias: P.renderer ? P.renderer.info.memory.geometries : 0, texturas: P.renderer ? P.renderer.info.memory.textures : 0,
    };
  }

  /** Só para testes: desenha e lê a tela inteira no MESMO instante (antes de compor a tela). */
  function amostrar() {
    if (!P.renderer) return null;
    if (P.ceu) P.ceu.position.copy(P.camera.position);
    P.renderer.render(P.cena, P.camera);
    var gl = P.renderer.getContext();
    var w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    var px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    var cores = {};
    for (var i = 0; i < px.length; i += 4 * 97) cores[(px[i] >> 4) + ',' + (px[i + 1] >> 4) + ',' + (px[i + 2] >> 4)] = 1;
    return { largura: w, altura: h, coresDistintas: Object.keys(cores).length };
  }

  return {
    definirCeu: function (malha) { P.ceu = malha; },
    amostrar: amostrar,
    criar: criar, desenhar: desenhar, medir: medir, zerarMedida: zerarMedida, escolher: escolher, modoTela: modoTela,
    materialLeve: materialLeve, info: info, redimensionar: redimensionar,
    get cena() { return P.cena; }, get camera() { return P.camera; }, get perdido() { return P.perdido; },
    get tela() { return P.tela; }, get escolha() { return P.escolha; },
  };
})();
