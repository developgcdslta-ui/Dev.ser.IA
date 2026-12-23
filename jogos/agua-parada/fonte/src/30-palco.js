// Palco: o renderizador three (WebGL2), a câmera, a luz, a névoa e a QUALIDADE automática.
//
// A cena é um fim de tarde úmido: sol baixo e quente de sudoeste, céu frio e fraco enchendo a
// sombra, névoa que muda de cor conforme se olha a favor ou contra o sol. A direção do sol é UMA só
// (`Palco.direcaoSol`) e vale para luz, céu, névoa e sombra pintada no chão.
// Orçamento por qualidade em plano/45-direcao-visual.md.
//
//   longe      distância em que a névoa fecha (m)
//   capim      raio do capim (m); capimTeto = quantos tufos podem ir para a GPU de uma vez
//   arvorePerto  até aqui a árvore é a cheia; adiante, a 'arvore-longe' (m)
//   pocas      quantas poças desenhar, das mais perto para as mais longe
//   ar         neblina baixa, urubus, folhas e insetos (49-ar): 1 = todos, 0 = nada
//   sombra     sombra do sol em tempo real: SEMPRE false aqui; só o jogador liga (Palco.sombra(true))
//   mapaSombra lado do mapa dela quando ligada; 0 = esta qualidade não aceita
var QUALIDADES = {
  alta: { nome: 'alta', pr: 2, prCheia: 1.75, longe: 120, capim: 36, capimTeto: 4200, arvorePerto: 35, pocas: 60, ar: 1, sombra: false, mapaSombra: 1024 },
  media: { nome: 'media', pr: 1.5, prCheia: 1.3, longe: 95, capim: 28, capimTeto: 2000, arvorePerto: 24, pocas: 36, ar: 0.6, sombra: false, mapaSombra: 0 },
  baixa: { nome: 'baixa', pr: 1, prCheia: 1, longe: 70, capim: 19, capimTeto: 700, arvorePerto: 14, pocas: 14, ar: 0, sombra: false, mapaSombra: 0 },
};
var ORDEM_QUALIDADE = ['baixa', 'media', 'alta'];
var COR_NEBLINA = 0xa4aca5; // média da névoa: só o fundo antes de o céu existir
// Automática: janelas de 2 s; 2 janelas ruins (média > 20,5 ms) descem um nível, 5 boas sobem.
var NEVOA_PERTO = 0.2;      // a névoa começa a esta fração de `longe`
var AUTO_Q = { janelaMs: 2000, ruimMs: 20.5, boaMs: 17.6, janelasRuins: 2, janelasBoas: 5 };

