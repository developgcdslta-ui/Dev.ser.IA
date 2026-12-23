// Bonecos: um lote de personagens de partes rígidas (as de `Malhas.partes()`), desenhado numa chamada só.
// As partes viram uma geometria única, em que cada vértice sabe a parte dele, e as matrizes de cada parte
// de cada boneco vão numa textura de números que o vertex shader lê: 3 pontos de matriz + 1 de cor. O
// jogador usa um lote de 1; os Afogados, um de 40. Quantas partes e em que ordem quem diz é Malhas.
// A 4ª casa do ponto da cor é a dobra do tornozelo: o pé articula no shader, sem ser uma parte.
// Trocar de pose nunca é seco: cada boneco guarda a última pose e mistura até a nova (`TEMPOS`).
var Bonecos = (function () {
  var cor = new THREE.Color(), tom = new THREE.Color();
  var _w = new THREE.Matrix4(), _r = new THREE.Matrix4(), _eixo = new THREE.Vector3();
  var conhecidas = Object.create(null);

  /** Malhas sabe fazer a pose `tipo`? (As desconhecidas saem iguais a 'parado'.) */
  function temPose(tipo) {
    if (conhecidas[tipo] === undefined) {
      var a = {}, b = {}, igual = true, k, f;
      for (f = 0; f <= 1; f += 0.25) {
        Malhas.pose(tipo, f, a); Malhas.pose('parado', f, b);
        for (k in a) if (typeof a[k] === 'number' && Math.abs(a[k] - (b[k] || 0)) > 1e-4) igual = false;
      }
      conhecidas[tipo] = !igual;
    }
    return conhecidas[tipo];
  }

  // Uma geometria por variante, feita das partes de Malhas (que continuam no cache dela).
  var fundidas = Object.create(null);
  function fundir(variante, P) {
    var id = variante || 'padrao', g = fundidas[id];
    if (g) return g;
    var n = 0, k, i, o = 0;
    for (k = 0; k < P.geometrias.length; k++) n += P.geometrias[k].attributes.position.count;
    var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), tin = new Float32Array(n * 3), parte = new Float32Array(n), peca = new Float32Array(n);
    for (k = 0; k < P.geometrias.length; k++) {
      var a = P.geometrias[k].attributes;
      for (i = 0; i < a.position.count; i++, o++) {
        pos[o * 3] = a.position.getX(i); pos[o * 3 + 1] = a.position.getY(i); pos[o * 3 + 2] = a.position.getZ(i);
        nor[o * 3] = a.normal.getX(i); nor[o * 3 + 1] = a.normal.getY(i); nor[o * 3 + 2] = a.normal.getZ(i);
        tin[o * 3] = a.color.getX(i); tin[o * 3 + 1] = a.color.getY(i); tin[o * 3 + 2] = a.color.getZ(i);
        parte[o] = k; if (a.peca) peca[o] = a.peca.getX(i);
      }
    }
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(tin, 3)); g.setAttribute('parte', new THREE.BufferAttribute(parte, 1));
    g.setAttribute('peca', new THREE.BufferAttribute(peca, 1));
    fundidas[id] = g;
    return g;
  }
  // Três linhas da matriz (a, b, c) e a cor, na coluna da parte e na linha do boneco; o 4º valor da cor é
  // o ângulo do pé. PEÇAS TROCÁVEIS (veja 38-malhas-afogado.js): o último texel da linha diz que peça a
  // instância usa em cada lugar, e o vértice de um lugar (`peca` > 0) lê posição, normal e cor da
  // textura `pecas` em vez dos atributos.
  var LER = 'attribute float parte;\nattribute float peca;\nuniform highp sampler2D ossos;\nuniform highp sampler2D pecas;\nuniform int pecasTronco;\n'
    + 'vec4 osso(int k) { return texelFetch(ossos, ivec2(int(parte + 0.5) * 4 + k, gl_InstanceID), 0); }\n'
    + 'vec3 daPeca(int k) { int c = int(peca + 0.5), w = int(texelFetch(ossos, ivec2(textureSize(ossos, 0).x - 1, gl_InstanceID), 0).x + 0.5); int linha = c >= 1000 ? pecasTronco + w / 16 : w % 16;\n'
    + ' return texelFetch(pecas, ivec2(c >= 1000 ? c - 1000 : c - 1, linha * 3 + k), 0).xyz; }\n'
    // o pé (abaixo do tornozelo da canela) gira em torno dele; nas outras partes a dobra é 0
    + 'vec3 noPe(vec3 v, float eixo) { float a = osso(3).w * (1.0 - smoothstep(-0.392, -0.345, position.y)), c = cos(a), s = sin(a), y = v.y + eixo; return vec3(v.x, y * c - v.z * s - eixo, y * s + v.z * c); }\n';
  // Sumir por pontilhado (câmera colada no corpo): `some` 0..1. Só no lote que pede.
  var PONTOS = 'uniform float some;\nvoid pontilhar() { if (some > 0.0 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) < some) discard; }\n';
  function articular(material, textura, chave, some, trocas, umido) {
    material.onBeforeCompile = function (sh) {
      sh.uniforms.ossos = { value: textura }; sh.uniforms.pecas = { value: trocas.tex }; sh.uniforms.pecasTronco = { value: trocas.tronco };
      if (umido !== undefined && Malhas.luzDePersonagem) Malhas.luzDePersonagem(sh, umido);
      if (some) {
        sh.uniforms.some = some;
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PONTOS).replace('#include <clipping_planes_fragment>', 'pontilhar();\n#include <clipping_planes_fragment>');
      }
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + LER)
        .replace('#include <color_vertex>', '#include <color_vertex>\n if (peca > 0.5) vColor.rgb = daPeca(2);\n vColor.rgb *= peca == 0.0 ? osso(3).rgb : texelFetch(ossos, ivec2(3, gl_InstanceID), 0).rgb;')
        // escala diferente por eixo: a normal divide pelo quadrado do comprimento de cada coluna
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n if (peca > 0.5) objectNormal = daPeca(1);\n { vec3 a = osso(0).xyz, b = osso(1).xyz, c = osso(2).xyz;\n'
          + ' objectNormal = noPe(objectNormal, 0.0) / (a * a + b * b + c * c); objectNormal = vec3(dot(a, objectNormal), dot(b, objectNormal), dot(c, objectNormal)); }')
        .replace('#include <begin_vertex>', 'vec4 noOsso = vec4(peca > 0.5 ? daPeca(0) : noPe(position, 0.37), 1.0);\n vec3 transformed = vec3(dot(osso(0), noOsso), dot(osso(1), noOsso), dot(osso(2), noOsso));');
    };
    material.customProgramCacheKey = function () { return chave; };
    return material;
  }

  // ── mistura entre poses ──────────────────────────────────────────────────────────────────
  // Segundos de uma pose à outra. [de, para, s]: vale a primeira linha que casa; '*' = qualquer.
  var TEMPOS = [['pulando', '*', 0.2], ['*', 'pulando', 0.17], ['*', 'caido', 0.09], ['*', 'caindo', 0.28], ['*', 'atacando', 0.09], ['*', 'agarrando', 0.09], ['caido', '*', 0.22], ['caindo', '*', 0.14],
    ['parado', 'andando', 0.13], ['*', 'parado', 0.16], ['*', 'agachado', 0.2], ['*', '*', 0.2]];
  var PASSADAS = { andando: 1, correndo: 1, 'agachado-andando': 1, arrastando: 1, perseguindo: 1, mancando: 1, ferido: 1 };
  var nomes = [], numeros = Object.create(null), tempos = [];
  function numero(tipo) { var k = numeros[tipo]; if (k === undefined) { k = numeros[tipo] = nomes.length; nomes.push(tipo); } return k; }
  function tempoDe(a, b) {
    var k = a * 64 + b, i, T;
    if (tempos[k] === undefined) for (i = 0; i < TEMPOS.length; i++) { T = TEMPOS[i]; if ((T[0] === '*' || T[0] === nomes[a]) && (T[1] === '*' || T[1] === nomes[b])) { tempos[k] = T[2]; break; } }
    return tempos[k];
  }

  function criar(capacidade, cena, variante, opcoes) {
    var P = Malhas.partes(variante), PARTES = P.geometrias.length;
    var n = Math.max(1, Math.floor(Number.isFinite(capacidade) ? capacidade : 1)), k, i;
    var B = { capacidade: n, partes: PARTES, malha: null, matrizes: [], pose: {}, cena: cena, visivel: true, ordem: P.medidas.ordem, lugares: [], desenhados: 0 };
    // As matrizes e os tons de cada boneco ficam aqui, pelo número dele; `compor` leva à placa só os que se veem.
    var aceso = new Uint8Array(n), tons3 = [], P3 = new Float32Array(n * 3), luz = new Float32Array(n).fill(1), vestido = new Uint8Array(n);
    var forma = new Float32Array(n * 3).fill(1);
    // mistura: a última pose, a pose de partida, o tipo de agora, o que ainda anda por baixo, quando começou e quanto dura
    var CAMPOS = Malhas.CAMPOS, NC = CAMPOS.length, ultima = new Float32Array(n * NC), partida = new Float32Array(n * NC), antes = {}, passoDt = 0;
    var tipoDe = new Int8Array(n).fill(-1), vivo = new Int8Array(n).fill(-1), inicio = new Float64Array(n), dura = new Float32Array(n), relogio = 0;
    var pes = new Float32Array(n * 2), PE_E = P.medidas.ordem.indexOf('canelaE'), PE_D = P.medidas.ordem.indexOf('canelaD'), some = opcoes && opcoes.some ? { value: 0 } : null;
    B.some = some; B.modo = null;       // modo = { passo, corrida, giro } da passada (Malhas.pose)
    for (k = 0; k < PARTES; k++) {
      B.lugares.push(new Float32Array(n * 16)); tons3.push(new Float32Array(n * 3).fill(1));
      B.matrizes.push(new THREE.Matrix4());
    }
    var LARGO = PARTES * 4 + 1, ossos = new Float32Array(LARGO * n * 4); // 4 texels por parte e 1 com as peças trocáveis
    var textura = new THREE.DataTexture(ossos, LARGO, n, THREE.RGBAFormat, THREE.FloatType);
    textura.magFilter = THREE.NearestFilter; textura.minFilter = THREE.NearestFilter; textura.needsUpdate = true;
    var G = P.trocas, trocas = { tronco: G ? G.tronco : 0, tex: G ? new THREE.DataTexture(G.dados, G.largura, G.altura, THREE.RGBAFormat, THREE.FloatType) : textura };
    if (G) { trocas.tex.magFilter = trocas.tex.minFilter = THREE.NearestFilter; trocas.tex.needsUpdate = true; }
    // Material próprio, cópia do 'personagem': o de Malhas continua servindo a armas e mãos.
    var mat = articular(Malhas.material('personagem').clone(), textura, (some ? 'bonecos-some-3' : 'bonecos-3') + (variante === 'afogado' ? '-umido' : ''), some, trocas, variante === 'afogado' ? 1 : 0);
    mat.name = 'bonecos';
    var malha = B.malha = new THREE.InstancedMesh(fundir(variante, P), mat, n);
    for (i = 0; i < n; i++) malha.setMatrixAt(i, _w.identity());  // quem posiciona são os ossos
    malha.name = 'boneco'; malha.count = 0; malha.visible = false;
    malha.frustumCulled = false; // as instâncias andam pelo mundo: uma esfera fixa ficaria velha
    malha.matrixAutoUpdate = false;
    malha.castShadow = true;     // só vale quando o Palco liga a sombra do sol
    malha.customDepthMaterial = articular(new THREE.MeshDepthMaterial(), textura, 'bonecos-fundo-3', null, trocas);
    cena.add(malha);

    /**
     * Põe o boneco `i` de pés em (x, y, z), olhando para `rumo`, na pose `tipo` em `fase` (0..1).
     * `ajuste(pose, i)` (opcional) mexe na pose antes de montar: tranco, mira, mancar. Não aloca.
     */
    B.por = function (i, tipo, fase, x, y, z, rumo, escala, ajuste) {
      if (i < 0 || i >= n) return;
      var s = Malhas.pose(tipo, fase, B.pose, 0, B.modo), e = escala || 1;
      transitar(s, i, numero(tipo), fase);
      if (ajuste) ajuste(s, i);
      Malhas.boneco(s, 0, 0, 0, 0, 1, B.matrizes);
      _w.makeTranslation(x, y, z);
      _r.makeRotationY(rumo || 0); _w.multiply(_r);
      _r.makeScale(forma[i * 3] * e, forma[i * 3 + 1] * e, forma[i * 3 + 2] * e); _w.multiply(_r);
      for (var q = 0; q < PARTES; q++) { B.matrizes[q].premultiply(_w); B.matrizes[q].toArray(B.lugares[q], i * 16); }
      pes[i * 2] = s.canelaEp; pes[i * 2 + 1] = s.canelaDp;
      P3[i * 3] = x; P3[i * 3 + 1] = y + 0.9; P3[i * 3 + 2] = z; aceso[i] = 1;
      if (n === 1) B.compor(null);
    };
    // Quando o tipo muda, sai da última pose e chega à nova em `tempoDe` segundos. Entre duas passadas, a
    // antiga continua andando por baixo, na mesma fase: as pernas não congelam no meio do passo.
    function transitar(s, i, id, fase) {
      var o = i * NC, k, c, u, de, chao0, chao1;
      if (tipoDe[i] < 0) vivo[i] = -2;   // acabou de aparecer: já nasce na pose
      else if (tipoDe[i] !== id) {
        vivo[i] = vivo[i] === -2 && PASSADAS[nomes[tipoDe[i]]] && PASSADAS[nomes[id]] ? tipoDe[i] : -1;
        for (k = 0; k < NC; k++) partida[o + k] = ultima[o + k];
        inicio[i] = relogio - passoDt; dura[i] = tempoDe(tipoDe[i], id);
      }
      tipoDe[i] = id;
      if (vivo[i] !== -2) {
        u = (relogio - inicio[i]) / dura[i];
        if (u >= 1) vivo[i] = -2;
        else {
          u = u * u * (3 - 2 * u); de = antes;
          if (vivo[i] >= 0) Malhas.pose(nomes[vivo[i]], fase, de, 0, B.modo); else for (k = 0; k < NC; k++) de[CAMPOS[k]] = partida[o + k];
          // a altura mistura só a folga até o chão: o pé mais baixo continua encostado no caminho
          chao1 = s.altura; Malhas.assentar(s, true); chao1 -= s.altura; chao0 = de.altura; Malhas.assentar(de, true); chao0 -= de.altura;
          for (k = 0; k < NC; k++) { c = CAMPOS[k]; s[c] = de[c] + (s[c] - de[c]) * u; }
          Malhas.assentar(s, true); s.altura += chao0 + (chao1 - chao0) * u;
        }
      }
      for (k = 0; k < NC; k++) ultima[o + k] = s[CAMPOS[k]];
    }
    /** Anda o relógio das misturas: uma vez por quadro, antes dos `por`. */
    B.andar = function (dt) { relogio += dt; passoDt = dt; };
    /** A próxima pose do boneco `i` entra seca (nasceu, foi levado para outro lugar). */
    B.saltar = function (i) { tipoDe[i] = -1; };
    /** A próxima mistura parte do que se VÊ (com arma e tranco), não só da pose. Lote de 1. */
    B.congelar = function () { for (var k = 0; k < NC; k++) ultima[k] = B.pose[CAMPOS[k]] || 0; };
    B.esconder = function (i) {
      if (i < 0 || i >= n) return;
      aceso[i] = 0; tipoDe[i] = -1;
      if (n === 1) B.compor(null);
    };
    /** Corpo do boneco `i`: largura, altura e fundo em relação ao modelo. */
    B.formar = function (i, lx, ly, lz) { forma[i * 3] = lx; forma[i * 3 + 1] = ly; forma[i * 3 + 2] = lz; };
    /** Peças trocáveis do boneco `i` (número de `Malhas.pecasDoAfogado`; 0 = nenhuma). */
    B.vestir = function (i, pecas) { vestido[i] = pecas; };
    /** Tom do boneco `i` (multiplica a cor do vértice). `tons` (opcional) = um hex por parte, vezes o tom. */
    B.tingir = function (i, hex, tons) {
      if (i < 0 || i >= n) return;
      for (var q = 0; q < PARTES; q++) {
        cor.set(hex);
        if (tons && tons[q] !== undefined) cor.multiply(tom.set(tons[q]));
        cor.toArray(tons3[q], i * 3);
      }
    };
    /** Escurece o boneco `i` conforme a sombra do sol no chão em (x, z) e, com `y`, a luz do cômodo, aos poucos. Chame antes de `por`. */
    B.sombrear = function (i, x, z, dt, y) {
      if (typeof Pedacos === 'undefined' || typeof Pedacos.sombraEm !== 'function') return;
      var dentro = y !== undefined && typeof Construcoes !== 'undefined' && Construcoes.luzEm ? Construcoes.luzEm(x, y + 1, z) : 1;
      luz[i] = misturar(luz[i], dentro < 1 ? dentro : 1 - 0.42 * Pedacos.sombraEm(x, z), dt < 0 ? 1 : suave(9, dt));
    };
    /** Leva à placa só quem está de pé no lote e, com `camera`, dentro da vista e antes da névoa fechar. */
    B.compor = function (camera) {
      var k = 0, j, q, a, longe = 1e9, tg = 0, folga = 0;
      if (camera) {
        var W = camera.matrixWorld.elements;
        tg = Math.tan(camera.fov * Math.PI / 360) * Math.sqrt(1 + camera.aspect * camera.aspect) / (camera.zoom || 1);
        folga = 1.5 * Math.sqrt(1 + tg * tg);
        longe = (cena.fog && Number.isFinite(cena.fog.far) ? cena.fog.far : camera.far) + 2;
      }
      for (j = 0; j < n; j++) {
        if (!aceso[j]) continue;
        if (camera) {
          var dx = P3[j * 3] - W[12], dy = P3[j * 3 + 1] - W[13], dz = P3[j * 3 + 2] - W[14], d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > longe * longe) continue;
          var fundo = -(dx * W[8] + dy * W[9] + dz * W[10]);
          // atrás da câmera, só quem está a 4 m (a sombra dele ainda aparece)
          if (d2 > 16 && Math.sqrt(Math.max(0, d2 - fundo * fundo)) > fundo * tg + folga) continue;
        }
        for (q = 0; q < PARTES; q++) {
          var de = B.lugares[q], o = j * 16, tq = tons3[q], w = (k * LARGO + q * 4) * 4;
          for (a = 0; a < 3; a++, w += 4) { ossos[w] = de[o + a]; ossos[w + 1] = de[o + 4 + a]; ossos[w + 2] = de[o + 8 + a]; ossos[w + 3] = de[o + 12 + a]; }
          ossos[w] = tq[j * 3] * luz[j]; ossos[w + 1] = tq[j * 3 + 1] * luz[j]; ossos[w + 2] = tq[j * 3 + 2] * luz[j]; ossos[w + 3] = q === PE_E ? pes[j * 2] : q === PE_D ? pes[j * 2 + 1] : 0;
        }
        ossos[(k * LARGO + LARGO - 1) * 4] = vestido[j];
        k++;
      }
      B.desenhados = k;
      malha.count = k; malha.visible = B.visivel && k > 0;
      if (k) textura.needsUpdate = true;
    };
    /** Liga ou desliga o desenho do lote inteiro. */
    B.mostrar = function (sim) {
      B.visivel = !!sim;
      malha.visible = B.visivel && B.desenhados > 0;
    };
    B.descartar = function () {
      B.cena.remove(malha); malha.dispose(); mat.dispose(); malha.customDepthMaterial.dispose(); textura.dispose(); if (G) trocas.tex.dispose();
    };
    return B;
  }

  return { criar: criar, temPose: temPose };
})();
