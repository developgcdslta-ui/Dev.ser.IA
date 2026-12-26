// Veículo, a parte que se vê: material da lataria, sombra, faróis e o corpo do jogador sentado nele.
// Quem sabe onde o veículo está e o que ele faz é 64-veiculos.js; aqui se recebe um QUADRO pronto e se desenha.
//
// Três vagas (três veículos à vista). Cada vaga é uma malha de `Malhas.dirigivel` com material próprio e o mesmo
// programa de vídeo: 11 matrizes movem as peças (rodas, volante, porta, pedais, tampa, palhetas) no vertex shader. Perto, mais uma
// malha de vidro; visto de dentro, um vidro à parte, bem mais leve. As sombras dos três são uma instanciada só, e o clarão dos faróis, uma chamada só de noite.
var VeiculoVisual = (function () {
  var VAGAS = 3, vagas = [], sombra = null, facho = null, dentro = null, pronto = false;
  var _m = new THREE.Matrix4(), _a = new THREE.Matrix4(), _b = new THREE.Matrix4(), NADA = new THREE.Matrix4().makeScale(0, 0, 0);
  var _v = new THREE.Vector3();

  // ── material ─────────────────────────────────────────────────────────────────────────────
  // Sujeira, ferrugem e barro saem da textura do solo na posição da própria peça: nenhuma textura a mais. O brilho é
  // o céu da névoa refletido (`ceuCor`), que muda sozinho com a hora.
  var VERTICE = 'attribute vec2 peca;\nuniform mat4 pecas[ 11 ];\nuniform vec4 estado;\nvarying vec3 vLoc;\nvarying vec3 vNl;\nvarying vec3 vMat;\n'
    + 'vec3 amassar( vec3 p ) { return vec3( sin( p.y * 7.0 + p.z * 3.1 ), sin( p.x * 5.3 + p.z * 4.7 + 1.0 ), sin( p.x * 6.1 + p.y * 5.0 + 2.0 ) ); }\n';
  var PIXEL = 'uniform vec3 tinta;\nuniform vec4 estado;\nuniform vec4 luzes;\nuniform sampler2D texSolo;\nvarying vec3 vLoc;\nvarying vec3 vNl;\nvarying vec3 vMat;\nfloat brilhoV;\n';
  var TRINCA = ' float tr = 0.0; if ( estado.z > 0.0 ) { vec2 c = vLoc.xy - vec2( -0.2, limpador + 0.3 ) + vLoc.z * 0.13; float a = atan( c.y, c.x ), d = length( c ); a += sin( d * 23.0 ) * 0.07; tr = ( 1.0 - smoothstep( 0.0, 0.03 + 0.012 / ( d + 0.05 ), abs( fract( a * 2.07 ) - 0.5 ) ) ) * exp( -d * 1.6 ); tr = max( tr, ( 1.0 - smoothstep( 0.0, 0.05, abs( fract( d * 5.5 + sin( a * 9.0 ) * 0.12 ) - 0.5 ) ) ) * exp( -d * 3.2 ) ); }';
  function vestir(material, U, vidro) {
    material.onBeforeCompile = function (sh) {
      for (var k in U) sh.uniforms[k] = U[k];
      sh.uniforms.texSolo = { value: Mundo.texSolo }; 
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERTICE)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n int qual = int( peca.x + 0.5 ); mat4 daPeca = pecas[ qual ];\n vNl = objectNormal;\n'
          + ' if ( estado.z > 0.0 && qual != 1 && qual != 2 && qual != 3 && qual != 4 ) objectNormal += amassar( position * 1.7 ) * estado.z * 0.35;\n objectNormal = mat3( daPeca ) * objectNormal;')
        .replace('#include <begin_vertex>', 'vec3 transformed = position; vLoc = position;\n'
          // batido: a lataria entra em ondas, mais na frente
          + ' if ( estado.z > 0.0 && ( qual == 0 || qual == 6 ) ) transformed -= objectNormal * estado.z * 0.05 * ( 0.4 + smoothstep( 0.6, 1.9, position.z ) ) * max( amassar( position ).x + amassar( position ).y * 0.6, 0.0 );\n'
          + ' transformed = ( daPeca * vec4( transformed, 1.0 ) ).xyz; vMat = vec3( peca.y, peca.x > 0.5 && peca.x < 4.5 ? 0.42 : transformed.y, peca.x );');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PIXEL)
        .replace('#include <color_fragment>', ['#include <color_fragment>', '{',
          ' int mt = int( vMat.x + 0.5 ); vec3 an = abs( vNl );',
          ' vec2 q = an.x > an.y && an.x > an.z ? vLoc.zy : ( an.y > an.z ? vLoc.xz : vLoc.xy );',
          ' vec4 g1 = texture2D( texSolo, q * 0.31 + 0.13 ), g2 = texture2D( texSolo, q * 1.7 + 0.4 );',
          ' float lata = mt == 0 ? 1.0 : 0.0, metal = mt == 2 ? 1.0 : 0.0, fora = mt == 6 || mt == 8 ? 0.0 : 1.0;',
          ' brilhoV = mt == 0 ? 0.62 : mt == 2 ? 0.5 : mt == 5 ? 1.0 : mt == 3 || mt == 4 || mt == 7 || mt == 9 ? 0.7 : mt == 1 ? 0.1 : 0.05;',
          ' if ( mt == 0 ) diffuseColor.rgb *= tinta;',
          vidro ? '' : [
            // ferrugem: nasce embaixo e nas emendas, com a tinta estufada na borda
            ' float fe = g1.a * 0.75 + g1.b * 0.45 + ( g2.b - 0.5 ) * 0.35 + ( 1.0 - smoothstep( 0.25, 0.85, vMat.y ) ) * 0.12;',
            ' float lim = 1.02 - estado.x * 0.5, casca = smoothstep( lim - 0.05, lim - 0.01, fe ), nua = smoothstep( lim, lim + 0.05, fe ) * ( lata + metal * 0.7 );',
            ' diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 0.72 + vec3( 0.05, 0.03, 0.015 ), casca * lata );',
            ' diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.075, 0.03, 0.017 ), vec3( 0.23, 0.085, 0.03 ), g2.g ), nua );',
            // sol e chuva: a tinta queimada em cima, escorridos na vertical
            ' float risco = texture2D( texSolo, vec2( q.x * 2.9, q.y * 0.17 ) ).b;',
            ' diffuseColor.rgb *= 1.0 - lata * ( 1.0 - an.y ) * smoothstep( 0.52, 0.8, risco ) * 0.3;',
            ' float alto = smoothstep( 0.35, 0.9, vNl.y ) * fora; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.27, 0.235, 0.17 ), alto * ( 0.16 + 0.42 * smoothstep( 0.42, 0.75, g1.r * 0.5 + g2.r * 0.5 ) ) * min( estado.y * 1.3, 1.0 ) );',
            // barro: até a altura da roda, em respingos
            ' float ba = ( 1.0 - smoothstep( 0.12, 0.92, vMat.y + ( g1.b - 0.5 ) * 0.9 + ( g2.g - 0.5 ) * 0.5 ) ) * estado.y * fora;',
            ' diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.150, 0.098, 0.055 ) * ( 0.7 + 0.6 * g2.g ), min( ba, 0.93 ) );',
            ' brilhoV *= ( 1.0 - nua ) * ( 1.0 - min( ba * 1.3, 1.0 ) ) * ( 1.0 - alto * 0.5 ) * ( 0.65 + 0.35 * g2.a );'].join('\n'),
          '}'].join('\n'))
        .replace('#include <opaque_fragment>', [
          '{ int mt = int( vMat.x + 0.5 );',
          '#ifdef USE_FOG',
          ' vec3 vW = normalize( vNevoa ), nW = inverseTransformDirection( normal, viewMatrix ), rW = reflect( vW, nW );',
          ' float fr = 1.0 - max( -dot( vW, nW ), 0.0 ); fr *= fr; fr *= fr;',
          ' vec3 cr = ceuCor( vec3( rW.x, max( rW.y, 0.02 ), rW.z ) ); cr *= cr; cr *= rW.y < 0.0 ? 0.28 : ( 0.45 + 0.55 * smoothstep( 0.0, 0.25, rW.y ) );', // abaixo do horizonte reflete o chão
          vidro ? '' : ' if ( mt == 5 ) { outgoingLight *= 0.6; }',
          ' outgoingLight += cr * brilhoV * ( 0.07 + 0.55 * fr );',
          vidro ? [
            // vidro: poeira nos cantos, o arco limpo do limpador no para-brisa, trinca nos quebrados
            ' vec4 g = texture2D( texSolo, vLoc.xy * vec2( 0.5, 0.8 ) + vLoc.z * 0.3 ); float frente = step( 0.4, vNl.z ), sujo = 0.12 + 0.62 * smoothstep( 0.25, 0.85, g.a ) + 0.12 * g.g;',
            ' float arco = max( 1.0 - smoothstep( 0.50, 0.54, length( vLoc.xy - vec2( 0.32, limpador ) ) ), 1.0 - smoothstep( 0.46, 0.5, length( vLoc.xy - vec2( -0.28, limpador ) ) ) ); sujo *= 1.0 - 0.86 * arco * frente;',
            TRINCA,
            ' outgoingLight = mix( cr * ( 0.10 + 0.75 * fr ), outgoingLight * 0.34, sujo * 0.8 ) + tr * vec3( 0.32, 0.36, 0.36 ) * estado.z;',
            ' diffuseColor.a = clamp( 0.16 + sujo * 0.8 + fr * 0.45 + tr * 0.6, 0.0, 0.94 );'].join('\n') : '',
          '#endif',
          vidro ? '' : [
            ' if ( mt == 3 ) outgoingLight += vec3( 1.25, 1.02, 0.7 ) * luzes.x * ( vLoc.x > 0.0 && estado.z > 0.5 ? 0.0 : 1.0 );',
            ' else if ( mt == 4 ) outgoingLight += vec3( 1.5, 0.07, 0.03 ) * luzes.y;',
            ' else if ( mt == 8 ) outgoingLight += vec3( 0.14, 0.34, 0.2 ) * luzes.z;',
            ' else if ( mt == 9 ) outgoingLight += vec3( 0.9, 0.86, 0.74 ) * luzes.w;'].join('\n'),
          '}', '#include <opaque_fragment>'].join('\n'));
      if (vidro) sh.fragmentShader = sh.fragmentShader.replace('float brilhoV;', 'float brilhoV;\nuniform float limpador;\n');
    };
    material.customProgramCacheKey = function () { return vidro ? 'veiculo-vidro-3' : 'veiculo-2'; };
    return material;
  }

  // ── o vidro visto de dentro ──────────────────────────────────────────────────────────────
  // Em 1ª pessoa ele ocupa boa parte da tela: com o material de fora (luz, névoa e céu refletido em cada ponto) o S10+ quente
  // caía de 60 para 37 quadros. Aqui luz, reflexo, tom e cor de noite saem prontos dos CANTOS, já em cor de tela, e o ponto só faz
  // poeira, arco do limpador, trinca e gotas. Uma malha só: há um jogador.
  function texturaDeGotas() { // 16 × 16 gotas de 16 pontos: distância ao meio, altura dentro dela, tamanho e sorte
    var N = 256, K = 16, d = new Uint8Array(N * N * 4), r = Sorte.de(61, 7), i, j, x, y;
    for (j = 0; j < K; j++) for (i = 0; i < K; i++) {
      var ox = (r() - 0.5) * 0.42, oy = (r() - 0.5) * 0.42, tam = r() * 255, sorte = r() * 255;
      for (y = 0; y < 16; y++) for (x = 0; x < 16; x++) {
        var u = (x + 0.5) / 16 - 0.5 - ox, v = (y + 0.5) / 16 - 0.5 - oy, o = ((j * 16 + y) * N + i * 16 + x) * 4;
        d[o] = Math.min(255, Math.sqrt(u * u + v * v * 0.72) * 510); d[o + 1] = Math.max(0, Math.min(255, (0.5 - v) * 255)); d[o + 2] = tam; d[o + 3] = sorte;
      }
    }
    var tx = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true;
    return tx;
  }
  function criarDentro() {
    var m = new THREE.ShaderMaterial({
      name: 'veiculo-vidro-dentro', transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: true, toneMapped: false, vertexColors: true,
      uniforms: Palco.uniformes({ pecas: { value: null }, tinta: { value: null }, estado: { value: null }, limpador: { value: 0.9 }, varre: { value: 0 }, exposicao: { value: Palco.LUZ.exposicao }, texSolo: { value: Mundo.texSolo }, gotas: { value: texturaDeGotas() } }),
      vertexShader: ['#include <common>', VERTICE, 'uniform vec3 tinta; uniform vec3 luzSol; uniform vec3 luzCeu; uniform vec3 luzChao; uniform vec3 solDir;',
        'varying vec3 vSujo; varying vec3 vReflexo; varying vec3 vClaro; varying vec2 vFrOlho; varying vec2 vQ;', '#include <fog_pars_vertex>',
        THREE.ShaderChunk.tonemapping_pars_fragment, 'uniform float fogNear; uniform float fogFar; uniform vec4 clima[ 9 ];', Palco.NEVOA_GLSL, Palco.LUZES_GLSL, Palco.TUNEL_GLSL,
        'vec3 naTela( vec3 c ) { c = ACESFilmicToneMapping( c ); return mix( pow( c, vec3( 0.41666 ) ) * 1.055 - 0.055, c * 12.92, vec3( lessThanEqual( c, vec3( 0.0031308 ) ) ) ); }',
        'void main() {', ' int qual = int( peca.x + 0.5 ); mat4 daPeca = pecas[ qual ]; vec3 objectNormal = normal; vNl = normal; vLoc = position; vMat = vec3( peca.y, 0.0, peca.x );',
        ' vec3 transformed = position; if ( estado.z > 0.0 && ( qual == 0 || qual == 6 ) ) { objectNormal += amassar( position * 1.7 ) * estado.z * 0.35; objectNormal = mat3( daPeca ) * objectNormal; transformed -= objectNormal * estado.z * 0.05 * ( 0.4 + smoothstep( 0.6, 1.9, position.z ) ) * max( amassar( position ).x + amassar( position ).y * 0.6, 0.0 ); } else objectNormal = mat3( daPeca ) * objectNormal;',
        ' transformed = ( daPeca * vec4( transformed, 1.0 ) ).xyz; vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 ); gl_Position = projectionMatrix * mvPosition;',
        '#include <fog_vertex>',
        ' vec3 vW = normalize( vNevoa ), n = normalize( mat3( modelMatrix ) * objectNormal ), aqui = cameraPosition + vNevoa; if ( dot( n, vW ) > 0.0 ) n = -n;',
        ' vec3 rW = reflect( vW, n ), cr = ceuCor( vec3( rW.x, max( rW.y, 0.02 ), rW.z ) ); cr *= cr; cr *= rW.y < 0.0 ? 0.28 : ( 0.45 + 0.55 * smoothstep( 0.0, 0.25, rW.y ) );',
        ' float fr = 1.0 - max( -dot( vW, n ), 0.0 ); fr *= fr; fr *= fr;',
        ' vec2 nt = noTunel( aqui ); vec3 cor = color.rgb * ( peca.y < 0.5 ? tinta : vec3( 1.0 ) ), luz = ( luzSol * max( dot( n, solDir ), 0.0 ) * nt.y + mix( luzChao, luzCeu, n.y * 0.5 + 0.5 ) * nt.x ) * ( 1.0 - 0.18 * clima[ 0 ].x ) + luzesDePerto( aqui, n );',
        ' vSujo = naTela( ( cor * luz + cr * ( 0.07 + 0.55 * fr ) ) * 0.34 ); vReflexo = naTela( cr * ( 0.10 + 0.75 * fr ) );',
        ' vec3 claro = ceuCor( vec3( 0.0, 0.5, 1.0 ) ); vClaro = naTela( claro * claro ) * sqrt( nt.x );',
        ' vFrOlho = vec2( fr, clima[ 8 ].w * ( 1.0 - smoothstep( 0.02, 0.3, acesoAqui ) ) );',
        ' vQ = abs( normal.x ) > 0.6 ? position.zy : vec2( position.x, position.y * 1.5 );', '}'].join('\n').replace(/toneMappingExposure/g, 'exposicao'),
      fragmentShader: ['uniform vec4 estado; uniform float limpador; uniform float varre; uniform float tempo; uniform vec4 clima[ 9 ]; uniform sampler2D texSolo; uniform sampler2D gotas;',
        'varying vec3 vLoc; varying vec3 vNl; varying vec3 vSujo; varying vec3 vReflexo; varying vec3 vClaro; varying vec2 vFrOlho; varying vec2 vQ;',
        'void main() {',
        ' vec4 t = texture2D( texSolo, vLoc.xy * vec2( 0.5, 0.8 ) + vLoc.z * 0.3 ); float frente = step( 0.4, vNl.z ), arco = 0.0, sujo = 0.12 + 0.62 * smoothstep( 0.25, 0.85, t.a ) + 0.12 * t.g;',
        ' if ( frente > 0.5 ) { arco = max( 1.0 - smoothstep( 0.50, 0.54, length( vLoc.xy - vec2( 0.32, limpador ) ) ), 1.0 - smoothstep( 0.46, 0.5, length( vLoc.xy - vec2( -0.28, limpador ) ) ) ); sujo *= 1.0 - 0.86 * arco; }',
        ' vec3 c = mix( vReflexo, vSujo, sujo * 0.8 ); float a = 0.16 + sujo * 0.42 + vFrOlho.x * 0.45;',
        TRINCA, ' if ( estado.z > 0.0 ) { c = mix( c, max( c, vec3( 0.58, 0.62, 0.62 ) ), min( tr * estado.z, 1.0 ) ); a += tr * 0.6; }',
        ' a = min( a, 0.94 );',
        // chuva: gotas paradas que engordam e somem, e as que escorrem. Onde a palheta passa ficam poucas
        ' if ( clima[ 8 ].y > 0.02 && estado.w > 0.5 ) {',
        '  float ch = clima[ 8 ].y, cabe = ( 0.3 + 0.6 * ch ) * ( 1.0 - 0.8 * arco * varre ), g = 0.0, luz = 0.0;',
        '  vec4 r = texture2D( gotas, vQ * 1.6875 ); float raio = ( 0.2 + 0.4 * r.b ) * fract( r.a - tempo * ( 0.1 + 0.2 * r.b ) );',
        '  if ( r.a < cabe ) { g = 1.0 - smoothstep( raio * 0.7, raio, r.r ); luz = 0.5 + ( r.g - 0.5 ) / max( raio, 0.02 ); }',
        '  vec2 k = vec2( vQ.x * 11.0, vQ.y * 2.6 ), i; i.x = floor( k.x ); vec2 s = fract( i.x * vec2( 0.75487767, 0.56984029 ) ); k.y += tempo * ( 0.35 + 0.9 * s.x ) + s.y * 9.0; i.y = floor( k.y );',
        '  s = fract( s.yx * 7.31 + i.y * vec2( 0.61803399, 0.75487767 ) );',
        '  if ( s.x < cabe * 0.55 ) { vec2 o = k - i - 0.5; o.x += ( s.y - 0.5 ) * 0.5 + sin( k.y * 5.0 + s.y * 6.0 ) * 0.06; float cauda = ( 1.0 - smoothstep( 0.03, 0.09, abs( o.x ) ) ) * smoothstep( -0.42, -0.36, o.y ) * ( 1.0 - smoothstep( -0.3, 0.45, o.y ) ); if ( cauda > g ) { luz = 0.45 + 0.4 * smoothstep( -0.3, -0.42, o.y ); g = cauda * 0.8; } }',
        '  c = mix( c, vClaro * ( 0.6 + 0.5 * luz ), g * 0.8 ); a = max( a, g * ( 0.35 + 0.4 * luz ) );',
        ' }',
        ' float lu = dot( c, vec3( 0.3, 0.59, 0.11 ) ); c = mix( c, lu * vec3( 0.80, 1.0, 1.32 ), vFrOlho.y * ( 1.0 - smoothstep( 0.4, 0.7, lu ) ) );',
        ' gl_FragColor = vec4( c, a );', '}'].join('\n'),
    });
    dentro = new THREE.Mesh(vagas[0].vidro.geometry, m); dentro.name = 'veiculo-vidro-dentro'; dentro.matrixAutoUpdate = false; dentro.visible = false; dentro.renderOrder = 3; dentro.frustumCulled = false; dentro.userData.semSombra = true;
    dentro.material.uniforms.pecas.value = vagas[0].U.pecas.value; dentro.material.uniforms.tinta.value = vagas[0].U.tinta.value; dentro.material.uniforms.estado.value = vagas[0].U.estado.value;
    Palco.cena.add(dentro);
  }

  function criarVaga(k) {
    var U = { pecas: { value: new Float32Array(11 * 16) }, tinta: { value: new THREE.Color(0xffffff) }, estado: { value: new THREE.Vector4(0, 0, 0, 0) }, luzes: { value: new THREE.Vector4(0, 0, 0, 0) }, limpador: { value: 0.9 } };
    for (var i = 0; i < 11; i++) _m.identity().toArray(U.pecas.value, i * 16);
    var g = Malhas.dirigivel('sedan', 0), gv = Malhas.dirigivel('sedan', 2);
    var m = new THREE.Mesh(g.corpo, vestir(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), U, false));
    var v = new THREE.Mesh(gv.vidro, vestir(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), U, true));
    m.name = 'veiculo'; v.name = 'veiculo-vidro'; m.material.name = 'veiculo'; v.material.name = 'veiculo-vidro';
    m.matrixAutoUpdate = v.matrixAutoUpdate = false; m.visible = v.visible = false; v.renderOrder = 3; m.castShadow = true; v.userData.semSombra = true;
    m.frustumCulled = v.frustumCulled = true;
    Palco.cena.add(m); Palco.cena.add(v);
    return { malha: m, vidro: v, U: U, geo: g, M: m.matrix, P: U.pecas.value, id: 'sedan', nivel: 0, n: k };
  }

  // Sombra de carro: retângulo de cantos moles. Uma instância por vaga.
  function criarSombra() {
    var N = 48, d = new Uint8Array(N * N * 4), i, j;
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
      var u = Math.abs(i / (N - 1) * 2 - 1), w = Math.abs(j / (N - 1) * 2 - 1), ex = Math.max(0, u - 0.3) / 0.7, ez = Math.max(0, w - 0.55) / 0.45, r = Math.min(1, Math.sqrt(ex * ex + ez * ez)), o = (j * N + i) * 4;
      r = 1 - r; r = r * r * (3 - 2 * r); d[o] = d[o + 1] = d[o + 2] = 0; d[o + 3] = Math.round(r * 205);
    }
    var tex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    var g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    sombra = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), VAGAS);
    for (i = 0; i < VAGAS; i++) sombra.setMatrixAt(i, NADA);
    sombra.name = 'veiculo-sombra'; sombra.frustumCulled = false; sombra.count = 0; sombra.visible = false; sombra.matrixAutoUpdate = false; sombra.renderOrder = 1; sombra.userData.semSombra = true;
    Palco.cena.add(sombra);
  }

  // Luz dos faróis: um leque no chão à frente e um halo em cada lâmpada. Só existe com o farol aceso no escuro.
  function criarFacho() {
    var p = [], t = [], N = 8, i, k;
    function q(a, b, c, d, tipo) { [a, b, c, a, c, d].forEach(function (v) { p.push(v[0], v[1], v[2]); t.push(v[3], v[4], tipo); }); }
    for (i = 0; i < N; i++) { var z0 = 0.4 + 17 * Math.pow(i / N, 1.5), z1 = 0.4 + 17 * Math.pow((i + 1) / N, 1.5), w0 = 0.9 + z0 * 0.42, w1 = 0.9 + z1 * 0.42; q([-w0, 0, z0, -1, i / N], [w0, 0, z0, 1, i / N], [w1, 0, z1, 1, (i + 1) / N], [-w1, 0, z1, -1, (i + 1) / N], 0); }
    for (i = 0; i < 4; i++) q([i, 0, 0, -1, -1], [i, 0, 0, 1, -1], [i, 0, 0, 1, 1], [i, 0, 0, -1, 1], i < 2 ? 1 : 2);
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv3', new THREE.Float32BufferAttribute(t, 3));
    var m = new THREE.ShaderMaterial({
      uniforms: Palco.uniformes({ forca: { value: 0 }, trava: { value: 0 }, bicos: { value: new Float32Array(12) }, inclinacao: { value: new Float32Array(N + 1) } }),
      vertexShader: 'attribute vec3 uv3; varying vec3 vU; uniform vec3 bicos[ 4 ]; uniform float inclinacao[ ' + (N + 1) + ' ];\n#include <fog_pars_vertex>\nvoid main() { vU = uv3; vec4 mvPosition;\n'
        + ' if ( uv3.z < 0.5 ) { vec3 p = position; p.y += inclinacao[ int( uv3.y * ' + N + '.0 + 0.5 ) ]; mvPosition = modelViewMatrix * vec4( p, 1.0 ); }\n'
        + ' else { mvPosition = modelViewMatrix * vec4( bicos[ int( position.x + 0.5 ) ], 1.0 ); mvPosition.xy += uv3.xy * ( uv3.z < 1.5 ? 0.62 : 0.4 ); mvPosition.z += 0.12; }\n gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: 'varying vec3 vU; uniform float forca; uniform float trava;\n#include <fog_pars_fragment>\nvoid main() { vec3 c; float a;\n'
        + ' if ( vU.z < 0.5 ) { float x = abs( vU.x ); a = ( 1.0 - smoothstep( 0.25, 1.0, x ) ) * smoothstep( 0.0, 0.12, vU.y ) * ( 1.0 - smoothstep( 0.35, 1.0, vU.y ) ) * 0.42; c = vec3( 1.0, 0.86, 0.6 ) * forca; }\n'
        + ' else { float r = length( vU.xy ); a = max( 1.0 - r, 0.0 ); a = a * a * a; c = vU.z < 1.5 ? vec3( 1.0, 0.88, 0.62 ) * forca * 0.9 : vec3( 1.0, 0.12, 0.05 ) * ( forca * 0.3 + trava * 0.5 ); }\n'
        + ' float nd = length( vNevoa ); gl_FragColor = vec4( c * a * ( 1.0 - clamp( ( nd - fogNear ) / ( fogFar - fogNear ), 0.0, 1.0 ) ), 1.0 ); }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    });
    facho = new THREE.Mesh(g, m); facho.name = 'veiculo-facho'; facho.frustumCulled = false; facho.matrixAutoUpdate = false; facho.visible = false; facho.renderOrder = 5; facho.userData.semSombra = true;
    Palco.cena.add(facho);
  }

  function iniciar() {
    for (var i = 0; i < VAGAS; i++) vagas.push(criarVaga(i));
    criarDentro(); criarSombra(); criarFacho();
    pronto = true;
  }

  // ── um quadro ────────────────────────────────────────────────────────────────────────────
  // Q = { id, x, y, z, rumo, arfaChao, rolaChao, inclina (deita na curva), corpoY, corpoArfa, corpoRola (molas),
  //   dir (-1..1, + = esquerda), roda [y das 4, em relação ao chão do veículo], gira [ângulo das 4], some [1 = falta a roda],
  //   porta 0..1, malas 0..1 (tampa), varre (ângulo das palhetas), limpa 0..1 (há quanto elas trabalham), pedal (rad), tinta, ferrugem, barro, estrago, farol, freio, painel, re, primeira }
  function pecaEm(P, k, M) { M.toArray(P, k * 16); }
  function giroNoEixo(px, py, pz, inclina, ang, saida) { // gira `ang` em torno do eixo que sai de (px,py,pz) inclinado `inclina` para trás
    saida.makeTranslation(px, py, pz); _b.makeRotationX(-inclina); saida.multiply(_b); _b.makeRotationY(ang); saida.multiply(_b);
    _b.makeRotationX(inclina); saida.multiply(_b); _b.makeTranslation(-px, -py, -pz); saida.multiply(_b);
    return saida;
  }
  var corpoM = new THREE.Matrix4(), volanteM = new THREE.Matrix4(), pedalM = new THREE.Matrix4();
  /** Monta a matriz do veículo e das peças na vaga `k`. */
  function desenhar(k, Q, nivel) {
    var S = vagas[k], G = S.geo, P = S.P, i, r;
    if (S.id !== Q.id || S.nivel !== nivel) {
      G = Malhas.dirigivel(Q.id, nivel); S.id = Q.id; S.nivel = nivel; S.geo = G; S.malha.geometry = G.corpo;
      if (G.vidro) S.vidro.geometry = G.vidro;
    }
    S.M.makeTranslation(Q.x, Q.y, Q.z); _a.makeRotationY(Q.rumo); S.M.multiply(_a); _a.makeRotationX(-Q.arfaChao); S.M.multiply(_a); _a.makeRotationZ(Q.rolaChao - Q.inclina); S.M.multiply(_a);
    // carroceria sobre as molas: gira em torno do meio, na altura dos eixos
    corpoM.makeTranslation(0, G.raio + Q.corpoY, 0); _a.makeRotationX(-Q.corpoArfa); corpoM.multiply(_a); _a.makeRotationZ(-Q.corpoRola); corpoM.multiply(_a); _a.makeTranslation(0, -G.raio, 0); corpoM.multiply(_a);
    pecaEm(P, 0, corpoM);
    var esterco = Q.dir * (G.duas ? 0.62 : 0.56);
    if (G.duas) giroNoEixo(G.eixoDirecao[0], G.eixoDirecao[1], G.eixoDirecao[2], G.eixoDirecao[3], Q.guidao, volanteM);
    else { var V = G.volante; if (V) giroNoEixo(V.x, V.y, V.z, Math.PI / 2 - V.inclina, Q.guidao, volanteM); else volanteM.identity(); }
    _m.multiplyMatrices(corpoM, volanteM); pecaEm(P, 5, _m);
    // porta: dobradiça na frente
    _m.makeTranslation(G.porta ? G.porta.x : 0, 0, G.porta ? G.porta.z : 0); _a.makeRotationY(-1.15 * Q.porta); _m.multiply(_a); _a.makeTranslation(G.porta ? -G.porta.x : 0, 0, G.porta ? -G.porta.z : 0); _m.multiply(_a); _m.premultiply(corpoM); pecaEm(P, 6, _m);
    if (G.pedivela) { pedalM.makeTranslation(0, G.pedivela.y, G.pedivela.z); _a.makeRotationX(Q.pedal); pedalM.multiply(_a); _a.makeTranslation(0, -G.pedivela.y, -G.pedivela.z); pedalM.multiply(_a); } else pedalM.identity();
    _m.multiplyMatrices(corpoM, pedalM); pecaEm(P, 7, _m);
    // tampa do porta-malas: dobradiça junto do vidro; palhetas: giram no plano do para-brisa
    if (G.tampa && Q.malas > 0) { _m.makeTranslation(0, G.tampa.y, G.tampa.z); _a.makeRotationX(1.12 * Q.malas); _m.multiply(_a); _a.makeTranslation(0, -G.tampa.y, -G.tampa.z); _m.multiply(_a); _m.premultiply(corpoM); pecaEm(P, 8, _m); } else pecaEm(P, 8, corpoM);
    for (i = 0; i < 2; i++) {
      if (!G.palhetas || !(Q.varre > 0)) { pecaEm(P, 9 + i, corpoM); continue; }
      var pi = G.palhetas.pinos[i]; _v.fromArray(G.palhetas.normal); _m.makeTranslation(pi[0], pi[1], pi[2]); _a.makeRotationAxis(_v, Q.varre); _m.multiply(_a); _a.makeTranslation(-pi[0], -pi[1], -pi[2]); _m.multiply(_a); _m.premultiply(corpoM); pecaEm(P, 9 + i, _m);
    }
    if (G.carga) pecaEm(P, G.carga, Q.carga ? corpoM : NADA);
    for (i = 0; i < 4; i++) {
      r = G.rodas[G.duas ? (i < 2 ? 0 : 1) : i];
      if (Q.some[i]) { pecaEm(P, i + 1, NADA); continue; }
      _m.makeTranslation(r.x, r.y + Q.roda[i], r.z);
      if (G.duas) { if (i === 0) { _m.multiplyMatrices(volanteM, _m); } }
      else { if (r.dir) { _a.makeRotationY(esterco); _m.multiply(_a); } if (r.x < 0) { _a.makeRotationY(Math.PI); _m.multiply(_a); } }
      _a.makeRotationX(!G.duas && r.x < 0 ? -Q.gira[i] : Q.gira[i]); _m.multiply(_a);
      pecaEm(P, i + 1, _m);
    }
    S.U.tinta.value.setHex(Q.tinta); S.U.estado.value.set(Q.ferrugem, Q.barro, Q.estrago, Q.primeira ? Palco.q.nome === 'baixa' ? 0.4 : 1 : 0); S.U.luzes.value.set(Q.farol, Q.freio, Q.painel, Q.re);
    S.U.limpador.value = Q.id === 'picape' ? 1.08 : 0.9; 
    S.malha.visible = true; S.malha.matrixWorldNeedsUpdate = true;
    var comVidro = !!G.vidro;
    if (comVidro && Q.primeira) { // de dentro, o vidro leve no lugar do outro
      var W = dentro.material.uniforms; dentro.geometry = S.vidro.geometry; W.pecas.value = S.P; W.tinta.value = S.U.tinta.value; W.estado.value = S.U.estado.value; W.limpador.value = S.U.limpador.value; W.varre.value = Q.limpa || 0;
      dentro.matrix.copy(S.M); dentro.matrixWorldNeedsUpdate = true; dentro.visible = true; comVidro = false;
    }
    S.vidro.visible = comVidro; if (comVidro) { S.vidro.matrix.copy(S.M); S.vidro.matrixWorldNeedsUpdate = true; }
    // sombra no chão, deitada na ladeira dele
    _m.copy(S.M); if (G.duas) { _m.makeTranslation(Q.x, Q.y, Q.z); _a.makeRotationY(Q.rumo); _m.multiply(_a); _a.makeRotationX(-Q.arfaChao); _m.multiply(_a); }
    _a.makeTranslation(G.duas ? -Math.sin(Q.inclina) * 0.4 : 0, 0.035 - Q.alto, (G.capo + G.malas) / 2); _m.multiply(_a); _a.makeScale(G.largura * (G.duas ? 1.3 : 1.42), 1, G.comprimento * 1.16); _m.multiply(_a);
    sombra.setMatrixAt(k, _m); usadas = Math.max(usadas, k + 1);
    return S;
  }
  var usadas = 0;
  function comecar() { usadas = 0; for (var i = 0; i < VAGAS; i++) { vagas[i].malha.visible = vagas[i].vidro.visible = false; sombra.setMatrixAt(i, NADA); } facho.visible = dentro.visible = false; }
  function terminar() { sombra.count = usadas; sombra.visible = usadas > 0; sombra.instanceMatrix.needsUpdate = true; }
  /** Acende o leque do chão e os halos para a vaga `k` (já desenhada com o quadro Q). */
  function acender(k, Q, forca, trava) {
    var G = vagas[k].geo, u = facho.material.uniforms, B = u.bicos.value, I = u.inclinacao.value, sx = Math.sin(Q.rumo), cx = Math.cos(Q.rumo), i, n = I.length - 1, E = facho.matrix.elements;
    // sem a deitada da moto: o leque fica no chão
    facho.matrix.makeTranslation(Q.x, Q.y, Q.z); _a.makeRotationY(Q.rumo); facho.matrix.multiply(_a); _a.makeRotationX(-Q.arfaChao); facho.matrix.multiply(_a); _a.makeTranslation(0, 0, G.capo); facho.matrix.multiply(_a); facho.matrixWorldNeedsUpdate = true;
    var lx = G.duas ? 0 : Q.id === 'picape' ? 0.64 : 0.545, ly = Q.id === 'moto' ? 0.915 : G.duas ? 0.88 : Q.id === 'picape' ? 0.825 : 0.628, ty = G.duas ? 0.77 : Q.id === 'picape' ? 0.81 : 0.67, si = Math.sin(Q.inclina), ci = Math.cos(Q.inclina);
    for (i = 0; i < 2; i++) {
      B[i * 3] = (i ? -lx : lx) + si * ly; B[i * 3 + 1] = ly * ci; B[i * 3 + 2] = G.duas ? -0.3 : 0.04;
      B[6 + i * 3] = (i ? -1 : 1) * (G.duas ? 0 : lx + 0.1) + si * ty; B[7 + i * 3] = ty * ci; B[8 + i * 3] = G.malas - G.capo - (G.duas ? 0.14 : 0.06);
    }
    for (i = 0; i <= n; i++) {   // o leque acompanha o chão à frente
      var d = 0.4 + 17 * Math.pow(i / n, 1.5), L = G.capo + d;
      I[i] = Math.max(-3, Math.min(3, Mundo.altura(Q.x + sx * L, Q.z + cx * L) + (typeof Estradas !== 'undefined' && Estradas.capa ? Estradas.capa(Q.x + sx * L, Q.z + cx * L) : 0) + 0.07 - (E[13] + E[9] * d)));
    }
    u.forca.value = forca; u.trava.value = trava; facho.visible = forca > 0.02 || trava > 0.02;
  }

  // ── o corpo do jogador ───────────────────────────────────────────────────────────────────
  // Nada de pose decorada: cada mão e cada pé tem um LUGAR (o aro do volante, o pedal, o chão) e o cotovelo e o joelho
  // saem da conta. Assim o braço acompanha o volante e a perna o pedal, em qualquer veículo e em qualquer mistura.
  var alvo = { quadril: [0, 0, 0], arfa: 0, vira: 0, rola: 0, cabeca: [0, 0, 0], mao: [[0, 0, 0], [0, 0, 0]], pe: [[0, 0, 0], [0, 0, 0]], peArfa: [0, 0], joelho: 0.12, cotovelo: 0.45 };
  var tronco = new THREE.Matrix4(), mundoM = new THREE.Matrix4(), S0 = new THREE.Vector3(), T0 = new THREE.Vector3(), U0 = new THREE.Vector3(), F0 = new THREE.Vector3(), X0 = new THREE.Vector3(), Z0 = new THREE.Vector3(), PO = new THREE.Vector3();
  var membros = [], canelas = [0, 0];
  for (var qi = 0; qi < 8; qi++) membros.push(new THREE.Matrix4());
  function base(x, y, z, o, saida) { saida.set(x.x, y.x, z.x, o.x, x.y, y.y, z.y, o.y, x.z, y.z, z.z, o.z, 0, 0, 0, 1); }
  /** Dois ossos (a, b) de S0 até T0 com a dobra puxada para PO. `frente`: 1 = a dobra leva o 2º osso para +Z (braço), -1 = para trás (perna). */
  function dobrar(a, b, frente, m1, m2) {
    U0.subVectors(T0, S0); var d = U0.length() || 1e-4, max = (a + b) * 0.998, min = Math.abs(a - b) + 0.02; U0.multiplyScalar(1 / d);
    d = Math.max(min, Math.min(max, d));
    var ca = (a * a + d * d - b * b) / (2 * a * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
    PO.addScaledVector(U0, -PO.dot(U0)); if (PO.lengthSq() < 1e-6) PO.set(0, 0, 1); PO.normalize();
    // cotovelo ou joelho
    _v.copy(S0).addScaledVector(U0, a * ca).addScaledVector(PO, a * sa);
    F0.copy(U0).multiplyScalar(d).add(S0).sub(_v).normalize();                       // 2º osso
    U0.subVectors(_v, S0).normalize();                                             // 1º osso
    Z0.copy(PO).multiplyScalar(-frente); Z0.addScaledVector(U0, -Z0.dot(U0)); if (Z0.lengthSq() < 1e-6) Z0.set(0, 0, 1); Z0.normalize();
    U0.multiplyScalar(-1); X0.crossVectors(U0, Z0).normalize(); base(X0, U0, Z0, S0, m1);
    F0.multiplyScalar(-1); Z0.crossVectors(X0, F0).normalize(); base(X0, F0, Z0, _v, m2);
    F0.multiplyScalar(-1);
  }
  function resolverCorpo() {
    var A = alvo, B = Malhas.BONECO, s, k, cy = Math.cos(A.vira), sy = Math.sin(A.vira);
    tronco.makeTranslation(A.quadril[0], A.quadril[1], A.quadril[2]); _a.makeRotationY(A.vira); tronco.multiply(_a); _a.makeRotationZ(A.rola); tronco.multiply(_a); _a.makeRotationX(A.arfa); tronco.multiply(_a);
    for (k = 0; k < 2; k++) {
      s = k ? -1 : 1;
      S0.set(s * B.ombroX, B.ombro, 0).applyMatrix4(tronco); T0.set(A.mao[k][0], A.mao[k][1], A.mao[k][2]);
      PO.set(s * A.cotovelo * cy - 0.25 * sy, -1, -0.25 * cy - s * A.cotovelo * sy);
      dobrar(B.braco, B.mao, 1, membros[k], membros[2 + k]);
      S0.set(A.quadril[0] + s * B.quadrilX * cy, A.quadril[1], A.quadril[2] - s * B.quadrilX * sy); T0.set(A.pe[k][0], A.pe[k][1], A.pe[k][2]);
      PO.set(s * A.joelho * cy + 0.75 * sy, 0.8, 0.75 * cy - s * A.joelho * sy);
      dobrar(B.perna, 0.37, -1, membros[4 + k], membros[6 + k]);
      canelas[k] = A.peArfa[k] - Math.atan2(-(F0.x * sy + F0.z * cy), -F0.y);
    }
  }
  function pesNoLugar(pose) { pose.canelaEp = canelas[0]; pose.canelaDp = canelas[1]; }
  var ORDEM = [0, 1, 2, 3, 6, 7, 8, 9]; // em que parte de Malhas entra cada um: tronco vai à parte
  /** Põe o boneco `b` no lugar que `alvo` descreve, dentro do veículo da vaga `k` (ou da matriz M). */
  /** Encolhe a peça num ponto (a junta `J`): some, e a pele que a liga à vizinha não estica até a origem do mundo. */
  function sumir(L, J) { var e = J.elements, x = e[12], y = e[13], z = e[14]; L.fill(0); L[12] = x; L[13] = y; L[14] = z; L[15] = 1; }
  function sentar(b, k, semCabeca, soMaos) {
    resolverCorpo();
    b.saltar(0); b.por(0, 'parado', 0, 0, 0, 0, 0, 1, pesNoLugar);
    mundoM.fromArray(vagas[k].P, 0); mundoM.premultiply(vagas[k].M);
    // cabeça, tronco, braços, pernas, antebraços, canelas (ordem de Malhas.BONECO.ordem)
    var L = b.lugares, B = Malhas.BONECO, i, W = mundoM;
    _m.makeTranslation(0, B.pescoco, 0); _m.premultiply(tronco);
    if (semCabeca) { _m.premultiply(W); sumir(L[0], _m); } else { _a.makeRotationX(-alvo.arfa + alvo.cabeca[0]); _b.makeRotationY(alvo.cabeca[1]); _m.multiply(_b); _m.multiply(_a); _a.makeRotationZ(alvo.cabeca[2]); _m.multiply(_a); _m.premultiply(W); _m.toArray(L[0], 0); }
    _m.multiplyMatrices(W, tronco); if (soMaos) sumir(L[1], _m); else _m.toArray(L[1], 0);
    for (i = 0; i < 2; i++) {
      _m.multiplyMatrices(W, membros[i]).toArray(L[2 + i], 0); _m.multiplyMatrices(W, membros[4 + i]).toArray(L[4 + i], 0);
      _m.multiplyMatrices(W, membros[2 + i]).toArray(L[6 + i], 0); if (soMaos) sumir(L[2 + i], _m); _m.multiplyMatrices(W, membros[6 + i]).toArray(L[8 + i], 0);
    }
    b.compor(null);
  }
  /** Ponto do veículo da vaga `k` (já com as molas) no mundo. */
  function ponto(k, x, y, z, saida, semMolas) { saida.set(x, y, z); if (!semMolas) { _m.fromArray(vagas[k].P, 0); saida.applyMatrix4(_m); } return saida.applyMatrix4(vagas[k].M); }
  function matriz(k, saida) { saida.fromArray(vagas[k].P, 0); return saida.premultiply(vagas[k].M); }
  function volanteEm(k, ang, saida) { // ponto do aro no ângulo `ang`, no referencial da carroceria
    var G = vagas[k].geo, V = G.volante, u = Math.sin(ang) * G.volanteR, v = Math.cos(ang) * G.volanteR; saida[0] = V.x + u; saida[1] = V.y + v * Math.cos(V.inclina) + 0.012; saida[2] = V.z + v * Math.sin(V.inclina) - 0.015;
  }
  function noGuidao(k, x, y, z, ang, saida) { var E = vagas[k].geo.eixoDirecao; giroNoEixo(E[0], E[1], E[2], E[3], ang, _m); _v.set(x, y, z).applyMatrix4(_m); saida[0] = _v.x; saida[1] = _v.y; saida[2] = _v.z; }

  function descartar() {
    vagas.forEach(function (S) { Palco.cena.remove(S.malha); Palco.cena.remove(S.vidro); S.malha.material.dispose(); S.vidro.material.dispose(); }); vagas.length = 0;
    if (dentro) { Palco.cena.remove(dentro); dentro.material.uniforms.gotas.value.dispose(); dentro.material.dispose(); dentro = null; }
    [sombra, facho].forEach(function (m) { if (!m) return; Palco.cena.remove(m); m.geometry.dispose(); if (m.material.map) m.material.map.dispose(); m.material.dispose(); if (m.dispose) m.dispose(); }); sombra = facho = null; pronto = false;
  }
  return { VAGAS: VAGAS, iniciar: iniciar, comecar: comecar, desenhar: desenhar, terminar: terminar, acender: acender, alvo: alvo, sentar: sentar, ponto: ponto, matriz: matriz, volanteEm: volanteEm, noGuidao: noGuidao, descartar: descartar,
    get pronto() { return pronto; }, vaga: function (k) { return vagas[k]; } };
})();
