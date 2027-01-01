// Cenário fixo: tudo o que não se mexe num pedaço vira UMA malha fundida (prédios, comboio, postes,
// cercas, carcaças) e, se houver prédio, outra com o interior, que só aparece com o jogador por perto.
// A fusão é fatiada: a obra de um pedaço longe entra numa fila e anda alguns milissegundos por quadro.
// De longe, o pedaço troca para uma versão leve da mesma malha, feita sozinha a partir das peças
// (`leve`): as peças de Malhas podem ganhar detalhe à vontade sem pesar no horizonte.
// Os prédios vêm de 46-construcoes.js por `Cenario.fornecer`.
var Cenario = (function () {
  var TAM = 64, ORC_MS = 2, PERTO = 150;
  // metros até a beirada do bloco em que aparecem o detalhe e o interior, por qualidade
  var DETALHE = { alta: 36, media: 24, baixa: 14 }, VE_DENTRO = { alta: 13, media: 8, baixa: 5 }, FOLGA = 5;
  // Rua cheia de casas: se o que está montado passa disto (triângulos), as duas distâncias encolhem aos
  // poucos até caber; na estrada vazia voltam ao inteiro.
  var TETO = { alta: 46000, media: 27000, baixa: 17000 };
  // A chuva grande encheu a Vila até UMA altura do mundo (y): a mesma linha corta parede, muro, carro e
  // móvel, então quem desce a rua vê a marca subir nas casas. [x0, x1, z0, z1] do que alagou.
  var CHEIA = { y: 1.3, ret: [-640, -230, 100, 420] }, LAMA = [0.205, 0.145, 0.073];
  // Coisa miúda e quintal somem de vez a partir daqui (m): na tela são dois ou três pontos no meio da névoa.
  var SOME = { alta: [999, 95, 140], media: [999, 60, 85], baixa: [120, 34, 44] }; // [o resto, miúdo, quintal]
  var MIUDO = { 'garrafas-em-fila': 1, 'portas-do-sedan': 1, papeis: 1, roupas: 1, mala: 1, brinquedo: 1, galoes: 1, cone: 1, fita: 1, lixeira: 1, cadeira: 1, colchao: 1, 'caixa-cmc': 1, caixote: 1, barril: 1, pneus: 1, carrinho: 1, 'banco-praca': 1, cocho: 1, cupinzeiro: 1, bicicleta: 1, orelhao: 1, varal: 1, solto: 1, quintal: 2,
    'placa-esquina': 1, 'placa-pare': 1, floreira: 1, 'banco-concreto': 1, 'lixo-ensacado': 1, 'bone-na-cerca': 1, 'tampa-poco': 1, colchonetes: 1, 'malas-fila': 1, 'banco-de-onibus': 1, 'carrinho-mercado': 1, 'mesa-bar': 1, 'grade-isolamento': 1, palete: 1, bobina: 1, 'sacos-cimento': 1 };
  var C = { obras: [], tardias: [], fila: [], urbanas: [], postes: [], porPedaco: null, relogio: 0, pior: 0, detalhe: 36, verDentro: 16, proprias: Object.create(null), leves: Object.create(null), recips: [], abertos: Object.create(null), sujas: [], trocaPior: 0, aperto: 1, forca: null, some: SOME.media };
  /** Altura (y do mundo) da marca d'água em (x, z), ou null onde a cheia não chegou. */
  function cheia(x, z) { var q = CHEIA.ret; return x > q[0] && x < q[1] && z > q[2] && z < q[3] ? CHEIA.y : null; }
  var fornecedores = [], tardios = [], TARDE = 58, SOLTA = 92; // prédio de cidade: monta a menos de 58 m do jogador, desmonta a mais de 92
  var v3 = new THREE.Vector3(), saidaN = { x: 0, y: 1, z: 0 };

  function chave(cx, cz) { return (cx + 512) * 1024 + cz + 512; }

  // ── geometria que Malhas (ainda) não tem ───────────────────────────────────────────────────
  // O id de `Malhas.objetos` manda sempre que existir; isto é só o substituto.
  function juntar(lista) { // [geometria, x, y, z, rx, ry, rz]
    var l = [], i;
    for (i = 0; i < lista.length; i++) {
      var g = lista[i][0], d = lista[i];
      if (d[4]) g.rotateX(d[4]); if (d[5]) g.rotateY(d[5]); if (d[6]) g.rotateZ(d[6]);
      g.translate(d[1], d[2], d[3]); l.push(g);
    }
    var r = Malhas.fundir(l);
    for (i = 0; i < l.length; i++) l[i].dispose();
    return r;
  }
  // Fita de 1 m ao longo de X, vista dos dois lados: fio de cerca e de poste por 4 triângulos.
  function fita(alt, hex) {
    var h = alt / 2, k = new THREE.Color(hex), p = [], n = [], c = [], q = [0, -h, 1, -h, 1, h, 0, -h, 1, h, 0, h], i;
    for (i = 0; i < 12; i++) { var j = i < 6 ? i : 11 - i; p.push(q[j * 2], q[j * 2 + 1], 0); n.push(0, 0.8, i < 6 ? 0.6 : -0.6); c.push(k.r, k.g, k.b); }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return g;
  }
  var X = Malhas.caixa, CI = Malhas.cilindro;
  function roda(x, z, r) { return [CI(r, r, 0.3, 10, 0x26272a), x + 0.15, r, z, 0, 0, Math.PI / 2]; }
  var PROPRIAS = {
    'caminhao': function (v) {
      var cor = v ? 0x5f7786 : 0x5e6b52, lona = v ? 0x8d8a80 : 0x6f7348, l = [
        [X(1.1, 0.28, 7.6, 0x33352f), 0, 0.62, 0], [X(2.3, 1.05, 1.9, cor), 0, 0.72, 2.95], [X(2.16, 0.85, 1.35, cor), 0, 1.77, 2.72], [X(2.0, 0.6, 0.06, 0x2f3b40), 0, 1.88, 3.42, -0.12],
        [X(2.2, 0.52, 0.9, 0x2f3b40), 0, 1.92, 2.74], [X(2.36, 0.3, 0.2, 0x3c4043), 0, 0.6, 3.95], [X(1.3, 0.45, 0.06, 0x2a2c2c), 0, 0.98, 3.9],
        [X(0.3, 0.2, 0.05, 0xd9cf9a), 0.88, 1.05, 3.9], [X(0.3, 0.2, 0.05, 0xd9cf9a), -0.88, 1.05, 3.9],
        [X(2.4, 0.16, 5.6, 0x5f4c36), 0, 0.9, -1.05], [X(2.36, 0.6, 5.5, 0x6b5236), 0, 1.06, -1.05], [X(2.3, 1.35, 5.4, lona), 0, 1.66, -1.05], [CI(1.15, 1.02, 5.4, 6, lona), 0, 2.55, 1.65, -Math.PI / 2]];
      for (var s = -1; s <= 1; s += 2) { l.push(roda(s * 0.98, 2.75, 0.5), roda(s * 0.98, -1.7, 0.5), roda(s * 0.98, -2.85, 0.5)); }
      return juntar(l);
    },
    'caminhao-tombado': function (v) { var g = PROPRIAS.caminhao(v); g.rotateZ(Math.PI / 2 - 0.05); g.translate(1.8, 1.14, 0); return g; },
    'barreira': function () { return juntar([[X(2.4, 0.3, 0.6, 0x8d8a80), 0, 0, 0], [X(2.4, 0.5, 0.26, 0x9a978c), 0, 0.3, 0], [X(0.5, 0.18, 0.28, 0xa8842f), -0.75, 0.5, 0], [X(0.5, 0.18, 0.28, 0xa8842f), 0.35, 0.5, 0]]); },
    'guard-rail': function () { return juntar([[X(0.1, 0.75, 0.1, 0x6e6f6b), -0.9, 0, 0], [X(2, 0.13, 0.05, 0x99a2a5), 0, 0.6, 0.07], [X(2, 0.13, 0.05, 0x8b8f8e), 0, 0.42, 0.07]]); },
    'poco': function () { return juntar([[CI(0.85, 0.8, 0.8, 9, 0x86857d), 0, 0, 0], [CI(0.62, 0.62, 0.02, 9, 0x151716), 0, 0.8, 0], [X(0.1, 1.5, 0.1, 0x5f4c36), -0.72, 0.6, 0], [X(0.1, 1.5, 0.1, 0x5f4c36), 0.72, 0.6, 0], [Malhas.telhado(2, 0.5, 1.5, 0x98593f), 0, 2.1, 0], [CI(0.09, 0.09, 1.34, 6, 0x6b5236), 0.67, 1.55, 0, 0, 0, Math.PI / 2]]); },
    'pneus': function (v) { var l = [], i; for (i = 0; i < 4 - v; i++) l.push([CI(0.34, 0.34, 0.2, 9, i % 2 ? 0x2c2d30 : 0x232427), (i % 2) * 0.06, i * 0.21, 0]); l.push([CI(0.34, 0.34, 0.2, 9, 0x26272a), 0.72, 0, 0.2]); return juntar(l); },
    'feno': function () { return juntar([[X(1.2, 0.5, 0.6, 0x9c8a4c), 0, 0, 0], [X(1.22, 0.04, 0.03, 0x5f4c36), 0, 0.4, 0.3], [X(1.22, 0.04, 0.03, 0x5f4c36), 0, 0.12, 0.3]]); },
    'fogao': function () { return juntar([[X(0.6, 0.86, 0.58, 0xc4bfb0), 0, 0, 0], [X(0.46, 0.4, 0.02, 0x2f3b40), 0, 0.2, 0.3], [X(0.62, 0.03, 0.6, 0x3c4043), 0, 0.86, 0], [X(0.6, 0.3, 0.03, 0xb3ae9f), 0, 0.88, -0.28]]); },
    'geladeira': function () { return juntar([[X(0.68, 1.65, 0.64, 0xb9b8ae), 0, 0.04, 0], [X(0.66, 0.02, 0.02, 0x6e6f6b), 0, 1.15, 0.325], [X(0.04, 0.3, 0.05, 0x6e6f6b), 0.26, 0.75, 0.34], [X(0.3, 0.4, 0.01, 0x8b4d2e), -0.1, 0.1, 0.323]]); },
    'sofa': function () { return juntar([[X(1.8, 0.42, 0.85, 0x6d5846), 0, 0, 0], [X(1.8, 0.5, 0.24, 0x7a624e), 0, 0.4, -0.31], [X(0.22, 0.62, 0.85, 0x7a624e), -0.82, 0, 0], [X(0.22, 0.62, 0.85, 0x7a624e), 0.82, 0, 0], [X(0.66, 0.12, 0.6, 0x84705a), -0.35, 0.42, 0.1], [X(0.66, 0.12, 0.6, 0x7d6852), 0.35, 0.42, 0.1]]); },
    'mourao': function () { return CI(0.075, 0.06, 1.35, 5, 0x6b5a45); },
    'poste-rural': function () { return juntar([[CI(0.15, 0.1, 7.8, 6, 0x65543f), 0, 0, 0], [X(1.9, 0.13, 0.11, 0x5a4a37), 0, 7.1, 0.12], [CI(0.05, 0.03, 0.16, 5, 0x8fa39a), -0.8, 7.23, 0.12], [CI(0.05, 0.03, 0.16, 5, 0x8fa39a), 0.8, 7.23, 0.12], [CI(0.17, 0.17, 0.6, 6, 0x6e6f6b), 0.05, 5.7, 0.3]]); },
    'fita-arame': function () { return fita(0.028, 0x7d7a72); },
    'fita-cabo': function () { return fita(0.045, 0x2a2b2c); },
    'pilar-posto': function () { return juntar([[X(0.9, 0.35, 0.9, 0x8d8a80), 0, 0, 0], [CI(0.16, 0.16, 4.4, 8, 0xc4bfb0), 0, 0.35, 0]]); },
  };
  /** Geometria de um objeto de cenário: a de Malhas se existir, senão a substituta; veículos inteiros. */
  function geometria(id, v) {
    var ab = Malhas.abandonado(id, v || 0); if (ab) return ab;
    if (Malhas.objetos.indexOf(id) >= 0) return Malhas.objeto(id, v || 0);
    var k = id + '|' + (v || 0);
    if (C.proprias[k]) return C.proprias[k];
    if (Malhas.veiculos.indexOf(id) >= 0) {
      var ve = Malhas.veiculo(id === 'caminhao' && v === 2 ? 'caminhao-aberto' : id), l = [ve.carroceria.clone()];
      for (var i = 0; i < ve.rodas.length; i++) { var g = ve.roda.clone(); if (ve.rodas[i].giro) g.rotateY(ve.rodas[i].giro); g.translate(ve.rodas[i].x, ve.rodas[i].y, ve.rodas[i].z); l.push(g); }
      C.proprias[k] = Malhas.fundir(l);
      if (ve.arriado) C.proprias[k].translate(0, -ve.arriado, 0); // pneu murcho: a lataria desce junto
      for (i = 0; i < l.length; i++) l[i].dispose();
    } else C.proprias[k] = PROPRIAS[id] ? PROPRIAS[id](v || 0) : Malhas.objeto('caixote', 0);
    if (!C.proprias[k].boundingBox) C.proprias[k].computeBoundingBox();
    if (id === 'caminhao' && v === 2) C.proprias[k].boundingBox.copy(geometria(id, 0).boundingBox); // o corpo é o do caminhão; a porta aberta fica por fora
    return C.proprias[k];
  }

  // Versão leve de uma peça: joga fora o que é miúdo e junta os vértices de cada cubinho de `P` metros
  // num só (o ponto médio). Bisel, trinco e friso somem; a silhueta e as cores ficam.
  var leves = new Map();
  function leve(g, passo) {
    var r = passo ? null : leves.get(g);
    if (r) return r;
    var at = g.attributes, n = at.position.count;
    if (n <= 36 && !passo) { leves.set(g, g); return g; }
    var p = at.position.array, q = at.normal.array, c = at.color ? at.color.array : null, P = passo || 0.24, grupos = new Map(), de = new Int32Array(n), soma = [], i, k, t, op = [], on = [], oc = [];
    for (i = 0; i < n; i++) {
      var ch = (Math.round(p[i * 3] / P) + 512) * 1048576 + (Math.round(p[i * 3 + 1] / P) + 512) * 1024 + Math.round(p[i * 3 + 2] / P) + 512;
      k = grupos.get(ch);
      if (k === undefined) { k = soma.length / 4; grupos.set(ch, k); soma.push(0, 0, 0, 0); }
      de[i] = k; soma[k * 4] += p[i * 3]; soma[k * 4 + 1] += p[i * 3 + 1]; soma[k * 4 + 2] += p[i * 3 + 2]; soma[k * 4 + 3]++;
    }
    var vistos = new Map();
    for (t = 0; t < n; t += 3) {
      var a = de[t], b = de[t + 1], d = de[t + 2];
      if (a === b || b === d || a === d) continue;
      var o = t * 3, ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2];
      var ax = uy * vz - uz * vy, ay = uz * vx - ux * vz, az = ux * vy - uy * vx;
      if (ax * ax + ay * ay + az * az < (passo ? 0.0002 : 0.0009)) continue; // menos de 150 cm² (70 nas formas de passo próprio)
      // dois triângulos nos mesmos três pontos, do mesmo lado: fica o primeiro
      var menor = Math.min(a, b, d), maior = Math.max(a, b, d), ch2 = menor * 4194304 + (a + b + d - menor - maior) * 2048 + maior, lado = q[o] * 3 + q[o + 1] * 5 + q[o + 2] * 7 > 0 ? 1 : 2, ja = vistos.get(ch2) || 0;
      if (ja & lado) continue;
      vistos.set(ch2, ja | lado);
      for (k = 0; k < 3; k++) { var j = de[t + k] * 4, m = soma[j + 3]; op.push(soma[j] / m, soma[j + 1] / m, soma[j + 2] / m); on.push(q[o + k * 3], q[o + k * 3 + 1], q[o + k * 3 + 2]); if (c) oc.push(c[o + k * 3], c[o + k * 3 + 1], c[o + k * 3 + 2]); }
    }
    r = new THREE.BufferGeometry();
    r.setAttribute('position', new THREE.Float32BufferAttribute(op, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(on, 3));
    if (c) r.setAttribute('color', new THREE.Float32BufferAttribute(oc, 3));
    if (!passo) leves.set(g, r);
    return r;
  }

  // Quem perde a forma na versão leve comum ganha a sua: passo mais fino (m) para veículo e treliça.
  var PASSO_LEVE = { picape: 0.12, sedan: 0.14, caminhao: 0.2, 'caminhao-tombado': 0.2, sucata: 0.2, 'caixa-dagua': 0.09, placa: 0.05, cone: 0.09, 'banco-praca': 0.09, orelhao: 0.12, varal: 0.05, fita: 0.05, lixeira: 0.12, carrinho: 0.12, coreto: 0.1, bomba: 0.12, 'placa-vila': 0.05, poste: 0.12, bicicleta: 0.05, mala: 0.1, cocho: 0.1, cupinzeiro: 0.12 };
  function leveDe(id, v) {
    var k = id + '|' + (v || 0), feita = C.leves[k] || !Malhas.objetoLeve ? null : Malhas.objetoLeve(id, v || 0); // as formas da cidade trazem a versão de longe feita à mão
    if (feita) return (C.leves[k] = feita);
    return C.leves[k] || (C.leves[k] = PASSO_LEVE[id] ? leve(geometria(id, v), PASSO_LEVE[id]) : leve(geometria(id, v)));
  }
  // Cerca de madeira de longe: as duas tábuas e os dois mourões, com as cores da de perto.
  function cercaLonge() {
    if (C.leves.cerca) return C.leves.cerca;
    var P = Malhas.PALETAS.madeira, o = new Malhas.kit.Obra(), K = Malhas.kit, s;
    o.variacao = 0;
    for (s = -1; s <= 1; s += 2) { K.folha(o, [0, 0.9, 0.075 + s * 0.017, 2, 0.9, 0.075 + s * 0.017, 2, 1.05, 0.075 + s * 0.017, 0, 1.05, 0.075 + s * 0.017], P.base, 0, 0, s); K.folha(o, [0, 0.4, 0.075 + s * 0.017, 2, 0.4, 0.075 + s * 0.017, 2, 0.54, 0.075 + s * 0.017, 0, 0.54, 0.075 + s * 0.017], P.claro, 0, 0, s); }
    for (s = 0; s < 2; s++) K.galho(o, [[0.5 + s, -0.12, 0, 0.075], [0.5 + s, 1.24, 0, 0.06]], 4, P.escuro, { giro: 0.8 });
    K.acabar(o, { tom: 0.09, escala: 0.6, umido: 0.35, forcaUmida: 0.45 });
    return (C.leves.cerca = K.geometria(o));
  }

  // ── a obra de um pedaço ────────────────────────────────────────────────────────────────────
  // Item = geometria + matriz 3×4 + pintura. `itens[0]` é o que se vê de fora; `itens[1]`, o interior;
  // `itens[2]`, a versão leve do de fora.
  // Cada prédio, carro ou lance de cerca é um BLOCO: guarda onde os seus vértices começam em cada
  // camada. A malha de fora leva a versão de perto e a leve; o índice é refeito quando o jogador se
  // aproxima ou se afasta de um bloco, e só o que é preciso é desenhado, na mesma chamada.
  function novaObra(cx, cz, grupo) {
    return { cx: cx, cz: cz, grupo: grupo, itens: [[], [], []], conta: [0, 0, 0], ids: [], passos: [], passosEnvio: [], blocos: [], trocas: [], recips: [], agua: null, etapa: 0, item: 0, vert: 0, sub: 0, dados: null, fora: null, dentro: null, pronta: false, morta: false };
  }
  /** O que for posto daqui em diante pertence a um bloco com este centro e raio. Com `y0` e `y1`, o interior dele só
   *  aparece com os pés do jogador nessa faixa de altura (um andar de prédio alto). */
  function bloco(obra, x, z, r, que, y0, y1) { obra.agua = cheia(x, z); obra.blocos.push({ que: que, miudo: MIUDO[que] || 0, sumiu: false, x: x, z: z, r: r, t0: obra.trocas.length, t1: 0, ini: obra.conta.slice(), fim: null, perto: null, dentro: null, y0: y1 === undefined ? -1e9 : y0, y1: y1 === undefined ? 1e9 : y1 }); }
  /** Põe `g` na obra com a matriz dada. op = { tom, dx, dz, dentro, pe, luz, sala, agua, longe, leve } (veja `copiar`). */
  function porMatriz(obra, camada, g, m, op) {
    var e = m.elements;
    obra.itens[camada].push({ g: g, a: e[0], b: e[4], c: e[8], x: e[12], d: e[1], e: e[5], f: e[9], y: e[13], h: e[2], i: e[6], j: e[10], z: e[14],
      luz: op && op.luz ? op.luz : null, acesa: op && op.acesa ? op.acesa : 0, canto: !!(op && op.canto), teto: !!(op && op.teto), sala: op && op.sala !== undefined ? op.sala : -1, agua: op && op.agua !== undefined ? op.agua : obra.agua, marca: obra.agua !== null && !(op && op.semMarca) ? 0.014 : 0, tinta: op && op.tinta ? op.tinta : null, pele: op && op.pele ? op.pele * op.pele : 0, laje: op && op.laje ? op.laje * op.laje : 0, tom: op && op.tom ? op.tom : 1, dx: op && op.dx ? op.dx : 0, dz: op && op.dz ? op.dz : 0, dentro: op && op.dentro ? op.dentro : 1, pe: op && Number.isFinite(op.pe) ? op.pe : null });
    obra.conta[camada] += g.attributes.position.count;
    if (camada || obra.grupoUrbano || (op && op.longe === null)) return; // longe: null = some; geometria = usa essa; nada = faz a leve
    var l = obra.itens[0], t = Object.assign({}, l[l.length - 1]);
    t.g = op && op.longe ? op.longe : op && op.leve ? op.leve : leve(g); t.luz = null;
    if (op && op.longe) { t.dentro = 1; t.pe = null; t.agua = null; }
    if (!t.g.attributes.position.count) return;
    obra.itens[2].push(t); obra.conta[2] += t.g.attributes.position.count;
  }
  var mt = new THREE.Matrix4(), mq = new THREE.Quaternion(), mp = new THREE.Vector3(), me = new THREE.Vector3(), EY = new THREE.Vector3(0, 1, 0), mb = new THREE.Matrix4();
  function por(obra, camada, g, x, y, z, rumo, ex, ey, ez, op) {
    mp.set(x, y, z); mq.setFromAxisAngle(EY, rumo || 0); me.set(ex || 1, ey || ex || 1, ez || ex || 1);
    porMatriz(obra, camada, g, mt.compose(mp, mq, me), op);
  }

  // Copia itens para os vetores finais até acabar o tempo. Pinta de caminho: `tom` multiplica tudo;
  // face virada para (dx, dz) leva `dentro` (o lado de dentro da parede é mais escuro); perto de `pe`
  // (a base da parede) escurece de leve, para o prédio assentar no chão.
  var SEM_SOL = (function () { var d = Palco.direcaoSol, h = Math.sqrt(d.x * d.x + d.z * d.z); return [-d.x / h * d.y, h, -d.z / h * d.y]; })(); // perpendicular ao sol, para cima
  // Normal em 3 bytes e cor em meia precisão (a cor passa de 1 perto da janela): o vértice cai de 36 para 21 bytes.
  var f32 = new Float32Array(1), b32 = new Uint32Array(f32.buffer);
  function meia(v) { if (!(v > 6.2e-5)) return 0; f32[0] = v; var h = (b32[0] - 0x38000000 + 0x1000) >> 13; return h > 0x7bff ? 0x7bff : h; }
  function inteira(h) { b32[0] = h ? (h << 13) + 0x38000000 : 0; return f32[0]; }
  var ETAPAS = [0, 2, 1]; // de fora (perto e leve, na mesma malha), depois o interior
  function copiar(obra, ate) {
    while (obra.etapa < 3) {
      var cam = ETAPAS[obra.etapa], L = obra.itens[cam], n = cam === 1 ? obra.conta[1] : obra.conta[0] + obra.conta[2];
      if (!n) { obra.etapa++; continue; }
      if (!obra.dados) obra.dados = { p: null, n: null, c: null };
      if (!obra.dados.p) { obra.dados.p = new Float32Array(n * 3); if (ate < 1e14) return false; } // um vetor de 1 MB por fatia: reservar os três de uma vez custa 6 ms
      if (!obra.dados.n) { obra.dados.n = new Int8Array(n * 3); if (ate < 1e14) return false; }
      if (!obra.dados.c) { obra.dados.c = new Uint16Array(n * 3); if (ate < 1e14) return false; }
      var P = obra.dados.p, N = obra.dados.n, K = obra.dados.c;
      while (obra.item < L.length) {
        var t = L[obra.item], at = t.g.attributes, p = at.position.array, q = at.normal.array, k = at.color ? at.color.array : null, m = p.length, o = (obra.vert + obra.sub) * 3, i;
        var luz = t.luz, agua = t.agua === null ? -1e9 : t.agua, fora = t.dentro !== 1;
        for (i = obra.sub * 3; i < m; i += 3, o += 3) {
          if (luz && i % 900 === 0 && i > obra.sub * 3 && agora() > ate) { obra.sub = i / 3; return false; } // peça grande com luz também para no meio
          var x = p[i], y = p[i + 1], z = p[i + 2], nx = q[i], ny = q[i + 1], nz = q[i + 2];
          P[o] = t.a * x + t.b * y + t.c * z + t.x; P[o + 1] = t.d * x + t.e * y + t.f * z + t.y; P[o + 2] = t.h * x + t.i * y + t.j * z + t.z;
          var ax = t.a * nx + t.b * ny + t.c * nz, ay = t.d * nx + t.e * ny + t.f * nz, az = t.h * nx + t.i * ny + t.j * nz, l = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
          var mx = ax / l, my = ay / l, mz = az / l;
          var tom = t.tom;
          var cr = k ? k[i] : 1, cg = k ? k[i + 1] : 1, cb = k ? k[i + 2] : 1;
          if (P[o + 1] < agua) { // abaixo da linha da cheia ficou barro: mais grosso em cima do que é deitado
            var bar = (ay / l > 0.7 ? 0.62 : 0.4) + 0.12 * Math.sin(P[o] * 2.7 + P[o + 2] * 3.1 + P[o + 1] * 4); if (agua - P[o + 1] < 0.03) bar = 0.3;
            cr += (LAMA[0] - cr) * bar; cg += (LAMA[1] - cg) * bar; cb += (LAMA[2] - cb) * bar;
          }
          if (luz && (!fora || (t.teto ? ay / l < -0.3 : t.canto ? (ax * t.dx + az * t.dz) / l > 0.5 : ((P[o] - t.x) * t.dx + (P[o + 2] - t.z) * t.dz > 0.03 && (ax * t.dx + az * t.dz) / l > -0.4)))) {
            // debaixo de teto: a luz já vem pintada (janelas, sobra e canto) e a normal aponta para onde o
            // sol da cena não alcança, então só o céu a ilumina
            luz.em(P[o], P[o + 1], P[o + 2], mx, my, mz, t.sala); if (t.acesa && cr > 0.7) luz.r = luz.g = luz.b = t.acesa; // o vidro da lâmpada: ela é a luz
            cr = (cr + 0.02) * luz.r; cg = (cg + 0.018) * luz.g; cb = (cb + 0.016) * luz.b; mx = SEM_SOL[0]; my = SEM_SOL[1]; mz = SEM_SOL[2];
            if (t.pe !== null) { var s2 = (P[o + 1] - t.pe) * 1.6; if (s2 < 1) tom *= 0.72 + 0.28 * (s2 < 0 ? 0 : s2); }
          } else if (fora && (ax * t.dx + az * t.dz) / l > 0.5) tom *= t.dentro;
          else if (t.pe !== null) { var s = (P[o + 1] - t.pe) * 1.6; if (s < 1) tom *= 0.72 + 0.28 * (s < 0 ? 0 : s); }
          var sup = nx * nx + ny * ny + nz * nz; if (sup > 78 && sup < 94 && Math.abs(ay / l) > 0.7 && Math.abs(t.a) < Math.abs(t.c)) sup = sup > 86 ? 81 : 90.25; /* tampo virado um quarto de volta: o veio vira junto */ if (t.tinta && sup > 42 && sup < 56) { cr *= t.tinta[0]; cg *= t.tinta[1]; cb *= t.tinta[2]; } // lataria: a cor é de cada carro
          if (t.pele && sup < 2 && Math.abs(my) < 0.3 && mx !== SEM_SOL[0]) sup = t.pele; // a parede da rua: reboco de chuva ou chapa ondulada. Por dentro, não
          if (t.laje && sup < 2) sup = t.laje;
          var cp = 127 * ((sup > 2 ? 1.1 - 0.1 * Math.sqrt(sup) : 1) - t.marca); // o tipo de superfície vai no comprimento (Malhas: grão)
          N[o] = Math.round(mx * cp); N[o + 1] = Math.round(my * cp); N[o + 2] = Math.round(mz * cp);
          K[o] = meia(cr * tom); K[o + 1] = meia(cg * tom); K[o + 2] = meia(cb * tom);
        }
        if (t.g.beiras) for (i = 0; i < t.g.beiras.length; i++) { // a fiada que o painel vizinho não tem vale a média das duas que os dois têm: sem degrau de luz na emenda
          var W = t.g.beiras[i], v0 = (obra.vert + W[0]) * 3, v1 = (obra.vert + W[1]) * 3, v2 = (obra.vert + W[2]) * 3;
          for (var kc = 0; kc < 3; kc++) K[v0 + kc] = meia(inteira(K[v1 + kc]) * (1 - W[3]) + inteira(K[v2 + kc]) * W[3]);
        }
        obra.vert += m / 3; obra.sub = 0; obra.item++;
        if (agora() > ate) return false;
      }
      obra.item = 0; obra.etapa++;
      if (!cam) continue; // a versão leve entra no mesmo vetor
      var g = new THREE.BufferGeometry();
      var aN = new THREE.BufferAttribute(N, 3, true), aC = new THREE.Float16BufferAttribute(K, 3), aosPoucos = ate < 1e14;
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', aN);
      g.computeBoundingSphere();
      g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(n) : new Uint16Array(n), 1)); g.setDrawRange(0, 0);
      var malha = new THREE.Mesh(g, Malhas.material('cenario'));
      malha.name = cam === 1 ? 'interior' : 'cenario'; malha.matrixAutoUpdate = false;
      malha.castShadow = cam !== 1; malha.receiveShadow = true; malha.visible = false;
      malha.userData.semSombra = true; // quem pinta a sombra no chão é o vulto (`porVulto`), que já existe quando o pedaço nasce
      obra.grupo.add(malha);
      if (cam === 1) obra.dentro = malha; else obra.fora = malha;
      // Com o jogo andando, a posição vai à placa de vídeo num quadro e o resto no outro: a malha já está na cena, desenhando
      // nada. Os três juntos (até 2 MB) eram o engasgo da entrada da Vila. A normal vai com a posição: malha sem normal faz o three
      // trocar o sombreador do material pelo facetado, e o forro e o piso do cenário inteiro piscavam enquanto um pedaço nascia.
      if (aosPoucos) { malha.visible = true; malha.frustumCulled = false; obra.passosEnvio.push([malha, aC], [malha, null]); }
      else g.setAttribute('color', aC);
      obra.vert = 0; obra.dados = null;
      if (agora() > ate) return false;
    }
    while (obra.passosEnvio.length) {
      var en = obra.passosEnvio.shift();
      if (en[1]) { en[0].geometry.setAttribute('color', en[1]); if (ate < 1e14) return false; } else { en[0].visible = false; en[0].frustumCulled = true; }
    }
    for (var b = 0; b < obra.blocos.length; b++) { var bb = obra.blocos[b], prox = obra.blocos[b + 1]; bb.fim = prox ? prox.ini : obra.conta; bb.t1 = prox ? prox.t0 : obra.trocas.length; }
    obra.itens = null; obra.pronta = true;
    mostrar(obra);
    return true;
  }
  /** Anda a obra até o instante `ate`. true = terminou. */
  function andar(obra, ate) {
    while (obra.passos.length) {
      obra.passos.shift()(obra);
      if (agora() > ate) return false;
    }
    return copiar(obra, ate);
  }
  /** Escolhe, bloco a bloco: detalhe de perto, versão leve de longe (com folga, para não piscar na
   *  divisa) e interior só ao lado. O índice só é refeito quando algum bloco muda. */
  function mostrar(obra) {
    if (!obra.pronta) return;
    var p = Jogador.pos, mudouFora = false, mudouDentro = false, i, B = obra.blocos;
    for (i = 0; i < B.length; i++) {
      var b = B[i], dx = p.x - b.x, dz = p.z - b.z, d = Math.sqrt(dx * dx + dz * dz) - b.r, perto = d < C.detalhe + (b.perto ? FOLGA * C.aperto : 0), dentro = d < C.verDentro + (b.dentro ? 3 * C.aperto : 0) && p.y > b.y0 - (b.dentro ? 0.4 : 0) && p.y < b.y1 + (b.dentro ? 0.4 : 0);
      if (C.forca) perto = C.forca === 'perto'; // só nos testes
      var sumiu = obra.grupoUrbano ? !perto : !C.forca && d > C.some[b.miudo] + (b.sumiu ? -3 : 0); // na cidade quem faz o longe é a Fachada
      if (perto !== b.perto || sumiu !== b.sumiu) { b.perto = perto; b.sumiu = sumiu; mudouFora = true; }
      if (dentro !== b.dentro) { b.dentro = dentro; mudouDentro = mudouDentro || b.fim[1] > b.ini[1]; }
    }
    if (mudouFora && obra.fora) indexar(obra, obra.fora, false);
    if (mudouDentro && obra.dentro) indexar(obra, obra.dentro, true);
    if (mudouFora && obra.grupoUrbano) cobrirFachadas(obra);
  }
  // A fachada de cada prédio do grupo aparece enquanto a casca dele (o bloco sem nome) não estiver desenhada.
  function cobrirFachadas(obra) {
    var n = 0, l = obra.grupoUrbano.l;
    for (var i = 0; i < obra.blocos.length; i++) { var b = obra.blocos[i]; if (b.casa) Fachadas.cobrir(b.casa, !b.perto); }
    if (!obra.blocos.length) for (; n < l.length; n++) Fachadas.cobrir(l[n], true);
  }
  // Quantos triângulos ficariam montados com as distâncias de agora vezes `k`.
  function quanto(k) {
    var p = Jogador.pos, n = 0;
    for (var j = 0; j < C.obras.length; j++) {
      var o = C.obras[j]; if (!o.pronta) continue;
      for (var i = 0; i < o.blocos.length; i++) {
        var b = o.blocos[i], dx = p.x - b.x, dz = p.z - b.z, d = Math.sqrt(dx * dx + dz * dz) - b.r, c = d < C.detalhe * k + (b.perto ? FOLGA * C.aperto : 0) ? 0 : 2;
        if (c && (o.grupoUrbano || d > C.some[b.miudo])) continue;
        n += b.fim[c] - b.ini[c]; if (d < C.verDentro * k + (b.dentro ? 3 * C.aperto : 0) && p.y > b.y0 && p.y < b.y1) n += b.fim[1] - b.ini[1];
      }
    }
    return n / 3;
  }
  function indexar(obra, malha, interior) {
    var ix = malha.geometry.index, a = ix.array, n = 0, B = obra.blocos, base = obra.conta[0], T = obra.trocas, cam = interior ? 1 : 0, i, v, f, k = 0;
    for (i = 0; i < B.length; i++) {
      var b = B[i];
      if (interior) { if (!b.dentro) continue; v = b.ini[1]; f = b.fim[1]; } else if (b.perto) { v = b.ini[0]; f = b.fim[0]; } else if (b.sumiu) continue; else { v = base + b.ini[2]; f = base + b.fim[2]; }
      if (interior || b.perto) for (k = b.t0; k < b.t1; k++) { // recipiente: das duas versões (fechada, vasculhada), só uma entra
        var t = T[k];
        if (t.cam !== cam) continue;
        var e0 = t.aberto ? t.a : t.b, e1 = t.aberto === 2 ? t.c : t.aberto ? t.b : t.c;   // 2 = nenhuma: a tampa está girando em 98-carros-abertos
        for (; v < e0; v++) a[n++] = v;
        v = e1;
      }
      for (; v < f; v++) a[n++] = v;
    }
    ix.clearUpdateRanges(); if (n) ix.addUpdateRange(0, n); ix.needsUpdate = true; malha.geometry.setDrawRange(0, n); malha.visible = n > 0;
  }

  // ── recipientes: o que se pode vasculhar ───────────────────────────────────────────────────
  // As duas formas (fechada e vasculhada) nascem na mesma malha, uma depois da outra; `trocas` diz onde
  // cada uma começa e o índice pula a que não vale. Marcar custa refazer um índice, não o pedaço.
  /** Põe um recipiente. gA = fechado (ou null), gB = vasculhado (ou null, se ficar igual). r = { id, tipo, x, y, z, predio, zona, categoria, raio }. */
  function recipiente(obra, camada, gA, gB, m, op, r) {
    var a = obra.conta[camada], b;
    if (gA) porMatriz(obra, camada, gA, m, op);
    b = obra.conta[camada];
    if (gB) { porMatriz(obra, camada, gB, m, Object.assign({}, op, { longe: null })); r.troca = { cam: camada, a: a, b: b, c: obra.conta[camada], aberto: C.abertos[r.id] ? 1 : 0 }; obra.trocas.push(r.troca); } else r.troca = null;
    r.obra = obra; r.aberto = !!C.abertos[r.id];
    obra.recips.push(r); C.recips.push(r);
  }
  function tirarRecipientes(obra) {
    for (var i = 0; i < obra.recips.length; i++) { var k = C.recips.indexOf(obra.recips[i]); if (k >= 0) { C.recips[k] = C.recips[C.recips.length - 1]; C.recips.pop(); } obra.recips[i].obra = null; }
    obra.recips.length = 0; var s = C.sujas.indexOf(obra); if (s >= 0) C.sujas.splice(s, 1);
  }
  /** Muda o visual do recipiente `id` agora ou, se ele não existe ainda, quando nascer. */
  function marcar(id, sim) {
    if (sim) C.abertos[id] = 1; else delete C.abertos[id];
    id = id.replace(/:m$/, ''); for (var i = 0; i < C.recips.length; i++) if (C.recips[i].id === id) aplicarMarca(C.recips[i]);
  }
  function aplicarMarca(r) {
    r.aberto = !!C.abertos[r.id];
    var q = r.meio ? 2 : r.aberto ? 1 : 0, d = C.abertos[r.id + ':m'] ? 1 : 0, mudou = false;
    if (r.troca && r.troca.aberto !== q) { r.troca.aberto = q; mudou = true; }
    if (r.desmonte && r.desmonte.aberto !== d) { r.desmonte.aberto = d; mudou = true; }
    if (!mudou) return;
    if (r.obra && C.sujas.indexOf(r.obra) < 0) C.sujas.push(r.obra); // o índice é refeito no próximo quadro, uma obra por vez
  }
  /** Tira da malha a tampa do carro `r` enquanto ela gira à parte. */
  function segurar(r, sim) { r.meio = !!sim; aplicarMarca(r); }
  function limparMarcas() { C.abertos = Object.create(null); for (var i = 0; i < C.recips.length; i++) aplicarMarca(C.recips[i]); }

  // ── o que o mapa manda pôr em cada pedaço ──────────────────────────────────────────────────
  function guardar(x, z, fn, dado) {
    var k = chave(Math.floor(x / TAM), Math.floor(z / TAM)), l = C.porPedaco.get(k);
    if (!l) C.porPedaco.set(k, l = { fns: [], sombras: [], objetos: [] });
    if (fn) l.fns.push(fn, dado);
    return l;
  }
  var GRAU = Math.PI / 180;
  function distribuir() {
    if (C.porPedaco) return;
    C.porPedaco = new Map(); C.urbanas.length = C.postes.length = 0;
    var m = Estradas.mapa(), i, j, k, t0 = agora();
    for (i = 0; i < m.objetos.length; i++) {
      var o = m.objetos[i], ob = { id: o[0], x: o[1], z: o[2], rumo: o[3] * GRAU, escala: o[4] || 1, v: o[5] || 0, novo: !!o[6] };
      guardar(ob.x, ob.z, porObjeto, ob).objetos.push(ob);
    }
    for (i = 0; i < m.cercas.length; i++) {
      var tipo = m.cercas[i][0], pts = m.cercas[i][1], r = Sorte.de(Mundo.semente, 451, i), passo = tipo === 'arame' ? 3.4 : (tipo === 'madeira' ? 2 : larguraDe('guard-rail'));
        if (tipo === 'muro' || tipo === 'muro-alto') passo = 4; else if (tipo === 'tela') passo = 2.6; else if (tipo === 'tubo') passo = 6;
      for (j = 0; j + 3 < pts.length; j += 2) {
        var dx = pts[j + 2] - pts[j], dz = pts[j + 3] - pts[j + 1], L = Math.sqrt(dx * dx + dz * dz), n = Math.max(1, Math.round(L / passo));
        for (k = 0; k < n; k++) {
          var s = { tipo: tipo, x: pts[j] + dx * k / n, z: pts[j + 1] + dz * k / n, x2: pts[j] + dx * (k + 1) / n, z2: pts[j + 1] + dz * (k + 1) / n, t: r(), u: r(), fim: k === n - 1 && j + 4 >= pts.length };
          guardar((s.x + s.x2) / 2, (s.z + s.z2) / 2, porCerca, s);
          if (tipo === 'tela' || tipo === 'muro-alto') C.urbanas.push(s); // a malha e a pichação são de Letreiros
        }
      }
    }
    for (i = 0; i < m.postes.length; i++) linhaDePostes(m, m.postes[i], i);
    // aquece no carregamento: as formas que a zona usa ficam prontas e nenhuma nasce no meio da corrida
    for (i = 0; i < m.objetos.length; i++) { var oi = m.objetos[i], rc = RECIPIENTE[oi[0]]; leveDe(oi[0], oi[5] || 0); if (rc && rc[2] && !(oi[5] >= rc[3])) geometria(rc[2], rc[3] === undefined ? (Malhas.corpos && Malhas.corpos[oi[0]] ? oi[5] || 0 : 0) : (oi[5] || 0) + rc[3]); }
    formasDeLinha().forEach(function (f) { leveDe(f[0], f[1]); });
    ['mourao', 'poste-rural', 'fita-arame', 'fita-cabo', 'guard-rail'].forEach(function (id) { leve(geometria(id, 0)); });
    cercaLonge();
    C.aquecer = agora() - t0; t0 = agora();
    if (typeof Construcoes !== 'undefined' && !C.assado) Construcoes.aquecer();
    C.aquecer2 = agora() - t0;
  }
  /** O que as cercas e os postes da cidade usam, para o forno e o aquecimento: [id, variação]. */
  function formasDeLinha() {
    var m = Estradas.mapa(), l = [], t = Object.create(null), i, k;
    for (i = 0; i < m.cercas.length; i++) t[m.cercas[i][0]] = 1;
    if (t.tela) l.push(['poste-tela', 0]);
    if (t.tubo) l.push(['tubo-da-serra', 0], ['tubo-da-serra', 1]);
    if (t['muro-alto']) for (i = 0; i < 4; i++) l.push(['muro-alto', i]);
    for (i = 0; i < m.postes.length && !t.poste; i++) for (k = 0; k < m.postes[i][0].length; k++) { var n = m.nos[m.postes[i][0][k]]; if (n && urbana(n[0], n[1])) t.poste = 1; }
    if (t.poste) l.push(['poste-concreto', 0], ['poste-concreto', 1]);
    return l;
  }
  function urbana(x, z) { var q = Mundo.zona(x, z); return (q === 3 || q === 4) && Malhas.objetos.indexOf('poste-concreto') >= 0; }
  function larguraDe(id) { var b = geometria(id, 0).boundingBox; return Math.max(1, b.max.x - b.min.x - 0.02); }
  function linhaDePostes(m, d, i) {
    var r = Sorte.de(Mundo.semente, 452, i), ant = null, resto = d[2] * 0.4;
    for (var k = 0; k + 1 < d[0].length; k++) {
      var a = m.nos[d[0][k]], b = m.nos[d[0][k + 1]];
      if (!a || !b) continue;
      var dx = b[0] - a[0], dz = b[1] - a[1], L = Math.sqrt(dx * dx + dz * dz), s = resto; dx /= L; dz /= L;
      for (; s < L; s += d[2]) {
        var p = { x: a[0] + dx * s - dz * d[1], z: a[1] + dz * s + dx * d[1], rumo: Math.atan2(dx, dz), torto: (r() - 0.5) * 0.09, torto2: (r() - 0.5) * 0.07, prox: null, partido: r() < 0.14, lado: d[1] < 0 ? -1 : 1, conc: false, v: 0 };
        if (urbana(p.x, p.z)) { p.conc = true; p.v = p.partido ? 0 : (Math.abs(Math.round(p.x * 7 + p.z * 13)) % 4 === 0 ? 1 : 0); for (var io = 0; io < m.objetos.length; io++) { var ox = m.objetos[io][1] - p.x, oz = m.objetos[io][2] - p.z; if (ox * ox + oz * oz < 1.7) { p.x += dx * 2.4; p.z += dz * 2.4; break; } } } // placa de esquina ou lixeira no mesmo lugar: o poste anda um passo
        // na cidade o poste fica na calçada, a meio metro do asfalto; no meio de um cruzamento ou de um prédio ele não entra (o fio passa direto)
        if (Estradas.ocupa(p.x, p.z, p.conc ? -0.7 : 0.2) || (typeof Construcoes !== 'undefined' && Construcoes.ocupa(p.x, p.z, 0.6))) continue;
        if (ant) ant.prox = p;
        ant = p;
        guardar(p.x, p.z, porPoste, p); C.postes.push(p);
      }
      resto = s - L;
    }
  }

  // Objeto da rua que se vasculha: [tipo, categoria, geometria vasculhada, soma na variação (sem ela, é um acréscimo por cima)]
  var RECIPIENTE = {
    sedan: ['porta-malas', 'saque-veiculo', null], sucata: ['porta-malas', 'saque-veiculo', null], picape: ['porta-malas', 'saque-veiculo', null], caminhao: ['porta-malas', 'saque-veiculo', null],
    caixote: ['caixote', 'saque-veiculo', 'caixote', 2], mala: ['mala', 'saque-veiculo', 'mala', 2], 'caixa-cmc': ['caixote', 'saque-veiculo', 'caixa-cmc', 1],
    van: ['porta-malas', 'saque-veiculo', null], ambulancia: ['porta-malas', 'saque-hospital', null], viatura: ['porta-malas', 'saque-policia', null], onibus: ['mala', 'saque-veiculo', null],
  };
  // Nos carros, as duas formas do porta-malas e as da frente (inteira e desmontada) vêm de `Malhas.partesDoCarro`.
  // Onde a mão alcança cada veículo, no espaço dele: a traseira.
  var TRASEIRA = { sedan: -1.9, sucata: -1.9, picape: -2.2, caminhao: -3.7, van: -2.7, ambulancia: -2.7, viatura: -2.0, onibus: 4.57 }, DE_LADO = { onibus: -1.05 }; // no ônibus, a mala que ficou no degrau da porta
  // Rentes ao chão ou finos demais para barrar alguém.
  var SEM_CORPO = { papeis: 1, roupas: 1, fita: 1, quadro: 1, brinquedo: 1, varal: 1, mala: 1, cone: 1, galoes: 1 };
  // Os corpos das formas da cidade (o que não cabe numa caixa só) vêm com elas, em Malhas.corpos.
  function categoriaPerto(x, z, padrao) { // a do ponto de interesse a menos de 45 m, se for a mesma coisa que se guarda ali
    var P = Estradas.mapa().pois, melhor = 45 * 45, c = padrao;
    for (var i = 0; i < P.length; i++) { var d = (P[i].x - x) * (P[i].x - x) + (P[i].z - z) * (P[i].z - z); if (P[i].saque && d < melhor) { melhor = d; c = P[i].saque; } }
    return c;
  }
  var ZONA = { 0: 'ermo', 1: 'rod', 2: 'vila', 3: 'cid', 4: 'ind', 5: 'quar', 6: 'serra' };
  // Cor de fábrica dos anos 80 e 90, desbotada. O tom de cada carro sai do lugar em que ele parou.
  var TINTAS = [0xc9c5b8, 0xc9c5b8, 0x9fa6a6, 0x6d8799, 0x3f566b, 0x8f4438, 0x7a3a30, 0x5f7a62, 0xa88f5a, 0xb59a72, 0x4a4d50, 0x7d6b52], PINTADOS = { sedan: 1, picape: 1, sucata: 1, van: 1 };
  function tintaDe(o) { if (!PINTADOS[o.id] || (o.id === 'van' && o.v)) return null; var k = Malhas.kit, h = k.acaso(Math.round(o.x * 3) + Math.round(o.z) * 7), c = k.rgb(TINTAS[Math.floor(h * TINTAS.length)]); return [c[0] * 1.6, c[1] * 1.6, c[2] * 1.6]; }
  function porObjeto(obra, o) {
    var g = geometria(o.id, o.v), b = g.boundingBox, em = (Malhas.aprumo && Malhas.aprumo[o.id]) || o.id === 'caixa-dagua' || o.id === 'placa' || o.id === 'poco' || o.id === 'coreto' || o.id === 'orelhao' || o.id === 'placa-vila', y = Mundo.altura(o.x, o.z), e = o.escala, R = RECIPIENTE[o.id], veic = eVeiculo(o.id), op = { leve: leveDe(o.id, o.v), tinta: tintaDe(o) };
    if (R && R[3] !== undefined && o.v >= R[3]) R = null; // já apareceu aberto e revirado
    bloco(obra, o.x, o.z, 0, o.id);
    if (o.novo) { op.agua = null; op.semMarca = 1; } // chegou depois da cheia
    if (em) { mp.set(o.x, y - 0.06, o.z); mq.setFromAxisAngle(EY, o.rumo); me.set(e, e, e); mb.compose(mp, mq, me); }
    else { // acompanha a inclinação do chão
      Mundo.normal(o.x, o.z, saidaN); if (typeof Tunel !== 'undefined' && Tunel.coberto(o.x, y, o.z)) { saidaN.x = saidaN.z = 0; saidaN.y = 1; } // na galeria o normal seria o do morro
      var fx = Math.sin(o.rumo), fz = Math.cos(o.rumo), fy = -(saidaN.x * fx + saidaN.z * fz) / saidaN.y, l = Math.sqrt(1 + fy * fy); fx /= l; fy /= l; fz /= l;
      var rx = saidaN.y * fz - saidaN.z * fy, ry = saidaN.z * fx - saidaN.x * fz, rz = saidaN.x * fy - saidaN.y * fx, sobe = SEM_CORPO[o.id] ? 0.045 : -0.02; // o asfalto fica 4,5 cm acima do terreno
      mb.set(rx * e, saidaN.x * e, fx * e, o.x, ry * e, saidaN.y * e, fy * e, y + sobe, rz * e, saidaN.z * e, fz * e, o.z, 0, 0, 0, 1);
      op.pe = o.id === 'papeis' ? null : y - 0.1;
    }
    var co = Math.cos(o.rumo), se = Math.sin(o.rumo);
    if (R) {
      var tz = TRASEIRA[o.id] || 0, tx = DE_LADO[o.id] || 0, zona = Mundo.zona(o.x, o.z), id = (ZONA[zona] || 'z' + zona) + ':' + o.id + ':' + Math.round(o.x) + ',' + Math.round(o.z);
      var rec = { id: id, tipo: R[0], x: o.x + (tz * se + tx * co) * e, y: y, z: o.z + (tz * co - tx * se) * e, predio: null, zona: zona, categoria: veic ? R[1] : categoriaPerto(o.x, o.z, R[1]), carro: veic ? o : null, raio: veic ? 0.55 : Math.min(b.max.x - b.min.x, b.max.z - b.min.z) / 2 * e };
      var P = veic && Malhas.partesDoCarro(o.id, o.v), D = veic ? P ? P.desmonte : Malhas.desmonteDe(o.id) : null, miudo = D && Object.assign({}, op, { longe: null });
      if (P) { porMatriz(obra, 0, P.corpo, mb, op); recipiente(obra, 0, P.tras || P.carga, P.aberta, mb, miudo, rec); rec.partes = P; rec.m = mb.clone(); rec.tinta = op.tinta; }
      else if (R[3] === undefined) { porMatriz(obra, 0, g, mb, op); recipiente(obra, 0, null, R[2] ? geometria(R[2], Malhas.corpos && Malhas.corpos[o.id] ? o.v : 0) : null, mb, op, rec); } else recipiente(obra, 0, g, geometria(R[2], o.v + R[3]), mb, op, rec);
      if (D) { var ini = obra.conta[0]; if (P && P.frente) porMatriz(obra, 0, P.frente, mb, miudo); var meio = obra.conta[0]; porMatriz(obra, 0, D, mb, miudo); rec.desmonte = { cam: 0, a: ini, b: meio, c: obra.conta[0], aberto: C.abertos[id + ':m'] ? 1 : 0 }; obra.trocas.push(rec.desmonte); }
    } else if (o.id !== 'arvore') porMatriz(obra, 0, g, mb, op);   // árvore: quem desenha é Pedacos (`arvores`)
    if (SEM_CORPO[o.id]) return;
    function pe(lx, lz, r, y0, alt, tipo) { obra.ids.push(Colisao.inserirCirculo(o.x + lx * co + lz * se, o.z - lx * se + lz * co, r, y0, alt, tipo)); }
    function corpo(lx, lz, hx, hz, y0, alt, tipo) { obra.ids.push(Colisao.inserirCaixa({ x: o.x + lx * co + lz * se, z: o.z - lx * se + lz * co, lx: hx, lz: hz, y: y0, altura: alt, rumo: o.rumo, tipo: tipo })); }
    var i, feitos = Malhas.corpos && Malhas.corpos[o.id];
    if (feitos) {
      feitos = feitos(o.v);
      for (i = 0; i < feitos.length; i++) {
        var q = feitos[i], c = q[0] === 'c', x = q[1] * e, z = q[2] * e, y0 = y + q[c ? 5 : 4] * e, alt = (q[c ? 6 : 5] - q[c ? 5 : 4]) * e, X = c && q[8];
        if (c) obra.ids.push(Colisao.inserirCaixa({ x: o.x + x * co + z * se, z: o.z - x * se + z * co, lx: q[3] * e, lz: q[4] * e, y: y0, altura: alt, rumo: o.rumo + (X && X.r || 0), sobe: X && X.s ? X.s * e : 0, tipo: q[7], fura: !!(X && X.f) }));
        else pe(x, z, q[3] * e, y0, alt, q[6]);
      }
      return;
    }
    if (o.id === 'caixa-dagua') { // dá para passar entre as pernas
      for (i = 0; i < 4; i++) pe((i & 1 ? 1 : -1) * 0.95 * e, (i & 2 ? 1 : -1) * 0.95 * e, 0.12 * e, y - 1, 1 + 4 * e, 'metal');
      pe(0, 0, 1.05 * e, y + 4 * e, 2.2 * e, 'metal');
      return;
    }
    if (o.id === 'coreto') { // piso alto com degraus, colunas e parapeito; aberto de frente para +Z
      pe(0, 0, 2.62, y - 1, 1.53, 'concreto'); for (i = 0; i < 3; i++) corpo(0, 2.45 + (2 - i) * 0.3, 0.8, 0.15, y - 1, 0.96 + 0.15 * (i + 1), 'concreto');
      for (i = 0; i < 8; i++) { var a0 = Math.PI / 8 + i * Math.PI / 4, a1 = a0 + Math.PI / 4, X0 = Math.cos(a0) * 2.45, Z0 = Math.sin(a0) * 2.45, X1 = Math.cos(a1) * 2.45, Z1 = Math.sin(a1) * 2.45; pe(X0, Z0, 0.09, y - 1, 4.1, 'madeira'); if (i !== 1) obra.ids.push(Colisao.inserirCaixa({ x: o.x + (X0 + X1) / 2 * co + (Z0 + Z1) / 2 * se, z: o.z - (X0 + X1) / 2 * se + (Z0 + Z1) / 2 * co, lx: 0.94, lz: 0.05, y: y, altura: 1.36, rumo: o.rumo - Math.atan2(Z1 - Z0, X1 - X0), tipo: 'madeira' })); }
      return;
    }
    if (o.id === 'ponto-onibus') { corpo(0, -0.62, 1.7, 0.09, y - 1, 3.4, 'concreto'); corpo(0, 0, 1.7, 0.72, y - 1, 1.12, 'piso'); corpo(-1.6, -0.35, 0.08, 0.35, y - 1, 3.4, 'concreto'); corpo(1.6, -0.35, 0.08, 0.35, y - 1, 3.4, 'concreto'); corpo(0, -0.35, 1.3, 0.2, y - 1, 1.58, 'concreto'); return; }
    if (o.id === 'arvore') { pe(0, 0, 0.24 * e, y - 1, 5, 'madeira'); return; }
    if (o.id === 'orelhao') { pe(0, -0.18, 0.12, y - 1, 3, 'metal'); return; }
    if (o.id === 'placa-vila') { corpo(0, 0, 1.9, 0.25, y - 1, 3.5, 'concreto'); return; }
    if (o.id === 'placa') { pe(0, 0, 0.09, y - 1, 1 + 2.6 * e, 'metal'); return; }
    if (o.id === 'poco' || o.id === 'barril' || o.id === 'pneus' || o.id === 'cupinzeiro') { pe(0, 0, Math.min(b.max.x, b.max.z) * e, y - 1, 1 + (o.id === 'poco' ? 0.85 : b.max.y) * e, o.id === 'barril' ? 'metal' : 'pedra'); return; }
    corpo((b.min.x + b.max.x) / 2 * e, (b.min.z + b.max.z) / 2 * e, (b.max.x - b.min.x) / 2 * e - (veic ? 0.04 : 0), (b.max.z - b.min.z) / 2 * e - (veic ? 0.04 : 0), y - 1, 1 + b.max.y * e, veic ? 'veiculo' : (o.id === 'barreira' || o.id === 'banco-praca' ? 'concreto' : 'madeira'));
  }
  var VEICULOS_DE_RUA = { onibus: 1, ambulancia: 1, viatura: 1, van: 1, 'carro-queimado': 1 };
  function eVeiculo(id) { return id === 'sucata' || VEICULOS_DE_RUA[id] === 1 || id.indexOf('caminhao') === 0 || Malhas.veiculos.indexOf(id) >= 0; }

  function porCerca(obra, s) {
    var dx = s.x2 - s.x, dz = s.z2 - s.z, L = Math.sqrt(dx * dx + dz * dz), rumo = -Math.atan2(dz, dx), chao = s.tipo === 'tela' ? Mundo.topo : Mundo.altura, y = chao(s.x, s.z), y2 = chao(s.x2, s.z2), my = (y + y2) / 2, mx = (s.x + s.x2) / 2, mz = (s.z + s.z2) / 2;
    if (!s.junto) bloco(obra, mx, mz, 0, s.tipo); // o muro do quintal é parte do bloco do quintal
    if (s.tipo === 'arame') {
      mq.setFromAxisAngle(EY, s.t * 6); mp.set(s.x, y - 0.12, s.z); me.set(1, 0.92 + s.u * 0.2, 1);
      mt.compose(mp, mq, me); mb.makeRotationZ((s.t - 0.5) * 0.22); mt.multiply(mb);
      porMatriz(obra, 0, geometria('mourao'), mt, { pe: y - 0.2 });
      if (s.fim) por(obra, 0, geometria('mourao'), s.x2, y2 - 0.12, s.z2, 1, 1);
      var caida = s.t < 0.07;           // um vão ou outro com os fios no chão: dá para passar
      for (var i = 0; i < (caida ? 1 : 3); i++) {
        var h = caida ? 0.12 : 0.36 + i * 0.36 + (s.u - 0.5) * 0.08;
        fio(obra, 'fita-arame', s.x, y + h, s.z, s.x2, y2 + h, s.z2);
      }
      if (!caida) obra.ids.push(Colisao.inserirCaixa({ x: mx, z: mz, lx: L / 2, lz: 0.05, y: Math.min(y, y2) - 0.5, altura: 1.55 + Math.abs(y2 - y), rumo: rumo, tipo: 'arame' }));
      return;
    }
    if (s.tipo === 'madeira') {
      var cai = s.t < 0.06;
      if (cai) return; // tábua que já foi lenha
      mb.makeRotationX((s.u - 0.5) * 0.14); mp.set(s.x, y - 0.05, s.z); mq.setFromAxisAngle(EY, rumo); me.set(L / 2, 1, 1); mt.compose(mp, mq, me);
      var inc = (y2 - y) / 2; mt.elements[1] += inc; // acompanha a ladeira sem entortar os paus
      mt.multiply(mb);
      porMatriz(obra, 0, Malhas.peca('cerca', 'madeira', { variacao: s.t > 0.86 ? 1 : 0 }), mt, { tom: 0.86 + s.u * 0.2, pe: my - 0.2, leve: cercaLonge() });
      obra.ids.push(Colisao.inserirCaixa({ x: mx, z: mz, lx: L / 2, lz: 0.08, y: Math.min(y, y2) - 0.5, altura: 1.6 + Math.abs(y2 - y), rumo: rumo, tipo: 'madeira' }));
      return;
    }
    if (s.tipo === 'muro') { // muro baixo de reboco, com pingadeira; um trecho ou outro caiu
      var alt = s.t < 0.1 ? 0.35 : 1.15, yb = Math.min(y, y2) - 0.5;
      var fm = s.t < 0.1 ? 1 : [0, 2, 0, 3][Math.floor(s.u * 3.99)]; por(obra, 0, geometria('muro', fm), mx, my, mz, rumo, L / 4, 1, 1, { tom: 0.92 + s.u * 0.12, pe: my - 0.15, leve: leveDe('muro', fm) });
      obra.ids.push(Colisao.inserirCaixa({ x: mx, z: mz, lx: L / 2, lz: 0.1, y: yb, altura: my - yb + alt, rumo: rumo, tipo: 'parede' }));
      return;
    }
    if (s.tipo === 'tubo') { // o tubo da CMC: cada lance de 6 m deita na ladeira; passa-se por cima
      mb.makeRotationZ(Math.atan2(y2 - y, L)); mp.set(mx, my, mz); mq.setFromAxisAngle(EY, rumo); me.set(L / 6 * Math.sqrt(1 + (y2 - y) * (y2 - y) / (L * L)), 1, 1); mt.makeRotationFromQuaternion(mq).setPosition(mp); mt.multiply(mb).scale(me);
      var pintado = s.t < 0.3 ? 1 : 0; porMatriz(obra, 0, geometria('tubo-da-serra', pintado), mt, { tom: 0.96 + s.u * 0.08, pe: my - 0.1, leve: leveDe('tubo-da-serra', pintado) });
      obra.ids.push(Colisao.inserirCaixa({ x: mx, z: mz, lx: L / 2, lz: 0.28, y: Math.min(y, y2) - 0.6, altura: 1.3 + Math.abs(y2 - y) * 0.5, rumo: rumo, tipo: 'metal' }));
      return;
    }
    if (s.tipo === 'tela') { // alambrado de 2,4 m: aqui só o poste e o corpo; a malha de arame está na textura de Letreiros
      por(obra, 0, geometria('poste-tela'), s.x, y, s.z, rumo + Math.PI, 1, 1, 1, { pe: y - 0.2, leve: leveDe('poste-tela', 0) }); if (s.fim) por(obra, 0, geometria('poste-tela'), s.x2, y2, s.z2, rumo + Math.PI, 1, 1, 1, { pe: y2 - 0.2, leve: leveDe('poste-tela', 0) });
      obra.ids.push(Colisao.inserirCaixa({ x: mx, z: mz, lx: L / 2, lz: 0.06, y: Math.min(y, y2) - 0.5, altura: 3.2 + Math.abs(y2 - y), rumo: rumo, tipo: 'arame', fura: true }));
      return;
    }
    if (s.tipo === 'muro-alto') { // muro de fábrica, 2,6 m; de vez em quando reboco caído, alto quebrado ou um lance no chão
      var f = formaDoMuro(s), g0 = Math.min(y, y2) - 0.6, e = L / 4;
      por(obra, 0, geometria('muro-alto', f), mx, my, mz, rumo, e, 1, 1, { tom: 0.93 + s.u * 0.1, pe: my - 0.15, leve: leveDe('muro-alto', f) });
      (f === 3 ? [[-2.13, -0.9, 0.95], [-0.9, 1.35, 0.3], [1.35, 2, 1.3]] : f === 2 ? [[-2.13, -0.7, 2.6], [-0.7, 0.9, 1.7], [0.9, 2, 2.6]] : [[-2.13, 2, 2.62]]).forEach(function (q) {
        var c = (q[0] + q[1]) / 2 * e; obra.ids.push(Colisao.inserirCaixa({ x: mx + c * dx / L, z: mz + c * dz / L, lx: (q[1] - q[0]) / 2 * e, lz: 0.11, y: g0, altura: my - g0 + q[2], rumo: rumo, tipo: 'parede' }));
      });
      return;
    }
    por(obra, 0, geometria('guard-rail'), mx, my - 0.02, mz, rumo, L / larguraDe('guard-rail'), 1, 1, { pe: my - 0.1 });
    obra.ids.push(Colisao.inserirCaixa({ x: mx, z: mz, lx: L / 2, lz: 0.14, y: my - 0.5, altura: 1.3, rumo: rumo, tipo: 'metal' }));
  }
  /** Lance do muro alto: 0 inteiro, 1 reboco caído, 2 alto quebrado, 3 no chão (passa-se por cima). */
  function formaDoMuro(s) { return s.t < 0.05 ? 3 : s.t < 0.13 ? 2 : s.t < 0.34 ? 1 : 0; }
  function fio(obra, id, x, y, z, x2, y2, z2) {
    var dx = x2 - x, dy = y2 - y, dz = z2 - z, h = Math.sqrt(dx * dx + dz * dz) || 1e-6;
    mb.set(dx, 0, -dz / h, x, dy, 1, 0, y, dz, 0, dx / h, z, 0, 0, 0, 1);
    porMatriz(obra, 0, geometria(id), mb, null);
  }
  function porPoste(obra, p) {
    var y = Mundo.altura(p.x, p.z);
    bloco(obra, p.x, p.z, 0, 'poste');
    if (p.conc) { // cidade e distrito: concreto no prumo, com a luminária para o lado da rua e os cabos baixos
      mp.set(p.x, y - 0.3, p.z); mq.setFromAxisAngle(EY, p.rumo + Math.PI / 2 * p.lado); me.set(1, 1, 1); mt.compose(mp, mq, me); mb.makeRotationZ(p.torto * 0.3); mt.multiply(mb);
      porMatriz(obra, 0, geometria('poste-concreto', p.v), mt, { pe: y - 0.2, leve: leveDe('poste-concreto', p.v) });
      obra.ids.push(Colisao.inserirCirculo(p.x, p.z, 0.19, y - 1, 9, 'concreto'));
      if (p.prox && p.prox.conc) { var yb = Mundo.altura(p.prox.x, p.prox.z), u0 = p.x, w0 = y + 5.45, v0 = p.z; for (var j = 1; j <= 4; j++) { var h = j / 4, u1 = p.x + (p.prox.x - p.x) * h, v1 = p.z + (p.prox.z - p.z) * h, w1 = (y + 5.45) * (1 - h) + (yb + 5.45) * h - 4 * h * (1 - h) * 0.55; fio(obra, 'fita-cabo', u0, w0, v0, u1, w1, v1); u0 = u1; w0 = w1; v0 = v1; } }
      ligar(obra, p, y); return;
    }
    mp.set(p.x, y - 0.3, p.z); mq.setFromAxisAngle(EY, p.rumo); me.set(1, 1, 1); mt.compose(mp, mq, me);
    mb.makeRotationZ(p.torto); mt.multiply(mb); mb.makeRotationX(p.torto2); mt.multiply(mb);
    porMatriz(obra, 0, geometria('poste-rural'), mt, { pe: y - 0.2 });
    obra.ids.push(Colisao.inserirCirculo(p.x, p.z, 0.16, y - 1, 8.5, 'madeira'));
    ligar(obra, p, y);
  }
  function ligar(obra, p, y) { // os dois fios de cima até o próximo poste
    if (!p.prox) return;
    var q = p.prox, yq = Mundo.altura(q.x, q.z), cx = Math.cos(p.rumo), cz = -Math.sin(p.rumo), qx = Math.cos(q.rumo), qz = -Math.sin(q.rumo), i, k, N = 5;
    for (i = -1; i <= 1; i += 2) {
      if (p.partido && i > 0) { fio(obra, 'fita-cabo', p.x + cx * 0.8, y + 6.9, p.z + cz * 0.8, p.x + cx * 0.9 + (q.x - p.x) * 0.05, y + 0.4, p.z + cz * 0.9 + (q.z - p.z) * 0.05); continue; } // cabo rompido, pendurado
      var x0 = p.x + cx * i * 0.8 - (p.conc ? 0 : p.torto * 7), y0 = y + 7.05, z0 = p.z + cz * i * 0.8;
      for (k = 1; k <= N; k++) {
        var t = k / N, bar = 4 * t * (1 - t) * 0.95, x1 = (p.x + cx * i * 0.8) * (1 - t) + (q.x + qx * i * 0.8) * t, z1 = (p.z + cz * i * 0.8) * (1 - t) + (q.z + qz * i * 0.8) * t, y1 = (y + 7.05) * (1 - t) + (yq + 7.05) * t - bar;
        fio(obra, 'fita-cabo', x0, y0, z0, x1, y1, z1); x0 = x1; y0 = y1; z0 = z1;
      }
    }
  }

  var SEM_SOMBRA = { 'h-de-cal': 1, biruta: 1, 'bone-na-cerca': 1, concertina: 1, 'batente-portao': 1, 'tampa-poco': 1, placa: 1, papeis: 1, roupas: 1, fita: 1, varal: 1, orelhao: 1, brinquedo: 1, 'placa-esquina': 1, 'placa-pare': 1, semaforo: 1, 'poste-concreto': 1, esteira: 1, 'guindaste-ima': 1, 'torre-luz': 1, 'grade-isolamento': 1, 'portao-correr': 1, outdoor: 1, 'placa-cidade': 1, 'placa-distrito': 1 };
  /** Sombras de contato do pedaço, para Estradas pintar no chão: { x, z, hx, hz, rumo, forca }. */
  function sombras(cx, cz) {
    distribuir();
    var l = C.porPedaco.get(chave(cx, cz)), r = [], i;
    if (l) for (i = 0; i < l.objetos.length; i++) {
      var o = l.objetos[i], b = geometria(o.id, o.v).boundingBox, e = o.escala, mx = (b.min.x + b.max.x) / 2 * e, mz = (b.min.z + b.max.z) / 2 * e, c = Math.cos(o.rumo), s = Math.sin(o.rumo);
      if (SEM_SOMBRA[o.id]) continue;
      r.push({ x: o.x + mx * c + mz * s, z: o.z - mx * s + mz * c, hx: (b.max.x - b.min.x) / 2 * e + 0.45, hz: (b.max.z - b.min.z) / 2 * e + 0.45, rumo: o.rumo, forca: o.id === 'caixa-dagua' ? 0.5 : 0.95 });
    }
    if (typeof Construcoes !== 'undefined' && Construcoes.sombras) Construcoes.sombras(cx, cz, r);
    return r;
  }

  function aoGerar(cx, cz, grupo) {
    distribuir();
    var obra = novaObra(cx, cz, grupo), l = C.porPedaco.get(chave(cx, cz)), i;
    if (l) for (i = 0; i < l.fns.length; i += 16) obra.passos.push(lote(l.fns, i));
    for (i = 0; i < fornecedores.length; i++) fornecedores[i](cx, cz, obra);
    var G = []; for (i = 0; i < tardios.length; i++) G = G.concat(tardios[i](cx, cz));
    if (!obra.passos.length && !G.length) return;
    C.obras.push(obra); obra.vulto = porVulto(cx, cz, grupo); if (!obra.passos.length) obra.pronta = true;
    for (i = 0; i < G.length; i++) { var u = novaObra(cx, cz, grupo); u.grupoUrbano = G[i]; u.casca = G[i].casca; fechar(u); C.tardias.push(u); if (!u.casca && longeDe(u) < TARDE * 0.8) { acordar(u); andar(u, 1e15); abrirCaixas(u); } }
    if (obra.pronta) return;
    // longe do jogador (a borda do mundo carregado, além da neblina) a obra pode esperar na fila;
    // perto (carregamento, retomada, teleporte) tem de estar de pé já
    var p = Jogador.pos, dx = Math.max(0, Math.abs(p.x - (cx + 0.5) * TAM) - TAM / 2), dz = Math.max(0, Math.abs(p.z - (cz + 0.5) * TAM) - TAM / 2);
    if (dx * dx + dz * dz < PERTO * PERTO * 0.36) andar(obra, 1e15); else C.fila.push(obra);
  }
  // ── prédios da cidade: dormem (só a fachada e uma caixa de colisão) até o jogador chegar perto ─
  function longeDe(u) { var g = u.grupoUrbano, dx = Jogador.pos.x - g.x, dz = Jogador.pos.z - g.z; return Math.sqrt(dx * dx + dz * dz) - g.r; }
  function fechar(u) { u.caixas = u.grupoUrbano.l.map(Construcoes.fecharCaixa); }
  function abrirCaixas(u) { for (var i = 0; i < u.caixas.length; i++) Colisao.remover(u.caixas[i]); u.caixas.length = 0; }
  function acordar(u) { u.passos = Construcoes.passosDe(u.grupoUrbano); u.acordada = true; C.obras.push(u); }
  function dormir(u) {
    fechar(u); soltar(u);
    u.itens = [[], [], []]; u.conta = [0, 0, 0]; u.blocos = []; u.trocas = []; u.passosEnvio = []; u.recips = []; u.etapa = u.item = u.vert = u.sub = 0; u.dados = u.fora = u.dentro = null; u.pronta = u.acordada = false; u.passos = []; u.portas = u.predio = undefined;
    cobrirFachadas(u);
  }
  // Desmonta o que a obra pôs no mundo.
  function soltar(o) {
    if (o.fora) { o.grupo.remove(o.fora); o.fora.geometry.dispose(); }
    if (o.dentro) { o.grupo.remove(o.dentro); o.dentro.geometry.dispose(); }
    for (var k = 0; k < o.ids.length; k++) Colisao.remover(o.ids[k]);
    tirarRecipientes(o); if (o.aoSair) o.aoSair(o);
    var f = C.fila.indexOf(o); if (f >= 0) C.fila.splice(f, 1);
    o.ids.length = 0; f = C.obras.indexOf(o); if (f >= 0) C.obras.splice(f, 1); f = C.sujas.indexOf(o); if (f >= 0) C.sujas.splice(f, 1);
  }
  function rondar() { // 5 vezes por segundo: um acorda, os distantes dormem
    var melhor = null, md = TARDE, i;
    for (i = 0; i < C.tardias.length; i++) {
      var u = C.tardias[i]; if (u.casca) continue;
      var d = longeDe(u);
      if (u.acordada) { if (d > SOLTA) dormir(u); } else if (d < md) { md = d; melhor = u; }
    }
    if (melhor && C.fila.length < 3) { acordar(melhor); if (md < 25) C.fila.unshift(melhor); else C.fila.push(melhor); }
  }

  // O pedaço pinta no chão a sombra das malhas que encontra ao nascer, mas a obra pode ainda estar na
  // fila. O vulto é uma malha invisível, pronta na hora: volumes simples dos prédios e as formas leves
  // dos objetos.
  function porVulto(cx, cz, grupo) {
    var l = C.porPedaco.get(chave(cx, cz)), L = [], total = 0, i, k;
    function mais(g, x, y, z, rumo, ex, ey, ez) { L.push([g, x, y, z, Math.cos(rumo), Math.sin(rumo), ex, ey, ez]); total += g.attributes.position.count; }
    if (l) for (i = 0; i < l.objetos.length; i++) { var o = l.objetos[i]; if (o.id !== 'papeis' && o.id !== 'roupas' && o.id !== 'arvore') mais(leveDe(o.id, o.v), o.x, Mundo.altura(o.x, o.z), o.z, o.rumo, o.escala, o.escala, o.escala); }
    if (l) for (i = 0; i < l.fns.length; i += 2) if (l.fns[i] === porPoste) { var p = l.fns[i + 1]; if (p.conc) mais(leveDe('poste-concreto', p.v), p.x, Mundo.altura(p.x, p.z), p.z, p.rumo + Math.PI / 2 * p.lado, 1, 1, 1); else mais(leve(geometria('poste-rural')), p.x, Mundo.altura(p.x, p.z), p.z, p.rumo, 1, 1, 1); }
    if (typeof Construcoes !== 'undefined') Construcoes.vultos(cx, cz, mais);
    if (!total) return null;
    var P = new Float32Array(total * 3), n = 0;
    for (i = 0; i < L.length; i++) { var t = L[i], a = t[0].attributes.position.array; for (k = 0; k < a.length; k += 3) { var x = a[k] * t[6], z = a[k + 2] * t[8]; P[n++] = t[1] + x * t[4] + z * t[5]; P[n++] = t[2] + a[k + 1] * t[7]; P[n++] = t[3] - x * t[5] + z * t[4]; } }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    var m = new THREE.Mesh(g, Malhas.material('cenario')); // nunca é desenhada: só os vértices interessam
    m.name = 'vulto'; m.visible = false; m.matrixAutoUpdate = false; grupo.add(m);
    return m;
  }
  function lote(fns, i) { return function (obra) { for (var k = i; k < i + 16 && k < fns.length; k += 2) fns[k](obra, fns[k + 1]); }; }
  function aoDescartar(cx, cz, grupo) {
    for (var i = C.obras.length - 1; i >= 0; i--) {
      var o = C.obras[i];
      if (o.cx !== cx || o.cz !== cz) continue;
      if (o.vulto) { grupo.remove(o.vulto); o.vulto.geometry.dispose(); }
      soltar(o); o.morta = true;
    }
    for (i = C.tardias.length - 1; i >= 0; i--) { var u = C.tardias[i]; if (u.cx !== cx || u.cz !== cz) continue; abrirCaixas(u); C.tardias.splice(i, 1); if (!u.casca) for (var j = 0; j < u.grupoUrbano.l.length; j++) Fachadas.cobrir(u.grupoUrbano.l[j], true); }
  }
  Pedacos.aoGerar(aoGerar);
  Pedacos.aoDescartar(aoDescartar);

  // O forno da carga: cada móvel, carro e tipo de prédio é uma tarefa curta, e a página responde entre uma e outra.
  // Sem isto tudo nascia dentro do primeiro pedaço do mapa, numa fatia só de mais de um segundo no celular.
  Sistemas.registrar({
    nome: 'forno', ordem: 79,
    aquece: function () {
      var L = [], vistos = Object.create(null), m = Estradas.mapa();
      m.objetos.forEach(function (o) { var k = o[0] + '|' + (o[5] || 0); if (!vistos[k]) { vistos[k] = 1; L.push(function () { geometria(o[0], o[5] || 0); }, function () { leveDe(o[0], o[5] || 0); }); } });
      formasDeLinha().forEach(function (f) { L.push(function () { geometria(f[0], f[1]); }, function () { leveDe(f[0], f[1]); }); });
      if (typeof Construcoes !== 'undefined') { Construcoes.aquecer(L); C.assado = true; }
      if (Estradas.pintar) L.push(Estradas.pintar);
      return L;
    },
  });
  Sistemas.registrar({
    nome: 'cenario', ordem: 45,
    novaPartida: limparMarcas,
    carregar: limparMarcas, // quem guarda o que foi vasculhado é o Saque, que marca de novo depois
    atualizar: function (dt) {
      var orc = C.fila.length ? Folga.pedir('casas', ORC_MS) : 0;
      if (orc) {
        var t0 = agora();
        if (andar(C.fila[0], t0 + orc)) { var feita = C.fila.shift(); if (feita.caixas) abrirCaixas(feita); }
        C.pior = Math.max(C.pior, agora() - t0); Folga.gastar();
      }
      if (C.sujas.length) { // alguém vasculhou: um índice por quadro
        var ob = C.sujas.shift(), t1 = agora();
        if (ob.pronta) { if (ob.fora) indexar(ob, ob.fora, false); if (ob.dentro) indexar(ob, ob.dentro, true); }
        C.trocaPior = Math.max(C.trocaPior, agora() - t1);
      }
      C.relogio -= dt;
      if (C.relogio > 0) return;
      C.relogio = 0.2; rondar();
      var q = Palco.info().qualidade; C.some = SOME[q] || SOME.baixa; C.detalhe = (DETALHE[q] || 12) * C.aperto; C.verDentro = (VE_DENTRO[q] || 5) * C.aperto;
      var J = Jogador.pos;
      if (typeof Construcoes !== 'undefined' && Construcoes.dentro(J.x, J.y, J.z)) C.detalhe *= q === 'baixa' ? 0.2 : 0.55; // de dentro de casa, só se vê a vizinhança pelas janelas
      var tt = (TETO[q] || 17000) * (C.tardias.length ? 1.2 : 1); // na cidade há prédio e carro para todo lado, e a câmera só vê um quarto disso // a conta é feita antes de mexer em qualquer índice
      if (quanto(1) > tt) { while (C.aperto > 0.4 && quanto(1) > tt) { C.aperto *= 0.88; C.detalhe *= 0.88; C.verDentro *= 0.88; } }
      else if (C.aperto < 1 && quanto(1.06) < tt * 0.85) { C.aperto = Math.min(1, C.aperto * 1.06); }
      for (var i = 0; i < C.obras.length; i++) {
        var o = C.obras[i];
        if (o.fora) o.fora.userData.semSombra = false; // o pedaço já nasceu: a sombra em tempo real do Palco volta a valer
        mostrar(o);
      }
    },
    descartar: function () { leves.clear(); C.leves = Object.create(null); for (var k in C.proprias) C.proprias[k].dispose(); C.proprias = Object.create(null); }, // as leves nunca foram à GPU
  });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.cenario = {
    resumo: function () { var r = { obras: C.obras.length, fila: C.fila.length, formas: 0, malhas: 0, fora: 0, dentro: 0, pesos: {} }; C.obras.forEach(function (o) { o.blocos.forEach(function (b) { if (!b.ini || !b.fim) return; var k = b.r ? 'predio' : b.que || '?', w = r.pesos[k] || (r.pesos[k] = [0, 0, 0]); w[0]++; w[1] += (b.fim[0] - b.ini[0]) / 3; w[2] += (b.fim[2] - b.ini[2]) / 3; }); }); C.obras.forEach(function (o) { r.formas += o.ids.length; [o.fora, o.dentro].forEach(function (m, i) { if (!m) return; r.malhas++; r[i ? 'dentro' : 'fora'] += m.geometry.drawRange.count / 3; }); }); return r; },
    // liga e desliga tudo o que é deste conjunto, para medir quanto custa
    mostrar: function (v) { Palco.cena.traverse(function (o) { if (o.name === 'cenario' || o.name === 'interior' || o.name === 'estrada' || o.name === 'portas') o.scale.setScalar(v ? 1 : 0), o.layers.set(v ? 0 : 5); }); },
    pesos: function () { var r = {}, i, l = Malhas.objetos; for (i = 0; i < l.length; i++) r[l[i]] = [Malhas.triangulos(Malhas.objeto(l[i], 0)), Malhas.triangulos(leve(Malhas.objeto(l[i], 0)))]; l = Malhas.pecas; for (i = 0; i < l.length; i++) r['p:' + l[i]] = [Malhas.triangulos(Malhas.peca(l[i], 'alvenaria')), Malhas.triangulos(leve(Malhas.peca(l[i], 'alvenaria')))]; l = Malhas.veiculos; for (i = 0; i < l.length; i++) r['v:' + l[i]] = [Malhas.triangulos(geometria(l[i], 0)), Malhas.triangulos(leve(geometria(l[i], 0)))]; return r; },
    urbanas: function () { distribuir(); return C.urbanas.slice(); },
    postes: function () { return C.postes.map(function (p) { return [p.x, p.z, p.conc]; }); },
    sombra: function (x, z) { return Pedacos.sombraEm ? Pedacos.sombraEm(x, z) : null; },
    tempos: function () { var r = [C.aquecer, C.aquecer2, C.pior, C.trocaPior]; C.pior = C.trocaPior = 0; return r; },
    leves: function () { var r = {}; for (var k in C.leves) r[k] = Malhas.triangulos(C.leves[k]); return r; },
    aperto: function () { return C.aperto; }, forcar: function (v) { C.forca = v || null; C.obras.forEach(mostrar); }, terminar: function () { while (C.fila.length) { var o = C.fila.shift(); andar(o, 1e15); if (o.caixas) abrirCaixas(o); } },
  };

  // As formas de 77-malhas-urbanas.js: medidas, e uma de prova posta em qualquer ponto do mapa só com a colisão.
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.urbanas = (function () {
    var prova = null;
    function caixa(g) { g.computeBoundingBox(); var b = g.boundingBox; return [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].map(function (n) { return Math.round(n * 100) / 100; }); }
    function sao(g) { for (var n in g.attributes) { var a = g.attributes[n].array; for (var i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return false; } return true; }
    function tirar() { if (prova) { prova.ids.forEach(function (i) { Colisao.remover(i); }); tirarRecipientes(prova); } prova = null; }
    return {
      formas: function () { var r = []; Malhas.urbanas.forEach(function (d) { for (var v = 0; v < d[1]; v++) { var P = Malhas.partesDoCarro(d[0], v), g = P ? P.tudo : Malhas.objeto(d[0], v), l = leveDe(d[0], v); r.push({ id: d[0], v: v, tris: Malhas.triangulos(g), leve: Malhas.triangulos(l), cx: caixa(g), lx: caixa(l), ok: sao(g) && sao(l) }); } }); return r; },
      por: function (id, v, x, z, rumo) { tirar(); prova = novaObra(0, 0, null); porObjeto(prova, { id: id, v: v, x: x, z: z, rumo: rumo || 0, escala: 1 }); }, tirar: tirar,
      chao: function (x, z) { return Mundo.altura(x, z); },
      usos: function () { var r = {}; Construcoes.predios().forEach(function (p) { if (p.urbano && (p.A.letreiro || p.A.letreiroEm)) r[(p.F && p.F.nome) || p.uso || ''] = 1; }); return Object.keys(r); },
    };
  })();

  /** O prédio já está de pé (parede, porta e móvel), e não só a fachada ou a caixa que o fecha? */
  function montado(p) {
    var i, o, cx = Math.floor(p.x / TAM), cz = Math.floor(p.z / TAM);
    if (p.urbano) { for (i = 0; i < C.tardias.length; i++) { o = C.tardias[i]; if (o.cx === cx && o.cz === cz && o.grupoUrbano.l.indexOf(p) >= 0) return o.pronta && !o.caixas.length; } return false; }
    for (i = 0; i < C.obras.length; i++) { o = C.obras[i]; if (o.cx === cx && o.cz === cz && !o.grupoUrbano) return o.pronta; } return false;
  }
  /** Árvores marcadas no mapa dentro do pedaço. Quem desenha é Pedacos, no lote das outras árvores; a colisão é daqui. */
  function arvores(cx, cz) {
    distribuir();
    var l = C.porPedaco.get(chave(cx, cz)), r = null;
    if (l) for (var i = 0; i < l.objetos.length; i++) if (l.objetos[i].id === 'arvore') (r || (r = [])).push(l.objetos[i]);
    return r;
  }

  return {
    arvores: arvores, formaDoMuro: formaDoMuro, get urbanas() { distribuir(); return C.urbanas; }, // lances de tela e de muro alto, para Letreiros
    fornecer: function (fn) { fornecedores.push(fn); }, fornecerTarde: function (fn) { tardios.push(fn); }, bloco: bloco, por: por, porMatriz: porMatriz, recipiente: recipiente, marcar: marcar, segurar: segurar, assentando: function (obra) { return C.sujas.indexOf(obra) >= 0; }, aberto: function (id) { return !!C.abertos[id]; }, cheia: cheia, cerca: porCerca, montado: montado, desistir: tirarRecipientes, get recipientes() { return C.recips; }, leve: leve, geometria: geometria, sombras: sombras,
    get obras() { return C.obras.length; }, get pendentes() { return C.fila.length; },
  };
})();