var Palco = (function () {
  var P = {
    renderer: null, cena: null, camera: null, canvas: null, sol: null, hemisferio: null, ceu: null,
    escolha: 'auto', q: QUALIDADES.media, tela: 'cabin', perdido: false, antialias: false, sombra: false, querSombra: false, quadroSombra: 0,
    auto: { inicio: 0, soma: 0, n: 0, ruins: 0, boas: 0 },
    medida: { qps: 0, ms: 0, quadros: 0, desde: 0 },
  };
  var antesDeDesenhar = [];

  // ── luz ──────────────────────────────────────────────────────────────────────────────────
  // 27° acima do horizonte, vindo de sudoeste (oeste = -X, sul = +Z). Do chão para o sol.
  var direcaoSol = new THREE.Vector3(-0.70, 0.50, 0.69).normalize();
  var LUZ = { sol: 0xffdcb2, forcaSol: 5.0, ceu: 0xa3b7cb, chao: 0x665d47, forcaCeu: 2.9, exposicao: 0.84 };
  // As mesmas luzes já divididas por PI (o Lambert do three divide), para os shaders próprios.
  var luz = { sol: { value: new Float32Array(3) }, ceu: { value: new Float32Array(3) }, chao: { value: new Float32Array(3) }, direcao: { value: direcaoSol } };
  var tempo = { value: 0 }; // segundos, para vento e nuvens

  function linear(hex, forca, saida) {
    var c = new THREE.Color(hex);
    saida[0] = c.r * forca; saida[1] = c.g * forca; saida[2] = c.b * forca;
  }

  // ── névoa com direção ────────────────────────────────────────────────────────────────────
  // Um lugar só para o jogo inteiro: troca os 4 trechos de neblina do three ANTES de qualquer shader
  // compilar. Vale para todo material com `fog` (os de Malhas inclusive), sem ninguém fazer nada.
  // O three mistura a névoa DEPOIS do tom e do sRGB, então estas cores são de tela, iguais às que o
  // céu escreve: por isso o longe some no horizonte sem costura. `nevoaCor(d)` é também a base do céu.
  // O que está longe some na cor do que há ATRÁS dele: ao norte é a serra, não o céu. Por isso `nevoaCor`
  // é o céu (`ceuCor`) com a massa da serra por cima, e a serra do céu se pinta a partir dela. Rente ao
  // chão a névoa continua clara (a neblina da baixada), e nada fica mais claro que o fundo.
  // [direção do sol, cor contra o sol, cor do lado oposto, cor do alto, brilho em volta do sol, serra]
  var nevoa = { value: new Float32Array(18) };
  function deTela(hex, i) { nevoa.value[i] = (hex >> 16 & 255) / 255; nevoa.value[i + 1] = (hex >> 8 & 255) / 255; nevoa.value[i + 2] = (hex & 255) / 255; }
  function acertarNevoa() {
    nevoa.value[0] = direcaoSol.x; nevoa.value[1] = direcaoSol.y; nevoa.value[2] = direcaoSol.z;
    deTela(0xc9bd9c, 3); deTela(0x8fa0a6, 6); deTela(0x5f7a94, 9); deTela(0xffc27a, 12); deTela(0x71828b, 15);
  }
  var NEVOA_GLSL = [
    'uniform vec3 nevoa[ 6 ];',
    'vec3 ceuCor( vec3 d ) {',
    '  vec3 c = mix( nevoa[ 2 ], nevoa[ 1 ], smoothstep( -0.55, 1.0, dot( d.xz, nevoa[ 0 ].xz ) * 1.15 ) );',
    '  c = mix( c, nevoa[ 3 ], smoothstep( 0.02, 0.8, d.y ) );',
    '  float g = max( dot( d, nevoa[ 0 ] ), 0.0 ); g *= g; g *= g;',
    '  float g4 = g * g * g * g;',
    '  return min( c + nevoa[ 4 ] * ( g * 0.13 + g4 * 0.17 ), vec3( 1.0 ) );',
    '}',
    'vec3 nevoaCor( vec3 d ) {',
    '  vec3 c = ceuCor( d );',
    '  float n = 0.5 - 0.5 * d.z / max( length( d.xz ), 0.001 );',
    '  float s = smoothstep( 0.1, 0.62, n ) * smoothstep( -0.004, 0.055, d.y ) * ( 1.0 - smoothstep( 0.16, 0.36, d.y ) );',
    '  vec3 serra = mix( nevoa[ 5 ], nevoa[ 1 ] * 0.8, smoothstep( 0.0, 0.9, dot( d.xz, nevoa[ 0 ].xz ) * 1.15 ) );', // do lado do sol, a serra é dourada
    '  return mix( c, serra, s * 0.82 );',
    '}',
  ].join('\n');
  function trocarTrechos() {
    var C = THREE.ShaderChunk;
    C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vNevoa;\n#endif';
    // da vista para o mundo sem inversa: vetor × matriz = transposta × vetor. É o caminho câmera → ponto.
    C.fog_vertex = '#ifdef USE_FOG\n vNevoa = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xyz;\n#endif';
    C.fog_pars_fragment = '#ifdef USE_FOG\n uniform float fogNear;\n uniform float fogFar;\n varying vec3 vNevoa;\n' + NEVOA_GLSL + '\n#endif';
    C.fog_fragment = ['#ifdef USE_FOG', ' {', '  float nd = length( vNevoa );', // distância de verdade: girar a câmera não muda a névoa
      '  float nf = clamp( ( nd - fogNear ) / ( fogFar - fogNear ), 0.0, 1.0 );',
      '  nf = nf * ( 1.6 - 0.6 * nf );', // sobe cedo: camadas de profundidade já a meia distância
      '  gl_FragColor.rgb = mix( gl_FragColor.rgb, nevoaCor( vNevoa / max( nd, 0.001 ) ), nf );', ' }', '#endif'].join('\n');
    // O valor é um Float32Array: o three clona os uniforms por material, mas guarda ESTE por referência.
    for (var nome in THREE.ShaderLib) {
      var u = THREE.ShaderLib[nome].uniforms;
      if (u && u.fogColor) u.nevoa = nevoa;
    }
  }

  /** Uniforms de um ShaderMaterial próprio que quer a névoa e a luz do jogo (com `fog: true`). */
  function uniformes(extra) {
    var u = {
      fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 }, nevoa: nevoa,
      luzSol: luz.sol, luzCeu: luz.ceu, luzChao: luz.chao, solDir: luz.direcao, tempo: tempo,
    };
    for (var k in extra) u[k] = extra[k];
    return u;
  }

  /**
   * Prepara um material para a luz do jogo. Os do three (Lambert, Basic) já saem certos por causa dos
   * trechos trocados: aqui só se garante a neblina ligada. ShaderMaterial ganha os uniforms que faltam.
   */
  function preparar(material) {
    if (!material) return material;
    if (material.isShaderMaterial) {
      var u = uniformes(null);
      for (var k in u) if (!material.uniforms[k]) material.uniforms[k] = u[k];
      material.fog = true;
    } else if (material.fog === false && !material.transparent) material.fog = true;
    material.needsUpdate = true;
    return material;
  }

  function criar(canvas) {
    P.canvas = canvas;
    // Suavização de bordas (MSAA): só se decide ao CRIAR o contexto, que não troca depois. Vale a
    // qualidade salva: 'baixa' abre sem, o resto abre com. Mudou na pausa? Vale na próxima abertura.
    var salva = typeof Saves !== 'undefined' && Saves.lerPrefs ? Saves.lerPrefs().qualidade : 'auto';
    // three r163+ exige WebGL2. Contexto criado por nós: dá para recusar com mensagem clara.
    var gl = null;
    try {
      gl = canvas.getContext('webgl2', { alpha: false, antialias: salva !== 'baixa', depth: true, stencil: false, powerPreference: 'high-performance' });
    } catch (e) { gl = null; }
    if (!gl) return false;
    var atributos = gl.getContextAttributes();
    P.antialias = !!(atributos && atributos.antialias);
    trocarTrechos();
    acertarNevoa();
    P.renderer = new THREE.WebGLRenderer({ canvas: canvas, context: gl, antialias: P.antialias, alpha: false, powerPreference: 'high-performance' });
    P.renderer.outputColorSpace = THREE.SRGBColorSpace;
    P.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    P.renderer.toneMappingExposure = LUZ.exposicao;
    P.renderer.info.autoReset = true;

    P.cena = new THREE.Scene();
    P.cena.background = new THREE.Color(COR_NEBLINA);
    P.cena.fog = new THREE.Fog(COR_NEBLINA, P.q.longe * NEVOA_PERTO, P.q.longe);
    P.camera = new THREE.PerspectiveCamera(62, 1, 0.1, P.q.longe + 5);

    P.hemisferio = new THREE.HemisphereLight(LUZ.ceu, LUZ.chao, LUZ.forcaCeu);
    P.cena.add(P.hemisferio);
    P.sol = new THREE.DirectionalLight(LUZ.sol, LUZ.forcaSol);
    P.sol.position.copy(direcaoSol).multiplyScalar(60);
    P.cena.add(P.sol);
    linear(LUZ.sol, LUZ.forcaSol / Math.PI, luz.sol.value);
    linear(LUZ.ceu, LUZ.forcaCeu / Math.PI, luz.ceu.value);
    linear(LUZ.chao, LUZ.forcaCeu / Math.PI, luz.chao.value);

    // Perder o contexto acontece (troca de app, pouca memória). Sem preventDefault ele não volta.
    // Ao voltar, o three reenvia geometrias, texturas e programas a partir das cópias na memória (as
    // nossas texturas são todas geradas por código e ficam guardadas); redesenhar já, porque na pausa
    // o laço está parado e a tela ficaria preta.
    canvas.addEventListener('webglcontextlost', protegido(function (ev) { ev.preventDefault(); P.perdido = true; }, 'contexto'), false);
    canvas.addEventListener('webglcontextrestored', protegido(function () { P.perdido = false; redimensionar(); desenhar(); }, 'contexto'), false);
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
    if (P.cena) { P.cena.fog.far = P.q.longe; P.cena.fog.near = P.q.longe * NEVOA_PERTO; }
    if (P.camera) { P.camera.far = P.q.longe + 5; P.camera.updateProjectionMatrix(); }
    redimensionar();
    acertarSombra();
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

  // ── sombra do sol em tempo real (opcional, só na qualidade alta) ─────────────────────────
  // O chão já tem a sombra pintada do que é fixo (42-pedacos). Esta soma a de quem se mexe e a que as
  // coisas fazem umas nas outras: um mapa só, 34 × 34 m em volta do jogador, que anda de ponto em ponto
  // do mapa para a borda não tremer. Desenha tudo o que está perto mais uma vez: por isso é opcional.
  var MEIO = 17, eixoX = new THREE.Vector3(), eixoY = new THREE.Vector3(), centro = new THREE.Vector3();
  function marcarSombra(o) {
    if (!o.isMesh || !o.material || !o.material.isMeshLambertMaterial) return;
    o.receiveShadow = true;
    o.castShadow = o.name !== 'chao' && !o.userData.semSombra;
  }
  function acertarSombra() {
    if (!P.renderer) return;
    var liga = P.querSombra && P.q.mapaSombra > 0;
    if (liga === P.sombra) return;
    P.sombra = liga; P.quadroSombra = 0;
    P.renderer.shadowMap.enabled = liga;
    P.renderer.shadowMap.type = THREE.PCFShadowMap;
    P.sol.castShadow = liga;
    var s = P.sol.shadow;
    if (liga) {
      s.mapSize.set(P.q.mapaSombra, P.q.mapaSombra);
      s.camera.left = -MEIO; s.camera.right = MEIO; s.camera.top = MEIO; s.camera.bottom = -MEIO;
      s.camera.near = 1; s.camera.far = 120;
      s.camera.updateProjectionMatrix();
      s.bias = -0.0006; s.normalBias = 0.05;
      eixoX.set(0, 1, 0).cross(direcaoSol).normalize(); eixoY.copy(direcaoSol).cross(eixoX);
      P.cena.add(P.sol.target);
    } else {
      s.dispose(); s.map = null; // devolve a memória do mapa
      P.sol.position.copy(direcaoSol).multiplyScalar(60); P.sol.target.position.set(0, 0, 0); P.sol.target.updateMatrixWorld();
    }
  }
  function seguirComSombra() {
    if (P.quadroSombra++ % 30 === 0) P.cena.traverse(marcarSombra); // objetos novos entram em até meio segundo
    if (typeof Jogador === 'undefined') return;
    var p = Jogador.pos, ponto = 2 * MEIO / P.q.mapaSombra;
    var a = Math.round(p.dot(eixoX) / ponto) * ponto, b = Math.round(p.dot(eixoY) / ponto) * ponto, c = p.dot(direcaoSol);
    centro.set(0, 0, 0).addScaledVector(eixoX, a).addScaledVector(eixoY, b).addScaledVector(direcaoSol, c);
    P.sol.target.position.copy(centro); P.sol.target.updateMatrixWorld();
    P.sol.position.copy(centro).addScaledVector(direcaoSol, 60);
  }
  /** Liga ou desliga a sombra em tempo real (preferência do jogador). Só aparece na qualidade alta. */
  function sombra(sim) { P.querSombra = !!sim; acertarSombra(); return P.sombra; }

  /** `fn(camera, qualidade)` roda logo antes de cada desenho, com a câmera já no lugar (corte de instâncias). */
  function aoDesenhar(fn) { antesDeDesenhar.push(fn); }

  function desenhar() {
    if (!P.renderer || P.perdido) return;
    tempo.value = (agora() / 1000) % 3600;
    P.camera.updateMatrixWorld();
    // Câmera exatamente na horizontal e em cima de um vértice do chão: o vértice cai com w = 0 e há GPU que
    // perde o triângulo (chão liso ou buraco aos pés). Uma inclinação de 0,1° resolve e não se vê.
    if (Math.abs(P.camera.matrixWorld.elements[9]) < 0.0015) { P.camera.rotateX(-0.002); P.camera.updateMatrixWorld(); }
    for (var i = 0; i < antesDeDesenhar.length; i++) {
      try { antesDeDesenhar[i](P.camera, P.q); } catch (e) { if (window.console && console.warn) console.warn('[desenhar]', e && e.message ? e.message : e); }
    }
    if (P.sombra) seguirComSombra();
    P.renderer.render(P.cena, P.camera);
  }

  /**
   * Desenha uma vez, atrás da tela de carregar, tudo o que ainda está escondido (clarão, partículas, Afogados,
   * mãos): o primeiro uso de cada material compila um programa de vídeo, e sem isto quem pagava era o primeiro
   * tiro. Tudo volta ao estado de antes no mesmo instante.
   */
  function aquecer() {
    if (!P.renderer || P.perdido) return;
    var mexidos = [];
    P.cena.traverse(function (o) {
      if (o.visible && !(o.isInstancedMesh && !o.count) && !o.frustumCulled) return;
      mexidos.push(o, o.visible, o.frustumCulled, o.isInstancedMesh ? o.count : -1);
      o.visible = true; o.frustumCulled = false;
      if (o.isInstancedMesh && !o.count) o.count = 1;
    });
    try { P.camera.updateMatrixWorld(); P.renderer.render(P.cena, P.camera); } finally {
      for (var i = 0; i < mexidos.length; i += 4) {
        var o = mexidos[i];
        o.visible = mexidos[i + 1]; o.frustumCulled = mexidos[i + 2];
        if (mexidos[i + 3] >= 0) o.count = mexidos[i + 3];
      }
    }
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
      programas: P.renderer && P.renderer.info.programs ? P.renderer.info.programs.length : 0,
      geometrias: P.renderer ? P.renderer.info.memory.geometries : 0, texturas: P.renderer ? P.renderer.info.memory.textures : 0,
    };
  }

  /** Só para testes: desenha e lê a tela inteira no MESMO instante (antes de compor a tela). */
  function amostrar() {
    if (!P.renderer) return null;
    desenhar();
    var gl = P.renderer.getContext();
    var w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    var px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    var cores = {};
    for (var i = 0; i < px.length; i += 4 * 97) cores[(px[i] >> 4) + ',' + (px[i + 1] >> 4) + ',' + (px[i + 2] >> 4)] = 1;
    return { largura: w, altura: h, coresDistintas: Object.keys(cores).length };
  }

  return {
    direcaoSol: direcaoSol, NEVOA_GLSL: NEVOA_GLSL, uniformes: uniformes, preparar: preparar, aoDesenhar: aoDesenhar, sombra: sombra,
    definirCeu: function (malha) { P.ceu = malha; },
    amostrar: amostrar,
    criar: criar, aquecer: aquecer, desenhar: desenhar, medir: medir, zerarMedida: zerarMedida, escolher: escolher, modoTela: modoTela,
    materialLeve: materialLeve, info: info, redimensionar: redimensionar,
    get cena() { return P.cena; }, get camera() { return P.camera; }, get perdido() { return P.perdido; },
    get q() { return P.q; }, get antialias() { return P.antialias; }, get sombraLigada() { return P.sombra; },
    get tela() { return P.tela; }, get escolha() { return P.escolha; },
  };
})();
