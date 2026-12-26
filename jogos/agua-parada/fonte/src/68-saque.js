// Saque: o que há dentro dos móveis, o que está caído no chão e o que o Afogado deixa. Regras: plano 30 §7.
//
// O mundo (45/46) diz ONDE há um recipiente, pelo contrato `Construcoes.recipientePerto`; aqui se decide O QUE há
// nele: sempre o mesmo para a mesma semente e o mesmo id, em qualquer aparelho e em qualquer ordem de abrir.
// Sorteia ao abrir, nunca ao gerar. Nada volta a encher. No save: um resumo de 6 letras por recipiente vazio,
// e o conteúdo só dos que ficaram com sobra.
var Saque = (function () {
  var ALCANCE = 2.1, ALCANCE_CHAO = 1.9, MAX_SACOS = 40, MAX_SOBRAS = 40, LONGE = 70;
  var TEMPO = { gaveta: 1.4, fogao: 1.4, corpo: 1.6, geladeira: 1.8, estante: 1.8, mala: 1.8, comoda: 2, balcao: 2, armario: 2.2, caixote: 2.4, 'porta-malas': 2.6 };
  var CAPITULO_DA_ZONA = [1, 1, 2, 3, 4, 5, 6];
  var QUANTIDADE = { leve: 1.25, normal: 1, dura: 0.8 };
  var PREFERE = { geladeira: 0, fogao: 1, armario: 2, balcao: 3, comoda: 4, estante: 5, gaveta: 6 };   // quem recebe primeiro a parte garantida
  var RARO = 4;                                            // peso até aqui conta como raro: rende mais longe do começo
  // Achados soltos, postos à mão em lugar aberto: o primeiro fica no caminho do jogador e ensina a pegar.
  var PONTOS = [
    { id: 'chao:comboio', x: -752.5, z: 698.4, itens: [['agua-limpa', 1], ['biscoito', 1]] }, { id: 'chao:sedan', x: -709.6, z: 696.2, itens: [['atadura', 1]] },
    { id: 'chao:poco', x: -708.2, z: 530.6, itens: [['garrafa-vazia', 2]] }, { id: 'chao:celeiro', x: -851.5, z: 558, itens: [['corda', 1], ['manga', 2]] },
    { id: 'chao:ferramentas', x: -694.2, z: 542.2, itens: [['martelo', 1], ['serrote', 1]] },   // junto do monte do sítio: com isto se começa a base
    { id: 'chao:posto', x: -553.6, z: 686.4, itens: [['lata-de-sardinha', 1]] }, { id: 'chao:praca', x: -424.4, z: 266.2, itens: [['pano', 2], ['municao-9mm', 6]] },
  ];

  var S = {
    abertos: Object.create(null), sobras: Object.create(null), ordemSobras: [], sacos: [], mortos: 0, diaMortos: 0,
    falsos: null, relogio: 0, malha: null, trouxa: null, sombra: null, pontos: [], restos: Object.create(null), contaAbertos: 0,
  };
  var B = { que: '', alvo: null, t: 0, dura: 0, x: 0, z: 0, barulho: 0, som: 0 };   // o que se está fazendo com a mão: vasculhar ou beber
  var C = { rotulo: '', dist: 0, usar: agir, que: '', alvo: null };                 // o contato oferecido ao Jogador (sempre o mesmo objeto)
  var _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _e = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0);

  function som(nome, v, x, z) { if (typeof Som !== 'undefined') Som.tocar(nome, v, x, z); }
  /** Resumo de 32 bits do id, em base 36: a semente do sorteio e a marca no save. */
  function resumo(id) { var h = 2166136261, i; for (i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return h >>> 0; }
  var ultimoId = '', ultimaChave = '';
  function chave(id) { if (id !== ultimoId) { ultimoId = id; ultimaChave = resumo(id).toString(36); } return ultimaChave; }

  // ── sorteio ──────────────────────────────────────────────────────────────────────────────
  function capitulo(zona) { var h = typeof Historia !== 'undefined' && Number.isFinite(Historia.capitulo) ? Historia.capitulo : 1; return Math.max(h, CAPITULO_DA_ZONA[zona] || 1); }
  /** Capítulo em que o item passa a existir: o da arma, ou o da primeira arma que usa a munição. */
  function capDoItem(id) {
    var A = Dados.arma(id), L, m = 99, i;
    if (A) return A.cap || 1;
    if (Inventario.categoria(id) !== 'municao') return 1;
    for (L = Dados.lista('armas'), i = 0; i < L.length; i++) if (L[i].municao === id && L[i].cap < m) m = L[i].cap;
    return m;
  }
  function somar(L, id, n, balas) {
    for (var i = 0; i < L.length; i++) if (L[i][0] === id) { if (!Dados.arma(id)) L[i][1] += n; return; }
    L.push(balas > 0 ? [id, n, balas] : [id, n]);
  }
  /** Conteúdo de uma categoria: [[id, quantidade, balas no pente]]. `sorte` já vem com a semente certa. */
  function sortear(categoria, zona, sorte, vezes) {
    var T = Dados.saque(categoria) || Dados.saque('saque-casa'), L = [], cap = capitulo(zona), longe = 1 + 0.2 * ((CAPITULO_DA_ZONA[zona] || 1) - 1);
    if (!T || !T.tabela.length) return L;
    if (Number.isFinite(T.chance) && sorte() >= T.chance) return L;
    var n = vezes || T.sorteios[0] + Math.floor(sorte() * (T.sorteios[1] - T.sorteios[0] + 1)), total = 0, i, k, l, r, q, A;
    for (i = 0; i < T.tabela.length; i++) total += T.tabela[i][1] * (T.tabela[i][1] <= RARO ? longe : 1);
    for (k = 0; k < n; k++) {
      r = sorte() * total;
      for (i = 0; i < T.tabela.length - 1; i++) { l = T.tabela[i]; r -= l[1] * (l[1] <= RARO ? longe : 1); if (r < 0) break; }
      l = T.tabela[i]; q = l[2] + Math.floor(sorte() * (l[3] - l[2] + 1));
      if (capDoItem(l[0]) > cap) { somar(L, 'sucata', 1); continue; }              // arma de um capítulo que ainda não chegou
      A = Dados.arma(l[0]);
      if (A) { somar(L, l[0], 1, A.pente ? Math.floor(sorte() * (A.pente / 2 + 1)) : 0); continue; }
      somar(L, l[0], Math.max(1, Math.round(q * (QUANTIDADE[Sobrevivencia.dificuldade.nome] || 1))));
    }
    return L;
  }
  function lista() { return S.falsos || (typeof Construcoes !== 'undefined' && typeof Construcoes.recipientes === 'function' ? Construcoes.recipientes() : []); }
  function lugarNaFila(r) { return (PREFERE[r.tipo] === undefined ? 7 : PREFERE[r.tipo]); }
  /** A parte garantida deste móvel no prédio dele (a casa do sítio sempre rende o básico). Não depende da ordem de abrir. */
  function garantido(r, L) {
    var T = Dados.lista('saque'), i, k;
    for (i = 0; i < T.length; i++) {
      if (!T[i].predio || T[i].predio !== r.predio) continue;
      var irmaos = lista().filter(function (o) { return o.predio === r.predio; }).sort(function (a, b) { return lugarNaFila(a) - lugarNaFila(b) || (a.id < b.id ? -1 : 1); });
      var eu = -1;
      for (k = 0; k < irmaos.length; k++) if (irmaos[k].id === r.id) eu = k;
      if (eu < 0) { eu = 0; irmaos = [r]; }
      for (k = 0; k < T[i].partes.length; k++) if (Math.min(k, irmaos.length - 1) === eu) T[i].partes[k].forEach(function (e) { somar(L, e[0], e[1]); });
    }
    return L;
  }
  function conteudo(r) {
    var s = Sorte.de(Mundo.semente, resumo(r.id) | 0, 68), L = garantido(r, []);
    if (r.tipo === 'geladeira') { var g = s(); somar(L, g < 0.5 ? 'agua-limpa' : g < 0.72 ? 'agua-de-coco' : 'agua-suja', 1); }   // geladeira sempre tem o que beber
    sortear(r.categoria, Mundo.zona(r.x, r.z), s).forEach(function (e) { somar(L, e[0], e[1], e[2]); });
    return L;
  }

  // ── abrir, tirar, sobrar ─────────────────────────────────────────────────────────────────
  function guardarSobra(k, L) {
    if (!S.sobras[k]) { S.ordemSobras.push(k); if (S.ordemSobras.length > MAX_SOBRAS) delete S.sobras[S.ordemSobras.shift()]; }   // a mais velha se perde (30 §6)
    S.sobras[k] = L;
  }
  function tirarSobra(k) { if (S.sobras[k]) { delete S.sobras[k]; S.ordemSobras.splice(S.ordemSobras.indexOf(k), 1); } }
  function abrirRecipiente(r) {
    var k = chave(r.id), L = S.sobras[k];
    if (!S.abertos[k]) {
      S.abertos[k] = 1; S.contaAbertos++;
      L = conteudo(r);
      if (L.length) guardarSobra(k, L);
      if (typeof Construcoes !== 'undefined' && typeof Construcoes.marcarVasculhado === 'function') Construcoes.marcarVasculhado(r.id, true);
      Eventos.emitir('vasculhou', r.x, r.z, L.length, r.id);
    }
    if (!L || !L.length) { Hud.aviso(t('nadaAqui'), 2); return; }
    mostrar({ tipo: r.tipo, itens: L, fim: function () { if (!L.length) tirarSobra(k); } });
  }
  /** Abre a lista na tela. `fonte` = { tipo, itens (mexida no lugar), fim() ao fechar }. */
  function mostrar(fonte) { Jogo.abrirMochila(fonte); }

  /** Passa a linha `i` da fonte para a mochila (quanto couber). Devolve quanto entrou; `Inventario.motivo` diz por que faltou. */
  function pegar(fonte, i) {
    var e = fonte.itens[i];
    if (!e) return 0;
    if (Inventario.ehArma(e[0]) && Inventario.conta(e[0]) > 0) {
      if (!(e[2] > 0)) { Inventario.cabe(e[0]); fonte.motivo = 'ja-tem'; return 0; }
      Inventario.adicionar(Dados.arma(e[0]).municao, e[2], 'saque'); fonte.itens.splice(i, 1); fonte.motivo = 'balas';   // repetida: ficam as balas
      return 1;
    }
    var n = Inventario.adicionar(e[0], e[1], 'saque', e[2]);
    fonte.motivo = n < e[1] ? Inventario.motivo : '';
    if (n >= e[1]) fonte.itens.splice(i, 1); else if (n > 0) e[1] -= n;
    return n;
  }
  function pegarTudo(fonte) {
    var n = 0, falta = '', i = 0, antes;
    while (i < fonte.itens.length) { antes = fonte.itens.length; n += pegar(fonte, i); if (fonte.motivo) falta = fonte.motivo; if (fonte.itens.length === antes) i++; }
    fonte.motivo = falta;
    return n;
  }

  // ── o chão: sacos largados, o que o Afogado deixa, achados e a mochila caída ─────────────
  function perto2(o, x, z) { var dx = o.x - x, dz = o.z - z; return dx * dx + dz * dz; }
  /** Põe no chão, junto do saco que já houver a 1,6 m. `ate` = último dia em que ele existe (0 = fica). */
  function precioso(e) { var D = Dados.item(e[0]); return !!D && (D.cat === 'chave' || D.cat === 'ferramenta' || Inventario.ehArma(e[0]) || e[0] === 'bateria' || e[0] === 'pneu'); }
  function soltar(x, z, id, n, ate) {
    for (var i = 0; i < S.sacos.length; i++) if (!S.sacos[i].ate === !ate && perto2(S.sacos[i], x, z) < 2.6 && S.sacos[i].itens.length < 20) { somar(S.sacos[i].itens, id, n); return S.sacos[i]; }
    var s = { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, y: 0, ate: ate || 0, itens: [[id, n]] };
    s.y = Math.round(Colisao.pisoEm(x, z, (typeof Jogador !== 'undefined' && Jogador.pos ? Jogador.pos.y : Mundo.altura(x, z)) + 0.6) * 100) / 100;
    S.sacos.push(s);
    if (S.sacos.length > MAX_SACOS) { // o mais velho some, menos o que tem coisa da história, arma ou bateria de carro
      for (i = 0; i < S.sacos.length - 1; i++) if (!S.sacos[i].itens.some(precioso)) break;
      S.sacos.splice(i, 1);
    }
    S.relogio = 0;
    return s;
  }
  function tirarSaco(s) { var i = S.sacos.indexOf(s); if (i >= 0) S.sacos.splice(i, 1); S.relogio = 0; }
  Eventos.ouvir('afogado-morto', function (x, z, tipo) {
    var dia = Jogo.relogio.dia, T, L;
    if (S.diaMortos !== dia) { S.diaMortos = dia; S.mortos = 0; }
    var s = Sorte.de(Mundo.semente, dia, 7000 + S.mortos++), militar = tipo === 'blindado';
    if (militar && s() >= 0.35) return;
    T = militar ? 'saque-militar' : 'saque-afogado';
    L = sortear(T, Mundo.zona(x, z), s, militar ? 1 : 0);
    if (!L.length) return;
    var y = Mundo.altura(x, z);
    L.forEach(function (e) { var q = soltar(x, z, e[0], e[1], dia + 1); if (Math.abs(q.y - y) > 3) q.y = y; });
  });

  /** Tira tudo de uma fonte do chão; se sobrar ou forem muitos tipos, abre a lista. */
  function pegarDoChao(fonte, sumir) {
    if (fonte.itens.length > 2) { fonte.fim = function () { if (!fonte.itens.length) sumir(); }; mostrar(fonte); return; }
    var n = pegarTudo(fonte);
    if (n > 0) som('pegar', 1);
    if (!fonte.itens.length) sumir(); else avisarFalta(fonte.motivo);
  }
  function avisarFalta(m) {
    if (!m) return;
    if (m === 'balas') { Hud.aviso(t('jaTemBalas'), 2.4); return; }
    som('mochila-cheia', 0.9); Hud.aviso(t(m === 'ja-tem' ? 'jaTem' : m === 'peso' ? 'pesoDemais' : 'mochilaCheia'), 2.4);
  }

  // ── o botão de ação ──────────────────────────────────────────────────────────────────────
  function recipientePerto(x, y, z, fx, fz) {
    if (!S.falsos) return typeof Construcoes !== 'undefined' && typeof Construcoes.recipientePerto === 'function' ? Construcoes.recipientePerto(x, y, z, fx, fz, ALCANCE) : null;
    for (var i = 0, m = null, md = 1e9; i < S.falsos.length; i++) {
      var r = S.falsos[i], dx = r.x - x, dz = r.z - z, d = Math.sqrt(dx * dx + dz * dz);
      if (d < ALCANCE && d < md && Math.abs(r.y - y) < 2 && (d < 0.5 || (dx * fx + dz * fz) / d > 0.6)) { m = r; md = d; }
    }
    return m;
  }
  function oferecer(que, alvo, rotulo, d) { if (d < C.dist) { C.que = que; C.alvo = alvo; C.rotulo = rotulo; C.dist = d; } }
  /** Ao alcance da mão e, se não estiver aos pés, à frente. */
  function aoAlcance(o, x, y, z, fx, fz, alcance) {
    var dx = o.x - x, dz = o.z - z, d = Math.sqrt(dx * dx + dz * dz);
    return d < alcance && Math.abs(o.y - y) < 1.6 && (d < 0.9 || (dx * fx + dz * fz) / d > 0.35) ? d : 99;
  }
  function oQueHa(x, y, z, fx, fz) {
    C.rotulo = ''; C.dist = 50; C.que = ''; C.alvo = null;
    if (B.que) { C.rotulo = t('parar'); C.que = 'parar'; C.dist = 0; return C; }
    if (Inventario.usando) return null;
    var i, d, c = Inventario.caida;
    if (c) oferecer('caida', c, t('minhaMochila'), aoAlcance(c, x, y, z, fx, fz, ALCANCE_CHAO + 0.3) - 1);
    for (i = 0; i < S.sacos.length; i++) oferecer('saco', S.sacos[i], t('pegar'), aoAlcance(S.sacos[i], x, y, z, fx, fz, ALCANCE_CHAO) - 0.5);   // item solto vence móvel, e móvel vence porta
    for (i = 0; i < S.pontos.length; i++) oferecer('ponto', S.pontos[i], t('pegar'), aoAlcance(S.pontos[i], x, y, z, fx, fz, ALCANCE_CHAO) - 0.5);
    var r = recipientePerto(x, y, z, fx, fz);
    if (r) {
      var k = chave(r.id);
      d = Math.sqrt((r.x - x) * (r.x - x) + (r.z - z) * (r.z - z));
      if (!S.abertos[k]) oferecer('movel', r, t('vasculhar'), Math.min(d, 1.4)); else if (S.sobras[k]) oferecer('movel', r, t('abrir'), Math.min(d, 1.4)); else oferecer('vazio', r, t('vazio'), 3);
    }
    for (i = 0; S.pocos && i < S.pocos.length; i++) if ((d = aoAlcance(S.pocos[i], x, y, z, fx, fz, 2.2)) < 90 && (Sobrevivencia.sede < 95 || Inventario.conta('garrafa-vazia') > 0)) oferecer('poco', S.pocos[i], t('beber'), d);
    return C.rotulo && C.dist < 49 ? C : null;
  }
  function agir() {
    var q = C.que, a = C.alvo;
    if (q === 'parar') { parar(true); return; }
    if (q === 'vazio') { Hud.aviso(t('nadaAqui'), 1.6); return; }
    if (q === 'saco') pegarDoChao({ tipo: 'saco', itens: a.itens }, function () { tirarSaco(a); });
    else if (q === 'ponto') { a.mexido = true; pegarDoChao({ tipo: 'saco', itens: a.itens }, function () { S.abertos[a.k] = 1; S.pontos.splice(S.pontos.indexOf(a), 1); S.relogio = 0; }); }
    else if (q === 'caida') {
      var f = { tipo: 'saco', itens: a.itens }, some = function () { Inventario.esquecerCaida(); S.relogio = 0; };
      if (pegarTudo(f) > 0) som('pegar', 1);
      if (!f.itens.length) { some(); Hud.aviso(t('pegouMochila'), 3); } else { avisarFalta(f.motivo); f.fim = function () { if (!f.itens.length) some(); }; mostrar(f); }
    } else if (q === 'movel' && S.abertos[chave(a.id)]) abrirRecipiente(a);
    else if (q === 'movel' || q === 'poco') comecar(q, a);
  }
  Jogador.registrarInteracao(oQueHa);

  // ── vasculhar leva tempo: um anel fecha; andar, apanhar ou tocar de novo interrompe ──────
  function comecar(que, alvo) {
    B.que = que; B.alvo = alvo; B.t = 0; B.dura = que === 'poco' ? 1.6 : TEMPO[alvo.tipo] || 2;
    B.x = Jogador.pos.x; B.z = Jogador.pos.z; B.barulho = 0; B.som = 0;
    Entrada.desligar('correr'); if (alvo.partes) CarrosAbertos.abrir(alvo);
  }
  function parar(avisa) {
    if (!B.que) return;
    if (B.alvo && B.alvo.partes) CarrosAbertos.fechar(B.alvo);
    B.que = ''; B.alvo = null; Hud.progresso(-1);
    if (avisa) som('cancelar', 0.7);
  }
  Eventos.ouvir('dano-jogador', function (q, x, z, tipo) { if (B.que && tipo !== 'fome' && tipo !== 'sede') { parar(true); Hud.aviso(t('cancelado'), 1.4); } });
  function andarBusca(dt) {
    var p = Jogador.pos, dx = p.x - B.x, dz = p.z - B.z;
    if (Sobrevivencia.morto) { parar(false); return; }
    if (dx * dx + dz * dz > 0.12) { parar(true); return; }
    B.t += dt; B.barulho -= dt; B.som -= dt;
    if (B.som <= 0) { B.som = 1; som(B.que === 'poco' ? 'beber' : 'vasculhar', 0.8, B.alvo.x, B.alvo.z); }
    if (B.barulho <= 0 && B.que === 'movel') { B.barulho = 0.5; Eventos.emitir('barulho', p.x, p.z, Jogador.agachado ? 5 : 9, 'vasculhar'); }   // agachado remexe com mais cuidado
    Hud.progresso(Math.min(1, B.t / B.dura), t(B.que === 'poco' ? 'bebendo' : 'vasculhando'), '');
    if (B.t < B.dura) return;
    var que = B.que, a = B.alvo;
    parar(false);
    if (que === 'movel') abrirRecipiente(a); else beberDoPoco();
  }
  // O poço do sítio é fundo e limpo (bilhete-04): mata a sede e enche as garrafas vazias.
  function beberDoPoco() {
    var g = Inventario.conta('garrafa-vazia'), n = 0;
    Sobrevivencia.consumir({ sede: 40 });
    while (n < g && Inventario.remover('garrafa-vazia', 1)) { if (!Inventario.adicionar('agua-limpa', 1, 'silencio')) { Inventario.adicionar('garrafa-vazia', 1, 'silencio'); break; } n++; }
    if (n > 0) Eventos.emitir('item-pego', 'agua-limpa', n, 0, 'poco');
    Hud.aviso(t(n > 0 ? 'pocoFundo' : 'pocoBebeu'), 3);
    Eventos.emitir('item-usado', 'poco', 1, 0, 'beber');
  }

  // ── desenho: uma instanciada para todos os sacos e uma malha para a mochila caída ─────────
  function geometriaSaco() {
    var M = Malhas, L = [], pano = 0xb39a6b, g;
    g = M.cilindro(0.2, 0.27, 0.14, 9, 0x9c8458); L.push(g);
    g = M.cilindro(0.27, 0.2, 0.17, 9, pano); g.translate(0, 0.14, 0); L.push(g);
    g = M.cilindro(0.2, 0.07, 0.09, 9, 0xc2a977); g.translate(0, 0.31, 0); L.push(g);
    g = M.cilindro(0.085, 0.085, 0.035, 9, 0xd9861f); g.translate(0, 0.39, 0); L.push(g);     // a fita laranja: é o que se vê de longe
    g = M.cilindro(0.06, 0.15, 0.09, 7, 0xc2a977); g.translate(0, 0.42, 0); L.push(g);
    g = M.caixa(0.012, 0.13, 0.075, 0xe8962a); g.rotateZ(0.35); g.translate(0.17, 0.27, 0.05); L.push(g);
    g = M.fundir(L); L.forEach(function (x) { x.dispose(); });
    return g;
  }
  function geometriaMochila() {
    var M = Malhas, L = [], g;
    function bloco(lx, ly, lz, cor, x, y, z) { g = M.caixa(lx, ly, lz, cor); g.translate(x, y, z); L.push(g); }
    bloco(0.36, 0.44, 0.2, 0x5d6b46, 0, 0, 0); bloco(0.32, 0.08, 0.18, 0x6c7b52, 0, 0.44, 0); bloco(0.26, 0.2, 0.09, 0x4c5839, 0, 0.05, 0.14); bloco(0.27, 0.03, 0.1, 0xd9861f, 0, 0.2, 0.14);
    bloco(0.05, 0.4, 0.05, 0x2f352a, 0.11, 0.02, -0.12); bloco(0.05, 0.4, 0.05, 0x2f352a, -0.11, 0.02, -0.12);
    g = M.cilindro(0.085, 0.085, 0.46, 9, 0x9c3b2a); g.rotateZ(Math.PI / 2); g.translate(0.23, 0.6, 0); L.push(g);
    g = M.fundir(L); L.forEach(function (x) { x.dispose(); });
    g.rotateX(-0.22); g.translate(0, -0.02, 0);
    return g;
  }
  function iniciar() {
    var mat = Malhas.material('personagem');
    S.malha = new THREE.InstancedMesh(geometriaSaco(), mat, 24);
    S.malha.name = 'sacos'; S.malha.frustumCulled = false; S.malha.count = 0; S.malha.visible = false;
    S.trouxa = new THREE.Mesh(geometriaMochila(), mat);
    S.trouxa.name = 'mochila-caida'; S.trouxa.visible = false;
    Palco.cena.add(S.malha); Palco.cena.add(S.trouxa);
  }
  /** Duas vezes por segundo: apaga o que venceu, põe os achados perto e refaz as instâncias. */
  function arrumarChao() {
    var p = Jogador.pos, dia = Jogo.relogio.dia, n = 0, i, s, k;
    for (i = S.sacos.length - 1; i >= 0; i--) if (S.sacos[i].ate && S.sacos[i].ate < dia) S.sacos.splice(i, 1);
    for (i = 0; i < PONTOS.length; i++) {
      s = PONTOS[i];
      if (s.posto || perto2(s, p.x, p.z) > LONGE * LONGE) continue;
      s.posto = true; k = chave(s.id);
      if (S.abertos[k]) continue;
      var L = livrePerto(s.x, s.z);
      S.pontos.push({ k: k, x: L[0], z: L[1], y: Colisao.pisoEm(L[0], L[1], Mundo.altura(L[0], L[1]) + 1), mexido: !!S.restos[k], itens: S.restos[k] || s.itens.map(function (e) { return e.slice(); }) });
    }
    if (!S.pocos) { S.pocos = []; (typeof Estradas !== 'undefined' && Estradas.mapa ? Estradas.mapa().objetos : []).forEach(function (o) { if (o[0] === 'poco') S.pocos.push({ x: o[1], z: o[2], y: Mundo.altura(o[1], o[2]) }); }); }
    if (!S.malha) return;
    for (i = 0; i < S.sacos.length + S.pontos.length && n < 24; i++) {
      s = i < S.sacos.length ? S.sacos[i] : S.pontos[i - S.sacos.length];
      if (perto2(s, p.x, p.z) > LONGE * LONGE) continue;
      _q.setFromAxisAngle(CIMA, (s.x * 7.3 + s.z * 3.1) % 6.28); _p.set(s.x, s.y - 0.01, s.z); _e.setScalar(s.ate ? 0.85 : 1);
      _m.compose(_p, _q, _e); S.malha.setMatrixAt(n++, _m);
    }
    S.malha.count = n; S.malha.visible = n > 0; S.malha.instanceMatrix.needsUpdate = true;
    var c = Inventario.caida;
    S.trouxa.visible = !!c && perto2(c, p.x, p.z) < LONGE * LONGE;
    if (S.trouxa.visible) { S.trouxa.position.set(c.x, c.y, c.z); S.trouxa.rotation.y = c.x + c.z; }
  }
  function livrePerto(x, z) {
    for (var r = 0; r < 3; r += 0.5) for (var i = 0; i < 8; i++) { var a = i * 0.785, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (Colisao.livre(px, pz, 0.35)) return [px, pz]; }
    return [x, z];
  }

  // ── sistema ──────────────────────────────────────────────────────────────────────────────
  function zerar() {
    parar(false);
    S.abertos = Object.create(null); S.sobras = Object.create(null); S.ordemSobras = []; S.sacos = []; S.pontos = []; S.restos = Object.create(null); S.mortos = 0; S.diaMortos = 0; S.relogio = 0; S.contaAbertos = 0;
    for (var i = 0; i < PONTOS.length; i++) PONTOS[i].posto = false;
  }
  function limpo(L) {
    var r = [];
    if (Array.isArray(L)) L.forEach(function (e) { if (Array.isArray(e) && typeof e[0] === 'string' && /^[a-z0-9-]{2,32}$/.test(e[0]) && Number.isFinite(e[1]) && e[1] >= 1 && r.length < 40) { var o = [e[0], Math.floor(e[1])]; if (Number.isFinite(e[2]) && e[2] > 0) o.push(Math.floor(e[2])); r.push(o); } });
    return r;
  }
  var marcados = '';
  function marcarTodos() {   // o que já foi vasculhado aparece aberto depois de carregar
    if (typeof Construcoes === 'undefined' || typeof Construcoes.marcarVasculhado !== 'function' || typeof Construcoes.recipientes !== 'function') return;
    var L = Construcoes.recipientes(), cara = L.length ? L.length + L[0].id + L[L.length - 1].id : '';
    if (cara === marcados) return;             // nenhum prédio nasceu nem sumiu
    marcados = cara;
    L.forEach(function (r) { Construcoes.marcarVasculhado(r.id, !!S.abertos[chave(r.id)]); if (r.desmonte) Construcoes.marcarVasculhado(r.id + ':m', !!S.abertos[chave(r.id + ':m')]); });
  }
  var marcarEm = 0;
  Sistemas.registrar({
    nome: 'saque', ordem: 68,
    iniciar: iniciar,
    novaPartida: function () { zerar(); marcarEm = 0; marcados = '?'; },
    atualizar: function (dt) {
      if (B.que) andarBusca(dt);
      S.relogio -= dt; marcarEm -= dt;
      if (S.relogio <= 0) { S.relogio = 0.5; arrumarChao(); }
      if (marcarEm <= 0) { marcarEm = 2; marcarTodos(); }     // prédio que acabou de nascer: os móveis já abertos aparecem abertos
    },
    aoPausar: function (p) { if (p) parar(false); },
    salvar: function () {
      S.pontos.forEach(function (p) { if (!p.itens.length) S.abertos[p.k] = 1; });   // esvaziado com a lista ainda aberta
      var d = { a: Object.keys(S.abertos).join('.') };
      if (S.ordemSobras.length) { d.r = {}; S.ordemSobras.forEach(function (k) { d.r[k] = S.sobras[k]; }); }
      if (S.sacos.length) d.s = S.sacos.map(function (s) { return [s.x, s.y, s.z, s.ate, s.itens]; });
      // achado de que se tirou só uma parte
      var P = S.pontos.filter(function (p) { return p.mexido && p.itens.length; }); if (P.length) d.p = P.map(function (p) { return [p.k, p.itens]; });
      if (S.mortos) d.m = [S.diaMortos, S.mortos];
      return d;
    },
    carregar: function (d) {
      zerar();
      if (!d || typeof d !== 'object') return;
      if (typeof d.a === 'string') d.a.split('.').forEach(function (k) { if (/^[0-9a-z]{1,7}$/.test(k)) { S.abertos[k] = 1; S.contaAbertos++; } });
      if (d.r && typeof d.r === 'object') Object.keys(d.r).slice(0, MAX_SOBRAS).forEach(function (k) { var L = limpo(d.r[k]); if (L.length && /^[0-9a-z]{1,7}$/.test(k)) { S.abertos[k] = 1; guardarSobra(k, L); } });
      if (Array.isArray(d.s)) d.s.slice(0, MAX_SACOS).forEach(function (s) { if (!Array.isArray(s) || !Number.isFinite(s[0]) || !Number.isFinite(s[1]) || !Number.isFinite(s[2])) return; var L = limpo(s[4]); if (L.length) S.sacos.push({ x: s[0], y: s[1], z: s[2], ate: Number.isFinite(s[3]) ? s[3] : 0, itens: L }); });
      if (Array.isArray(d.p)) d.p.forEach(function (e) { var L = Array.isArray(e) ? limpo(e[1]) : []; if (L.length) S.restos[e[0]] = L; });
      if (Array.isArray(d.m) && Number.isFinite(d.m[0]) && Number.isFinite(d.m[1])) { S.diaMortos = d.m[0]; S.mortos = d.m[1]; }
      marcarEm = 0; marcados = '?';
    },
    descartar: function () {
      if (!S.malha) return;
      Palco.cena.remove(S.malha); Palco.cena.remove(S.trouxa); S.malha.geometry.dispose(); S.malha.dispose(); S.trouxa.geometry.dispose(); S.malha = null; S.trouxa = null;
    },
  });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.saque = {
    /** Recipientes de mentira, pelo mesmo contrato de Construcoes: [{ id, tipo, x, y, z, predio, zona, categoria }]. null volta aos de verdade. */
    falsos: function (L) { S.falsos = L; }, conteudo: conteudo, sortear: function (cat, zona, k) { return sortear(cat, zona, Sorte.de(k, 1, 1)); }, chave: chave,
    estado: function () { return JSON.parse(JSON.stringify({ abertos: Object.keys(S.abertos).length, sobras: S.sobras, sacos: S.sacos, pontos: S.pontos, fazendo: B.que, t: B.t, dura: B.dura })); },
    soltar: soltar, agir: agir,
    contato: function () { var y = Jogador.yaw, c = oQueHa(Jogador.pos.x, Jogador.pos.y, Jogador.pos.z, -Math.sin(y), -Math.cos(y)); return c ? { rotulo: c.rotulo, que: c.que, dist: c.dist } : null; },
    pontosFixos: function () { return PONTOS.map(function (p) { return { id: p.id, x: p.x, z: p.z }; }); },
  };

  return {
    soltar: soltar, pegar: pegar, pegarTudo: pegarTudo, avisarFalta: avisarFalta, conteudo: conteudo,
    /** Quantos recipientes já foram abertos nesta partida. */
    get abertos() { return S.contaAbertos; }, get fazendo() { return B.que; },
    vasculhado: function (id) { return !!S.abertos[chave(id)]; },
    /** Guarda no save que isto já foi feito aqui (o tanque e o motor dos carros parados: 64-veiculos.js). */
    marcar: function (id) { S.abertos[chave(id)] = 1; if (/:m$/.test(id)) Construcoes.marcarVasculhado(id, true); }, resumo: resumo,
    /** Há móveis para vasculhar no mundo de agora? (os objetivos do começo pulam o passo se não houver) */
    haRecipientes: function () { return lista().length > 0; },
  };
})();
