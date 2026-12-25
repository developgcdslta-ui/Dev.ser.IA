// Recursos: de onde vem o material da base (plano 30 §9 e §11).
//   - ÁRVORE se derruba: a golpes (machado 4, facão 7) ou com o botão de ação (serrote, machado ou facão), que
//     leva alguns segundos e faz barulho. Tomba para longe de quem corta, rende tábua e lenha e deixa o toco.
//   - Cada terreno de base tem um MONTE de material na beira: a obra tira direto dele, e dá para pegar com a mão.
// A árvore cortada fica cortada: o save guarda o lugar dela (as 600 últimas; a mais velha volta a crescer).
var Recursos = (function () {
  var MAX = 600, ALCANCE = 1.7, PERTO = 70;
  var GOLPES = { machado: 4, facao: 7 }, SEGUNDOS = { machado: 3, serrote: 4, facao: 6 };
  var TEXTOS = {
    'pt-BR': { serrar: 'Serrar árvore', cortar: 'Cortar árvore', parar: 'Parar', cortando: 'Cortando', monte: 'Material da obra', lote: 'Terreno livre: dá para construir aqui. Use o martelo' },
    en: { serrar: 'Saw tree', cortar: 'Chop tree', parar: 'Stop', cortando: 'Cutting', monte: 'Building supplies', lote: 'Open lot: you can build here. Use the hammer' },
    es: { serrar: 'Serrar árbol', cortar: 'Cortar árbol', parar: 'Parar', cortando: 'Cortando', monte: 'Material de la obra', lote: 'Terreno libre: aquí se puede construir. Usa el martillo' },
  };
  function tx(k) { return (TEXTOS[IDIOMA] || TEXTOS['pt-BR'])[k]; }
  // Onde está o monte de cada terreno e o que há nele no começo da partida. x, z = meio; rumo em radianos.
  var MONTES = {
    'lote-sitio': { x: -690, z: 541.6, rumo: 0, itens: [['madeira', 90], ['prego', 180], ['lenha', 10], ['sucata', 6], ['pano', 6]] },
    'lote-campo': { x: -381, z: 318, rumo: Math.PI / 2, itens: [['madeira', 60], ['prego', 120], ['tijolo', 40], ['cimento', 3], ['arame', 4], ['sucata', 6]] },
    'lote-estacionamento': { x: 363, z: 24, rumo: Math.PI / 2, itens: [['madeira', 40], ['prego', 80], ['tijolo', 40], ['cimento', 4], ['chapa-de-metal', 16], ['parafuso', 80]] },
    'lote-patio': { x: 580, z: 680, rumo: Math.PI / 2, itens: [['chapa-de-metal', 40], ['parafuso', 160], ['tijolo', 80], ['cimento', 8], ['madeira', 40], ['cano', 10], ['engrenagem', 4], ['motor-pequeno', 1]] },
  };
  var R = { cortadas: Object.create(null), ordem: [], montes: [], tocos: null, monte: null, montePara: null, relogio: 0, avisou: -1 };
  var B = { a: null, t: 0, dura: 0, x: 0, z: 0, bate: 0, com: '' };        // o que se está serrando
  var F = { m: null, base: new THREE.Matrix4(), eixo: new THREE.Vector3(), t: -1, x: 0, y: 0, z: 0, alto: 6, dx: 0, dz: 0, caiu: false };   // a que está tombando
  var C = { rotulo: '', dist: 0, usar: agir, alvo: null, que: '' };
  var golpes = { id: 0, n: 0 };
  var _m = new THREE.Matrix4(), _g = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _e = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0);

  function som(nome, reserva, v, x, z) { if (typeof Som !== 'undefined' && Som.tocar(nome, v, x, z) === false && reserva) Som.tocar(reserva, v, x, z); }
  function chave(x, z) { return Math.round(x * 4) + ',' + Math.round(z * 4); }
  function cortada(x, z) { return R.ordem.length > 0 && !!R.cortadas[chave(x, z)]; }

  // ── cortar ───────────────────────────────────────────────────────────────────────────────
  function ferramenta() {
    if (Armas.equipada === 'machado' || Inventario.conta('machado') > 0) return 'machado';
    if (Inventario.conta('serrote') > 0) return 'serrote';
    return Inventario.conta('facao') > 0 ? 'facao' : '';
  }
  function lascas(a, forte) {
    var p = Jogador.pos, dx = p.x - a.x, dz = p.z - a.z, d = Math.sqrt(dx * dx + dz * dz) || 1, r = 0.27 * a.e;
    dx /= d; dz /= d;
    Efeitos.soltar('serragem', forte ? 7 : 4, a.x + dx * r, a.y + 0.75, a.z + dz * r, dx, 0.35, dz, 1.3, 0.5);
    Efeitos.soltar('lasca', forte ? 6 : 2, a.x + dx * r, a.y + 0.75, a.z + dz * r, dx, 0.9, dz, 2.4, 0.7);
    if (forte) Efeitos.soltar('folha', 5, a.x + dx * 0.7, a.y + 3.4 * a.e, a.z + dz * 0.7, 0, -0.2, 0, 0.7, 1);
  }
  /** O golpe de `arma` bateu na forma de colisão `id`. true = era árvore e ela sentiu. */
  function golpear(id, arma) {
    var n = GOLPES[arma], a = n ? Pedacos.arvoreDe(id) : null;
    if (!a) return false;
    if (golpes.id !== id) { golpes.id = id; golpes.n = 0; }
    golpes.n++;
    lascas(a, true); som('arvore-corta', 'golpe-madeira', 1, a.x, a.z);
    if (golpes.n >= n) derrubar(a);
    return true;
  }
  function comecar(a) {
    B.a = a; B.t = 0; B.com = ferramenta(); B.dura = (SEGUNDOS[B.com] || 5) * (0.75 + 0.25 * a.e); B.bate = 0; B.x = Jogador.pos.x; B.z = Jogador.pos.z;
    Entrada.desligar('correr');
  }
  function parar(avisa) { if (!B.a) return; B.a = null; Hud.progresso(-1); if (avisa) som('cancelar', '', 0.7); }
  function serrar(dt) {
    var p = Jogador.pos, dx = p.x - B.x, dz = p.z - B.z, a = B.a;
    if (Sobrevivencia.morto) { parar(false); return; }
    if (dx * dx + dz * dz > 0.12 || a.ped.troncos.indexOf(a) < 0) { parar(true); return; }
    B.t += dt; B.bate -= dt;
    if (B.bate <= 0) {
      B.bate = 0.55; lascas(a, B.com === 'machado'); som('arvore-corta', 'golpe-madeira', 0.8, a.x, a.z);
      Eventos.emitir('barulho', a.x, a.z, 20, 'cortar');
    }
    Hud.progresso(Math.min(1, B.t / B.dura), tx('cortando'), B.com);
    if (B.t >= B.dura) { parar(false); derrubar(a); }
  }
  function marcar(k) {
    if (R.cortadas[k]) return;
    R.cortadas[k] = 1; R.ordem.push(k);
    if (R.ordem.length > MAX) delete R.cortadas[R.ordem.shift()];
  }
  function derrubar(a) {
    var p = Jogador.pos, dx = a.x - p.x, dz = a.z - p.z, d = Math.sqrt(dx * dx + dz * dz) || 1;
    if (F.t >= 0) assentar();                         // a anterior ainda caía: acaba já
    if (!Pedacos.tirarArvore(a, F.base)) return;
    marcar(chave(a.x, a.z)); golpes.id = 0;
    F.x = a.x; F.y = a.y; F.z = a.z; F.dx = dx / d; F.dz = dz / d; F.alto = 5.2 * a.e; F.t = 0; F.caiu = false;
    F.eixo.set(F.dz, 0, -F.dx);                       // girar em volta dele leva a copa para (dx, dz)
    F.tabua = a.morta ? 1 : Math.max(2, Math.round(2.2 * a.e)); F.lenha = a.morta ? 4 : 2;
    F.m.geometry = a.lote.geo; F.m.visible = true; F.m.setColorAt(0, new THREE.Color(1, 1, 1)); F.m.instanceColor.needsUpdate = true;
    porTombo(0);
    som('arvore-corta', 'golpe-madeira', 1, a.x, a.z);
    Eventos.emitir('barulho', a.x, a.z, 30, 'cortar'); if (typeof Bichos !== 'undefined' && Bichos.susto) Bichos.susto(a.x, a.z, 30);
    arrumarTocos();
  }
  function porTombo(ang) {
    _m.makeTranslation(-F.x, -F.y - 0.25, -F.z); _g.makeRotationAxis(F.eixo, ang).multiply(_m); _m.makeTranslation(F.x, F.y + 0.25, F.z).multiply(_g).multiply(F.base);
    F.m.setMatrixAt(0, _m); F.m.instanceMatrix.needsUpdate = true;
  }
  function tombar(dt) {
    F.t += dt;
    var k = Math.min(1, F.t / 1.5), chao = Math.atan2(Mundo.altura(F.x + F.dx * F.alto, F.z + F.dz * F.alto) - F.y - 0.4, F.alto), fim = Math.PI / 2 - chao;
    if (!F.caiu) {
      porTombo(fim * k * k * k * (1.6 - 0.6 * k));    // estala, pende e despenca
      if (k >= 1) {
        F.caiu = true;
        som('arvore-cai', 'golpe-madeira', 1, F.x, F.z);
        for (var i = 1; i < 5; i++) { var x = F.x + F.dx * F.alto * i / 4, z = F.z + F.dz * F.alto * i / 4, y = Mundo.altura(x, z) + 0.2; Efeitos.soltar('poeira', 4, x, y, z, 0, 0.7, 0, 1.6, 1.2); Efeitos.soltar('folha', i > 1 ? 9 : 2, x, y + 0.4, z, 0, 0.9, 0, 2.6, 1); }
        Jogador.tranco(1.6, 0.8); Eventos.emitir('barulho', F.x, F.z, 35, 'cortar');
      }
      return;
    }
    if (F.t > 2.1) { _m.makeTranslation(0, -Math.min(1.6, (F.t - 2.1) * 2.2), 0); F.m.getMatrixAt(0, _g); if (F.t - 2.1 < 0.75) { _g.premultiply(_m.makeTranslation(0, -dt * 2.4, 0)); F.m.setMatrixAt(0, _g); F.m.instanceMatrix.needsUpdate = true; } else assentar(); }
  }
  /** Acabou de cair: some, e o que rendeu vai para a mochila (o que não cabe fica no chão). */
  function assentar() {
    F.t = -1; F.m.visible = false;
    render('madeira', F.tabua); render('lenha', F.lenha); som('pegar', '', 1);
  }
  function render(id, n) {
    var foi = Inventario.adicionar(id, n, 'corte');
    if (foi < n) Saque.soltar(F.x + F.dx * 1.2, F.z + F.dz * 1.2, id, n - foi, 0);
    if (foi < n && id === 'madeira') Saque.avisarFalta(Inventario.motivo);
  }
  Eventos.ouvir('dano-jogador', function (q, x, z, tipo) { if (B.a && tipo !== 'fome' && tipo !== 'sede') parar(true); });

  /** Os tocos perto de quem joga (duas vezes por segundo). */
  function arrumarTocos() {
    var p = Jogador.pos, n = 0;
    for (var i = R.ordem.length - 1; i >= 0 && n < 24; i--) {
      var q = R.ordem[i].split(','), x = q[0] / 4, z = q[1] / 4, dx = x - p.x, dz = z - p.z;
      if (dx * dx + dz * dz > PERTO * PERTO) continue;
      _q.setFromAxisAngle(CIMA, (x * 3.7 + z * 1.9) % 6.28); _p.set(x, Mundo.altura(x, z) - 0.03, z); _e.setScalar(1.1);
      R.tocos.setMatrixAt(n++, _m.compose(_p, _q, _e));
    }
    R.tocos.count = n; R.tocos.visible = n > 0; R.tocos.instanceMatrix.needsUpdate = true;
  }

  // ── montes de material ───────────────────────────────────────────────────────────────────
  // Pilha de tábuas no pallet, tijolos, chapas encostadas e sacos: três alturas conforme o que sobra.
  function geometriaMonte(M) {
    var K = Malhas.kit, o = new K.Obra(0.12), i, j, k, tem = {}, s = Sorte.de(41, M.i, 7);
    M.itens.forEach(function (e) { tem[e[0]] = e[1]; });
    var fiadas = Math.min(5, Math.ceil((tem.madeira || 0) / 12)), tijolos = Math.min(4, Math.ceil((tem.tijolo || 0) / 16)), chapas = Math.min(5, Math.ceil((tem['chapa-de-metal'] || 0) / 7)), sacos = Math.min(4, tem.cimento || 0);
    var TAB = [0xb98f5a, 0xa87c4a, 0xc79f6a, 0x94703f, 0xb58a58];
    for (i = 0; i < 3; i++) K.cl(o, -1.5, 0, -0.55 + i * 0.5, 1.5, 0.1, -0.43 + i * 0.5, 0x6f5736);          // pallet
    for (j = 0; j < fiadas; j++) {
      for (k = 0; k < 5; k++) { var d = (s() - 0.5) * 0.16, z = -0.58 + k * 0.235; K.cl(o, -1.42 + d, 0.1 + j * 0.115, z, 1.42 + d + (s() - 0.5) * 0.2, 0.19 + j * 0.115, z + 0.205, TAB[Math.floor(s() * 5)]); }
      if (j < fiadas - 1) for (k = -1; k <= 1; k += 2) K.cl(o, k - 0.05, 0.19 + j * 0.115, -0.56, k + 0.05, 0.215 + j * 0.115, 0.56, 0x7c6040);
    }
    for (j = 0; j < tijolos; j++) for (k = 0; k < 4; k++) for (i = 0; i < 2; i++) K.cl(o, 1.85 + i * 0.31, j * 0.13, -0.5 + k * 0.25, 2.14 + i * 0.31, j * 0.13 + 0.12, -0.27 + k * 0.25, s() < 0.4 ? 0x9c4a30 : 0xb1583a);
    for (j = 0; j < chapas; j++) {                       // telhas onduladas encostadas na pilha, cada uma num tom de zinco ou ferrugem
      var alto = 1.12 - (j % 3) * 0.09, cor = [0x767f82, 0x775a45, 0x6c7575, 0x86684e, 0x808a8b][j], fora = -1.62 - (chapas - 1 - j) * 0.045, desl = (s() - 0.5) * 0.18;
      for (k = 0; k < 9; k++) {
        var z0 = -0.63 + k * 0.14 + desl, onda = (k % 2) * 0.03;
        o.m = new THREE.Matrix4().makeRotationZ(-0.2).setPosition(fora - 0.22, 0, 0);
        K.cl(o, onda - 0.012, 0, z0, onda + 0.012, alto, z0 + 0.142, k % 2 ? cor : cor - 0x0c0c0c, j === 0 ? 3 + 4 : 4 + 2);
        o.m = null;
      }
    }
    for (j = 0; j < sacos; j++) K.cl(o, 2.55 + (j % 2) * 0.03, (j >> 1) * 0.17, j % 2 ? 0.02 : -0.5, 3.05 + (j % 2) * 0.03, (j >> 1) * 0.17 + 0.16, j % 2 ? 0.46 : -0.06, 0xbdb5a2);
    if (tem.prego || tem.parafuso) { K.cl(o, -0.35, 0.1 + fiadas * 0.115, -0.2, 0.05, 0.3 + fiadas * 0.115, 0.1, 0x5b6f7d); K.cl(o, -0.32, 0.3 + fiadas * 0.115, -0.17, 0.02, 0.303 + fiadas * 0.115, 0.07, 0x2d3338); }
    var g = K.geometria(o);
    return Malhas.sombrear ? Malhas.sombrear(g, { alcance: 0.6, forca: 0.5, chao: true }) || g : g;
  }
  function nivelDoMonte(M) { var n = 0; M.itens.forEach(function (e) { n = n * 31 + Math.ceil(e[1] / (e[0] === 'prego' || e[0] === 'parafuso' ? 1e4 : e[0] === 'madeira' ? 12 : e[0] === 'tijolo' ? 16 : 7)); }); return M.i + ':' + n + ':' + M.itens.length; }
  // Modelar um monte leva dezenas de ms: os quatro ficam prontos na carga (ou ao retomar), nunca com o carro andando.
  var assados = new Map();
  function monteAssado(M) {
    var cara = nivelDoMonte(M), g = assados.get(cara);
    if (g) return g;
    if (assados.size >= 12) assados.forEach(function (v, k) { if (assados.size >= 12 && v !== R.monte.geometry) { v.dispose(); assados.delete(k); } });
    g = geometriaMonte(M); assados.set(cara, g); return g;
  }
  function arrumarMontes() {
    var p = Jogador.pos, perto = null;
    R.montes.forEach(function (M) {
      var dx = M.x - p.x, dz = M.z - p.z, d = dx * dx + dz * dz;
      if (d < 95 * 95 && M.itens.length) perto = M;
      if (d < 100 * 100 && !M.id && M.itens.length) M.id = Colisao.inserirCaixa({ x: M.x, z: M.z, lx: 2.5, lz: 0.62, y: M.y - 0.3, altura: 0.9, rumo: M.rumo, tipo: 'madeira' });
      if ((d > 110 * 110 || !M.itens.length) && M.id) { Colisao.remover(M.id); M.id = 0; }
    });
    var cara = perto ? nivelDoMonte(perto) : '';
    R.monte.visible = !!perto;
    if (!perto || cara === R.montePara) return;
    R.montePara = cara;
    R.monte.geometry = monteAssado(perto); R.monte.position.set(perto.x, perto.y, perto.z); R.monte.rotation.y = perto.rumo; R.monte.updateMatrix();
  }
  // O pedaço pinta a sombra das malhas que acha ao nascer: esta caixa nunca é desenhada, só faz a do monte.
  Pedacos.aoGerar(function (cx, cz, grupo) {
    R.montes.forEach(function (M) {
      if (Math.floor(M.x / Pedacos.TAM) !== cx || Math.floor(M.z / Pedacos.TAM) !== cz || !M.itens.length) return;
      var g = Malhas.caixa(3, 0.75, 1.2, 0xffffff), m = new THREE.Mesh(g, Malhas.material('cenario'));
      m.name = 'vulto'; m.visible = false; m.position.set(M.x, M.y, M.z); m.rotation.y = M.rumo; grupo.add(m); M.vulto = g;
    });
  });
  Pedacos.aoDescartar(function (cx, cz) { R.montes.forEach(function (M) { if (M.vulto && Math.floor(M.x / Pedacos.TAM) === cx && Math.floor(M.z / Pedacos.TAM) === cz) { M.vulto.dispose(); M.vulto = null; } }); });
  function novosMontes(sobra) {
    R.montes.forEach(function (M) { if (M.id) Colisao.remover(M.id); });
    R.montes = []; R.montePara = null;
    var L = (typeof Estradas !== 'undefined' && Estradas.mapa ? Estradas.mapa().lotes : null) || [], n = 0;
    for (var i = 0; i < L.length; i++) {
      if (L[i].tipo !== 'base') continue;
      var D = MONTES[L[i].id], k = n++;
      if (!D) continue;
      R.montes.push({ i: k, x: D.x, z: D.z, y: Mundo.altura(D.x, D.z), rumo: D.rumo, id: 0, itens: sobra && Array.isArray(sobra[k]) ? limpo(sobra[k]) : D.itens.map(function (e) { return e.slice(); }) });
    }
  }
  function limpo(L) { return L.filter(function (e) { return Array.isArray(e) && Dados.item(e[0]) && Number.isFinite(e[1]) && e[1] >= 1; }).map(function (e) { return [e[0], Math.floor(e[1])]; }).slice(0, 40); }
  function monteDo(lote) { for (var i = 0; i < R.montes.length; i++) if (R.montes[i].i === lote) return R.montes[i]; return null; }

  // ── o botão de ação ──────────────────────────────────────────────────────────────────────
  function oQueHa(x, y, z, fx, fz) {
    C.rotulo = ''; C.alvo = null;
    if (B.a) { C.que = 'parar'; C.rotulo = tx('parar'); C.dist = 0; return C; }
    if (Inventario.usando || Jogador.modo !== 'ape') return null;
    for (var i = 0; i < R.montes.length; i++) {
      var M = R.montes[i], dx = M.x - x, dz = M.z - z, c = Math.cos(M.rumo), s = Math.sin(M.rumo), lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (M.itens.length && Math.abs(lx) < 3.3 && Math.abs(lz) < 1.7) { C.que = 'monte'; C.alvo = M; C.rotulo = tx('monte'); C.dist = 1.2; return C; }
    }
    var f = F.t < 0 ? ferramenta() : '', a = f ? Pedacos.arvorePerto(x, z, fx, fz, ALCANCE) : null;
    if (!a) return null;
    C.que = 'arvore'; C.alvo = a; C.rotulo = tx(f === 'serrote' ? 'serrar' : 'cortar'); C.dist = 1.45;
    return C;
  }
  function agir() {
    if (C.que === 'parar') parar(true);
    else if (C.que === 'arvore' && C.alvo) comecar(C.alvo);
    else if (C.que === 'monte' && C.alvo) {
      var M = C.alvo;
      Jogo.abrirMochila({ bau: { titulo: tx('monte'), carga: 400, itens: M.itens, mudou: function () { mudou(M.i); } }, tipo: 'caixote', itens: M.itens, fim: function () { mudou(M.i); } });
    }
  }
  function mudou(lote) { var M = monteDo(lote); if (M) for (var i = M.itens.length - 1; i >= 0; i--) if (!(M.itens[i][1] > 0)) M.itens.splice(i, 1); R.relogio = 0; }
  Jogador.registrarInteracao(oQueHa);

  // ── sistema ──────────────────────────────────────────────────────────────────────────────
  function iniciar() {
    var tronco = Malhas.materialDeArvore(Mundo.texSolo);
    F.m = new THREE.InstancedMesh(Malhas.objeto('arvore', 0), tronco, 1); F.m.name = 'arvore-tombando'; F.m.frustumCulled = false; F.m.visible = false;
    F.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array([1, 1, 1]), 3);
    R.tocos = new THREE.InstancedMesh(Malhas.objeto('toco', 0), Malhas.material('personagem'), 24); R.tocos.name = 'tocos'; R.tocos.frustumCulled = false; R.tocos.count = 0; R.tocos.visible = false;
    R.monte = new THREE.Mesh(new THREE.BufferGeometry(), Malhas.material('cenario')); R.monte.name = 'monte'; R.monte.visible = false; R.monte.matrixAutoUpdate = false;
    Palco.cena.add(F.m); Palco.cena.add(R.tocos); Palco.cena.add(R.monte);
  }
  /** Troca a lista de cortadas; se o mundo já está de pé e ela mudou, os pedaços nascem de novo. */
  function trocarCortadas(L) {
    var antes = R.ordem.join(';');
    R.cortadas = Object.create(null); R.ordem = [];
    (Array.isArray(L) ? L : []).forEach(function (k) { if (typeof k === 'string' && /^-?\d{1,5},-?\d{1,5}$/.test(k)) marcar(k); });
    if (antes !== R.ordem.join(';')) R.refazer = true;
  }
  Sistemas.registrar({
    nome: 'recursos', ordem: 69, iniciar: iniciar,
    aquece: function () { novosMontes(null); return R.montes.map(function (M) { return function () { monteAssado(M); }; }); },
    novaPartida: function () { parar(false); F.t = -1; if (F.m) F.m.visible = false; trocarCortadas([]); novosMontes(null); R.relogio = 0; R.avisou = -1; },
    atualizar: function (dt) {
      if (R.refazer) { R.refazer = false; Pedacos.refazer(Jogador.pos.x, Jogador.pos.z); }
      if (B.a) serrar(dt);
      if (F.t >= 0) tombar(dt);
      R.relogio -= dt;
      if (R.relogio <= 0) { R.relogio = 0.5; arrumarTocos(); arrumarMontes(); }
    },
    aoPausar: function (p) { if (p) parar(false); },
    salvar: function () { return { c: R.ordem.slice(), m: R.montes.map(function (M) { return M.itens; }) }; },
    carregar: function (d) { d = d || {}; trocarCortadas(d.c); novosMontes(d.m); R.montes.forEach(function (M) { if (M.itens.length) monteAssado(M); }); },
  });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.recursos = {
    estado: function () { return { cortadas: R.ordem.slice(), tocos: R.tocos.count, tombando: F.t, serrando: !!B.a, montes: R.montes.map(function (M) { return { i: M.i, x: M.x, y: M.y, z: M.z, colide: !!M.id, itens: M.itens }; }) }; },
    arvores: function (r) { var p = Jogador.pos, L = [], v = Object.create(null); for (var a = 0; a < 6.28; a += 0.2) for (var q = 1; q < r; q += 2) { var t = Pedacos.arvorePerto(p.x + Math.sin(a) * q, p.z + Math.cos(a) * q, Math.sin(a), Math.cos(a), 4); if (t && !v[t.id]) { v[t.id] = 1; L.push({ id: t.id, x: t.x, y: t.y, z: t.z, e: t.e, morta: t.morta }); } } return L; },
    golpear: function (id, arma) { return golpear(id, arma); }, monte: function () { return R.monte.visible ? Malhas.triangulos(R.monte.geometry) : 0; },
  };

  return {
    cortada: cortada, golpear: golpear,
    /** O monte do terreno de base `lote`: [[idItem, qtd], …] vivo, ou null. Quem mexer nele chama `mudou`. */
    estoque: function (lote) { var M = monteDo(lote); return M && M.itens.length ? M.itens : null; }, mudou: mudou,
  };
})();
