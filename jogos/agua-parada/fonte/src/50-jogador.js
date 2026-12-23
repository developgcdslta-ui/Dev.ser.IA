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

// Jogador: o boneco de Malhas, andar, correr, pular, agachar e a câmera em 1ª e 3ª pessoa, com mira,
// tranco do tiro e ajuda de mira. Lê AÇÕES da Entrada, nunca botões. O que está na mão é das Armas.
// Números: plano/30-sistemas.md (velocidades) e plano/40-controles-e-telas.md §6 e §7 (câmera e ajuda).
var Jogador = (function () {
  var INICIO_X = -760, INICIO_Z = 700, RUMO_INICIAL = Math.PI / 2 + 0.2; // de frente para o comboio, com a rodovia seguindo para o leste
  var ANDAR = 3.2, CORRER = 5.6, AGACHADO = 1.5, MIRANDO = 1.6, PULO = 6.6, GRAVIDADE = -20;
  var OLHO = 1.62, OLHO_BAIXO = 1.05;
  var GRAU = Math.PI / 180;
  var CAM = { dist: 3.2, distMira: 1.5, alto: 1.55, lado: 0.75, ladoMira: 0.6, distDentro: 2 };
  var SOME_DE = 1.1, SOME_ATE = 0.6;      // 3ª pessoa: o corpo some por pontilhado entre estas distâncias da câmera
  var MORTE = { queda: 0.9, dist: 4.2, pitch: 0.46, tempo: 1.2 };
  var PITCH1 = [-1.4, 1.4], PITCH3 = [-0.87, 1.13];
  // Ajuda de mira (só controle e toque): freio e cone do freio, arrasto, cone do encaixe ao mirar e ao atirar.
  var AJUDAS = {
    desligado: { freio: 1, cone: 0, arrasto: 0, encaixe: 0, encaixeTiro: 0 },
    leve: { freio: 0.7, cone: 4 * GRAU, arrasto: 0.3, encaixe: 6 * GRAU, encaixeTiro: 0 },
    forte: { freio: 0.5, cone: 6 * GRAU, arrasto: 0.6, encaixe: 12 * GRAU, encaixeTiro: 8 * GRAU },
  };
  var ROTULOS = { 'pt-BR': ['ABRIR', 'FECHAR'], en: ['OPEN', 'CLOSE'], es: ['ABRIR', 'CERRAR'] };
  var J = {
    boneco: null, sombra: null, respiro: 0,
    pos: new THREE.Vector3(INICIO_X, 0, INICIO_Z), vx: 0, vz: 0, vy: 0, noChao: true, rumo: RUMO_INICIAL,
    yaw: RUMO_INICIAL + Math.PI, pitch: 0.12, cam: 3, modo: 'ape', pronto: false,
    agachado: false, correndo: false, abaixo: 0, voo: 0, forca: 0, morteT: 0,
    coice: 0, coiceAlvo: 0, coiceLado: 0, coiceLadoAlvo: 0, coiceEspera: 0, susto: 0, sustoLado: 0,
    dist: CAM.dist, lado: CAM.lado, mira: 0, piso: 0, fovBase: 0, fovPosto: 0, corpoPerto: false, rotulo: '',
    // passada: a fase (0..1) anda com a DISTÂNCIA; dela saem as pernas, o balanço da câmera e o som do passo
    fase: 0, sentido: 1, anda: 0, giro: 0, desloc: 0.25, amplo: 0, parado: 9, tempo: 0,
    // o que o corpo mostra por cima da pose: pouso, golpe levado, troca de arma, olhar
    pouso: 9, dor: 9, dorF: 0, dorL: 0, trocando: 9, olhaY: 0, olhaX: 0, livre: 1, vivo: 0, quedaRumo: 0, ladeira: 0,
    ombro: 1, ombroQuer: 1, ombroEspera: 0, some: 0,
  };
  var passada = { passo: 1.6, corrida: 0, giro: 0 };       // o que Malhas.pose precisa saber desta passada
  var armaAgora = {};
  var ajuda = 'leve';
  var alvoId = -1, alvoYaw = 0, alvoRelogio = 0, freioAgora = 1, ima = { t: 0, yaw: 0, pitch: 0 };
  var corpo = { x: 0, y: 0, z: 0, raio: 0.4, altura: 1.8 }, corpo0 = { x: 0, z: 0 };
  var mov = { x: 0, y: 0 };
  var giro = { yaw: 0, pitch: 0 };
  var alvo = new THREE.Vector3(), _o = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3();
  var batida = { x: 0, y: 0, z: 0, dist: 0, tipo: '', id: 0 }, batida2 = { x: 0, y: 0, z: 0, dist: 0, tipo: '', id: 0 };
  var achado = { id: -1, x: 0, y: 0, z: 0, dist: 0, yaw: 0, pitch: 0 };
  var interacoes = [], contato = null, contatoPorta = null, interacaoRelogio = 0;

  function som(nome, v, x, z) { if (typeof Som !== 'undefined' && typeof Som.tocar === 'function') Som.tocar(nome, v, x, z); }
  function morto() { return typeof Sobrevivencia !== 'undefined' && !!Sobrevivencia.morto; }
  function temArmas() { return typeof Armas !== 'undefined'; }
  function limitarPitch(p) { var L = J.cam === 1 ? PITCH1 : PITCH3; return limitar(p, L[0], L[1]); }

  function iniciar() {
    J.boneco = Bonecos.criar(1, Palco.cena, undefined, { some: true });
    J.boneco.modo = passada;
    J.boneco.tingir(0, 0xffffff);   // com cor de lote ele pode escurecer na sombra
    J.sombra = Mundo.criarSombra(0.6);
    Palco.cena.add(J.sombra);
    J.pronto = true;
    posicionar(INICIO_X, INICIO_Z, RUMO_INICIAL);
  }

  /** Põe o jogador em (x, z). Com y acima do chão (save no meio do pulo), ele continua caindo dali. */
  function posicionar(x, z, rumo, y) {
    x = limitar(x, -1020, 1020); z = limitar(z, -1020, 1020);
    var alto = Number.isFinite(y) ? y + 0.4 : Mundo.altura(x, z) + 1;
    var chao = Colisao.pisoEm(x, z, alto);
    J.pos.set(x, chao, z);
    J.vx = 0; J.vz = 0; J.vy = 0; J.noChao = true; J.piso = chao; J.morteT = 0; J.anda = 0; J.amplo = 0; J.pouso = J.dor = J.trocando = 9; J.parado = 9; J.ombro = J.ombroQuer = 1; J.some = 0;
    J.coice = J.coiceAlvo = J.coiceLado = J.coiceLadoAlvo = 0; ima.t = 0; alvoId = -1; J.susto = 0;
    J.rumo = Number.isFinite(rumo) ? rumo : RUMO_INICIAL;
    if (Number.isFinite(y) && y > chao + 0.05) { J.pos.y = y; J.piso = y; J.noChao = false; }
    J.yaw = J.rumo + Math.PI;
    if (!J.pronto) return;
    J.boneco.saltar(0);
    aplicarTransformacao();
    apontarCamera(true, 0);
  }

  // ── o corpo ──────────────────────────────────────────────────────────────────────────────
  function sobeDesce(t, sobe, desce) { if (t >= sobe + desce) return 0; t = t < sobe ? t / sobe : 1 - (t - sobe) / desce; return t * t * (3 - 2 * t); }
  /** O que vai por cima da pose, embaixo da arma e depois dela (Armas mexe nos braços e no tronco). */
  function ajustarPose(pose) {
    if (J.morteT > 0) { pose.tombo = J.ladeira * Math.min(1, J.morteT / MORTE.queda); return; }
    var k = sobeDesce(J.pouso, 0.08, 0.16), livre = J.livre, q;
    if (k > 0) { Malhas.abaixar(pose, 0.12 * k); pose.tronco += 0.2 * k; pose.cabeca -= 0.12 * k; pose.bracoEz += 0.22 * k; pose.bracoDz -= 0.22 * k; }
    if (J.vivo > 0.01) { Malhas.viver(pose, J.tempo, 3, J.vivo * J.vivo * (3 - 2 * J.vivo)); if (J.noChao) Malhas.assentar(pose, true); }
    // a cabeça acompanha para onde a câmera olha
    pose.cabecaY += J.olhaY * livre * 0.7; pose.troncoY += J.olhaY * livre * 0.18; pose.cabeca += J.olhaX * livre * 0.45;
    if (temArmas() && Armas.ajustar) Armas.ajustar(pose, J.pitch - J.coice);
    // trocar de arma: a mão direita vai ao quadril, larga uma e volta com a outra
    if (J.trocando < 0.42) {
      q = Math.sin(J.trocando / 0.42 * Math.PI); q = q * q * (3 - 2 * q);
      pose.bracoD = misturar(pose.bracoD, 0.5, q); pose.antebracoD = misturar(pose.antebracoD, -1.25, q); pose.bracoDz = misturar(pose.bracoDz, -0.32, q); pose.bracoDy = misturar(pose.bracoDy, -0.35, q);
      pose.troncoY -= 0.16 * q; pose.troncoZ -= 0.06 * q; pose.cabeca += 0.22 * q; pose.cabecaY -= 0.25 * q;
    }
    // golpe levado: o tronco foge dele e a cabeça vai atrás
    k = sobeDesce(J.dor, 0.1, 0.26);
    if (k > 0) {
      pose.tronco += J.dorF * 0.35 * k; pose.troncoZ -= J.dorL * 0.3 * k; pose.troncoY += J.dorL * 0.28 * k; pose.cabeca += J.dorF * 0.3 * k; pose.cabecaZ -= J.dorL * 0.2 * k;
      pose.bracoE -= 0.3 * k; pose.bracoEz += 0.32 * k; pose.bracoDz -= 0.25 * k; Malhas.abaixar(pose, 0.05 * k);
    }
  }
  function guardaDaArma() { return temArmas() && Armas.emGuarda ? 1 : 0; }

  function aplicarTransformacao() {
    var tipo = 'parado', fase = J.respiro;
    if (J.morteT > 0) { tipo = 'caindo'; fase = J.morteT / MORTE.queda; }
    else if (!J.noChao && (J.voo > 0.12 || J.vy > 2)) { tipo = 'pulando'; fase = limitar(0.5 - J.vy / PULO * 0.5, 0, 0.999); }
    else {
      if (andando()) { tipo = 'andando'; fase = J.fase; }
      if (J.abaixo > 0.5) tipo = tipo === 'parado' ? 'agachado' : 'agachado-andando';
    }
    J.boneco.por(0, tipo, fase, J.pos.x, J.pos.y, J.pos.z, J.rumo, 1, ajustarPose);
    mostrarCorpo();
    var chao = Colisao.pisoEm(J.pos.x, J.pos.z, J.pos.y + 0.5);
    J.sombra.position.set(J.pos.x, chao + 0.05, J.pos.z);
    var s = limitar(1 - (J.pos.y - chao) * 0.12, 0.45, 1);
    J.sombra.scale.set(s, 1, s);
  }
  function mostrarCorpo() {
    J.boneco.some.value = J.some; J.boneco.mostrar(J.cam === 3 && J.some < 0.98);
    J.boneco.visivel = J.cam === 3 && J.some < 0.55;     // é o que as Armas leem: a arma some com o corpo já meio desfeito
  }

  // Soltou o manche: já se apruma enquanto freia, em vez de escorregar no meio do passo.
  function andando() { return J.anda >= (J.forca > 0.05 ? 0.3 : 0.8); }

  // ── a passada ────────────────────────────────────────────────────────────────────────────
  function cruzou(p, de, d) { var x = d > 0 ? p - de : de - p; x -= Math.floor(x); return x > 0 && x <= Math.abs(d); }
  /** Que chão é este, para o som do passo. */
  function chaoEm(x, y, z) {
    if (typeof Mundo.aguaEm === 'function' && Mundo.aguaEm(x, z) > y + 0.02) return 'agua';
    var e = typeof Estradas !== 'undefined' && typeof Estradas.tipoEm === 'function' ? Estradas.tipoEm(x, z) : '';
    if (e === 'rodovia' || e === 'rua') return 'asfalto';
    if (typeof Construcoes !== 'undefined' && Construcoes.dentro && Construcoes.dentro(x, y + 1, z)) return 'madeira';
    if (e === 'terra') return 'terra';
    var c = typeof Pedacos !== 'undefined' && Pedacos.chaoEm ? Pedacos.chaoEm(x, z, y, 0) : null;
    return c && (c.terra > 0.5 || c.rocha > 0.5) ? 'terra' : 'capim';
  }
  function pisou() {
    if (typeof Som.passo === 'function' && (Som.passo.length || J.abaixo < 0.5)) Som.passo(chaoEm(J.pos.x, J.pos.y, J.pos.z), J.agachado ? 0.4 : J.correndo ? 1.3 : 1, J.pos.x, J.pos.z);
    Eventos.emitir('barulho', J.pos.x, J.pos.z, J.correndo ? 14 : J.agachado || J.forca < 0.5 ? 2 : 6, 'passo');
    passos++; if (aoPisar) aoPisar(J);
  }
  var passos = 0, aoPisar = null;
  /** Vira o corpo para `alvo` sem passar de `teto` radianos no quadro: meia-volta é um giro, não um estalo. */
  function virarPara(alvo, k, teto) { var d = Math.atan2(Math.sin(alvo - J.rumo), Math.cos(alvo - J.rumo)); J.rumo += limitar(d * k, -teto, teto); }
  /** Anda a passada: `dist` = metros que o corpo andou de verdade neste passo. */
  function andarPassada(dt, dist) {
    var vel = Math.sqrt(J.vx * J.vx + J.vz * J.vz), real = Math.min(dt > 0 ? dist / dt : 0, vel * 1.1), dif = 0;
    J.anda = misturar(J.anda, real, suave(22, dt));
    if (!andando()) { J.parado += dt; J.amplo = misturar(J.amplo, 0, suave(10, dt)); passada.giro = J.giro = misturar(J.giro, 0, suave(10, dt)); passada.corrida = misturar(passada.corrida, 0, suave(8, dt)); return; }
    if (J.parado > 0.25) { J.fase = 0; J.sentido = 1; }    // sai com um pé no chão e o outro já indo
    J.parado = 0;
    // para que lado o corpo anda: até de lado o quadril vira; de costas a passada volta
    if (vel > 0.2) {
      dif = Math.atan2(J.vx, J.vz) - J.rumo; dif -= Math.round(dif / (Math.PI * 2)) * Math.PI * 2;
      if (J.cam === 1 || guardaDaArma()) { if (J.sentido > 0 ? Math.abs(dif) > 1.75 : Math.abs(dif) < 1.4) J.sentido = -J.sentido; }
      else { J.sentido = 1; dif = Math.abs(dif) > 1.6 ? 0 : dif * (1 - Math.abs(dif) / 1.6); }   // o corpo já está virando para lá: as pernas só ajudam
      if (J.sentido < 0) dif += dif > 0 ? -Math.PI : Math.PI;
    }
    J.giro = misturar(J.giro, limitar(dif, -1.571, 1.571), suave(16, dt)); if (Math.abs(J.giro) < 0.004) J.giro = 0;
    passada.giro = J.giro;
    passada.corrida = misturar(passada.corrida, J.abaixo > 0.5 ? 0 : limitar((J.anda - 3.5) / 1.7, 0, 1), suave(12, dt));
    var ciclo = J.abaixo > 0.5 ? 0.55 + 0.37 * J.anda : Malhas.ciclo(J.anda, passada.corrida);
    passada.passo = ciclo = ciclo * (J.sentido < 0 ? 0.85 : 1) * (1 - 0.18 * Math.abs(Math.sin(J.giro)));
    J.amplo = misturar(J.amplo, J.noChao ? 1 : 0, suave(12, dt));
    if (!J.noChao) return;
    var d = J.sentido * dist / ciclo, antes = J.fase, p = Malhas.pousos('andando'), i = J.sentido > 0 ? 0 : 2;
    if (Math.abs(d) > 0.45) return;                         // teleporte
    J.desloc = misturar(J.desloc, p[i], suave(12, dt));
    J.fase += d; J.fase -= Math.floor(J.fase);
    if (cruzou(p[i], antes, d) || cruzou(p[i + 1], antes, d)) pisou();
  }

  function definirCamera(cam) {
    J.cam = cam === 1 ? 1 : 3;
    J.pitch = limitarPitch(J.pitch);
    J.corpoPerto = false; J.some = 0; J.ombro = J.ombroQuer = 1;
    if (J.cam === 1) J.rumo = J.yaw + Math.PI;
    if (!J.pronto) return;
    aplicarTransformacao();
    apontarCamera(true, 0);
  }

  // ── ajuda de mira ────────────────────────────────────────────────────────────────────────
  function ajudaAgora() {
    if (Entrada.fonteOlhar === 'mouse') return AJUDAS.desligado;
    if (ajuda === 'auto') return Palco.tela === 'full' ? AJUDAS.leve : AJUDAS.forte;
    return AJUDAS[ajuda] || AJUDAS.leve;
  }
  /** O Afogado mais central num cone em volta do retículo, com a linha livre. Preenche `achado`. */
  function procurarAlvo(cone, alcance) {
    if (typeof Afogados === 'undefined' || !Afogados.alvoNaMira || cone <= 0) return false;
    raioDaCamera(_o, _d);
    if (!Afogados.alvoNaMira(_o.x, _o.y, _o.z, _d.x, _d.y, _d.z, cone, alcance, J.pos.x, J.pos.z, achado)) return false;
    // yaw e pitch que põem o alvo no retículo. Em 3ª pessoa a câmera olha paralela, deslocada para o lado.
    var alto = J.pos.y + (J.cam === 1 ? OLHO - J.abaixo * (OLHO - OLHO_BAIXO) : CAM.alto - J.abaixo * (OLHO - OLHO_BAIXO) * 0.8);
    var vx = achado.x - J.pos.x, vz = achado.z - J.pos.z, D = Math.sqrt(vx * vx + vz * vz) || 1;
    var lado = J.cam === 1 ? 0 : (temArmas() && Armas.mirando ? CAM.ladoMira : CAM.lado) * J.ombroQuer;
    achado.yaw = Math.atan2(-vx, -vz) + Math.asin(limitar(lado / D, -0.8, 0.8));
    achado.pitch = -Math.atan2(achado.y - alto, Math.sqrt(Math.max(0.01, D * D - lado * lado)));
    return true;
  }
  /** Gira a mira para o alvo mais central em 0,15 s (ao mirar e, na ajuda forte, ao atirar). */
  function encaixar(aoAtirar) {
    var A = ajudaAgora(), cone = aoAtirar ? A.encaixeTiro : A.encaixe;
    if (!cone || !procurarAlvo(cone, 30)) return false;
    var dy = achado.yaw - J.yaw;
    ima.yaw = dy - Math.round(dy / (Math.PI * 2)) * Math.PI * 2;
    ima.pitch = achado.pitch - J.pitch; ima.t = 0.15;
    return true;
  }
  function ajudarMira(dt, mexendo) {
    var A = ajudaAgora(), armado = temArmas() && Armas.deFogo;
    if (ima.t > 0) {
      var f = Math.min(1, dt / ima.t);
      J.yaw += ima.yaw * f; J.pitch = limitarPitch(J.pitch + ima.pitch * f);
      ima.yaw *= 1 - f; ima.pitch *= 1 - f; ima.t -= dt;
    }
    if (!armado || !A.cone) { alvoId = -1; freioAgora = 1; return; }
    alvoRelogio -= dt;
    if (alvoRelogio <= 0) { // no máximo 10 buscas por segundo
      alvoRelogio = 0.1;
      var antes = alvoId;
      if (procurarAlvo(A.cone, Armas.alcance)) {
        alvoId = achado.id;
        if (antes === alvoId && mexendo && ima.t <= 0) {
          var dy = achado.yaw - alvoYaw; dy -= Math.round(dy / (Math.PI * 2)) * Math.PI * 2;
          J.yaw += limitar(dy, -0.05, 0.05) * A.arrasto;   // o alvo anda de lado, a mira acompanha um pouco
        }
        alvoYaw = achado.yaw;
      } else alvoId = -1;
      freioAgora = alvoId >= 0 ? A.freio : 1;
    }
  }

  // ── interação contextual ─────────────────────────────────────────────────────────────────
  /**
   * Outros módulos oferecem o que fazer ali: fn(x, y, z, dx, dz) → null ou { rotulo, dist, usar() }.
   * Devolva sempre o MESMO objeto (preenchido de novo): roda 8 vezes por segundo. Vence o de menor `dist`.
   */
  function registrarInteracao(fn) { if (typeof fn === 'function') interacoes.push(fn); }
  function rotular(novo) {
    if (novo === J.rotulo) return;
    J.rotulo = novo;
    if (typeof Toque !== 'undefined') Toque.contexto(novo);
  }
  function procurarInteracao(dt) {
    interacaoRelogio -= dt;
    if (interacaoRelogio > 0) return;
    interacaoRelogio = 0.12;
    var melhor = 1e9, fx = -Math.sin(J.yaw), fz = -Math.cos(J.yaw), rotulo = '', i;
    contato = null; contatoPorta = null;
    if (typeof Construcoes !== 'undefined' && typeof Construcoes.portaPerto === 'function') {
      var porta = Construcoes.portaPerto(J.pos.x + fx * 0.6, J.pos.y + 1, J.pos.z + fz * 0.6, 1.5);
      if (porta) { contatoPorta = porta; rotulo = (ROTULOS[IDIOMA] || ROTULOS['pt-BR'])[porta.aberta ? 1 : 0]; melhor = 1.5; }
    }
    for (i = 0; i < interacoes.length; i++) {
      var c = null;
      try { c = interacoes[i](J.pos.x, J.pos.y, J.pos.z, fx, fz); } catch (e) { if (window.console && console.warn) console.warn('[interação]', e && e.message ? e.message : e); }
      if (!c || !c.rotulo) continue;
      var d = Number.isFinite(c.dist) ? c.dist : 1;
      if (d <= melhor) { melhor = d; contato = c; contatoPorta = null; rotulo = c.rotulo; }
    }
    rotular(rotulo);
  }
  function interagir() {
    interacaoRelogio = 0; procurarInteracao(0);
    Entrada.desligar('mirar');
    if (contatoPorta) Construcoes.usarPorta(contatoPorta);   // o barulho e o som são dela
    else if (contato && typeof contato.usar === 'function') contato.usar();
    else return false;
    interacaoRelogio = 0;
    return true;
  }

  // ── um passo da simulação (dt em segundos, no máximo 1/30) ───────────────────────────────
  function atualizar(dt) {
    var armas = temArmas(), vivo = !morto(), mirando = armas && Armas.mirando;
    Entrada.mover(mov);
    var fov = J.fovBase > 0 ? Math.tan(Palco.camera.fov * GRAU / 2) / Math.tan(J.fovBase * GRAU / 2) : 1;
    Entrada.ajustarOlhar(mirando, fov, freioAgora);
    Entrada.olhar(dt, giro);
    if (!vivo) {
      if (J.morteT === 0) { J.vx *= 0.3; J.vz *= 0.3; rotular(''); comecarMorte(); }
      J.morteT += dt; J.rumo = anguloMisturar(J.rumo, J.quedaRumo, suave(9, dt)); mov.x = 0; mov.y = 0; giro.yaw = 0; giro.pitch = 0;
    } else J.morteT = 0;
    J.yaw += giro.yaw;
    if (J.yaw > 1000 || J.yaw < -1000) J.yaw = J.yaw % (Math.PI * 2);
    J.pitch = limitarPitch(J.pitch + giro.pitch);
    J.forca = Math.min(1, Math.sqrt(mov.x * mov.x + mov.y * mov.y));
    if (vivo) {
      ajudarMira(dt, J.forca > 0.05 || giro.yaw !== 0 || giro.pitch !== 0);
      if (Entrada.apertou('camera')) { definirCamera(J.cam === 1 ? 3 : 1); Som.menu(); }
      if (Entrada.apertou('pular')) pular();
      if (Entrada.apertou('agachar')) { J.agachado = !J.agachado || J.correndo; if (J.agachado) Entrada.desligar('correr'); }
      if (Entrada.apertou('interagir')) interagir();
      procurarInteracao(dt);
    }
    andarCoice(dt);

    var podeCorrer = typeof Sobrevivencia === 'undefined' || Sobrevivencia.podeCorrer !== false;
    if (vivo && mirando && Entrada.apertou('mirar') && Entrada.acao('correr')) Entrada.desligar('correr'); // mirar sai da corrida
    J.correndo = vivo && podeCorrer && !(armas && Armas.disparando) && Entrada.acao('correr') && J.forca > 0.05;
    if (J.correndo) { J.agachado = false; if (mirando) { Entrada.desligar('mirar'); mirando = false; } } // correr levanta e sai da mira
    J.abaixo = misturar(J.abaixo, J.agachado && vivo ? 1 : 0, suave(12, dt));
    if (J.abaixo < 0.002) J.abaixo = 0;
    corpo.altura = J.agachado ? 1.2 : 1.8;
    var vmax = J.correndo ? CORRER : mirando ? MIRANDO : J.agachado ? AGACHADO : ANDAR;
    if (typeof Sobrevivencia !== 'undefined' && Sobrevivencia.passo < 1) vmax *= Sobrevivencia.passo;   // peso demais ou perna machucada
    // frente de quem olha = (-sen yaw, -cos yaw); direita = (cos yaw, -sen yaw)
    var fx = -Math.sin(J.yaw), fz = -Math.cos(J.yaw);
    var rx = Math.cos(J.yaw), rz = -Math.sin(J.yaw);
    var dx = rx * mov.x - fx * mov.y;
    var dz = rz * mov.x - fz * mov.y;
    var k = suave(J.noChao ? 11 : 3, dt);
    J.vx = misturar(J.vx, dx * vmax, k);
    J.vz = misturar(J.vz, dz * vmax, k);
    if (J.cam === 1 && vivo) J.rumo = J.yaw + Math.PI;               // 1ª pessoa: o corpo acompanha o olhar
    else if (vivo && armas && Armas.emGuarda) virarPara(J.yaw + Math.PI, suave(20, dt), 18 * dt); // vira para a mira
    else if (J.forca > 0.05) virarPara(Math.atan2(dx, dz), suave(12, dt), 11 * dt);

    corpo.x = corpo0.x = J.pos.x; corpo.y = J.pos.y; corpo.z = corpo0.z = J.pos.z;
    Colisao.mover(corpo, J.vx * dt, J.vz * dt);
    if (typeof Afogados !== 'undefined' && Afogados.afastar && vivo && Afogados.afastar(corpo, dt)) Colisao.mover(corpo, 0, 0); // não atravessa quem está na frente
    J.pos.x = corpo.x; J.pos.z = corpo.z;

    var chao = Colisao.pisoEm(J.pos.x, J.pos.z, J.pos.y + 0.5);
    var pousou = false;
    if (J.noChao) {
      if (J.pos.y - chao > 0.6) J.noChao = false; else J.pos.y = chao; // desce rampa sem "voar"; sobe sempre
    }
    J.voo = J.noChao ? 0 : J.voo + dt;
    if (!J.noChao) {
      J.vy += GRAVIDADE * dt;
      J.pos.y += J.vy * dt;
      if (J.pos.y <= chao) { J.pos.y = chao; J.vy = 0; J.noChao = true; pousou = true; }
    }

    J.tempo += dt; J.pouso += dt; J.dor += dt; J.trocando += dt;
    if (pousou) J.pouso = 0;
    if (armas && Armas.estado) { var trocava = armaAgora.trocando; Armas.estado(armaAgora); if (armaAgora.trocando && !trocava) J.trocando = 0; }
    var ex = J.pos.x - corpo0.x, ez = J.pos.z - corpo0.z;
    if (vivo) andarPassada(dt, Math.sqrt(ex * ex + ez * ez)); else { J.anda = 0; J.amplo = misturar(J.amplo, 0, suave(10, dt)); }
    // a cabeça vira para onde a câmera olha, até onde o pescoço deixa
    var olha = J.yaw + Math.PI - J.rumo; olha -= Math.round(olha / (Math.PI * 2)) * Math.PI * 2;
    J.olhaY = misturar(J.olhaY, J.cam === 3 && Math.abs(olha) < 2.3 && !J.correndo ? limitar(olha, -1.1, 1.1) : 0, suave(7, dt)); J.olhaX = misturar(J.olhaX, limitar(J.pitch - 0.12, -0.8, 0.8), suave(9, dt));
    // o que ele faz à toa entra devagar e sai depressa, nunca de um quadro para o outro
    J.livre = limitar(J.livre + (guardaDaArma() ? -dt : dt) / 0.18, 0, 1);
    J.vivo = limitar(J.vivo + (vivo && J.parado > 0.6 && J.noChao && J.abaixo < 0.5 && !guardaDaArma() ? dt / 0.8 : -dt / 0.25), 0, 1);
    J.boneco.andar(dt);
    J.respiro += dt * 0.3;
    if (J.respiro > 1) J.respiro -= 1;
    J.boneco.sombrear(0, J.pos.x, J.pos.z, dt, J.pos.y);
    aplicarTransformacao();
    if (pousou) { Som.pouso(); Eventos.emitir('barulho', J.pos.x, J.pos.z, 10, 'queda'); }
    apontarCamera(false, dt);
  }

  function pular() {
    if (!J.noChao) return false;
    if (typeof Sobrevivencia !== 'undefined' && Sobrevivencia.gastarFolego && !Sobrevivencia.gastarFolego(8)) return false;
    Entrada.desligar('mirar'); J.agachado = false;
    J.vy = PULO; J.noChao = false; J.pos.y += 0.02;
    Som.pulo();
    return true;
  }

  // ── tranco: o tiro sobe a mira, que volta sozinha em ~0,25 s. O golpe levado sacode. ─────
  /** Tranco de `graus` para cima e `lado` graus para o lado (sinal livre). `ja`: a câmera sobe no mesmo quadro do clarão. */
  function tranco(graus, lado, ja) {
    J.coiceAlvo = Math.min(J.coiceAlvo + graus * GRAU, 12 * GRAU);
    J.coiceLadoAlvo = limitar(J.coiceLadoAlvo + (lado || 0) * GRAU, -4 * GRAU, 4 * GRAU);
    J.coiceEspera = 0.05;
    if (ja && J.pronto) { J.coice = misturar(J.coice, J.coiceAlvo, 0.6); J.coiceLado = misturar(J.coiceLado, J.coiceLadoAlvo, 0.6); apontarCamera(false, 0); }
  }
  function andarCoice(dt) {
    J.coiceEspera -= dt;
    if (J.coiceEspera <= 0) { var v = Math.exp(-dt / 0.075); J.coiceAlvo *= v; J.coiceLadoAlvo *= v; if (J.coiceAlvo < 1e-4) J.coiceAlvo = 0; if (Math.abs(J.coiceLadoAlvo) < 1e-4) J.coiceLadoAlvo = 0; }
    var k = suave(45, dt);
    J.coice = misturar(J.coice, J.coiceAlvo, k); J.coiceLado = misturar(J.coiceLado, J.coiceLadoAlvo, k);
    if (J.coice < 1e-4 && !J.coiceAlvo) J.coice = 0;
    if (J.susto > 0) J.susto = Math.max(0, J.susto - dt * 3.6);
  }
  Eventos.ouvir('dano-jogador', function (q, x, z, tipo) {
    if (tipo === 'fome' || tipo === 'sede') return;
    J.susto = 1;
    J.sustoLado = Math.cos(J.yaw) * (x - J.pos.x) - Math.sin(J.yaw) * (z - J.pos.z) > 0 ? 1 : -1; // de que lado veio
    // para onde o corpo foge, visto de quem apanha: frente (+) e lado E (+)
    var dx = J.pos.x - x, dz = J.pos.z - z, m = Math.sqrt(dx * dx + dz * dz), sr = Math.sin(J.rumo), cr = Math.cos(J.rumo);
    J.dor = 0; J.dorF = m > 0.05 ? (dx * sr + dz * cr) / m : -1; J.dorL = m > 0.05 ? (dx * cr - dz * sr) / m : 0;
  });
  // Morreu: os joelhos cedem e o corpo cai de bruços, virando (até 60°) para longe do último golpe.
  function comecarMorte() {
    J.boneco.congelar();
    J.quedaRumo = J.rumo + (J.dor < 1 ? limitar(Math.atan2(J.dorL, J.dorF), -1.05, 1.05) * (J.dorF > -0.3 ? 1 : 0.3) : 0);
    var fx = Math.sin(J.quedaRumo), fz = Math.cos(J.quedaRumo);
    J.ladeira = -limitar(Math.atan2(Colisao.pisoEm(J.pos.x + fx * 1.2, J.pos.z + fz * 1.2, J.pos.y + 0.6) - J.pos.y, 1.2), -0.45, 0.45);
  }

  // Um raio do pescoço até a câmera: se bate, ela para antes. Deixa a direção em `_p` e o tamanho em `comprimento`.
  var comprimento = 1;
  function folgaDaCamera(rx, rz, ox, oy, oz, D, lado) {
    _p.set(rx * lado - ox * D, -oy * D, rz * lado - oz * D);
    comprimento = _p.length() || 1; _p.multiplyScalar(1 / comprimento);
    if (!Colisao.raio(alvo.x, alvo.y, alvo.z, _p.x, _p.y, _p.z, comprimento + 0.2, batida)) return comprimento;
    return Math.min(comprimento, Math.max(0.15, batida.dist - 0.2));
  }
  // A câmera fica no ombro direito; passa para o esquerdo (em 0,2 s) quando no direito não cabe e no outro cabe.
  function escolherOmbro(rx, rz, ox, oy, oz, D, lado, imediato, dt) {
    J.ombroEspera -= dt;
    if (imediato || J.ombroEspera <= 0) {
      J.ombroEspera = 0.1;
      var aqui = folgaDaCamera(rx, rz, ox, oy, oz, D, lado * J.ombroQuer), la = 0;
      if (aqui < 1.3 || J.ombroQuer < 0) {
        la = folgaDaCamera(rx, rz, ox, oy, oz, D, -lado * J.ombroQuer);
        // volta ao direito só com folga de verdade: não fica pulando de um lado para o outro
        if (J.ombroQuer > 0 ? la > aqui + 0.35 : la > Math.max(1.4, aqui - 0.1)) { J.ombroQuer = -J.ombroQuer; J.ombroEspera = 0.5; }
      }
    }
    var passo = imediato ? 2 : dt / 0.1;                    // de +1 a -1 em 0,2 s
    J.ombro = J.ombro < J.ombroQuer ? Math.min(J.ombroQuer, J.ombro + passo) : Math.max(J.ombroQuer, J.ombro - passo);
  }

  // Para onde se olha: (-sen yaw · cos pitch, -sen pitch, -cos yaw · cos pitch). Pitch positivo = para baixo.
  function apontarCamera(imediato, dt) {
    var pitch = J.pitch - J.coice + J.susto * J.susto * 0.035, yaw = J.yaw - J.coiceLado, cp = Math.cos(pitch), sp = Math.sin(pitch);
    var ox = -Math.sin(yaw) * cp, oy = -sp, oz = -Math.cos(yaw) * cp;
    var rx = Math.cos(yaw), rz = -Math.sin(yaw);
    var cam = Palco.camera, armas = temArmas();
    var m = armas ? Armas.mira : 0;                       // 0..1: quanto já fechou na mira
    // o piso é suavizado: degrau e meio-fio não dão soco na câmera
    J.piso = imediato || Math.abs(J.piso - J.pos.y) > 1.2 || !J.noChao ? J.pos.y : misturar(J.piso, J.pos.y, suave(18, dt));
    var baixou = J.abaixo * (OLHO - OLHO_BAIXO), balanco = 0, balancoLado = 0;
    if (J.cam === 1) {
      if (J.amplo > 0.01) { // o ponto mais baixo é o instante em que o pé pousa
        var amp = misturar(0.03, 0.05, passada.corrida) * (1 - m * 0.75) * Math.min(1, J.anda / ANDAR) * J.amplo, f = (J.fase - J.desloc) * Math.PI * 2;
        balanco = (Math.abs(Math.sin(f)) - 0.5) * amp; balancoLado = Math.cos(f) * amp * 0.5;
      }
      if (J.pouso < 0.24) balanco -= sobeDesce(J.pouso, 0.08, 0.16) * 0.07;
      // cai de joelhos, depois de lado, com um quique curto
      var cai = J.morteT > 0 ? limitar(J.morteT / 0.75, 0, 1) : 0; cai = cai < 1 ? cai * cai * (1.35 - 0.35 * cai) : 1 - 0.05 * Math.sin(limitar((J.morteT - 0.75) / 0.18, 0, 1) * Math.PI);
      cam.position.set(J.pos.x + rx * (balancoLado + cai * 0.25), J.piso + (OLHO - baixou) * (1 - cai) + 0.24 * cai + balanco, J.pos.z + rz * (balancoLado + cai * 0.25));
      J.corpoPerto = false;
    } else {
      var dentro = typeof Construcoes !== 'undefined' && Construcoes.dentro && Construcoes.dentro(J.pos.x, J.pos.y + 1, J.pos.z);
      var querD = misturar(dentro ? CAM.distDentro : CAM.dist, CAM.distMira, m), lado = misturar(CAM.lado, CAM.ladoMira, m), mk = 0;
      if (J.morteT > 0) { // afasta e sobe, para se ver a queda inteira
        mk = limitar(J.morteT / MORTE.tempo, 0, 1); mk = 1 - (1 - mk) * (1 - mk) * (1 - mk);
        querD = misturar(querD, dentro ? 2.6 : MORTE.dist, mk); lado *= 1 - mk;
        if (pitch < MORTE.pitch) { pitch = misturar(pitch, MORTE.pitch, mk); cp = Math.cos(pitch); sp = Math.sin(pitch); ox = -Math.sin(yaw) * cp; oy = -sp; oz = -Math.cos(yaw) * cp; }
      }
      alvo.set(J.pos.x, J.piso + CAM.alto - baixou * 0.8, J.pos.z);
      if (mk) alvo.set(alvo.x + Math.sin(J.quedaRumo) * 0.55 * mk, misturar(alvo.y, J.piso + 0.5, mk), alvo.z + Math.cos(J.quedaRumo) * 0.55 * mk);   // no meio da tela, o corpo caído
      escolherOmbro(rx, rz, ox, oy, oz, querD, lado, imediato, dt);
      var livre = folgaDaCamera(rx, rz, ox, oy, oz, querD, lado * J.ombro), L = comprimento, fr = livre / L;
      J.dist = imediato || fr < J.dist ? fr : misturar(J.dist, fr, suave(9, dt));
      cam.position.copy(alvo).addScaledVector(_p, L * J.dist);
      var chao = Mundo.altura(cam.position.x, cam.position.z) + 0.25;
      if (cam.position.y < chao) cam.position.y = chao;
      // perto do corpo ele se desfaz em pontos, sem corte seco; a arma vai junto quando já não se vê
      var perto = L * J.dist, some = limitar((SOME_DE - perto) / (SOME_DE - SOME_ATE), 0, 1);
      J.some = imediato ? some : misturar(J.some, some, suave(some > J.some ? 26 : 10, dt)); if (Math.abs(J.some - some) < 0.01) J.some = some;
      J.corpoPerto = J.some > 0.98;
      mostrarCorpo();
    }
    alvo.set(cam.position.x + ox, cam.position.y + oy, cam.position.z + oz);
    cam.lookAt(alvo);
    if (J.susto > 0) cam.rotateZ(J.susto * J.susto * 0.05 * J.sustoLado);
    if (J.morteT > 0 && J.cam === 1) cam.rotateZ(Math.min(1, J.morteT / 0.8) * 1.1);
    fecharCampo(cam, armas ? misturar(1, Armas.fovMira / 60, m) : 1, dt, imediato);
    cam.updateMatrixWorld();
    if (armas && Armas.arrumar) Armas.arrumar(cam, J.boneco);
  }
  // O Palco decide o campo de visão ao medir a tela; aqui só se multiplica em cima dele (mira e corrida).
  function fecharCampo(cam, vezes, dt, imediato) {
    if (cam.fov !== J.fovPosto) J.fovBase = cam.fov;      // alguém de fora mudou: é a base nova
    var quer = J.fovBase * vezes + (J.correndo && Math.abs(J.vx) + Math.abs(J.vz) > 4 ? 4 : 0);
    var f = imediato || Math.abs(quer - cam.fov) < 0.02 ? quer : misturar(cam.fov, quer, suave(18, dt));
    if (f !== cam.fov) { cam.fov = f; cam.updateProjectionMatrix(); }
    J.fovPosto = f;
  }

  /** Câmera do título: gira devagar em volta do personagem parado, sempre em 3ª pessoa. */
  function cameraVitrine(t) {
    var cam = Palco.camera, yaw = J.rumo + Math.PI + Math.sin(t * 0.15) * 0.9, pitch = 0.2, d = 4.2;
    // no título ele também respira, troca de perna e olha em volta
    J.boneco.andar(0.05); J.respiro = t * 0.3 % 1; J.tempo = t; J.parado = 9; J.livre = J.vivo = 1; J.anda = 0; J.some = 0; J.olhaY = J.olhaX = 0;
    aplicarTransformacao();
    J.boneco.mostrar(true);
    alvo.set(J.pos.x, J.pos.y + 1.2, J.pos.z);
    cam.position.set(alvo.x + Math.sin(yaw) * Math.cos(pitch) * d, alvo.y + Math.sin(pitch) * d, alvo.z + Math.cos(yaw) * Math.cos(pitch) * d);
    var chao = Mundo.altura(cam.position.x, cam.position.z) + 0.4;
    if (cam.position.y < chao) cam.position.y = chao;
    cam.lookAt(alvo);
    fecharCampo(cam, 1, 0, true);
    cam.updateMatrixWorld();
    if (temArmas() && Armas.arrumar) Armas.arrumar(cam, J.boneco, true);
  }

  // ── de onde e para onde sai o tiro ───────────────────────────────────────────────────────
  /** O raio do retículo: da câmera, na direção em que ela olha (já com o tranco). */
  function raioDaCamera(o, d) {
    var cam = Palco.camera;
    o.copy(cam.position);
    d.set(0, 0, -1).applyQuaternion(cam.quaternion);
  }
  /**
   * Origem e direção do tiro. Em 1ª pessoa são os olhos. Em 3ª, o ponto que está SOB O RETÍCULO da câmera
   * e, dele, a linha que sai do ombro: assim a bala vai onde a tela mostra e não sai de trás da parede
   * nem acerta o que está entre a câmera e o corpo.
   */
  function mira(saidaOrigem, saidaDirecao) {
    raioDaCamera(saidaOrigem, saidaDirecao);
    if (J.cam === 1) return;
    var rx = Math.cos(J.yaw), rz = -Math.sin(J.yaw), alto = J.pos.y + CAM.alto - 0.12 - J.abaixo * (OLHO - OLHO_BAIXO) * 0.8;
    // começa a procurar depois do corpo: o que está atrás dele não conta
    var pula = Math.max(0, (J.pos.x - saidaOrigem.x) * saidaDirecao.x + (alto - saidaOrigem.y) * saidaDirecao.y + (J.pos.z - saidaOrigem.z) * saidaDirecao.z) + 0.3;
    var ix = saidaOrigem.x + saidaDirecao.x * pula, iy = saidaOrigem.y + saidaDirecao.y * pula, iz = saidaOrigem.z + saidaDirecao.z * pula, longe = 150;
    if (Colisao.raio(ix, iy, iz, saidaDirecao.x, saidaDirecao.y, saidaDirecao.z, longe, batida)) longe = batida.dist;
    if (typeof Afogados !== 'undefined' && Afogados.raio && Afogados.raio(ix, iy, iz, saidaDirecao.x, saidaDirecao.y, saidaDirecao.z, longe, batida2)) longe = batida2.dist;
    var tx = ix + saidaDirecao.x * longe, ty = iy + saidaDirecao.y * longe, tz = iz + saidaDirecao.z * longe;
    // o ombro fica dentro do cilindro do corpo (raio 0,4): nunca do outro lado de uma parede
    saidaOrigem.set(J.pos.x + rx * 0.22 * J.ombroQuer, alto, J.pos.z + rz * 0.22 * J.ombroQuer);
    _p.set(tx - saidaOrigem.x, ty - saidaOrigem.y, tz - saidaOrigem.z);
    var L = _p.length();
    if (L > 0.6 && _p.dot(saidaDirecao) > 0) saidaDirecao.copy(_p).multiplyScalar(1 / L);
  }

  /** Vira o corpo para a mira e refaz a pose já (o tiro sai da arma levantada). */
  function encarar() {
    if (J.cam === 3) J.rumo = J.yaw + Math.PI;
    if (!J.pronto) return;
    aplicarTransformacao();
    if (temArmas()) Armas.arrumar(Palco.camera, J.boneco);
  }

  function teleportar(x, z) {
    posicionar(x, z, J.rumo);
    Pedacos.preparar(J.pos.x, J.pos.z);
    if (J.boneco) J.boneco.sombrear(0, x, z, -1, J.pos.y);
    posicionar(x, z, J.rumo);
  }

  /** Resumo do corpo para os testes (aloca; não é para rodar por quadro). */
  function diagnostico() {
    var b = J.boneco, caixa = new THREE.Box3(), m = new THREE.Matrix4(), P = Malhas.partes(), inst = b.malha;
    var r = { partes: b.partes, capacidade: b.capacidade, visivel: b.visivel && inst.visible, base: 1e9, topo: -1e9, agachado: J.agachado };
    r.instanciadas = inst.isInstancedMesh && inst.count === b.capacidade && !!inst.parent;
    r.material = inst.material.name === 'bonecos'; r.geometrias = true;
    for (var k = 0, soma = 0; k < b.partes; k++) {
      var g = P.geometrias[k];
      soma += g.attributes.position.count;
      m.fromArray(b.lugares[k]);
      if (!g.boundingBox) g.computeBoundingBox();
      caixa.copy(g.boundingBox).applyMatrix4(m);
      r.base = Math.min(r.base, caixa.min.y - J.pos.y); r.topo = Math.max(r.topo, caixa.max.y - J.pos.y);
    }
    if (soma !== inst.geometry.attributes.position.count) r.geometrias = false;
    r.base = Math.round(r.base * 100) / 100; r.topo = Math.round(r.topo * 100) / 100;
    return r;
  }
  if (window.__PULSY_TEST__) {
    window.__PULSY_TEST__.jogador = diagnostico;
    window.__PULSY_TEST__.mira = function () {
      var o = new THREE.Vector3(), d = new THREE.Vector3(), c = Palco.camera;
      mira(o, d);
      return { o: [o.x, o.y, o.z], d: [d.x, d.y, d.z], camera: [c.position.x, c.position.y, c.position.z], fov: c.fov, coice: J.coice / GRAU, vel: Math.sqrt(J.vx * J.vx + J.vz * J.vz), alvo: alvoId, contexto: J.rotulo };
    };
    /** A passada de agora, para testar-animacao.mjs; `ouvir(fn)` é chamado a cada pé que pousa. */
    window.__PULSY_TEST__.passada = function () { return { fase: J.fase, sentido: J.sentido, giro: J.giro, passo: passada.passo, corrida: passada.corrida, passos: passos, some: J.some, ombro: J.ombro, ombroQuer: J.ombroQuer, morteT: J.morteT }; };
    window.__PULSY_TEST__.aoPisar = function (fn) { aoPisar = fn; };
    window.__PULSY_TEST__.chaoEm = chaoEm;
    window.__PULSY_TEST__.boneco = function () { return J.boneco; };
    window.__PULSY_TEST__.configurar = function (p) { Entrada.configurar(p); };
    window.__PULSY_TEST__.ajuda = function (n) { ajuda = n; };
  }

  function num(v, padrao, min, max) { return Number.isFinite(v) ? limitar(v, min, max) : padrao; }

  Sistemas.registrar({
    nome: 'jogador', ordem: 50,
    iniciar: iniciar,
    novaPartida: function () {
      J.pitch = 0.12; J.agachado = false; J.abaixo = 0;
      posicionar(INICIO_X, INICIO_Z, RUMO_INICIAL);
    },
    atualizar: atualizar,
    aoPausar: function () { J.vx = 0; J.vz = 0; },
    salvar: function () {
      var r = function (v) { return Math.round(v * 100) / 100; };
      return { p: [r(J.pos.x), r(J.pos.y), r(J.pos.z)], r: r(J.rumo), cam: J.cam, yaw: r(J.yaw), pitch: r(J.pitch) };
    },
    carregar: function (d) {
      if (!d || !Array.isArray(d.p) || d.p.length !== 3 || !Number.isFinite(d.p[0]) || !Number.isFinite(d.p[2])) return; // save antigo: fica no começo
      posicionar(num(d.p[0], INICIO_X, -1020, 1020), num(d.p[2], INICIO_Z, -1020, 1020), num(d.r, RUMO_INICIAL, -1e4, 1e4), num(d.p[1], NaN, -500, 500));
      J.yaw = num(d.yaw, J.rumo + Math.PI, -1e4, 1e4);
      J.pitch = num(d.pitch, 0.12, -1.4, 1.4);
      definirCamera(d.cam === 1 ? 1 : 3);
    },
  });

  return {
    posicionar: posicionar, teleportar: teleportar, mira: mira, cameraVitrine: cameraVitrine, definirCamera: definirCamera,
    redesenhar: function () { if (J.pronto) { aplicarTransformacao(); apontarCamera(true, 0); } },
    olharPara: function (yaw, pitch) { J.yaw = yaw; J.pitch = limitarPitch(pitch); if (J.cam === 1) J.rumo = J.yaw + Math.PI; if (J.pronto) { aplicarTransformacao(); apontarCamera(true, 0); } },
    tranco: tranco, encaixar: encaixar, encarar: encarar, registrarInteracao: registrarInteracao, raioDaCamera: raioDaCamera,
    /** 'desligado' | 'leve' (padrão) | 'forte' | 'auto' (forte na cabine, leve na tela cheia). */
    ajudaDeMira: function (nome) { ajuda = AJUDAS[nome] || nome === 'auto' ? nome : 'leve'; return ajuda; },
    get boneco() { return J.boneco; },
    get pos() { return J.pos; }, get rumo() { return J.rumo; }, get modo() { return J.modo; },
    get cam() { return J.cam; }, get yaw() { return J.yaw; }, get pitch() { return J.pitch; },
    get vx() { return J.vx; }, get vz() { return J.vz; }, get noChao() { return J.noChao; }, 
    /** Fase da passada em radianos: 0 e π são os instantes em que um pé pousa (o ponto mais baixo do balanço). */
    get passada() { return (J.fase - J.desloc) * Math.PI * 2; },
    get agachado() { return J.agachado; }, get correndo() { return J.correndo; },
    get contexto() { return J.rotulo; }, get alvo() { return alvoId; },
  };
})();
