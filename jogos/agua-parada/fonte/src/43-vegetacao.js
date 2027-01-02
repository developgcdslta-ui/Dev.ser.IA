// Vegetação: capim, flores e arbustos em volta do jogador, com vento no shader.
//
// CAPIM: 12 × 12 células de 6 m que dão a volta no mundo. Quando o jogador anda, só as células que
// entraram no alcance são replantadas, poucas por quadro (1,2 ms no máximo), sempre iguais para o
// mesmo lugar (semente). Cada tufo são 3 cartões cruzados (6 triângulos) com recorte por alfa.
// ARBUSTOS: por pedaço, com cartões de folhagem, visíveis até a névoa.
// Antes de cada desenho as células dentro do campo de visão são copiadas para o começo do buffer:
// 1 desenho para todo o capim e 1 para todos os arbustos, com teto por qualidade
// (QUALIDADES.*.capimTeto). Nada nasce onde `Mundo.ocupado` diz que há estrada ou casa.
var Vegetacao = (function () {
  var CEL = 6, N = 12, K = 96, SLOTS = N * N, ORC_MS = 1.2;
  var ARB = 18, MATO = 12; // arbustos por pedaço: até 12 de mato, e o resto é touceira de taboa na beira d'água
  var ALTO = 0, BAIXO = 1, FOLHA = 2, FLOR = 3, TABOA = 4, AGUAPE = 5, COLUNAS = 6; // colunas do atlas
  var V = {
    pronto: false, mat: null, matArb: null, capim: null, arb: null, celX: 1e9, celZ: 1e9, faltam: 0, plantadas: 0,
    // células
    cx: new Int32Array(SLOTS).fill(1e6), cz: new Int32Array(SLOTS).fill(1e6), quantos: new Uint8Array(SLOTS), cheia: new Uint8Array(SLOTS), y: new Float32Array(SLOTS),
    naTela: new Uint8Array(SLOTS), quer: new Uint8Array(SLOTS), versao: 0, versaoTela: -1, tetoTela: 0,
    foco: { value: new THREE.Vector3() }, raio: { value: 36 }, raioArb: { value: 100 },
    arbQuantos: new Uint8Array(64), arbVersao: 0, arbMarca: -1,
  };
  var pos = new Float32Array(SLOTS * K * 4), dado = new Float32Array(SLOTS * K * 4), cor = new Uint8Array(SLOTS * K * 4);
  var aPos, aDado, aCor;
  var nrm = { x: 0, y: 1, z: 0 };

  // ── atlas: 6 desenhos de 256 px lado a lado ──────────────────────────────────────────────
  function atlas() {
    var L = 256, W = L * COLUNAS, c = document.createElement('canvas');
    c.width = W; c.height = L;
    var g = c.getContext('2d', { willReadFrequently: true }), s = Sorte.de(77, 3, 1), i, k;
    var haste = false;
    function tom(v, quente) { if (haste) return 'rgb(' + Math.round(v * 0.78) + ',' + Math.round(v * 0.86) + ',' + Math.round(v * 0.5) + ')'; v = limitar(v, 0, 255); return 'rgb(' + Math.round(v) + ',' + Math.round(v * (quente ? 0.97 : 1)) + ',' + Math.round(v * (quente ? 0.86 : 0.92)) + ')'; }
    /** Uma lâmina: larga na base, fina na ponta, caída para o lado. */
    function lamina(col, x, alt, larg, queda, claro) {
      // o pé de cada lâmina fica numa altura: sem isto o cartão corta o chão numa linha reta
      var x0 = col * L + x, y0 = L + 2 - s() * s() * 34, y1 = L - alt, xp = limitar(x + queda, 6, L - 6) + col * L, xm = x0 + queda * 0.3, ym = L - alt * 0.6;
      var gr = g.createLinearGradient(0, y0, 0, y1);
      gr.addColorStop(0, tom(claro * 0.66)); gr.addColorStop(0.5, tom(claro * 0.85)); gr.addColorStop(1, tom(claro * 1.12, true));
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(x0 - larg, y0); g.quadraticCurveTo(xm - larg * 0.7, ym, xp, y1); g.quadraticCurveTo(xm + larg * 0.8, ym, x0 + larg, y0); g.closePath(); g.fill();
    }
    // 0: capim alto e seco, com algumas espigas
    for (i = 0; i < 54; i++) {
      var x = 26 + s() * (L - 52), h = (0.45 + s() * 0.5) * L * (1 - Math.abs(x / L - 0.5) * 0.5), q = (s() - 0.5) * 90;
      lamina(ALTO, x, h, 2 + s() * 2.4, q, 120 + i * 1.7 + s() * 24);
      if (i % 7 === 3) { g.fillStyle = tom(225, true); for (k = 0; k < 6; k++) { g.beginPath(); g.ellipse(limitar(x + q, 6, L - 6) - (q / h) * k * 6 + (k & 1 ? 2.5 : -2.5), L - h + k * 6, 2.2, 4.6, q / h, 0, 6.2832); g.fill(); } }
    }
    // 1: capim baixo e cheio, lâminas largas
    for (i = 0; i < 60; i++) lamina(BAIXO, 16 + s() * (L - 32), (0.28 + s() * 0.55) * L, 2.6 + s() * 3, (s() - 0.5) * 100, 112 + i * 1.6 + s() * 26);
    // 2: folhagem de arbusto: folhas do escuro (dentro) para o claro (fora e em cima)
    // primeiro a saia: folhas escuras até a linha do chão. Sem ela o cartão é uma bola e o arbusto parece boiar
    for (i = 0; i < 150; i++) {
      g.save(); g.translate(FOLHA * L + L * (0.5 + (s() - 0.5) * 0.66), L * (0.72 + s() * 0.27)); g.rotate(s() * 6.2832); g.fillStyle = tom(44 + s() * 44);
      g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(0, -7, 11, 0); g.quadraticCurveTo(0, 7, -10, 0); g.fill(); g.restore();
    }
    for (i = 0; i < 420; i++) {
      var f = i / 420, a = s() * 6.2832, d = Math.sqrt(s()) * (0.36 + 0.1 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7)), fx = L * (0.5 + Math.cos(a) * d), fy = L * (0.52 + Math.sin(a) * d * 0.98);
      g.save(); g.translate(FOLHA * L + limitar(fx, 14, L - 14), limitar(fy, 14, L - 6)); g.rotate(s() * 6.2832);
      g.fillStyle = tom(62 + f * 120 + (0.5 - fy / L) * 70 + s() * 26, f > 0.7);
      g.beginPath(); g.moveTo(-9, 0); g.quadraticCurveTo(0, -6.5, 10, 0); g.quadraticCurveTo(0, 6.5, -9, 0); g.fill(); g.restore();
    }
    for (i = 0; i < 9; i++) lamina(FOLHA, L * 0.5 + (s() - 0.5) * 30, L * 0.4, 2.4, (s() - 0.5) * 120, 74);
    // 3: flores miúdas do campo em hastes finas
    haste = true;
    for (i = 0; i < 26; i++) lamina(FLOR, 22 + s() * (L - 44), (0.25 + s() * 0.35) * L, 2.6, (s() - 0.5) * 60, 105 + s() * 30);
    for (i = 0; i < 15; i++) {
      var hx = 24 + s() * (L - 48), hh = (0.5 + s() * 0.42) * L, hq = (s() - 0.5) * 40, px = FLOR * L + limitar(hx + hq, 12, L - 12), py = L - hh;
      lamina(FLOR, hx, hh, 1.5, hq, 110);
      for (k = 0; k < 6; k++) { g.fillStyle = k % 2 ? 'rgb(238,226,196)' : 'rgb(224,204,150)'; g.beginPath(); g.ellipse(px + Math.cos(k * 1.047) * 5, py + Math.sin(k * 1.047) * 4, 4.4, 3.2, k * 1.047, 0, 6.2832); g.fill(); }
      g.fillStyle = 'rgb(150,108,44)'; g.beginPath(); g.arc(px, py, 3, 0, 6.2832); g.fill();
    }
    // 4: taboa: folha comprida em fita, quase em pé, e a espiga marrom na ponta da haste
    haste = false;
    for (i = 0; i < 46; i++) { var bx = 34 + s() * (L - 68), meio = 1 - Math.pow(Math.abs(bx / L - 0.5) * 2, 1.6); lamina(TABOA, bx, (0.26 + meio * 0.38 + s() * 0.3) * L, 2.4 + s() * 1.9, (bx / L - 0.5) * 70 + (s() - 0.5) * 50, 92 + i * 1.8 + s() * 30); } // mais alta no meio, abrindo para os lados
    for (i = 0; i < 4; i++) {
      var tx = TABOA * L + 74 + i * 30 + s() * 20, th = (0.66 + s() * 0.32) * L, tq = (s() - 0.5) * 16; g.strokeStyle = 'rgb(128,134,84)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(tx, L + 2); g.lineTo(tx + tq, L - th); g.stroke();
      g.save(); g.translate(tx + tq * 0.88, L - th * 0.88); g.rotate(tq / th); g.fillStyle = 'rgb(112,84,62)'; g.beginPath(); g.ellipse(0, 0, 4.4, 15, 0, 0, 6.2832); g.fill(); g.fillStyle = 'rgb(144,114,86)'; g.fillRect(-2.6, -10, 1.8, 18); g.restore();
    }
    // 5: aguapé: folhas redondas e grossas em haste curta, cacho de flor lilás
    function verde(v) { v = limitar(v, 0, 255); return 'rgb(' + Math.round(v) + ',' + Math.round(v) + ',' + Math.round(v * 0.66) + ')'; }
    // (o cartão tem umas três larguras de altura: aqui tudo sai estreito, para lá ficar redondo)
    for (i = 0; i < 64; i++) {
      var ax = AGUAPE * L + 16 + s() * (L - 32), ay = L * (0.95 - (i / 64) * 0.1 - s() * 0.46 * (1 - Math.abs((ax - AGUAPE * L) / L - 0.5))), ar = 21 + s() * 13, at = 62 + i * 1.3 + s() * 30;
      g.strokeStyle = verde(at * 0.8); g.lineWidth = 2.4; g.beginPath(); g.moveTo(ax + (s() - 0.5) * 12, L + 2); g.lineTo(ax, ay); g.stroke();
      g.save(); g.translate(ax, ay); g.scale(0.36, 1); g.rotate((s() - 0.5) * 1.5); g.fillStyle = verde(at); g.beginPath(); g.ellipse(0, 0, ar, ar * 0.78, 0, 0, 6.2832); g.fill(); g.fillStyle = verde(at * 1.3, true); g.beginPath(); g.ellipse(-ar * 0.2, -ar * 0.2, ar * 0.6, ar * 0.36, -0.3, 0, 6.2832); g.fill();
      g.strokeStyle = verde(at * 0.7); g.lineWidth = 1.4; g.beginPath(); g.moveTo(-ar * 0.8, 0); g.lineTo(ar * 0.8, 0); g.stroke(); g.restore();
    }
    for (i = 0; i < 2; i++) { var fx5 = AGUAPE * L + 80 + i * 88 + s() * 20, fy5 = L * (0.34 + s() * 0.12); g.strokeStyle = verde(110); g.lineWidth = 2; g.beginPath(); g.moveTo(fx5, L * 0.8); g.lineTo(fx5, fy5); g.stroke(); for (k = 0; k < 9; k++) { g.fillStyle = k % 3 ? 'rgb(206,112,255)' : 'rgb(232,160,255)'; g.beginPath(); g.ellipse(fx5 + (s() - 0.5) * 9, fy5 + 16 - k * 5, 3.2, 8, 0, 0, 6.2832); g.fill(); } }
    // Sem isto o fundo transparente é preto e os mipmaps fazem uma borda escura em volta das folhas.
    var px4 = g.getImageData(0, 0, W, L).data, dados = new Uint8Array(W * L * 4);
    for (i = 0; i < dados.length; i += 4) {
      // a linha 0 da textura é a de baixo do desenho
      var y = L - 1 - Math.floor(i / 4 / W), o = (y * W + (i / 4) % W) * 4, al = px4[o + 3];
      if (al < 8) { dados[i] = 118; dados[i + 1] = 118; dados[i + 2] = 106; dados[i + 3] = 0; } else { dados[i] = px4[o]; dados[i + 1] = px4[o + 1]; dados[i + 2] = px4[o + 2]; dados[i + 3] = al; }
    }
    var t = new THREE.DataTexture(dados, W, L, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2;
    t.needsUpdate = true;
    return t;
  }

  // ── vento ────────────────────────────────────────────────────────────────────────────────
  // `rajadaEm(xz, t)` = força da rajada (0..1) num ponto: frentes de vento de uns 30 m que atravessam o campo a
  // 9 m/s, para leste e um pouco para o sul. É a mesma conta no capim, nas folhas e nos papéis (49-ar), então a
  // folha corre junto com a onda que se vê passar. `vento` (uniform, 1 = normal) é para o clima apertar ou soltar.
  var VENTO_GLSL = [
    'uniform float vento;',
    'float rajadaEm( vec2 p, float t ) {',
    '  float s = dot( p, vec2( 0.89, 0.45 ) ), l = dot( p, vec2( -0.45, 0.89 ) );',
    '  float larga = sin( s * 0.047 - t * 0.42 + 1.3 * sin( l * 0.031 + t * 0.06 ) );',
    '  float fina = sin( s * 0.19 - t * 1.7 + 1.6 * sin( l * 0.083 - t * 0.11 ) );',
    '  return smoothstep( 0.05, 1.0, larga ) * ( 0.45 + 0.55 * smoothstep( -0.5, 0.9, fina ) ) * vento;',
    '}'].join('\n');
  var vento = { value: 1 };

  // ── material ─────────────────────────────────────────────────────────────────────────────
  // A luz é por vértice (sol com sombra pintada + céu), o recorte por pixel. Perto do sol, a lâmina
  // acende por trás. O tufo encolhe até sumir no fim do alcance; os de prioridade alta somem antes,
  // então o capim rareia aos poucos em vez de acabar numa linha.
  function material(tex, raio, arbusto) {
    var m = new THREE.ShaderMaterial({
      name: arbusto ? 'arbusto' : 'capim', side: THREE.DoubleSide, fog: true,
      defines: arbusto ? { ARBUSTO: 1 } : {},
      uniforms: Palco.uniformes({ mapa: { value: tex }, texSombra: { value: Pedacos.texSombra }, foco: V.foco, raio: raio, vento: vento }),
      vertexShader: [
        'attribute vec4 aPos;', // x, y, z do pé; giro
        'attribute vec4 aDado;', // largura, altura, prioridade, coluna do atlas
        'attribute vec4 aCor;', // cor em raiz quadrada
        'uniform vec3 luzSol; uniform vec3 luzCeu; uniform vec3 luzChao; uniform vec3 solDir; uniform float tempo;',
        'uniform sampler2D texSombra; uniform vec3 foco; uniform float raio;',
        'varying vec2 vUv; varying vec3 vCor; varying float vLonge;',
        '#include <fog_pars_vertex>', VENTO_GLSL,
        'void main() {',
        '  vec3 pe = aPos.xyz;',
        '  float dist = distance( pe.xz, cameraPosition.xz );',
        '  float alcance = raio * mix( 1.0, 0.42, aDado.z );',
        '  float k = 1.0 - smoothstep( alcance * 0.72, alcance, dist ), mole = aDado.w > 4.5 ? 0.06 : aDado.w > 3.5 ? 0.42 : 1.0;', // a taboa é dura e o aguapé só boia
        '  if ( aDado.w > 3.5 ) k *= smoothstep( 0.6, 1.9, dist );', // planta alta não tapa a câmera que passa por dentro dela
        '  float c = cos( aPos.w ), s = sin( aPos.w );',
        '  vec3 p = vec3( ( c * position.x + s * position.z ) * aDado.x, position.y * aDado.y * k, ( c * position.z - s * position.x ) * aDado.x );',
        '  vec3 n = vec3( c * normal.x + s * normal.z, normal.y, c * normal.z - s * normal.x );',
        '  float y2 = position.y * position.y;',
        '  float onda = sin( tempo * 1.5 + pe.x * 0.32 + pe.z * 0.21 ) + 0.45 * sin( tempo * 3.7 + pe.x * 1.7 + pe.z * 1.1 );',
        '  float frente = rajadaEm( pe.xz, tempo ), rajada = 0.5 + 0.7 * frente;',
        '#ifdef ARBUSTO',
        '  if ( aDado.w > 3.5 ) n = normalize( mix( n, vec3( 0.0, 1.0, 0.0 ), 0.85 ) );', // touceira de taboa: a luz do chão, como o capim
        '  p.xz += ( vec2( 0.035, 0.02 ) * onda * rajada + vec2( 0.09, 0.045 ) * frente ) * y2 * aDado.y;',
        '#else',
        '  p.xz += ( vec2( 0.13, 0.07 ) * ( onda * rajada + 0.3 ) + vec2( 0.52, 0.26 ) * frente ) * y2 * aDado.y * mole; p.y *= 1.0 - 0.2 * frente * position.y * mole; if ( aDado.w > 4.5 ) p.y += 0.025 * onda * k;',
        '  vec2 fuga = pe.xz - foco.xz; float df = length( fuga );', // o jogador abre o capim ao passar
        '  float q = max( 0.0, 1.0 - df / 0.95 ) * step( abs( pe.y - foco.y ), 1.5 );',
        '  p.xz += fuga / max( df, 0.05 ) * q * 0.34 * position.y; p.y *= 1.0 - 0.55 * q;',
        '#endif',
        '  vec3 mundo = pe + p;',
        '  vec4 mvPosition = viewMatrix * vec4( mundo, 1.0 );',
        '  gl_Position = projectionMatrix * mvPosition;',
        '  vec2 som = textureLod( texSombra, pe.xz * ' + (1 / Pedacos.periodoSombra).toFixed(8) + ', 0.0 ).rg;',
        '  float aberto = 1.0 - som.r * 0.92;',
        '  vec3 luz = luzSol * max( dot( n, solDir ), 0.0 ) * aberto + mix( luzChao, luzCeu, n.y * 0.5 + 0.5 ) * ( 1.0 - som.g * 0.4 );',
        '  vec3 olhar = normalize( mundo - cameraPosition );',
        '  float tras = max( dot( olhar, solDir ), 0.0 ); tras *= tras; tras *= tras;',
        '#ifdef ARBUSTO',
        '  luz *= 0.5 + 0.7 * position.y;',
        '#else',
        '  luz *= mix( 0.72, 1.3, position.y ) * ( 0.95 + 0.38 * frente * position.y );', // deitada, a lâmina mostra o lado claro: é a onda que se vê
        '#endif',
        '  luz += luzSol * tras * 0.55 * position.y * aberto;',
        '  vCor = aCor.rgb * aCor.rgb * luz;',
        '  vUv = vec2( ( uv.x + aDado.w ) * ' + (1 / COLUNAS).toFixed(6) + ', uv.y );',
        '  vLonge = dist;',
        '#include <fog_vertex>',
        '}'].join('\n'),
      fragmentShader: [
        '#include <common>',
        'uniform sampler2D mapa; varying vec2 vUv; varying vec3 vCor; varying float vLonge;',
        '#include <fog_pars_fragment>',
        'void main() {',
        '  vec4 t = texture2D( mapa, vUv );',
        // de longe o mipmap dilui o alfa das lâminas: engrossa com a distância para o tufo não sumir
        '  float a = t.a * ( 1.0 + min( vLonge, 60.0 ) * 0.022 );',
        '#ifdef ALPHA_TO_COVERAGE',
        '  a = clamp( ( a - 0.45 ) / max( fwidth( a ), 0.0001 ) + 0.5, 0.0, 1.0 );',
        '  if ( a < 0.02 ) discard;',
        '#else',
        '  if ( a < 0.45 ) discard;',
        '  a = 1.0;',
        '#endif',
        '  gl_FragColor = vec4( vCor * t.rgb * t.rgb * 3.1, a );',
        '#include <tonemapping_fragment>',
        '#include <colorspace_fragment>',
        '#include <fog_fragment>',
        '}'].join('\n'),
    });
    m.alphaToCoverage = Palco.antialias; // com MSAA, a borda da lâmina sai macia
    return m;
  }

  // Cartões cruzados. `lista` = [giro, largura embaixo, largura em cima, y0, y1, inclinação]
  function geometria(lista, redonda) {
    var p = [], n = [], u = [], ind = [], i, k;
    for (i = 0; i < lista.length; i++) {
      var q = lista[i], c = Math.cos(q[0]), s = Math.sin(q[0]), b = p.length / 3;
      var pts = [-q[1] / 2, q[3], 0, q[1] / 2, q[3], 0, q[2] / 2, q[4], q[5], -q[2] / 2, q[4], q[5]];
      for (k = 0; k < 4; k++) {
        var x = pts[k * 3], y = pts[k * 3 + 1], z = pts[k * 3 + 2], X = c * x + s * z, Z = c * z - s * x;
        p.push(X, y, Z);
        // capim: normal do chão (a luz casa com a do terreno); arbusto: bola (tem lado claro e escuro)
        var nx = redonda ? X * 1.6 : X * 0.25, ny = redonda ? y - 0.2 : 1, nz = redonda ? Z * 1.6 : Z * 0.25, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        n.push(nx / l, ny / l, nz / l);
        u.push(k === 1 || k === 2 ? 0.985 : 0.015, k < 2 ? 0.006 : 0.99);
      }
      ind.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    var g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.setIndex(ind);
    g.instanceCount = 0;
    return g;
  }
  function atributosDeInstancia(g, total) {
    var a = [new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4), new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4), new THREE.InstancedBufferAttribute(new Uint8Array(total * 4), 4, true)];
    for (var i = 0; i < 3; i++) a[i].setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aPos', a[0]); g.setAttribute('aDado', a[1]); g.setAttribute('aCor', a[2]);
    return a;
  }
  function malha(g, m, nome) {
    var x = new THREE.Mesh(g, m);
    x.name = nome; x.frustumCulled = false; x.matrixAutoUpdate = false;
    x.renderOrder = 500; // depois dos opacos cheios (o recorte por alfa atrapalha o corte cedo do z), antes do céu
    Palco.cena.add(x);
    return x;
  }

  // arbustos: a mesma ideia do capim, com os dados por pedaço
  var arbPos, arbDado, arbCor, bPos, bDado, bCor;

  function iniciar() {
    var tex = atlas(), teto = QUALIDADES.alta.capimTeto, T = Math.PI / 3;
    V.mat = material(tex, V.raio, false);
    V.matArb = material(tex, V.raioArb, true);
    var g = geometria([[0, 0.95, 1.2, 0, 1, 0.12], [T, 0.95, 1.2, 0, 1, -0.12], [T * 2, 0.95, 1.2, 0, 1, 0.12]], false);
    var a = atributosDeInstancia(g, teto);
    aPos = a[0]; aDado = a[1]; aCor = a[2];
    V.capim = malha(g, V.mat, 'capim');
    // 5 cartões em volta e 2 deitados no alto: visto de cima também é cheio
    var h = geometria([[0, 1, 1, -0.06, 0.94, 0], [T, 1, 1, -0.06, 0.94, 0], [T * 2, 1, 1, -0.06, 0.94, 0],
      [0.5, 0.95, 0.95, 0.12, 0.8, 0.62], [0.5 + T * 2, 0.95, 0.95, 0.12, 0.8, 0.62], [0.5 + T * 4, 0.95, 0.95, 0.12, 0.8, 0.62],
      // a saia: duas folhas quase deitadas que fecham o pé contra o chão
      [0.3, 0.95, 1.05, 0.34, 0.13, 0.52], [0.3 + Math.PI, 0.95, 1.05, 0.34, 0.13, 0.52]], true);
    var total = ARB * Pedacos.VAGAS;
    a = atributosDeInstancia(h, total);
    bPos = a[0]; bDado = a[1]; bCor = a[2];
    arbPos = new Float32Array(total * 4); arbDado = new Float32Array(total * 4); arbCor = new Uint8Array(total * 4);
    V.arb = malha(h, V.matArb, 'arbustos');
    Palco.aoDesenhar(cortar);
    V.pronto = true;
  }

  function guardarCor(destino, i, r, g, b) {
    destino[i] = Math.min(255, Math.sqrt(r) * 255); destino[i + 1] = Math.min(255, Math.sqrt(g) * 255); destino[i + 2] = Math.min(255, Math.sqrt(b) * 255); destino[i + 3] = 255;
  }

  // ── plantar ──────────────────────────────────────────────────────────────────────────────
  /** Quanto o capim gosta de (x, z): manchas de uns 15 m, entre ralo e fechado. */
  function moita(x, z) { return limitar((Mundo.ruido(x * 0.017 + 0.2, z * 0.017 + 0.6) - 0.34) * 3.2, 0, 1); }

  // Cidade: 2 = na fresta da calçada (rente à guia, na junta do fundo), 1 = no pé de parede e atrás da calçada.
  function naFresta(x, z, sorte) {
    var e = Estradas.calcadaEm(x, z);
    if (e >= 0) {
      var w = Estradas.larguraDaCalcada;
      if (e > w + 0.1) return sorte < 0.6 ? 1 : 0;
      return e < 0.03 ? 0 : (e < 0.24 || e > w - 0.22 ? sorte < 0.2 : Math.abs(e % 1.5 - 0.02) < 0.06 && sorte < 0.4) ? 2 : 0;
    }
    return sorte < 0.55 && typeof Construcoes !== 'undefined' && !Construcoes.ocupa(x, z, 0.12) && Construcoes.ocupa(x, z, 0.75) && !Estradas.pavimento(x, z, 0) ? 1 : 0;
  }

  /** Mancha de planta d'água ali (0..1): touceiras de uns 8 m com vãos, para a beira não virar cerca. */
  function brejo(x, z) { return limitar((Mundo.ruido(x * 0.045 + 0.7, z * 0.045 + 0.1) - 0.42) * 4, 0, 1); }
  /** Taboa na beira e aguapé boiando: vão primeiro na célula (são o que some por último). */
  function plantarNaBeira(cx, cz, x0, z0, base) {
    if (typeof Agua === 'undefined') return 0;
    var d = Agua.margem(x0 + CEL / 2, z0 + CEL / 2), n = 0, k; if (d > 6 || d < -16) return 0;
    var s = Sorte.de(Mundo.semente + 432, cx, cz);
    for (k = 0; k < 60 && n < 40; k++) {
      var x = x0 + s() * CEL, z = z0 + s() * CEL, r1 = s(), r2 = s(), r3 = s(), m = Agua.margem(x, z), b = brejo(x, z), p = (base + n) * 4, nv, t;
      if (m > 0.8 || Agua.ocupadoPorOutro(x, z, 0.35)) continue;
      nv = Agua.nivel(x, z); if (nv === null && m < 0) continue;
      if (m > -2.3) { // taboa: pé no barro, na água rasa
        if (r1 > b * 0.95) continue;
        var y = Mundo.altura(x, z), h = 1.05 + r2 * 0.75 + b * 0.25; if (nv !== null && nv - y > 0.95) continue; if (m > 0.2) h *= 0.72;
        pos[p] = x; pos[p + 1] = y - 0.06; pos[p + 2] = z; dado[p] = 0.7 + r2 * 0.4; dado[p + 1] = h * (0.72 + r1 * 0.5) + Math.max(0, (nv === null ? y : nv) - y); dado[p + 3] = TABOA;
        t = 0.8 + r3 * 0.45; if (r2 > 0.86) guardarCor(cor, p, 0.3 * t, 0.24 * t, 0.11 * t); else guardarCor(cor, p, (0.125 + r1 * 0.06) * t, 0.17 * t, 0.06 * t);
      } else { // aguapé: placa boiando encostada na taboa
        if (r1 > brejo(x * 1.25 + 40, z * 1.25) * (m > -7 ? 1.3 : 0.5) || nv === null || nv - Mundo.altura(x, z) < 0.28) continue;
        pos[p] = x; pos[p + 1] = nv - 0.05; pos[p + 2] = z; dado[p] = 0.95 + r2 * 0.6; dado[p + 1] = 0.3 + r2 * 0.18; dado[p + 3] = AGUAPE;
        t = 0.85 + r3 * 0.35; guardarCor(cor, p, 0.11 * t, 0.165 * t, 0.115 * t);
      }
      pos[p + 3] = r3 * 6.2832; dado[p + 2] = n / K * 0.5; n++;
    }
    return n;
  }

  function plantarCelula(i) {
    var cx = V.cx[i], cz = V.cz[i], x0 = cx * CEL, z0 = cz * CEL, n = 0, base = i * K;
    var s = Sorte.de(Mundo.semente + 43, cx, cz), mx = x0 + CEL / 2, mz = z0 + CEL / 2;
    V.y[i] = Mundo.topo(mx, mz);
    Mundo.normal(mx, mz, nrm);
    var inclinacao = Math.sqrt(nrm.x * nrm.x + nrm.z * nrm.z) / Math.max(0.2, nrm.y);
    var dentro = Math.abs(mx) < Mundo.METADE - CEL && Math.abs(mz) < Mundo.METADE - CEL;
    var urbana = Mundo.urbano(mx, mz) > 0.05;
    // Barranco: a malha do morro corta a quina em linha reta, e o tufo na altura exata ficaria no ar. Ali cada tufo olha em volta.
    var degrau = 0, j; for (j = 0; j < 4; j++) degrau = Math.max(degrau, Math.abs(Mundo.topo(x0 + (j & 1) * CEL, z0 + (j >> 1) * CEL) - V.y[i])); var barranco = degrau > 1.5;
    if (dentro) n = plantarNaBeira(cx, cz, x0, z0, base);
    for (var k = 0; k < K && n < K && dentro; k++) {
      var x = x0 + s() * CEL, z = z0 + s() * CEL, r1 = s(), r2 = s(), r3 = s(), r4 = s();
      var y = Mundo.topo(x, z), incl = inclinacao;
      if (barranco) {
        var yl = Mundo.topo(x + 2, z), yo = Mundo.topo(x - 2, z), ys = Mundo.topo(x, z + 2), yn = Mundo.topo(x, z - 2);
        incl = Math.sqrt((yl - yo) * (yl - yo) + (ys - yn) * (ys - yn)) / 4; if (incl > 0.8 || y * 2 - Math.min(yl + yo, ys + yn) > 0.5) continue;
      }
      var c = Pedacos.chaoEm(x, z, y, incl), m = moita(x, z), fresta = 0;
      if (urbana) fresta = naFresta(x, z, r1);
      if (!fresta && r1 > (1 - c.terra * (c.cidade > 0.5 ? 0.985 : 0.93)) * (1 - c.rocha) * (0.58 + 0.42 * m)) continue;
      if (fresta < 2 && Mundo.ocupado(x, z, fresta ? 0.05 : 0.5)) continue;
      var p = (base + n) * 4, seco = c.palha, tipo = r2 < 0.2 + seco * 0.6 ? ALTO : BAIXO;
      var flor = r3 < 0.012 + (m > 0.6 && r4 > 0.5 ? 0.05 : 0);
      if (flor) tipo = FLOR;
      var alt = tipo === ALTO ? 0.34 + r4 * 0.42 : tipo === FLOR ? 0.36 + r4 * 0.25 : 0.16 + r4 * 0.3;
      alt *= 0.7 + m * 0.5; if (c.terra > 0.25 && z < -220 && x > 380) alt *= 1 - c.terra * 0.45;
      if (fresta === 2) { alt = 0.1 + r4 * 0.14; tipo = BAIXO; flor = false; } else if (fresta) alt = Math.max(alt, 0.26 + r4 * 0.4); else if (c.cidade > 0.5) alt *= 1.2;
      pos[p] = x; pos[p + 1] = y - 0.05; pos[p + 2] = z; pos[p + 3] = r3 * 6.2832;
      dado[p] = (0.34 + alt * 0.85) * (0.8 + r2 * 0.5); dado[p + 1] = alt; dado[p + 2] = Math.max(k, n) / K; dado[p + 3] = tipo;
      var tom = 0.92 + r1 * 0.35, q = (r4 - 0.5) * 0.22;
      if (flor) guardarCor(cor, p, 0.34, 0.33, 0.26);
      else guardarCor(cor, p, c.r * tom * (1 + q), c.g * tom, c.b * tom * (1 - q * 0.6));
      n++;
    }
    V.quantos[i] = n; V.cheia[i] = 1; V.plantadas++; V.versao++;
  }

  /** Marca as células que devem existir em volta de (x, z). As que mudaram de lugar ficam por plantar. */
  function centrar(x, z) {
    var cx = Math.floor(x / CEL + 0.5), cz = Math.floor(z / CEL + 0.5);
    if (cx === V.celX && cz === V.celZ) return;
    V.celX = cx; V.celZ = cz;
    for (var j = -N / 2; j < N / 2; j++) for (var i = -N / 2; i < N / 2; i++) {
      var a = cx + i, b = cz + j, k = (((b % N) + N) % N) * N + ((a % N) + N) % N;
      if (V.cx[k] === a && V.cz[k] === b) continue;
      V.cx[k] = a; V.cz[k] = b; V.quantos[k] = 0;
      if (V.cheia[k]) { V.cheia[k] = 0; V.versao++; }
      V.faltam++;
    }
    V.faltam = 0;
    for (k = 0; k < SLOTS; k++) if (!V.cheia[k]) V.faltam++;
  }
  // Células para plantar de novo no lugar (entrou ou saiu uma peça da base em cima delas): uma por passo, e o capim de
  // antes continua à mostra até o novo ficar pronto. Assim nada pisca e pôr uma peça nunca custa mais que uma célula.
  var refazer = [];
  /** O chão do retângulo mudou: o capim de lá é plantado outra vez. */
  function replantarEm(x0, x1, z0, z1) {
    for (var b = Math.floor(z0 / CEL); b <= Math.floor(z1 / CEL); b++) for (var a = Math.floor(x0 / CEL); a <= Math.floor(x1 / CEL); a++) {
      var k = (((b % N) + N) % N) * N + ((a % N) + N) % N;
      if (V.cx[k] === a && V.cz[k] === b && V.cheia[k] && refazer.indexOf(k) < 0) refazer.push(k);
    }
  }
  function replantarUma() {
    var k = refazer.shift();
    if (V.cheia[k]) plantarCelula(k);     // vazia: já está na fila das que faltam
  }

  /** Planta por até `orcamento` ms, da célula mais perto para a mais longe. */
  function plantarAlgum(orcamento) {
    var fim = agora() + orcamento, p = Jogador.pos;
    while (V.faltam > 0) {
      var melhor = -1, menor = 1e12;
      for (var i = 0; i < SLOTS; i++) {
        if (V.cheia[i]) continue;
        var dx = (V.cx[i] + 0.5) * CEL - p.x, dz = (V.cz[i] + 0.5) * CEL - p.z, d = dx * dx + dz * dz;
        if (d < menor) { menor = d; melhor = i; }
      }
      if (melhor < 0) { V.faltam = 0; break; }
      plantarCelula(melhor);
      V.faltam--;
      if (agora() > fim) break;
    }
  }

  // Arbustos do pedaço: moitas de 1 a 4, mais na beira da mata; o sorteio é próprio (não depende de
  // quem mais escuta `Pedacos.aoGerar`).
  function plantarArbustos(cx, cz) {
    var vaga = Pedacos.vagaDe(cx, cz), s = Sorte.de(Mundo.semente + 44, cx, cz), n = 0, base = vaga * ARB, T = Pedacos.TAM;
    var grupos = 2 + Math.floor(s() * 4);
    for (var g = 0; g < grupos; g++) {
      var gx = (cx + 0.06 + s() * 0.88) * T, gz = (cz + 0.06 + s() * 0.88) * T, q = 1 + Math.floor(s() * 3.6);
      for (var k = 0; k < q && n < MATO; k++) {
        var x = gx + (k ? (s() - 0.5) * 4.5 : 0), z = gz + (k ? (s() - 0.5) * 4.5 : 0), r1 = s(), r2 = s(), r3 = s();
        var y = Mundo.topo(x, z);
        Mundo.normal(x, z, nrm);
        var c = Pedacos.chaoEm(x, z, y, Math.sqrt(nrm.x * nrm.x + nrm.z * nrm.z) / Math.max(0.2, nrm.y));
        if (c.rocha > 0.6 || Mundo.ocupado(x, z, 0.35 + ((k ? 0.75 : 1.15) + r1 * 0.75) * 0.62) || r1 < Mundo.urbano(x, z) * 0.82) continue;
        var p = (base + n) * 4, tam = (k ? 0.75 : 1.15) + r1 * 0.75, seco = r2 < 0.22;
        arbPos[p] = x; arbPos[p + 1] = y - 0.03 - tam * 0.12; arbPos[p + 2] = z; arbPos[p + 3] = r3 * 6.2832;
        arbDado[p] = tam * 1.25; arbDado[p + 1] = tam * (0.8 + r2 * 0.3); arbDado[p + 2] = 0; arbDado[p + 3] = FOLHA;
        var t = 0.8 + r1 * 0.4;
        if (seco) guardarCor(arbCor, p, 0.27 * t, 0.2 * t, 0.085 * t); else guardarCor(arbCor, p, (0.095 + r3 * 0.05) * t, 0.135 * t, 0.05 * t);
        n++;
      }
    }
    if (typeof Agua !== 'undefined') { // touceiras de taboa: a beira do outro lado também tem mato
      var B = Agua.beiras(cx * T, cz * T, T);
      for (k = 0; k < B.length && n < ARB; k++) {
        x = B[k][0]; z = B[k][1]; r1 = s(); r2 = s(); r3 = s(); if (r1 > brejo(x, z) * 0.9 || Agua.ocupadoPorOutro(x, z, 0.9)) continue;
        p = (base + n) * 4; tam = 1.5 + r2 * 0.5;
        arbPos[p] = x; arbPos[p + 1] = Mundo.altura(x, z) - 0.1; arbPos[p + 2] = z; arbPos[p + 3] = r3 * 6.2832; arbDado[p] = 1.5 + r1; arbDado[p + 1] = tam; arbDado[p + 2] = 0; arbDado[p + 3] = TABOA;
        t = 0.85 + r2 * 0.35; guardarCor(arbCor, p, 0.15 * t, 0.19 * t, 0.07 * t); n++;
      }
    }
    V.arbQuantos[vaga] = n; V.arbVersao++;
  }
  function tirarArbustos(cx, cz) { V.arbQuantos[Pedacos.vagaDe(cx, cz)] = 0; V.arbVersao++; }

  // ── o que vai para a GPU neste quadro ────────────────────────────────────────────────────
  function copiar4(de, para, o, d) { para[d] = de[o]; para[d + 1] = de[o + 1]; para[d + 2] = de[o + 2]; para[d + 3] = de[o + 3]; }

  /** Quantos tufos da célula ainda aparecem a esta distância (os de prioridade alta somem antes). */
  function quantosA(i, dist, raio) {
    var perto = dist - 4.3; // canto mais próximo da célula
    if (perto <= raio * 0.42) return V.quantos[i];
    if (perto >= raio) return 0;
    var pr = (1 - perto / raio) / 0.58; // prioridade que some exatamente aqui
    return Math.min(V.quantos[i], Math.ceil(V.quantos[i] * pr) + 1);
  }

  // De dentro de casa, na baixa, só se vê o capim pelas janelas: metade basta e o prédio cabe no orçamento.
  var olhadas = 0, abrigado = false, nivelVisto = '';
  function cortarCapim(camera, q) {
    if (olhadas++ % 15 === 0 || nivelVisto !== q.nome) nivelVisto = q.nome, abrigado = q.nome === 'baixa' && typeof Construcoes !== 'undefined' && !!Jogador.pos && Construcoes.dentro(Jogador.pos.x, Jogador.pos.y, Jogador.pos.z);
    var teto = q.capimTeto * (abrigado ? 0.25 : 1), raio = q.capim, cx = camera.position.x, cz = camera.position.z, i, precisa = V.versao !== V.versaoTela || V.tetoTela !== teto;
    V.raio.value = raio;
    for (i = 0; i < SLOTS; i++) {
      var x = (V.cx[i] + 0.5) * CEL, z = (V.cz[i] + 0.5) * CEL, dx = x - cx, dz = z - cz, d = Math.sqrt(dx * dx + dz * dz);
      var n = V.cheia[i] ? quantosA(i, d, raio) : 0;
      // folga de histerese: só refaz o buffer quando falta algo que TEM de aparecer
      if (n && !Pedacos.naVista(x, V.y[i] + 0.3, z, 4.9)) n = Pedacos.naVista(x, V.y[i] + 0.3, z, 7.5) ? -n : 0;
      if (n > 0 && V.naTela[i] < n) precisa = true;
      V.quer[i] = Math.abs(n);
    }
    if (!precisa) return;
    var total = 0, soma = 0;
    for (i = 0; i < SLOTS; i++) soma += V.quer[i];
    var corte = soma > teto ? teto / soma : 1; // passou do teto: todas as células rareiam juntas
    var dp = aPos.array, dd = aDado.array, dc = aCor.array;
    for (i = 0; i < SLOTS; i++) {
      var m = Math.floor(V.quer[i] * corte);
      for (var k = 0; k < m; k++, total++) {
        var o = (i * K + k) * 4, t = total * 4;
        copiar4(pos, dp, o, t); copiar4(dado, dd, o, t); copiar4(cor, dc, o, t);
      }
      V.naTela[i] = corte < 1 ? V.quer[i] : m; // guarda o PEDIDO: senão, no teto, refaria todo quadro
    }
    V.versaoTela = V.versao; V.tetoTela = teto;
    V.capim.geometry.instanceCount = total;
    V.capim.visible = total > 0;
    if (total) { Pedacos.enviar(aPos, faixas[0], total * 4); Pedacos.enviar(aDado, faixas[1], total * 4); Pedacos.enviar(aCor, faixas[2], total * 4); }
  }
  var faixas = []; for (var ff = 0; ff < 6; ff++) faixas.push({ start: 0, count: 0 });

  function cortarArbustos(camera, q) {
    var longe = q.longe * 0.92, cx = camera.position.x, cz = camera.position.z, marca = V.arbVersao, n = 0;
    V.raioArb.value = longe;
    for (var passada = 0; passada < 2; passada++) {
      n = 0;
      for (var v = 0; v < Pedacos.VAGAS; v++) for (var k = 0; k < V.arbQuantos[v]; k++) {
        var o = (v * ARB + k) * 4, x = arbPos[o], z = arbPos[o + 2], dx = x - cx, dz = z - cz;
        if (dx * dx + dz * dz > longe * longe || !Pedacos.naVista(x, arbPos[o + 1] + 0.7, z, 1.7)) continue;
        if (passada) { copiar4(arbPos, bPos.array, o, n * 4); copiar4(arbDado, bDado.array, o, n * 4); copiar4(arbCor, bCor.array, o, n * 4); } else marca = Math.imul(marca ^ o, 16777619);
        n++;
      }
      if (!passada && marca === V.arbMarca) return;
    }
    V.arbMarca = marca;
    V.arb.geometry.instanceCount = n;
    V.arb.visible = n > 0;
    if (n) { Pedacos.enviar(bPos, faixas[3], n * 4); Pedacos.enviar(bDado, faixas[4], n * 4); Pedacos.enviar(bCor, faixas[5], n * 4); }
  }

  function cortar(camera, q) {
    if (!V.pronto) return;
    var p = Jogador.pos;
    V.foco.value.set(p.x, p.y, p.z);
    // Longe de tudo o que está plantado (começo, teleporte, retomada): planta já o que está em volta.
    if (Math.abs(p.x / CEL - V.celX) > 2 || Math.abs(p.z / CEL - V.celZ) > 2) { centrar(p.x, p.z); plantarAlgum(1e9); }
    cortarCapim(camera, q);
    cortarArbustos(camera, q);
  }

  Pedacos.aoGerar(plantarArbustos);
  Pedacos.aoDescartar(tirarArbustos);

  Sistemas.registrar({
    nome: 'vegetacao', ordem: 43,
    iniciar: iniciar,
    atualizar: function () {
      if (!V.pronto) return;
      var p = Jogador.pos;
      centrar(p.x, p.z);
      if (!(V.faltam > 0) && !refazer.length) return;
      var ms = Folga.pedir('capim', ORC_MS);
      if (!ms) return;
      if (V.faltam > 0) plantarAlgum(ms); else replantarUma();
      Folga.gastar();
    },
  });

  /** Para os testes: contagens e um pé de cada tufo e arbusto plantado. */
  function diagnostico() {
    var tufos = 0, ocupados = 0, brejos = 0, touceiras = 0, i, k, o;
    for (i = 0; i < SLOTS; i++) for (k = 0; k < V.quantos[i]; k++) { o = (i * K + k) * 4; if (dado[o + 3] >= TABOA) { brejos++; continue; } tufos++; if (Mundo.ocupado(pos[o], pos[o + 2], 0.5)) ocupados++; }
    var arbustos = 0, arbOcupados = 0;
    for (i = 0; i < Pedacos.VAGAS; i++) for (k = 0; k < V.arbQuantos[i]; k++) { o = (i * ARB + k) * 4; if (arbDado[o + 3] >= TABOA) { touceiras++; continue; } arbustos++; if (Mundo.ocupado(arbPos[o], arbPos[o + 2], 0.9)) arbOcupados++; }
    return { brejos: brejos, touceiras: touceiras, tufos: tufos, ocupados: ocupados, arbustos: arbustos, arbOcupados: arbOcupados, naTela: V.capim.geometry.instanceCount, arbNaTela: V.arb.geometry.instanceCount, faltam: V.faltam, plantadas: V.plantadas };
  }
  /** Só para testes: replanta tudo (para trocar o que `Mundo.ocupado` responde). */
  function replantar() { V.cheia.fill(0); V.celX = 1e9; V.versao++; V.quantos.fill(0); V.cx.fill(1e6); Palco.desenhar(); }
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.vegetacao = { diagnostico: diagnostico, replantar: replantar,
    /** Cada taboa e aguapé plantados: [coluna do desenho, x, y, z, altura]. */ daAgua: function () { var L = []; for (var i = 0; i < SLOTS; i++) for (var k = 0; k < V.quantos[i]; k++) { var o = (i * K + k) * 4; if (dado[o + 3] >= TABOA) L.push([dado[o + 3], pos[o], pos[o + 1], pos[o + 2], dado[o + 1]]); } return L; },
    /** Quantos tufos há no retângulo. */ em: function (x0, x1, z0, z1) { var n = 0; for (var i = 0; i < SLOTS; i++) for (var k = 0; k < V.quantos[i]; k++) { var o = (i * K + k) * 4; if (pos[o] > x0 && pos[o] < x1 && pos[o + 2] > z0 && pos[o + 2] < z1) n++; } return n; } };

  // Ganchos do testar-ambiente.mjs: o módulo é o último do ambiente, então enxerga todos os outros.
  if (window.__PULSY_TEST__) {
    var W = window.__PULSY_TEST__, ocupadoDeVerdade = null;
    W.ambiente = function () {
      var d = Palco.direcaoSol, sem = [], s = Pedacos.estadoDaSombra();
      Palco.cena.traverse(function (o) { var m = o.material; if (m && (m.isMeshLambertMaterial || (m.isShaderMaterial && m.name !== 'ceu' && m.name.indexOf('efeitos-') !== 0)) && !m.fog && sem.indexOf(m.name) < 0) sem.push(m.name); });
      return { sol: [d.x, d.y, d.z], elevacao: Math.round(Math.asin(d.y) * 180 / Math.PI), antialias: Palco.antialias, sombraReal: Palco.sombraLigada, materiaisSemNevoa: sem, sombrasPendentes: s.pendentes, pontosEscuros: s.escuros };
    };
    /** Marca tudo a leste de `x0` como ocupado (null desfaz) e conta quem nasceu lá. */
    W.ambienteOcupar = function (x0) {
      var p = Jogador.pos, i, k, r = { tufos: 0, leste: 0, arvoresLeste: 0, arbustosLeste: 0 };
      if (x0 !== null) { ocupadoDeVerdade = Mundo.ocupado; Mundo.ocupado = function (x, z, m) { return x > x0 || ocupadoDeVerdade(x, z, m); }; } else if (ocupadoDeVerdade) { Mundo.ocupado = ocupadoDeVerdade; ocupadoDeVerdade = null; }
      Pedacos.refazer(p.x, p.z); replantar();
      if (x0 === null) return r;
      for (i = 0; i < SLOTS; i++) for (k = 0; k < V.quantos[i]; k++) { r.tufos++; if (pos[(i * K + k) * 4] > x0) r.leste++; }
      for (i = 0; i < Pedacos.VAGAS; i++) for (k = 0; k < V.arbQuantos[i]; k++) if (arbPos[(i * ARB + k) * 4] > x0) r.arbustosLeste++;
      Pedacos.lotes.forEach(function (L) { for (i = 0; i < Pedacos.VAGAS; i++) for (k = 0; k < L.quantos[i]; k++) if (L.esfera[(i * L.porVaga + k) * 4] > x0 + 2) r.arvoresLeste++; });
      return r;
    };
    /** Pior giro de 360° contando só o ambiente (chão, céu, árvores, pedras, capim e arbustos). */
    W.ambienteGiro = function () {
      var fora = [], r = { desenhos: 0, triangulos: 0, tufos: 0 }, nossos = Pedacos.lotes.reduce(function (t, L) { return t.concat(L.saidas.map(function (x) { return x.inst; })); }, []).concat([V.capim, V.arb, Mundo.ceu]), i;
      Palco.cena.traverse(function (o) { if ((o.isMesh || o.isPoints || o.isSprite) && o.visible && o.name !== 'chao' && nossos.indexOf(o) < 0 && o.name !== 'agua' && o.name !== 'ar') { fora.push(o); o.visible = false; } });
      var bichos = W.bichos ? W.bichos.malha() : null; if (bichos) bichos.layers.disable(0);      // aqui só o ambiente; os bichos têm teto próprio em testar-bichos
      for (i = 0; i < 24; i++) {
        Jogador.olharPara(i * Math.PI / 12, 0.1);
        for (var f = 0; f < fora.length; f++) fora[f].visible = false; // o olhar pode religar o boneco
        Palco.desenhar();
        var q = Palco.info();
        r.desenhos = Math.max(r.desenhos, q.desenhos); r.triangulos = Math.max(r.triangulos, q.triangulos); r.tufos = Math.max(r.tufos, V.capim.geometry.instanceCount);
      }
      for (i = 0; i < fora.length; i++) fora[i].visible = true;
      if (bichos) bichos.layers.enable(0);
      return r;
    };
    W.sombraReal = function (v) { return Palco.sombra(v); };
    W.passo = function (dt) { Sistemas.atualizar(dt); };
    W.ambienteAndar = function (x, z) { Jogador.posicionar(x, z, Jogador.rumo); };
    /** Cor média de 6 faixas horizontais da tela, lida no mesmo instante do desenho. */
    /** Nível de detalhe e distância à câmera de cada árvore desenhada agora. */
    W.niveis = function () {
      var c = Palco.camera.position, r = [];
      Pedacos.lotes.forEach(function (L) {
        if (L.saidas.length < 2) return;
        L.saidas.forEach(function (s, n) { var m = s.inst.instanceMatrix.array; for (var i = 0; i < s.inst.count; i++) r.push({ nivel: n, dist: Math.hypot(m[i * 16 + 12] - c.x, m[i * 16 + 14] - c.z) }); });
      });
      return r;
    };
    W.lotes = function () { return Pedacos.lotes.map(function (L) { return L.saidas.map(function (s) { return [Malhas.triangulos(s.inst.geometry), s.inst.count]; }); }); };
    W.ambienteCores = function () {
      Palco.desenhar();
      var gl = document.getElementById('jogo').getContext('webgl2'), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4), L = [];
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (var f = 0; f < 6; f++) {
        var c = [0, 0, 0], n = 0, a = Math.floor(h * f / 6) * w, b = Math.floor(h * (f + 1) / 6) * w;
        for (var i = a; i < b; i += 7) { c[0] += px[i * 4]; c[1] += px[i * 4 + 1]; c[2] += px[i * 4 + 2]; n++; }
        L.push(c.map(function (v) { return Math.round(v / n); }));
      }
      return L;
    };
  }

  return { replantar: replantarEm, VENTO_GLSL: VENTO_GLSL, vento: vento, diagnostico: diagnostico, get tufosNaTela() { return V.capim ? V.capim.geometry.instanceCount : 0; } };
})();
