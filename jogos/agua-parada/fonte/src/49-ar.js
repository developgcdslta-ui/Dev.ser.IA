// Ar: o que se mexe no vale sem ninguém. Urubus rodando longe, folhas no vento, insetos e poeira contra
// o sol, e a neblina baixa deitada sobre a água e as baixadas.
//
// UMA malha e UMA chamada de desenho. Tudo anda no vertex shader pelo `tempo`; o JavaScript só escolhe
// onde fica a neblina, quando o jogador troca de pedaço. Na qualidade baixa não existe (QUALIDADES.*.ar).
var Ar = (function () {
  var NEB = 26, URUBU = 7, FOLHAS = 34, INSETOS = 70, TAM = 64;
  var A = { malha: null, cx: 1e9, cz: 1e9, neblinas: 0, mudou: -1 };
  var P = [], D = [], T = [];
  // canto da figura (x, y, z), sorteio e, em `aTipo`: 0 neblina, 1 urubu, 2 folha, 3 inseto; e a prioridade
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
  }

  function material() {
    return new THREE.ShaderMaterial({
      name: 'ar', transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, fog: true, toneMapped: false,
      uniforms: Palco.uniformes({ quanto: { value: 1 }, altura: { value: 0 }, solo: { value: Mundo.texSolo } }),
      vertexShader: [
        'attribute vec4 aDado; attribute vec2 aTipo; uniform float tempo; uniform float quanto; uniform float altura; uniform vec3 solDir;',
        'varying vec4 vF; varying vec3 vL;', '#include <fog_pars_vertex>',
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
        '  } else if ( aTipo.x < 2.5 ) {', // folha seca, rente ao chão, rolando no vento
        '    vec3 c = aDado.xyz * vec3( 26.0, 1.0, 26.0 ) + vec3( tempo * ( 0.9 + aDado.w * 0.9 ), 0.0, tempo * 0.5 + sin( tempo * 0.8 + aDado.w * 20.0 ) * 0.7 );',
        '    c = volta( c, vec3( 26.0 ) ); c.y = altura + 0.25 + ( 0.5 + 0.5 * sin( tempo * ( 0.5 + aDado.y ) + aDado.x * 30.0 ) ) * ( 0.5 + aDado.z * 2.3 );',
        '    float g = tempo * ( 2.0 + aDado.y * 3.0 ) + aDado.x * 9.0, cg = cos( g ), sg = sin( g );',
        '    m = c + ( vec3( cg, sg * 0.5, sg ) * q.x + vec3( -sg * cg, cg, sg * sg ) * q.y ) * ( 0.035 + aDado.w * 0.03 );',
        '    float d = distance( m, cameraPosition ); a = smoothstep( 1.0, 2.2, d ) * ( 1.0 - smoothstep( 9.0, 12.5, d ) );',
        '    vL = mix( vec3( 0.46, 0.33, 0.16 ), vec3( 0.62, 0.52, 0.24 ), aDado.y ) * ( 0.75 + 0.35 * abs( sg ) );',
        '  } else {', // mosquito e poeira: só acende contra o sol
        '    vec3 c = aDado.xyz * 14.0 + vec3( sin( tempo * ( 0.7 + aDado.w ) + aDado.x * 40.0 ), sin( tempo * 1.3 + aDado.y * 50.0 ) * 0.6, cos( tempo * ( 0.9 + aDado.z ) + aDado.w * 40.0 ) ) * ( 0.3 + aDado.w * 0.5 );',
        '    c = volta( c, vec3( 14.0 ) ); c.y = altura + 0.35 + aDado.y * 2.6 + sin( tempo * 2.1 + aDado.x * 60.0 ) * 0.12;',
        '    m = c + ( dir * q.x + cima * q.y ) * ( 0.010 + aDado.w * 0.012 );',
        '    vec3 o = c - cameraPosition; float d = length( o ), f = max( dot( o / d, solDir ), 0.0 );',
        '    a = smoothstep( 0.8, 1.8, d ) * ( 1.0 - smoothstep( 5.0, 7.0, d ) ) * ( 0.05 + 0.95 * pow( f, 5.0 ) );',
        '  }',
        '  a *= step( aTipo.y, quanto - 0.001 ); vF.w = a;',
        '  vec4 mvPosition = viewMatrix * vec4( m, 1.0 );',
        '  gl_Position = projectionMatrix * mvPosition;',
        '  if ( aTipo.x > 0.5 && aTipo.x < 1.5 ) gl_Position.z = gl_Position.w * 0.9998;', // longe de tudo, mas à frente do céu
        '  if ( a < 0.004 ) gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 );',
        '#include <fog_vertex>', '}'].join('\n'),
      fragmentShader: [
        'uniform sampler2D solo; varying vec4 vF; varying vec3 vL;', '#include <fog_pars_fragment>',
        'void main() {',
        '  float nd = length( vNevoa ); vec3 d = vNevoa / max( nd, 0.001 ), n = nevoaCor( d );',
        '  if ( vF.z < 0.5 ) {',
        '    float x = 1.0 - vF.x * vF.x, y = vF.y, r = texture2D( solo, vL.xy + vec2( vF.x * 0.09, y * 0.035 ) ).a;',
        '    float a = x * x * smoothstep( 0.0, 0.34, y ) * ( 1.0 - smoothstep( 0.3, 1.0, y ) ) * smoothstep( 0.28, 0.62, r ) * 0.62 * vF.w;',
        '    gl_FragColor = vec4( ( n * 0.8 + vec3( 0.16, 0.165, 0.16 ) ) * a, a );',
        '  } else if ( vF.z < 1.5 ) gl_FragColor = vec4( mix( vec3( 0.075, 0.08, 0.09 ), n, 0.34 ), 1.0 );',
        '  else if ( vF.z < 2.5 ) gl_FragColor = vec4( vL * vF.w, vF.w );',
        '  else { float r = 1.0 - smoothstep( 0.2, 1.0, length( vF.xy ) ); gl_FragColor = vec4( vec3( 1.0, 0.86, 0.6 ) * r * vF.w * 0.8, 0.0 ); }',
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
      if (cx !== A.cx || cz !== A.cz) { A.cx = cx; A.cz = cz; deitar(p.x, p.z); }
    });
  }
  Sistemas.registrar({ nome: 'ar', ordem: 49, iniciar: iniciar });
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.ar = function () { return { visivel: A.malha.visible, neblinas: A.neblinas, triangulos: A.malha.geometry.attributes.position.count / 3 }; };
  return { get neblinas() { return A.neblinas; } };
})();
