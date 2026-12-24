// Sobrevivência: vida, fôlego, fome, sede, ferimentos e a morte. Números: plano/30-sistemas.md §1 e §12.
// Quem fere chama `ferir`; quem pula ou golpeia chama `gastarFolego`; a corrida é cobrada aqui; comida,
// bebida e remédio chegam por `consumir` (o Inventário tira o item, aqui se aplica o efeito).
var Sobrevivencia = (function () {
  // Vida que volta sozinha, por minuto: a do plano com fome e sede acima da metade, e mais para quem comeu e
  // bebeu bem. É lenta de propósito: quem cura é atadura e kit.
  var CURA_POR_MIN = 1, CURA_BEM_POR_MIN = 3, BEM = 75, METADE = 50;
  // Estados ligados: segundos que faltam. No plano o sangramento e a fratura só passam com remédio; aqui
  // também passam sozinhos, porque ainda não há farmácia garantida nem cama perto do começo.
  var DURACAO = { sangramento: 150, enjoo: 180, fratura: 480 };
  var ESTADOS = ['sangramento', 'enjoo', 'fratura'];
  var CHANCE_SANGRAR = 0.2, COMECO_FOME = 70, COMECO_SEDE = 35;   // a história começa com sede (plano 10, cap. 1)
  var FOLGA_DO_GOLPE = 0.45;      // segundos em que outro golpe não conta: dez Afogados não matam num quadro
  var CANSADO_ATE = 18;           // quem zerou o fôlego só volta a correr com esta folga
  var DIFICULDADES = {
    leve: { nome: 'leve', dano: 0.6, vidaAfogado: 0.8, densidade: 0.75, sentidos: 0.85, fome: 0.7, ferida: 0.5 },
    normal: { nome: 'normal', dano: 1, vidaAfogado: 1, densidade: 1, sentidos: 1, fome: 1, ferida: 1 },
    dura: { nome: 'dura', dano: 1.4, vidaAfogado: 1.25, densidade: 1.25, sentidos: 1.15, fome: 1.3, ferida: 1.5 },
  };
  var GOLPES = { andarilho: 1, corredor: 1, inchado: 1, blindado: 1, sirene: 1, golpe: 1 };

  var S = {
    vida: 100, folego: 100, fome: 100, sede: 100, morto: false, causa: '', nasceu: 1,
    dif: DIFICULDADES.normal, folga: 0, semGolpe: 99, semGasto: 9, cansado: false, correndo: false, dormindo: false,
    est: { sangramento: 0, enjoo: 0, fratura: 0 }, alivio: 0, aosPoucos: 0, aosPoucosEm: 0, folegoLivre: 0, folegoRapido: 0, avisoFome: 0, avisoSede: 0,
  };
  var sorteio = Sorte.de(52, 11, 7);
  var antes = { x: 0, y: 0, z: 0, valendo: false };
  var queda = 0;                  // maior velocidade de queda desde que saiu do chão (m/s)
  var avisado = -1;               // relógio do último `dano-jogador` que veio de fora
  var relogio = 0;

  function num(v, padrao, min, max) { return Number.isFinite(v) ? limitar(v, min, max) : padrao; }

  // Os Afogados emitem `dano-jogador` E chamam ferir: o evento é só aviso (HUD e som), a conta é aqui.
  // Quem só chama ferir (queda, chuva) recebe o evento emitido por nós.
  var emitindo = false;
  Eventos.ouvir('dano-jogador', function () { if (!emitindo) avisado = relogio; });

  /** Tira vida. `tipo` vira a causa da morte; (x, z) é de onde veio. Devolve quanto tirou. */
  function ferir(qtd, tipo, x, z) {
    var q = Number.isFinite(qtd) ? qtd : 0;
    if (S.morto || q <= 0) return 0;
    var golpe = !!GOLPES[tipo];
    if (golpe && S.folga > 0) return 0;
    q *= S.dif.dano;
    if (golpe && typeof Inventario !== 'undefined') q *= Inventario.fatorDano;   // colete e capacete
    if (golpe) S.folga = FOLGA_DO_GOLPE;
    S.semGolpe = 0;
    S.vida = Math.max(0, S.vida - q);
    if (avisado !== relogio) {
      emitindo = true;
      Eventos.emitir('dano-jogador', q, Number.isFinite(x) ? x : Jogador.pos.x, Number.isFinite(z) ? z : Jogador.pos.z, tipo || '');
      emitindo = false;
    }
    if (S.vida <= 0) {
      S.morto = true; S.causa = tipo || 'desconhecida'; S.correndo = false;
      Eventos.emitir('jogador-morto', Jogador.pos.x, Jogador.pos.z, 0, S.causa);
    } else if (golpe && S.est.sangramento <= 0 && sorteio() < CHANCE_SANGRAR * S.dif.ferida) ligarEstado('sangramento');
    return q;
  }

  // ── ferimentos e o que os tira ───────────────────────────────────────────────────────────
  function ligarEstado(id) {
    if (!(id in S.est) || S.morto) return;
    var novo = S.est[id] <= 0;
    S.est[id] = DURACAO[id];
    if (novo) Eventos.emitir('estado-jogador', 0, 0, 1, id);
  }
  function tirarEstado(id) {
    if (!(S.est[id] > 0)) return false;
    S.est[id] = 0;
    Eventos.emitir('estado-jogador', 0, 0, 0, id);
    return true;
  }
  /** O item com este `uso` faria alguma diferença agora? */
  function ajudaria(u) {
    if (S.morto || !u) return false;
    if (u.fome > 0 && S.fome < 99) return true;
    if (u.sede > 0 && S.sede < 99) return true;
    if (u.vida > 0 && S.vida < 99.5) return true;
    if (u.folegoLivre > 0) return true;
    if (u.alivia > 0 && S.est.fratura > 0 && S.alivio <= 0) return true;
    for (var i = 0; u.tira && i < u.tira.length; i++) if (S.est[u.tira[i]] > 0) return true;
    return false;
  }
  /** Come, bebe ou aplica: `u` é o campo `uso` do item (30 §13.1). */
  function consumir(u) {
    if (S.morto || !u) return;
    if (u.fome) S.fome = limitar(S.fome + u.fome, 0, 100);
    if (u.sede) S.sede = limitar(S.sede + u.sede, 0, 100);
    if (u.vida > 0) { if (u.vidaEm > 0) { S.aosPoucos = u.vida / u.vidaEm; S.aosPoucosEm = u.vidaEm; } else curar(u.vida); }
    if (u.folegoEm > 0) S.folegoRapido = u.folegoEm;
    if (u.folegoLivre > 0) { S.folegoLivre = u.folegoLivre; S.folego = 100; S.cansado = false; }
    if (u.alivia > 0 && S.est.fratura > 0) S.alivio = u.alivia;
    for (var i = 0; u.tira && i < u.tira.length; i++) tirarEstado(u.tira[i]);
    if (u.da && sorteio() < (Number.isFinite(u.chance) ? u.chance : 1)) { ligarEstado(u.da); if (u.da === 'enjoo') Hud.aviso(t('ganhouEnjoo'), 3); }
  }
  function manco() { return S.est.fratura > 0 && S.alivio <= 0; }
  function pesado() { return typeof Inventario !== 'undefined' && Inventario.sobrepeso; }
  function podeCorrer() { return !S.cansado && !S.morto && !manco() && !pesado() && !(typeof Inventario !== 'undefined' && Inventario.usando); }

  /** Fome, sede, ferimentos e cura lenta em `dt` segundos. Separado do passo para os testes medirem meia hora em um instante. */
  function minutos(dt, correndo, andando) {
    var k = S.dif.fome * dt / 60, m = dt / 60, i, id;
    S.fome = Math.max(0, S.fome - (correndo ? 3.5 : andando ? 2 : 1.5) * k);
    S.sede = Math.max(0, S.sede - (correndo ? 6 : andando ? 3.3 : 2.5) * k * (S.est.enjoo > 0 ? 2 : 1));
    if (S.fome <= 0) minguar(2 * m, 'fome');
    if (S.sede <= 0) minguar(4 * m, 'sede');
    if (S.est.sangramento > 0) minguar(4 * m, 'sangramento');
    if (S.est.enjoo > 0) minguar(3 * m, 'enjoo');
    if (typeof Clima !== 'undefined' && Clima.exposto) minguar((Clima.estado === 'tempestade' ? 3 : 1.5) * m, 'chuva');   // a chuva daqui não é limpa
    for (i = 0; i < ESTADOS.length; i++) { id = ESTADOS[i]; if (S.est[id] > 0 && S.est[id] <= dt) tirarEstado(id); else if (S.est[id] > 0) S.est[id] -= dt; }
    if (S.alivio > 0) S.alivio -= dt;
    if (S.folegoLivre > 0) S.folegoLivre -= dt;
    if (S.folegoRapido > 0) S.folegoRapido -= dt;
    if (S.morto) return;
    if (S.aosPoucosEm > 0) { S.vida = Math.min(100, S.vida + S.aosPoucos * Math.min(dt, S.aosPoucosEm)); S.aosPoucosEm -= dt; }
    if (S.vida < 100 && S.fome > METADE && S.sede > METADE && S.est.sangramento <= 0) S.vida = Math.min(100, S.vida + (S.fome > BEM && S.sede > BEM ? CURA_BEM_POR_MIN : CURA_POR_MIN) * m);
    S.avisoFome = avisarBarra(S.fome, S.avisoFome, 'comFome', 'muitaFome');
    S.avisoSede = avisarBarra(S.sede, S.avisoSede, 'comSede', 'muitaSede');
  }
  // Um aviso em 25 e outro em 10 (30 §1.1); rearma quando a barra volta a subir.
  function avisarBarra(v, dito, um, dois) {
    var n = v < 10 ? 2 : v < 25 ? 1 : 0;
    if (n > dito) Hud.aviso(t(n === 2 ? dois : um), 3.5);
    return v > 30 ? 0 : Math.max(n, dito);
  }

  function curar(n) { if (!S.morto && Number.isFinite(n) && n > 0) S.vida = Math.min(100, S.vida + n); return S.vida; }

  /** Paga `n` de fôlego. false = está sem fôlego (não pula; o golpe sai mais lento). */
  function gastarFolego(n) {
    var q = Number.isFinite(n) ? n : 0;
    if (S.folegoLivre > 0 && !S.morto) return true;
    if (S.morto || S.folego <= 0.5) { Eventos.emitir('sem-folego', 0, 0, 0, 'golpe'); return false; }
    S.folego = Math.max(0, S.folego - q); S.semGasto = 0;
    if (S.folego <= 0) S.cansado = true;
    return true;
  }

  // Queda: sai da velocidade com que o corpo descia (o Jogador não precisa avisar). Até 3 m não dói;
  // acima, 8 por metro. Um salto grande num quadro só é teleporte, não queda.
  function medirQueda(dt, dy, dist) {
    if (dist > 3 || dy > 3 || dy < -3) { queda = 0; return; }
    var v = -dy / dt; if (v > 60) { queda = 0; return; }   // mais que isso ninguém cai: é troca de andar por código
    if (v > 1.5) { if (v > queda) queda = v; return; }
    if (queda > 11) {
      var metros = queda * queda / 40;   // v² / 2g, com o g de 20 do Jogador
      if (metros > 3.05) ferir((metros - 3) * 8, 'queda');
      if (metros > 5 && !S.morto) { ligarEstado('fratura'); Hud.aviso(t('ganhouFratura'), 4); }
    }
    queda = 0;
  }

  function atualizar(dt) {
    relogio += dt;
    if (S.morto) return;
    var p = Jogador.pos;
    if (!antes.valendo) { antes.x = p.x; antes.y = p.y; antes.z = p.z; antes.valendo = true; }
    var dx = p.x - antes.x, dz = p.z - antes.z, dy = p.y - antes.y;
    var dist = Math.sqrt(dx * dx + dz * dz), vel = dt > 0 ? dist / dt : 0;
    antes.x = p.x; antes.y = p.y; antes.z = p.z;
    if (S.dormindo) { queda = 0; if (S.folga > 0) S.folga -= dt; return; }
    if (dt > 0) medirQueda(dt, dy, dist);
    if (S.morto) return;
    if (S.folga > 0) S.folga -= dt;
    S.semGolpe += dt; S.semGasto += dt;

    var ape = Jogador.modo === 'ape';
    var correndo = ape && podeCorrer() && Entrada.acao('correr') && vel > 3.4 && dist < 3;
    if (correndo) {
      if (S.folegoLivre <= 0) S.folego -= 10 * dt;
      S.semGasto = 0;
      if (S.folego <= 0) { S.folego = 0; S.cansado = true; Eventos.emitir('sem-folego', 0, 0, 0, 'correr'); }
    } else if (S.semGasto > 1) {
      var teto = S.fome < 25 ? 70 : 100;
      var ganho = (vel > 0.4 ? 8 : 12) * (S.sede < 25 ? 0.5 : 1) * (pesado() ? 0.5 : 1) * (S.folegoRapido > 0 ? 1.5 : 1);
      if (S.folego < teto) S.folego = Math.min(teto, S.folego + ganho * dt);
    }
    if (S.cansado && S.folego >= CANSADO_ATE) S.cansado = false;
    S.correndo = correndo;

    minutos(dt, correndo, vel > 0.4);
  }
  // Perda contínua: sem seta de direção nem susto na tela.
  function minguar(q, causa) {
    if (S.morto) return;
    S.vida = Math.max(0, S.vida - q);
    if (S.vida <= 0) { S.morto = true; S.causa = causa; Eventos.emitir('jogador-morto', Jogador.pos.x, Jogador.pos.z, 0, causa); }
  }

  function sarar() {
    for (var i = 0; i < ESTADOS.length; i++) tirarEstado(ESTADOS[i]);
    S.alivio = 0; S.aosPoucosEm = 0; S.folegoLivre = 0; S.folegoRapido = 0; S.avisoFome = 0; S.avisoSede = 0;
  }
  function zerarQuadro() { S.dormindo = false; S.folga = 0; S.semGolpe = 99; S.semGasto = 9; S.cansado = false; S.correndo = false; antes.valendo = false; queda = 0; avisado = -1; }

  /** Acorda depois da morte: as barras do §12.1, sem ferimento, contando os dias vivos a partir de `dia`. */
  function acordar(dia) {
    S.vida = 60; S.folego = 100; S.fome = 50; S.sede = 50;
    sarar();
    S.morto = false; S.causa = ''; S.nasceu = Number.isFinite(dia) ? dia : 1;
    zerarQuadro();
  }

  function arredondar(v) { return Math.round(v * 10) / 10; }
  /** O que `salvar` gravaria para quem acabou de acordar: a morte é gravada na hora em que acontece. */
  function dadosDeAcordar(dia) { return { v: 60, f: 50, s: 50, o: 100, d: S.dif.nome, n: dia }; }

  Sistemas.registrar({
    nome: 'sobrevivencia', ordem: 52,
    novaPartida: function () {
      S.vida = 100; S.folego = 100; S.fome = COMECO_FOME; S.sede = COMECO_SEDE; S.morto = false; S.causa = ''; S.nasceu = 1;
      sarar(); zerarQuadro();
    },
    atualizar: atualizar,
    aoPausar: function () { antes.valendo = false; },
    salvar: function () {
      var d = { v: arredondar(S.vida), f: arredondar(S.fome), s: arredondar(S.sede), o: arredondar(S.folego), d: S.dif.nome, n: S.nasceu }, e = {}, algum = false;
      ESTADOS.forEach(function (id) { if (S.est[id] > 0) { e[id] = Math.ceil(S.est[id]); algum = true; } });
      if (algum) d.e = e;
      if (S.alivio > 0) d.a = Math.ceil(S.alivio);
      return d;
    },
    carregar: function (d) {
      if (!d || typeof d !== 'object') return;   // save de antes desta etapa: barras cheias
      S.vida = num(d.v, 100, 1, 100); S.fome = num(d.f, 100, 0, 100); S.sede = num(d.s, 100, 0, 100); S.folego = num(d.o, 100, 0, 100);
      S.nasceu = Math.floor(num(d.n, 1, 1, 99999));
      if (DIFICULDADES[d.d]) S.dif = DIFICULDADES[d.d];
      var e = d.e && typeof d.e === 'object' ? d.e : {};
      ESTADOS.forEach(function (id) { var s = num(e[id], 0, 0, DURACAO[id]); if (s > 0) { ligarEstado(id); S.est[id] = s; } });
      S.alivio = num(d.a, 0, 0, 600);
    },
  });

  // ── dormir (30 §1.6) ────────────────────────────────────────────────────────────────────
  // Uma noite inteira são 8 horas; menos que isso cobra e cura na proporção. A perna quebrada sara em duas noites.
  // Dormindo, a fome e a sede de sempre param: vale só o custo da noite. Quem conduz a cena é 67-estruturas.
  var NOITE = 8, SONO = { fome: 10, sede: 15, vida: 40, fratura: DURACAO.fratura / 2 }, LONGE = 25, MINIMO = 10;
  /** O que impede de dormir agora: '' | 'hora' | 'perto' | 'fome' | 'sede'. O telhado é com a cama. */
  function semSono() {
    var h = Clima.hora, p = Jogador.pos;
    if (S.morto) return 'hora';
    if (h >= 6 && h < 20 && !(Clima.chuva > 0.05)) return 'hora';
    if (typeof Afogados !== 'undefined' && Afogados.perto(p.x, p.z, LONGE) > 0) return 'perto';
    return S.fome < MINIMO ? 'fome' : S.sede < MINIMO ? 'sede' : '';
  }
  /** Passa `horas` de sono: custos, cura e fôlego. */
  function dormir(horas) {
    var k = limitar(horas / NOITE, 0, 2), i, id; if (S.morto || !(k > 0)) return;
    S.fome = Math.max(1, S.fome - SONO.fome * k); S.sede = Math.max(1, S.sede - SONO.sede * k); S.folego = 100; S.cansado = false;
    for (i = 0; i < ESTADOS.length; i++) { id = ESTADOS[i]; if (S.est[id] > 0) { S.est[id] -= id === 'fratura' ? SONO.fratura * k : horas * 60; if (S.est[id] < 0.5) tirarEstado(id); } }
    curar(SONO.vida * k);
  }

  function passo() { return manco() || pesado() ? 0.7 : 1; }

  if (window.__PULSY_TEST__) {
    window.__PULSY_TEST__.sobrevivencia = {
      ferir: ferir, curar: curar, gastar: gastarFolego,
      estado: function () { return { vida: S.vida, folego: S.folego, fome: S.fome, sede: S.sede, morto: S.morto, causa: S.causa, nasceu: S.nasceu, cansado: S.cansado, correndo: S.correndo, dificuldade: S.dif.nome, est: { sangramento: S.est.sangramento, enjoo: S.est.enjoo, fratura: S.est.fratura }, passo: passo(), podeCorrer: podeCorrer() }; },
      /** Passa `s` segundos só de fome, sede, ferimento e cura (nada mais do jogo anda). */
      passar: function (s, correndo, andando) { for (var i = 0; i < s * 10 && !S.morto; i++) minutos(0.1, !!correndo, andando !== false); },
      barras: function (f, s) { if (Number.isFinite(f)) S.fome = f; if (Number.isFinite(s)) S.sede = s; }, ligar: ligarEstado, sarar: sarar, consumir: consumir,
      sorte: function (v) { sorteio = Number.isFinite(v) ? function () { return v; } : Sorte.de(52, 11, 7); },
      definir: function (v, o) { if (Number.isFinite(v)) S.vida = v; if (Number.isFinite(o)) { S.folego = o; S.cansado = o <= 0; } },
    };
  }

  return {
    ferir: ferir, curar: curar, gastarFolego: gastarFolego, acordar: acordar, dadosDeAcordar: dadosDeAcordar,
    definirDificuldade: function (nome) { if (DIFICULDADES[nome]) S.dif = DIFICULDADES[nome]; },
    /** Multiplicadores do §12.2: { dano, vidaAfogado, densidade, sentidos, fome }. */
    get dificuldade() { return S.dif; },
    get vida() { return S.vida; }, get folego() { return S.folego; }, get fome() { return S.fome; }, get sede() { return S.sede; },
    get morto() { return S.morto; }, get causa() { return S.causa; }, get nasceu() { return S.nasceu; },
    get podeCorrer() { return podeCorrer(); }, get correndo() { return S.correndo; },
    get temFomeESede() { return true; },
    consumir: consumir, ajudaria: ajudaria,
    semSono: semSono, dormir: dormir, /** Liga e desliga o sono: enquanto dura, fome e sede só gastam por `dormir`. */
    set dormindo(v) { S.dormindo = !!v; }, get dormindo() { return S.dormindo; },
    /** Segundos que faltam de um estado ('sangramento', 'enjoo', 'fratura'); 0 = não tem. */
    tem: function (id) { return S.est[id] || 0; }, get manco() { return manco(); },
    /** Multiplicador da velocidade de andar: 0,7 com peso demais ou a perna machucada. O Jogador multiplica `vmax` por ele. */
    get passo() { return passo(); },
  };
})();
