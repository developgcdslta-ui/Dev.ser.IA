// Carga: o cilindro de gás do Tião (capítulo 4). Não cabe na mochila: fica no chão, nos braços ou na carga da picape.
//
//   Carga.onde   '' (ainda não existe) | 'chao' | 'bracos' | 'picape'      .pos {x, y, z} de onde ele está agora
//   Carga.por(x, y, z, rumo, emPe)   Carga.ligar(sim)   Carga.nosBracos   Carga.largar()
//
// Nos braços: 1,5 m/s, sem correr, pular, agachar nem usar arma (quem lê isso é o Jogador e as Armas). O botão de ataque também o larga.
// Eventos: 'carga' (x, z, 0, 'pegou' | 'largou' | 'picape'). Save: { o, p, r, e }.
var Carga = (function () {
  var TEXTOS = {
    'pt-BR': { pegar: 'Carregar', largar: 'Soltar', por: 'Na picape', tirar: 'Tirar o gás', dica: 'Pesado: devagar e sem arma. Atacar solta', naPicape: 'O cilindro está na picape' },
    en: { pegar: 'Carry', largar: 'Drop', por: 'Load up', tirar: 'Unload gas', dica: 'Heavy: slow and no weapon. Attack drops it', naPicape: 'The cylinder is on the pickup' },
    es: { pegar: 'Cargar', largar: 'Soltar', por: 'Subirlo', tirar: 'Bajar el gas', dica: 'Pesado: lento y sin arma. Atacar lo suelta', naPicape: 'El cilindro está en la camioneta' },
  };
  var T = TEXTOS[IDIOMA] || TEXTOS['pt-BR'], PI = Math.PI, ALTO = 1.16, RAIO = 0.118;
  var C = { ligada: false, onde: '', x: 0, y: 0, z: 0, rumo: 0, arfa: 0, emPe: true, malha: null, geo: null, t: 0, disse: false, cai: 0 };
  var O = { rotulo: '', dist: 0, usar: null, que: '', carga: true }, pos = { x: 0, y: 0, z: 0 };
  var _m = new THREE.Matrix4(), _a = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), UM = new THREE.Vector3(1, 1, 1);

  // ── forma: em pé, base na origem, o registro em cima ─────────────────────────────────────
  function corpo(o, perto) {
    var K = Malhas.kit, AZUL = 0x2f5876, i, n = perto ? 20 : 14;
    K.torno(o, 'y', n, [[0, 0, 0, RAIO * 0.92, RAIO * 0.92, 0x3a3632], [0.03, 0, 0, RAIO * 0.98, RAIO * 0.98, 0x4a3b33], [0.05, 0, 0, RAIO, RAIO, AZUL], [0.3, 0, 0, RAIO, RAIO, AZUL], [0.6, 0, 0, RAIO, RAIO, AZUL], [0.78, 0, 0, RAIO, RAIO, 0xb9a04a],
      [0.84, 0, 0, RAIO, RAIO, AZUL], [0.92, 0, 0, RAIO * 0.99, RAIO * 0.99, AZUL], [0.97, 0, 0, RAIO * 0.86, RAIO * 0.86, AZUL], [1.0, 0, 0, RAIO * 0.62, RAIO * 0.62, AZUL], [1.02, 0, 0, RAIO * 0.4, RAIO * 0.4, 0x5b5750], [1.05, 0, 0, RAIO * 0.36, RAIO * 0.36, 0x5b5750]], { suave: 0.9 });
    // gola aberta que protege o registro, o registro de latão e a borboleta
    K.torno(o, 'y', 10, [[1.03, 0, 0, 0.052, 0.052, 0x77706a], [1.1, 0, 0, 0.052, 0.052, 0x77706a], [ALTO, 0, 0, 0.047, 0.047, 0x77706a]], { suave: 1, tampas: 0, arco: [1, 9] });
    K.torno(o, 'y', 10, [[ALTO, 0, 0, 0.044, 0.044, 0x4a4642], [1.03, 0, 0, 0.048, 0.048, 0x4a4642]], { suave: 1, tampas: 0, arco: [1, 9], miolo: [0, 1.1, 0.4] });
    K.cil(o, 0, 1.05, 0, 0.018, 0.016, 0.07, 7, 0xa58443, 'y', 2); K.cil(o, 0, 1.085, 0.012, 0.01, 0.01, 0.05, 6, 0xa58443, 'z', 2); K.cl(o, -0.034, 1.12, -0.007, 0.034, 1.134, 0.007, 0x9a3a2c);
    // etiqueta de papel e dois amassados de batida, já sem tinta
    for (i = 0; i < 3; i++) { var a = 0.9 + i * 0.12, b = a + 0.12, r = RAIO + 0.0015; K.folha(o, [Math.sin(a) * r, 0.5, Math.cos(a) * r, Math.sin(b) * r, 0.5, Math.cos(b) * r, Math.sin(b) * r, 0.68, Math.cos(b) * r, Math.sin(a) * r, 0.68, Math.cos(a) * r], i === 1 ? 0xc9c2ac : 0xbdb59c, Math.sin(a), 0, Math.cos(a)); }
    [[2.7, 0.33], [4.4, 0.15], [5.4, 0.71]].forEach(function (q) { var r = RAIO + 0.001, w = 0.13; K.folha(o, [Math.sin(q[0]) * r, q[1], Math.cos(q[0]) * r, Math.sin(q[0] + w) * r, q[1] + 0.012, Math.cos(q[0] + w) * r, Math.sin(q[0] + w) * r, q[1] + 0.045, Math.cos(q[0] + w) * r, Math.sin(q[0]) * r, q[1] + 0.05, Math.cos(q[0]) * r], 0x7d6b5c, Math.sin(q[0]), 0, Math.cos(q[0])); });
  }
  function acabar(o) { Malhas.kit.acabar(o, { tom: 0.09, escala: 0.16, ferrugem: 0.32, corFerrugem: 0x6b4630, oc: 0.12, forca: 0.55 }); return Malhas.kit.geometria(o); }
  // em quatro passos, para a carga aos poucos: inteiro, segurava a tela 0,1 s no S10+
  var PARTES = [function (g) { var o = new Malhas.kit.Obra(); o.variacao = 0.02; corpo(o, false); g.longe = acabar(o); }, function (g) {
    // 1ª pessoa: ele atravessado nos antebraços, os antebraços por baixo e as mãos subindo pelo lado de lá, dedos sobre ele (espaço da câmera, eixo em X)
    var o = new Malhas.kit.Obra(); o.variacao = 0.02; corpo(o, true); g.perto = acabar(o); g.perto.rotateZ(PI / 2); g.perto.translate(ALTO / 2, 0, 0);
  }, function (g) {
    var K = Malhas.kit, o = new K.Obra(), M = Malhas.maoSolta; o.variacao = 0.012;
    [-1, 1].forEach(function (s) {
      M.mao(o, M.pegar([s * 0.235, 0.036, -0.136], [-s * 0.12, 0.9, 0.42], [0, 0.42, -0.9], s), [[0.62, 0.42, 0.3], [0.62, 0.42, 0.3], [0.64, 0.42, 0.3], [0.7, 0.42, 0.3]],
        [[-0.034, -0.008, -0.03, 0.0155], [-0.052, -0.014, -0.052, 0.0132], [-0.062, -0.022, -0.076, 0.0112], [-0.066, -0.032, -0.093, 0.0102], [-0.067, -0.038, -0.101, 0.006]], 0.07);
      M.manga(o, [s * 0.237, 0.02, -0.142], [s * 0.36, -0.3, 0.1]);
    });
    K.acabar(o, { tom: 0.06, escala: 0.04, oc: 0.03, forca: 0.55 }); g.maos = K.geometria(o);
  }, function (g) { g.nosBracos = Malhas.fundir([g.perto, g.maos]); g.perto.dispose(); g.maos.dispose(); }];
  /** Faz a próxima parte; devolve true enquanto falta. */
  function parte() { if (C.geo && C.geo.nosBracos) return false; if (!C.geo) { C.geo = {}; C.feitas = 0; } PARTES[C.feitas++](C.geo); return C.feitas < PARTES.length; }
  function malha() {
    if (C.malha) return C.malha;
    while (parte()) { /* o que faltar, de uma vez */ } C.malha = new THREE.Mesh(C.geo.longe, Malhas.material('personagem')); C.malha.name = 'cilindro-de-gas';
    C.malha.matrixAutoUpdate = false; C.malha.frustumCulled = false; C.malha.visible = false;
    C.malha.onBeforeRender = function (r) { if (C.malha.geometry === C.geo.nosBracos) r.getContext().depthRange(0, 0.05); };
    C.malha.onAfterRender = function (r) { if (C.malha.geometry === C.geo.nosBracos) r.getContext().depthRange(0, 1); };
    Palco.cena.add(C.malha); return C.malha;
  }

  // ── a picape ─────────────────────────────────────────────────────────────────────────────
  function picape() { var L = typeof Veiculos !== 'undefined' ? Veiculos.frota : null, i; if (L) for (i = 0; i < L.length; i++) if (L[i].id === 'picape') return L[i]; return null; }
  /** Encostado na carga: atrás ou dos lados dela (não na cabine)? */
  function naCacamba(V, x, y, z, folga) {
    if (!V || !V.posto || V.cenario || Math.abs(y - V.y) > 1.6) return false;
    var dx = x - V.x, dz = z - V.z, s = Math.sin(V.rumo), c = Math.cos(V.rumo), lx = dx * c - dz * s, lz = dx * s + dz * c, ex = Math.max(0, Math.abs(lx) - V.G.largura / 2), ez = lz < V.G.malas ? V.G.malas - lz : lz > -0.5 ? lz + 0.5 : 0;
    return ex * ex + ez * ez < folga * folga;
  }
  function matrizNaPicape(V, saida) { // a mesma conta do VeiculoVisual: o chão, a inclinação e as molas
    var Q = V.Q, r = V.G.raio || 0.385;
    saida.makeTranslation(Q.x, Q.y, Q.z); _a.makeRotationY(Q.rumo); saida.multiply(_a); _a.makeRotationX(-Q.arfaChao); saida.multiply(_a); _a.makeRotationZ(Q.rolaChao - Q.inclina); saida.multiply(_a);
    _a.makeTranslation(0, r + Q.corpoY, 0); saida.multiply(_a); _a.makeRotationX(-Q.corpoArfa); saida.multiply(_a); _a.makeRotationZ(-Q.corpoRola); saida.multiply(_a);
    _a.makeTranslation(0.31, 0.84 + RAIO - r, -0.62); saida.multiply(_a); _a.makeRotationX(-PI / 2); saida.multiply(_a); _a.makeRotationY(0.5); return saida.multiply(_a);
  }

  // ── pegar, largar, pôr e tirar ───────────────────────────────────────────────────────────
  function som(nome, vol) { if (typeof Som !== 'undefined') Som.tocar(nome, vol, Jogador.pos.x, Jogador.pos.z); }
  function avisar(que, raio) { var p = Jogador.pos; Eventos.emitir('carga', p.x, p.z, 0, que); if (raio) Eventos.emitir('barulho', p.x, p.z, raio, 'carga'); }
  function pegar() {
    if (Sobrevivencia.morto || Jogador.modo !== 'ape') return;
    C.onde = 'bracos'; C.t = 0; Entrada.desligar('correr'); Entrada.desligar('mirar'); som('cilindro-pega', 1); avisar('pegou', 6);
    if (!C.disse) { C.disse = true; Hud.aviso(T.dica, 4); }
  }
  /** Um lugar no chão à frente; sem espaço, aos pés. */
  function largar(calado) {
    if (C.onde !== 'bracos') return;
    var p = Jogador.pos, r = Jogador.cam === 1 ? Jogador.yaw + PI : Jogador.rumo, x = p.x, z = p.z, y = p.y, i, d;
    for (i = 0; i < 3; i++) { d = 0.75 - i * 0.25; var X = p.x + Math.sin(r) * d, Z = p.z + Math.cos(r) * d; if (Colisao.livre(X, Z, 0.2) && Math.abs(Colisao.pisoEm(X, Z, p.y + 0.5) - p.y) < 0.5) { x = X; z = Z; break; } }
    y = Colisao.pisoEm(x, z, p.y + 0.5); por(x, y, z, r + PI / 2, false); C.cai = calado ? 0 : 0.34; C.deY = p.y + 0.95;
    if (!calado) { som('cilindro-chao', 1); avisar('largou', 16); }
  }
  function por(x, y, z, rumo, emPe) {
    C.onde = 'chao'; C.x = x; C.y = y; C.z = z; C.rumo = Number.isFinite(rumo) ? rumo : 0; C.emPe = !!emPe; C.arfa = 0; C.cai = 0;
    if (!emPe) { // deitado, acompanha o chão de uma ponta à outra
      var s = Math.sin(C.rumo) * 0.5, c = Math.cos(C.rumo) * 0.5, a = Colisao.pisoEm(x + s, z + c, y + 0.5), b = Colisao.pisoEm(x - s, z - c, y + 0.5);
      if (Math.abs(a - b) < 0.7) { C.arfa = Math.atan2(a - b, 1); C.y = (a + b) / 2; }
    }
  }
  function porNaPicape() { C.onde = 'picape'; som('cilindro-cacamba', 1); avisar('picape', 14); Hud.aviso(T.naPicape, 2.4); }
  function oQueHa(x, y, z, fx, fz) {
    if (!C.ligada || !C.onde || (typeof Inventario !== 'undefined' && Inventario.usando)) return null;
    var V, dx, dz, d;
    if (C.onde === 'bracos') { // a porta (1,5) ganha de soltar
      if (naCacamba(picape(), x, y, z, 1.25)) { O.rotulo = T.por; O.usar = porNaPicape; O.dist = 0; } else { O.rotulo = T.largar; O.usar = soltar; O.dist = 3; }
      return O;
    }
    O.usar = pegar;
    if (C.onde === 'picape') { V = picape(); if (!naCacamba(V, x, y, z, 1.1) || ((V.x - x) * fx + (V.z - z) * fz) < 0) return null; O.rotulo = T.tirar; O.dist = 0.35; return O; }
    dx = C.x - x; dz = C.z - z; d = Math.sqrt(dx * dx + dz * dz); if (d > 1.7 || Math.abs(C.y - y) > 1.2 || (d > 0.6 && (dx * fx + dz * fz) / d < 0.3)) return null;
    O.rotulo = T.pegar; O.dist = 0.3 + d * 0.4; return O;
  }
  function soltar() { largar(false); }

  // ── laço ─────────────────────────────────────────────────────────────────────────────────
  function atualizar(dt) {
    if (!C.ligada) return;
    if (!C.onde) { var L = typeof Cenas !== 'undefined' ? Cenas.lugar('cilindro-de-gas') : null; if (L && L.pronto) por(L.x, L.y, L.z, L.giro, true); return; }
    if (C.cai > 0) C.cai = Math.max(0, C.cai - dt);
    if (C.onde !== 'bracos') return;
    C.t += dt;
    if (Sobrevivencia.morto || Jogador.modo !== 'ape') { largar(true); return; }
    if (Entrada.apertou('atirar') || Entrada.apertou('trocar-arma')) { largar(false); return; }
    if (Jogador.correndo) Entrada.desligar('correr');
  }
  function posicao() {
    var V;
    if (C.onde === 'bracos') { pos.x = Jogador.pos.x; pos.y = Jogador.pos.y; pos.z = Jogador.pos.z; }
    else if (C.onde === 'picape' && (V = picape())) { pos.x = V.x - Math.sin(V.rumo) * 1.4; pos.y = V.y; pos.z = V.z - Math.cos(V.rumo) * 1.4; }
    else { pos.x = C.x; pos.y = C.y; pos.z = C.z; }
    return pos;
  }
  function aoDesenhar(cam) {
    mostrarMaos();
    if (!C.onde || !C.ligada) { if (C.malha) C.malha.visible = false; return; }
    var p = posicao(), dx = p.x - cam.position.x, dz = p.z - cam.position.z, V;
    if (dx * dx + dz * dz > 8100) { if (C.malha) C.malha.visible = false; return; }
    var M = malha(), k; M.visible = true; M.geometry = C.geo.longe;
    if (C.onde === 'bracos') {
      k = Math.min(1, C.t / 0.35); k = k * k * (3 - 2 * k);
      if (Jogador.cam === 1) {
        var b = Jogador.passada || 0, anda = Jogador.forca > 0.05 ? 1 : 0; C.anda = misturar(C.anda || 0, anda, 0.1);
        M.geometry = C.geo.nosBracos; var fe = Math.tan(cam.fov * PI / 360) / 0.6; _a.makeScale(fe, fe, 1);
        _e.set(0.06, 0.05, -0.05 + 0.02 * Math.sin(b) * C.anda, 'YXZ'); _q.setFromEuler(_e); _p.set(0.012 * Math.sin(b) * C.anda, -0.41 - 0.35 * (1 - k) + 0.014 * Math.sin(b * 2) * C.anda, -0.62);
        M.matrix.compose(_p, _q, UM).premultiply(_a).premultiply(cam.matrixWorld);
      } else {
        if (Jogador.sumido > 0.55) { M.visible = false; return; }
        M.matrix.copy(Jogador.boneco.matrizes[1]); _p.set(0, 0.13 - 0.3 * (1 - k), 0.32); _a.makeTranslation(ALTO / 2, _p.y, _p.z); M.matrix.multiply(_a); _a.makeRotationZ(PI / 2 - 0.0); M.matrix.multiply(_a);
      }
    } else if (C.onde === 'picape') { V = picape(); if (!V || !V.posto) { M.visible = false; return; } matrizNaPicape(V, M.matrix); }
    else if (C.emPe) { M.matrix.makeRotationY(C.rumo); M.matrix.setPosition(C.x, C.y, C.z); }
    else { // deitado: eixo ao longo do rumo, meio na posição
      k = C.cai > 0 ? C.cai / 0.34 : 0; var alto = k * k * (C.deY - C.y);
      M.matrix.makeTranslation(C.x, C.y + RAIO + alto, C.z); _a.makeRotationY(C.rumo); M.matrix.multiply(_a); _a.makeRotationX(PI / 2 - C.arfa - k * 0.3); M.matrix.multiply(_a); _a.makeRotationY(0.7); M.matrix.multiply(_a); _a.makeTranslation(0, -ALTO / 2, 0); M.matrix.multiply(_a);
    }
    M.matrixWorldNeedsUpdate = true;
  }
  /** Com as mãos cheias somem os botões e a mira que não servem. */
  function mostrarMaos() {
    var v = C.onde === 'bracos'; if (v === C.classe) return; C.classe = v;
    if (v && !C.estilo) { C.estilo = document.createElement('style'); C.estilo.textContent = 'body.maos-cheias #toque [data-acao="mirar"],body.maos-cheias #toque [data-acao="recarregar"],body.maos-cheias #toque [data-acao="agachar"],body.maos-cheias #toque [data-acao="pular"],body.maos-cheias #toque [data-acao^="atalho-"],body.maos-cheias #mira{opacity:0!important;pointer-events:none!important}'; document.head.appendChild(C.estilo); }
    document.body.classList.toggle('maos-cheias', v);
  }
  function ligar(sim) { C.ligada = !!sim; if (!sim) { C.onde = ''; if (C.malha) C.malha.visible = false; } }
  function num(v, p) { return Number.isFinite(v) ? v : p; }
  Sistemas.registrar({
    nome: 'carga', ordem: 86,
    iniciar: function () { Jogador.registrarInteracao(oQueHa); Palco.aoDesenhar(aoDesenhar); },
    novaPartida: function () { C.onde = ''; C.disse = false; C.cai = 0; },
    atualizar: atualizar,
    salvar: function () { if (!C.ligada || !C.onde) return undefined; var p = posicao(), r = function (v) { return Math.round(v * 100) / 100; }; return { o: C.onde, p: [r(p.x), r(p.y), r(p.z)], r: r(C.rumo), e: C.emPe ? 1 : 0 }; },
    carregar: function (d) {
      C.onde = ''; C.cai = 0; C.disse = true; if (!d || !Array.isArray(d.p) || !Number.isFinite(d.p[0]) || !Number.isFinite(d.p[2])) return;
      C.x = d.p[0]; C.y = num(d.p[1], 0); C.z = d.p[2]; C.rumo = num(d.r, 0); C.emPe = d.e === 1; C.arfa = 0;
      C.onde = d.o === 'picape' && picape() ? 'picape' : d.o === 'bracos' ? 'bracos' : 'chao'; C.t = 1;
    },
    aquece: function () { Sistemas.deixar(function () { if (parte()) return true; malha(); return false; }, true); return []; },
    descartar: function () { if (C.malha) { Palco.cena.remove(C.malha); C.geo.longe.dispose(); C.geo.nosBracos.dispose(); C.malha = null; } C.geo = null; },
  });
  var api = {
    get onde() { return C.onde; }, get pos() { return posicao(); }, get nosBracos() { return C.onde === 'bracos'; }, get ligada() { return C.ligada; }, por: por, ligar: ligar, largar: largar,
    /** Metros do cilindro até um ponto (1e9 se ele não existe). */
    longeDe: function (x, z) { if (!C.onde) return 1e9; var p = posicao(); return Math.sqrt((p.x - x) * (p.x - x) + (p.z - z) * (p.z - z)); },
  };
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.carga = { api: api, pegar: pegar, porNaPicape: porNaPicape, estado: function () { return { onde: C.onde, x: C.x, y: C.y, z: C.z, emPe: C.emPe, ligada: C.ligada }; }, oferta: oQueHa, malha: malha };
  return api;
})();
