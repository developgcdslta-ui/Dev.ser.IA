// Bonecos: um lote de personagens de pele contínua (o corpo de `Malhas.partes()`), numa chamada por nível.
// O corpo é uma geometria única em que cada vértice segue dois ossos, e as matrizes das 10 partes de cada
// boneco vão numa textura de números que o vertex shader lê. O jogador usa um lote de 1; os Afogados, um de
// 40 com dois níveis: os poucos mais próximos usam o corpo de perto, o resto o de longe.
// O pé articula no shader (dois números por boneco), sem ser uma parte.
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

  // Uma geometria por variante e nível, feita das partes de Malhas (que continuam no cache dela). Com índice:
  // o vertex shader roda uma vez por ponto, não uma por canto de triângulo.
  var fundidas = Object.create(null), TIRAS = [['position', 3], ['normal', 3], ['color', 3], ['parte', 2], ['feitio', 3], ['peca', 1]];
  function fundir(id, P) {
    var g = fundidas[id], G = P.geometrias, n = 0, m = 0, k, i, q;
    if (g) return g;
    for (k = 0; k < G.length; k++) { n += G[k].attributes.position.count; m += G[k].index.count; }
    g = new THREE.BufferGeometry();
    for (q = 0; q < TIRAS.length; q++) {
      var tira = new Float32Array(n * TIRAS[q][1]), o = 0;
      for (k = 0; k < G.length; k++) { tira.set(G[k].attributes[TIRAS[q][0]].array, o); o += G[k].attributes[TIRAS[q][0]].array.length; }
      g.setAttribute(TIRAS[q][0], new THREE.BufferAttribute(tira, TIRAS[q][1]));
    }
    var ix = new Uint16Array(m), base = 0; o = 0;
    for (k = 0; k < G.length; k++) { var a = G[k].index.array; for (i = 0; i < a.length; i++) ix[o++] = a[i] + base; base += G[k].attributes.position.count; }
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    fundidas[id] = g;
    return g;
  }

  // ── a placa: uma linha por boneco ────────────────────────────────────────────────────────
  // 3 texels por parte (as linhas a, b, c da matriz) e mais 9: [pé E, pé D, luz, semente] [pele, rasgo]
  // [camisa, linha d'água] [calça, magreza] [cabelo, lama] [sapato, quanto de cabelo] [manga, barra, calça, gola] [peças, rosto] [boca aberta, mão E, mão D, –].
  // Os primeiros da fila são os de perto; a malha de longe começa na linha `linha0`.
  //
  // PELE CONTÍNUA. Cada vértice (`parte` = filho, peso) mistura a matriz do filho com a do pai. A mistura de duas
  // rotações encolhe (o cotovelo afina); aqui cada coluna volta ao comprimento que tinha: o membro dobra num arco.
  var EXTRA = 30, LARGO = 39;
  function vetores(L) { return L.map(function (o) { return 'vec3(' + o.map(function (v) { return v.toFixed(4); }).join(', ') + ')'; }).join(', '); }
  function LER() {
    var U = Malhas.kit.gente;
    return ['attribute vec2 parte;', 'attribute vec3 feitio;', 'attribute float peca;', 'uniform highp sampler2D ossos;', 'uniform highp sampler2D pecas;', 'uniform int linha0;',
      'const vec3 ORIGEM[10] = vec3[10](' + vetores(U.ORIGEM) + ');', 'const int PAI[10] = int[10](' + U.PAI.join(', ') + ');',
      'vec3 gPos, gNor, gCor, gFe, gCorpo; int gFilho;',
      'vec4 ler(int k) { return texelFetch(ossos, ivec2(k, linha0 + gl_InstanceID), 0); }',
      'void montar() {',
      '  vec3 p = position, n = vec3(0.0, 1.0, 0.0); vec2 o = parte; gFe = feitio; gCor = vec3(1.0);',
      '#ifdef COM_LUZ', '  n = normal; gCor = color;', '#endif',
      '  if (peca > 0.5) {',
      '    int c = int(peca + 0.5), s = c / 1000 - 1, l = int(ler(' + (EXTRA + 7) + ')[s] + 0.5) * 3; c = c % 1000;',
      '    vec4 a = texelFetch(pecas, ivec2(c, l), 0), b = texelFetch(pecas, ivec2(c, l + 1), 0), d = texelFetch(pecas, ivec2(c, l + 2), 0);',
      '    float z = floor(a.w / 32.0), r = a.w - z * 32.0; p = a.xyz; n = b.xyz; gCor = d.rgb; o.x = min(9.0, floor(r * 0.5)); o.y = r - o.x * 2.0; gFe = vec3(b.w, d.w, z);',
      // o peso 1 de um filho k e o peso −1 do seguinte são o mesmo número: `r` ímpar inteiro é peso 1
      '  }',
      '  int F = int(o.x + 0.5), P = PAI[F]; float w = o.y; gFilho = F; gCorpo = p + ORIGEM[F];',
      '  if (F >= 8) { vec4 e = ler(' + EXTRA + '); float g = (F == 8 ? e.x : e.y) * (1.0 - smoothstep(-0.392, -0.345, p.y)), c = cos(g), s = sin(g), y = p.y + 0.37; p = vec3(p.x, y * c - p.z * s - 0.37, y * s + p.z * c); n = vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c); }',
      '  if ((F == 6 || F == 7) && peca < 0.5) { vec4 e = ler(38); float x = F == 6 ? p.x : -p.x, g = (F == 6 ? e.y : e.z) * smoothstep(0.014, 0.0, x) * smoothstep(-0.32, -0.332, p.y), c = cos(g), s = sin(g), y = p.y + 0.352; x -= 0.011; float x1 = x * c - y * s + 0.011; p.y = x * s + y * c - 0.352; p.x = F == 6 ? x1 : -x1; }',   // os dedos abrem em volta da segunda junta (radianos)
      '  if (F == 0 && peca < 0.5) { float q = ler(38).x * smoothstep(0.1345, 0.122, p.y) * smoothstep(0.035, 0.07, p.y) * smoothstep(-0.005, 0.05, p.z); p.y -= q * 0.024; p.z -= q * 0.008; }',   // o queixo desce em volta da orelha
      '#ifdef COM_LUZ', // a folga da roupa: onde o pixel vai pintar pano, o corpo engorda uns milímetros, e mais na barra, na boca da calça e no punho
      '  if (peca < 0.5 && gFe.z > 0.5 && gFe.z < 3.5) {',
      '    vec4 m = ler(36); float y = gCorpo.y, e = ler(38).w, fo = fract(e), so = 0.0, barra = y - m.y; bool nosso = e > 8.5;',
      '    if (gFe.z != 2.0) { so = (0.003 + 0.021 * fo * smoothstep(0.66, 0.12, y) + 0.006 * fo * smoothstep(0.52, 0.66, y)) * smoothstep(m.z - 0.03, m.z + 0.03, y) * smoothstep(0.96, 0.9, y); if (nosso) so = 0.034 * fo * smoothstep(0.5, 0.58, y) * smoothstep(0.79, 0.69, y); }',   // a cintura é do tronco e da perna: a mesma conta nos dois, para não abrir fresta
      '    else { float d = m.x - (1.365 - y); so = (0.002 + 0.013 * fo * smoothstep(0.06, 0.42, 1.365 - y)) * smoothstep(-0.03, 0.04, d); if (nosso) so *= 0.8; }',
      '    if (gFe.z != 2.0 && barra > -0.02 && !nosso) so = max(so, (0.003 + 0.019 * fo * smoothstep(0.34, 0.03, barra)) * smoothstep(-0.02, 0.01, barra));',
      '    p += n * so;',
      '  }', '#endif',
      '  vec4 a = ler(F * 3), b = ler(F * 3 + 1), c = ler(F * 3 + 2);',
      '  vec3 X = vec3(a.x, b.x, c.x), Y = vec3(a.y, b.y, c.y), Z = vec3(a.z, b.z, c.z), J = vec3(a.w, b.w, c.w);',
      '  if (w < 0.999) {',
      '    vec4 d = ler(P * 3), e = ler(P * 3 + 1), f = ler(P * 3 + 2);',
      '    vec3 A = vec3(d.x, e.x, f.x), B = vec3(d.y, e.y, f.y), C = vec3(d.z, e.z, f.z), j = ORIGEM[F] - ORIGEM[P];',
      '    J = mix(A * j.x + B * j.y + C * j.z + vec3(d.w, e.w, f.w), J, w);',
      '    float la = mix(length(A), length(X), w), lb = mix(length(B), length(Y), w), lc = mix(length(C), length(Z), w);',
      '    X = mix(A, X, w); Y = mix(B, Y, w); Z = mix(C, Z, w); X *= la / max(length(X), 0.05 * la); Y *= lb / max(length(Y), 0.05 * lb); Z *= lc / max(length(Z), 0.05 * lc);',
      '  }',
      '  gPos = J + X * p.x + Y * p.y + Z * p.z; gNor = X * (n.x / dot(X, X)) + Y * (n.y / dot(Y, Y)) + Z * (n.z / dot(Z, Z));',
      '}'].join('\n');
  }
  // Leva ao pixel o tom de cada zona (veja o material em 38-malhas-afogado.js).
  var TINGIR = ['montar(); vColor.rgb = gCor; vCorpo = gCorpo; vFe = gFe;', '{',
    '  vec4 e = ler(30), pe = ler(31), ca = ler(32), cl = ler(33), cb = ler(34), sp = ler(35); int z = int(gFe.z + 0.5);',
    '  vP = pe; vM = ler(36); vS = vec4(e.z, cb.w, cl.w, gFilho == 0 && gFe.z != 4.0 && gFe.z != 6.0 ? 1.0 : -floor(ler(38).w));',
    '  vA = vec4(z == 1 || z == 2 ? ca.rgb : z == 3 ? cl.rgb : z == 8 ? sp.rgb : cb.rgb, e.w); vB = vec4(z == 1 ? cl.rgb : ca.rgb, ca.w);',
    '  if (gFilho == 0) vM = vec4(ler(37).w, sp.w, 0.0, 0.0);', '}'].join('\n');
  // Sumir por pontilhado (câmera colada no corpo): `some` 0..1. Só no lote que pede.
  var PONTOS = 'uniform float some;\nvoid pontilhar() { if (some > 0.0 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) < some) discard; }\n';
  function articular(material, chave, op) {
    var comLuz = op.umido !== undefined;
    material.onBeforeCompile = function (sh) {
      sh.uniforms.ossos = { value: op.ossos }; sh.uniforms.pecas = { value: op.pecas }; sh.uniforms.linha0 = op.linha0;
      if (comLuz) Malhas.materialDePersonagem(sh, op.umido, op.detalhe);
      if (op.some) {
        sh.uniforms.some = op.some;
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PONTOS).replace('#include <clipping_planes_fragment>', 'pontilhar();\n#include <clipping_planes_fragment>');
      }
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\n' + (comLuz ? '#define COM_LUZ\nvarying vec3 vCorpo, vFe; flat varying vec4 vA, vB, vP, vM; flat varying vec4 vS;\n' : '') + LER())
        .replace('#include <color_vertex>', '#include <color_vertex>\n' + TINGIR)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = gNor;')
        .replace('#include <begin_vertex>', (comLuz ? '' : 'montar();\n') + 'vec3 transformed = gPos;');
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

  // Quantos usam o corpo de perto, e até onde: quem entra só sai 1,5 m adiante (a troca não fica piscando).
  var PERTO = { alta: [6, 11], media: [4, 10], baixa: [0, 0] };
  function criar(capacidade, cena, variante, opcoes) {
    var P = Malhas.partes(variante), PARTES = P.geometrias.length, PL = variante === 'afogado' ? Malhas.partes(variante, true) : null;
    var n = Math.max(1, Math.floor(Number.isFinite(capacidade) ? capacidade : 1)), k, i;
    var B = { capacidade: n, partes: PARTES, malha: null, malhaPerto: null, matrizes: [], pose: {}, cena: cena, visivel: true, ordem: P.medidas.ordem, lugares: [], desenhados: 0, deperto: 0 };
    // As matrizes e os tons de cada boneco ficam aqui, pelo número dele; `compor` leva à placa só os que se veem.
    var aceso = new Uint8Array(n), tons3 = new Float32Array(n * 9).fill(1), P3 = new Float32Array(n * 3), luz = new Float32Array(n).fill(1);
    var veste = [], linhas = PL ? [PL.trocas.linhas, P.trocas.linhas] : [P.trocas.linhas], eraPerto = new Uint8Array(n), fila = new Int16Array(n), distancia = new Float32Array(n);
    var BASE = [new THREE.Color(P.base.pele), new THREE.Color(P.base.camisa), new THREE.Color(P.base.calca)], cabelos = new Float32Array(n * 6);
    var forma = new Float32Array(n * 3).fill(1);
    // mistura: a última pose, a pose de partida, o tipo de agora, o que ainda anda por baixo, quando começou e quanto dura
    var CAMPOS = Malhas.CAMPOS, NC = CAMPOS.length, ultima = new Float32Array(n * NC), partida = new Float32Array(n * NC), antes = {}, passoDt = 0;
    var tipoDe = new Int8Array(n).fill(-1), vivo = new Int8Array(n).fill(-1), inicio = new Float64Array(n), dura = new Float32Array(n), relogio = 0;
    var pes = new Float32Array(n * 2), some = opcoes && opcoes.some ? { value: 0 } : null;
    B.some = some; B.modo = null;       // modo = { passo, corrida, giro } da passada (Malhas.pose)
    for (k = 0; k < PARTES; k++) { B.lugares.push(new Float32Array(n * 16)); B.matrizes.push(new THREE.Matrix4()); }
    B.mao = new Float32Array(n * 2);    // quanto os dedos abrem (radianos): esquerda, direita
    B.boca = new Float32Array(n);       // 0..1: quanto o queixo desce (62 no ataque)
    var ossos = new Float32Array(LARGO * n * 4), textura = numerica(ossos, LARGO, n), malhas = [], pecas = [];
    function numerica(dados, w, h) { var t = new THREE.DataTexture(dados, w, h, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }
    // Um lote é uma malha por nível, com o mesmo programa e a mesma textura de ossos.
    function lote(Pn, id, nome) {
      var tex = numerica(Pn.trocas.dados, Pn.trocas.largura, Pn.trocas.altura), umido = variante === 'afogado' ? 1 : 0;
      var op = { ossos: textura, pecas: tex, linha0: { value: 0 }, some: some, umido: umido, detalhe: { value: 1 } }, mat = articular(Malhas.material('personagem').clone(), some ? 'bonecos-some-5' : 'bonecos-5', op);
      mat.name = 'bonecos';
      var m = new THREE.InstancedMesh(fundir(id, Pn), mat, n);
      for (i = 0; i < n; i++) m.setMatrixAt(i, _w.identity());  // quem posiciona são os ossos
      m.name = nome; m.count = 0; m.visible = false;
      m.frustumCulled = false; // as instâncias andam pelo mundo: uma esfera fixa ficaria velha
      m.matrixAutoUpdate = false;
      m.castShadow = true;     // só vale quando o Palco liga a sombra do sol
      m.customDepthMaterial = articular(new THREE.MeshDepthMaterial(), 'bonecos-fundo-4', { ossos: textura, pecas: tex, linha0: op.linha0 });
      m.userData.linha0 = op.linha0; m.userData.detalhe = op.detalhe; pecas.push(tex); malhas.push(m); cena.add(m);
      return m;
    }
    var malha = B.malha = PL ? lote(PL, 'afogado-longe', 'boneco') : lote(P, 'padrao', 'boneco'), perto = PL ? lote(P, 'afogado-perto', 'boneco-perto') : null;
    B.malhaPerto = perto || malha; B.triangulos = [PL ? PL.triangulos : P.triangulos, P.triangulos];
    for (i = 0; i < n; i++) { veste.push(P.veste); corDe(i); }
    function corDe(i) {
      var V = veste[i], o = i * 6; tom.set(V.cabelo); cabelos[o] = tom.r; cabelos[o + 1] = tom.g; cabelos[o + 2] = tom.b;
      if (V.sapato < 0) cabelos[o + 3] = cabelos[o + 4] = cabelos[o + 5] = -1; else { tom.set(V.sapato); cabelos[o + 3] = tom.r; cabelos[o + 4] = tom.g; cabelos[o + 5] = tom.b; }
    }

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
      if (!PL && Malhas.trajeDoJogador) Malhas.trajeDoJogador(P.veste, P.trocas.linhas);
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
    /** Feitio do boneco `i` (número de `Malhas.pecasDoAfogado`): peças, corte da roupa, cabelo, sujeira. */
    B.vestir = function (i, numero) { if (i < 0 || i >= n || !Malhas.feitioDoAfogado) return; veste[i] = Malhas.feitioDoAfogado(numero); corDe(i); };
    /** Tom do boneco `i`: `tons` (opcional) = um hex por parte (valem a cabeça = pele, o tronco = camisa e a perna = calça), vezes `hex`. */
    B.tingir = function (i, hex, tons) {
      if (i < 0 || i >= n) return;
      for (var q = 0; q < 3; q++) {
        cor.set(hex).multiply(BASE[q]);
        if (tons && tons[DE[q]] !== undefined) cor.multiply(tom.set(tons[DE[q]]));
        cor.toArray(tons3, i * 9 + q * 3);
      }
    };
    var DE = [0, 1, 4];
    /** Escurece o boneco `i` conforme a sombra do sol no chão em (x, z) e, com `y`, a luz do cômodo, aos poucos. Chame antes de `por`. */
    B.sombrear = function (i, x, z, dt, y) {
      if (typeof Pedacos === 'undefined' || typeof Pedacos.sombraEm !== 'function') return;
      var dentro = y !== undefined && typeof Construcoes !== 'undefined' && Construcoes.luzEm ? Construcoes.luzEm(x, y + 1, z) : 1;
      luz[i] = misturar(luz[i], dentro < 1 ? dentro : 1 - 0.42 * Pedacos.sombraEm(x, z), dt < 0 ? 1 : suave(9, dt));
    };
    /** Leva à placa só quem está de pé no lote e, com `camera`, dentro da vista e antes da névoa fechar. */
    B.compor = function (camera) {
      var k = 0, j, a, longe = 1e9, tg = 0, folga = 0, q = typeof Palco !== 'undefined' && Palco.q ? PERTO[Palco.q.nome] || PERTO.media : PERTO.media, m = 0;
      malha.userData.detalhe.value = !q[0] ? 0 : perto ? 0.5 : 1;   // na baixa, nem trama nem relevo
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
          distancia[j] = Math.sqrt(d2) - (eraPerto[j] ? 1.5 : 0);
        } else distancia[j] = 0;
        fila[k++] = j;
      }
      // os de perto vão para o começo da fila: os `q[0]` menores, por seleção (são poucos)
      if (perto) for (; m < q[0] && m < k; m++) {
        var menor = m; for (a = m + 1; a < k; a++) if (distancia[fila[a]] < distancia[fila[menor]]) menor = a;
        if (distancia[fila[menor]] > q[1]) break;
        a = fila[m]; fila[m] = fila[menor]; fila[menor] = a;
      }
      for (a = 0; a < k; a++) { eraPerto[fila[a]] = a < m ? 1 : 0; escrever(fila[a], a, a < m || !perto ? 1 : 0); }
      B.desenhados = k; B.deperto = m;
      malha.count = k - m; malha.userData.linha0.value = m; malha.visible = B.visivel && k > m;
      if (perto) { perto.count = m; perto.visible = B.visivel && m > 0; }
      if (k) textura.needsUpdate = true;
    };
    function escrever(j, linha, deperto) {
      var w = linha * LARGO * 4, q, a, o = j * 16, V = veste[j], L = luz[j], c = j * 9, d = j * 6, N = linhas[PL ? deperto : 0];
      for (q = 0; q < PARTES; q++) { var de = B.lugares[q]; for (a = 0; a < 3; a++, w += 4) { ossos[w] = de[o + a]; ossos[w + 1] = de[o + 4 + a]; ossos[w + 2] = de[o + 8 + a]; ossos[w + 3] = de[o + 12 + a]; } }
      ossos[w++] = pes[j * 2]; ossos[w++] = pes[j * 2 + 1]; ossos[w++] = L; ossos[w++] = V.semente;
      ossos[w++] = tons3[c] * L; ossos[w++] = tons3[c + 1] * L; ossos[w++] = tons3[c + 2] * L; ossos[w++] = V.rasgo;
      if (V.casaco) { ossos[w++] = V.casaco[0] * L; ossos[w++] = V.casaco[1] * L; ossos[w++] = V.casaco[2] * L; } else { ossos[w++] = tons3[c + 3] * L; ossos[w++] = tons3[c + 4] * L; ossos[w++] = tons3[c + 5] * L; } ossos[w++] = V.agua;
      ossos[w++] = tons3[c + 6] * L; ossos[w++] = tons3[c + 7] * L; ossos[w++] = tons3[c + 8] * L; ossos[w++] = V.magreza;
      ossos[w++] = cabelos[d] * L; ossos[w++] = cabelos[d + 1] * L; ossos[w++] = cabelos[d + 2] * L; ossos[w++] = V.lama;
      ossos[w++] = cabelos[d + 3] < 0 ? -1 : cabelos[d + 3] * L; ossos[w++] = cabelos[d + 4] * L; ossos[w++] = cabelos[d + 5] * L; ossos[w++] = V.careca;
      ossos[w++] = V.manga; ossos[w++] = V.barra; ossos[w++] = V.calca; ossos[w++] = V.gola;
      if (PL) { ossos[w++] = N[V.nomeCabeca] || 0; ossos[w++] = N[V.nomeTronco] || 0; ossos[w++] = 0; } else { ossos[w++] = V.cabeca; ossos[w++] = V.tronco; ossos[w++] = V.costas; }
      ossos[w++] = V.rosto;
      ossos[w++] = B.boca[j]; ossos[w++] = B.mao[j * 2]; ossos[w++] = B.mao[j * 2 + 1]; ossos[w++] = V.estampa + V.folga;   // [estampa].[folga]: veja PANO em 38
    }
    /** Liga ou desliga o desenho do lote inteiro. */
    B.mostrar = function (sim) {
      B.visivel = !!sim;
      malha.visible = B.visivel && B.desenhados > B.deperto; if (perto) perto.visible = B.visivel && B.deperto > 0;
    };
    B.descartar = function () {
      malhas.forEach(function (m) { B.cena.remove(m); m.dispose(); m.material.dispose(); m.customDepthMaterial.dispose(); }); pecas.forEach(function (t) { t.dispose(); }); textura.dispose();
    };
    return B;
  }

  if (window.__PULSY_TEST__) {
    /** Só para testes: desenha de um ponto qualquer e devolve a imagem (o quadro seguinte do jogo já é outro). */
    window.__PULSY_TEST__.pecas = function () { var L = [Malhas.partes(), Malhas.partes('afogado'), Malhas.partes('afogado', true)]; return L.map(function (P) { return [P.triangulos, P.corpo, P.trocas.medidas]; }); };
    window.__PULSY_TEST__.retrato = function (px, py, pz, ax, ay, az, fov, semMato) {
      var c = Palco.camera, p = c.position.clone(), q = c.quaternion.clone(), f = c.fov, z = c.zoom;
      c.position.set(px, py, pz); c.lookAt(ax, ay, az); c.fov = fov || 45; c.zoom = 1; c.updateProjectionMatrix(); c.updateMatrixWorld();
      var some = []; if (semMato) Palco.cena.traverse(function (o) { if (o.visible && o.geometry && !/^boneco|^chao/.test(o.name) && (o.isInstancedMesh || o.geometry.isInstancedBufferGeometry)) { o.visible = false; some.push(o); } });
      Palco.desenhar(); some.forEach(function (o) { o.visible = true; }); var url = document.querySelector('canvas').toDataURL('image/png'), i = Palco.info();
      c.position.copy(p); c.quaternion.copy(q); c.fov = f; c.zoom = z; c.updateProjectionMatrix(); c.updateMatrixWorld();
      return { url: url, desenhos: i.desenhos, triangulos: i.triangulos };
    };
  }

  return { criar: criar, temPose: temPose };
})();
