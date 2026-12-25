// Os marcos no horizonte: a chaminé, a matriz, o edifício, as caixas-d'água, a torre de rádio, a barragem. A névoa fecha a 70–120 m
// e o vale tem 2 km: sem isto, de longe só se via névoa. São silhuetas na cor da névoa, um pouco mais escuras, desenhadas
// na borda dela no tamanho aparente certo; quando o lugar de verdade entra na vista, a silhueta sai. Uma chamada, umas 400 faces.
(function () {
  var malha = null, U = { raioH: { value: 100 }, forcaH: { value: 1 } };
  function montar() {
    var P = [], C = [], b = null;
    function tri(a, q, r) { [a, q, r].forEach(function (v) { P.push(v[0], v[1], v[2]); C.push(b[0], b[1], b[2]); }); }
    function quad(a, q, r, s) { tri(a, q, r); tri(a, r, s); }
    function marco(x, z) { b = [x, Mundo.altura(x, z), z]; }
    /** Tronco de n lados, de raio r0 a r1; n = 4 com `quadro` é caixa de meia largura r. */
    function tronco(dx, y0, dz, r0, r1, h, n, rz) { var i, k = [], a, m = n === 4 ? Math.PI / 4 : 0, e = n === 4 ? 1.414 : 1; for (i = 0; i <= n; i++) { a = m + i * 2 * Math.PI / n; k.push([Math.cos(a) * e, Math.sin(a) * e * (rz || 1)]); }
      if (!y0) { y0 = -16; h += 16; } // a base desce na névoa: senão, de longe, o prédio parece boiar
      for (i = 0; i < n; i++) { var p = k[i], q = k[i + 1], Y = b[1] + y0; quad([b[0] + dx + p[0] * r0, Y, b[2] + dz + p[1] * r0], [b[0] + dx + q[0] * r0, Y, b[2] + dz + q[1] * r0], [b[0] + dx + q[0] * r1, Y + h, b[2] + dz + q[1] * r1], [b[0] + dx + p[0] * r1, Y + h, b[2] + dz + p[1] * r1]); if (r1 > 0.3) tri([b[0] + dx, Y + h, b[2] + dz], [b[0] + dx + p[0] * r1, Y + h, b[2] + dz + p[1] * r1], [b[0] + dx + q[0] * r1, Y + h, b[2] + dz + q[1] * r1]); } }
    marco(680, 588); tronco(16, 0, 4, 2.1, 1.3, 40, 7); tronco(0, 0, 0, 13, 13, 11, 4, 0.7); tronco(-10, 0, 0, 5, 5, 17, 4);                      // a usina e a chaminé
    marco(420, 136); tronco(0, 0, 0, 8, 8, 25, 4, 0.8); tronco(2, 25, 0, 2.4, 2.4, 4, 4);                                                     // o Edifício Aurora
    marco(262, 203); tronco(0, 0, 0, 7, 7, 10, 4, 1.4); tronco(-4, 0, -9, 2.2, 2.2, 19, 4); tronco(-4, 19, -9, 2.4, 0.1, 6, 4);                // a matriz
    marco(222, -27); tronco(0, 0, 0, 14, 14, 13, 4, 0.6); marco(300, 60); tronco(-30, 0, 10, 9, 9, 9, 4); tronco(24, 0, -8, 11, 11, 12, 4); tronco(70, 0, 20, 10, 10, 8, 4);   // o hospital e os telhados
    marco(-560, 130); for (var i = 0; i < 4; i++) tronco(i & 1 ? 1.6 : -1.6, 0, i & 2 ? 1.6 : -1.6, 0.3, 0.3, 11, 4); tronco(0, 11, 0, 3, 3, 4.4, 8); tronco(0, 15.4, 0, 3.1, 0.1, 1.4, 8); // a caixa-d'água da Vila
    marco(-470, 300); tronco(0, 0, 0, 5, 5, 7, 4, 1.3); tronco(0, 0, 8, 1.6, 1.6, 13, 4); tronco(0, 13, 8, 1.7, 0.1, 4, 4);                      // a igreja
    marco(-380, -520); tronco(-6, 0, -8, 2.3, 0.35, 40, 4); marco(-464, -152); tronco(0, 0, 0, 2.2, 2.2, 8, 8); tronco(0, 8, 0, 2.3, 0.1, 1.8, 8); // a torre de rádio; o silo da fazenda
    marco(484, 600); tronco(0, 0, 0, 14, 14, 9, 4, 0.6); marco(566, 802); tronco(0, 0, 0, 9, 9, 7, 4); marco(764, 850); tronco(0, 0, 0, 1, 0.8, 22, 4); tronco(-7, 20, 0, 9, 9, 1, 4, 0.06);  // armazém, garagem, o guindaste do ferro-velho
    marco(660, -440); tronco(0, 0, 0, 10, 10, 8, 4); tronco(9, 0, 6, 0.5, 0.2, 22, 4); marco(590, -380); tronco(0, 0, 0, 11, 11, 5, 4, 0.6);         // a quarentena
    marco(-80, -868); b[1] -= 6; tronco(0, 0, 0, 1, 1, 1, 4); quad([b[0] - 92, b[1], b[2]], [b[0] + 92, b[1], b[2]], [b[0] + 100, b[1] + 42, b[2]], [b[0] - 100, b[1] + 42, b[2]]);     // a barragem
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('marco', new THREE.BufferAttribute(new Float32Array(C), 3));
    var m = new THREE.MeshBasicMaterial({ color: 0x808080, side: THREE.DoubleSide, fog: true });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.raioH = U.raioH; sh.uniforms.forcaH = U.forcaH;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 marco;\nuniform float raioH;\nuniform float forcaH;\nvarying float vEscuro;')
        .replace('#include <begin_vertex>', ['float dm = length( marco.xz - cameraPosition.xz );', 'vec3 transformed = dm < raioH * 1.02 ? vec3( 0.0, -9999.0, 0.0 ) : cameraPosition + ( position - cameraPosition ) * ( raioH / dm );',
          'vEscuro = forcaH * smoothstep( raioH, raioH * 1.6, dm ) * ( 0.10 + 0.30 * exp( - ( dm - raioH ) / 420.0 ) ) * smoothstep( -15.0, 5.0, position.y - marco.y );'].join('\n'));
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vEscuro;').replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.rgb *= 1.0 - vEscuro;');
    };
    m.customProgramCacheKey = function () { return 'horizonte-1'; };
    malha = new THREE.Mesh(g, m); malha.name = 'horizonte'; malha.frustumCulled = false; malha.matrixAutoUpdate = false; malha.renderOrder = 1; Palco.cena.add(malha);
  }
  Sistemas.registrar({ nome: 'horizonte', ordem: 97, atualizar: function () {
    if (!malha) { if (!Palco.cena || !Estradas.mapa()) return; montar(); }
    var f = Palco.cena.fog; U.raioH.value = f.far * 0.97; U.forcaH.value = 1 - 0.8 * Math.min(1, Clima.chuva || 0);
    malha.visible = f.far > 55 && Palco.info().qualidade !== 'baixa' && // na baixa o desenho a mais não cabe no teto
      !(typeof Tunel !== 'undefined' && Tunel.coberto && Tunel.coberto(Jogador.pos.x, Jogador.pos.y, Jogador.pos.z));
  } });
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.horizonte = { faces: function () { return malha ? malha.geometry.attributes.position.count / 3 : 0; }, malha: function () { return malha; } };
})();
