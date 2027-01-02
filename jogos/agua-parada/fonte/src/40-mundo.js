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
  var M = { ceu: null, texSombra: null, texSolo: null, dadosSolo: null, zonaAtual: -1, relogio: 0, aberto: 0 };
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

  // Terreno aplainado das duas cidades: [x0, x1, z0, z1]. Rua de 8 m com fachada colada não aguenta ladeira de 12%.
  var CIDADES = [[70, 710, -170, 410], [385, 880, 410, 900]], ONDA_CIDADE = 0.22;
  function cidade(x, z) {
    var w = 0;
    for (var i = 0; i < 2; i++) { var c = CIDADES[i], d = Math.min(x - c[0], c[1] - x, z - c[2], c[3] - z) / 80; if (d > 0) { d = d > 1 ? 1 : d * d * (3 - 2 * d); if (d > w) w = d; } }
    return w;
  }

  /**
   * Altura do chão em (x, z), em metros, com a calçada das cidades (12 cm acima da rua). Determinística; a serra
   * sobe para o norte (z negativo). `terreno` é a mesma conta sem a calçada: é o que a malha do chão desenha.
   */
  function altura(x, z) { return chao(x, z, false); }
  function terreno(x, z) { return chao(x, z, true); }
  /** O chão em que o mato nasce: igual a `altura`, menos em cima da galeria do túnel, onde é o alto do morro. */
  function topo(x, z) { return chao(x, z, (z < -140 && z > -224 && x > 470 && x < 490) || (z < -650 && x < -600)); }
  function chao(x, z, malha) {
    var ondas = Math.sin(x * 0.011 + fase[0]) * 5.5 + Math.cos(z * 0.013 + fase[1]) * 5.0
      + Math.sin((x + z) * 0.027 + fase[2]) * 2.2 + Math.cos((x - z) * 0.034 + fase[3]) * 1.6
      + Math.sin(x * 0.083 + fase[4]) * Math.cos(z * 0.077 + fase[5]) * 0.7;
    var s = limitar((-z - 180) / 760, 0, 1);
    var serra = s * s * 58 + s * (Math.sin(x * 0.006 + fase[6]) * 9 + Math.cos(x * 0.019 + z * 0.015 + fase[7]) * 5);
    var onda = 1 - plano(x, z) * 0.86, u = onda > ONDA_CIDADE ? cidade(x, z) : 0;
    if (u > 0) onda += (ONDA_CIDADE - onda) * u;
    var y = serra + ondas * (1 + s * 1.3) * onda;
    if (z < -460) y = Serra.bruto(x, z, y); // o vale da represa e o pátio da mina
    // As estradas se preparam na primeira altura pedida e têm de ver o vale SEM o rio: a pista cruza em aterro.
    if (!M.aberto) { M.aberto = 1; if (typeof Estradas !== 'undefined') Estradas.ajustar(x, z, y); M.aberto = 2; }
    if (M.aberto === 2 && typeof Agua !== 'undefined') y = Agua.escavar(x, z, y);
    if (typeof Estradas !== 'undefined') y = Estradas.ajustar(x, z, y, malha); // a estrada aplaina o chão por onde passa
    if (z < -650 && M.aberto === 2) return Serra.relevo(x, z, y, malha);
    return M.aberto === 2 && z < -140 && z > -224 && typeof Tunel !== 'undefined' ? Tunel.relevo(x, z, y, malha) : y; // o Morro do Mirante
  }

  /** Há estrada, água ou construção em (x, z)? Mato, árvore e pedra não nascem ali. `margem` em metros. */
  function ocupado(x, z, margem) {
    if (z < -600 && Serra.ocupa(x, z, margem)) return true;
    if (z < -130 && z > -234 && typeof Tunel !== 'undefined') { if (Tunel.ocupa(x, z, margem)) return true; if (Tunel.doMorro(x, z)) return false; } // a rua ali passa por baixo
    if (typeof Estradas !== 'undefined' && (Estradas.ocupa(x, z, margem) || Estradas.pavimento(x, z, margem))) return true;
    if (typeof Agua !== 'undefined' && Agua.ocupa(x, z, margem)) return true;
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
    return melhor || (z < -430 && z > -960 && x > -760 && x < 60 ? 6 : 0);          // da mina à barragem, tudo é a serra
  }

  /** Altura da superfície da água em (x, z); -Infinity no seco (assim `aguaEm(x, z) > y` serve direto). */
  function aguaEm(x, z) { var n = typeof Agua !== 'undefined' ? Agua.nivel(x, z) : null; return n === null ? -Infinity : n; }
  function normal(x, z, saida) {
    if (z < -870 && Serra.naCrista(x, z)) { saida.x = saida.z = 0; saida.y = 1; return saida; }
    var nx = terreno(x - 1, z) - terreno(x + 1, z); // sem o degrau do meio-fio
    var nz = terreno(x, z - 1) - terreno(x, z + 1);
    var n = Math.sqrt(nx * nx + 4 + nz * nz);
    saida.x = nx / n; saida.y = 2 / n; saida.z = nz / n;
    return saida;
  }

  // ── textura do solo, gerada por código ───────────────────────────────────────────────────
  // Uma só, 512 × 512, que se repete sem costura. Cada canal é um detalhe diferente, todos com média
  // 0,5 (de longe, o mipmap vira neutro) e com a luz do sol já esculpida (a textura é presa ao mundo):
  //   R = fios de capim    G = terra e pedrinhas    B = rocha    A = ruído suave (manchas e nuvens)
  var LADO = 512, MASC = LADO - 1;

  /** Soma `oitavas` de ruído de valor que fecham no ladrilho. `periodo` = células por ladrilho. */
  function ruidoFechado(semente, periodo, oitavas, ganho, cristas) {
    var saida = new Float32Array(LADO * LADO), amp = 1, soma = 0;
    var ix = new Int32Array(LADO), ix2 = new Int32Array(LADO), fx = new Float32Array(LADO);
    for (var o = 0; o < oitavas; o++) {
      var n = periodo << o, rede = new Float32Array(n * n), s = Sorte.de(semente, o, 91), i;
      for (i = 0; i < rede.length; i++) rede[i] = s();
      for (i = 0; i < LADO; i++) { var q = i * n / LADO, b = Math.floor(q), k = q - b; ix[i] = b; ix2[i] = (b + 1) % n; fx[i] = k * k * (3 - 2 * k); }
      for (var y = 0; y < LADO; y++) {
        var l0 = ix[y] * n, l1 = ix2[y] * n, fy = fx[y], base = y * LADO;
        for (var x = 0; x < LADO; x++) {
          var a = rede[l0 + ix[x]], c = rede[l1 + ix[x]];
          a += (rede[l0 + ix2[x]] - a) * fx[x]; c += (rede[l1 + ix2[x]] - c) * fx[x];
          var v = a + (c - a) * fy;
          saida[base + x] += (cristas ? 1 - Math.abs(v * 2 - 1) : v) * amp;
        }
      }
      soma += amp; amp *= ganho;
    }
    for (var j = 0; j < saida.length; j++) saida[j] /= soma;
    return saida;
  }

  /** Leva a lista para média 0,5 e desvio `desvio` e grava no canal. */
  function gravarCanal(dados, canal, v, desvio) {
    var m = 0, d = 0, i, n = v.length;
    for (i = 0; i < n; i++) m += v[i];
    m /= n;
    for (i = 0; i < n; i++) { var e = v[i] - m; d += e * e; }
    var k = desvio / Math.sqrt(d / n);
    for (i = 0; i < n; i++) dados[i * 4 + canal] = limitar((0.5 + (v[i] - m) * k) * 255, 0, 255);
  }

  /** Desenha com `fn(g, x, y)` em posições sorteadas, repetindo nas bordas para fechar o ladrilho. */
  function desenharFechado(semente, quantos, margem, fn) {
    var c = document.createElement('canvas');
    c.width = c.height = LADO;
    var g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#707070'; g.fillRect(0, 0, LADO, LADO);
    for (var i = 0; i < quantos; i++) {
      var s = Sorte.de(semente, i, 5), x = s() * LADO, y = s() * LADO;
      var dx = x < margem ? LADO : x > LADO - margem ? -LADO : 0, dy = y < margem ? LADO : y > LADO - margem ? -LADO : 0;
      var seguinte = Math.floor(s() * 1e9);
      fn(g, x, y, Sorte.de(seguinte, i, 6));
      if (dx) fn(g, x + dx, y, Sorte.de(seguinte, i, 6));
      if (dy) fn(g, x, y + dy, Sorte.de(seguinte, i, 6));
      if (dx && dy) fn(g, x + dx, y + dy, Sorte.de(seguinte, i, 6));
    }
    var px = g.getImageData(0, 0, LADO, LADO).data, v = new Float32Array(LADO * LADO);
    for (var p = 0; p < v.length; p++) v[p] = px[p * 4] / 255;
    return v;
  }
  function cinza(v) { v = Math.round(limitar(v, 0, 255)); return 'rgb(' + v + ',' + v + ',' + v + ')'; }

  function fioDeCapim(g, x, y, s) {
    var a = s() * 6.2832, n = 14 + s() * 26, dx = Math.cos(a) * n, dy = Math.sin(a) * n, curva = (s() - 0.5) * 12, l = 1.1 + s() * 1.7;
    g.lineCap = 'round';
    // sombra do fio, do lado oposto ao sol (o sol vem de -x, +y na textura), e o fio por cima
    g.strokeStyle = 'rgba(20,20,20,0.5)'; g.lineWidth = l + 0.6;
    g.beginPath(); g.moveTo(x + 1.6, y - 1.6); g.quadraticCurveTo(x + dx * 0.5 + curva + 1.6, y + dy * 0.5 - curva - 1.6, x + dx + 1.6, y + dy - 1.6); g.stroke();
    g.strokeStyle = cinza(95 + s() * 130); g.lineWidth = l;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx * 0.5 + curva, y + dy * 0.5 - curva, x + dx, y + dy); g.stroke();
  }
  function pedrinha(g, x, y, s) {
    var r = 1 + Math.pow(s(), 4) * 8, e = 0.6 + s() * 0.4, a = s() * 3.1416, t = 85 + s() * 80;
    g.fillStyle = 'rgba(15,15,15,0.55)'; g.beginPath(); g.ellipse(x + r * 0.45, y - r * 0.45, r * 1.05, r * e, a, 0, 6.2832); g.fill();
    g.fillStyle = cinza(t); g.beginPath(); g.ellipse(x, y, r, r * e, a, 0, 6.2832); g.fill();
    if (r > 2) { g.fillStyle = cinza(t + 45); g.beginPath(); g.ellipse(x - r * 0.25, y + r * 0.25, r * 0.6, r * e * 0.5, a, 0, 6.2832); g.fill(); }
  }

  function texturaDoSolo() {
    var dados = new Uint8Array(LADO * LADO * 4), i, x, y, v;
    gravarCanal(dados, 3, ruidoFechado(31, 4, 5, 0.52, false), 0.17);
    var capim = desenharFechado(32, 5200, 44, fioDeCapim), manchas = ruidoFechado(33, 6, 3, 0.6, false);
    for (i = 0; i < capim.length; i++) capim[i] += (manchas[i] - 0.5) * 0.35;
    gravarCanal(dados, 0, capim, 0.17);
    var grao = ruidoFechado(34, 24, 5, 0.75, false), seixo = desenharFechado(35, 900, 12, pedrinha);
    v = new Float32Array(LADO * LADO);
    // relevo iluminado de sudoeste: a encosta que desce na direção do sol fica clara
    for (y = 0; y < LADO; y++) for (x = 0; x < LADO; x++) {
      i = y * LADO + x;
      v[i] = (grao[i] - grao[((y + 2) & MASC) * LADO + ((x - 2) & MASC)]) * 1.3 + (seixo[i] - 0.44) * 0.9 + (grao[i] - 0.5) * 0.5;
    }
    gravarCanal(dados, 1, v, 0.15);
    var pedra = ruidoFechado(36, 5, 6, 0.55, true);
    for (y = 0; y < LADO; y++) for (x = 0; x < LADO; x++) {
      i = y * LADO + x;
      v[i] = (pedra[i] - pedra[((y + 3) & MASC) * LADO + ((x - 3) & MASC)]) * 1.6 + (pedra[i] - 0.5) * 0.45;
    }
    gravarCanal(dados, 2, v, 0.17);
    M.dadosSolo = dados;
    var tex = new THREE.DataTexture(dados, LADO, LADO, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true; tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  /** O canal A da textura do solo lido na CPU (0..1), igual ao que o shader vê: (u, v) em ladrilhos. */
  function ruido(u, v) {
    var d = M.dadosSolo;
    if (!d) return 0.5;
    var x = u * LADO - 0.5, y = v * LADO - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    var a = (y0 & MASC) * LADO, b = ((y0 + 1) & MASC) * LADO, c = x0 & MASC, e = (x0 + 1) & MASC;
    var p = d[(a + c) * 4 + 3], q = d[(b + c) * 4 + 3];
    p += (d[(a + e) * 4 + 3] - p) * fx; q += (d[(b + e) * 4 + 3] - q) * fx;
    return (p + (q - p) * fy) / 255;
  }

  // ── céu ──────────────────────────────────────────────────────────────────────────────────
  // Uma caixa em volta da câmera, desenhada por ÚLTIMO entre os opacos e no fundo do z: só gasta o
  // shader onde o céu aparece mesmo. A base é a MESMA função da névoa: o longe entra nele sem costura.
  function ceu() {
    var m = new THREE.ShaderMaterial({
      name: 'ceu', side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      uniforms: Palco.uniformes({ ruido: { value: M.texSolo }, ceuDados: Palco.ceuDados }),
      vertexShader: [
        'varying vec3 vDir;',
        'void main() {',
        '  vDir = position;',
        '  vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 );',
        '  gl_Position = p.xyww;',
        '}'].join('\n'),
      fragmentShader: [
        'uniform sampler2D ruido;', 'uniform float tempo;', 'uniform vec4 ceuDados[ 7 ];', 'uniform vec4 clima[ 9 ];', 'varying vec3 vDir;', Palco.NEVOA_GLSL,
        'float r( vec2 p ) { return textureLod( ruido, p, 0.0 ).a; }',
        'void main() {',
        '  vec3 d = normalize( vDir );',
        '  float alt = d.y;',
        '  vec3 s = nevoa[ 0 ];',
        '  vec3 c = ceuCor( vec3( d.x, max( alt, 0.0 ), d.z ) );',
        '  float sol = max( dot( d, s ), 0.0 ), nuvem = 0.0, fechado = ceuDados[ 1 ].w;',
        //   a Serra do Corisco no horizonte: alta ao norte, baixa nos lados, some ao sul (e a emenda do ângulo com ela).
        //   Vem primeiro: atrás dela não há estrela nem nuvem para calcular, e acima do teto dela (a1, a2 e a3 em 1) não há serra
        '  float m1 = 0.0, m2 = 0.0, h1 = 1.0, h2 = 1.0, cova = 0.0, peso = smoothstep( 0.08, 0.95, 0.5 - 0.5 * d.z / max( length( d.xz ), 0.001 ) );',
        '  if ( peso > 0.06 && alt < peso * 0.312 + 0.0057 ) {',
        '    float az = atan( d.x, -d.z );',
        '    float a1 = r( vec2( az * 0.16 + 0.1, 0.23 ) ), a2 = r( vec2( az * 0.62, 0.71 ) ) + 0.35 * r( vec2( az * 2.3, 0.35 ) ), a3 = r( vec2( az * 0.23 + 0.6, 0.47 ) );',
        '    h1 = peso * ( 0.02 + 0.19 * a1 + 0.075 * a2 ) + 0.004;',
        '    h2 = peso * ( 0.0 + 0.12 * a3 + 0.035 * a2 + 0.012 * r( vec2( az * 7.0, 0.9 ) ) ) + 0.004;',
        '    float w = 0.0016, existe = smoothstep( 0.06, 0.4, peso );', // sem isto sobra um risco no horizonte sul
        '    m1 = smoothstep( h1 + w, h1 - w, alt ) * existe; m2 = smoothstep( h2 + w, h2 - w, alt ) * existe;',
        '    cova = r( vec2( az * 1.3, alt * 3.0 ) );', // encostas e vales na silhueta
        '  }',
        '  float livre = 1.0 - max( m1, m2 );',
        '  if ( ceuDados[ 0 ].w * ( 1.0 - 0.96 * fechado ) > 0.01 && alt > 0.0 && livre > 0.0 ) {', // estrelas: uma por casa de uma malha no teto, poucas e desiguais
        '    vec2 q = d.xz / ( 0.35 + alt ) * 34.0, casa = floor( q ), k = fract( sin( vec2( dot( casa, vec2( 127.1, 311.7 ) ), dot( casa, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 );',
        '    float brilha = fract( k.x * 57.0 + k.y * 13.0 ), raio = 0.05 + 0.085 * brilha * brilha * brilha;',
        '    float ponto = smoothstep( raio, raio * 0.25, length( fract( q ) - 0.2 - 0.6 * k ) ) * step( 0.56, k.x );',
        '    float via = r( d.xz * 0.21 + 0.4 ) * ( 1.0 - smoothstep( 0.0, 0.34, abs( dot( d, normalize( vec3( 0.55, 0.42, -0.72 ) ) ) ) ) );', // e um rastro leitoso
        '    c += ( vec3( 0.78, 0.86, 1.0 ) * ponto * ( 0.25 + 0.75 * brilha ) * ( 0.8 + 0.2 * sin( tempo * ( 1.5 + 3.0 * k.y ) + k.x * 40.0 ) ) + vec3( 0.075, 0.09, 0.13 ) * smoothstep( 0.3, 0.8, via ) ) * ceuDados[ 0 ].w * smoothstep( 0.04, 0.3, alt );',
        '  }',
        '  if ( alt > 0.015 && livre > 0.0 ) {',
        //   duas camadas de ruído num teto plano; a terceira leitura, um passo na direção do sol, dá o volume
        '    vec2 uv = d.xz / ( alt + 0.2 ) * 0.085;',
        '    vec2 v = vec2( 0.0011, -0.0006 ) * tempo;',
        '    float fino = r( uv * 3.1 - v * 1.7 + 0.37 );',
        '    float n = r( uv + v ) * 0.62 + fino * 0.27 + r( uv * 9.7 + v * 2.0 + 0.11 ) * 0.11;',
        '    nuvem = smoothstep( 0.42 - 0.34 * fechado, 0.68 - 0.26 * fechado, n ) * smoothstep( 0.03, 0.24, alt );',
        '    if ( nuvem > 0.0 ) {',
        '    float n2 = r( uv + v + normalize( s.xz ) * 0.03 ) * 0.62 + fino * 0.27 + 0.055;',
        '    float claro = clamp( 0.42 + ( n - n2 ) * 2.6, 0.0, 1.0 );',
        '    vec3 cn = mix( ceuDados[ 0 ].rgb, ceuDados[ 1 ].rgb, claro );',
        '    if ( sol > 0.3 ) cn += nevoa[ 4 ] * pow( sol, 7.0 ) * ( 0.32 - 0.2 * nuvem );',
        '    if ( ceuDados[ 2 ].w > 0.004 ) cn += ceuDados[ 2 ].w * vec3( 0.16, 0.2, 0.27 ) * pow( max( dot( d, ceuDados[ 4 ].xyz ), 0.0 ), 24.0 ) * ( 1.0 - 0.5 * nuvem );', // a lua acende a beira da nuvem
        '    if ( clima[ 8 ].z > 0.002 ) cn += clima[ 8 ].z * vec3( 0.5, 0.55, 0.66 ) * ( 0.25 + claro ) * ( 0.35 + 0.65 * pow( max( dot( d.xz, vec2( sin( ceuDados[ 5 ].x ), -cos( ceuDados[ 5 ].x ) ) ), 0.0 ), 3.0 ) );', // relâmpago dentro dela
        '    c = mix( c, cn, nuvem * mix( 0.82, 0.96, fechado ) ); }',
        '  }',
        '  if ( livre < 1.0 ) {',
        '    vec3 base = nevoaCor( d );',
        '    float frio = 1.0 - 0.75 * smoothstep( 0.0, 0.9, dot( d.xz, s.xz ) * 1.15 );', // do lado do sol a serra não fica azul
        '    c = mix( c, mix( base, ceuDados[ 2 ].rgb, 0.75 * smoothstep( 0.15, 0.9, alt / h1 ) * ( 0.8 + 0.4 * cova ) * frio ), m1 );',
        '    c = mix( c, mix( base, ceuDados[ 3 ].rgb, 0.5 * smoothstep( 0.45, 1.0, alt / h2 ) * ( 0.8 + 0.4 * cova ) * frio ), m2 );',
        '  }',
        '  float disco = smoothstep( 0.99925, 0.99955, sol ) * ( 1.0 - nuvem * 0.75 ) * livre * ceuDados[ 3 ].w;',
        '  if ( ceuDados[ 3 ].w > 0.004 && sol > 0.96 ) c += ceuDados[ 6 ].rgb * pow( sol, 260.0 ) * 0.16 * livre * ceuDados[ 3 ].w;',
        '  if ( ceuDados[ 2 ].w > 0.01 ) {', // lua quase cheia: mares, borda macia e dois halos
        '    vec3 L = ceuDados[ 4 ].xyz; float m = max( dot( d, L ), 0.0 ), pano = livre * ( 1.0 - nuvem * 0.8 ) * ceuDados[ 2 ].w;',
        '    vec3 e = normalize( cross( L, vec3( 0.0, 1.0, 0.0 ) ) ), o = cross( e, L ); vec2 p = vec2( dot( d, e ), dot( d, o ) ) / 0.031;',
        '    float cheia = smoothstep( 1.0, 0.93, length( p ) ) * step( 0.5, m ), sombra = smoothstep( -0.15, 0.55, length( p - vec2( 1.05, 0.5 ) ) - 0.62 );',
        '    float mar = r( p * 0.034 + 0.31 ) * 0.7 + r( p * 0.11 + 0.7 ) * 0.3;',
        '    c += vec3( 0.42, 0.52, 0.7 ) * ( pow( m, 900.0 ) * 0.34 + pow( m, 90.0 ) * 0.17 + pow( m, 14.0 ) * 0.07 ) * pano;',
        '    c = mix( c, vec3( 0.93, 0.95, 0.93 ) * mix( 0.7, 1.02, smoothstep( 0.36, 0.6, mar ) ) * ( 0.25 + 0.75 * sombra ), cheia * pano );',
        '  }',
        '  if ( ceuDados[ 5 ].z > 0.01 && alt < 0.42 ) {', // o raio: uma linha quebrada da nuvem ao chão
        '    float za = atan( d.x, -d.z ) - ceuDados[ 5 ].x; za -= 6.2832 * floor( za / 6.2832 + 0.5 );',
        '    float tr = ( r( vec2( alt * 0.9, ceuDados[ 5 ].y ) ) - 0.5 ) * 0.34 + ( r( vec2( alt * 5.0, ceuDados[ 5 ].y + 0.3 ) ) - 0.5 ) * 0.07;',
        '    float fio = abs( za - tr ), galho = abs( za - tr - ( 0.3 - alt ) * 0.6 * step( alt, 0.3 ) * step( 0.12, alt ) - ( r( vec2( alt * 4.0, ceuDados[ 5 ].y + 0.6 ) ) - 0.5 ) * 0.06 * step( alt, 0.3 ) );',
        '    c += vec3( 0.85, 0.9, 1.0 ) * ceuDados[ 5 ].z * livre * ( smoothstep( 0.0045, 0.0008, fio ) + 0.35 * smoothstep( 0.06, 0.0, fio ) * smoothstep( 0.06, 0.0, fio ) + step( 0.12, alt ) * step( alt, 0.3 ) * 0.6 * smoothstep( 0.003, 0.0006, galho ) );',
        '  }',
        '  c = mix( min( c, vec3( 1.0 ) ), min( ceuDados[ 6 ].rgb * vec3( 1.0, 1.152, 1.55 ), vec3( 1.0 ) ), disco );',
        //   grão de 1 nível: sem ele o degradê faz faixas
        '  c += ( fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5 ) / 128.0;',
        '  gl_FragColor = vec4( c, 1.0 );',
        '}'].join('\n'),
    });
    var malha = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), m);
    malha.name = 'ceu';
    malha.renderOrder = 1000;
    malha.frustumCulled = false;
    malha.matrixAutoUpdate = false;
    return malha;
  }

  function texturaSombra() {
    var c = document.createElement('canvas');
    c.width = c.height = 64;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    grad.addColorStop(0, 'rgba(10,12,16,0.62)');
    grad.addColorStop(0.45, 'rgba(10,12,16,0.34)');
    grad.addColorStop(1, 'rgba(10,12,16,0)');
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
      M.texSolo = texturaDoSolo();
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
    semente: SEMENTE, METADE: METADE, altura: altura, terreno: terreno, topo: topo, aguaEm: aguaEm, ocupado: ocupado, zona: zona, normal: normal, plano: plano, criarSombra: criarSombra,
    nomeZona: function (id) { var n = t('zonas'); return n[id] || n[0]; },
    /** Quanto o chão é de cidade em (x, z): 1 entre os prédios, 0 no pasto. */
    urbano: function (x, z) { return typeof Estradas !== 'undefined' ? Estradas.miolo(x, z) : 0; },
    /** Textura do solo (R capim, G terra, B rocha, A ruído) e a leitura do ruído na CPU. */
    get texSolo() { return M.texSolo; }, ruido: ruido, get ceu() { return M.ceu; },
  };
})();
