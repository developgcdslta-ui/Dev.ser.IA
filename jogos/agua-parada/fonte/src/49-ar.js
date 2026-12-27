// Ar: o que se mexe no vale sem ninguém. Urubus rodando longe, folhas no vento, insetos e poeira contra
// o sol, e a neblina baixa deitada sobre a água e as baixadas. E mais: papel solto nas ruas, redemoinho na
// estrada, fumaça no horizonte (alguém queimou alguma coisa), moscas no lixo, libélula na beira da água,
// vagalume quando escurece e a roda que o peixe deixa.
//
// UMA malha e UMA chamada de desenho. Tudo anda no vertex shader pelo `tempo`; o JavaScript só escolhe
// ONDE: a neblina quando o jogador troca de pedaço, e uma vez por segundo o lixo, a água e o redemoinho.
// Na qualidade baixa não existe (QUALIDADES.*.ar).
var Ar = (function () {
  var NEB = 26, URUBU = 7, FOLHAS = 34, INSETOS = 70, TAM = 64;
  var PAPEIS = 14, PO = 24, FUMACA = 9, MOSCAS = 10, LIBELULAS = 3, VAGALUMES = 34, ANEIS = 3;
  var A = { malha: null, cx: 1e9, cz: 1e9, neblinas: 0, mudou: -1, vila: 0, relogio: 0, antes: 0, lixos: null, pe: 20, idade: -1, dura: 11, prox: 0, px: 1e9, pz: 1e9 };
  var U = null;                                                        // uniforms próprios, preenchidos em `material`
  var P = [], D = [], T = [];
  // canto da figura (x, y, z), sorteio e, em `aTipo`: 0 neblina, 1 urubu, 2 folha, 3 inseto, 4 papel, 5 pó do
  // redemoinho, 6 fumaça, 7 mosca, 8 libélula, 9 vagalume, 10 roda de peixe; e a prioridade
  function v(x, y, z, a, b, c, d, tipo, prio) { P.push(x, y, z); D.push(a, b, c, d); T.push(tipo, prio); }
  function face(l, dados, tipo, prio) { for (var i = 0; i < l.length; i++) v(l[i][0], l[i][1], l[i][2], dados[0], dados[1], dados[2], dados[3], tipo, prio); }

  function montar() {
    var s = Sorte.de(48, 1, 7), i, k, Q = [[-1, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 0, 0], [1, 1, 0], [-1, 1, 0]];
    for (i = 0; i < NEB; i++) face(Q, [0, -1e4, 0, 1], 0, i / NEB);
    for (i = 0; i < URUBU; i++) {
      var d = [i < 4 ? 0 : 1, s(), s(), s()];
      for (k = -1; k <= 1; k += 2) face([[0, 0, 0.32], [k * 0.75, 0.10, 0.36], [k * 0.7, 0.10, -0.2], [0, 0, 0.32], [k * 0.7, 0.10, -0.2], [0, 0, -0.24], [k * 0.75, 0.10, 0.36], [k * 1.6, 0.34, 0.06], [k * 0.7, 0.10, -0.2]], d, 1, 0);
      face([[0, 0, 0.62], [0.16, 0, -0.6], [-0.16, 0, -0.6]], d, 1, 0);
    }
    for (i = 0; i < FOLHAS; i++) face([[-1, 0, 0], [0, 0.45, 0], [0, -0.45, 0], [0, 0.45, 0], [1, 0, 0], [0, -0.45, 0]], [s(), s(), s(), s()], 2, i / FOLHAS);
    for (i = 0; i < INSETOS; i++) face([[-1.7, -1, 0], [1.7, -1, 0], [0, 1.9, 0]], [s(), s(), s(), s()], 3, i / INSETOS);
    var C = [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, -1, 0], [1, 1, 0], [-1, 1, 0]], T3 = [[-1.7, -1, 0], [1.7, -1, 0], [0, 1.9, 0]];
    for (i = 0; i < PAPEIS; i++) face([[-1, -0.72, 0], [1, -0.72, 0], [1, 0.72, 0.25], [-1, -0.72, 0], [1, 0.72, 0.25], [-1, 0.72, 0]], [s(), s(), s(), s()], 4, i / PAPEIS);
    for (i = 0; i < PO; i++) face(C, [i / PO, s(), s(), s()], 5, 0);
    for (k = 0; k < 2; k++) for (i = 0; i < FUMACA; i++) face(C, [k, i / FUMACA, s(), s()], 6, 0);
    for (i = 0; i < MOSCAS; i++) face(T3, [s(), s(), s(), s()], 7, 0);
    for (i = 0; i < LIBELULAS; i++) {
      var g = [s(), s(), s(), s()];
      face([[-0.05, 0, 0.3], [0.05, 0, 0.3], [0, 0, -1]], g, 8, 0);
      for (k = -1; k <= 1; k += 2) { face([[0, 0.02, 0.16], [k * 1.0, 0.1, 0.34], [k * 0.95, 0.1, 0.12]], g, 8, 0); face([[0, 0.02, 0.04], [k * 0.95, 0.06, 0.06], [k * 0.85, 0.06, -0.16]], g, 8, 0); }
    }
    for (i = 0; i < VAGALUMES; i++) face(T3, [s(), s(), s(), s()], 9, i / VAGALUMES);
    for (i = 0; i < ANEIS; i++) face(C, [i, s(), s(), s()], 10, 0);
  }

  function material() {
    // noite 0..1; vila = papel solto; pe = redemoinho (x, y, z, força); lixo e agua = (x, y, z, 1 = existe); aneis = (x, y, z, quando nasceu)
    U = { ceu: { value: 1 }, noite: { value: 0 }, vila: { value: 0 }, pe: { value: new THREE.Vector4() }, lixo: { value: new THREE.Vector4() }, agua: { value: new THREE.Vector4() }, aneis: { value: [new THREE.Vector4(0, 0, 0, -99), new THREE.Vector4(0, 0, 0, -99), new THREE.Vector4(0, 0, 0, -99)] } };
    return new THREE.ShaderMaterial({
      name: 'ar', transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, fog: true, toneMapped: false,
      uniforms: Palco.uniformes({ quanto: { value: 1 }, altura: { value: 0 }, solo: { value: Mundo.texSolo }, vento: Vegetacao.vento, noite: U.noite, ceu: U.ceu, vila: U.vila, pe: U.pe, lixo: U.lixo, agua: U.agua, aneis: U.aneis }),
      vertexShader: [
        'attribute vec4 aDado; attribute vec2 aTipo; uniform float tempo; uniform float quanto; uniform float altura; uniform vec3 solDir; uniform float fogFar;',
        'uniform float noite; uniform float ceu; uniform float vila; uniform vec4 pe; uniform vec4 lixo; uniform vec4 agua; uniform vec4 aneis[ 3 ];',
        'varying vec4 vF; varying vec3 vL;', '#include <fog_pars_vertex>', Vegetacao.VENTO_GLSL,
        'float acaso( float n ) { return fract( sin( n * 12.9898 ) * 43758.5453 ); }',
        // volta para dentro da caixa em torno da câmera: o mesmo floco reaparece do outro lado
        'vec3 volta( vec3 p, vec3 lado ) { return cameraPosition + ( fract( ( p - cameraPosition ) / lado ) - 0.5 ) * lado; }',
        'void main() {',
        '  vec3 m, q = position; float a = 1.0; vF = vec4( q.xy, aTipo.x, 1.0 ); vL = vec3( 1.0 );',
        '  vec3 dir = vec3( viewMatrix[ 0 ][ 0 ], viewMatrix[ 1 ][ 0 ], viewMatrix[ 2 ][ 0 ] ), cima = vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] );',
        '  if ( aTipo.x < 0.5 ) {', // neblina: um véu em pé, virado para quem olha
        '    vec3 c = aDado.xyz; c.xz += vec2( sin( tempo * 0.05 + c.x ), cos( tempo * 0.04 + c.z ) ) * 2.5;',
        '    float d = distance( c.xz, cameraPosition.xz );',
        '    vec2 l = normalize( vec2( cameraPosition.z - c.z, c.x - cameraPosition.x ) );',
        '    m = c + vec3( l.x, 0.0, l.y ) * q.x * aDado.w * 9.0 + vec3( 0.0, q.y * aDado.w * 2.3, 0.0 );',
        '    a = smoothstep( 9.0, 24.0, d ) * ( 1.0 - smoothstep( 90.0, 130.0, d ) ); vL.xy = c.xz * 0.013 + tempo * 0.0016;',
        '  } else if ( aTipo.x < 1.5 ) {', // urubu: plana em roda; de vez em quando bate asa
        '    float v = 0.10 + aDado.y * 0.05, r = 16.0 + aDado.z * 26.0, g = tempo * v + aDado.w * 6.2832;',
        '    vec3 c = mix( vec3( 96.0, 62.0, -150.0 ), vec3( -190.0, 74.0, 20.0 ), aDado.x ) + vec3( cos( g ) * r, aDado.y * 26.0 + sin( g * 0.6 ) * 4.0, sin( g ) * r );',
        '    float bate = sin( tempo * 7.0 + aDado.w * 9.0 ) * smoothstep( 0.86, 1.0, sin( tempo * 0.23 + aDado.y * 40.0 ) );',
        '    q.y += abs( q.x ) * bate * 0.4;',
        '    vec3 fr = vec3( -sin( g ), 0.0, cos( g ) ), la = vec3( cos( g ) * 0.94, -0.34, sin( g ) * 0.94 ), al = cross( fr, la );',
        '    m = vec3( cameraPosition.x, altura, cameraPosition.z ) + c + ( fr * q.z + la * q.x + al * q.y * sign( al.y ) ) * 2.3;',
        '    a = smoothstep( aDado.x * 0.4, aDado.x * 0.4 + 0.5, ceu );',           // à noite e na tempestade ninguém plana
        '  } else if ( aTipo.x < 2.5 ) {', // folha seca, rente ao chão, rolando no vento
        '    vec3 c = aDado.xyz * vec3( 26.0, 1.0, 26.0 ) + vec3( tempo * ( 0.9 + aDado.w * 0.9 ), 0.0, tempo * 0.5 + sin( tempo * 0.8 + aDado.w * 20.0 ) * 0.7 );',
        '    c = volta( c, vec3( 26.0 ) ); c.y = altura + 0.25 + ( 0.5 + 0.5 * sin( tempo * ( 0.5 + aDado.y ) + aDado.x * 30.0 ) ) * ( 0.5 + aDado.z * 2.3 );',
        '    float sopro = rajadaEm( c.xz, tempo ); c.y += sopro * aDado.w * 1.6; c.xz += vec2( 1.6, 0.8 ) * sopro;', // a rajada levanta e empurra
        '    float g = tempo * ( 2.0 + aDado.y * 3.0 ) + aDado.x * 9.0, cg = cos( g ), sg = sin( g );',
        '    m = c + ( vec3( cg, sg * 0.5, sg ) * q.x + vec3( -sg * cg, cg, sg * sg ) * q.y ) * ( 0.035 + aDado.w * 0.03 );',
        '    float d = distance( m, cameraPosition ); a = smoothstep( 1.0, 2.2, d ) * ( 1.0 - smoothstep( 9.0, 12.5, d ) );',
        '    vL = mix( vec3( 0.46, 0.33, 0.16 ), vec3( 0.62, 0.52, 0.24 ), aDado.y ) * ( 0.75 + 0.35 * abs( sg ) );',
        '  } else if ( aTipo.x < 3.5 ) {', // mosquito e poeira: só acende contra o sol
        '    vec3 c = aDado.xyz * 14.0 + vec3( sin( tempo * ( 0.7 + aDado.w ) + aDado.x * 40.0 ), sin( tempo * 1.3 + aDado.y * 50.0 ) * 0.6, cos( tempo * ( 0.9 + aDado.z ) + aDado.w * 40.0 ) ) * ( 0.3 + aDado.w * 0.5 );',
        '    c = volta( c, vec3( 14.0 ) ); c.y = altura + 0.35 + aDado.y * 2.6 + sin( tempo * 2.1 + aDado.x * 60.0 ) * 0.12;',
        '    m = c + ( dir * q.x + cima * q.y ) * ( 0.010 + aDado.w * 0.012 );',
        '    vec3 o = c - cameraPosition; float d = length( o ), f = max( dot( o / d, solDir ), 0.0 );',
        '    a = smoothstep( 0.8, 1.8, d ) * ( 1.0 - smoothstep( 5.0, 7.0, d ) ) * ( 0.05 + 0.95 * pow( f, 5.0 ) );',
        '  } else if ( aTipo.x < 4.5 ) {', // papel: para no chão, a rajada leva mais um pouco
        '    float t = tempo * 0.55 + aDado.w * 40.0; t += 0.95 * sin( t * 1.1 ) / 1.1;',
        '    vec3 c = volta( aDado.xyz * vec3( 26.0, 1.0, 26.0 ) + vec3( t * 1.9, 0.0, t * 0.95 ), vec3( 26.0 ) );',
        '    float anda = smoothstep( 0.2, 1.4, 1.0 + 0.95 * cos( ( tempo * 0.55 + aDado.w * 40.0 ) * 1.1 ) ), g = t * ( 2.2 + aDado.y ), i = g * anda, cg = cos( i ), sg = sin( i );',
        '    c.y = altura + 0.04 + anda * ( 0.12 + 0.7 * aDado.z * abs( sin( t * 1.3 + aDado.x * 9.0 ) ) );',
        '    m = c + ( vec3( cos( aDado.x * 6.3 ), 0.0, sin( aDado.x * 6.3 ) ) * q.x + vec3( -sin( aDado.x * 6.3 ) * cg, sg, cos( aDado.x * 6.3 ) * cg ) * q.y + vec3( 0.0, q.z, 0.0 ) ) * ( 0.1 + 0.07 * aDado.z );',
        '    float d = distance( m, cameraPosition ); a = vila * smoothstep( 1.2, 2.4, d ) * ( 1.0 - smoothstep( 10.5, 13.0, d ) );',
        '    vL = mix( vec3( 0.62, 0.59, 0.50 ), vec3( 0.78, 0.76, 0.69 ), aDado.y ) * ( 0.72 + 0.3 * abs( cg ) );',
        '  } else if ( aTipo.x < 5.5 ) {', // redemoinho: o pó sobe girando
        '    float u = fract( aDado.x + tempo * 0.23 ), g = tempo * ( 5.5 - 2.6 * u ) + aDado.y * 6.2832, r = 0.22 + u * u * 1.5;',
        '    vec3 c = pe.xyz + vec3( cos( g ) * r + sin( tempo * 0.9 + u * 2.0 ) * u * 0.5, u * 4.6, sin( g ) * r );',
        '    m = c + ( dir * q.x + cima * q.y ) * ( 0.3 + u * 0.85 ); a = pe.w * smoothstep( 0.0, 0.1, u ) * ( 1.0 - smoothstep( 0.45, 1.0, u ) ) * smoothstep( 1.5, 4.0, distance( c, cameraPosition ) ); vL = vec3( aDado.yz + tempo * 0.05, u );',
        '  } else if ( aTipo.x < 6.5 ) {', // fumaça: fica na direção certa do mapa, desenhada à beira da névoa
        '    vec2 h = mix( vec2( 330.0, 60.0 ), vec2( 660.0, -430.0 ), aDado.x ) - cameraPosition.xz; float D = length( h ), perto = min( D, fogFar * 0.82 ), k = max( perto / D, 0.17 ); h /= D;',
        '    float u = fract( aDado.y + tempo * 0.011 ), alto = u * mix( 105.0, 78.0, aDado.x ), larg = 6.0 + u * 34.0;',
        '    vec3 c = vec3( cameraPosition.x + h.x * perto, cameraPosition.y + min( -2.0, ( 20.0 - cameraPosition.y ) * k ) + alto * k * 1.7, cameraPosition.z + h.y * perto ); c.xz += vec2( 0.89, 0.45 ) * u * u * 60.0 * k;',
        '    m = c + ( dir * q.x + cima * q.y ) * larg * k * 1.5; a = smoothstep( 130.0, 210.0, D ) * smoothstep( 0.0, 0.16, u ) * ( 1.0 - u ) * ( 1.0 - u ) * 0.62; vL = vec3( aDado.zw + tempo * 0.012, u );',
        '  } else if ( aTipo.x < 7.5 ) {', // moscas em volta do lixo
        '    float t = tempo * ( 2.4 + aDado.x * 2.0 ) + aDado.y * 50.0;',
        '    vec3 c = lixo.xyz + vec3( sin( t ) + 0.6 * sin( t * 2.7 + 1.0 ), 0.8 + 0.7 * sin( t * 1.7 + aDado.z * 9.0 ), cos( t * 1.2 ) + 0.6 * cos( t * 3.1 ) ) * ( 0.22 + aDado.w * 0.3 );',
        '    float d = distance( c, cameraPosition ); m = c + ( dir * q.x + cima * q.y ) * ( 0.006 + d * 0.0008 ); a = lixo.w * ( 1.0 - smoothstep( 6.0, 11.0, d ) ); vL = vec3( 0.05, 0.055, 0.05 );',
        '  } else if ( aTipo.x < 8.5 ) {', // libélula: para no ar e dispara para o próximo ponto
        '    float t = tempo / ( 1.3 + aDado.w ) + aDado.x * 30.0, n = floor( t ), f = smoothstep( 0.72, 1.0, fract( t ) ); vec2 p0 = vec2( acaso( n + aDado.y * 90.0 ), acaso( n * 1.7 + aDado.z * 70.0 ) ), p1 = vec2( acaso( n + 1.0 + aDado.y * 90.0 ), acaso( ( n + 1.0 ) * 1.7 + aDado.z * 70.0 ) );',
        '    vec2 v = normalize( p1 - p0 + 0.001 ), w = mix( p0, p1, f ) - 0.5; vec3 c = agua.xyz + vec3( w.x * 9.0, 0.45 + 0.35 * aDado.w + 0.05 * sin( tempo * 3.0 + aDado.x * 9.0 ), w.y * 9.0 );',
        '    q.y += abs( q.x ) * 0.35 * sin( tempo * 90.0 + aDado.x * 40.0 ); m = c + ( vec3( v.x, 0.0, v.y ) * q.z + vec3( v.y, 0.0, -v.x ) * q.x + vec3( 0.0, q.y, 0.0 ) ) * 0.075;',
        '    a = agua.w * ( 1.0 - smoothstep( 9.0, 15.0, distance( c, cameraPosition ) ) ) * ( 1.0 - noite ); vL = abs( position.x ) > 0.06 || position.y > 0.01 ? vec3( 0.0 ) : mix( vec3( 0.62, 0.16, 0.10 ), vec3( 0.10, 0.34, 0.46 ), step( 0.5, aDado.y ) );',
        '  } else if ( aTipo.x < 9.5 ) {', // vagalume: sobe acendendo e apaga
        '    vec3 c = aDado.xyz * 26.0 + vec3( sin( tempo * 0.5 + aDado.x * 40.0 ), 0.0, cos( tempo * 0.43 + aDado.z * 40.0 ) ) * 1.3; c = volta( c, vec3( 26.0 ) );',
        '    float b = fract( tempo * ( 0.22 + aDado.w * 0.12 ) + aDado.y * 7.0 ), luz = smoothstep( 0.0, 0.12, b ) * ( 1.0 - smoothstep( 0.16, 0.5, b ) ); c.y = altura + 0.4 + aDado.y * 1.7 + b * 0.35;',
        '    float d = distance( c, cameraPosition ); m = c + ( dir * q.x + cima * q.y ) * ( 0.05 + d * 0.005 ); a = noite * luz * smoothstep( 1.0, 2.5, d ) * ( 1.0 - smoothstep( 10.0, 13.0, d ) );',
        '  } else {', // roda que o peixe deixa
        '    vec4 o = aDado.x < 0.5 ? aneis[ 0 ] : aDado.x < 1.5 ? aneis[ 1 ] : aneis[ 2 ]; float t = tempo - o.w;',
        '    m = o.xyz + vec3( q.x, 0.0, q.y ) * ( 0.25 + t * 0.62 ); a = step( 0.0, t ) * ( 1.0 - smoothstep( 0.4, 3.4, t ) ); vL.x = t;',
        '  }',
        '  a *= step( aTipo.y, quanto - 0.001 ); vF.w = a;',
        '  vec4 mvPosition = viewMatrix * vec4( m, 1.0 );',
        '  gl_Position = projectionMatrix * mvPosition;',
        '  if ( ( aTipo.x > 0.5 && aTipo.x < 1.5 ) || ( aTipo.x > 5.5 && aTipo.x < 6.5 ) ) gl_Position.z = gl_Position.w * 0.9998;', // longe de tudo, mas à frente do céu
        '  if ( a < 0.004 ) gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 );',
        '#include <fog_vertex>', '}'].join('\n'),
      fragmentShader: [
        'uniform sampler2D solo; varying vec4 vF; varying vec3 vL;', '#include <fog_pars_fragment>',
        'void main() {',
        // véu e fumaça cobrem até metade da tela: onde são transparentes, saem antes da conta da névoa
        '  float nd = length( vNevoa ), a = 1.0;',
        '  if ( vF.z < 0.5 ) {',
        '    float x = 1.0 - vF.x * vF.x, y = vF.y; a = x * x * smoothstep( 0.0, 0.34, y ) * ( 1.0 - smoothstep( 0.3, 1.0, y ) ) * 0.62 * vF.w;',
        '    if ( a > 0.002 ) a *= smoothstep( 0.28, 0.62, texture2D( solo, vL.xy + vec2( vF.x * 0.09, y * 0.035 ) ).a );',
        '  } else if ( vF.z > 5.5 && vF.z < 6.5 ) {',
        '    a = ( 1.0 - smoothstep( 0.15, 1.0, length( vF.xy ) ) ) * vF.w; if ( a > 0.002 ) a *= 0.4 + 0.6 * smoothstep( 0.2, 0.7, texture2D( solo, vF.xy * 0.06 + vL.xy ).a );',
        '  }',
        '  if ( a < 0.002 ) { gl_FragColor = vec4( 0.0 ); return; }',
        '  vec3 n = nevoaCor( vNevoa / max( nd, 0.001 ) ), hora = pow( clima[ 1 ].rgb, vec3( 0.4545 ) );',
        '  if ( vF.z < 0.5 ) {',
        '    gl_FragColor = vec4( ( n * 0.8 + vec3( 0.16, 0.165, 0.16 ) ) * a, a );',
        '  } else if ( vF.z < 1.5 ) gl_FragColor = vec4( mix( vec3( 0.075, 0.08, 0.09 ), n, 0.34 ) * vF.w, vF.w );',
        '  else if ( vF.z < 2.5 ) gl_FragColor = vec4( vL * vF.w, vF.w );',
        '  else if ( vF.z < 3.5 ) { float r = 1.0 - smoothstep( 0.2, 1.0, length( vF.xy ) ); gl_FragColor = vec4( vec3( 1.0, 0.86, 0.6 ) * r * vF.w * 0.8, 0.0 ); }',
        '  else if ( vF.z < 4.5 || ( vF.z > 6.5 && vF.z < 7.5 ) ) gl_FragColor = vec4( vL * hora * vF.w, vF.w );',
        '  else if ( vF.z < 5.5 ) { float r = texture2D( solo, vF.xy * 0.085 + vL.xy ).a, a = ( 1.0 - smoothstep( 0.0, 1.0, length( vF.xy ) ) ) * ( 0.25 + 0.75 * smoothstep( 0.3, 0.7, r ) ) * vF.w * 0.62; gl_FragColor = vec4( mix( vec3( 0.52, 0.45, 0.34 ) * hora, n, 0.35 ) * a, a ); }',
        '  else if ( vF.z < 6.5 ) { gl_FragColor = vec4( mix( vec3( 0.20, 0.20, 0.21 ) * hora, n, 0.25 + 0.5 * vL.z ) * a, a ); }',
        '  else if ( vF.z < 8.5 ) { float a = vL.x + vL.y > 0.0 ? 1.0 : 0.3; gl_FragColor = vec4( ( a < 1.0 ? n * 1.1 : vL * hora ) * a, a ) * vF.w; }',
        '  else if ( vF.z < 9.5 ) { float r = max( 1.0 - length( vF.xy ), 0.0 ); r *= r; gl_FragColor = vec4( ( vec3( 0.72, 1.0, 0.22 ) * r + vec3( 0.9, 1.0, 0.7 ) * smoothstep( 0.55, 0.9, r ) ) * vF.w, 0.0 ); }',
        '  else { float r = length( vF.xy ), o = smoothstep( 0.72, 0.86, r ) * ( 1.0 - smoothstep( 0.88, 1.0, r ) ) + 0.6 * smoothstep( 0.36, 0.5, r ) * ( 1.0 - smoothstep( 0.52, 0.66, r ) ) * step( 0.35, vL.x ), a = o * vF.w * 0.42; gl_FragColor = vec4( min( n * 1.25 + 0.05, vec3( 1.0 ) ) * a, a ); }',
        '}'].join('\n'),
    });
  }

  /** Neblina: primeiro sobre a água em volta, depois nas baixadas. */
  function deitar(px, pz) {
    var a = A.malha.geometry.attributes.aDado, d = a.array, n = 0, i, k, s = Sorte.de(Mundo.semente + 48, A.cx, A.cz);
    function por(x, y, z, t) { if (n >= NEB) return; for (var q = 0; q < 6; q++) { var b = (n * 6 + q) * 4; d[b] = x; d[b + 1] = y; d[b + 2] = z; d[b + 3] = t; } n++; }
    if (typeof Agua !== 'undefined') {
      for (i = 0; i < Agua.corpos.length; i++) {
        var l = Agua.corpos[i];
        if (Math.abs(l.x - px) > 120 + l.hx || Math.abs(l.z - pz) > 120 + l.hz) continue;
        for (k = 0; k < (l.ret ? 9 : 4); k++) { var ex = l.ret ? px + (s() - 0.5) * 200 : l.x + (s() - 0.5) * l.hx * 1.3, ez = l.ret ? l.z + (s() - 0.5) * l.hz * 1.7 : l.z + (s() - 0.5) * l.hz * 1.3; if (!l.ret || Math.abs(ex - l.x) < l.hx) por(ex, l.y - 0.1, ez, 0.8 + s() * 0.5); }
      }
      for (i = 2; i < Agua.rio.length; i += 2) { var r = Agua.rio[i]; if (Math.abs(r.x - px) < 125 && Math.abs(r.z - pz) < 125) { k = (s() - 0.5) * r.w; por(r.x + r.nx * k, r.y - 0.1, r.z + r.nz * k, 0.9 + s() * 0.5); } }
    }
    for (i = 0; i < 60 && n < NEB - 4; i++) { // baixada: mais baixa que o terreno em volta
      var x = px + (s() - 0.5) * 220, z = pz + (s() - 0.5) * 220, y = Mundo.altura(x, z), m = (Mundo.altura(x + 26, z) + Mundo.altura(x - 26, z) + Mundo.altura(x, z + 26) + Mundo.altura(x, z - 26)) / 4;
      if (m - y > 0.5) por(x, y - 0.15, z, 0.9 + s() * 0.7);
    }
    A.neblinas = n;
    while (n < NEB) por(0, -1e4, 0, 1);
    a.clearUpdateRanges(); a.addUpdateRange(0, NEB * 24); a.needsUpdate = true;
  }

  // Uma vez por segundo: onde estão o lixo e a água mais perto, se há papel na rua, e o redemoinho da vez.
  var LIXO = { lixeira: 0.75, colchao: 0.2, pneus: 0.5, carrinho: 0.4 };
  function olharEmVolta(px, pz) {
    var i, d, m = 45 * 45, L = A.lixos;
    if (!L) { L = A.lixos = []; var O = typeof Estradas !== 'undefined' ? Estradas.mapa().objetos || [] : []; for (i = 0; i < O.length; i++) if (LIXO[O[i][0]]) L.push(O[i][1], O[i][2], LIXO[O[i][0]]); }
    U.lixo.value.w = 0; U.agua.value.w = 0;
    for (i = 0; i < L.length; i += 3) { d = (L[i] - px) * (L[i] - px) + (L[i + 1] - pz) * (L[i + 1] - pz); if (d < m) { m = d; U.lixo.value.set(L[i], Mundo.altura(L[i], L[i + 1]) + L[i + 2], L[i + 1], 1); } }
    if (typeof Agua !== 'undefined') {
      var C = Agua.corpos, R = Agua.rio; m = 50 * 50;
      for (i = 0; i < C.length; i++) { if (C[i].ret) continue; var a = Math.atan2(px - C[i].x, pz - C[i].z), h = Math.min(C[i].hx, C[i].hz) * 0.75, x = C[i].x + Math.sin(a) * h, z = C[i].z + Math.cos(a) * h; d = (x - px) * (x - px) + (z - pz) * (z - pz); if (d < m) { m = d; U.agua.value.set(x, C[i].y, z, 1); } }
      for (i = 0; i < R.length; i += 2) { d = (R[i].x - px) * (R[i].x - px) + (R[i].z - pz) * (R[i].z - pz); if (d < m) { m = d; var l = ((px - R[i].x) * R[i].nx + (pz - R[i].z) * R[i].nz > 0 ? 1 : -1) * R[i].w * 0.33; U.agua.value.set(R[i].x + R[i].nx * l, R[i].y, R[i].z + R[i].nz * l, 1); } }
    }
    i = Mundo.zona(px, pz); A.vila = i === 2 || i === 3 ? 1 : i === 4 || i === 5 ? 0.6 : 0;
    if (A.idade < 0 && (A.prox -= 1) <= 0 && alvo.ceu > 0.5 && typeof Estradas !== 'undefined') for (i = 0; i < 12; i++) {
      a = Math.random() * 6.2832; d = 12 + Math.random() * 26; x = px + Math.sin(a) * d; z = pz + Math.cos(a) * d;
      if (Estradas.tipoEm(x, z) === (i < 8 ? 'terra' : 'rodovia')) { soprarPo(x, z); break; }
    }
  }
  function soprarPo(x, z) { A.idade = 0; A.dura = 9 + Math.random() * 6; A.prox = 25 + Math.random() * 40; U.pe.value.set(x, Mundo.altura(x, z), z, 0); }
  function andarAr(p) {
    var t = A.malha.material.uniforms.tempo.value, dt = limitar(t - A.antes, 0, 0.1), e = U.pe.value; A.antes = t;
    A.relogio -= dt; if (A.relogio <= 0) { A.relogio = 1; olharEmVolta(p.x, p.z); lerClima(); }
    if (Math.abs(p.x - A.px) + Math.abs(p.z - A.pz) > 60) { lerClima(); U.ceu.value = alvo.ceu; U.noite.value = alvo.noite; }      // chegou agora
    A.px = p.x; A.pz = p.z;
    U.ceu.value += (alvo.ceu - U.ceu.value) * Math.min(1, dt * 0.35); U.noite.value += (alvo.noite - U.noite.value) * Math.min(1, dt * 0.5); Vegetacao.vento.value += (alvo.vento - Vegetacao.vento.value) * Math.min(1, dt * 0.3);
    U.vila.value += (A.vila - U.vila.value) * dt * 0.8;
    if (A.idade < 0) return;
    A.idade += dt; e.x += (1.5 + Math.sin(t * 0.7)) * dt; e.z += 0.8 * dt * Math.cos(t * 0.45); e.y = Mundo.altura(e.x, e.z);
    e.w = Math.min(1, A.idade * 0.7, (A.dura - A.idade) * 0.5);
    if (A.idade >= A.dura) { A.idade = -1; e.w = 0; }
  }
  var proxAnel = 0;
  /** Roda na flor d'água em (x, z), com a água na altura y. */
  function anel(x, y, z) { if (!U) return; U.aneis.value[proxAnel].set(x, y + 0.025, z, A.malha.material.uniforms.tempo.value); proxAnel = (proxAnel + 1) % ANEIS; }
  /** A hora e a chuva, uma vez por segundo: quem voa de dia, quem acende de noite, quanto venta. */
  var alvo = { ceu: 1, noite: 0, vento: 1, presa: -1 };
  function lerClima() {
    if (typeof Clima === 'undefined') return;
    var h = Clima.hora, c = Clima.chuva, ruim = Clima.estado === 'tempestade' || Clima.estado === 'aviso' ? 1 : limitar(c * 1.4, 0, 1), e = h >= 19 || h < 5 ? 1 : h > 17.5 ? (h - 17.5) / 1.5 : h < 6 ? 6 - h : 0;
    alvo.noite = alvo.presa >= 0 ? alvo.presa : e * (1 - Math.min(1, c * 3));                // vagalume não sai na chuva
    alvo.ceu = (h > 18.2 || h < 6.4 ? 0 : 1) * (1 - ruim);
    alvo.vento = Clima.estado === 'aviso' ? 1.35 : 1 + 0.5 * c;
  }

  function iniciar() {
    montar();
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aDado', new THREE.Float32BufferAttribute(D, 4)); g.setAttribute('aTipo', new THREE.Float32BufferAttribute(T, 2));
    A.malha = new THREE.Mesh(g, material());
    A.malha.name = 'ar'; A.malha.frustumCulled = false; A.malha.matrixAutoUpdate = false; A.malha.renderOrder = 3; A.malha.userData.semSombra = true;
    P = D = T = null;
    Palco.cena.add(A.malha);
    Palco.aoDesenhar(function (camera, q) {
      var quanto = Number.isFinite(q.ar) ? q.ar : 1, p = camera.position, cx = Math.floor(p.x / TAM), cz = Math.floor(p.z / TAM);
      A.malha.visible = quanto > 0;
      if (!A.malha.visible) return;
      A.malha.material.uniforms.quanto.value = quanto;
      A.malha.material.uniforms.altura.value = Mundo.altura(p.x, p.z);
      andarAr(p);
      if (cx !== A.cx || cz !== A.cz) { A.cx = cx; A.cz = cz; deitar(p.x, p.z); }
    });
  }
  Sistemas.registrar({ nome: 'ar', ordem: 49, iniciar: iniciar });
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.ar = function () { return { visivel: A.malha.visible, neblinas: A.neblinas, triangulos: A.malha.geometry.attributes.position.count / 3 }; };
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.arVivo = { u: function () { return U; }, po: soprarPo, anel: anel, noite: function (v) { alvo.presa = v; U.noite.value = v; lerClima(); }, ja: function () { lerClima(); U.ceu.value = alvo.ceu; U.noite.value = alvo.noite; Vegetacao.vento.value = alvo.vento; return { ceu: alvo.ceu, noite: alvo.noite, vento: alvo.vento }; } };
  return { anel: anel, get neblinas() { return A.neblinas; } };
})();
