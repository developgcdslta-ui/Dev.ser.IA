// Malhas · natureza: árvores do cerrado e da mata, mato, pedras e tronco caído. Também abre o
// registro de objetos: `Malhas.objeto(id, variacao)`, `Malhas.objetos`, `Malhas.variacoes(id)`.
//
// Todo objeto tem a origem no chão, no centro, e a frente em +Z. A copa é feita de tufos: um miolo
// de poucas faces com pontas de folha para quebrar o contorno, normais arredondadas e a parte de
// baixo já pintada de sombra. As ÁRVORES são diferentes: a copa é de cartões de folhagem com recorte
// (atributo `uv` a mais e material próprio, `Malhas.materialDeArvore`).
(function () {
  var K = Malhas.kit, COR = Malhas.CORES, Obra = K.Obra, galho = K.galho, acaso = K.acaso;
  var REG = {};

  // registrar(id, quantas variações, fazer(o, v), acabamento (objeto ou função da variação))
  function registrar(id, variacoes, fazer, acabamento) {
    REG[id] = { n: variacoes, fazer: fazer, acabar: acabamento };
    Malhas.objetos.push(id);
  }
  function objeto(id, variacao) {
    var R = REG[id];
    if (!R) return null;
    var v = Number.isFinite(variacao) ? Math.abs(Math.floor(variacao)) % R.n : 0;
    return K.guardar('objeto|' + id + '|' + v, function () {
      var o = new Obra(), a = typeof R.acabar === 'function' ? R.acabar(v) : R.acabar;
      o.variacao = 0.04; if (!o.h) { o.h = []; o.geral = true; }
      R.fazer(o, v);
      if (a) K.acabar(o, a);
      if (o.copa) return comCopa(o);
      return K.geometria(o);
    });
  }
  function variacoes(id) { return REG[id] ? REG[id].n : 0; }
  Malhas.objetos = [];
  Malhas.objeto = objeto;
  Malhas.variacoes = variacoes;
  K.registrar = registrar;

  // ── folhagem ─────────────────────────────────────────────────────────────────────────────
  function tri(o, a, b, c, na, nb, nc, ca, cb, cc) {
    o.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    o.n.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]);
    o.c.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]);
  }
  function misturar(a, b, t) { t = t < 0 ? 0 : (t > 1 ? 1 : t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  var longe = false;                                   // ligado enquanto se faz uma 'arvore-longe' ou a sombra dela
  // Um tufo de copa: miolo escuro de 8 faces coberto de `folhas` ramalhetes (1 triângulo cada) em
  // escama, com a ponta para fora: de qualquer lado o contorno sai recortado, não liso.
  function tufo(o, x, y, z, rx, ry, rz, cor, sombra, sem, folhas) {
    if (longe) folhas = Math.ceil(folhas * 0.22);
    var A = K.rgb(cor), B = K.rgb(sombra), i, k, V = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]], N = [];
    function em(d, f) { return [x + d[0] * rx * f, y + d[1] * ry * f, z + d[2] * rz * f]; }
    function normal(d) { var u = d[0] / rx, v = d[1] / ry + 0.45 / ry, w = d[2] / rz, l = Math.sqrt(u * u + v * v + w * w) || 1; return [u / l, v / l, w / l]; }
    function tom(d, m) { return misturar(B, A, (d[1] * 0.5 + 0.5) * 0.8 + 0.2 + m); }
    for (i = 0; i < 4; i++) {
      k = V[(i + 1) % 4];
      for (var s = -1; s <= 1; s += 2) {
        var p = em(V[i], 0.8), q = em(k, 0.8), t = em([0, s, 0], 0.84), c1 = misturar(B, A, longe ? 0.4 : 0.15), c2 = misturar(B, A, s > 0 ? (longe ? 0.95 : 0.4) : 0);
        if (s > 0) tri(o, p, t, q, normal(V[i]), normal([0, 1, 0]), normal(k), c1, c2, c1); else tri(o, p, q, t, normal(V[i]), normal(k), normal([0, -1, 0]), c1, c1, c2);
      }
    }
    for (i = 0; i < folhas; i++) {
      var h = 0.96 - 1.62 * (i + 0.5) / folhas, a = i * 2.39996 + sem, c = Math.sqrt(1 - h * h), d = [Math.cos(a) * c, h, Math.sin(a) * c];
      var ux = -Math.sin(a), uz = Math.cos(a), vx = -h * Math.cos(a), vy = c, vz = -h * Math.sin(a), g = acaso(sem * 3 + i * 7) * 1.6 - 0.8 - (h > 0.5 ? a : Math.PI * 0.5), P = [], L = [], m = (acaso(i * 5 + sem) - 0.5) * 0.5;
      for (k = 0; k < 3; k++) {
        var f = g + k * 2.094, l = (k ? 0.5 : 0.78) * (0.85 + 0.35 * acaso(sem + i * 3 + k)), r = h > 0.45 ? (k ? 0.9 : 0.98) : (k ? 0.82 : 1.12), e = [d[0] * r + (ux * Math.cos(f) + vx * Math.sin(f)) * l, d[1] * r + vy * Math.sin(f) * l, d[2] * r + (uz * Math.cos(f) + vz * Math.sin(f)) * l];
        P.push(em(e, 1)); L.push(tom(e, m + (k ? -0.22 : 0.16)));
      }
      N = normal(d);
      var ax = P[1][0] - P[0][0], ay = P[1][1] - P[0][1], az = P[1][2] - P[0][2], bx = P[2][0] - P[0][0], by = P[2][1] - P[0][1], bz = P[2][2] - P[0][2];
      if ((ay * bz - az * by) * d[0] + (az * bx - ax * bz) * d[1] + (ax * by - ay * bx) * d[2] > 0) tri(o, P[0], P[1], P[2], N, N, N, L[0], L[1], L[2]); else tri(o, P[0], P[2], P[1], N, N, N, L[0], L[2], L[1]);
    }
  }
  // Lâminas de capim: cada uma são 2 triângulos (frente e verso) com a normal quase para cima.
  function laminas(o, n, raio, altura, larg, cor, sombra, sem, tomba) {
    var A = K.rgb(cor), B = K.rgb(sombra), i;
    for (i = 0; i < n; i++) {
      var a = i * 2.399 + sem, r = raio * Math.sqrt((i + 0.5) / n), x = Math.cos(a) * r, z = Math.sin(a) * r, h = altura * (0.6 + 0.5 * acaso(sem + i * 3)), t = (tomba || 0.45) * h * (0.5 + 0.8 * acaso(sem * 2 + i)), g = a + (acaso(i * 5 + sem) - 0.5) * 1.6;
      var wx = -Math.sin(g + 0.7) * larg, wz = Math.cos(g + 0.7) * larg, N = [Math.cos(a) * 0.35, 0.9, Math.sin(a) * 0.35], c1 = misturar(B, A, 0.15), c2 = misturar(B, A, 0.75 + 0.5 * acaso(i + sem));
      var p = [x - wx, -0.03, z - wz], q = [x + wx, -0.03, z + wz], u = [x + Math.cos(g) * t, h, z + Math.sin(g) * t];
      tri(o, p, q, u, N, N, N, c1, c1, c2); tri(o, q, p, u, N, N, N, c1, c1, c2);
    }
  }
  // Galho torto de `n` trechos a partir de (x,y,z) na direção (dx,dy,dz); devolve a ponta.
  function ramo(o, x, y, z, dx, dy, dz, comp, r0, r1, n, lados, cor, sem, sobe, tortura, fecha) {
    var L = [[x, y, z, r0]], i, t = tortura === undefined ? 0.35 : tortura;
    for (i = 1; i <= n; i++) {
      dx += (acaso(sem + i * 3) - 0.5) * t * 2; dz += (acaso(sem + i * 5 + 1) - 0.5) * t * 2; dy += (sobe || 0) / n + (acaso(sem + i * 7 + 2) - 0.5) * t * 0.6;
      var l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= l; dy /= l; dz /= l;
      x += dx * comp / n; y += dy * comp / n; z += dz * comp / n;
      L.push([x, y, z, r0 + (r1 - r0) * i / n]);
    }
    if (longe) { if (r0 < finoDemais) return { x: x, y: y, z: z, dx: dx, dy: dy, dz: dz, pontos: L }; lados = 3; }
    if (longe && n > 2) { galho(o, L.filter(function (q, k) { return k === 0 || k === n || !(k & 1); }), 3, cor, { suave: 1.3, giro: sem }); return { x: x, y: y, z: z, dx: dx, dy: dy, dz: dz, pontos: L }; }   // de longe, um anel sim, outro não
    galho(o, fecha && !longe ? L.concat([[x + dx * r1 * 0.7, y + dy * r1 * 0.7, z + dz * r1 * 0.7, r1 * 0.78], [x + dx * r1 * 1.15, y + dy * r1 * 1.15, z + dz * r1 * 1.15, 0]]) : L, lados, cor, { suave: 1.3, giro: sem });      // a forquilha não mostra a boca do tronco
    return { x: x, y: y, z: z, dx: dx, dy: dy, dz: dz, pontos: L };
  }
  function raizes(o, r, cor, sem, n) {
    if (longe) return;
    for (var i = 0; i < n; i++) { var a = i * Math.PI * 2 / n + sem, c = Math.cos(a), s = Math.sin(a); K.folha(o, [c * r * 0.4 - s * r * 0.55, 0.5 * r + 0.12, s * r * 0.4 + c * r * 0.55, c * r * 0.4 + s * r * 0.55, 0.5 * r + 0.12, s * r * 0.4 - c * r * 0.55, c * r * 2.3, -0.12, s * r * 2.3], cor, c, 0.9, s); }
  }

  // ── árvores ──────────────────────────────────────────────────────────────────────────────
  // Copa de cartões: cada tufo são alguns quadrados soltos com um ramalhete recortado por alfa (a borda
  // é de folha, não de placa), todos com a normal de uma bola: a luz faz volume, de um lado e do outro
  // do cartão. O desenho é um atlas de 2 × 2 gerado aqui; o tronco lê um canto opaco dele.
  var COPA = 0, EUCALIPTO = 1, IPE = 2, PINHO = 3, OPACO = [0.0015, 0.0015];
  var paraSombra = false, finoDemais = 0.07;           // 'arvore-sombra': os tufos cheios, que só servem para pintar o chão
  var LADO_FOLHA = 256, texFolhas = null;

  function atlasDeFolhas() {
    var L = LADO_FOLHA, W = L * 2, c = document.createElement('canvas'), i, k, s = Sorte.de(35, 8, 2);
    c.width = c.height = W;
    var g = c.getContext('2d', { willReadFrequently: true });
    function cinza(v, q) { v = Math.max(0, Math.min(255, v)); return 'rgb(' + Math.round(v * (1 + q * 0.06)) + ',' + Math.round(v) + ',' + Math.round(v * (1 - q * 0.14)) + ')'; }
    function folhinha(x, y, a, comp, larg, cor) {
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = cor;
      g.beginPath(); g.moveTo(-comp, 0); g.quadraticCurveTo(0, -larg, comp, 0); g.quadraticCurveTo(0, larg, -comp, 0); g.fill(); g.restore();
    }
    function graveto(x0, y0, x1, y1, l, v) { g.strokeStyle = cinza(v, 1); g.lineWidth = l; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + (s() - 0.5) * 20, (y0 + y1) / 2, x1, y1); g.stroke(); }
    // miolo escuro primeiro, folhas claras por cima e para o alto: o cartão já nasce com volume
    function celula(cx, cy, fn) { g.save(); g.beginPath(); g.rect(cx * L, cy * L, L, L); g.clip(); g.translate(cx * L, cy * L); fn(); g.restore(); }
    celula(0, 0, function () {                         // copa larga: ramalhetes redondos com buracos na beira
      var B = []; for (i = 0; i < 15; i++) { var a = i * 2.4, r = Math.sqrt((i + 0.4) / 15) * 84; B.push([L / 2 + Math.cos(a) * r, L / 2 + Math.sin(a) * r * 0.86, 24 + s() * 15]); }
      for (i = 0; i < 9; i++) graveto(L / 2, L / 2 + 20, B[i + 6][0], B[i + 6][1], 3, 70);
      for (i = 0; i < 1150; i++) {
        var f = i / 1150, b = B[Math.floor(s() * B.length)], t = s() * 6.2832, d = Math.sqrt(s()) * b[2] * 1.15, x = b[0] + Math.cos(t) * d, y = b[1] + Math.sin(t) * d;
        folhinha(x, y, s() * 6.2832, 5 + s() * 4, 3.6 + s() * 2, cinza(58 + f * 88 + (b[1] - y) / b[2] * 40 + (0.5 - y / L) * 50 + s() * 26, s()));
      }
    });
    celula(1, 0, function () {                         // eucalipto: ramos pendentes de folha comprida
      for (i = 0; i < 26; i++) {
        var a = i * 2.4, r = Math.sqrt((i + 0.5) / 26) * 78, x = L / 2 + Math.cos(a) * r, y = 70 + Math.sin(a) * r * 0.55, n = 13 + s() * 9, cai = 46 + s() * 62, lado = (x - L / 2) * 0.25;
        graveto(L / 2, 62, x, y, 2, 88);
        for (k = 0; k < n; k++) { var q = k / n; folhinha(x + lado * q + (s() - 0.5) * 13, y + cai * q, 1.57 + (s() - 0.5) * 1.15, 11 + s() * 7, 3.6, cinza(74 + i * 2.6 + (1 - q) * 46 + s() * 30, s())); }
      }
    });
    celula(0, 1, function () {                         // ipê: cachos de flor nas pontas, poucos e soltos
      for (i = 0; i < 9; i++) {
        var a = i * 2.4 + 0.4, r = Math.sqrt((i + 0.3) / 9) * 82, x = L / 2 + Math.cos(a) * r, y = L / 2 + Math.sin(a) * r * 0.8;
        graveto(L / 2, L * 0.72, x, y, 3, 78);
        for (k = 0; k < 46; k++) { var t = s() * 6.2832, d = Math.sqrt(s()) * (22 + (i % 3) * 5); folhinha(x + Math.cos(t) * d, y + Math.sin(t) * d * 0.8, s() * 6.2832, 6 + s() * 3, 6, cinza(104 + k * 1.7 - Math.sin(t) * 24 + s() * 24, 0.8)); }
      }
    });
    celula(1, 1, function () {                         // pinheiro: galho visto de cima, a base em baixo
      for (i = 0; i < 17; i++) {
        var y0 = L - 8 - i * 14, ab = (i < 3 ? 60 + i * 16 : 108 * (1 - i / 19)) + 6;
        for (var lado = -1; lado <= 1; lado += 2) {
          var xf = L / 2 + lado * ab, yf = y0 - 34;
          graveto(L / 2, y0, xf, yf, 3, 66);
          for (k = 0; k < 34; k++) { var q = k / 34; folhinha(L / 2 + (xf - L / 2) * q + (s() - 0.5) * 9, y0 + (yf - y0) * q + (s() - 0.5) * 15, -1.57 + lado * (0.5 + s() * 0.8), 9, 2.4, cinza(70 + q * 62 + i * 2 + s() * 34, 0)); }
        }
      }
      graveto(L / 2, L, L / 2, 10, 4, 80);
    });
    var px = g.getImageData(0, 0, W, W).data, D = new Uint8Array(W * W * 4);
    for (i = 0; i < D.length; i += 4) {                // sem cor no vazio, os mipmaps fariam uma borda escura
      var y = W - 1 - Math.floor(i / 4 / W), o = (y * W + (i / 4) % W) * 4, al = px[o + 3];
      if (al < 8) { D[i] = 104; D[i + 1] = 106; D[i + 2] = 94; D[i + 3] = 0; } else { D[i] = px[o]; D[i + 1] = px[o + 1]; D[i + 2] = px[o + 2]; D[i + 3] = al; }
    }
    for (var yy = 0; yy < 6; yy++) for (var xx = 0; xx < 6; xx++) { i = (yy * W + xx) * 4; D[i] = D[i + 1] = D[i + 2] = 116; D[i + 3] = 255; } // o canto opaco do tronco
    var t = new THREE.DataTexture(D, W, W, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2;
    t.needsUpdate = true;
    return t;
  }

  /**
   * Material das árvores: Lambert com o recorte das folhas, casca pelo relevo da textura do solo
   * (`texSolo`), luz que atravessa a folha contra o sol, balanço ao vento e a copa que se desfaz em
   * pontinhos quando a câmera encosta nela.
   */
  Malhas.materialDeArvore = function (texSolo) {
    if (!texFolhas) texFolhas = atlasDeFolhas();
    var m = new THREE.MeshLambertMaterial({ vertexColors: true, map: texFolhas, alphaTest: 0.42, side: THREE.DoubleSide });
    m.name = 'arvore';
    m.alphaToCoverage = Palco.antialias;
    var u = Palco.uniformes(null);
    m.onBeforeCompile = function (sh) {
      sh.uniforms.texSolo = { value: texSolo }; sh.uniforms.tempo = u.tempo;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float tempo;\nvarying float vFolha;\nvarying vec4 vCasca;')
        .replace('#include <begin_vertex>', ['#include <begin_vertex>',
          'vFolha = uv.x + uv.y > 0.0055 ? 1.0 : 0.0;',
          'vCasca = vec4( ( position.x + position.z ) * 0.9, ( position.x - position.z ) * 0.9, position.y * 0.2, smoothstep( -0.35, 0.35, abs( normal.x - normal.z ) - abs( normal.x + normal.z ) ) );', // a casca dá a volta: cada face lê o lado que não a estica
          '#ifdef USE_INSTANCING', // a folha treme, a copa inteira balança um pouco
          ' transformed.xz += vFolha * ( vec2( 0.05, 0.035 ) * sin( tempo * 1.1 + instanceMatrix[ 3 ].x * 0.3 + position.y ) + 0.022 * sin( tempo * 3.1 + position.zx * 4.0 ) );',
          '#endif'].join('\n'));
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D texSolo;\nvarying float vFolha;\nvarying vec4 vCasca;')
        .replace('#include <map_fragment>', [
          'float longe = length( vViewPosition );',
          'vec4 tf = texture2D( map, vMapUv );',
          'tf.a *= 1.0 + min( longe, 70.0 ) * 0.016;', // de longe o mipmap dilui o recorte
          'float cs = 0.5;',
          'if ( vFolha > 0.5 ) {',
          '  if ( longe < 2.7 ) { float gr = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ); if ( gr > ( longe - 1.1 ) / 1.6 ) discard; }',
          '  vec3 lado = cross( dFdx( vViewPosition ), dFdy( vViewPosition ) );', // cartão visto de quina vira risco: some
          '  tf.a *= smoothstep( 0.05, 0.3, abs( dot( lado, vViewPosition ) ) / max( length( lado ) * longe, 1e-9 ) );',
          '  diffuseColor.rgb *= tf.rgb * tf.rgb * 3.0; diffuseColor.a = tf.a;',
          '} else {', // casca: sulcos compridos, e de perto as rachaduras finas
          '  vec2 ca = vCasca.xz, cb = vCasca.yz + 0.37;',
          '  cs = mix( texture2D( texSolo, cb ).b * 0.75 + texture2D( texSolo, cb * vec2( 2.7, 1.9 ) ).b * 0.5, texture2D( texSolo, ca ).b * 0.75 + texture2D( texSolo, ca * vec2( 2.7, 1.9 ) ).b * 0.5, vCasca.w );',
          '  if ( longe < 14.0 ) { float fina = mix( texture2D( texSolo, cb * vec2( 7.0, 3.4 ) ).b, texture2D( texSolo, ca * vec2( 7.0, 3.4 ) ).b, vCasca.w ); cs += ( fina - 0.45 ) * 0.55 * ( 1.0 - longe / 14.0 ); }',
          '  diffuseColor.rgb *= max( 0.1 + 1.42 * cs, 0.08 ); diffuseColor.a = 1.0;',
          '}'].join('\n'))
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;') // os dois lados do cartão com a luz da bola
        .replace('#include <lights_fragment_end>', ['#include <lights_fragment_end>', 'if ( vFolha > 0.5 ) {',
          '  float contra = max( dot( normalize( -vViewPosition ), directionalLights[ 0 ].direction ), 0.0 ); contra *= contra;',
          '  reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[ 0 ].color * ( 0.05 + 0.2 * contra * contra );',
          '  reflectedLight.indirectDiffuse *= 1.3;', '}'].join('\n'));
    };
    m.customProgramCacheKey = function () { return 'arvore-2'; };
    return m;
  };

  // Um cartão: centro, meio-lado para o lado (ux,uy,uz) e para cima (vx,vy,vz). `n4`/`c4` = por canto.
  function cartao(o, cel, espelho, C, U, W, normalDe, corDe) {
    var F = o.copa, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], P = [], N = [], R = [], T = [], i, x0 = (cel & 1) * 0.5, y0 = cel < 2 ? 0.5 : 0, m = cel === IPE ? 0.018 : 0.004;   // o canto do ipê é o opaco do tronco: longe dele
    for (i = 0; i < 4; i++) {
      var a = q[i][0], b = q[i][1], p = [C[0] + U[0] * a + W[0] * b, C[1] + U[1] * a + W[1] * b, C[2] + U[2] * a + W[2] * b], e = espelho ? -a : a;
      P.push(p); N.push(normalDe(p)); R.push(corDe(p)); T.push([x0 + (e < 0 ? m : 0.5 - m), y0 + (b < 0 ? m : 0.5 - m)]);
    }
    [0, 1, 2, 0, 2, 3].forEach(function (k) { F.p.push(P[k][0], P[k][1], P[k][2]); F.n.push(N[k][0], N[k][1], N[k][2]); F.c.push(R[k][0], R[k][1], R[k][2]); F.uv.push(T[k][0], T[k][1]); });
  }
  function unir(a, b, k) { var x = a[0] + b[0] * k, y = a[1] + b[1] * k, z = a[2] + b[2] * k, l = Math.sqrt(x * x + y * y + z * z) || 1; return [x / l, y / l, z / l]; }
  // Tufo de cartões. `tufo` (o cheio) continua servindo à sombra pintada e ao arbusto de Malhas.
  function copa(o, cel, x, y, z, rx, ry, rz, cor, sombra, sem, n) {
    if (paraSombra) { tufo(o, x, y, z, rx, ry, rz, cor, sombra, sem, n * 2.4); return; }
    if (longe) n = Math.max(2, Math.round(n * 0.42));
    var A = K.rgb(cor), B = K.rgb(sombra), i, cheio = longe ? 1.22 : 1;
    function normal(p) { return unir([(p[0] - x) / rx, (p[1] - y) / ry + 0.35, (p[2] - z) / rz], [0, 1, 0], 0.15); }
    for (i = 0; i < n; i++) {
      // direções espalhadas na bola; o cartão fica quase de frente para fora, inclinado ao acaso
      var h = 0.94 - 1.5 * (i + 0.5) / n, a = i * 2.39996 + sem, c = Math.sqrt(1 - h * h), d = [Math.cos(a) * c, h, Math.sin(a) * c];
      var f = unir(d, [acaso(sem + i * 3) - 0.5, (acaso(sem + i * 5) - 0.5) * 0.8, acaso(sem + i * 7) - 0.5], 1.3), l = Math.sqrt(f[0] * f[0] + f[2] * f[2]) || 1;
      var U = l < 0.12 ? [1, 0, 0] : [-f[2] / l, 0, f[0] / l], W = [f[1] * U[2], f[2] * U[0] - f[0] * U[2], -f[1] * U[0]], g = (acaso(sem * 2 + i) - 0.5) * (cel === EUCALIPTO ? 0.3 : 1.1), cg = Math.cos(g), sg = Math.sin(g), s = 0.72 * (0.85 + 0.3 * acaso(sem + i)) * cheio;
      if (W[1] < 0) W = [-W[0], -W[1], -W[2]];
      var u = [(U[0] * cg + W[0] * sg) * rx * s, (U[1] * cg + W[1] * sg) * ry * s * 1.15, (U[2] * cg + W[2] * sg) * rz * s], w = [(W[0] * cg - U[0] * sg) * rx * s, (W[1] * cg - U[1] * sg) * ry * s * 1.15, (W[2] * cg - U[2] * sg) * rz * s];
      var m = (acaso(i * 5 + sem) - 0.5) * 0.22;
      cartao(o, cel, acaso(sem + i * 11) > 0.5, [x + d[0] * rx * 0.46, y + d[1] * ry * 0.42, z + d[2] * rz * 0.46], u, w, normal, function (p) { return misturar(B, A, 0.62 + (p[1] - y) / ry * 0.42 + m); });
    }
  }
  /** Junta a madeira (já acabada) e os cartões numa geometria só, com `uv`. */
  function comCopa(o) {
    var F = o.copa, n = o.p.length / 3, uv = new Float32Array(n * 2 + F.uv.length), i;
    for (i = 0; i < n; i++) { uv[i * 2] = OPACO[0]; uv[i * 2 + 1] = OPACO[1]; }
    uv.set(F.uv, n * 2);
    o.p = o.p.concat(F.p); o.n = o.n.concat(F.n); o.c = o.c.concat(F.c);
    var g = K.geometria(o);
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  }

  var CASCA = 0x6b5d4c, CASCA_CLARA = 0xa89e8b, CASCA_MORTA = 0x867d6d;
  // Variação 0 copa larga · 1 eucalipto · 2 ipê quase sem folha · 3 morta · 4 pinheiro (raro)
  function arvore(o, v) {
    var t, i, a, p, c, V = 0x788250, S = 0x3b4629;
    if (!paraSombra) o.copa = { p: [], n: [], c: [], uv: [] };
    finoDemais = v === 2 ? 0.03 : 0.07;                // os galhos finos do ipê seguram as flores: ficam também de longe
    o.variacao = 0.05;
    if (v === 0) {
      t = ramo(o, 0, -0.15, 0, 0.12, 1, 0.05, 1.65, 0.26, 0.175, 4, 9, CASCA, 4, 0, 0.26, true); raizes(o, 0.24, CASCA, 0.4, 5);
      var D = [[0.95, 0.75, 0.2, 1.75], [-0.75, 0.9, 0.5, 1.7], [-0.1, 0.95, -0.85, 1.6]];
      for (i = 0; i < 3; i++) {
        p = ramo(o, t.x, t.y - 0.1, t.z, D[i][0], D[i][1], D[i][2], D[i][3], 0.135, 0.05, 3, 6, CASCA, 11 + i * 4, 0.4, 0.22);
        copa(o, COPA, p.x * 1.1, p.y + 0.3, p.z * 1.1, 1.45, 0.85, 1.35, i === 1 ? 0x89864e : V, S, 3 + i * 7, 8);
        a = i * 2.1 - 1.2; copa(o, COPA, t.x + Math.cos(a) * 1.85, t.y + 1.05 + i * 0.12, t.z + Math.sin(a) * 1.75, 0.95, 0.6, 0.9, i === 2 ? 0x89864e : V, S, 47 + i * 5, 5);
        // o galho que segura o tufo do meio, e dois gravetos por dentro da copa
        c = p.pontos[1]; if (!paraSombra && !longe) { ramo(o, c[0], c[1], c[2], t.x + Math.cos(a) * 1.7 - c[0], 0.9, t.z + Math.sin(a) * 1.6 - c[2], 1.25, 0.06, 0.02, 2, 4, CASCA, 61 + i * 3, 0.3, 0.25); ramo(o, p.x, p.y, p.z, p.dx * 0.6 + Math.sin(a) * 0.7, 0.5, p.dz * 0.6 - Math.cos(a) * 0.7, 0.85, 0.045, 0.012, 2, 3, CASCA, 71 + i * 3, 0.2, 0.4); }
      }
      if (!paraSombra && !longe) ramo(o, t.x, t.y, t.z, 0.05, 1, 0.08, 1.6, 0.1, 0.03, 2, 5, CASCA, 83, 0.1, 0.3);
      copa(o, COPA, t.x + 0.1, t.y + 1.95, t.z + 0.1, 1.35, 0.85, 1.3, 0x838854, S, 31, 7);
    } else if (v === 1) {
      t = ramo(o, 0, -0.15, 0, 0.04, 1, 0.02, 6.2, 0.21, 0.07, 6, 8, CASCA_CLARA, 9, 0.1, 0.08); raizes(o, 0.18, 0x8a8070, 1, 4);
      var Q = [[3, 0.9, 0.7, 0.3, 1.2], [4, -0.8, 0.8, -0.4, 1.3], [4, 0.3, 0.9, 0.8, 1.25], [5, 0.75, 0.8, -0.6, 1.0]], E1 = 0x7f8763, E2 = 0x414b36;
      for (i = 0; i < 4; i++) { c = t.pontos[Q[i][0]]; p = ramo(o, c[0], c[1], c[2], Q[i][1], Q[i][2], Q[i][3], Q[i][4], longe ? 0.071 : 0.058, 0.02, 2, 4, CASCA_CLARA, 20 + i * 3, 0.5, 0.2); copa(o, EUCALIPTO, p.x, p.y + 0.1, p.z, 0.95, 0.9, 0.9, E1, E2, 5 + i * 9, 6); }
      copa(o, EUCALIPTO, t.x + 0.1, t.y + 0.3, t.z, 0.95, 1.0, 0.95, 0x8a916c, E2, 41, 7); copa(o, EUCALIPTO, t.x - 0.35, t.y - 0.7, t.z + 0.3, 0.8, 0.75, 0.8, E1, E2, 77, 5);
      if (!longe) K.folhaDupla(o, [0.17, 1.5, 0.1, 0.05, 1.5, 0.2, 0.2, 0.75, 0.24], 0x6b5a45, 0.6, 0.1, 0.8);   // casca solta
    } else if (v === 2) {
      t = ramo(o, 0, -0.15, 0, -0.08, 1, 0.05, 2.0, 0.19, 0.13, 4, 8, 0x7a6e5e, 7, 0, 0.24, true); raizes(o, 0.17, 0x7a6e5e, 0.2, 4);
      for (i = 0; i < 4; i++) {
        a = i * 1.62 + 0.4; p = ramo(o, t.x, t.y - 0.05, t.z, Math.cos(a) * 0.8, 0.95, Math.sin(a) * 0.8, 1.7, 0.09, 0.036, 3, 5, 0x7a6e5e, 31 + i * 5, 0.5, 0.35);
        for (var j = 0; j < 2; j++) {
          var q = ramo(o, p.x, p.y, p.z, p.dx + (j ? 0.6 : -0.5) * Math.sin(a), p.dy + 0.3, p.dz + (j ? -0.6 : 0.5) * Math.cos(a), 1.05, 0.033, 0.009, 2, 3, 0x7a6e5e, 57 + i * 7 + j * 3, 0.5, 0.45);
          if (!paraSombra || (i + j) % 2 === 0) copa(o, IPE, q.x, q.y - 0.02, q.z, 0.74, 0.52, 0.74, 0xd8b84e, 0xa07f38, 3 + i * 5 + j * 2, longe ? 7 : 5);
        }
      }
    } else if (v === 3) {
      t = ramo(o, 0, -0.15, 0, 0.14, 1, -0.06, 3.1, 0.24, 0.1, 5, 8, CASCA_MORTA, 17, 0, 0.3); raizes(o, 0.23, CASCA_MORTA, 0.9, 5);
      galho(o, [[t.x, t.y, t.z, 0.1], [t.x + 0.08, t.y + 0.5, t.z + 0.02, 0.05], [t.x + 0.02, t.y + 0.85, t.z, 0]], longe ? 3 : 5, CASCA_MORTA);     // topo lascado
      var Z = [[3, 0.95, 0.5, 0.2, 1.7], [4, -0.9, 0.55, 0.35, 1.5], [4, 0.3, 0.7, -0.9, 1.35], [5, 0.7, 0.7, 0.5, 0.9]];
      for (i = 0; i < 4; i++) { c = t.pontos[Z[i][0]]; p = ramo(o, c[0], c[1], c[2], Z[i][1], Z[i][2], Z[i][3], Z[i][4], 0.075, 0.025, 3, 4, CASCA_MORTA, 80 + i * 6, 0.6, 0.45); ramo(o, p.x, p.y, p.z, p.dx + 0.4, p.dy, p.dz - 0.5, 0.6, 0.024, 0.006, 2, 3, CASCA_MORTA, 90 + i, 0.5, 0.5); ramo(o, p.x, p.y, p.z, p.dx - 0.5, p.dy + 0.4, p.dz + 0.4, 0.5, 0.024, 0.006, 1, 3, CASCA_MORTA, 95 + i, 0.5, 0.5); }
      if (!longe) for (i = 0; i < 3; i++) { c = t.pontos[1 + i]; a = 2.4 + i * 2.1; ramo(o, c[0], c[1] - 0.2, c[2], Math.cos(a), 0.35, Math.sin(a), 0.42 - i * 0.05, 0.055, 0.03, 1, 5, CASCA_MORTA, 101 + i, 0, 0.1, true); }
    } else pinheiro(o);
    finoDemais = 0.07;
  }
  // Pinheiro: andares de galhos caídos, cada galho um cartão que sai do tronco.
  function pinheiro(o) {
    var t = ramo(o, 0, -0.15, 0, 0.03, 1, 0, 5.6, 0.17, 0.04, 4, 8, CASCA, 3, 0, 0.05), C = K.rgb(0x5f6f46), E = K.rgb(0x2b3421), i, k, andares = paraSombra ? 5 : longe ? 7 : 8;
    raizes(o, 0.16, CASCA, 0.3, 4);
    for (i = 0; i < andares; i++) {
      var f = i / (andares - 1), h = 1.35 + f * 3.75, r = 1.75 - f * 1.35, N = longe ? 4 : (i < 5 ? 5 : 4), eixo = t.pontos[4][0] * h / 5.5;
      if (paraSombra) { tufo(o, eixo, h, 0, r, 0.5, r, 0x55643f, 0x242c1b, i, 8); continue; }
      for (k = 0; k < N; k++) {
        var a = (k + i * 0.43) * Math.PI * 2 / N, ca = Math.cos(a), sa = Math.sin(a), rr = r * (0.88 + 0.24 * acaso(i * 9 + k)), cai = 0.55 * rr + 0.12 * acaso(k + i * 3), lg = rr * (longe ? 0.95 : 0.78);
        cartao(o, PINHO, k & 1, [eixo + ca * rr / 2, h + 0.35 - cai / 2, sa * rr / 2], [-sa * lg, 0, ca * lg], [ca * rr / 2, -cai / 2, sa * rr / 2],
          function (p) { return unir([p[0] - eixo, 0.7 * r, p[2]], [0, 1, 0], 0); }, function (p) { return misturar(E, C, 0.25 + 0.75 * Math.sqrt((p[0] - eixo) * (p[0] - eixo) + p[2] * p[2]) / r); });
      }
    }
    if (paraSombra) return;
    for (i = 0; i < 2; i++) cartao(o, PINHO, i, [t.x, 5.55, 0], i ? [0, 0, 0.34] : [0.34, 0, 0], [0, 0.62, 0], function (p) { return unir([p[0] - t.x, 0.3, p[2]], [0, 1, 0], 0.4); }, function () { return C; }); // a ponta
  }
  function cascaEChao(v) { return { tom: 0.1, escala: 1.4, umido: 0.6, forcaUmida: 0.4, oc: 0.5, forca: 0.4, chao: true }; }
  registrar('arvore', 5, arvore, cascaEChao);
  // Quantos cantos de folha caem no pedaço opaco do atlas (viram placa maciça) e quantos triângulos tem.
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.arvore = function (id, v) { var g = objeto(id, v), u = g.attributes.uv, n = 0, f = 0; if (u) for (var i = 0; i < u.count; i++) { var a = u.getX(i), b = u.getY(i); if (a + b <= 0.0055) continue; f++; if (a < 0.0125 && b < 0.0125) n++; } return { placa: n, folhas: f / 6, triangulos: (g.index ? g.index.count : g.attributes.position.count) / 3 }; };
  // As mesmas árvores, mesmo tamanho e mesma silhueta (os mesmos tufos, com menos cartões e maiores).
  registrar('arvore-longe', 5, function (o, v) { longe = true; try { arvore(o, v); } finally { longe = false; } }, null);
  registrar('arvore-sombra', 5, function (o, v) { longe = paraSombra = true; try { arvore(o, v); } finally { longe = paraSombra = false; } }, null);

  // ── mato, pedra e madeira no chão ────────────────────────────────────────────────────────
  registrar('arbusto', 2, function (o, v) {
    var i, a, C = v ? 0x857a46 : 0x5f6c3e, S = v ? 0x3f3820 : 0x262f1a;
    for (i = 0; i < 4; i++) { a = i * 1.7 + v; galho(o, [[0, -0.05, 0, 0.022], [Math.cos(a) * 0.22, 0.3, Math.sin(a) * 0.22, 0.014], [Math.cos(a) * 0.5, 0.6 + i * 0.06, Math.sin(a) * 0.5, 0]], 3, CASCA); }
    tufo(o, 0.02, 0.5, 0, 0.55, 0.46, 0.52, C, S, 5 + v * 3, 20);
    tufo(o, 0.46, 0.3, 0.24, 0.38, 0.32, 0.38, v ? 0x938849 : 0x6d7845, S, 11 + v, 13);
    tufo(o, -0.4, 0.28, 0.2, 0.36, 0.3, 0.34, C, S, 23 + v, 13);
  }, { tom: 0.1, escala: 0.5, oc: 0.45, forca: 0.55, chao: true });
  registrar('touceira', 3, function (o, v) {
    if (v === 0) laminas(o, 20, 0.2, 0.62, 0.022, 0x8d8a55, 0x3b4024, 3, 0.55);
    else if (v === 1) laminas(o, 22, 0.3, 0.95, 0.02, 0xa3925c, 0x4a4428, 8, 0.4);
    else { laminas(o, 9, 0.16, 0.42, 0.07, 0x6a7449, 0x2f3622, 5, 0.9); laminas(o, 8, 0.12, 0.7, 0.02, 0x9a8f58, 0x3b4024, 15, 0.4); }
  }, null);
  registrar('pedra', 3, function (o, v) {
    var i, R = v === 0 ? [[0, 0.24, 0, 0.78, 0.5, 0.6, 7, 2]] : (v === 1 ? [[0, 0.3, 0, 0.74, 0.55, 0.6, 7, 9], [0.62, 0.14, 0.32, 0.42, 0.3, 0.36, 6, 4]] : [[0, 0.1, 0, 0.8, 0.26, 0.66, 7, 13], [-0.5, 0.08, 0.5, 0.3, 0.2, 0.26, 5, 6]]);
    for (i = 0; i < R.length; i++) { var q = R[i]; K.bolha(o, q[0], q[1], q[2], q[3], q[4], q[5], q[6], COR.pedra, 0.26, q[7]); }
    for (i = 0; i < o.p.length; i += 3) {                 // musgo no topo e do lado da sombra
      var k = Math.max(0, o.n[i + 1] - 0.45) * 1.1 * K.ruido(o.p[i] * 3, 1, o.p[i + 2] * 3) + Math.max(0, -o.n[i + 2] - 0.5) * 0.3, m = K.rgb(0x5a6338);
      o.c[i] += (m[0] - o.c[i]) * k; o.c[i + 1] += (m[1] - o.c[i + 1]) * k; o.c[i + 2] += (m[2] - o.c[i + 2]) * k;
    }
    K.empedrar(o);
  }, { tom: 0.14, escala: 0.5, umido: 0.22, forcaUmida: 0.6, corUmida: 0x3c392a, oc: 0.45, forca: 0.6, chao: true });
  registrar('tronco-caido', 2, function (o, v) {
    var C = v ? CASCA_MORTA : CASCA;
    galho(o, [[-1.7, 0.27, 0.06, 0.3], [-0.9, 0.25, -0.04, 0.265], [0.2, 0.24, 0.05, 0.25], [1.1, 0.21, 0, 0.21], [1.65, 0.2, 0.05, 0.17]], 8, C, { suave: 0.9, tampas: 3, corTampa: 0x9a8260 });
    ramo(o, -0.5, 0.4, 0.05, 0.3, 0.9, 0.6, 0.8, 0.085, 0.035, 2, 4, C, 3, 0, 0.4); ramo(o, 0.7, 0.35, -0.05, 0.5, 0.6, -0.8, 0.7, 0.07, 0.02, 2, 4, C, 8, 0, 0.4);
    K.folha(o, [-1.72, 0.45, 0.2, -1.72, 0.12, 0.2, -2.05, 0.3, 0.1], 0x8a7452, -0.3, 0.3, 1); K.folha(o, [-1.72, 0.5, -0.1, -1.72, 0.2, 0.15, -1.95, 0.42, 0.0], 0x8a7452, -0.3, 0.8, 0.5);
    for (var i = 0; i < o.p.length; i += 3) { var k = Math.max(0, o.n[i + 1] - 0.3) * 0.95 * K.ruido(o.p[i] * 1.8 + v * 9, 2, 3), m = K.rgb(0x5f6b36); o.c[i] += (m[0] - o.c[i]) * k; o.c[i + 1] += (m[1] - o.c[i + 1]) * k; o.c[i + 2] += (m[2] - o.c[i + 2]) * k; }
  }, { tom: 0.12, escala: 0.6, umido: 0.2, forcaUmida: 0.5, oc: 0.5, forca: 0.7, chao: true });
  registrar('toco', 2, function (o, v) {
    var h = v ? 0.62 : 0.38;
    galho(o, [[0, -0.08, 0, 0.38], [0.01, 0.12, 0, 0.27], [0.02, h, 0.01, 0.245]], 8, CASCA, { suave: 0.8 });
    galho(o, [[0.02, h - 0.02, 0.01, 0.24], [0.02, h - 0.012, 0.01, 0.235]], 8, 0xa58b63, { tampas: 2 });
    galho(o, [[0.02, h - 0.02, 0.01, 0.13], [0.02, h - 0.006, 0.01, 0.125]], 7, 0x846a47, { tampas: 2 });
    raizes(o, 0.3, CASCA, 0.5, 5);
    if (v) K.folhaDupla(o, [0.24, h - 0.02, -0.06, 0.2, h - 0.02, 0.12, 0.27, h + 0.28, 0.02], 0x8a7452, 1, 0, 0.2);      // lasca em pé
  }, { tom: 0.12, escala: 0.4, umido: 0.25, forcaUmida: 0.6, oc: 0.4, forca: 0.7, chao: true });

  K.tufo = tufo; K.laminas = laminas; K.ramo = ramo;
})();
