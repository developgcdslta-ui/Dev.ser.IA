// Sobrevivência: vida, fôlego, (fome e sede, ainda desligadas) e a morte. Números: plano/30-sistemas.md
// §1 e §12. Quem fere chama `ferir`; quem pula ou golpeia chama `gastarFolego`; a corrida é cobrada aqui.
var Sobrevivencia = (function () {
  // Ainda não existe comida nem água para achar: com a queda ligada o jogador morreria sem defesa.
  // Ligue quando o inventário tiver o que comer e beber; o HUD passa a mostrar as 4 barras sozinho.
  var FOME_E_SEDE = false;
  // Pelo mesmo motivo (não há atadura nem kit), a vida volta sozinha depois de um tempo sem apanhar.
  // Com remédio no jogo, ponha 0: sobra só o +1/min do plano.
  var CURA_PROVISORIA = 1.2;      // por segundo
  var CURA_DEPOIS_DE = 10;        // segundos sem levar golpe
  var FOLGA_DO_GOLPE = 0.45;      // segundos em que outro golpe não conta: dez Afogados não matam num quadro
  var CANSADO_ATE = 18;           // quem zerou o fôlego só volta a correr com esta folga
  var DIFICULDADES = {
    leve: { nome: 'leve', dano: 0.6, vidaAfogado: 0.8, densidade: 0.75, sentidos: 0.85, fome: 0.7 },
    normal: { nome: 'normal', dano: 1, vidaAfogado: 1, densidade: 1, sentidos: 1, fome: 1 },
    dura: { nome: 'dura', dano: 1.4, vidaAfogado: 1.25, densidade: 1.25, sentidos: 1.15, fome: 1.3 },
  };
  var GOLPES = { andarilho: 1, corredor: 1, inchado: 1, blindado: 1, sirene: 1, golpe: 1 };

  var S = {
    vida: 100, folego: 100, fome: 100, sede: 100, morto: false, causa: '', nasceu: 1,
    dif: DIFICULDADES.normal, folga: 0, semGolpe: 99, semGasto: 9, cansado: false, correndo: false,
  };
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
    }
    return q;
  }

  function curar(n) { if (!S.morto && Number.isFinite(n) && n > 0) S.vida = Math.min(100, S.vida + n); return S.vida; }

  /** Paga `n` de fôlego. false = está sem fôlego (não pula; o golpe sai mais lento). */
  function gastarFolego(n) {
    var q = Number.isFinite(n) ? n : 0;
    if (S.morto || S.folego <= 0.5) { Eventos.emitir('sem-folego', 0, 0, 0, 'golpe'); return false; }
    S.folego = Math.max(0, S.folego - q); S.semGasto = 0;
    if (S.folego <= 0) S.cansado = true;
    return true;
  }

  // Queda: sai da velocidade com que o corpo descia (o Jogador não precisa avisar). Até 3 m não dói;
  // acima, 8 por metro. Um salto grande num quadro só é teleporte, não queda.
  function medirQueda(dt, dy, dist) {
    if (dist > 3 || dy > 3 || dy < -3) { queda = 0; return; }
    var v = -dy / dt;
    if (v > 1.5) { if (v > queda) queda = v; return; }
    if (queda > 11) {
      var metros = queda * queda / 40;   // v² / 2g, com o g de 20 do Jogador
      if (metros > 3.05) ferir((metros - 3) * 8, 'queda');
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
    if (dt > 0) medirQueda(dt, dy, dist);
    if (S.morto) return;
    if (S.folga > 0) S.folga -= dt;
    S.semGolpe += dt; S.semGasto += dt;

    var ape = Jogador.modo === 'ape';
    var correndo = ape && !S.cansado && Entrada.acao('correr') && vel > 3.4 && dist < 3;
    if (correndo) {
      S.folego -= 10 * dt; S.semGasto = 0;
      if (S.folego <= 0) { S.folego = 0; S.cansado = true; Eventos.emitir('sem-folego', 0, 0, 0, 'correr'); }
    } else if (S.semGasto > 1) {
      var teto = FOME_E_SEDE && S.fome < 25 ? 70 : 100;
      var ganho = (vel > 0.4 ? 8 : 12) * (FOME_E_SEDE && S.sede < 25 ? 0.5 : 1);
      if (S.folego < teto) S.folego = Math.min(teto, S.folego + ganho * dt);
    }
    if (S.cansado && S.folego >= CANSADO_ATE) S.cansado = false;
    S.correndo = correndo;

    if (FOME_E_SEDE) {
      var k = S.dif.fome * dt / 60;
      S.fome = Math.max(0, S.fome - (correndo ? 3.5 : vel > 0.4 ? 2 : 1.5) * k);
      S.sede = Math.max(0, S.sede - (correndo ? 6 : vel > 0.4 ? 3.3 : 2.5) * k);
      if (S.fome <= 0) minguar(2 * dt / 60, 'fome');
      if (S.sede <= 0) minguar(4 * dt / 60, 'sede');
    }
    if (S.vida < 100 && S.fome > 50 && S.sede > 50) {
      S.vida = Math.min(100, S.vida + (1 / 60 + (S.semGolpe > CURA_DEPOIS_DE ? CURA_PROVISORIA : 0)) * dt);
    }
  }
  // Perda contínua: sem seta de direção nem susto na tela.
  function minguar(q, causa) {
    if (S.morto) return;
    S.vida = Math.max(0, S.vida - q);
    if (S.vida <= 0) { S.morto = true; S.causa = causa; Eventos.emitir('jogador-morto', Jogador.pos.x, Jogador.pos.z, 0, causa); }
  }

  function zerarQuadro() { S.folga = 0; S.semGolpe = 99; S.semGasto = 9; S.cansado = false; S.correndo = false; antes.valendo = false; queda = 0; avisado = -1; }

  /** Acorda depois da morte: as barras do §12.1, sem ferimento, contando os dias vivos a partir de `dia`. */
  function acordar(dia) {
    S.vida = 60; S.folego = 100; S.fome = 50; S.sede = 50;
    if (!FOME_E_SEDE) { S.fome = 100; S.sede = 100; }
    S.morto = false; S.causa = ''; S.nasceu = Number.isFinite(dia) ? dia : 1;
    zerarQuadro();
  }

  function arredondar(v) { return Math.round(v * 10) / 10; }
  /** O que `salvar` gravaria para quem acabou de acordar: a morte é gravada na hora em que acontece. */
  function dadosDeAcordar(dia) { return { v: 60, f: FOME_E_SEDE ? 50 : 100, s: FOME_E_SEDE ? 50 : 100, o: 100, d: S.dif.nome, n: dia }; }

  Sistemas.registrar({
    nome: 'sobrevivencia', ordem: 52,
    novaPartida: function () {
      S.vida = 100; S.folego = 100; S.fome = 100; S.sede = 100; S.morto = false; S.causa = ''; S.nasceu = 1;
      zerarQuadro();
    },
    atualizar: atualizar,
    aoPausar: function () { antes.valendo = false; },
    salvar: function () { return { v: arredondar(S.vida), f: arredondar(S.fome), s: arredondar(S.sede), o: arredondar(S.folego), d: S.dif.nome, n: S.nasceu }; },
    carregar: function (d) {
      if (!d || typeof d !== 'object') return;   // save de antes desta etapa: barras cheias
      S.vida = num(d.v, 100, 1, 100); S.fome = num(d.f, 100, 0, 100); S.sede = num(d.s, 100, 0, 100); S.folego = num(d.o, 100, 0, 100);
      S.nasceu = Math.floor(num(d.n, 1, 1, 99999));
      if (DIFICULDADES[d.d]) S.dif = DIFICULDADES[d.d];
    },
  });

  if (window.__PULSY_TEST__) {
    window.__PULSY_TEST__.sobrevivencia = {
      ferir: ferir, curar: curar, gastar: gastarFolego,
      estado: function () { return { vida: S.vida, folego: S.folego, fome: S.fome, sede: S.sede, morto: S.morto, causa: S.causa, nasceu: S.nasceu, cansado: S.cansado, correndo: S.correndo, dificuldade: S.dif.nome }; },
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
    get podeCorrer() { return !S.cansado && !S.morto; }, get correndo() { return S.correndo; },
    get temFomeESede() { return FOME_E_SEDE; },
  };
})();
