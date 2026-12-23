// Base: o que o jogador constrói num dos 4 terrenos do mapa. Regras em plano/30-sistemas.md §9, botões em
// plano/40-controles-e-telas.md §1.4 e §2.3, contrato em plano/50-arquitetura.md §4.3.1.
//
//   - a grade é do terreno: célula de 2 m, andar de 3 m; a fundação ergue meio metro e o resto sobe junto (`h`);
//   - `giro` 0..3 = quartos de volta (rumo = giro · 90°). Peça de aresta fica no lado −Z local da célula, com a
//     frente (+Z local) para dentro dela; peça de 2 células ocupa a célula e a seguinte em +Z local;
//   - x, y, z da peça = meio do que ela ocupa, no piso; estrutura olha para +Z local;
//   - desenho: UMA malha para o terreno mais perto, com os três níveis de detalhe de cada peça
//     e um índice que escolhe, da mais perto para a mais longe, até o teto de triângulos da qualidade.
var Base = (function () {
  var CEL = 2, ALT = 3, FUND = 0.5, MAX = 400, ANDARES = 3, ALCANCE = 4.4;
  var ORDEM = 66;
  // frente (+Z local) e lado (+X local) de cada giro, em células
  var FX = [0, 1, 0, -1], FZ = [1, 0, -1, 0], LX = [1, 0, -1, 0], LZ = [0, -1, 0, 1];
  var CO = [1, 0, -1, 0], SE = [0, 1, 0, -1];                 // cosseno e seno exatos do rumo

  var T = {
    'pt-BR': {
      construir: 'Construir', obra: 'Obra · {l} · {n} / {m} peças', abrir: 'ABRIR', fechar: 'FECHAR', subir: 'SUBIR', descer: 'DESCER', sair: 'Sair', melhorar: 'Melhorar',
      ferr: { colocar: 'Colocar', consertar: 'Consertar', desmontar: 'Desmontar' }, girar: 'Girar', fazendo: { colocar: 'Construindo', consertar: 'Consertando', desmontar: 'Desmontando' },
      lotes: { 'lote-sitio': 'Sítio', 'lote-campo': 'Campo da Vila', 'lote-estacionamento': 'Estacionamento', 'lote-patio': 'Pátio de cargas' },
      grupos: { estrutura: 'Estrutura', aberturas: 'Aberturas', telhado: 'Telhado', defesa: 'Defesa', funcional: 'Funcional' }, da: 'dá para {n}', naoDa: 'falta material', vida: 'vida {a} de {b}', volta: 'Volta: {x}', nada: 'Mire numa peça', inteira: 'Peça inteira',
      confirma: 'Toque de novo para desmontar', semSaida: 'Não há piso lá em cima', saiu: 'Você saiu do terreno', caiu: 'Sem apoio: {n} peças caíram', caiu1: 'Sem apoio: a peça caiu', fechar2: 'Fechar',
      m: { fora: 'Fora do terreno', limite: 'Limite de peças do terreno', 'limite-tipo': 'Já há o máximo destas', altura: 'Não vai nessa altura', ocupada: 'Já há uma peça aqui', apoio: 'Precisa de apoio', vao: 'Precisa de um vão de porta', teto: 'Deixe aberto em cima', escada: 'A escada passa aqui',
        telhado: 'Precisa de telhado em cima', 'ceu-aberto': 'Precisa de céu aberto', bancada: 'Precisa de uma bancada', jogador: 'Você está no caminho', afogado: 'Há alguém aí', cenario: 'Há algo no caminho', perseguido: 'Eles estão perto demais', material: 'Falta material', martelo: 'Precisa do martelo' },
    },
    en: {
      construir: 'Build', obra: 'Building · {l} · {n} / {m} pieces', abrir: 'OPEN', fechar: 'CLOSE', subir: 'CLIMB', descer: 'GO DOWN', sair: 'Leave', melhorar: 'Upgrade',
      ferr: { colocar: 'Place', consertar: 'Repair', desmontar: 'Take down' }, girar: 'Turn', fazendo: { colocar: 'Building', consertar: 'Repairing', desmontar: 'Taking down' },
      lotes: { 'lote-sitio': 'Farm', 'lote-campo': 'Vila field', 'lote-estacionamento': 'Parking lot', 'lote-patio': 'Cargo yard' },
      grupos: { estrutura: 'Structure', aberturas: 'Openings', telhado: 'Roof', defesa: 'Defense', funcional: 'Functional' }, da: 'enough for {n}', naoDa: 'not enough', vida: '{a} of {b} life', volta: 'You get: {x}', nada: 'Aim at a piece', inteira: 'Nothing to repair',
      confirma: 'Tap again to take it down', semSaida: 'No floor up there', saiu: 'You left the lot', caiu: 'No support: {n} pieces fell', caiu1: 'No support: the piece fell', fechar2: 'Close',
      m: { fora: 'Outside the lot', limite: 'Piece limit reached', 'limite-tipo': 'You have the most allowed', altura: 'Not at this height', ocupada: 'There is a piece here', apoio: 'Needs support', vao: 'Needs a doorway', teto: 'Leave it open above', escada: 'The stairs go through here',
        telhado: 'Needs a roof above', 'ceu-aberto': 'Needs open sky', bancada: 'Needs a workbench', jogador: 'You are in the way', afogado: 'Someone is there', cenario: 'Something is in the way', perseguido: 'They are too close', material: 'Not enough material', martelo: 'Needs the hammer' },
    },
    es: {
      construir: 'Construir', obra: 'Obra · {l} · {n} / {m} piezas', abrir: 'ABRIR', fechar: 'CERRAR', subir: 'SUBIR', descer: 'BAJAR', sair: 'Salir', melhorar: 'Mejorar',
      ferr: { colocar: 'Colocar', consertar: 'Reparar', desmontar: 'Desmontar' }, girar: 'Girar', fazendo: { colocar: 'Construyendo', consertar: 'Reparando', desmontar: 'Desmontando' },
      lotes: { 'lote-sitio': 'Finca', 'lote-campo': 'Campo de la Vila', 'lote-estacionamento': 'Aparcamiento', 'lote-patio': 'Patio de cargas' },
      grupos: { estrutura: 'Estructura', aberturas: 'Aberturas', telhado: 'Techo', defesa: 'Defensa', funcional: 'Funcional' }, da: 'alcanza para {n}', naoDa: 'falta material', vida: 'vida {a} de {b}', volta: 'Vuelve: {x}', nada: 'Apunta a una pieza', inteira: 'Pieza entera',
      confirma: 'Toca otra vez para desmontar', semSaida: 'No hay piso arriba', saiu: 'Saliste del terreno', caiu: 'Sin apoyo: cayeron {n} piezas', caiu1: 'Sin apoyo: la pieza cayó', fechar2: 'Cerrar',
      m: { fora: 'Fuera del terreno', limite: 'Límite de piezas del terreno', 'limite-tipo': 'Ya tienes el máximo', altura: 'No va a esa altura', ocupada: 'Ya hay una pieza aquí', apoio: 'Necesita apoyo', vao: 'Necesita un hueco de puerta', teto: 'Deja abierto arriba', escada: 'La escalera pasa aquí',
        telhado: 'Necesita techo encima', 'ceu-aberto': 'Necesita cielo abierto', bancada: 'Necesita un banco de trabajo', jogador: 'Estás en el medio', afogado: 'Hay alguien ahí', cenario: 'Hay algo en el camino', perseguido: 'Están demasiado cerca', material: 'Falta material', martelo: 'Necesitas el martillo' },
    },
  };
  function tx(k) { var d = T[IDIOMA] || T['pt-BR']; return d[k]; }
  function com(s, a) { for (var k in a) s = s.replace('{' + k + '}', a[k]); return s; }

  // ── as peças, do jeito que este módulo usa ────────────────────────────────────────────────
  // familia = o id sem o material ('parede'); camada = o vetor do terreno em que ela mora; suporta = segura piso e telhado.
  var SUPORTA = { parede: 1, janela: 1, vao: 1, portao: 1 }, BAIXAS = { 'meia-parede': 1, cerca: 1 };
  var FICHAS = Object.create(null), LISTA = [], tabela = false;
  function ficha(id) { return FICHAS[id] || null; }
  function lerTabela() {
    if (tabela || typeof Dados === 'undefined') return tabela;
    var L = Dados.lista('pecas');
    if (!L || !L.length) return false;
    for (var i = 0; i < L.length; i++) {
      var D = L[i], fam = D.id.replace(/-(de-(madeira|metal|tijolo|concreto|arame)|farpada|de-garagem)$/, ''), e = D.encaixe;
      if (D.id === 'escada-de-mao') fam = 'escada-de-mao';
      LISTA.push(FICHAS[D.id] = {
        D: D, id: D.id, i: i, fam: fam, vida: D.vida, custo: D.custo, limite: Number.isFinite(D.limite) ? D.limite : 0, pede: D.pede || [], b: D.bloqueia, estrutura: D.classe === 'estrutura',
        aresta: e === 'aresta' || e === '2-arestas' || e === 'vao', dois: e === '2-arestas' || e === '2-celulas', suporta: !!SUPORTA[fam],
        camada: e === 'vao' ? 'folha' : fam === 'escada-de-mao' ? 'mao' : fam === 'barricada' ? 'extra' : e === 'aresta' || e === '2-arestas' ? 'corpo' : fam === 'fundacao' ? 'fund' : fam === 'piso' || fam === 'telhado' ? 'laje' : 'meio',
        som: D.material === 'metal' || D.material === 'arame' ? 'metal' : D.material === 'tijolo' ? 'parede' : 'madeira', caixas: null, malhas: {},
      });
    }
    return (tabela = true);
  }

  // ── geometria e caixas ───────────────────────────────────────────────────────────────────
  // O desenho das peças é do 57 (`Malhas.pecaDeBase`, três níveis de detalhe). O que ele não conhecer aparece como as próprias caixas.
  // [x0, y0, z0, x1, y1, z1, marca]: marca 1 = só barra o corpo (vão de janela); 2 = não barra ninguém (só se escolhe com o retículo)
  var COR = { madeira: 0x7d654a, metal: 0x7a8284, tijolo: 0x8d8a80, arame: 0x5a5f60 };
  var CAIXAS = {
    fundacao: [[0, -0.3, 0, 2, 0.49, 2]], piso: [[0, -0.1, 0, 2, -0.01, 2]], telhado: [[0, -0.1, 0, 2, 0.6, 2]], rampa: [[0, 0, 0, 2, 0.49, 2]], escada: [[0.15, 0, 0, 1.85, 3, 4]],
    parede: [[0, 0, -0.1, 2, 3, 0.1]], 'meia-parede': [[0, 0, -0.1, 2, 1.5, 0.1]], cerca: [[0, 0, -0.08, 2, 1.5, 0.08]], barricada: [[0.02, 0, -0.06, 1.98, 1.95, 0.14]],
    janela: [[0, 0, -0.1, 2, 1, 0.1], [0, 1, -0.1, 0.5, 2.1, 0.1], [1.5, 1, -0.1, 2, 2.1, 0.1], [0, 2.1, -0.1, 2, 3, 0.1], [0.5, 1, -0.06, 1.5, 2.1, 0.06, 1]],
    vao: [[0, 0, -0.1, 0.55, 3, 0.1], [1.45, 0, -0.1, 2, 3, 0.1], [0.55, 2.1, -0.1, 1.45, 3, 0.1]], porta: [[0.55, 0, -0.04, 1.45, 2.1, 0.04]], portao: [[0, 0, -0.1, 4, 3, 0.1]],
    'escada-de-mao': [[0.65, 0, 0.1, 1.35, 3, 0.24, 2]], 'armadilha-de-espinhos': [[0.2, 0, 0.2, 1.8, 0.3, 1.8, 2]], 'cerca-de-arame': [[0, 0, -0.05, 2, 2.05, 0.05]],
  };
  var FOLHAS = { porta: { x: 0.55, y: 0, z: 0, eixo: 'y', abre: -1.75 }, portao: { x: 0.15, y: 2.55, z: 0, eixo: 'x', abre: 1.45 } };
  function gonzo(F) { return Malhas.FOLHAS && Malhas.FOLHAS[F.id] ? Malhas.FOLHAS[F.id] : FOLHAS[F.fam]; }
  function deCaixas(F, dx, dy) {
    var o = new Malhas.kit.Obra(), L = CAIXAS[F.id] || CAIXAS[F.fam] || [[0.35, 0, 0.4, 1.65, 0.9, F.dois ? 3.6 : 1.6]], c = COR[F.D.material] || COR.madeira;
    for (var i = 0; i < L.length; i++) if (L[i][6] !== 1) Malhas.kit.cl(o, L[i][0] - dx, L[i][1] - dy, L[i][2], L[i][3] - dx, L[i][4] - dy + (F.fam === 'fundacao' ? 0.01 : 0), L[i][5], c);
    return Malhas.kit.geometria(o);
  }
  /** `folha`: só a parte que se move, com a dobradiça na origem. O portão vem sem ela (variação 9), que é posta por cima. */
  function daFabrica(F, v, n, folha) {
    var g = null, H = gonzo(F);
    if (typeof Malhas.pecaDeBase === 'function') g = folha ? Malhas.folhaDeBase(F.id, n) : Malhas.pecaDeBase(F.id, F.fam === 'portao' ? 9 : v, n);
    return g || Malhas.kit.guardar('66|' + F.id + (folha ? '|f' : ''), function () { return deCaixas(F, folha ? H.x : 0, folha ? H.y : 0); });
  }
  function variacaoDe(F, p, cx, cz, andar) {
    var v = p && F.estrutura && typeof Estruturas !== 'undefined' && Estruturas.variacao ? Estruturas.variacao(p) : 0;
    return v || (cx * 7 + cz * 13 + andar * 5) % (F.estrutura || !Malhas.variacoesDeBase ? 1 : Malhas.variacoesDeBase(F.id) || 1);
  }
  function caixasDe(F) {
    if (F.caixas) return F.caixas;
    var L = CAIXAS[F.id] || CAIXAS[F.fam], g, b, mx, mz;
    if (!L) { // estrutura: o tamanho é o do desenho; mais alta que um homem (holofote), só o pé barra
      g = daFabrica(F, 0, 0); g.computeBoundingBox(); b = g.boundingBox; mx = (b.min.x + b.max.x) / 2; mz = (b.min.z + b.max.z) / 2;
      L = [[b.min.x, 0, b.min.z, b.max.x, b.max.y, b.max.z, F.b.passo ? 0 : 2]];
      if (b.max.y > 1.7) L = [[Math.max(b.min.x, mx - 0.35), 0, Math.max(b.min.z, mz - 0.35), Math.min(b.max.x, mx + 0.35), b.max.y, Math.min(b.max.z, mz + 0.35), 0]];
    }
    return (F.caixas = L);
  }
  /**
   * A peça pronta para fundir: vértices sem repetição (x e z a partir do meio da célula), o índice de cada nível (0 perto, 2
   * longe) e quais vértices são da folha que gira.
   */
  function malhaDe(F, v) {
    if (F.malhas[v]) return F.malhas[v];
    var M = { p: [], n: [], c: [], mov: [], ind: [[], [], []], nv: 0, geo: null }, H = F.camada === 'folha' || F.fam === 'portao' ? gonzo(F) : null, k, vistos = new Map();
    for (k = 0; k < 3; k++) { if (F.camada !== 'folha') juntar(daFabrica(F, v, k), k, 0, 0, 0, 0); if (H) juntar(daFabrica(F, v, k, true), k, H.x, H.y, H.z, 1); }
    M.nv = M.p.length / 3; M.p = new Float32Array(M.p); M.n = new Float32Array(M.n); M.c = new Float32Array(M.c); M.mov = new Uint8Array(M.mov); for (k = 0; k < 3; k++) M.ind[k] = new Uint16Array(M.ind[k]);
    return (F.malhas[v] = M);

    function juntar(h, nivel, dx, dy, dz, mov) {
      var P = h.attributes.position.array, N = h.attributes.normal.array, C = h.attributes.color.array, n = P.length;
      for (var j = 0; j < n; j += 3) {
        var x = P[j] + dx, y = P[j + 1] + dy, z = P[j + 2] + dz, ch = Math.round(x * 500) + ',' + Math.round(y * 500) + ',' + Math.round(z * 500) + ',' + Math.round(N[j] * 9) + ',' + Math.round(N[j + 1] * 9) + ',' + Math.round(N[j + 2] * 9) + ',' + Math.round(C[j] * 400) + ',' + Math.round(C[j + 1] * 400) + ',' + Math.round(C[j + 2] * 400) + mov, id = vistos.get(ch);
        if (id === undefined) { id = M.p.length / 3; vistos.set(ch, id); M.p.push(x - 1, y, z - 1); M.n.push(N[j], N[j + 1], N[j + 2]); M.c.push(C[j], C[j + 1], C[j + 2]); M.mov.push(mov); }
        M.ind[nivel].push(id);
      }
    }
  }
  /** A peça inteira como geometria própria, girável em volta do meio da célula: o fantasma e a peça que cai. */
  function geoSolta(F, v) {
    var M = malhaDe(F, v), n = 0, i, g;
    if (M.geo) return M.geo;
    g = new THREE.BufferGeometry(); for (i = 0; i < M.ind[0].length; i++) if (M.ind[0][i] >= n) n = M.ind[0][i] + 1;            // o nível 0 entra primeiro: os vértices dele são os do começo
    g.setAttribute('position', new THREE.BufferAttribute(M.p.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(M.n.slice(0, n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(M.c.slice(0, n * 3), 3));
    g.setIndex(new THREE.BufferAttribute(M.ind[0], 1));
    return (M.geo = g);
  }

  // ── os terrenos ──────────────────────────────────────────────────────────────────────────
  // Vetores por célula (fund, laje, meio) e por aresta (corpo, folha, extra, mao), um trecho por andar. A mesma peça
  // aparece em todas as células ou arestas que ocupa. Aresta: primeiro as que correm em X (nx por fileira), depois as em Z.
  var CAMADAS = ['fund', 'laje', 'meio', 'corpo', 'folha', 'extra', 'mao'], lotes = null, serie = 0, ouvintes = [], cru = null, versao = 0;
  function montarLotes() {
    if (lotes) return lotes;
    var L = typeof Estradas !== 'undefined' ? Estradas.mapa().lotes || [] : [];
    lotes = [];                                             // a altura do chão pergunta por aqui de volta: a lista já existe
    lotes = L.map(function (o, i) {
      var r = o.ret, q = { i: i, id: o.id, x0: r[0], x1: r[1], z0: r[2], z1: r[3], y: 0, nx: Math.floor((r[1] - r[0]) / CEL), nz: Math.floor((r[3] - r[2]) / CEL), pecas: [], assentado: false };
      q.nC = q.nx * q.nz; q.nH = q.nx * (q.nz + 1); q.nE = q.nH + (q.nx + 1) * q.nz;
      limparVetores(q);
      return q;
    });
    return lotes;
  }
  function limparVetores(q) { for (var c = 0; c < 7; c++) { var n = (c < 3 ? q.nC : q.nE) * ANDARES, v = q[CAMADAS[c]] = new Array(n); for (var i = 0; i < n; i++) v[i] = null; } }
  /** O chão do terreno é plano; a altura só é lida quando alguém precisa (o relevo pode ainda não estar pronto). */
  function chaoDe(q) { if (!q.assentado) { q.y = Mundo.altura((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2); q.assentado = true; } return q.y; }
  function loteEm(x, z, folga) {
    var L = lotes || montarLotes(), f = folga || 0;
    for (var i = 0; i < L.length; i++) if (x > L[i].x0 - f && x < L[i].x1 + f && z > L[i].z0 - f && z < L[i].z1 + f) return i;
    return -1;
  }

  // O que a peça ocupa: índices (com o andar somado) em `oc`, células em `cc` (as vizinhas, no caso de aresta).
  var oc = [0, 0], nOc = 0, cc = [0, 0, 0, 0], nCc = 0;
  function dentroDoLote(q, cx, cz) { return cx >= 0 && cz >= 0 && cx < q.nx && cz < q.nz; }
  function aresta(q, cx, cz, g) { return g === 0 ? cz * q.nx + cx : g === 2 ? (cz + 1) * q.nx + cx : q.nH + cz * (q.nx + 1) + cx + (g === 3 ? 1 : 0); }
  function ocupar(F, q, cx, cz, andar, g) {
    nOc = nCc = 0;
    for (var i = 0; i < (F.dois ? 2 : 1); i++) {
      var x = cx + i * (F.aresta ? LX[g] : FX[g]), z = cz + i * (F.aresta ? LZ[g] : FZ[g]);
      if (!dentroDoLote(q, x, z)) return false;
      cc[nCc++] = z * q.nx + x;
      if (F.aresta) { oc[nOc++] = aresta(q, x, z, g) + andar * q.nE; if (dentroDoLote(q, x - FX[g], z - FZ[g])) cc[nCc++] = (z - FZ[g]) * q.nx + x - FX[g]; } else oc[nOc++] = z * q.nx + x + andar * q.nC;
    }
    return true;
  }
  function daCelula(q, c, g) { return aresta(q, c % q.nx, Math.floor(c / q.nx), g); }

  // ── apoio ────────────────────────────────────────────────────────────────────────────────
  // Devolve 0 ou 1 (a base é o chão ou a fundação, meio metro acima: `h`) ou −1 = sem apoio. Conta com o que `ocupar` deixou.
  // Piso e telhado: parede embaixo da própria célula, ou piso vizinho que esteja a menos de 2 células de uma.
  function apoio(F, q, andar) {
    var i, g, p, h = -1, c = F.camada, baixo = (andar - 1) * q.nE;
    if (c === 'fund' || F.fam === 'rampa') return 0;
    if (c === 'folha') { p = q.corpo[oc[0]]; return p && p.o.F.fam === 'vao' ? p.o.h : -1; }
    if (c === 'extra' || c === 'mao') { p = q.corpo[oc[0]]; if (p) return p.o.h; }
    if (andar === 0) {
      if (F.aresta) { for (i = 0; i < nCc; i++) if (q.fund[cc[i]]) return 1; return 0; }
      if (c === 'laje' && F.fam === 'telhado') return -1;
      for (i = 0; i < nCc; i++) { p = q.fund[cc[i]] ? 1 : 0; if (i && p !== h) return -1; h = p; }     // duas células, uma no alto e outra no chão: não assenta
      return h;
    }
    if (c === 'laje') {
      for (g = 0; g < 4; g++) { p = q.corpo[baixo + daCelula(q, cc[0], g)]; if (p && p.o.F.suporta && p.o.h > h) h = p.o.h; }
      F.dist = 0;
      if (h >= 0) return h;
      F.dist = 9;
      for (g = 0; g < 4; g++) {
        var x = cc[0] % q.nx + FX[g], z = Math.floor(cc[0] / q.nx) + FZ[g];
        p = dentroDoLote(q, x, z) ? q.laje[z * q.nx + x + andar * q.nC] : null;
        if (p && p.o.ap + 1 < F.dist && p.o.ap < 2) { F.dist = p.o.ap + 1; h = p.o.h; }
      }
      return h;
    }
    if (F.aresta) {
      for (i = 0; i < nOc; i++) {
        p = q.corpo[oc[i] - q.nE];
        if (!p || !p.o.F.suporta) { p = null; for (g = 0; g < nCc; g++) if (!p && q.laje[cc[g] + andar * q.nC]) p = q.laje[cc[g] + andar * q.nC]; }
        if (!p) return -1;
        h = p.o.h;
      }
      return h;
    }
    for (i = 0; i < nCc; i++) { p = q.laje[cc[i] + andar * q.nC]; if (!p || p.o.F.fam !== 'piso') return -1; h = p.o.h; }
    return h;
  }
  /** Depois de tirar: marca de novo quem está apoiado, do chão para cima, e devolve as peças que sobraram no ar. */
  function semApoio(q) {
    var L = q.pecas, i, a, volta, p, h, caem = [];
    for (i = 0; i < L.length; i++) { L[i].o.ok = false; if (L[i].o.F.camada === 'laje') L[i].o.ap = 9; }
    for (a = 0; a < ANDARES; a++) {
      for (volta = 0; volta < 3; volta++) for (i = 0; i < L.length; i++) {             // pisos primeiro, em três ondas a partir das paredes
        p = L[i]; if (p.andar !== a || p.o.F.camada !== 'laje' || p.o.ap <= volta) continue;
        if (a === 0) { p.o.ap = 0; p.o.ok = p.o.h === 0 || !!q.fund[p.cz * q.nx + p.cx]; continue; }
        var tem = false, g;
        for (g = 0; g < 4 && !tem; g++) {
          if (volta === 0) { h = q.corpo[aresta(q, p.cx, p.cz, g) + (a - 1) * q.nE]; tem = !!h && h.o.ok && h.o.F.suporta; }
          else { h = dentroDoLote(q, p.cx + FX[g], p.cz + FZ[g]) ? q.laje[(p.cz + FZ[g]) * q.nx + p.cx + FX[g] + a * q.nC] : null; tem = !!h && h.o.ok && h.o.ap === volta - 1; }
        }
        if (tem) { p.o.ap = volta; p.o.ok = true; }
      }
      for (volta = 0; volta < 2; volta++) for (i = 0; i < L.length; i++) {             // as paredes, e então o que se prende nelas
        p = L[i]; var F = p.o.F, preso = F.camada === 'folha' || F.camada === 'extra' || F.camada === 'mao';
        if (p.andar !== a || F.camada === 'laje' || preso !== (volta === 1)) continue;
        ocupar(F, q, p.cx, p.cz, a, p.giro);
        h = apoio(F, q, a); p.o.ok = h >= 0 && (a > 0 || h >= p.o.h);
        if (p.o.ok && (a > 0 || (preso && q.corpo[oc[0]]))) p.o.ok = firme(q, F, a);
      }
    }
    for (i = 0; i < L.length; i++) if (!L[i].o.ok) caem.push(L[i]);
    return caem;
  }
  /** O que segura esta peça de andar de cima está, ele mesmo, apoiado? (as que não estão ainda não saíram dos vetores) */
  function firme(q, F, a) {
    var i, g, p, bom;
    if (F.camada === 'folha' || F.camada === 'extra' || F.camada === 'mao') { p = q.corpo[oc[0]]; if (p) return p.o.ok; }
    for (i = 0; i < nOc; i++) {
      bom = false;
      if (F.aresta) { p = q.corpo[oc[i] - q.nE]; bom = !!p && p.o.F.suporta && p.o.ok; for (g = 0; g < nCc && !bom; g++) { p = q.laje[cc[g] + a * q.nC]; bom = !!p && p.o.ok; } }
      else { p = q.laje[cc[i] + a * q.nC]; bom = !!p && p.o.ok; }
      if (!bom) return false;
    }
    return true;
  }

  // ── pode pôr aqui? ───────────────────────────────────────────────────────────────────────
  var prova = { h: 0, troca: null };
  function melhora(F, p) { return !!p && p.o.F.fam === F.fam && p.o.F.camada === F.camada && !F.estrutura && F.vida > p.o.F.vida; }
  function contar(q, id) { var n = 0; for (var i = 0; i < q.pecas.length; i++) if (q.pecas[i].id === id) n++; return n; }
  /** O motivo pelo qual a peça não cabe, ou ''. `soGrade`: só as regras da grade (não olha corpo, carro, perigo nem material). */
  function impedir(id, lote, cx, cz, andar, giro, soGrade) {
    var F = ficha(id), q = lotes[lote], c, i, g, p, k;
    prova.h = 0; prova.troca = null;
    if (!F || !q || !ocupar(F, q, cx, cz, andar, giro)) return 'fora';
    c = F.camada;
    if (andar < 0 || andar > (c === 'laje' || c === 'meio' && F.fam !== 'escada' || BAIXAS[F.fam] ? 2 : 1) || (andar > 0 && (c === 'fund' || F.fam === 'rampa')) || (andar === 0 && F.fam === 'telhado')) return 'altura';
    for (i = 0; i < nOc; i++) {
      p = q[c][oc[i]];
      if (p && i === 0 && nOc === 1 && melhora(F, p)) prova.troca = p; else if (p) return 'ocupada';
    }
    if (c === 'fund' && !prova.troca && (q.meio[cc[0]] || q.laje[cc[0]])) return 'ocupada';
    if (F.fam === 'rampa' && q.fund[cc[0]]) return 'ocupada';
    if (c === 'extra' && ((p = q.corpo[oc[0]]) && p.o.F.fam !== 'vao' && p.o.F.fam !== 'janela' || q.folha[oc[0]])) return 'ocupada';
    if (c === 'corpo' && !prova.troca) for (i = 0; i < nOc; i++) if (q.extra[oc[i]]) return 'ocupada';
    if (c === 'folha' && q.extra[oc[0]]) return 'ocupada';
    if (F.fam === 'escada' || c === 'mao') for (i = 0; i < (c === 'mao' ? 1 : nCc); i++) if (q.laje[cc[i] + (andar + 1) * q.nC]) return 'teto';
    if (c === 'laje' && andar > 0) {
      p = q.meio[cc[0] + (andar - 1) * q.nC]; if (p && p.o.F.fam === 'escada') return 'escada';
      for (g = 0; g < 4; g++) { p = q.mao[daCelula(q, cc[0], g) + (andar - 1) * q.nE]; if (p && p.cx === cx && p.cz === cz) return 'escada'; }
    }
    if (prova.troca) prova.h = prova.troca.o.h;
    else {
      prova.h = apoio(F, q, andar);
      if (prova.h < 0) return c === 'folha' ? 'vao' : 'apoio';
      if (q.pecas.length >= MAX) return 'limite';
      if (F.limite && contar(q, id) >= F.limite) return 'limite-tipo';
    }
    for (k = 0; k < F.pede.length; k++) {
      if (F.pede[k] === 'telhado' || F.pede[k] === 'ceu-aberto') { for (i = 0; i < nCc; i++) if (tetoSobre(q, cc[i], andar) !== (F.pede[k] === 'telhado')) return F.pede[k]; }
      else if (!contar(q, F.pede[k])) return F.pede[k];
    }
    if (soGrade || prova.troca) return '';
    return noCaminho(F, q, cx, cz, andar, giro, prova.h);
  }
  function tetoSobre(q, c, andar) { for (var a = andar + 1; a < ANDARES; a++) if (q.laje[c + a * q.nC]) return true; return false; }

  // ── a peça no mundo ──────────────────────────────────────────────────────────────────────
  var cxm = [0, 0, 0, 0, 0, 0];                  // uma caixa em metros do mundo: x0, y0, z0, x1, y1, z1
  function noMundo(c, q, cx, cz, y, g) {
    var mx = q.x0 + (cx + 0.5) * CEL, mz = q.z0 + (cz + 0.5) * CEL, ax = c[0] - 1, az = c[2] - 1, bx = c[3] - 1, bz = c[5] - 1, C = CO[g], S = SE[g];
    var x0 = ax * C + az * S, x1 = bx * C + bz * S, z0 = az * C - ax * S, z1 = bz * C - bx * S;
    cxm[0] = mx + Math.min(x0, x1); cxm[3] = mx + Math.max(x0, x1); cxm[2] = mz + Math.min(z0, z1); cxm[5] = mz + Math.max(z0, z1); cxm[1] = y + c[1]; cxm[4] = y + c[4];
    return cxm;
  }
  function nivel(q, andar, h) { return chaoDe(q) + andar * ALT + h * FUND; }
  /** Alguém, um carro ou uma pedra onde a peça ficaria? Quem está encostado é empurrado pela parede; quem está no meio dela, não. */
  function noCaminho(F, q, cx, cz, andar, giro, h) {
    var L = caixasDe(F), y = nivel(q, andar, h), i, b, P = Jogador.pos, dx, dz;
    if (cacado()) return 'perseguido';
    for (i = 0; i < L.length; i++) {
      if (L[i][6] === 2) continue;
      b = noMundo(L[i], q, cx, cz, y, giro);
      if (Colisao.ocupante(b[0] + 0.06, b[3] - 0.06, b[2] + 0.06, b[5] - 0.06, b[1] + 0.05, b[4] - 0.02)) return 'cenario';
      if (F.fam === 'escada') continue;
      if (b[4] > P.y + 0.5 && b[1] < P.y + 1.75) { dx = P.x - limitar(P.x, b[0], b[3]); dz = P.z - limitar(P.z, b[2], b[5]); if (dx * dx + dz * dz < 0.015) return 'jogador'; }
      if (andar === 0 && typeof Afogados !== 'undefined') {
        for (var t = 0; t < 3; t++) if (Afogados.perto(misturar(b[0], b[3], t / 2), misturar(b[2], b[5], t / 2), F.aresta ? 0.35 : 0.9)) return 'afogado';
      }
    }
    return '';
  }
  function cacado() { return typeof Afogados !== 'undefined' && Afogados.perseguindo > 0 && Afogados.perto(Jogador.pos.x, Jogador.pos.z, 15) > 0; }

  /** Põe as formas de colisão da peça (as de antes saem). Porta aberta encosta de lado; portão aberto só deixa a verga. */
  var ABERTA = [0.47, 0, 0, 0.57, 2.1, 0.9], ABERTA2 = [0.47, 0, -0.9, 0.57, 2.1, 0], VERGA = [0, 2.5, -0.12, 4, 3, 0.12];
  function solidos(p) {
    var F = p.o.F, L = caixasDe(F), i, c, b, ids = p.o.ids, y = p.y, abriu = aberta(p);
    for (i = 0; i < ids.length; i++) Colisao.remover(ids[i]);
    ids.length = 0;
    for (i = 0; i < L.length; i++) {
      c = L[i]; if (c[6] === 2) continue;
      if (abriu) c = F.fam === 'portao' ? VERGA : p.dados.a < 0 ? ABERTA2 : ABERTA;
      b = noMundo(c, lotes[p.lote], p.cx, p.cz, y, p.giro);
      var op = { x: (b[0] + b[3]) / 2, z: (b[2] + b[5]) / 2, lx: (b[3] - b[0]) / 2, lz: (b[5] - b[2]) / 2, y: b[1], altura: b[4] - b[1], tipo: F.camada === 'folha' ? 'porta' : F.som, base: p, fura: c[6] === 1 || (F.b.passo && !F.b.tiro && F.fam !== 'janela') };
      if (F.camada === 'fund' || (F.camada === 'laje' && p.andar === 0)) op.degrau = 0.51;
      if (F.fam === 'escada' || F.fam === 'rampa' || F.fam === 'telhado') {                         // sobe ao longo da frente: a caixa vai girada, não em volta
        op.lx = (c[3] - c[0]) / 2; op.lz = (c[5] - c[2]) / 2; op.rumo = p.rumo; op.sobe = F.fam === 'telhado' ? 0.6 : c[4];
      }
      ids.push(Colisao.inserirCaixa(op));
    }
  }
  function aberta(p) { return (p.o.F.camada === 'folha' || p.o.F.fam === 'portao') && !!p.dados.a; }

  function criar(F, q, cx, cz, andar, giro, h, n, vida, dados) {
    ocupar(F, q, cx, cz, andar, giro);
    var y = nivel(q, andar, h), m = F.dois ? 1 : 0, ex = F.aresta ? LX[giro] * m - FX[giro] : FX[giro] * m, ez = F.aresta ? LZ[giro] * m - FZ[giro] : FZ[giro] * m, i;
    var p = { n: n, id: F.id, lote: q.i, cx: cx, cz: cz, andar: andar, giro: giro, x: q.x0 + (cx + 0.5) * CEL + ex, y: y, z: q.z0 + (cz + 0.5) * CEL + ez, rumo: giro * Math.PI / 2, vida: vida, dados: dados || {} };
    // o que é só deste módulo fica fora da vista de quem grava ou copia a peça
    Object.defineProperty(p, 'o', { value: { F: F, h: h, ap: F.camada === 'laje' && andar > 0 ? F.dist : 0, ok: true, ids: [], M: null, ini: -1, nivel: 0, d: 0, gasta: 0, vira: 1 } });
    // parede na divisa do terreno, com a célula do lado de dentro: vira do avesso, para a face de fora olhar para fora
    if (F.camada === 'corpo' && !F.dois && !dentroDoLote(q, cx - FX[giro], cz - FZ[giro])) p.o.vira = -1;
    for (i = 0; i < nOc; i++) q[F.camada][oc[i]] = p;
    q.pecas.push(p); versao++;
    solidos(p);
    return p;
  }
  function apagar(p) {
    var q = lotes[p.lote], v = q[p.o.F.camada], i, L = p.o.ids;
    ocupar(p.o.F, q, p.cx, p.cz, p.andar, p.giro);
    for (i = 0; i < nOc; i++) if (v[oc[i]] === p) v[oc[i]] = null;
    for (i = 0; i < L.length; i++) Colisao.remover(L[i]);
    L.length = 0; i = q.pecas.indexOf(p); if (i >= 0) q.pecas.splice(i, 1);
    p.o.ok = false; versao++;
  }
  function existe(p) { return !!p && !!p.o && lotes[p.lote].pecas.indexOf(p) >= 0; }
  function avisar(p, que) { for (var i = 0; i < ouvintes.length; i++) { try { ouvintes[i](p.lote, p, que); } catch (e) { if (window.console && console.warn) console.warn('[base]', e && e.message ? e.message : e); } } }

  function por(id, lote, cx, cz, andar, giro, deGraca) {
    if (!lerTabela() || !montarLotes()[lote]) return null;
    giro = ((giro || 0) % 4 + 4) % 4; andar = andar || 0;
    var F = ficha(id), q = lotes[lote], h, antiga, p;
    if (!F || impedir(id, lote, cx, cz, andar, giro, !!deGraca)) return null;
    h = prova.h; antiga = prova.troca;
    if (!deGraca && !gastar(F.custo)) return null;
    if (antiga) { if (!deGraca) devolver(antiga); apagar(antiga); Desenho.tirou(antiga); avisar(antiga, 'tirar'); }
    p = criar(F, q, cx, cz, andar, giro, h, ++serie, F.vida, antiga && antiga.dados.a ? { a: antiga.dados.a } : null);
    mexeu(p); Desenho.pos(p); avisar(p, 'por');
    return p;
  }
  function tirar(p, motivo) {
    if (!existe(p)) return false;
    var q = lotes[p.lote];
    sumir(p, motivo);
    var caem = semApoio(q), i;
    for (i = 0; i < caem.length; i++) sumir(caem[i], 'sem-apoio', i);
    if (caem.length && typeof Hud !== 'undefined' && loteEm(Jogador.pos.x, Jogador.pos.z, 3) === p.lote) Hud.aviso(caem.length === 1 ? tx('caiu1') : com(tx('caiu'), { n: caem.length }), 2.5);
    return true;
  }
  function sumir(p, motivo, ordem) {
    var i, D = p.o.F.D;
    if (motivo === 'desmontada') devolver(p);
    else if (motivo === 'destruida') for (i = 0; i < D.custo.length; i++) { var n = Math.floor(D.custo[i][1] * 0.25); if (i === 0) n = Math.max(1, n); if (n && typeof Saque !== 'undefined' && Saque.soltar) Saque.soltar(p.x, p.z, D.custo[i][0], n); }
    else if (motivo === 'sem-apoio') devolver(p, true);
    apagar(p); mexeu(p); Desenho.tirou(p); Desenho.cair(p, motivo, ordem || 0); avisar(p, 'tirar');
  }
  /** Metade do custo, vezes a vida que resta; do principal, sempre pelo menos 1. O que não cabe na mochila fica no chão. */
  function devolucao(p) { return p.o.F.custo.map(function (c, i) { return [c[0], Math.max(i ? 0 : 1, Math.floor(c[1] * 0.5 * p.vida / p.o.F.vida))]; }).filter(function (c) { return c[1] > 0; }); }
  function devolver(p, noChao) {
    var L = devolucao(p), i, n, S = typeof Saque !== 'undefined' && Saque.soltar;
    for (i = 0; i < L.length; i++) {
      n = L[i][1];
      if (!noChao && typeof Inventario !== 'undefined') n -= Inventario.adicionar(L[i][0], n, 'obra');
      if (n > 0 && S) Saque.soltar(p.x, p.z, L[i][0], n);
    }
  }
  /** O chão mudou: capim, sombra pintada e luz embaixo do telhado se refazem aos poucos. */
  function mexeu(p) {
    var q = lotes[p.lote];
    if (p.andar === 0 && typeof Vegetacao !== 'undefined' && Vegetacao.replantar) { var b = noMundo([-0.3, 0, -0.3, p.o.F.dois && p.o.F.aresta ? 4.3 : 2.3, 1, p.o.F.dois && !p.o.F.aresta ? 4.3 : 2.3], q, p.cx, p.cz, 0, p.giro); Vegetacao.replantar(b[0], b[3], b[2], b[5]); }
    Sombra.sujar(q);
  }

  // ── dano e conserto ──────────────────────────────────────────────────────────────────────
  function ferir(p, dano, x, z, quem) {
    if (!existe(p) || !(dano > 0)) return p ? Math.max(0, p.vida) : 0;
    p.vida = Math.max(0, p.vida - Math.round(dano));
    if (Number.isFinite(x) && Number.isFinite(z)) respingar(p, x, z);
    if (p.vida <= 0) { tirar(p, 'destruida'); return 0; }
    Desenho.gastar(p); avisar(p, 'ferir');
    return p.vida;
  }
  function respingar(p, x, z) {
    if (typeof Efeitos === 'undefined' || !Efeitos.soltar) return;
    var dx = x - p.x, dz = z - p.z, d = Math.sqrt(dx * dx + dz * dz) || 1, m = p.o.F.som;
    if (m === 'metal') Efeitos.riscar(5, x, p.y + 1.1, z, dx / d, 0.4, dz / d, 4); else Efeitos.soltar(m === 'parede' ? 'reboco' : 'serragem', 4, x, p.y + 1.1, z, dx / d, 0.3, dz / d, 1.5, 0.5);
  }
  function temMartelo() { return typeof Inventario === 'undefined' || Inventario.conta('martelo') > 0; }
  function consertar(p) {
    if (!existe(p) || p.vida >= p.o.F.vida || !temMartelo() || !gastar([[p.o.F.custo[0][0], 1]])) return false;
    p.vida = Math.min(p.o.F.vida, p.vida + 100);
    Desenho.gastar(p); avisar(p, 'ferir');
    return true;
  }

  // ── material: o monte do terreno, os baús e por fim a mochila ─────────────────────────────
  function fontes(fn) {
    var l = loteEm(Jogador.pos.x, Jogador.pos.z, 2), i, L;
    if (l < 0) return;
    if (typeof Recursos !== 'undefined' && Recursos.estoque && (L = Recursos.estoque(l))) fn(L, l);
    L = typeof Estruturas !== 'undefined' && Estruturas.baus ? Estruturas.baus(l) : null;
    for (i = 0; L && i < L.length; i++) if (L[i].dados && L[i].dados.i) fn(L[i].dados.i, -1);
  }
  function somar(L, id) { var n = 0; for (var i = 0; i < L.length; i++) if (L[i][0] === id) n += L[i][1]; return n; }
  function conta(id) {
    var n = typeof Inventario !== 'undefined' ? Inventario.conta(id) : 0;
    fontes(function (L) { n += somar(L, id); });
    return n;
  }
  function tem(pares) { for (var i = 0; i < pares.length; i++) if (conta(pares[i][0]) < pares[i][1]) return false; return true; }
  function gastar(pares) {
    if (!tem(pares)) return false;
    pares.forEach(function (c) {
      var falta = c[1];
      fontes(function (L, monte) {
        var antes = falta;
        for (var i = L.length - 1; i >= 0 && falta > 0; i--) if (L[i][0] === c[0]) { var n = Math.min(falta, L[i][1]); L[i][1] -= n; falta -= n; if (L[i][1] <= 0) L.splice(i, 1); }
        if (monte >= 0 && falta !== antes && Recursos.mudou) Recursos.mudou(monte);
      });
      if (falta > 0) Inventario.remover(c[0], falta);
    });
    return true;
  }
  /** Quantas destas dá para fazer com o que há. */
  function quantas(F) { var n = 99; for (var i = 0; i < F.custo.length; i++) n = Math.min(n, Math.floor(conta(F.custo[i][0]) / F.custo[i][1])); return n; }

  // ── perguntas dos outros módulos ─────────────────────────────────────────────────────────
  function celulaEm(q, x, z) { var a = Math.floor((x - q.x0) / CEL), b = Math.floor((z - q.z0) / CEL); return dentroDoLote(q, a, b) ? b * q.nx + a : -1; }
  function coberto(x, y, z) {
    if (!lotes) return false;
    var l = loteEm(x, z), q, c, a, p;
    if (l < 0 || !lotes[l].pecas.length) return false;
    q = lotes[l]; c = celulaEm(q, x, z);
    for (a = 1; a < ANDARES && c >= 0; a++) { p = q.laje[c + a * q.nC]; if (p && p.y > y) return true; }
    return false;
  }
  /** O que é o chão em (x, z), para quem planta: 0 = nada disso, 1 = terreno de base, 2 = debaixo de uma peça. */
  function terra(x, z) {
    if (!lotes) montarLotes();
    var l = loteEm(x, z), q, c, g, d, ux, uz;
    if (l < 0) return 0;
    q = lotes[l]; c = q.pecas.length ? celulaEm(q, x, z) : -1;
    if (c < 0) return 1;
    if (q.fund[c] || q.laje[c] || q.meio[c]) return 2;
    ux = (x - q.x0) / CEL; uz = (z - q.z0) / CEL; ux -= Math.floor(ux); uz -= Math.floor(uz);
    for (g = 0; g < 4; g++) { d = (g === 0 ? uz : g === 2 ? 1 - uz : g === 1 ? ux : 1 - ux) * CEL; if (d < 0.32) { c = aresta(q, Math.floor((x - q.x0) / CEL), Math.floor((z - q.z0) / CEL), g); if (q.corpo[c] || q.extra[c]) return 2; } }
    return 1;
  }
  /** A peça que barra quem está em (x, z) e quer ir para (ux, uz), até `dist` m. `y` (opcional) = pés de quem anda. Entre duas à mesma distância, a de menos vida. */
  function barrando(x, z, ux, uz, dist, y) {
    var l = lotes ? loteEm(x, z, dist + 1) : -1, L, i, k, melhor = null, md = 1e9, C, t, b;
    if (l < 0) return null;
    L = lotes[l].pecas; if (!Number.isFinite(y)) y = chaoDe(lotes[l]);
    for (i = 0; i < L.length; i++) {
      var p = L[i], F = p.o.F;
      if (!F.b.passo || aberta(p) || p.y > y + 1.2 || p.y + 3.2 < y || Math.abs(p.x - x) > dist + 3 || Math.abs(p.z - z) > dist + 3) continue;
      C = caixasDe(F);
      for (k = 0; k < C.length; k++) {
        if (C[k][6] === 2) continue;
        b = noMundo(C[k], lotes[l], p.cx, p.cz, p.y, p.giro);
        if (b[4] < y + 0.45 || b[1] > y + 1.6) continue;
        t = entra(b, 0.36, x, z, ux, uz, dist);
        if (t >= 0 && (t < md - 0.25 || (t < md + 0.25 && melhor && p.vida < melhor.vida))) { md = t; melhor = p; }
      }
    }
    return melhor;
  }
  /** Distância em que a reta entra no retângulo da caixa engordado de `r`, ou −1. */
  function entra(b, r, x, z, ux, uz, dist) {
    var t0 = 0, t1 = dist, a, c, k;
    if (Math.abs(ux) < 1e-6) { if (x < b[0] - r || x > b[3] + r) return -1; } else { a = (b[0] - r - x) / ux; c = (b[3] + r - x) / ux; if (a > c) { k = a; a = c; c = k; } if (a > t0) t0 = a; if (c < t1) t1 = c; }
    if (Math.abs(uz) < 1e-6) { if (z < b[2] - r || z > b[5] + r) return -1; } else { a = (b[2] - r - z) / uz; c = (b[5] + r - z) / uz; if (a > c) { k = a; a = c; c = k; } if (a > t0) t0 = a; if (c < t1) t1 = c; }
    return t0 <= t1 ? t0 : -1;
  }

  // ── o desenho do terreno ─────────────────────────────────────────────────────────────────
  // Cada peça tem um trecho fixo do vértice (posição, normal, cor já com a sombra do telhado e o desgaste), com os três níveis; o
  // índice diz qual deles se vê. Pôr uma peça escreve só o trecho dela e refaz o índice.
  var TETO = { alta: 11900, media: 7900, baixa: 4900 }, PERTO = { alta: 12, media: 7.5, baixa: 4 }, MEDIO = { alta: 28, media: 18, baixa: 9 };
  /** Põe a malha solta da folha (dobradiça na origem) no lugar dela; `k` = quanto está aberta, com o lado no sinal. */
  function folhaNoLugar(m, p, k) {
    var q = lotes[p.lote], H = gonzo(p.o.F), ang = k * H.abre, C = CO[p.giro], S2 = SE[p.giro], x = H.x - 1, z = H.z - 1;
    m.position.set(q.x0 + (p.cx + 0.5) * CEL + x * C + z * S2, p.y + H.y, q.z0 + (p.cz + 0.5) * CEL + z * C - x * S2);
    m.rotation.set(H.eixo === 'x' ? ang : 0, p.rumo + (H.eixo === 'x' ? 0 : ang), 0);
  }
  var Desenho = (function () {
    var malha = null, geo = null, capV = 0, usados = 0, livres = new Map(), aP, aN, aC, aI, capI = 0, dono = -1, fila = [], inteiro = true, indiceSujo = false, px = 1e9, pz = 1e9, qual = '', tri = 0, ordem = [];
    var movel = null, anda = null, queda = [], pior = 0;
    function atributo(v, n, norm) { var a = new THREE.BufferAttribute(v, n, !!norm); a.setUsage(THREE.DynamicDrawUsage); return a; }
    function crescer(v) {
      var n = Math.max(6000, Math.ceil(v * 1.35)), P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Float32Array(n * 3);
      if (capV) { P.set(aP.array.subarray(0, usados * 3)); N.set(aN.array.subarray(0, usados * 4)); C.set(aC.array.subarray(0, usados * 3)); geo.dispose(); }
      capV = n; inteiro = true;
      geo.setAttribute('position', aP = atributo(P, 3)); geo.setAttribute('normal', aN = atributo(N, 4, true)); geo.setAttribute('color', aC = atributo(C, 3));
    }
    function iniciar() {
      geo = new THREE.BufferGeometry(); crescer(0); capI = 3 * 1024; geo.setIndex(aI = atributo(new Uint32Array(capI), 1)); geo.setDrawRange(0, 0); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
      malha = new THREE.Mesh(geo, Malhas.material('cenario')); malha.name = 'base'; malha.matrixAutoUpdate = false; malha.visible = false; Palco.cena.add(malha);
      movel = solta('base-porta', Malhas.material('cenario'));
      for (var i = 0; i < 3; i++) queda.push({ m: solta('base-queda', Malhas.material('cenario')), t: 9, espera: 0, vy: 0, eixo: 1, y: 0 });
    }
    function solta(nome, mat) { var m = new THREE.Mesh(Malhas.caixa(0.1, 0.1, 0.1, 0xffffff), mat); m.name = nome; m.visible = false; m.rotation.order = 'YXZ'; Palco.cena.add(m); return m; }

    /** Quanto a luz chega: debaixo do telhado é penumbra, e mais escuro quanto mais parede em volta. (nx, ny, nz) = para onde a face olha. */
    function luz(q, x, y, z, nx, ny, nz) {
      var c = celulaEm(q, x + nx * 0.3, z + nz * 0.3), a, g, p, f = 1, yy = y + ny * 0.3 + 0.05;
      if (c < 0) return 1;
      for (a = 1; a < ANDARES; a++) {
        p = q.laje[c + a * q.nC];
        if (!p || p.y <= yy) continue;
        f = ny < -0.5 ? 2.5 : ny > 0.5 ? 0.8 : 1; for (g = 0; g < 4; g++) { p = q.corpo[daCelula(q, c, g) + (a - 1) * q.nE]; if (p && p.o.F.suporta) f *= 0.94; }
        break;
      }
      return f;
    }
    function escrever(p, soCor) {
      var o = p.o, q = lotes[p.lote], M = o.M, i, n = M.nv, a = o.ini, g = p.giro, C = CO[g], S = SE[g], mx = q.x0 + (p.cx + 0.5) * CEL, mz = q.z0 + (p.cz + 0.5) * CEL, y = p.y + (o.F.camada === 'laje' ? 0.015 : 0);
      var P = aP.array, N = aN.array, K = aC.array, H = p.dados.a && (o.F.camada === 'folha' || o.F.fam === 'portao') ? gonzo(o.F) : null, gasto = 1 - 0.42 * (1 - o.gasta), ang = H ? H.abre * p.dados.a : 0, ca = Math.cos(ang), sa = Math.sin(ang), W = o.vira;
      for (i = 0; i < n; i++) {
        var j = i * 3, k = (a + i) * 3, x = M.p[j] * W, yy = M.p[j + 1], z = W < 0 ? -2 - M.p[j + 2] : M.p[j + 2], nx = M.n[j] * W, ny = M.n[j + 1], nz = M.n[j + 2] * W, q1, q2;
        if (H && M.mov[i]) {                                          // a folha, aberta, girada na dobradiça
          if (H.eixo === 'x') { q1 = yy - H.y; q2 = z + 1 - H.z; yy = H.y + q1 * ca - q2 * sa; z = H.z - 1 + q1 * sa + q2 * ca; q1 = ny; ny = q1 * ca - nz * sa; nz = q1 * sa + nz * ca; }
          else { q1 = x + 1 - H.x; q2 = z + 1 - H.z; x = H.x - 1 + q1 * ca + q2 * sa; z = H.z - 1 + q2 * ca - q1 * sa; q1 = nx; nx = q1 * ca + nz * sa; nz = nz * ca - q1 * sa; }
        }
        var wx = mx + x * C + z * S, wz = mz + z * C - x * S, wy = y + yy; q1 = nx; nx = nx * C + nz * S; nz = nz * C - q1 * S;
        if (!soCor) { P[k] = wx; P[k + 1] = wy; P[k + 2] = wz; q1 = (a + i) * 4; N[q1] = nx * 127; N[q1 + 1] = ny * 127; N[q1 + 2] = nz * 127; }
        // a face que está sobre a linha da parede olha para a sua célula: o ponto é puxado um dedo para o meio da peça
        q1 = luz(q, wx + (mx - wx) * 0.02, wy, wz + (mz - wz) * 0.02, nx, ny, nz) * gasto;
        if (o.gasta < 0.999 && ((i * 7 + (i >> 2) * 13) % 11) / 11 > o.gasta) q1 *= 0.62;       // lascado: manchas escuras que crescem com o dano
        K[k] = M.c[j] * q1; K[k + 1] = M.c[j + 1] * q1; K[k + 2] = M.c[j + 2] * q1;
      }
      marcar(aP, a * 3, soCor ? 0 : n * 3); marcar(aN, a * 4, soCor ? 0 : n * 4); marcar(aC, a * 3, n * 3);
    }
    function marcar(at, de, n) {
      if (!n || inteiro) return;
      if (at.updateRanges.length > 40) { inteiro = true; return; }
      at.addUpdateRange(de, n); at.needsUpdate = true;
    }
    function alojar(p) {
      var o = p.o, L;
      o.M = malhaDe(o.F, variacaoDe(o.F, p, p.cx, p.cz, p.andar)); o.gasta = p.vida / o.F.vida;
      L = livres.get(o.M.nv);
      if (L && L.length) o.ini = L.pop(); else { if (usados + o.M.nv > capV) crescer(usados + o.M.nv); o.ini = usados; usados += o.M.nv; }
      escrever(p, false);
    }
    function desalojar(p) { var o = p.o, L; if (o.ini < 0) return; L = livres.get(o.M.nv); if (L) L.push(o.ini); else livres.set(o.M.nv, [o.ini]); o.ini = -1; }

    /** Escolhe o nível de cada peça, das mais perto para as mais longe, sem passar do teto da qualidade. */
    function refazerIndice() {
      var q = lotes[dono], L = q.pecas, i, k, p, o, soma = 0, teto = TETO[qual] || 8000, perto = PERTO[qual] || 18, n = 0, I, v, cresce;
      px = Jogador.pos.x; pz = Jogador.pos.z; ordem.length = 0;
      for (i = 0; i < L.length; i++) { p = L[i]; if (p.o.ini < 0) continue; p.o.d = (p.x - px) * (p.x - px) + (p.z - pz) * (p.z - pz); p.o.nivel = 2; soma += p.o.M.ind[2].length / 3; ordem.push(p); }
      ordem.sort(function (a, b) { return a.o.d - b.o.d; });
      if (perto > 4) subir(0, 4.5, soma + (teto - soma) * 0.45);       // o que está ao alcance da mão, inteiro; depois todos os que podem vão a 1, e a sobra leva os mais perto a 0
      subir(1, MEDIO[qual] || 18, teto); subir(0, perto, teto);
      if (soma * 3 > capI) { capI = Math.ceil(soma * 3.6); geo.setIndex(aI = atributo(new Uint32Array(capI), 1)); }
      I = aI.array;
      for (i = 0; i < ordem.length; i++) { o = ordem[i].o; v = o.M.ind[o.nivel]; if (anda && ordem[i] === anda.p) { for (k = 0; k < v.length; k++) if (!o.M.mov[v[k]]) I[n++] = v[k] + o.ini; } else for (k = 0; k < v.length; k++) I[n++] = v[k] + o.ini; }
      tri = n / 3; geo.setDrawRange(0, n);
      aI.clearUpdateRanges(); aI.addUpdateRange(0, n); aI.needsUpdate = true; indiceSujo = false;
      malha.visible = n > 0;
      function subir(alvo, raio, ate) {
        for (i = 0; i < ordem.length && ordem[i].o.d < raio * raio; i++) {
          o = ordem[i].o; if (o.nivel <= alvo) continue;
          cresce = (o.M.ind[alvo].length - o.M.ind[o.nivel].length) / 3; if (soma + cresce > ate) break; soma += cresce; o.nivel = alvo;
        }
      }
    }
    function assumir(l) {
      var i, L;
      if (dono >= 0) for (i = 0, L = lotes[dono].pecas; i < L.length; i++) L[i].o.ini = -1;
      dono = l; usados = 0; livres.clear(); fila.length = 0; anda = null; if (movel) movel.visible = false; malha.visible = false; tri = 0;
      if (l < 0) return;
      L = lotes[l]; for (i = 0; i < L.pecas.length; i++) fila.push(L.pecas[i]);
      geo.boundingSphere.center.set((L.x0 + L.x1) / 2, chaoDe(L) + 3, (L.z0 + L.z1) / 2); geo.boundingSphere.radius = Math.sqrt((L.x1 - L.x0) * (L.x1 - L.x0) + (L.z1 - L.z0) * (L.z1 - L.z0)) / 2 + 7;
      indiceSujo = true;
    }
    /** O terreno com peças mais perto, até onde a névoa deixa ver. */
    function qualLote() {
      var P = Jogador.pos, m = -1, md = 1e9, i, L, dx, dz, d;
      for (i = 0; lotes && i < lotes.length; i++) { L = lotes[i]; if (!L.pecas.length) continue; dx = P.x - limitar(P.x, L.x0, L.x1); dz = P.z - limitar(P.z, L.z0, L.z1); d = Math.sqrt(dx * dx + dz * dz); if (d < md) { md = d; m = i; } }
      return md < 135 ? m : -1;
    }
    function passo(dt) {
      if (!malha) return;
      var l = qualLote(), nome = Palco.q.nome, t0 = agora(), p, dx, dz;
      if (l !== dono) assumir(l);
      if (nome !== qual) { qual = nome; indiceSujo = true; }
      if (dono >= 0) {
        // a primeira leva de peças do terreno entra de uma vez se ele está ali; de longe, em fatias
        while (fila.length) { p = fila.pop(); if (!p.o.ok) continue; if (p.o.ini < 0) alojar(p); else escrever(p, true); indiceSujo = true; if (agora() - t0 > 3 && usados > 0) break; }
        dx = Jogador.pos.x - px; dz = Jogador.pos.z - pz;
        if (indiceSujo || dx * dx + dz * dz > 5) refazerIndice();
      }
      mover(dt); cair2(dt);
      enviar();
      t0 = agora() - t0; if (t0 > pior) pior = t0;
    }
    function enviar() { if (!inteiro || dono < 0) return; [aP, aN, aC].forEach(function (a) { a.clearUpdateRanges(); a.needsUpdate = true; }); inteiro = false; }
    /** As peças cuja luz muda quando entra ou sai uma laje em cima: as da célula e as das arestas dela, para baixo; e as vizinhas de uma parede. */
    function reacender(p) {
      var q = lotes[p.lote], F = p.o.F, i, L, r = 2.1;
      if (F.camada !== 'laje' && !F.suporta) return;
      for (i = 0, L = q.pecas; i < L.length; i++) if (L[i] !== p && L[i].o.ini >= 0 && Math.abs(L[i].x - p.x) < r && Math.abs(L[i].z - p.z) < r && L[i].y < p.y + 3.2 && fila.indexOf(L[i]) < 0) fila.push(L[i]);
    }
    return {
      iniciar: iniciar, passo: passo, assumir: assumir, tudo: function () { while (fila.length) { var p = fila.pop(); if (!p.o.ok) continue; if (p.o.ini < 0) alojar(p); else escrever(p, true); indiceSujo = true; } },
      pos: function (p) { if (!malha || p.lote !== dono) return; alojar(p); reacender(p); indiceSujo = true; },
      tirou: function (p) { if (!malha || p.lote !== dono) return; if (anda && anda.p === p) { anda = null; movel.visible = false; } desalojar(p); reacender(p); indiceSujo = true; },
      gastar: function (p) { var g = p.vida / p.o.F.vida; if (p.lote !== dono || p.o.ini < 0 || Math.floor(g * 8) === Math.floor(p.o.gasta * 8) && g > 0.02) return; p.o.gasta = g; escrever(p, true); },
      refazer: function (p) { if (p.lote === dono && p.o.ini >= 0) { desalojar(p); alojar(p); indiceSujo = true; } },
      cair: cair, abrir: abrir, get dono() { return dono; }, get triangulos() { return tri; }, get vertices() { return usados; }, get pendentes() { return fila.length; },
      pior: function () { var r = pior; pior = 0; return r; }, sujar: function () { indiceSujo = true; },
    };

    // ── a porta que está abrindo ou fechando: sai da malha, anda sozinha e volta para ela ──
    function abrir(p) {
      if (p.lote !== dono || p.o.ini < 0) return;
      if (anda) pousar();
      anda = { p: p, k: p.dados.a ? 0 : 1, a: p.dados.a || p.o.antes || 1 }; indiceSujo = true;
      movel.geometry = daFabrica(p.o.F, 0, 0, true); movel.visible = true; porNoLugar();
    }
    function porNoLugar() { folhaNoLugar(movel, anda.p, anda.k * anda.k * (3 - 2 * anda.k) * anda.a); }
    function mover(dt) {
      if (!anda) return;
      var alvo = anda.p.dados.a ? 1 : 0, v = dt / (anda.p.o.F.fam === 'portao' ? 1.1 : 0.4);
      anda.k = anda.k < alvo ? Math.min(alvo, anda.k + v) : Math.max(alvo, anda.k - v);
      porNoLugar();
      if (anda.k === alvo) pousar();
    }
    function pousar() { var p = anda.p; anda = null; movel.visible = false; escrever(p, false); indiceSujo = true; }

    // ── a peça que perdeu o apoio (ou foi derrubada) tomba e some na poeira; além de 3 juntas, só a poeira ──
    function cair(p, motivo, ordem2) {
      if (typeof Efeitos !== 'undefined' && Efeitos.soltar && ordem2 < 10) {
        Efeitos.soltar('poeira', motivo === 'desmontada' ? 4 : 7, p.x, p.y + 0.5, p.z, 0, 0.6, 0, 1.4, 1);
        if (p.o.F.som === 'madeira') { Efeitos.soltar('serragem', 4, p.x, p.y + 1, p.z, 0, 0.8, 0, 1.6, 1); if (Efeitos.capsula) for (var j = 0; j < 4; j++) Efeitos.capsula(p.x, p.y + 1.2, p.z, (j - 1.5) * 0.9, 1.5 + j * 0.2, (j % 2 - 0.5) * 1.8, 'lasca'); }
      }
      if (motivo === 'desmontada' || p.lote !== dono) return;
      for (var i = 0; i < 3; i++) if (queda[i].t > 1) {
        var Q = queda[i], q = lotes[p.lote]; Q.t = 0; Q.espera = ordem2 * 0.07; Q.vy = 0; Q.y = p.y; Q.eixo = ordem2 % 2 ? 1 : -1; Q.chao = chaoDe(q);
        Q.m.geometry = geoSolta(p.o.F, variacaoDe(p.o.F, p, p.cx, p.cz, p.andar)); Q.m.position.set(q.x0 + (p.cx + 0.5) * CEL, p.y, q.z0 + (p.cz + 0.5) * CEL); Q.m.rotation.set(0, p.rumo, 0); Q.m.visible = true;
        return;
      }
    }
    function cair2(dt) {
      for (var i = 0; i < queda.length; i++) {
        var Q = queda[i];
        if (!Q.m.visible) continue;
        if (Q.espera > 0) { Q.espera -= dt; continue; }
        Q.t += dt; Q.vy += 14 * dt; Q.m.position.y -= Q.vy * dt; Q.m.rotation.x += Q.eixo * dt * (0.6 + Q.t * 2.4);
        if (Q.t > 0.75 || Q.m.position.y < Q.chao - 2.4) {
          Q.m.visible = false; Q.t = 9;
          if (typeof Efeitos !== 'undefined' && Efeitos.soltar) Efeitos.soltar('poeira', 8, Q.m.position.x, Q.chao + 0.2, Q.m.position.z, 0, 0.5, 0, 2.2, 1);
        }
      }
    }
  })();

  // ── a sombra pintada no chão ─────────────────────────────────────────────────────────────
  // Por pedaço do mapa, as caixas das peças viram uma geometria simples que o 42 projeta no chão. Só 0,7 s depois da última mudança.
  var Sombra = (function () {
    var sujos = [], espera = 0, guarda = Object.create(null), feitas = 0;
    function geometria(cx, cz) {
      if (!lotes) return null;
      var TAM = Pedacos.TAM, x0 = cx * TAM, z0 = cz * TAM, v = [], i, k, L, ch = cx + ',' + cz;
      if (guarda[ch]) { guarda[ch].dispose(); delete guarda[ch]; }
      for (i = 0; i < lotes.length; i++) {
        if (lotes[i].x1 < x0 || lotes[i].x0 > x0 + TAM || lotes[i].z1 < z0 || lotes[i].z0 > z0 + TAM) continue;
        for (k = 0, L = lotes[i].pecas; k < L.length; k++) if (L[k].x >= x0 && L[k].x < x0 + TAM && L[k].z >= z0 && L[k].z < z0 + TAM) caixas(L[k], v);
      }
      if (!v.length) return null;
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); feitas++;
      return (guarda[ch] = g);
    }
    // Só o que faz diferença na sombra: tampa e quatro lados. Arame quase não faz.
    function caixas(p, v) {
      var F = p.o.F, L = caixasDe(F), i, b, y = p.y;
      if (F.D.material === 'arame' || F.camada === 'mao' || F.fam === 'armadilha-de-espinhos') return;
      for (i = 0; i < L.length; i++) {
        if (L[i][6] === 1 || (aberta(p) && F.fam === 'portao')) continue;
        b = noMundo(aberta(p) ? (p.dados.a < 0 ? ABERTA2 : ABERTA) : L[i], lotes[p.lote], p.cx, p.cz, y, p.giro);
        var X0 = b[0], Y0 = b[1], Z0 = b[2], X1 = b[3], Y1 = b[4], Z1 = b[5];
        if (F.fam === 'escada') Y1 -= 1.2; else if (F.fam === 'telhado') { Y0 += 0.3; Y1 -= 0.3; }
        v.push(X0, Y1, Z0, X0, Y1, Z1, X1, Y1, Z1, X0, Y1, Z0, X1, Y1, Z1, X1, Y1, Z0);
        if (F.camada === 'laje') continue;
        v.push(X0, Y0, Z0, X0, Y1, Z0, X1, Y1, Z0, X0, Y0, Z0, X1, Y1, Z0, X1, Y0, Z0, X0, Y0, Z1, X1, Y0, Z1, X1, Y1, Z1, X0, Y0, Z1, X1, Y1, Z1, X0, Y1, Z1);
        v.push(X0, Y0, Z0, X0, Y0, Z1, X0, Y1, Z1, X0, Y0, Z0, X0, Y1, Z1, X0, Y1, Z0, X1, Y0, Z0, X1, Y1, Z0, X1, Y1, Z1, X1, Y0, Z0, X1, Y1, Z1, X1, Y0, Z1);
      }
    }
    return {
      geometria: geometria, sujar: function (q) { if (sujos.indexOf(q) < 0) sujos.push(q); espera = 0.7; }, get feitas() { return feitas; },
      passo: function (dt) {
        if (!sujos.length || (espera -= dt) > 0) return;
        var q = sujos.pop(), T = Pedacos.TAM;
        for (var b = Math.floor(q.z0 / T); b <= Math.floor((q.z1 - 0.01) / T); b++) for (var a = Math.floor(q.x0 / T); a <= Math.floor((q.x1 - 0.01) / T); a++) Pedacos.trocarObra(a, b);
      },
    };
  })();

  // ── portas e escada de mão: o botão de ação ──────────────────────────────────────────────
  var oferta = { rotulo: '', dist: 0, obra: true, que: '', alvo: null, x: 0, z: 0, usar: function () { if (oferta.que === 'entrar') entrar(); else if (oferta.que === 'porta') usarPorta(oferta.alvo); else usarEscada(oferta.alvo); } };
  function oQueHa(x, y, z, fx, fz) {
    var l = lotes ? loteEm(x, z, 1.5) : -1, L, i, p, dx, dz, d, md = 1.9, F;
    if (l < 0 || Jogador.subindo) return null;
    oferta.rotulo = ''; oferta.obra = true;
    for (i = 0, L = lotes[l].pecas; i < L.length; i++) {
      p = L[i]; F = p.o.F;
      if (F.camada !== 'folha' && F.camada !== 'mao' && F.fam !== 'portao') continue;
      dx = p.x - x; dz = p.z - z; if (F.fam === 'portao') { d = limitar(-(dx * LX[p.giro] + dz * LZ[p.giro]), -1.6, 1.6); dx += LX[p.giro] * d; dz += LZ[p.giro] * d; }
      d = Math.sqrt(dx * dx + dz * dz);
      if (d > (F.fam === 'portao' ? 2.6 : 1.9) || (d > 0.7 && (dx * fx + dz * fz) / d < 0.35)) continue;
      if (F.camada === 'mao') { // de baixo sobe; de cima, na beira, desce
        var emCima = y > p.y + 1.5;
        if (emCima ? y > p.y + 4 : y < p.y - 1 || y > p.y + 0.8) continue;
        d += 0.2; if (d < md) { md = d; oferta.que = 'escada'; oferta.alvo = p; oferta.rotulo = tx(emCima ? 'descer' : 'subir'); }
      } else if (Math.abs(y - p.y) < 1 && d < md) { md = d; oferta.que = 'porta'; oferta.alvo = p; oferta.rotulo = tx(p.dados.a ? 'fechar' : 'abrir'); }
    }
    if (oferta.rotulo) { oferta.dist = Math.min(md, 1.2); return oferta; }
    if (S.ligado || loteEm(x, z) < 0 || !tabela || !temMartelo()) return null;
    oferta.que = 'entrar'; oferta.obra = false; oferta.alvo = null; oferta.rotulo = tx('construir'); oferta.dist = 30;
    return oferta;
  }
  function usarPorta(p) {
    if (!existe(p)) return false;
    if (p.dados.a) { p.o.antes = p.dados.a; delete p.dados.a; }
    else { // abre para longe de quem abre
      var P = Jogador.pos; p.dados.a = p.o.F.fam === 'portao' ? 1 : (P.x - p.x) * FX[p.giro] + (P.z - p.z) * FZ[p.giro] > 0 ? -1 : 1;
    }
    solidos(p); Desenho.abrir(p); Sombra.sujar(lotes[p.lote]);
    if (Som.porta) Som.porta(!!p.dados.a, p.x, p.z);
    Eventos.emitir('barulho', p.x, p.z, p.o.F.fam === 'portao' ? 14 : p.dados.a ? 7 : 9, 'porta');
    return true;
  }
  function usarEscada(p) {
    var q = lotes[p.lote], P = Jogador.pos, g = p.giro, ex = p.x + FX[g] * 0.52, ez = p.z + FZ[g] * 0.52, cima = P.y > p.y + 1.5, alvo = null, i, c;
    if (cima) { alvo = { x: p.x + FX[g] * 0.75, z: p.z + FZ[g] * 0.75, y: Colisao.pisoEm(p.x + FX[g] * 0.75, p.z + FZ[g] * 0.75, p.y + 0.6) }; }
    else for (i = 0; i < 4 && !alvo; i++) { // pisa do outro lado da parede; se ali não há piso (ou há parede em cima), num vizinho da célula dela
      var gg = (g + [0, 1, 3, 2][i]) % 4, x = p.cx - FX[gg], z = p.cz - FZ[gg];
      if (!dentroDoLote(q, x, z)) continue;
      c = z * q.nx + x; var piso = q.laje[c + (p.andar + 1) * q.nC], par = q.corpo[aresta(q, p.cx, p.cz, gg) + (p.andar + 1) * q.nE];
      if (piso && !(par && par.o.F.b.passo) && !(q.meio[c + (p.andar + 1) * q.nC])) alvo = { x: q.x0 + (p.cx + 0.5) * CEL - FX[gg] * 1.6, z: q.z0 + (p.cz + 0.5) * CEL - FZ[gg] * 1.6, y: Colisao.pisoEm(q.x0 + (p.cx + 0.5) * CEL - FX[gg] * 1.6, q.z0 + (p.cz + 0.5) * CEL - FZ[gg] * 1.6, piso.y + 0.7) };
    }
    if (!alvo) { Hud.aviso(tx('semSaida'), 2); som('obra-negado', 'cancelar', 0.7); return false; }
    Jogador.subir(ex, ez, alvo.x, alvo.y, alvo.z, p.rumo + Math.PI);
    return true;
  }

  // ── o modo construção ────────────────────────────────────────────────────────────────────
  var S = { ligado: false, lote: -1, peca: 0, ferr: 'colocar', giros: 0, eixo: -1, alvo: { ok: false, motivo: '', lote: 0, cx: 0, cz: 0, andar: 0, giro: 0, F: null }, foco: null, marcada: null, marcaT: 0, faz: null, solta: 0, pulso: 0, vista: -1, ultimo: '', catalogo: false, relogio: 0, nega: 0, da: 0, vistaY: 0 };
  function som(nome, reserva, v, x, z) { if (typeof Som !== 'undefined' && Som.tocar && Som.tocar(nome, v, x, z) === false) Som.tocar(reserva, v, x, z); }
  function negar() { S.nega = 0.45; som('obra-negado', 'cancelar', 0.7); }
  function entrar() {
    if (S.ligado) return true;
    var l = montarLotes().length ? loteEm(Jogador.pos.x, Jogador.pos.z) : -1;
    if (l < 0 || !lerTabela() || !temMartelo() || Jogador.modo !== 'ape') return false;
    Jogador.obra(true);
    if (Jogador.modo !== 'construcao') return false;
    S.relogio = 0; S.ligado = true; S.lote = l; S.ferr = 'colocar'; S.faz = null; S.marcada = S.foco = null; S.giros = 0; S.eixo = -1; S.solta = 0.25; S.ultimo = ''; S.vista = -1;
    Tela.abrir(); mirar(); Tela.pintar(true);
    return true;
  }
  function sair() { if (S.ligado) Jogador.obra(false); }
  // Quem manda no modo é o Jogador (cair na água, morrer, teleportar também tiram da obra): aqui só se acompanha.
  Eventos.ouvir('modo', function (a, b, c, m) {
    if (m === 'construcao' || !S.ligado) return;
    S.ligado = false; S.faz = null; S.foco = S.marcada = null; Vista.esconder(); Tela.fechar(); Hud.progresso(-1);
  });

  // ── para onde se aponta ──────────────────────────────────────────────────────────────────
  // O retículo cai num ponto do piso, nunca a mais de ALCANCE do corpo (mirar para o horizonte dá a célula à frente). Dele sai a
  // célula, ou a aresta mais perto, com preferência pela que está de frente. Quem já está escolhido tem vantagem: não pisca entre dois.
  var _o = new THREE.Vector3(), _d = new THREE.Vector3(), pt = { x: 0, z: 0, bate: false }, ant = { cel: -1, ar: -1, quad: 0 };
  function noPlano(y) {
    var P = Jogador.pos, fx = -Math.sin(Jogador.yaw), fz = -Math.cos(Jogador.yaw), t = _d.y > 1e-4 || _d.y < -1e-4 ? (y - _o.y) / _d.y : -1, x, z, d;
    pt.bate = false;
    if (t > 0 && t < 60) {
      x = _o.x + _d.x * t - P.x; z = _o.z + _d.z * t - P.z; d = Math.sqrt(x * x + z * z);
      pt.bate = d <= ALCANCE + 0.8;
      if (x * fx + z * fz < 0 && d > 1) { x = z = 0; d = 1; }
      if (d > ALCANCE) { x *= ALCANCE / d; z *= ALCANCE / d; }
    } else { x = fx * ALCANCE; z = fz * ALCANCE; }
    pt.x = P.x + x; pt.z = P.z + z;
  }
  function quadrante(extra) { // o quarto de volta para onde se olha, com 9° de teimosia
    var a = (Jogador.yaw + Math.PI + extra) / (Math.PI / 2), d = a - ant.quad; d -= Math.round(d / 4) * 4;
    if (Math.abs(d) > 0.6) ant.quad = ((Math.round(a) % 4) + 4) % 4;
    return ant.quad;
  }
  function tentar(F, cx, cz, andar, giro) {
    var A = S.alvo; A.cx = cx; A.cz = cz; A.andar = andar; A.giro = giro;
    A.motivo = impedir(F.id, S.lote, cx, cz, andar, giro, false); A.troca = prova.troca; A.h = prova.h >= 0 ? prova.h : baseDaVista(F, cx, cz, andar);
    if (!A.motivo && S.da < 1) A.motivo = 'material';
    return !A.motivo || A.motivo === 'jogador' || A.motivo === 'afogado' || A.motivo === 'perseguido' || A.motivo === 'cenario';
  }
  // Sem apoio não há altura certa: o fantasma fica na do piso em que se está, para não pular meio metro ao ficar vermelho.
  function baseDaVista(F, cx, cz, andar) { return F.camada === 'fund' || F.fam === 'rampa' ? 0 : Jogador.pos.y - nivel(lotes[S.lote], Math.round((Jogador.pos.y - chaoDe(lotes[S.lote]) - 0.25) / ALT), 0) > 0.3 ? 1 : 0; }
  function mirar() {
    if (S.relogio <= 0) { S.relogio = 0.2; S.da = quantas(LISTA[S.peca]); }
    var F = LISTA[S.peca], q = lotes[S.lote], A = S.alvo, P = Jogador.pos, chao = chaoDe(q), a = limitar(Math.round((P.y - chao - 0.25) / ALT), 0, 2), cx, cz, g, i, k, d;
    A.F = F; A.lote = S.lote;
    Jogador.raioDaCamera(_o, _d);
    noPlano(F.camada === 'fund' ? chao : P.y);
    var ux = (pt.x - q.x0) / CEL, uz = (pt.z - q.z0) / CEL;
    if (F.aresta) {
      // há parede no retículo: melhora-se aquela mesma (de qualquer andar), ou é dela que se parte, não do chão que se vê pela janela
      k = mirarPeca(true); d = bateu;
      if (k && k.o.F.camada === 'corpo') {
        if (F.camada === 'corpo' ? k.o.F.fam === F.fam && k.id !== F.id : F.camada === 'folha' && k.o.F.fam === 'vao') { if (tentar(F, k.cx, k.cz, k.andar, k.giro) || A.troca || F.camada === 'folha') { ant.ar = -1; return; } }
        ux = (_o.x + _d.x * d - q.x0) / CEL; uz = (_o.z + _d.z * d - q.z0) / CEL;
      }
      mirarAresta(F, q, a, ux, uz); return;
    }
    cx = Math.floor(ux); cz = Math.floor(uz);
    if (ant.cel >= 0) { var ax = ant.cel % 1000, az = Math.floor(ant.cel / 1000); if (ux > ax - 0.12 && ux < ax + 1.12 && uz > az - 0.12 && uz < az + 1.12) { cx = ax; cz = az; } }
    cx = limitar(cx, 0, q.nx - 1); cz = limitar(cz, 0, q.nz - 1); ant.cel = cz * 1000 + cx;
    // o que se sobe (escada, rampa) aponta para a frente; o resto olha para quem constrói
    g = (quadrante(0) + (F.fam === 'escada' || F.fam === 'rampa' ? 0 : 2) + S.giros) % 4;
    if (F.camada === 'laje') { mirarLaje(F, q, a, cx, cz); return; }
    if (F.camada === 'fund') g = 0;
    if (tentar(F, cx, cz, F.camada === 'fund' || F.fam === 'rampa' ? 0 : a, g) || A.motivo !== 'ocupada' || F.estrutura) return;
    // a célula já está feita: segue em frente, para uma fileira sair só com o dedo parado
    k = A.motivo; g = quadrante(0); i = tentar(F, cx + FX[g], cz + FZ[g], A.andar, A.giro);
    if (!i) { tentar(F, cx, cz, A.andar, A.giro); A.motivo = k; }
  }
  // Piso e telhado: olhando para cima, o teto sobre a cabeça; para baixo, o piso do andar em que se está. Se um não serve e o outro sim, vale o outro.
  // O beiral (−Z local) vai para a parede de fora; na dúvida, acompanha o telhado do lado, e por fim fica perto de quem constrói.
  var FG = 0;
  function beiral(q, cx, cz, a) {
    var g, m = 0, mv = -1, v, x, z, p;
    for (g = 0; g < 4; g++) {
      x = cx - FX[g]; z = cz - FZ[g]; v = g === ant.quad ? 0.5 : 0;
      p = q.corpo[aresta(q, cx, cz, g) + (a - 1) * q.nE]; if (p && p.o.F.suporta) v += 2;
      if (!dentroDoLote(q, x, z) || !q.laje[z * q.nx + x + a * q.nC]) v += 1;
      for (var s = -1; s < 2; s += 2) { x = cx + LX[g] * s; z = cz + LZ[g] * s; p = dentroDoLote(q, x, z) ? q.laje[z * q.nx + x + a * q.nC] : null; if (p && p.o.F.fam === 'telhado' && p.giro === g) v += 1.2; }
      if (v > mv) { mv = v; m = g; }
    }
    return m;
  }
  function mirarLaje(F, q, a, cx, cz) {
    var cima = _d.y > 0.02, a0 = cima || (F.fam === 'telhado' && a === 0) ? a + 1 : a, A = S.alvo, g = quadrante(0), k;
    if (cima) { noPlano(nivel(q, a + 1, 0) + 0.2); if (pt.bate) { cx = limitar(Math.floor((pt.x - q.x0) / CEL), 0, q.nx - 1); cz = limitar(Math.floor((pt.z - q.z0) / CEL), 0, q.nz - 1); } }
    a0 = Math.min(a0, 2);
    if (F.fam === 'telhado') { FG = (beiral(q, cx, cz, a0) + S.giros) % 4; } else FG = 0;
    if (tentar(F, cx, cz, a0, FG)) return;
    k = A.motivo;
    if (k === 'ocupada' && (tentar(F, cx + FX[g], cz + FZ[g], a0, FG) || (a0 === a && a < 2 && tentar(F, cx, cz, a + 1, 0)))) return;
    if (k === 'apoio' && a0 > 0 && a0 !== a && F.fam === 'piso' && !cima && tentar(F, cx, cz, a, 0)) return;
    tentar(F, cx, cz, a0, FG); A.motivo = k;
  }
  function mirarAresta(F, q, a, ux, uz) {
    var P = Jogador.pos, fx = -Math.sin(Jogador.yaw), fz = -Math.cos(Jogador.yaw), melhor = 1e9, m = -1, r = F.camada === 'folha' ? 2 : 1, i, j, e, d, A = S.alvo, px = (P.x - q.x0) / CEL, pz = (P.z - q.z0) / CEL, achouVao = false, cx, cz, g;
    // candidatas: as linhas da grade em volta do ponto. e = índice da aresta no térreo
    for (j = Math.floor(uz) - r; j <= Math.floor(uz) + r + 1; j++) for (i = Math.floor(ux) - r; i <= Math.floor(ux) + r; i++) if (i >= 0 && i < q.nx && j >= 0 && j <= q.nz && S.eixo !== 1) avaliar(j * q.nx + i, i + 0.5, j, 0, Math.abs(fz));
    for (j = Math.floor(uz) - r; j <= Math.floor(uz) + r; j++) for (i = Math.floor(ux) - r; i <= Math.floor(ux) + r + 1; i++) if (j >= 0 && j < q.nz && i >= 0 && i <= q.nx && S.eixo !== 0) avaliar(q.nH + j * (q.nx + 1) + i, i, j + 0.5, 1, Math.abs(fx));
    if (m < 0) { A.motivo = 'fora'; A.cx = limitar(Math.floor(ux), 0, q.nx - 1); A.cz = limitar(Math.floor(uz), 0, q.nz - 1); A.andar = a; A.giro = 0; A.h = baseDaVista(F, 0, 0, a); return; }
    ant.ar = m;
    // a frente da peça fica para o lado de quem constrói
    if (m < q.nH) { cx = m % q.nx; cz = Math.floor(m / q.nx); g = pz >= cz ? 0 : 2; if (g === 2) cz--; if (cz < 0) { cz = 0; g = 0; } if (cz >= q.nz) { cz = q.nz - 1; g = 2; } } else { m -= q.nH; cx = m % (q.nx + 1); cz = Math.floor(m / (q.nx + 1)); g = px >= cx ? 1 : 3; if (g === 3) cx--; if (cx < 0) { cx = 0; g = 1; } if (cx >= q.nx) { cx = q.nx - 1; g = 3; } }
    if (F.dois) { // 4 m: cresce para o lado em que o ponto cai na célula
      d = g % 2 ? (uz - cz - 0.5) * LZ[g] : (ux - cx - 0.5) * LX[g];
      if (d < 0) { cx -= LX[g]; cz -= LZ[g]; } if (!dentroDoLote(q, cx, cz)) { cx += LX[g]; cz += LZ[g]; } else if (!dentroDoLote(q, cx + LX[g], cz + LZ[g])) { cx -= LX[g]; cz -= LZ[g]; }
    }
    a = Math.min(a, F.camada === 'corpo' && BAIXAS[F.fam] ? 2 : 1);
    if (F.camada === 'folha') { d = q.corpo[aresta(q, cx, cz, g) + a * q.nE]; if (d && d.o.F.fam === 'vao') { cx = d.cx; cz = d.cz; g = d.giro; } }       // a porta acompanha o vão
    else if (F.camada !== 'mao') { // a face de fora (+Z) fica para o lado sem piso; se os dois lados são iguais, para quem constrói (a barricada, para longe)
      i = dentroDoLote(q, cx, cz) && temPiso(q, cx, cz, a) ? 1 : 0; j = dentroDoLote(q, cx - FX[g], cz - FZ[g]) && temPiso(q, cx - FX[g], cz - FZ[g], a) ? 1 : 0;
      if ((i > j || (i === j && F.fam === 'barricada')) && dentroDoLote(q, cx - FX[g], cz - FZ[g])) { cx -= FX[g]; cz -= FZ[g]; if (F.dois) { cx += LX[g]; cz += LZ[g]; } g = (g + 2) % 4; }
    }
    if (tentar(F, cx, cz, a, g)) return;
    d = A.motivo;
    if (d === 'ocupada' && a === 0 && F.suporta && _d.y > -0.12 && tentar(F, cx, cz, 1, g)) return;     // já há parede: olhando para cima, a de cima dela
    if (d === 'ocupada' && a === 0) tentar(F, cx, cz, 0, g);
    A.motivo = d;

    function avaliar(e, x, z, eixo, frente) {
      var dx = Math.max(0, Math.abs(ux - x) - (eixo ? 0 : 0.5)), dz = Math.max(0, Math.abs(uz - z) - (eixo ? 0.5 : 0)), v = Math.sqrt(dx * dx + dz * dz) - frente * 0.3 - (e === ant.ar ? 0.16 : 0), p;
      if (F.camada === 'folha') { p = q.corpo[e + Math.min(a, 1) * q.nE]; p = !!p && p.o.F.fam === 'vao' && !q.folha[e + Math.min(a, 1) * q.nE]; if (p && !achouVao) { achouVao = true; melhor = 1e9; } else if (!p && achouVao) return; }
      if (v < melhor) { melhor = v; m = e; }
    }
  }
  function temPiso(q, cx, cz, a) { var c = cz * q.nx + cx; return !!q.laje[c + a * q.nC] || (a === 0 && !!q.fund[c]); }
  /** A peça sob o retículo, para consertar e desmontar. */
  var bateu = 0;
  function mirarPeca(vidro) {
    var L = lotes[S.lote].pecas, i, k, C, b, t, md = 1e9, m = null, q = lotes[S.lote], P = Jogador.pos, pula;
    Jogador.raioDaCamera(_o, _d);
    pula = Math.max(0, (P.x - _o.x) * _d.x + (P.y + 1.4 - _o.y) * _d.y + (P.z - _o.z) * _d.z);
    for (i = 0; i < L.length; i++) {
      if ((L[i].x - P.x) * (L[i].x - P.x) + (L[i].z - P.z) * (L[i].z - P.z) > 49) continue;
      C = caixasDe(L[i].o.F);
      for (k = 0; k < C.length; k++) {
        if (C[k][6] === 1 && !vidro) continue;
        b = noMundo(aberta(L[i]) ? (L[i].o.F.fam === 'portao' ? VERGA : L[i].dados.a < 0 ? ABERTA2 : ABERTA) : C[k], q, L[i].cx, L[i].cz, L[i].y, L[i].giro);
        t = fura(b, pula);
        if (t >= 0 && t < md - (L[i].o.F.camada === 'extra' || L[i].o.F.camada === 'folha' ? 0.1 : 0)) { md = t; m = L[i]; }
      }
    }
    bateu = md; return md < pula + 5.5 ? m : null;
  }
  function fura(b, de) {
    var t0 = de - 0.3, t1 = 60, e, o, d, a, c, k;
    for (e = 0; e < 3; e++) {
      o = e === 0 ? _o.x : e === 1 ? _o.y : _o.z; d = e === 0 ? _d.x : e === 1 ? _d.y : _d.z;
      if (Math.abs(d) < 1e-7) { if (o < b[e] || o > b[e + 3]) return -1; continue; }
      a = (b[e] - o) / d; c = (b[e + 3] - o) / d; if (a > c) { k = a; a = c; c = k; }
      if (a > t0) t0 = a; if (c < t1) t1 = c;
    }
    return t0 <= t1 ? t0 : -1;
  }

  // ── fazer: 1 s para colocar e consertar, 1,5 s para desmontar ─────────────────────────────
  var TEMPO = { colocar: 1, consertar: 1, desmontar: 1.5 };
  function comecar() {
    var A = S.alvo, p = S.foco;
    if (S.ferr === 'colocar') {
      if (A.motivo) { negar(); return; }
      S.faz = { que: 'colocar', t: 0, x: 0, z: 0, id: A.F.id, a: [A.lote, A.cx, A.cz, A.andar, A.giro] };
    } else {
      if (!p) { negar(); return; }
      if (S.ferr === 'consertar') { if (p.vida >= p.o.F.vida || conta(p.o.F.custo[0][0]) < 1) { negar(); return; } }
      else if (S.marcada !== p || S.marcaT <= 0) { S.marcada = p; S.marcaT = 2; som('menu', 'menu', 0.8); return; }
      S.faz = { que: S.ferr, t: 0, x: 0, z: 0, p: p, bate: 0 };
    }
    S.faz.x = Jogador.pos.x; S.faz.z = Jogador.pos.z; S.faz.bate = 0;
  }
  function andarObra(dt) {
    var f = S.faz, k, p, dx, dz;
    if (!f) return;
    dx = Jogador.pos.x - f.x; dz = Jogador.pos.z - f.z;
    if (dx * dx + dz * dz > 9 || (f.p && !existe(f.p))) { S.faz = null; Hud.progresso(-1); return; }
    f.t += dt; f.bate -= dt; k = f.t / TEMPO[f.que];
    if (f.bate <= 0 && k < 0.8) { f.bate = 0.42; som('golpe-madeira', 'golpe-madeira', 0.35, Jogador.pos.x, Jogador.pos.z); }
    if (k < 1) { Hud.progresso(k, tx('fazendo')[f.que], f.que === 'colocar' ? 'martelo' : f.que === 'consertar' ? 'martelo' : 'pe-de-cabra'); return; }
    S.faz = null; Hud.progresso(-1); S.solta = 0.12; S.relogio = 0;
    if (f.que === 'colocar') {
      p = por(f.id, f.a[0], f.a[1], f.a[2], f.a[3], f.a[4]);
      if (!p) { negar(); return; }
      som('obra-coloca', p.o.F.som === 'metal' ? 'golpe-metal' : 'golpe-madeira', 0.9, p.x, p.z); Eventos.emitir('barulho', p.x, p.z, 15, 'obra');
      if (Efeitos.soltar) Efeitos.soltar('poeira', 4, p.x, p.y + 0.15, p.z, 0, 0.4, 0, 1.3, 1);
    } else if (f.que === 'consertar') { if (consertar(f.p)) { som('obra-conserta', 'golpe-metal', 0.8, f.p.x, f.p.z); Eventos.emitir('barulho', f.p.x, f.p.z, 15, 'obra'); } else negar(); } else {
      p = f.p; S.marcada = null; tirar(p, 'desmontada'); som('obra-desmonta', 'impacto-madeira', 1, p.x, p.z); Eventos.emitir('barulho', p.x, p.z, 20, 'obra');
    }
    Tela.pintar(true);
  }
  function trocarPeca(passo) { S.peca = (S.peca + LISTA.length + passo) % LISTA.length; S.ferr = 'colocar'; S.giros = 0; S.eixo = -1; S.relogio = 0; ant.cel = ant.ar = -1; som('menu', 'menu', 0.7); }
  function trocarFerramenta() { S.ferr = S.ferr === 'colocar' ? 'consertar' : S.ferr === 'consertar' ? 'desmontar' : 'colocar'; S.marcada = null; som('menu', 'menu', 0.8); }
  function girar() {
    var F = LISTA[S.peca], q = lotes[S.lote];
    if (S.ferr !== 'colocar') return;
    // parede: o botão troca a direção da grade e ela fica presa; o resto dá um quarto de volta
    if (F.aresta) S.eixo = S.alvo.giro % 2 ? 0 : 1; else S.giros = (S.giros + 1) % 4;
    if (F.aresta) ant.ar = -1; som('menu', 'menu', 0.8);
  }
  function modoObra(dt) {
    var l = loteEm(Jogador.pos.x, Jogador.pos.z, 2.5), E = Entrada;
    if (l !== S.lote || (typeof Sobrevivencia !== 'undefined' && Sobrevivencia.morto)) { sair(); if (l < 0) Hud.aviso(tx('saiu'), 2); return; }
    if (E.apertou('sair-obra')) { if (S.catalogo) Tela.catalogo(false); else { sair(); return; } }
    if (E.apertou('catalogo')) Tela.catalogo(!S.catalogo);
    if (E.apertou('peca-proxima')) trocarPeca(1);
    if (E.apertou('peca-anterior')) trocarPeca(-1);
    if (E.apertou('ferramenta')) trocarFerramenta();
    if (E.apertou('girar')) girar();
    S.pulso += dt; S.solta -= dt; S.relogio -= dt; if (S.nega > 0) S.nega -= dt; if (S.marcaT > 0) { S.marcaT -= dt; if (S.marcaT <= 0) S.marcada = null; }
    var tocou = E.apertou('colocar');
    if (S.ferr === 'colocar') { S.foco = null; mirar(); } else S.foco = S.marcada && S.marcaT > 0 && existe(S.marcada) ? S.marcada : mirarPeca();
    if (tocou && S.catalogo) Tela.catalogo(false);
    else if (!S.faz && !S.catalogo && !Jogador.subindo) {
      if (tocou) comecar();
      // dedo parado no botão: segue pondo, uma atrás da outra, enquanto couber
      else if (S.ferr === 'colocar' && S.solta <= 0 && !S.alvo.motivo && E.acao('colocar')) comecar();
      else if (S.ferr === 'consertar' && S.solta <= 0 && S.foco && S.foco.vida < S.foco.o.F.vida && E.acao('colocar') && conta(S.foco.o.F.custo[0][0]) > 0) comecar();
    }
    andarObra(dt); Vista.passo(dt); Tela.pintar(false);
  }

  // ── o que se vê: o fantasma e a grade ────────────────────────────────────────────────────
  var Vista = (function () {
    var f = null, g = null, gp, gc, chave = '', n = 0, RAIO = 4;
    function iniciar() {
      f = new THREE.Mesh(Malhas.caixa(0.1, 0.1, 0.1, 0xffffff), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -30 }));
      f.name = 'base-fantasma'; f.visible = false; f.renderOrder = 3; Palco.cena.add(f);
      var geo = new THREE.BufferGeometry(), T = 6 * 4 * (2 * RAIO + 2) * 2 * 2;
      geo.setAttribute('position', gp = new THREE.BufferAttribute(new Float32Array(T * 3), 3)); geo.setAttribute('color', gc = new THREE.BufferAttribute(new Float32Array(T * 4), 4));
      gp.setUsage(THREE.DynamicDrawUsage); gc.setUsage(THREE.DynamicDrawUsage);
      g = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      g.name = 'base-grade'; g.visible = false; g.frustumCulled = false; g.renderOrder = 2; Palco.cena.add(g);
    }
    function risco(x0, z0, x1, z1, larg, y, r, gg, b, a0, a1) {
      var dx = x1 - x0, dz = z1 - z0, L = Math.sqrt(dx * dx + dz * dz) || 1, px = -dz / L * larg, pz = dx / L * larg, P = gp.array, C = gc.array;
      function v(x, z, a) { var i = n * 3, j = n * 4; P[i] = x; P[i + 1] = y; P[i + 2] = z; C[j] = r; C[j + 1] = gg; C[j + 2] = b; C[j + 3] = a; n++; }
      v(x0 - px, z0 - pz, a0); v(x1 - px, z1 - pz, a1); v(x1 + px, z1 + pz, a1); v(x0 - px, z0 - pz, a0); v(x1 + px, z1 + pz, a1); v(x0 + px, z0 + pz, a0);
    }
    /** A grade em volta de onde se aponta, na altura do piso em que se está; some para as pontas. O limite do terreno é amarelo. */
    function grade(q, cx, cz, y) {
      var ch = q.i + '|' + cx + '|' + cz + '|' + Math.round(y * 20), i, k, x, z, a, b;
      if (ch === chave) return; chave = ch; n = 0;
      function forca(i2, k2) { var d = Math.sqrt((i2 - cx - 0.5) * (i2 - cx - 0.5) + (k2 - cz - 0.5) * (k2 - cz - 0.5)) / (RAIO + 0.5); return d >= 1 ? 0 : (1 - d * d) * 0.42; }
      for (i = Math.max(0, cx - RAIO); i <= Math.min(q.nx, cx + RAIO + 1); i++) for (k = Math.max(0, cz - RAIO); k <= Math.min(q.nz, cz + RAIO + 1); k++) {
        x = q.x0 + i * CEL; z = q.z0 + k * CEL; a = forca(i, k);
        if (i < q.nx && i <= cx + RAIO) { b = forca(i + 1, k); if (a + b > 0) { if (k === 0 || k === q.nz) risco(x, z, x + CEL, z, 0.06, y, 0.8, 0.45, 0.03, Math.min(1, a * 2.2), Math.min(1, b * 2.2)); else risco(x, z, x + CEL, z, 0.018, y, 0.9, 0.85, 0.65, a, b); } }
        if (k < q.nz && k <= cz + RAIO) { b = forca(i, k + 1); if (a + b > 0) { if (i === 0 || i === q.nx) risco(x, z, x, z + CEL, 0.06, y, 0.8, 0.45, 0.03, Math.min(1, a * 2.2), Math.min(1, b * 2.2)); else risco(x, z, x, z + CEL, 0.018, y, 0.9, 0.85, 0.65, a, b); } }
      }
      gp.needsUpdate = gc.needsUpdate = true; g.geometry.setDrawRange(0, n);
    }
    function pintar(r, gg, b, er, eg, eb, op) { f.material.color.setRGB(r, gg, b); f.material.emissive.setRGB(er, eg, eb); f.material.opacity = op; }
    function virar(p, q) { f.rotation.y += Math.PI; f.position.x -= FX[p.giro] * 2; f.position.z -= FZ[p.giro] * 2; }
    function passo() {
      var A = S.alvo, q = lotes[S.lote], p = S.foco, F, y, on = 0.5 + 0.5 * Math.sin(S.pulso * 5), cx, cz, fz = S.faz;
      if (fz && fz.que === 'colocar') { F = ficha(fz.id); cx = fz.a[1]; cz = fz.a[2]; y = S.vistaY; pintar(0.7, 1, 0.75, 0.02, 0.12, 0.04, 0.6 + 0.4 * Math.min(1, fz.t)); }
      else if (S.ferr === 'colocar') {
        F = A.F; cx = A.cx; cz = A.cz; y = nivel(q, A.andar, A.h); S.vistaY = y;
        if (A.motivo) pintar(1, 0.25, 0.2, 0.3 + (S.nega > 0 ? 0.3 : 0), 0.02, 0.01, 0.5); else if (A.troca) pintar(0.6, 0.85, 1, 0.02, 0.1, 0.25, 0.7); else pintar(0.55, 1, 0.55, 0.02, 0.16 + 0.05 * on, 0.03, 0.66);
        f.position.set(q.x0 + (cx + 0.5) * CEL, y + (F.camada === 'laje' ? 0.03 : 0.005), q.z0 + (cz + 0.5) * CEL); f.rotation.set(0, A.giro * Math.PI / 2, 0); if (F.camada === 'corpo' && !F.dois && !dentroDoLote(q, cx - FX[A.giro], cz - FZ[A.giro])) virar(A, q); f.scale.setScalar(A.troca ? 1.012 : 1);
        f.geometry = geoSolta(F, variacaoDe(F, null, cx, cz, A.andar));
      } else if (p) {
        F = p.o.F; cx = p.cx; cz = p.cz; y = p.y;
        if (S.ferr === 'desmontar') { if (S.marcada === p) pintar(1, 0.3, 0.2, 0.45 + 0.25 * on, 0.05, 0.02, 0.75); else pintar(1, 0.6, 0.3, 0.22, 0.07, 0.01, 0.55); } else pintar(0.7, 0.85, 1, 0.03, 0.12, 0.25, 0.55);
        f.position.set(q.x0 + (cx + 0.5) * CEL, y + (F.camada === 'laje' ? 0.015 : 0), q.z0 + (cz + 0.5) * CEL); f.rotation.set(0, p.rumo, 0); f.scale.setScalar(1); f.geometry = geoSolta(F, variacaoDe(F, p, cx, cz, p.andar)); if (p.o.vira < 0) virar(p, q);
        if (F.camada === 'folha' && p.dados.a) { f.geometry = daFabrica(F, 0, 0, true); folhaNoLugar(f, p, p.dados.a); }
      }
      f.visible = !!F && (S.ferr === 'colocar' || !!p);
      if (!F) { cx = Math.floor((Jogador.pos.x - q.x0) / CEL); cz = Math.floor((Jogador.pos.z - q.z0) / CEL); }
      grade(q, cx, cz, (Jogador.pos.y < chaoDe(q) + 0.6 ? chaoDe(q) : Jogador.pos.y) + 0.035); g.visible = true;
    }
    return { iniciar: iniciar, passo: passo, esconder: function () { if (f) f.visible = g.visible = false; chave = ''; }, get malhas() { return [f, g]; } };
  })();

  // ── os botões e o catálogo ───────────────────────────────────────────────────────────────
  // Os botões nascem no 12-toque (posição, dedo e espelho de canhoto são de lá); o que está escrito neles é daqui.
  var Tela = (function () {
    var E = null, visto = {}, aba = 'estrutura', GRUPOS = ['estrutura', 'aberturas', 'telhado', 'defesa', 'funcional'], retratos = {};
    var DESENHO = {
      colocar: '<path d="M3 21l8.500-8.500M9 6l3.500-3.500 9 4.500-2.500 2.500-2-.5-2.500 2.500L10 8z"/>',
      consertar: '<path d="M20.500 6.500l-3.700 1.200-2-2L16 2.500a5.500 5.500 0 0 0-7 7L2.500 16a2.500 2.500 0 0 0 0 3.500l2 2a2.500 2.500 0 0 0 3.500 0l6.500-6.500a5.500 5.500 0 0 0 6-8.500z"/>',
      desmontar: '<path d="M4 21L17 8M17 8l-3-3c1.500-2 4-2.500 6-1.500M17 8l3 3c2-1.500 2.500-4 1.500-6M8 13l3 3"/>',
    };
    var CSS = '#toque .botao.ob span{pointer-events:none}'
      + '#toque .ob-colocar{border-width:3px;border-color:rgba(240,233,212,.7)}#toque .ob-colocar span{position:absolute;top:calc(100% + 3px);left:50%;transform:translateX(-50%);font:700 max(12px,13px*var(--k))/1 var(--letra);white-space:nowrap;color:var(--creme);text-shadow:0 1px 2px #000,0 0 4px #000}'
      + '#toque .ob-colocar.nao{border-color:rgba(255,107,74,.75);color:#ffb39f}#toque .ob-colocar.risco{border-color:var(--perigo);color:var(--perigo)}'
      + '#toque .ob-peca-anterior,#toque .ob-peca-proxima,#toque .ob-catalogo,#toque .ob-sair-obra{border-radius:6px}#toque .ob-sair-obra{gap:calc(5px*var(--k));font:800 calc(15px*var(--k))/1 var(--letra)}'
      + '#toque .ob-catalogo{gap:calc(6px*var(--k));padding:0 calc(6px*var(--k));font:800 max(12px,13px*var(--k))/1.05 var(--letra);text-align:left}#toque .ob-catalogo canvas{width:calc(38px*var(--k));height:calc(34px*var(--k));flex:none;pointer-events:none}'
      + '.ob-topo,.ob-custo,.ob-por{position:absolute;left:50%;transform:translateX(-50%);white-space:nowrap;pointer-events:none;display:none;font-family:var(--letra);font-weight:700;color:var(--creme);text-shadow:0 1px 2px #000,0 0 5px rgba(0,0,0,.7)}'
      + '.ob-topo{top:calc(40px*var(--k) + env(safe-area-inset-top));font-size:max(12px,14px*var(--k));padding:calc(4px*var(--k)) calc(12px*var(--k));background:rgba(10,17,15,.6);border-left:4px solid var(--placa)}'
      + '.ob-custo{bottom:calc(60px*var(--k) + env(safe-area-inset-bottom));font-size:max(12px,13px*var(--k));display:none;gap:calc(10px*var(--k))}.ob-custo span{display:inline-flex;align-items:center;gap:3px}.ob-custo .it{width:calc(18px*var(--k));height:calc(18px*var(--k))}.ob-custo .falta{color:var(--perigo)}'
      + '.ob-por{bottom:calc(84px*var(--k) + env(safe-area-inset-bottom));font-size:max(12px,14px*var(--k));padding:calc(3px*var(--k)) calc(10px*var(--k));background:rgba(10,17,15,.66);border-left:3px solid var(--perigo)}.ob-por.bom{border-color:var(--placa)}.ob-por:empty{visibility:hidden}'
      + 'body.em-obra .ob-topo,body.em-obra .ob-por{display:block}body.em-obra .ob-custo{display:flex}body.em-obra #objetivo,body.em-obra #mira .traco,body.em-obra #barulho,body.em-obra #marca-objetivo{visibility:hidden}'
      + '.ob-cat{position:absolute;left:50%;top:calc(34px*var(--k));transform:translateX(-50%);width:min(96vw,calc(690px*var(--k)));height:calc(312px*var(--k));display:none;z-index:3;background:rgba(14,22,19,.95);border:2px solid rgba(240,233,212,.35);border-radius:6px;font-family:var(--letra);color:var(--creme)}'
      + '.ob-cat.aberto{display:flex}.ob-cat button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;touch-action:none}'
      + '.ob-abas{width:calc(112px*var(--k));display:flex;flex-direction:column;padding:calc(6px*var(--k)) 0;border-right:1px solid rgba(240,233,212,.2)}.ob-abas button{flex:1;text-align:left;padding-left:calc(12px*var(--k))!important;font-weight:800;font-size:calc(15px*var(--k));border-left:4px solid transparent!important}.ob-abas .atual{background:rgba(228,177,48,.16);border-left-color:var(--placa)!important;color:var(--placa)}'
      + '.ob-grade{flex:1;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(3,1fr);gap:calc(5px*var(--k));padding:calc(7px*var(--k)) calc(54px*var(--k)) calc(7px*var(--k)) calc(7px*var(--k))}'
      + '.ob-carta{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:space-between;background:rgba(240,233,212,.08)!important;border:2px solid rgba(240,233,212,.16)!important;border-radius:5px;padding:calc(3px*var(--k)) 2px!important;overflow:hidden}'
      + '.ob-carta canvas{width:calc(56px*var(--k));height:calc(46px*var(--k))}.ob-carta b{font-size:max(12px,13px*var(--k));line-height:1.02;text-align:center}.ob-carta .c{display:flex;gap:calc(5px*var(--k));font-size:max(12px,12px*var(--k));font-weight:700;color:var(--suave);height:calc(17px*var(--k))}'
      + '.ob-carta .c u{display:inline-flex;align-items:center;text-decoration:none}.ob-carta .c .it{width:calc(16px*var(--k));height:calc(16px*var(--k))}.ob-carta .c .falta{color:var(--perigo)}.ob-carta i{position:absolute;right:4px;top:2px;font:800 max(12px,12px*var(--k))/1.2 var(--letra);color:var(--placa)}'
      + '.ob-carta.sem canvas,.ob-carta.sem b{opacity:.5}.ob-carta.atual{border-color:var(--placa)!important}.ob-carta.dedo,.ob-abas .dedo,.ob-x.dedo{background:rgba(240,233,212,.3)!important}'
      + '.ob-x{position:absolute;right:0;top:0;width:calc(48px*var(--k));height:calc(48px*var(--k))}.ob-x svg{width:55%;height:55%;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}';
    function novo(tag, classe, pai) { var e = document.createElement(tag); e.className = classe; pai.appendChild(e); return e; }
    function iniciar() {
      var pai = $('toque'), css = document.createElement('style'), i, dedo = null;
      css.textContent = CSS; document.head.appendChild(css);
      E = { topo: novo('div', 'ob-topo', pai), por: novo('div', 'ob-por', pai), custo: novo('div', 'ob-custo', pai), cat: novo('div', 'ob-cat', pai), b: {} };
      E.abas = novo('div', 'ob-abas', E.cat); E.grade = novo('div', 'ob-grade', E.cat); i = novo('button', 'ob-x', E.cat); i.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>'; i.setAttribute('aria-label', tx('fechar2'));
      GRUPOS.forEach(function (g) { var b = novo('button', '', E.abas); b.textContent = tx('grupos')[g]; b.setAttribute('data-aba', g); });
      // o dedo escolhe ao levantar, no mesmo lugar em que encostou; nada passa para o jogo embaixo
      E.cat.addEventListener('pointerdown', protegido(function (ev) { ev.preventDefault(); ev.stopPropagation(); dedo = ev.target.closest('button'); if (dedo) dedo.classList.add('dedo'); }, 'catalogo'));
      E.cat.addEventListener('pointermove', function (ev) { ev.stopPropagation(); });
      E.cat.addEventListener('pointercancel', function (ev) { ev.stopPropagation(); if (dedo) dedo.classList.remove('dedo'); dedo = null; });
      E.cat.addEventListener('pointerup', protegido(function (ev) {
        ev.stopPropagation(); var b = dedo, sob = document.elementFromPoint(ev.clientX, ev.clientY); dedo = null;
        if (!b) return; b.classList.remove('dedo');
        if (!sob || sob.closest('button') !== b) return;
        if (b.hasAttribute('data-aba')) { aba = b.getAttribute('data-aba'); som('menu', 'menu', 0.8); encher(); }
        else if (b.hasAttribute('data-peca')) { S.peca = ficha(b.getAttribute('data-peca')).i; trocarPeca(0); catalogo(false); pintar(true); }
        else catalogo(false);
      }, 'catalogo'));
    }
    function botao(acao) { return E.b[acao] || (E.b[acao] = $('toque').querySelector('.botao[data-acao="' + acao + '"]')); }
    function escrever(ch, el, html) { if (visto[ch] === html || !el) return; visto[ch] = html; el.innerHTML = html; }
    function nomeItem(id) { var I = Dados.item(id); return I ? I.nome : id; }
    function icone(id) { return typeof Icones !== 'undefined' ? Icones.html(id) : ''; }

    /** Retrato da peça num canvas: a própria malha, vista de quina, do fundo para a frente. */
    function retrato(F) {
      if (retratos[F.id]) return retratos[F.id];
      var c = document.createElement('canvas'), M = malhaDe(F, 0), I = M.ind[0], T = [], i, k, W = c.width = 132, H = c.height = 108, g = c.getContext('2d'), ya = F.aresta || F.camada === 'folha' ? 0.5 : 0.72, ca = Math.cos(ya), sa = Math.sin(ya), pi = 0.42, cp = Math.cos(pi), sp = Math.sin(pi), x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, fundo = F.fam === 'fundacao' ? -0.02 : -9;
      function tela(v) { var x = M.p[v * 3], y = Math.max(fundo, M.p[v * 3 + 1]), z = M.p[v * 3 + 2], q = x * ca - z * sa, w = x * sa + z * ca; return [q, -(y * cp - w * sp), w * cp + y * sp]; }
      for (i = 0; i < I.length; i += 3) {
        var a = tela(I[i]), b = tela(I[i + 1]), d = tela(I[i + 2]);
        if ((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) >= 0) continue;            // de costas
        var n = I[i] * 3, l = 0.42 + 0.34 * Math.max(0, M.n[n + 1]) + 0.36 * Math.max(0, M.n[n] * -0.35 + M.n[n + 2] * 0.94);
        T.push([a, b, d, (a[2] + b[2] + d[2]) / 3, cor(M.c[n] * l), cor(M.c[n + 1] * l), cor(M.c[n + 2] * l)]);
        for (k = 0; k < 3; k++) { x0 = Math.min(x0, T[T.length - 1][k][0]); x1 = Math.max(x1, T[T.length - 1][k][0]); y0 = Math.min(y0, T[T.length - 1][k][1]); y1 = Math.max(y1, T[T.length - 1][k][1]); }
      }
      T.sort(function (p, q) { return p[3] - q[3]; });
      var e = Math.min((W - 8) / (x1 - x0), (H - 8) / (y1 - y0), 60), ox = W / 2 - (x0 + x1) / 2 * e, oy = H / 2 - (y0 + y1) / 2 * e;
      for (i = 0; i < T.length; i++) {
        g.beginPath(); for (k = 0; k < 3; k++) g.lineTo(T[i][k][0] * e + ox, T[i][k][1] * e + oy); g.closePath();
        g.fillStyle = g.strokeStyle = 'rgb(' + T[i][4] + ',' + T[i][5] + ',' + T[i][6] + ')'; g.lineWidth = 0.8; g.fill(); g.stroke();
      }
      return (retratos[F.id] = c);
      function cor(v) { return Math.round(255 * Math.min(1, Math.pow(Math.max(0, v * 1.9), 0.4545))); }
    }
    function copia(F, el) { var o = retrato(F); el.width = o.width; el.height = o.height; el.getContext('2d').drawImage(o, 0, 0); }

    function encher() {
      var L = LISTA.filter(function (F) { return F.D.grupo === aba; }), i, bs = E.abas.children, h = '';
      for (i = 0; i < bs.length; i++) bs[i].className = bs[i].getAttribute('data-aba') === aba ? 'atual' : '';
      L.forEach(function (F) {
        var n = quantas(F), lim = F.limite ? F.limite - contar(lotes[S.lote], F.id) : 99, q = Math.min(n, lim);
        h += '<button class="ob-carta' + (q < 1 ? ' sem' : '') + (F.i === S.peca ? ' atual' : '') + '" data-peca="' + F.id + '" aria-label="' + F.D.nome + ', ' + (q > 0 ? com(tx('da'), { n: q }) : tx(lim < 1 ? 'm' : 'naoDa')) + '"><canvas></canvas><b>' + F.D.nome + '</b><span class="c">'
          + F.custo.map(function (c) { return '<u' + (conta(c[0]) < c[1] ? ' class="falta"' : '') + '>' + icone(c[0]) + c[1] + '</u>'; }).join('') + '</span>' + (q > 0 ? '<i>×' + (q > 98 ? '99' : q) + '</i>' : '') + '</button>';
      });
      E.grade.innerHTML = h;
      L.forEach(function (F, k) { copia(F, E.grade.children[k].firstChild); });
    }
    function catalogo(v) {
      S.catalogo = v; E.cat.classList.toggle('aberto', v); som(v ? 'mochila-abre' : 'mochila-fecha', 'menu', 0.6);
      if (v) { aba = LISTA[S.peca].D.grupo; encher(); }
    }
    function pares(L, gasta) { return L.map(function (c) { var n = conta(c[0]); return '<span' + (gasta && n < c[1] ? ' class="falta"' : '') + '>' + icone(c[0]) + nomeItem(c[0]) + ' ' + (gasta ? n + '/' : '') + c[1] + '</span>'; }).join(''); }
    var relogio = 0;
    function pintar(ja) {
      if (!E) return;
      relogio -= 0.033; if (!ja && relogio > 0) return; relogio = 0.12;
      var q = lotes[S.lote], F = LISTA[S.peca], A = S.alvo, p = S.foco, m = '', bom = false, c = '', b = botao('colocar'), f = S.ferr;
      escrever('topo', E.topo, com(tx('obra'), { l: tx('lotes')[q.id] || q.id, n: q.pecas.length, m: MAX }));
      if (visto.ferr !== f + (A.troca ? 1 : 0)) { visto.ferr = f + (A.troca ? 1 : 0); b.querySelector('svg').innerHTML = DESENHO[f]; m = f === 'colocar' && A.troca ? tx('melhorar') : tx('ferr')[f]; b.querySelector('[data-texto]').textContent = m; b.setAttribute('aria-label', m); botao('girar').style.visibility = f === 'colocar' ? '' : 'hidden'; m = ''; }
      if (visto.peca !== F.id) {
        visto.peca = F.id; b = botao('catalogo'); if (!b.querySelector('canvas')) b.insertBefore(document.createElement('canvas'), b.firstChild);
        copia(F, b.querySelector('canvas')); b.querySelector('[data-texto]').textContent = F.D.nome; b.setAttribute('aria-label', F.D.nome); b = botao('sair-obra'); b.querySelector('[data-texto]').textContent = tx('sair');
      }
      if (f === 'colocar') { c = pares(F.custo, true); m = A.motivo && !S.faz ? tx('m')[A.motivo] : ''; }
      else if (!p) m = tx('nada');
      else if (f === 'consertar') { m = p.o.F.D.nome + ' · ' + com(tx('vida'), { a: Math.ceil(p.vida), b: p.o.F.vida }); bom = true; c = p.vida < p.o.F.vida ? pares([[p.o.F.custo[0][0], 1]], true) : '<span>' + tx('inteira') + '</span>'; }
      else { bom = S.marcada !== p; m = bom ? p.o.F.D.nome : tx('confirma'); c = '<span>' + tx('volta').replace('{x}', '') + '</span>' + pares(devolucao(p), false); }
      escrever('por', E.por, m); escrever('custo', E.custo, c);
      if (visto.bom !== bom) { visto.bom = bom; E.por.classList.toggle('bom', bom); }
      b = botao('colocar'); m = f === 'colocar' ? (A.motivo ? 'nao' : '') : f === 'desmontar' && p && S.marcada === p ? 'risco' : p ? '' : 'nao';
      if (visto.cor !== m) { visto.cor = m; b.classList.toggle('nao', m === 'nao'); b.classList.toggle('risco', m === 'risco'); }
    }
    return {
      iniciar: iniciar, pintar: pintar, catalogo: catalogo,
      abrir: function () { visto = {}; document.body.classList.add('em-obra'); }, fechar: function () { document.body.classList.remove('em-obra'); if (S.catalogo) catalogo(false); S.catalogo = false; },
    };
  })();

  // ── save ─────────────────────────────────────────────────────────────────────────────────
  // Cada peça em 7 letras: número (quanto passou da anterior), tipo (posição em `t`), cx, cz, andar·giro·h, vida (2). 400 peças = 2,8 KB.
  // `d` = o que a estrutura guarda, por posição na lista: [[i, dados], …]. Tipo desconhecido (peça que saiu do jogo) é pulado.
  var LETRAS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
  function guardar() {
    if (cru) return cru;                                     // o save ainda não pôde ser montado (tabela a caminho): volta como veio
    if (!lotes) return undefined;
    var t = [], r = { v: 1, s: serie, t: t, l: {} }, k;
    lotes.forEach(function (q) {
      if (!q.pecas.length) return;
      var s = '', d = [], antes = 0;
      q.pecas.forEach(function (p, i) {
        k = t.indexOf(p.id); if (k < 0) k = t.push(p.id) - 1;
        var salto = p.n - antes; antes = p.n;
        s += salto < 63 && salto >= 0 ? LETRAS[salto] : '_' + LETRAS[(p.n >> 12) & 63] + LETRAS[(p.n >> 6) & 63] + LETRAS[p.n & 63];
        s += LETRAS[k] + LETRAS[p.cx] + LETRAS[p.cz] + LETRAS[p.andar * 8 + p.giro * 2 + p.o.h] + LETRAS[(p.vida >> 6) & 63] + LETRAS[p.vida & 63];
        if (Object.keys(p.dados).length) d.push([i, p.dados]);
      });
      r.l[q.id] = d.length ? { p: s, d: d } : { p: s };
    });
    return Object.keys(r.l).length ? r : undefined;
  }
  function montar() {
    var d = cru, pulou = false;
    if (!d || !lerTabela()) return;
    cru = null; montarLotes();
    lotes.forEach(function (q) {
      var L = d.l[q.id], s = L && typeof L.p === 'string' ? L.p : '', i = 0, n = 0, conta2 = 0, feitas = [], k;
      function v() { var x = LETRAS.indexOf(s.charAt(i++)); return x < 0 ? 0 : x; }
      while (i + 6 < s.length && conta2 < MAX) {
        if (s.charAt(i) === '_') { i++; n = v() * 4096 + v() * 64 + v(); } else n += v();
        var F = ficha(d.t[v()]), cx = v(), cz = v(), a = v(), vida = v() * 64 + v(), ok = !!F && a < ANDARES * 8 && ocupar(F, q, cx, cz, a >> 3, (a >> 1) & 3);
        for (k = 0; ok && k < nOc; k++) if (q[F.camada][oc[k]]) ok = false;
        if (ok) { feitas.push(criar(F, q, cx, cz, a >> 3, (a >> 1) & 3, a & 1, n, limitar(vida, 1, F.vida), null)); if (n > serie) serie = n; } else { pulou = true; feitas.push(null); }
        conta2++;
      }
      (Array.isArray(L && L.d) ? L.d : []).forEach(function (e) { var p = Array.isArray(e) ? feitas[e[0]] : null; if (p && e[1] && typeof e[1] === 'object') { p.dados = JSON.parse(JSON.stringify(e[1])); if (p.dados.a) solidos(p); } });
      k = semApoio(q);
      if (pulou) k.forEach(apagar);                          // o que se apoiava numa peça que não existe mais
      if (q.pecas.length) { Sombra.sujar(q); q.pecas.slice().forEach(function (p) { avisar(p, 'carregar'); }); }
    });
    if (Number.isFinite(d.s) && d.s > serie) serie = d.s;
  }
  Eventos.ouvir('dados-prontos', function () { lerTabela(); montar(); });
  function limpar() {
    cru = null; serie = 0; sair();
    if (!lotes) return;
    Desenho.assumir(-1);
    lotes.forEach(function (q) {
      if (!q.pecas.length) return;
      while (q.pecas.length) { var p = q.pecas[q.pecas.length - 1]; apagar(p); }
      Sombra.sujar(q); if (typeof Vegetacao !== 'undefined' && Vegetacao.replantar) Vegetacao.replantar(q.x0, q.x1, q.z0, q.z1);
    });
  }

  Pedacos.obra(function (cx, cz) { return Sombra.geometria(cx, cz); });
  Jogador.registrarInteracao(oQueHa);
  Sistemas.registrar({
    nome: 'base', ordem: ORDEM,
    iniciar: function () { montarLotes(); lerTabela(); Desenho.iniciar(); Vista.iniciar(); Tela.iniciar(); },
    novaPartida: limpar,
    atualizar: function (dt) { if (S.ligado) modoObra(dt); Desenho.passo(dt); Sombra.passo(dt); },
    aoPausar: function (p) { if (p && S.ligado && S.faz) { S.faz = null; Hud.progresso(-1); } },
    salvar: guardar,
    carregar: function (d) { if (d && d.v === 1 && Array.isArray(d.t) && d.l && typeof d.l === 'object') { cru = d; montar(); } },
  });

  var vistaLotes = null;
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.base = {
    por: function (id, l, cx, cz, a, g) { return por(id, l, cx, cz, a, g, true); }, tirar: function (p, m) { return tirar(p, m || 'desmontada'); }, pecas: function (l) { return lotes[l].pecas; },
    /** Enche o terreno com casas de 2 andares, até `n` peças, só com o que as regras deixam. Devolve quantas ficaram. */
    encher: function (l, n) {
      var q = montarLotes()[l], a, x, z, i, bx, bz, L = 6; lerTabela();
      function p(id, cx, cz, an, g) { if (q.pecas.length < n) por(id, l, cx, cz, an, g || 0, true); }
      for (bz = 1; bz + L <= q.nz && q.pecas.length < n; bz += L + 1) for (bx = 1; bx + L <= q.nx && q.pecas.length < n; bx += L + 1) {
        for (z = 0; z < L; z++) for (x = 0; x < L; x++) p((x + z) % 3 ? 'fundacao-de-madeira' : 'fundacao-de-concreto', bx + x, bz + z, 0);
        for (a = 0; a < 2; a++) {
          for (i = 0; i < L; i++) {
            p(i === 2 && !a ? 'vao-de-madeira' : i % 2 ? 'janela-de-madeira' : 'parede-de-madeira', bx + i, bz, a, 0); p(i % 3 === 1 ? 'janela-de-metal' : 'parede-de-metal', bx + i, bz + L - 1, a, 2);
            p('parede-de-tijolo', bx, bz + i, a, 1); p(i % 2 ? 'janela-de-madeira' : 'parede-de-madeira', bx + L - 1, bz + i, a, 3); p('parede-de-madeira', bx + 2, bz + i, a, 3);
          }
          if (!a) p('porta-de-madeira', bx + 2, bz, 0, 0);
          for (var v = 0; v < 2; v++) for (z = 0; z < L; z++) for (x = 0; x < L; x++) if (a || x !== 4 || z < 1 || z > 2) p(a ? (z % 2 ? 'telhado-de-metal' : 'telhado-de-madeira') : 'piso-de-madeira', bx + x, bz + z, a + 1);
          if (!a) p('escada-de-madeira', bx + 4, bz + 1, 0, 0);
        }
      }
      return q.pecas.length;
    },
    estado: function () {
      var A = S.alvo, f = Vista.malhas;
      return { ligado: S.ligado, lote: S.lote, peca: LISTA.length ? LISTA[S.peca].id : '', ferr: S.ferr, motivo: A.motivo, alvo: [A.cx, A.cz, A.andar, A.giro], fazendo: S.faz ? S.faz.que : '', marcada: S.marcada ? S.marcada.n : 0, foco: S.foco ? S.foco.n : 0, catalogo: S.catalogo, fantasma: !!f[0] && f[0].visible,
        niveis: typeof Malhas.pecaDeBase === 'function', dono: Desenho.dono, triangulos: Desenho.triangulos, vertices: Desenho.vertices, pendentes: Desenho.pendentes, sombras: Sombra.feitas, pior: Desenho.pior() };
    },
    escolher: function (id) { S.peca = ficha(id).i; trocarPeca(0); }, desenhar: function () { Desenho.passo(0); Desenho.tudo(); Desenho.passo(0); }, porta: usarPorta, escada: usarEscada, terra: terra,
    semMonte: function (l) { var L = typeof Recursos !== 'undefined' && Recursos.estoque ? Recursos.estoque(l) : null; if (L) { L.length = 0; if (Recursos.mudou) Recursos.mudou(l); } },
    nomes: function () { lerTabela(); return LISTA.map(function (F) { return F.id; }); }, lotes: function () { return montarLotes().map(function (q) { return { id: q.id, x0: q.x0, z0: q.z0, nx: q.nx, nz: q.nz, y: chaoDe(q) }; }); }, conta: conta, ferir: ferir, barrando: barrando, coberto: coberto, dentro: function (x, y, z) { return !!Construcoes.dentro(x, y, z); },
    /** Até onde vai um tiro reto na horizontal, no máximo 6 m. */ tiro: function (x, y, z, dx, dz) { var b = { dist: 6 }; return Colisao.raio(x, y, z, dx, 0, dz, 6, b) ? b.dist : 6; }, impedimento: function (id, l, cx, cz, a, g) { return impedir(id, l, cx, cz, a, g, false); },
  };

  return {
    get lotes() { if (!vistaLotes || vistaLotes.length !== montarLotes().length) vistaLotes = lotes.map(function (q) { return { i: q.i, id: q.id, x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1, y: chaoDe(q) }; }); return vistaLotes; },
    loteEm: loteEm, pecas: function (l) { return montarLotes()[l] ? lotes[l].pecas : []; }, por: por, tirar: tirar, ferir: ferir, consertar: consertar, coberto: coberto, barrando: barrando, conta: conta, gastar: gastar, terra: terra,
    impedimento: function (id, l, cx, cz, andar, giro) { if (!lerTabela() || !montarLotes()[l]) return 'fora'; var m = impedir(id, l, cx, cz, andar || 0, (((giro || 0) % 4) + 4) % 4, false); return m || (tem(ficha(id).custo) ? '' : 'material'); },
    aoMudar: function (fn) { if (typeof fn === 'function') ouvintes.push(fn); }, usarPorta: usarPorta,
    entrar: entrar, sair: sair, get construindo() { return S.ligado; }, get fazendo() { return S.faz ? S.faz.que : ''; }, get versao() { return versao; },
    /** A cara da peça mudou (armadilha gasta): desenha de novo. */ redesenhar: function (p) { if (existe(p)) Desenho.refazer(p); },
  };
})();
