// Pedaços: o mundo aparece em quadrados de 64 m em volta do jogador (raio 2 = 5 × 5 pedaços).
// Cada pedaço é UMA malha de terreno (célula de 4 m). A mistura de grama, palha, terra e rocha é feita
// no shader, com a textura gerada em 40-mundo. Árvores e pedras saem de lotes globais de instâncias
// (um desenho por variação de `Malhas.objeto`), cortados pela câmera a cada quadro: só vai para a GPU
// o que está na tela.
// A sombra do sol no chão é PINTADA uma vez por pedaço num mapa que dá a volta no mundo (veja
// "sombra pintada"): custa uma leitura de textura por ponto do chão e nenhuma chamada a mais.
// A geração é fatiada: no máximo 3 ms por quadro e um pedaço por vez; o descarte libera a geometria.
var Pedacos = (function () {
  var TAM = 64, CEL = 4, N = 16, V = N + 1, G = N + 3, RAIO = 2, ORC_MS = 3;
  var LADO = 2 * RAIO + 1, VAGAS = LADO * LADO, ARV = 13, PED = 9;
  var P = {
    ativos: Object.create(null), lista: [], fila: [], filaI: 0, centroX: 1e9, centroZ: 1e9, gerados: 0, descartados: 0,
    material: null, arvores: [], pedras: [], tronco: null, pronto: false, gerando: false, gx: 0, gz: 0, linha: 0,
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
  var tmpE = new THREE.Euler();

  function chave(cx, cz) { return (cx + 512) * 1024 + (cz + 512); }
  function dentroDoMapa(cx, cz) { return cx >= -16 && cx < 16 && cz >= -16 && cz < 16; }
  // Vaga fixa do pedaço: a grade 5 × 5 dá a volta no mundo, e nunca há dois pedaços vivos na mesma.
  function volta(c) { return ((c % LADO) + LADO) % LADO; }
  function vagaDe(cx, cz) { return volta(cz) * LADO + volta(cx); }
  function avisar(e) { if (window.console && console.warn) console.warn('[pedaco]', e && e.message ? e.message : e); }

  // ── o que é o chão em cada ponto ─────────────────────────────────────────────────────────
  // As mesmas contas existem duas vezes: aqui (para o capim nascer na grama e com a cor certa) e no
  // shader logo abaixo. Mudou uma, mude a outra.
  var CORES = { grama: 0x67703f, palha: 0x8f855c, terra: 0x73644f, rocha: 0x827f76, batida: 0x85765f, cimento: 0x8e897b, caco: 0x865c48 };
  var LIN = {};
  (function () { for (var k in CORES) { var c = new THREE.Color(CORES[k]); LIN[k] = [c.r, c.g, c.b]; } })();
  var solo = { cidade: 0, terra: 0, rocha: 0, palha: 0, tr: 1, tg: 1, tb: 1, r: 0, g: 0, b: 0 };

  function degrau(a, b, v) { v = limitar((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }

  /** Tendências de baixa frequência (vão no vértice): rocha, terra, palha e o tom da região. */
  function tendencia(x, z, y, inclinacao, o) {
    var pl = Mundo.plano(x, z), zn = pl > 0 ? Mundo.zona(x, z) : 0, cidade = zn === 3 || zn === 4 || zn === 5 ? pl : 0;
    var serra = limitar((y - 16) / 40, 0, 1);
    o.rocha = limitar((inclinacao - 0.3) * 2.6 + (serra - 0.45) * 0.55, -0.5, 1);
    o.terra = cidade * 0.16 + pl * 0.03 + limitar(inclinacao - 0.22, 0, 0.5) * 0.35;
    o.palha = pl * 0.05 - serra * 0.12;
    if (typeof Agua !== 'undefined') { var la = Agua.lama(x, z); o.terra += la * 0.5; o.palha -= la * 0.2; o.rocha -= la * 0.4; } // barranco de barro
    if (z < -880 && y < Serra.LAGO) { var fu = limitar((Serra.LAGO - y) / 1.1, 0, 1); o.terra += fu * 0.75; o.palha -= fu * 0.2; o.rocha -= fu * 0.5; }   // o fundo da represa é só lama
    var pis = batido(x, z); if (pis) { o.terra += pis * 0.62; o.palha += pis * 0.1; }
    o.cidade = pl > 0 || x > 0 ? Mundo.urbano(x, z) : 0;
    cidade *= 1 - o.cidade * 0.75;
    // cidade puxa para o cinza, a serra esfria
    o.tr = 1 - cidade * 0.14 - serra * 0.2; o.tg = 1 - cidade * 0.1 - serra * 0.1; o.tb = 1 + cidade * 0.16 + serra * 0.16;
  }

  // Acampamento (mapa.batido): onde o Exército e a fila pisaram por meses o capim não voltou. 0 a 1, com a borda larga.
  var BATIDO = null;
  function batido(x, z) {
    if (x < 380 || x > 900 || z > -220 || z < -680) return 0;
    if (!BATIDO) BATIDO = (typeof Estradas !== 'undefined' && Estradas.mapa().batido) || [];
    for (var i = 0, m = 0; i < BATIDO.length && m < 1; i++) { var q = BATIDO[i], dx = Math.abs(x - q[0]) - q[2], dz = Math.abs(z - q[1]) - q[3], d = Math.max(dx, dz); if (d < 6) m = Math.max(m, limitar((6 - d) / 9, 0, 1)); }
    return m;
  }

  /** O chão em (x, z), para quem planta: pesos de terra e rocha e a cor (linear) da grama dali. */
  function chaoEm(x, z, y, inclinacao) {
    var o = solo, rx = 0.8 * x + 0.6 * z, rz = -0.6 * x + 0.8 * z;
    tendencia(x, z, y, inclinacao, o);
    var m = Mundo.ruido(x * 0.0103, z * 0.0103) * 0.6 + Mundo.ruido(rx * 0.037, rz * 0.037) * 0.4;
    var d = Mundo.ruido(rx * 0.093, rz * 0.093) - 0.5;
    var p = degrau(0.40, 0.66, m + o.palha + d * 0.25);
    o.terra = degrau(0.66, 0.80, m + o.terra + d * 0.6);
    o.rocha = degrau(0.25, 0.6, o.rocha + d * 0.5);
    o.r = (LIN.grama[0] + (LIN.palha[0] - LIN.grama[0]) * p) * o.tr;
    o.g = (LIN.grama[1] + (LIN.palha[1] - LIN.grama[1]) * p) * o.tg;
    o.b = (LIN.grama[2] + (LIN.palha[2] - LIN.grama[2]) * p) * o.tb;
    o.palha = p;
    if (o.cidade > 0.003) { // terra batida, cimento e entulho entre os prédios: o mato fica em tufos
      var ur = degrau(0.3, 0.62, o.cidade + (m - 0.5) * 0.9 + d * 0.5), mato = degrau(0.5, 0.64, Mundo.ruido(rx * 0.047 + 0.3, rz * 0.047 + 0.6) * 0.62 + Mundo.ruido(rx * 0.093, rz * 0.093) * 0.38);
      o.cidade = ur; o.terra = Math.max(o.terra * (1 - ur), ur * (1 - mato));
    }
    // Terreno de base: chão pisado (capim ralo, nenhum arbusto); debaixo das peças não nasce nada.
    var ob = typeof Base !== 'undefined' ? Base.terra(x, z) : 0;
    if (ob) o.rocha = ob > 1 ? 1 : Math.max(o.rocha, 0.64);
    return o;
  }

  function v3(c) { return 'vec3( ' + c[0].toFixed(4) + ', ' + c[1].toFixed(4) + ', ' + c[2].toFixed(4) + ' )'; }

  var LUZ_COM_SOMBRA = [
    '#include <lights_fragment_end>',
    'vec2 som = texture2D( texSombra, vXZ * ' + (1 / (TAM * LADO)).toFixed(8) + ' ).rg;',
    // a sombra pintada é a do sol da tarde (e da lua): de manhã cedo, com a luz do outro lado, ela não vale
    'reflectedLight.directDiffuse = ( reflectedLight.directDiffuse - dePerto ) * ( 1.0 - som.r * 0.94 * clima[ 8 ].x ) * ( 1.0 - som.g * 0.25 ) * ( 1.0 - 0.26 * clima[ 0 ].x ) + dePerto;',
    'reflectedLight.indirectDiffuse *= ( 1.0 - som.g * 0.55 ) * ( 1.0 - 0.26 * clima[ 0 ].x );',
  ].join('\n');
  // Mancha larga e ondinha leem a textura do solo pela leitura simples, no nível que a área do ponto pede (9: ela tem 512 de lado).
  // A anisotrópica, com o chão de lado, só nelas custava 1/5 do quadro na tempestade.
  var NIVEL = 'vec2 gx = dFdx( vXZ ), gy = dFdy( vXZ ); float nivel = 0.5 * log2( max( abs( gx.x * gy.y - gx.y * gy.x ), 1e-9 ) ) + 9.0;';
  // Chão molhado: escurece (acima) e devolve o céu, mais nas depressões e quanto mais de lado se olha. É a mesma
  // conta da água de 47, sem o fundo: o céu é a própria função da névoa.
  var MOLHADO = [
    'if ( clima[ 0 ].x > 0.004 ) {',
    '  vec3 dm = vNevoa / max( length( vNevoa ), 0.001 );',
    '  float cova = textureLod( texSolo, vXZ * 0.031, nivel - 5.01 ).a * 0.65 + textureLod( texSolo, vXZ * 0.17, nivel - 2.56 ).a * 0.35;',
    '  vec2 tr = textureLod( texSolo, vXZ * 0.63 + vec2( 0.0, tempo * 0.11 * clima[ 8 ].y ), nivel - 0.67 ).rg - 0.5;',
    '  float Fm = 1.0 - clamp( -dm.y, 0.0, 1.0 ); Fm *= Fm;',
    '  float poca = smoothstep( 0.62 - 0.2 * clima[ 0 ].x, 0.72 - 0.14 * clima[ 0 ].x, cova );',
    '  vec3 rm = normalize( vec3( dm.x + tr.x * 0.16, max( -dm.y, 0.0 ) + 0.03 + abs( tr.y ) * 0.12, dm.z + tr.y * 0.16 ) );',
    '  float km = clima[ 0 ].x * ( BRILHO_SECO + poca * BRILHO_POCA ) * ( 0.12 + 0.88 * Fm );',
    '  gl_FragColor.rgb = mix( gl_FragColor.rgb, nevoaCor( rm ) * 0.95, km );',
    '}', '#include <fog_fragment>'].join('\n');
  function molhar(texto, seco, poca) { return texto.replace('#include <fog_fragment>', MOLHADO.replace('BRILHO_SECO', seco).replace('BRILHO_POCA', poca)); }

  /**
   * Faz um material Lambert PRÓPRIO de coisa deitada no chão (asfalto, calçada, poça) receber a sombra
   * pintada. Não use nos materiais de Malhas: parede e copa ficariam na sombra que elas mesmas fazem.
   * Chame antes do primeiro desenho do material.
   */
  function receberSombra(material) {
    material.onBeforeCompile = function (sh) {
      sh.uniforms.texSombra = { value: S.tex }; sh.uniforms.texSolo = { value: Mundo.texSolo }; sh.uniforms.tempo = U.tempo;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vXZ;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvXZ = ( modelMatrix * vec4( position, 1.0 ) ).xz;');
      sh.fragmentShader = molhar(sh.fragmentShader, '0.52', '0.4').replace('#include <common>', '#include <common>\nuniform sampler2D texSombra;\nuniform sampler2D texSolo;\nuniform float tempo;\nvarying vec2 vXZ;')
        .replace('#include <map_fragment>', NIVEL + '\n#include <map_fragment>').replace('#include <lights_fragment_end>', LUZ_COM_SOMBRA);
    };
    material.customProgramCacheKey = function () { return 'recebe-sombra-3'; };
    return material;
  }

  // Chão de verdade (31, `Materiais`; só no pacote): fio por fio do mato e torrão por torrão da terra. UMA leitura por ponto: primeiro se
  // decide de que é (`mT`), depois se lê, e a altura lida esfiapa a divisa. A luz do relevo já vem pintada na cor. Com mato e terra lidos
  // juntos e relevo, o S10+ ia de 60 a 53 quadros de carro na tempestade. O grão fino (`d1`) e a pedra só se leem onde aparecem.
  var CHAO_DE_VERDADE = [
    // pedra: a mesma leitura única, também de cima (a encosta mais íngreme tem uns 45 graus: estica pouco, e não há emenda)
    'bool mR = pRocha > 0.5; vec2 uR = vXZ * 0.25, uT = vXZ / 2.4; vec4 mA;',
    'float mP = vSolo.w > 0.003 ? mix( pTerra, 1.0 - mato, ur ) : pTerra; bool mT = mP > 0.5; if ( mR ) mA = texture( matCor, vec3( uR, 8.0 ) ); else mA = texture( matCor, vec3( uT, mT ? 5.0 : 6.0 ) );',
    'pRocha = smoothstep( 0.35, 0.65, pRocha + ( mR ? mA.a - 0.5 : 0.5 - mA.a ) * 1.2 * pRocha * ( 1.0 - pRocha ) );',
    'pTerra = smoothstep( 0.3, 0.7, pTerra + ( mT ? mA.a - 0.5 : 0.5 - mA.a ) * 1.6 * pTerra * ( 1.0 - pTerra ) );'].join('\n');
  var D1 = 'vec4 d1 = texture2D( texSolo, vXZ * 0.41 );';
  function chaoDeVerdade(sh) {
    function por(a, b) { if (sh.fragmentShader.indexOf(a) < 0) throw new Error('chão: trecho não achado'); sh.fragmentShader = sh.fragmentShader.replace(a, function () { return b; }); }
    Materiais.ligar(sh); por('/*VERDADE*/', CHAO_DE_VERDADE);
    por(D1, 'vec4 d1 = vec4( 0.5 ); vec2 dx1 = dFdx( vXZ ) * 0.41, dy1 = dFdy( vXZ ) * 0.41; if ( vSolo.w > 0.003 ) d1 = textureGrad( texSolo, vXZ * 0.41, dx1, dy1 );');
    por('float r1 = texture2D( texSolo, rp * 0.21 ).b, r2 = texture2D( texSolo, rp * vec2( 0.05, 0.13 ) + 0.4 ).a;',
      'float r1 = 0.5, r2 = 0.5; vec2 rx = dFdx( rp ), ry = dFdy( rp ); if ( pRocha > 0.004 ) { r2 = textureGrad( texSolo, rp * vec2( 0.05, 0.13 ) + 0.4, rx * vec2( 0.05, 0.13 ), ry * vec2( 0.05, 0.13 ) ).a; }');
    por('/*MATO*/( 0.28 + 0.98 * d1.r + 0.46 * d2.r )', 'mA.rgb * 4.67 * ( 0.77 + 0.46 * d2.r )');
    por('/*TERRA*/( 0.30 + 1.0 * d1.g + 0.40 * d2.g )', 'mA.rgb * 4.67 * ( 0.8 + 0.40 * d2.g )');
    por('( 0.34 + 0.62 * r1 + 0.34 * d2.b ) * ( 0.72 + 0.56 * r2 )', 'mA.rgb * 4.67 * ( 0.66 + 0.34 * d2.b ) * ( 0.72 + 0.56 * r2 )');
    por('/*BATIDA*/( 0.40 + 0.74 * d1.g + 0.40 * d2.g )', 'mA.rgb * 4.67 * ( 0.77 + 0.40 * d2.g )');
  }

  var U = Palco.uniformes(null);
  function materialDoChao() {
    var m = new THREE.MeshLambertMaterial({ vertexColors: true });
    m.name = 'chao';
    m.onBeforeCompile = function (sh) {
      sh.uniforms.texSolo = { value: Mundo.texSolo };
      sh.uniforms.texSombra = { value: S.tex }; sh.uniforms.texTampa = { value: S.tampa }; sh.uniforms.tempo = U.tempo;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 solo;\nvarying vec4 vSolo;\nvarying vec2 vXZ;\nvarying float vAlt;\nvarying float vTapado;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTapado = step( 1.5, solo.w );\nvSolo = vec4( solo.xyz, solo.w - 2.0 * vTapado );\nvXZ = position.xz;\nvAlt = position.y;');
      sh.fragmentShader = molhar(sh.fragmentShader, '0.12', '0.5')
        .replace('#include <common>', '#include <common>\nuniform float tempo;\nuniform sampler2D texSolo;\nuniform sampler2D texSombra;\nuniform sampler2D texTampa;\nvarying vec4 vSolo;\nvarying vec2 vXZ;\nvarying float vAlt;\nvarying float vTapado;')
        // debaixo do piso da cidade ninguém vê a terra: só a profundidade interessa (44-estradas marca os cantos)
        .replace('void main() {', [
          'void main() {', ' if ( vTapado > 0.999 || texture2D( texTampa, vXZ * ' + (1 / (TAM * LADO)).toFixed(8) + ' ).r > 0.998 ) {',
          '  gl_FragColor = vec4( pow( ' + v3(LIN.batida) + ' * min( clima[ 1 ].rgb * 0.8, vec3( 1.6 ) ), vec3( 0.4545 ) ), 1.0 );', // na quina do piso, ao longe, escapa um fio de um ponto: cor média e névoa
          '  if ( dot( vNevoa, vNevoa ) > 150.0 ) {', '#include <fog_fragment>', '  }',
          '  return;', ' }'].join('\n'))
        .replace('#include <color_fragment>', [
          // duas escalas de detalhe (2,4 m aos pés e 10,7 m, girada) e duas de manchas (97 m e 27 m)
          'vec2 xr = vec2( 0.8 * vXZ.x + 0.6 * vXZ.y, -0.6 * vXZ.x + 0.8 * vXZ.y );',
          D1,
          'vec4 d2 = texture2D( texSolo, xr * 0.093 );',
          NIVEL, 'float man = textureLod( texSolo, vXZ * 0.0103, nivel - 6.6 ).a * 0.6 + textureLod( texSolo, xr * 0.037, nivel - 4.76 ).a * 0.4;',
          'float mei = d2.a - 0.5;',
          'float pPalha = smoothstep( 0.40, 0.66, man + vSolo.z + mei * 0.25 );',
          'float pTerra = smoothstep( 0.66, 0.80, man + vSolo.y + mei * 0.6 + ( d1.g - d1.r ) * 0.22 );',
          'float pRocha = smoothstep( 0.25, 0.60, vSolo.x + mei * 0.5 + ( d1.b - 0.5 ) * 0.25 );',
          'vec4 d3 = vec4( 0.5 ); float ur = 0.0, mato = 0.0;',
          'if ( vSolo.w > 0.003 ) {',
          '  d3 = texture2D( texSolo, xr * 0.047 + vec2( 0.3, 0.6 ) );',
          '  ur = smoothstep( 0.3, 0.62, vSolo.w + ( man - 0.5 ) * 0.9 + mei * 0.5 + ( d1.g - 0.5 ) * 0.2 );',
          '  mato = smoothstep( 0.5, 0.64, d3.a * 0.62 + d2.a * 0.38 + ( d1.r - 0.5 ) * 0.16 );',
          '}',
          '/*VERDADE*/',
          'vec3 gr = mix( ' + v3(LIN.grama) + ', ' + v3(LIN.palha) + ', pPalha ) * /*MATO*/( 0.28 + 0.98 * d1.r + 0.46 * d2.r );',
          'vec3 te = ' + v3(LIN.terra) + ' * /*TERRA*/( 0.30 + 1.0 * d1.g + 0.40 * d2.g );',
          'vec2 rp = vec2( ( vXZ.x + vXZ.y ) * 0.72, vAlt * 1.15 );',   // no barranco, a pedra se lê de lado: camadas deitadas
          'float r1 = texture2D( texSolo, rp * 0.21 ).b, r2 = texture2D( texSolo, rp * vec2( 0.05, 0.13 ) + 0.4 ).a;',
          'vec3 ro = ' + v3(LIN.rocha) + ' * ( 0.34 + 0.62 * r1 + 0.34 * d2.b ) * ( 0.72 + 0.56 * r2 ) * ( 0.86 + 0.14 * smoothstep( 0.35, 0.65, fract( vAlt * 0.55 + r2 * 1.6 ) ) );',
          'vec3 chao = mix( mix( gr, te, pTerra ), ro, pRocha );',
          // cidade: terra batida, laje de cimento velha com a beira quebrada, entulho moído; o capim só em manchas
          'if ( vSolo.w > 0.003 ) {',
          '  vec3 ba = ' + v3(LIN.batida) + ' * /*BATIDA*/( 0.40 + 0.74 * d1.g + 0.40 * d2.g ) * ( 0.74 + 0.52 * d3.a );',
          '  float q = texture2D( texSolo, vXZ * 0.0231 + 0.17 ).a + ( d2.a - 0.5 ) * 0.2;',
          '  float en = smoothstep( 0.50, 0.64, 1.0 - q );',                                   // entulho moído: brita e, aqui e ali, caco de tijolo
          '  ba = mix( ba, mix( ' + v3(LIN.cimento) + ' * 0.85, ' + v3(LIN.caco) + ', smoothstep( 0.5, 0.62, d1.a * 0.6 + d3.a * 0.4 ) ) * ( 0.35 + 1.1 * d1.g ), en * smoothstep( 0.52, 0.72, d1.g + ( d2.g - 0.5 ) * 0.3 ) * 0.8 );',
          //   restos de piso: placas de 2,5 m alinhadas com as ruas, juntas onde havia casa, soltas em volta, com a beira comida
          '  vec2 pc = vXZ * 0.4, cel = floor( pc ), pf = abs( fract( pc ) - 0.5 );',
          '  vec2 so = fract( sin( vec2( dot( cel, vec2( 12.99, 78.23 ) ), dot( cel, vec2( 39.35, 11.14 ) ) ) ) * 43758.55 );',
          '  float bo = 0.488 - max( pf.x, pf.y ) - max( 0.0, d1.a * 0.5 + d2.a * 0.4 + d1.g * 0.1 - 0.43 - 0.2 * so.y ) * 0.9, ha = step( so.x, smoothstep( 0.5, 0.64, q ) * 0.72 ), ci = ha * smoothstep( 0.0, 0.012, bo ), lg = smoothstep( 30.0, 70.0, length( vNevoa ) );',
          '  ci = mix( ci, smoothstep( 0.5, 0.64, q ) * 0.6, lg );',                          // longe, a média: placa menor que um ponto cintila
          '  vec3 ce = ' + v3(LIN.cimento) + ' * ( 0.36 + 0.26 * so.y + 0.4 * d1.g + 0.34 * d2.a ) * ( 1.0 - 0.6 * ( 1.0 - lg ) * ( 1.0 - smoothstep( 0.0, 0.012, abs( d2.a - 0.46 - 0.1 * so.x ) ) ) );',
          '  ba = mix( ba * ( 1.0 - 0.45 * ha * ( 1.0 - lg ) * smoothstep( -0.03, 0.0, bo ) ), ce, ci );',
          '  chao = mix( chao, mix( ba, gr * 0.92, mato * ( 1.0 - 0.75 * ci ) ), ur );',
          '}',
          'diffuseColor.rgb = chao * vColor.rgb * ( 0.82 + 0.36 * man );',
        ].join('\n'))
        .replace('#include <lights_fragment_end>', LUZ_COM_SOMBRA);
      if (Materiais.ligado) chaoDeVerdade(sh);
    };
    m.customProgramCacheKey = function () { return 'chao-10'; };
    return m;
  }

  // ── sombra pintada ───────────────────────────────────────────────────────────────────────
  // Um mapa de 5 × 5 pedaços (0,5 m por ponto) que se repete: o pedaço (cx, cz) ocupa sempre o
  // quadrado (cx mod 5, cz mod 5). Quando o pedaço nasce, cada objeto fixo dele (árvore, pedra e
  // TODA malha que os outros módulos puseram no grupo) tem os triângulos projetados no chão na
  // direção do sol. R = sombra do sol; G = contato (o chão escurece debaixo de copas e paredes).
  // É fatiado como a geração. O sol do jogo é parado: se um dia andar, basta repintar os pedaços.
  var S = { K: 2, L: TAM * LADO * 2, T: TAM * 2, dados: null, tex: null, fila: [], ini: 0, sujo: false, cursor: 0 };
  var OPACO = 255;

  function iniciarSombra() {
    S.dados = new Uint8Array(S.L * S.L * 2);
    S.tex = new THREE.DataTexture(S.dados, S.L, S.L, THREE.RGFormat, THREE.UnsignedByteType);
    S.tex.wrapS = S.tex.wrapT = THREE.RepeatWrapping;
    S.tex.magFilter = S.tex.minFilter = THREE.LinearFilter;
    S.tex.generateMipmaps = false; S.sujos = []; S.mandar = [];
    S.tex.needsUpdate = true;
    S.dadosTampa = new Uint8Array(S.L * S.L); S.comTampa = [];
    S.tampa = new THREE.DataTexture(S.dadosTampa, S.L, S.L, THREE.RedFormat, THREE.UnsignedByteType);
    S.tampa.wrapS = S.tampa.wrapT = THREE.RepeatWrapping; S.tampa.magFilter = S.tampa.minFilter = THREE.LinearFilter; S.tampa.generateMipmaps = false; S.tampa.needsUpdate = true;
  }
  /**
   * Onde o asfalto esconde a terra: `m` = 128 × 128 (meio metro por ponto, 255 = escondida) do pedaço, ou null. Ali o chão só
   * grava a profundidade. A estrada é um decalque: sem isto cada ponto dela pagava os dois sombreadores (no S10+, 43 em vez de 60 quadros).
   */
  function cobrir(cx, cz, m) {
    var x0 = volta(cx) * S.T, z0 = volta(cz) * S.T, k = volta(cz) * LADO + volta(cx), j;
    if (!m && !S.comTampa[k]) return;
    S.comTampa[k] = !!m; if (!m) m = S.semTampa || (S.semTampa = new Uint8Array(S.T * S.T));
    for (j = 0; j < S.T; j++) S.dadosTampa.set(m.subarray(j * S.T, (j + 1) * S.T), (z0 + j) * S.L + x0);
    if (!Palco.remendar(S.tampa, x0, z0, S.T, S.T, m, true)) S.tampa.needsUpdate = true;
  }
  // O mapa inteiro tem 800 KB: na placa só entra o quadro que mudou, dois por vez. Muitos de uma vez (carga, salto), vai tudo.
  function sujar(cx, cz) { S.sujo = true; var k = volta(cz) * 64 + volta(cx); if (S.sujos.indexOf(k) < 0) S.sujos.push(k); }
  function mandarSombra() {
    if (S.sujos.length > 14) { S.mandar.length = 0; S.sujos.length = 0; S.tex.needsUpdate = true; return; }
    while (S.sujos.length) { var k = S.sujos.pop(); if (S.mandar.indexOf(k) < 0) S.mandar.push(k); }
  }
  function mandarUmPouco() {
    for (var n = 0; n < 2 && S.mandar.length; n++) {
      var k = S.mandar.shift(), x0 = (k % 64) * S.T, z0 = Math.floor(k / 64) * S.T;
      if (!S.quadro) S.quadro = new Uint8Array(S.T * S.T * 2);
      for (var j = 0; j < S.T; j++) { var a = ((z0 + j) * S.L + x0) * 2; S.quadro.set(S.dados.subarray(a, a + S.T * 2), j * S.T * 2); }
      if (!Palco.remendar(S.tex, x0, z0, S.T, S.T, S.quadro)) { S.mandar.length = 0; S.tex.needsUpdate = true; }
    }
  }
  function limparQuadro(cx, cz) {
    var x0 = volta(cx) * S.T, z0 = volta(cz) * S.T;
    for (var j = 0; j < S.T; j++) { var a = ((z0 + j) * S.L + x0) * 2; S.dados.fill(0, a, a + S.T * 2); }
    sujar(cx, cz);
  }

  /** Altura do chão de um pedaço vivo pela grade dele (barata); fora da grade, a da borda. */
  function alturaNaGrade(ped, x, z) {
    var u = limitar((x - ped.cx * TAM) / CEL, 0, N - 0.001), w = limitar((z - ped.cz * TAM) / CEL, 0, N - 0.001);
    var i = Math.floor(u), j = Math.floor(w), a = ped.malha.geometry.attributes.position.array, k = (j * V + i) * 3 + 1;
    u -= i; w -= j;
    var h0 = a[k] + (a[k + 3] - a[k]) * u, h1 = a[k + V * 3] + (a[k + V * 3 + 3] - a[k + V * 3]) * u;
    return h0 + (h1 - h0) * w;
  }

  /** Registra algo que faz sombra no pedaço. `m` = 16 números (matriz do mundo). */
  function novoCorpo(ped, geo, m) {
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    var b = geo.boundingSphere, e = Math.sqrt(Math.max(m[0] * m[0] + m[1] * m[1] + m[2] * m[2], m[4] * m[4] + m[5] * m[5] + m[6] * m[6]));
    var x = m[0] * b.center.x + m[4] * b.center.y + m[8] * b.center.z + m[12];
    var y = m[1] * b.center.x + m[5] * b.center.y + m[9] * b.center.z + m[13];
    var z = m[2] * b.center.x + m[6] * b.center.y + m[10] * b.center.z + m[14];
    var r = b.radius * e, d = Palco.direcaoSol, h = (y - alturaNaGrade(ped, x, z)) / d.y, sx = x - d.x * h, sz = z - d.z * h, rs = r / d.y;
    var c = { ped: ped, geo: geo, m: new Float32Array(m), x0: Math.min(x - r, sx - rs), x1: Math.max(x + r, sx + rs), z0: Math.min(z - r, sz - rs), z1: Math.max(z + r, sz + rs) };
    ped.corpos.push(c);
  }
  // ── [BASE] o que o jogador constrói também faz sombra no chão ─────────────────────────────────
  // Quem constrói registra fn(cx, cz) → geometria em metros do MUNDO (ou null). Ela entra com os corpos do pedaço quando ele
  // nasce; mudou depois, `trocarObra` troca o corpo e repinta os quadros que ele toca.
  var obras = [], UM = new THREE.Matrix4();
  function deObra(ped) {
    for (var i = 0; i < obras.length; i++) {
      var g = obras[i](ped.cx, ped.cz);
      if (g) { novoCorpo(ped, g, UM.elements); ped.corpos[ped.corpos.length - 1].obra = true; }
    }
  }
  function trocarObra(cx, cz) {
    var ped = P.ativos[chave(cx, cz)], k, i, tocou = [];
    if (!ped || (P.gerando && P.gx === cx && P.gz === cz)) return;            // ainda não nasceu: entra sozinha
    for (k = ped.corpos.length - 1; k >= 0; k--) if (ped.corpos[k].obra) { tocou.push(ped.corpos[k]); ped.corpos.splice(k, 1); }
    k = ped.corpos.length; deObra(ped);
    for (; k < ped.corpos.length; k++) tocou.push(ped.corpos[k]);
    if (typeof repintarSombra !== 'function') return;
    for (i = 0; i < P.lista.length; i++) for (k = 0; k < tocou.length; k++) if (toca(tocou[k], P.lista[i])) { repintarSombra(P.lista[i].cx, P.lista[i].cz); break; }
  }
  /** (x, z) fica num terreno de base (com folga)? Pedra e tronco não nascem lá. */
  function emTerreno(x, z, folga) { return typeof Base !== 'undefined' && Base.loteEm(x, z, folga) >= 0; }

  function toca(c, ped) {
    var x0 = ped.cx * TAM, z0 = ped.cz * TAM;
    return c.x1 > x0 && c.x0 < x0 + TAM && c.z1 > z0 && c.z0 < z0 + TAM;
  }
  function pedirPintura(c, alvo) { if (toca(c, alvo)) S.fila.push(c, alvo); }

  /** O pedaço acabou de nascer: pinta os corpos dele em todos os vizinhos, e os dos vizinhos nele. */
  function enfileirarSombras(ped) {
    limparQuadro(ped.cx, ped.cz);
    for (var i = 0; i < P.lista.length; i++) {
      var o = P.lista[i], k;
      if (Math.abs(o.cx - ped.cx) > 1 || Math.abs(o.cz - ped.cz) > 1) continue;
      for (k = 0; k < ped.corpos.length; k++) pedirPintura(ped.corpos[k], o);
      if (o !== ped) for (k = 0; k < o.corpos.length; k++) pedirPintura(o.corpos[k], ped);
    }
  }

  /** Apaga e pinta de novo a sombra de um pedaço vivo (saiu uma árvore, entrou uma parede). Fatiado como sempre. */
  function repintarSombra(cx, cz) {
    var alvo = P.ativos[chave(cx, cz)], f = S.fila, n = 0, i, k;
    if (!alvo || !alvo.vivo) return;
    for (i = S.ini; i < f.length; i += 2) {          // o que já ia ser pintado nele sai da fila: somaria duas vezes
      if (f[i + 1] === alvo) { if (i === S.ini) S.cursor = 0; continue; }
      f[n++] = f[i]; f[n++] = f[i + 1];
    }
    f.length = n; S.ini = 0;
    limparQuadro(cx, cz);
    for (i = 0; i < P.lista.length; i++) {
      var o = P.lista[i];
      if (Math.abs(o.cx - cx) <= 1 && Math.abs(o.cz - cz) <= 1) for (k = 0; k < o.corpos.length; k++) pedirPintura(o.corpos[k], alvo);
    }
  }
  /** A árvore em pé cuja colisão tem este id, ou null. */
  function arvoreDe(id) {
    for (var i = 0; i < P.lista.length; i++) for (var k = 0, L = P.lista[i].troncos; k < L.length; k++) if (L[k].id === id) return L[k];
    return null;
  }
  /** A árvore em pé mais perto de (x, z) e à frente (fx, fz), até `alcance`; ou null. */
  /** Passa por todas as árvores de pé em volta: { v, x, y, z, e }. */
  function cadaArvore(fn) { for (var i = 0; i < P.lista.length; i++) for (var k = 0, t = P.lista[i].troncos; k < t.length; k++) fn(t[k]); }
  function arvorePerto(x, z, fx, fz, alcance) {
    var melhor = null, md = alcance;
    for (var i = 0; i < P.lista.length; i++) {
      var ped = P.lista[i];
      if (x < ped.cx * TAM - 3 || x > (ped.cx + 1) * TAM + 3 || z < ped.cz * TAM - 3 || z > (ped.cz + 1) * TAM + 3) continue;
      for (var k = 0; k < ped.troncos.length; k++) {
        var a = ped.troncos[k], dx = a.x - x, dz = a.z - z, d = Math.sqrt(dx * dx + dz * dz);
        if (d - 0.26 * a.e < md && (dx * fx + dz * fz) / (d || 1) > 0.6) { melhor = a; md = d - 0.26 * a.e; }
      }
    }
    return melhor;
  }
  /** Tira a árvore do mundo: desenho, colisão e sombra no chão. `matriz` (Matrix4, opcional) recebe onde ela estava. */
  function tirarArvore(a, matriz) {
    var L = a.lote, ped = a.ped, i = ped.troncos.indexOf(a), k;
    if (i < 0) return false;
    ped.troncos.splice(i, 1);
    if (matriz) matriz.fromArray(L.mestre, a.i * 16);
    L.esfera[a.i * 4 + 1] = -1e6; L.esfera[a.i * 4 + 3] = 0; L.versao++;       // fica fora de toda vista; os índices das outras não mudam
    Colisao.remover(a.id);
    k = ped.ids.indexOf(a.id); if (k >= 0) ped.ids.splice(k, 1);
    k = ped.corpos.indexOf(a.corpo); if (k >= 0) ped.corpos.splice(k, 1);
    for (i = 0; i < P.lista.length; i++) if (toca(a.corpo, P.lista[i])) repintarSombra(P.lista[i].cx, P.lista[i].cz);
    return true;
  }

  // Pinta um triângulo (em pontos do mapa, relativos ao quadro) somando a cobertura: arestas vizinhas
  // somam 1 e não deixam risco. `canal` 0 = sol, 1 = contato; `folga` engorda a borda.
  function triangulo(bx, bz, canal, x0, y0, x1, y1, x2, y2, forca, folga) {
    var area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (area < 0) { var t = x1; x1 = x2; x2 = t; t = y1; y1 = y2; y2 = t; area = -area; }
    if (area < 1e-5) return;
    var T = S.T, D = S.dados, L = S.L, v, p;
    if (area < 1.2 && canal === 0) { // menor que um ponto: soma a área onde está o meio
      var mx = Math.floor((x0 + x1 + x2) / 3), my = Math.floor((y0 + y1 + y2) / 3);
      if (mx < 0 || my < 0 || mx >= T || my >= T) return;
      p = ((bz + my) * L + bx + mx) * 2; v = D[p] + area * 0.5 * forca * OPACO; D[p] = v > 255 ? 255 : v;
      return;
    }
    var i0 = Math.max(0, Math.floor(Math.min(x0, x1, x2) - folga)), i1 = Math.min(T - 1, Math.floor(Math.max(x0, x1, x2) + folga));
    var j0 = Math.max(0, Math.floor(Math.min(y0, y1, y2) - folga)), j1 = Math.min(T - 1, Math.floor(Math.max(y0, y1, y2) + folga));
    if (i0 > i1 || j0 > j1) return;
    var ax = x1 - x0, ay = y1 - y0, l0 = 1 / Math.sqrt(ax * ax + ay * ay || 1), bxx = x2 - x1, by = y2 - y1, l1 = 1 / Math.sqrt(bxx * bxx + by * by || 1);
    var cx = x0 - x2, cy = y0 - y2, l2 = 1 / Math.sqrt(cx * cx + cy * cy || 1), macio = canal ? 0.45 : 1, meio = canal ? 0.6 : 0.5;
    for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) {
      var qx = i + 0.5, qy = j + 0.5;
      var d = (ax * (qy - y0) - ay * (qx - x0)) * l0, e = (bxx * (qy - y1) - by * (qx - x1)) * l1;
      if (e < d) d = e;
      e = (cx * (qy - y2) - cy * (qx - x2)) * l2;
      if (e < d) d = e;
      v = d * macio + meio;
      if (v <= 0) continue;
      if (v > 1) v = 1;
      p = ((bz + j) * L + bx + i) * 2 + canal;
      v *= forca * OPACO;
      if (canal) { if (v > D[p]) D[p] = v; } else { v += D[p]; D[p] = v > 255 ? 255 : v; }
    }
  }

  /** Pinta o corpo `c` no quadro do pedaço `alvo`, a partir de S.cursor, até `fim` ms. true = terminou. */
  function pintar(c, alvo, fim) {
    var a = c.geo.attributes.position.array, ind = c.geo.index ? c.geo.index.array : null, n = ind ? ind.length : a.length / 3;
    var m = c.m, d = Palco.direcaoSol, kx = d.x / d.y, kz = d.z / d.y, K = S.K, ox = alvo.cx * TAM, oz = alvo.cz * TAM;
    var bx = volta(alvo.cx) * S.T, bz = volta(alvo.cz) * S.T, i = S.cursor;
    for (; i < n; i += 3) {
      if ((i % 192) === 189 && agora() > fim) { S.cursor = i; return false; }
      var p = (ind ? ind[i] : i) * 3, q = (ind ? ind[i + 1] : i + 1) * 3, r = (ind ? ind[i + 2] : i + 2) * 3;
      var ax = m[0] * a[p] + m[4] * a[p + 1] + m[8] * a[p + 2] + m[12], ay = m[1] * a[p] + m[5] * a[p + 1] + m[9] * a[p + 2] + m[13], az = m[2] * a[p] + m[6] * a[p + 1] + m[10] * a[p + 2] + m[14];
      var ex = m[0] * a[q] + m[4] * a[q + 1] + m[8] * a[q + 2] + m[12], ey = m[1] * a[q] + m[5] * a[q + 1] + m[9] * a[q + 2] + m[13], ez = m[2] * a[q] + m[6] * a[q + 1] + m[10] * a[q + 2] + m[14];
      var fx = m[0] * a[r] + m[4] * a[r + 1] + m[8] * a[r + 2] + m[12], fy = m[1] * a[r] + m[5] * a[r + 1] + m[9] * a[r + 2] + m[13], fz = m[2] * a[r] + m[6] * a[r + 1] + m[10] * a[r + 2] + m[14];
      var ux = ex - ax, uy = ey - ay, uz = ez - az, wx = fx - ax, wy = fy - ay, wz = fz - az;
      var nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      var chao = alturaNaGrade(c.ped, (ax + ex + fx) / 3, (az + ez + fz) / 3);
      ay = Math.max(0, ay - chao); ey = Math.max(0, ey - chao); fy = Math.max(0, fy - chao);
      if (ay < 0.15 && ey < 0.15 && fy < 0.15) continue; // enterrado ou rente ao chão (estrada, calçada)
      if (nx * d.x + ny * d.y + nz * d.z > 0) { // só as faces voltadas para o sol: cada raio conta uma vez
        triangulo(bx, bz, 0, (ax - kx * ay - ox) * K, (az - kz * ay - oz) * K, (ex - kx * ey - ox) * K, (ez - kz * ey - oz) * K, (fx - kx * fy - ox) * K, (fz - kz * fy - oz) * K, 1, 0.5);
      }
      if (ny > 0) {
        var alto = Math.min(ay, ey, fy), f = alto < 0.8 ? 1 : Math.max(0.3, 1 - (alto - 0.8) * 0.22);
        triangulo(bx, bz, 1, (ax - ox) * K, (az - oz) * K, (ex - ox) * K, (ez - oz) * K, (fx - ox) * K, (fz - oz) * K, f, 1.4);
      }
    }
    S.cursor = 0;
    return true;
  }

  /** Pinta por até `orcamento` ms. O mapa só sobe para a GPU quando a fila acaba (uma vez por pedaço). */
  function pintarAlgum(orcamento) {
    var fim = agora() + orcamento;
    while (S.ini < S.fila.length) {
      var c = S.fila[S.ini], alvo = S.fila[S.ini + 1];
      if (c.ped.vivo && alvo.vivo) { if (!pintar(c, alvo, fim)) return true; sujar(alvo.cx, alvo.cz); } else S.cursor = 0;
      S.ini += 2;
      if (agora() > fim) break;
    }
    if (S.ini < S.fila.length) return true;
    S.fila.length = 0; S.ini = 0;
    if (S.sujo) { S.sujo = false; mandarSombra(); }
    return false;
  }

  /** Quanto de sombra (0..1) o sol faz no chão em (x, z). Para escurecer personagem, som, temperatura. */
  function sombraEm(x, z) {
    if (!S.dados) return 0;
    var i = Math.floor(x * S.K), j = Math.floor(z * S.K);
    i = ((i % S.L) + S.L) % S.L; j = ((j % S.L) + S.L) % S.L;
    return S.dados[(j * S.L + i) * 2] / 255;
  }

  // ── lotes: instâncias cortadas pela câmera ───────────────────────────────────────────────
  // `mestre` guarda tudo o que existe nos 25 pedaços; antes de cada desenho, o que está dentro do campo
  // de visão é copiado para o começo do InstancedMesh. Sem mudança no conjunto, nada é reenviado.
  var lotes = [], planos = new Float32Array(24), camX = 0, camZ = 0, mVP = new THREE.Matrix4();

  function malhaDeInstancias(geo, mat, total) {
    var inst = new THREE.InstancedMesh(geo, mat, total);
    inst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(total * 3).fill(1), 3);
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    inst.instanceColor.setUsage(THREE.DynamicDrawUsage);
    inst.count = 0;
    inst.frustumCulled = false; // o corte é por instância, em `cortar`
    inst.matrixAutoUpdate = false;
    Palco.cena.add(inst);
    return { inst: inst, n: 0, faixaM: { start: 0, count: 0 }, faixaC: { start: 0, count: 0 } };
  }

  /** `geoLonge` (opcional) = a mesma coisa com menos triângulos, para além de `arvorePerto`. */
  function criarLote(geo, geoLonge, mat, porVaga, longe, geoSombra) {
    var total = porVaga * VAGAS;
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    var b = geo.boundingSphere;
    var L = {
      geo: geo, geoSombra: geoSombra || geoLonge || geo, porVaga: porVaga, longe: longe, versao: 0, marca: -1, quantos: new Uint8Array(VAGAS),
      cy: b.center.y, raio: b.radius + Math.sqrt(b.center.x * b.center.x + b.center.z * b.center.z),
      mestre: new Float32Array(total * 16), cor: new Float32Array(total * 3), esfera: new Float32Array(total * 4),
      nivel: new Uint8Array(total), // 0 cheia, 1 de longe, 2 ainda não decidido
      saidas: [malhaDeInstancias(geo, mat, total)],
    };
    if (geoLonge) L.saidas.push(malhaDeInstancias(geoLonge, mat, total));
    lotes.push(L);
    return L;
  }
  /** Põe uma instância (tmpM) na vaga. Devolve false se a vaga encheu. */
  function porNoLote(L, vaga, x, y, z, escala, r, g, b) {
    var q = L.quantos[vaga];
    if (q >= L.porVaga) return false;
    var i = vaga * L.porVaga + q;
    L.mestre.set(tmpM.elements, i * 16);
    L.cor[i * 3] = r; L.cor[i * 3 + 1] = g; L.cor[i * 3 + 2] = b;
    L.esfera[i * 4] = x; L.esfera[i * 4 + 1] = y + L.cy * escala; L.esfera[i * 4 + 2] = z; L.esfera[i * 4 + 3] = L.raio * escala;
    L.nivel[i] = 2;
    L.quantos[vaga] = q + 1; L.versao++;
    return true;
  }
  function esvaziarVaga(vaga) { for (var i = 0; i < lotes.length; i++) if (lotes[i].quantos[vaga]) { lotes[i].quantos[vaga] = 0; lotes[i].versao++; } }

  /** Lê os 6 planos do campo de visão. Quem corta instâncias usa `naVista(x, y, z, raio)` depois disto. */
  function lerVista(camera) {
    var e = mVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements, k = 0;
    for (var i = 0; i < 3; i++) for (var s = -1; s <= 1; s += 2) {
      var a = e[3] + s * e[i], b = e[7] + s * e[i + 4], c = e[11] + s * e[i + 8], d = e[15] + s * e[i + 12], n = 1 / Math.sqrt(a * a + b * b + c * c);
      planos[k++] = a * n; planos[k++] = b * n; planos[k++] = c * n; planos[k++] = d * n;
    }
    camX = camera.position.x; camZ = camera.position.z;
  }
  function naVista(x, y, z, r) {
    for (var k = 0; k < 24; k += 4) if (planos[k] * x + planos[k + 1] * y + planos[k + 2] * z + planos[k + 3] < -r) return false;
    return true;
  }

  // Troca de detalhe com histerese (sai a 110% e volta a 95% da distância) e no máximo 3 por quadro: o
  // olho não pega várias árvores mudando juntas. Quem ainda não tem nível, ou voltou de longe (trocou a
  // qualidade, teleporte), acerta na hora.
  var trocas = 0;
  function acertarNivel(L, i, d2, perto) {
    var v = L.nivel[i], quer = v === 0 ? (d2 > perto * perto * 1.21 ? 1 : 0) : (d2 < perto * perto * (v === 2 ? 1 : 0.9025) ? 0 : 1);
    if (quer === v) return v;
    if (v !== 2 && d2 < perto * perto * 2.5 && d2 > perto * perto * 0.4 && ++trocas > 3) return v;
    L.nivel[i] = quer;
    return quer;
  }

  function cortar(camera, q) {
    lerVista(camera);
    trocas = 0;
    for (var l = 0; l < lotes.length; l++) { // pedra e tronco (sem versão de longe): na qualidade baixa, somem a 42 m em vez de 70
      var L = lotes[l], e = L.esfera, dois = L.saidas.length > 1, longe = Math.min(L.longe, q.longe * (dois || q.ar ? 1 : 0.6)), marca = L.versao, i, k, v, s;
      // 1ª passada: só a assinatura do conjunto visível; 2ª (se mudou): copia
      for (var passada = 0; passada < 2; passada++) {
        for (s = 0; s < L.saidas.length; s++) L.saidas[s].n = 0;
        for (v = 0; v < VAGAS; v++) for (k = 0; k < L.quantos[v]; k++) {
          i = v * L.porVaga + k;
          var o = i * 4, x = e[o], y = e[o + 1], z = e[o + 2], r = e[o + 3], dx = x - camX, dz = z - camZ, lim = longe + r, d2 = dx * dx + dz * dz;
          if (d2 > lim * lim || !naVista(x, y, z, r)) continue;
          var nivel = dois ? (passada ? L.nivel[i] : acertarNivel(L, i, d2, q.arvorePerto)) : 0, S0 = L.saidas[nivel], n = S0.n++;
          if (!passada) { marca = Math.imul(marca ^ (i * 2 + nivel), 16777619); continue; }
          var dm = S0.inst.instanceMatrix.array, dc = S0.inst.instanceColor.array;
          for (var a = 0; a < 16; a++) dm[n * 16 + a] = L.mestre[i * 16 + a];
          dc[n * 3] = L.cor[i * 3]; dc[n * 3 + 1] = L.cor[i * 3 + 1]; dc[n * 3 + 2] = L.cor[i * 3 + 2];
        }
        if (!passada && marca === L.marca) break;
      }
      if (marca === L.marca) continue;
      L.marca = marca;
      for (s = 0; s < L.saidas.length; s++) {
        var T = L.saidas[s];
        T.inst.count = T.n; T.inst.visible = T.n > 0;
        if (T.n) { enviar(T.inst.instanceMatrix, T.faixaM, T.n * 16); enviar(T.inst.instanceColor, T.faixaC, T.n * 3); }
      }
    }
  }
  /** Reenvia só os primeiros `quantos` números do atributo, sem criar objeto. */
  function enviar(atributo, faixa, quantos) {
    faixa.start = 0; faixa.count = quantos;
    atributo.updateRanges.length = 0; atributo.updateRanges.push(faixa);
    atributo.needsUpdate = true;
  }

  // Todas as variações de um objeto de Malhas (até `teto`).
  function variacoes(id, teto) {
    var L = [], n = Malhas.variacoes ? Malhas.variacoes(id) : (Malhas.objetos.indexOf(id) >= 0 ? 1 : 0);
    for (var v = 0; v < Math.min(n, teto); v++) L.push(Malhas.objeto(id, v));
    return L;
  }

  function iniciar() {
    iniciarSombra();
    P.material = materialDoChao();
    var mat = Malhas.material('cenario'), i; // geometrias do cache de Malhas: não levam dispose aqui
    var arv = variacoes('arvore', 8), lon = variacoes('arvore-longe', 8), som = variacoes('arvore-sombra', 8), matArv = Malhas.materialDeArvore(Mundo.texSolo), ped = variacoes('pedra', 2), tro = variacoes('tronco-caido', 1);
    for (i = 0; i < arv.length; i++) P.arvores.push(criarLote(arv[i], lon[i] || null, matArv, ARV, 1e3, som[i])); // a sombra pintada vem de tufos cheios, não dos cartões
    for (i = 0; i < ped.length; i++) P.pedras.push(criarLote(ped[i], null, mat, PED, 75));
    if (tro.length) P.tronco = criarLote(tro[0], null, mat, 1, 60);
    Palco.aoDesenhar(cortar);
    P.pronto = true;
  }

  // Terminar um pedaço (chão, plantas, o que cada módulo põe nele, sombra) custa de 5 a 15 ms: vai uma etapa por vez, e
  // o orçamento do quadro decide quantas cabem. O grupo só entra em cena na última, inteiro.
  function finalizar(cx, cz, etapa) {
    var ped = P.ativos[chave(cx, cz)];
    if (etapa === 1) { povoar(ped, ped.sorte); return false; }
    if (etapa > 1 && etapa < 2 + aoGerarFns.length) {
      try { aoGerarFns[etapa - 2](cx, cz, ped.grupo, ped.sorte); } catch (e) { avisar(e); }
      return false;
    }
    if (etapa > 1) { fechar(ped); return true; }
    var x0 = cx * TAM, z0 = cz * TAM;
    var pos = new Float32Array(V * V * 3), nor = new Float32Array(V * V * 3), cores = new Float32Array(V * V * 3), sol = new Float32Array(V * V * 4);
    var o = 0, w = 0;
    for (var j = 0; j < V; j++) for (var i = 0; i < V; i++) {
      var gi = (j + 1) * G + (i + 1);
      var x = x0 + i * CEL, z = z0 + j * CEL, y = alturas[gi];
      var nx = alturas[gi - 1] - alturas[gi + 1], nz = alturas[gi - G] - alturas[gi + G], ny = 2 * CEL;
      var n = Math.sqrt(nx * nx + ny * ny + nz * nz);
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
      nor[o] = nx / n; nor[o + 1] = ny / n; nor[o + 2] = nz / n;
      tendencia(x, z, y, Math.sqrt(nx * nx + nz * nz) / ny, solo);
      cores[o] = solo.tr; cores[o + 1] = solo.tg; cores[o + 2] = solo.tb;
      sol[w++] = solo.rocha; sol[w++] = solo.terra; sol[w++] = solo.palha; sol[w++] = solo.cidade;
      o += 3;
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    g.setAttribute('solo', new THREE.BufferAttribute(sol, 4));
    g.setIndex(new THREE.BufferAttribute(typeof Tunel !== 'undefined' ? Tunel.furar(cx, cz, INDICES) : INDICES, 1));
    g.computeBoundingSphere();
    var malha = new THREE.Mesh(g, P.material);
    malha.matrixAutoUpdate = false;
    malha.receiveShadow = true;
    malha.name = 'chao';
    var grupo = new THREE.Group();
    grupo.matrixAutoUpdate = false;
    grupo.add(malha);
    ped = { cx: cx, cz: cz, chave: chave(cx, cz), grupo: grupo, malha: malha, vaga: vagaDe(cx, cz), ids: [], corpos: [], troncos: [], vivo: true, sorte: Sorte.de(Mundo.semente, cx, cz) };
    P.ativos[ped.chave] = ped;
    P.lista.push(ped);
    return false;
  }
  function fechar(ped) {
    var grupo = ped.grupo, malha = ped.malha;
    Palco.cena.add(grupo);
    P.gerados++;
    // o que os outros módulos puseram no grupo (casas, cercas, sucata) também faz sombra
    grupo.traverse(function (obj) {
      if (!obj.isMesh || obj === malha || obj.isInstancedMesh || obj.userData.semSombra || !obj.geometry.attributes.position) return;
      obj.updateWorldMatrix(true, false);
      novoCorpo(ped, obj.geometry, obj.matrixWorld.elements);
    });
    deObra(ped);   // [BASE]
    enfileirarSombras(ped);
  }

  /** Quanto de mata há em (x, z): 0 clareira, 1 mata fechada. */
  function mata(x, z) { return degrau(0.43, 0.60, Mundo.ruido(x * 0.0021 + 0.31, z * 0.0021 + 0.77) * 0.7 + Mundo.ruido(x * 0.0079, z * 0.0079 + 0.5) * 0.3); }

  // Árvores e pedras do pedaço, sorteadas pela semente: iguais em toda visita. As árvores nascem em
  // grupos (um centro e as companheiras em volta) e cada região tem mata ou clareira.
  function povoar(ped, sorte) {
    var x0 = ped.cx * TAM, z0 = ped.cz * TAM, mx = x0 + TAM / 2, mz = z0 + TAM / 2;
    var aberto = 1 - Mundo.plano(mx, mz) * 0.6, fechada = mata(mx, mz);
    var grupos = 1 + Math.floor(sorte() * 2.4 + fechada * 2.4 * aberto), feitas = 0, i, k, x, z, y, e, tom, v;
    esvaziarVaga(ped.vaga);
    // As árvores marcadas no mapa (a praça) entram no mesmo lote das outras: a copa de folhas só fica certa com o material dela.
    var fixas = typeof Cenario !== 'undefined' && Cenario.arvores ? Cenario.arvores(ped.cx, ped.cz) : null;
    for (i = 0; fixas && i < fixas.length; i++) {
      var f = fixas[i], L = P.arvores[Math.min(f.v, P.arvores.length - 1)];
      y = Mundo.altura(f.x, f.z);
      tmpP.set(f.x, y - 0.14 * f.escala, f.z); tmpQ.setFromEuler(tmpE.set(0, f.rumo, 0)); tmpS.set(f.escala, f.escala, f.escala); tmpM.compose(tmpP, tmpQ, tmpS);
      if (porNoLote(L, ped.vaga, f.x, y, f.z, f.escala, 1, 1, 1)) { novoCorpo(ped, L.geoSombra, tmpM.elements); feitas++; }
    }
    for (i = 0; i < grupos; i++) {
      var gx = x0 + 6 + sorte() * (TAM - 12), gz = z0 + 6 + sorte() * (TAM - 12);
      var n = 1 + Math.floor(sorte() * (2.6 + fechada * 4.5) * aberto), esp = 3.5 + sorte() * 4;
      var alta = limitar((Mundo.topo(gx, gz) - 10) / 24, 0, 1), especie = especieDoGrupo(sorte(), alta, fechada);
      if (especie === MORTA) n = Math.min(n, 2);
      for (k = 0; k < n && feitas < ARV; k++) {
        var ang = k * 2.4 + sorte() * 1.3, dist = k === 0 ? 0 : esp * Math.sqrt(k) * (0.7 + sorte() * 0.5);
        x = gx + Math.cos(ang) * dist; z = gz + Math.sin(ang) * dist;
        var r1 = sorte(), r2 = sorte(), r3 = sorte(), r4 = sorte(), r5 = sorte();
        if (x < x0 + 1 || x > x0 + TAM - 1 || z < z0 + 1 || z > z0 + TAM - 1 || Mundo.ocupado(x, z, 2)) continue;
        if (r5 < 1.05 * Mundo.urbano(x, z) && (k || r1 > 0.12)) continue; // na cidade, só uma ou outra árvore de quintal
        e = (0.95 + r1 * r1 * 0.95) * (k === 0 ? 1.12 : 0.92);
        y = Mundo.topo(x, z);
        v = Math.min(r2 < 0.88 ? especie : COPA, P.arvores.length - 1); // o grupo é de uma espécie, com uma ou outra de copa larga
        // um pouco enterrada e torta: não flutua na ladeira nem parece carimbo
        tmpP.set(x, y - 0.14 * e, z); tmpQ.setFromEuler(tmpE.set((r2 - 0.5) * 0.09, r3 * 6.2832, (r4 - 0.5) * 0.09)); tmpS.set(e, e * (0.92 + r5 * 0.22), e);
        tmpM.compose(tmpP, tmpQ, tmpS);
        tom = 0.88 + r4 * 0.34; // a cor da instância multiplica a do vértice
        // a cortada conta como feita: o resto do pedaço continua igual ao de sempre
        if (typeof Recursos !== 'undefined' && Recursos.cortada(x, z)) { feitas++; continue; }
        if (typeof Base !== 'undefined' && Base.loteEm(x, z) >= 0) continue;
        if (!porNoLote(P.arvores[v], ped.vaga, x, y, z, e, tom * (1 + (r5 - 0.5) * 0.16), tom, tom * (0.86 + r2 * 0.16))) continue;
        novoCorpo(ped, P.arvores[v].geoSombra, tmpM.elements);
        var idTronco = Colisao.inserirCirculo(x, z, 0.26 * e, y - 1, 9);
        ped.ids.push(idTronco);
        ped.troncos.push({ x: x, y: y, z: z, e: e, v: v, morta: v === MORTA, id: idTronco, ped: ped, lote: P.arvores[v], i: ped.vaga * P.arvores[v].porVaga + P.arvores[v].quantos[ped.vaga] - 1, corpo: ped.corpos[ped.corpos.length - 1] });
        feitas++;
      }
    }
    var nPed = Math.round(1 + sorte() * (PED - 2)), pcx = x0 + 8 + sorte() * (TAM - 16), pcz = z0 + 8 + sorte() * (TAM - 16);
    for (i = 0; i < nPed; i++) {
      // uma pedra grande com as menores em volta; o resto solto pelo pedaço
      var junto = i < 4, a = sorte() * 6.2832, d = 1.2 + sorte() * 3.5;
      x = junto ? pcx + (i ? Math.cos(a) * d : 0) : x0 + 2 + sorte() * (TAM - 4); z = junto ? pcz + (i ? Math.sin(a) * d : 0) : z0 + 2 + sorte() * (TAM - 4);
      e = i === 0 ? 0.8 + sorte() * 1.1 : 0.18 + sorte() * 0.4;
      var q1 = sorte(), q2 = sorte();
      if (Mundo.ocupado(x, z, 1) || emTerreno(x, z, 1.5) || (Mundo.urbano(x, z) > 0.25 && (e > 0.5 || q1 > 0.3))) continue;
      y = Mundo.topo(x, z);
      tmpP.set(x, y - 0.12 * e, z); tmpQ.setFromEuler(tmpE.set((q1 - 0.5) * 0.3, q2 * 6.2832, 0)); tmpS.set(e, e * (0.8 + q1 * 0.4), e);
      tmpM.compose(tmpP, tmpQ, tmpS);
      tom = 0.85 + q1 * 0.3;
      if (!porNoLote(P.pedras[i % P.pedras.length], ped.vaga, x, y, z, e, tom, tom, tom * 0.97)) continue;
      if (e > 0.5) { novoCorpo(ped, P.pedras[i % P.pedras.length].geo, tmpM.elements); ped.ids.push(Colisao.inserirCirculo(x, z, 0.7 * e, y - 1, 1 + 0.6 * e)); }
    }
    if (P.tronco && fechada > 0.3 && sorte() < 0.6) {
      x = x0 + 5 + sorte() * (TAM - 10); z = z0 + 5 + sorte() * (TAM - 10); e = 0.8 + sorte() * 0.5; q1 = sorte() * 6.2832;
      if (Mundo.ocupado(x, z, 2.5) || emTerreno(x, z, 2.5) || Mundo.urbano(x, z) > 0.2) return;
      // deitado na ladeira: segue a inclinação do chão nas duas pontas
      var hx = Math.cos(q1) * 1.6 * e, hz = -Math.sin(q1) * 1.6 * e, sobe = Math.atan2(Mundo.topo(x + hx, z + hz) - Mundo.topo(x - hx, z - hz), 3.2 * e);
      y = Mundo.topo(x, z);
      tmpP.set(x, y - 0.04, z); tmpQ.setFromEuler(tmpE.set(0, q1, sobe, 'YXZ')); tmpE.order = 'XYZ'; tmpS.set(e, e, e);
      tmpM.compose(tmpP, tmpQ, tmpS);
      if (!porNoLote(P.tronco, ped.vaga, x, y, z, e, 1, 1, 1)) return;
      novoCorpo(ped, P.tronco.geo, tmpM.elements);
      for (k = -1; k <= 1; k++) ped.ids.push(Colisao.inserirCirculo(x + hx * k * 0.75, z + hz * k * 0.75, 0.3 * e, y - 1, 1.5));
    }
  }
  // Variações de 'arvore' em Malhas. Na serra, pinheiro e eucalipto; na mata, copa larga; no campo
  // aberto, ipê e uma ou outra morta.
  var COPA = 0, EUCALIPTO = 1, IPE = 2, MORTA = 3, PINHEIRO = 4;
  function especieDoGrupo(r, alta, fechada) {
    if (r < alta * 0.5) return PINHEIRO;
    if (r < alta * 0.5 + 0.2) return EUCALIPTO;
    r = (r - alta * 0.5 - 0.2) / (0.8 - alta * 0.5);
    if (r < 0.4 + fechada * 0.4) return COPA;
    return r < 0.86 ? IPE : MORTA;
  }

  function descartarPedaco(ped) {
    var i;
    ped.vivo = false;
    for (i = 0; i < aoDescartarFns.length; i++) {
      try { aoDescartarFns[i](ped.cx, ped.cz, ped.grupo); } catch (e) { avisar(e); }
    }
    Palco.cena.remove(ped.grupo);
    ped.malha.geometry.dispose(); // quem criou a geometria é quem libera
    for (i = 0; i < ped.ids.length; i++) Colisao.remover(ped.ids[i]);
    esvaziarVaga(ped.vaga);
    ped.corpos.length = 0; ped.troncos.length = 0;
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
  function pronto(cx, cz) { return !!P.ativos[chave(cx, cz)] && !(P.gerando && P.gx === cx && P.gz === cz); }
  function gerarAlgum(orcamento) {
    var t0 = agora();
    if (!P.gerando) {
      if (P.filaI >= P.fila.length) return false;
      P.gx = P.fila[P.filaI++]; P.gz = P.fila[P.filaI++];
      P.gerando = true; P.linha = 0; P.etapa = 0;
    }
    var x0 = P.gx * TAM - CEL, z0 = P.gz * TAM - CEL;
    while (P.linha < G) {
      var z = z0 + P.linha * CEL, base = P.linha * G;
      for (var i = 0; i < G; i++) alturas[base + i] = Mundo.terreno(x0 + i * CEL, z);
      P.linha++;
      if (agora() - t0 > orcamento) return true;
    }
    while (!finalizar(P.gx, P.gz, P.etapa++)) if (agora() - t0 > orcamento) return true;
    P.gerando = false;
    return P.filaI < P.fila.length;
  }

  function seguir(x, z) {
    var cx = Math.floor(x / TAM), cz = Math.floor(z / TAM);
    if (cx !== P.centroX || cz !== P.centroZ) recentralizar(cx, cz);
  }
  // De carro (26 m/s) a grade anda na frente de quem dirige e o que está no caminho nasce primeiro. A pé, nada muda.
  var DE_CARRO = 9, FRENTE = 26, FOLGA = 3, vai = { x: 0, z: 0, v: 0 };
  function seguirNaFrente(x, z, vx, vz) {
    var v = Math.sqrt(vx * vx + vz * vz); vai.v = v;
    if (v < DE_CARRO) { seguir(x, z); return; }
    vai.x = vx / v; vai.z = vz / v;
    var a = Math.min(FRENTE, v), fx = x + vai.x * a, fz = z + vai.z * a, mx = (P.centroX + 0.5) * TAM, mz = (P.centroZ + 0.5) * TAM, meio = TAM / 2 + FOLGA;
    // a folga evita refazer a fila quando se corre em cima da linha entre dois pedaços
    if (Math.abs(fx - mx) > meio || Math.abs(fz - mz) > meio) { recentralizar(Math.floor(fx / TAM), Math.floor(fz / TAM)); ordenarNaFrente(x, z); }
  }
  /** O mais perto do caminho primeiro: quem está atrás conta 2,5 vezes a distância. */
  function ordenarNaFrente(x, z) {
    var f = P.fila, i, j;
    for (i = 0; i < f.length; i += 2) {
      var m = i, menor = 1e9;
      for (j = i; j < f.length; j += 2) { var dx = (f[j] + 0.5) * TAM - x, dz = (f[j + 1] + 0.5) * TAM - z, d = Math.sqrt(dx * dx + dz * dz), k = d * (1.6 - 0.9 * (dx * vai.x + dz * vai.z) / (d + 1)); if (k < menor) { menor = k; m = j; } }
      var a = f[i], b = f[i + 1]; f[i] = f[m]; f[i + 1] = f[m + 1]; f[m] = a; f[m + 1] = b;
    }
  }

  /** Tudo em volta de (x, z) agora, sem fatiar: só em carregamento, novo jogo, retomada e teleporte. */
  function preparar(x, z) {
    if (!P.pronto) return;
    seguir(x, z);
    var guarda = 0;
    while (gerarAlgum(1e9) && guarda++ < 200) { /* até esvaziar a fila */ }
    guarda = 0;
    while (pintarAlgum(1e9) && guarda++ < 1000) { /* todas as sombras */ }
  }

  /** O mesmo que `preparar`, em fatias de `ms`: chame até devolver 0. Devolve quantas tarefas ainda faltam. */
  function prepararUmPouco(x, z, ms) {
    if (!P.pronto) return 0;
    var ate = agora() + ms;
    seguir(x, z);
    do { if (!gerarAlgum(Math.max(1, ate - agora())) && !pintarAlgum(Math.max(1, ate - agora()))) return 0; } while (agora() < ate);
    return Math.max(1, P.fila.length - P.filaI + (S.fila.length - S.ini) / 2);
  }

  function soltarTudo() {
    for (var i = P.lista.length - 1; i >= 0; i--) descartarPedaco(P.lista[i]);
    P.lista.length = 0; P.fila.length = 0; P.filaI = 0; P.gerando = false; P.centroX = 1e9; P.centroZ = 1e9;
    S.fila.length = 0; S.ini = 0; S.cursor = 0;
  }

  Sistemas.registrar({
    nome: 'pedacos', ordem: 42,
    iniciar: iniciar,
    atualizar: function () {
      if (!P.pronto) return;
      var p = Jogador.pos;
      Folga.abrir(); Folga.pedir('chao', ORC_MS);
      if (medir) { var t0 = agora(); fatia(p); var ms = agora() - t0; medir.push(ms); } else fatia(p);
      Folga.gastar();
    },
    descartar: soltarTudo,
  });
  var medir = null;
  function fatia(p) {
    mandarUmPouco();
    seguirNaFrente(p.x, p.z, Jogador.vx || 0, Jogador.vz || 0);
    // depressa, o chão vem antes da sombra dele: sombra atrasada ninguém vê, buraco sim
    if (vai.v > DE_CARRO && P.fila.length > P.filaI + 2) { if (gerarAlgum(ORC_MS)) return; }
    // primeiro a sombra do pedaço que já nasceu; o próximo pedaço só começa com a fila dela vazia
    if (!pintarAlgum(1.5)) gerarAlgum(ORC_MS);
  }
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.pedacos = {
    escondida: function (x, z) { return S.dadosTampa[Math.floor(volta(Math.floor(z / TAM)) * S.T + (z / TAM - Math.floor(z / TAM)) * S.T) * S.L + Math.floor(volta(Math.floor(x / TAM)) * S.T + (x / TAM - Math.floor(x / TAM)) * S.T)] > 0; },
    pronto: function (x, z) { return pronto(Math.floor(x / TAM), Math.floor(z / TAM)); },
    /** Liga a medida e devolve as fatias (ms) desde a última chamada. */
    fatias: function () { var m = medir || []; medir = []; return m; },
  };

  return {
    TAM: TAM, VAGAS: VAGAS,
    aoGerar: function (fn) { aoGerarFns.push(fn); }, cobrir: cobrir,
    /** A geometria do chão do pedaço: undefined = não existe, null = ainda nascendo. */
    chaoVivo: function (cx, cz) { var o = P.ativos[chave(cx, cz)]; return !o ? undefined : pronto(cx, cz) ? o.malha.geometry : null; },
    aoDescartar: function (fn) { aoDescartarFns.push(fn); },
    pronto: pronto,
    preparar: preparar, prepararUmPouco: prepararUmPouco, vagaDe: vagaDe, naVista: naVista, enviar: enviar,
    /** Pesos e cor do chão em (x, z, altura, inclinação). O objeto devolvido é reaproveitado: leia logo. */
    obra: function (fn) { obras.push(fn); }, trocarObra: trocarObra,   // [BASE]
    chaoEm: chaoEm, sombraEm: sombraEm, receberSombra: receberSombra,
    repintarSombra: repintarSombra, arvoreDe: arvoreDe, arvorePerto: arvorePerto, cadaArvore: cadaArvore, tirarArvore: tirarArvore,
    get texSombra() { return S.tex; }, get periodoSombra() { return TAM * LADO; },
    get lotes() { return lotes; },
    /** Joga tudo fora e gera de novo em volta de (x, z). Só fora do laço (testes, mudança no mapa). */
    refazer: function (x, z) { soltarTudo(); preparar(x, z); },
    estadoDaSombra: function () { var n = 0; for (var i = 0; i < S.dados.length; i += 2) if (S.dados[i] > 128) n++; return { pendentes: (S.fila.length - S.ini) / 2, escuros: n }; },
    get total() { return P.lista.length; }, get gerados() { return P.gerados; }, get descartados() { return P.descartados; },
    get pendentes() { return (P.fila.length - P.filaI) / 2 + (P.gerando ? 1 : 0); },
  };
})();
