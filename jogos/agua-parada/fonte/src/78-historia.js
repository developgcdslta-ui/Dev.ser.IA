// História: capítulos, objetivos, bilhetes, rádio, trancas e as cenas com Afogados. Enredo: plano/10-historia.md.
//
// Texto e lugar são DADOS: historia.json (capítulos, bilhetes, rádio) e cenas.json (onde está cada coisa, desenhada
// por `Cenas`, 79). Aqui fica só a regra: o que cada coisa faz quando se mexe nela, o que fecha um objetivo e o que isso
// destrava. Um objetivo fecha fora de ordem se o lugar já estiver ao alcance; o HUD mostra o primeiro ainda aberto.
//
//   Historia.capitulo   1..7      .ligada   falso nos testes dos outros sistemas (tudo liberado, como no capítulo 6)
//   Historia.tem(id)    objetivo, transmissão ou `f-…` já aconteceu        .densidade(x, z)   quanto a história mudou o bando dali
//   Historia.abrirDiario()   .retorno   [x, z] de quem morre sem cama
//
// No save: c = capítulo, f = o que já aconteceu, b = bilhetes lidos, q = rádio na fila. O objetivo atual nunca é guardado.
var Historia = (function () {
  var TEXTOS = {
    'pt-BR': {
      ler: 'Ler', pegar: 'Pegar', abrir: 'Abrir', vasculhar: 'Vasculhar', girar: 'Girar', encher: 'Encher', dormir: 'Dormir', capitulo: 'Capítulo', seguir: 'Toque para seguir', dia: 'Dia', bilhetes: 'Bilhetes', radio: 'Rádio',
      girando: 'Girando', enchendo: 'Enchendo', abrindo: 'Abrindo', vasculhando: 'Vasculhando',
      semPe: 'Emperrada. Um pé de cabra abre', trancada: 'Trancada', semChaveIgreja: 'Trancada. A Zilda deve ter a chave', semCracha: 'Só abre com crachá da CMC', frente: 'Trancada. Tem uma porta nos fundos', semChavePonte: 'Trancado. O posto policial fechou a ponte',
      cheia: 'Garrafas cheias: +{n}', bebeu: 'Água de antes. Você bebeu até passar', vaziaAcabou: 'A caixa secou', registro: 'Um registro fechado. Falta o outro', registros: 'A água parou. A praça está secando', portao: 'O portão da Ponte Velha está aberto',
      alarme: 'O alarme!', solte: 'Precisa ficar girando', feito: 'Feito', cabe: 'Sua mochila está cheia', semCartao: 'Só abre com o cartão da Quarentena', serra: 'O Portão da Serra está aberto',
      falta: ['Leia os 33 bilhetes ({n} lidos)', 'Entre no laboratório da CMC', 'Ache a lista de voo, no heliponto', 'Abra o armário da torre de rádio', 'Aguente um ataque inteiro na sua base', 'Novo jogo: e se você abrisse as comportas?', 'Novo jogo: e se você lacrasse a galeria?', 'O que faltou'], fundos: 'Trancada por dentro. Entre pelo outro lado', cortar: 'Cortar', cortando: 'Cortando', fabricar: 'Oficina', semMacarico: 'Aço soldado. Só um maçarico corta', semGas: 'Falta o cilindro de gás aqui perto', ouviram: 'O corte ecoa no vale. Eles ouviram', esfria: 'O aço está esfriando. Volte ao corte', tunel: 'O Túnel do Mirante está aberto', oficina: 'A oficina do Tião funciona: munição e peças',
      obra: 'construa no terreno (6 peças)', cama: 'faça uma cama debaixo de um telhado', quando: 'Quando der: ',
    },
    en: {
      ler: 'Read', pegar: 'Take', abrir: 'Open', vasculhar: 'Search', girar: 'Turn', encher: 'Fill', dormir: 'Sleep', capitulo: 'Chapter', seguir: 'Tap to continue', dia: 'Day', bilhetes: 'Notes', radio: 'Radio',
      girando: 'Turning', enchendo: 'Filling', abrindo: 'Opening', vasculhando: 'Searching',
      semPe: 'Stuck. A crowbar would open it', trancada: 'Locked', semChaveIgreja: 'Locked. Zilda must have the key', semCracha: 'Opens only with a CMC badge', frente: 'Locked. There is a back door', semChavePonte: 'Locked. The police post closed the bridge',
      cheia: 'Bottles filled: +{n}', bebeu: 'Water from before. You drank your fill', vaziaAcabou: 'The tank ran dry', registro: 'One valve closed. One to go', registros: 'The water stopped. The square is drying', portao: 'The Old Bridge gate is open',
      alarme: 'The alarm!', solte: 'You have to keep turning', feito: 'Done', cabe: 'Your backpack is full', semCartao: 'Opens only with the Quarantine card', serra: 'The Range Gate is open',
      fundos: 'Locked from inside. Go in the other side', cortar: 'Cut', cortando: 'Cutting', fabricar: 'Workshop', semMacarico: 'Welded steel. Only a cutting torch works', semGas: 'The gas cylinder must be close by', ouviram: 'The cutting echoes in the valley. They heard it', esfria: 'The steel is cooling. Get back to it', tunel: 'The Mirante Tunnel is open', oficina: 'Tião\'s workshop works: ammo and parts',
      obra: 'build on the lot (6 pieces)', cama: 'make a bed under a roof', quando: 'When you can: ',
    },
    es: {
      ler: 'Leer', pegar: 'Tomar', abrir: 'Abrir', vasculhar: 'Registrar', girar: 'Girar', encher: 'Llenar', dormir: 'Dormir', capitulo: 'Capítulo', seguir: 'Toca para seguir', dia: 'Día', bilhetes: 'Notas', radio: 'Radio',
      girando: 'Girando', enchendo: 'Llenando', abrindo: 'Abriendo', vasculhando: 'Registrando',
      semPe: 'Atascada. Una palanca la abre', trancada: 'Cerrada', semChaveIgreja: 'Cerrada. Zilda debe de tener la llave', semCracha: 'Solo abre con credencial de la CMC', frente: 'Cerrada. Hay una puerta atrás', semChavePonte: 'Cerrado. El puesto policial cerró el puente',
      cheia: 'Botellas llenas: +{n}', bebeu: 'Agua de antes. Bebiste hasta saciarte', vaziaAcabou: 'El tanque se secó', registro: 'Una válvula cerrada. Falta la otra', registros: 'El agua se detuvo. La plaza se seca', portao: 'El portón del Puente Viejo está abierto',
      alarme: '¡La alarma!', solte: 'Hay que seguir girando', feito: 'Hecho', cabe: 'Tu mochila está llena', semCartao: 'Solo abre con la tarjeta de la Cuarentena', serra: 'El Portón de la Sierra está abierto',
      fundos: 'Cerrada por dentro. Entra por el otro lado', cortar: 'Cortar', cortando: 'Cortando', fabricar: 'Taller', semMacarico: 'Acero soldado. Solo un soplete lo corta', semGas: 'Falta el cilindro de gas aquí cerca', ouviram: 'El corte resuena en el valle. Te oyeron', esfria: 'El acero se enfría. Vuelve al corte', tunel: 'El Túnel del Mirante está abierto', oficina: 'El taller de Tião funciona: munición y piezas',
      obra: 'construye en el terreno (6 piezas)', cama: 'haz una cama bajo techo', quando: 'Cuando puedas: ',
    },
  };
  var T = TEXTOS[IDIOMA] || TEXTOS['pt-BR'];
  var ALCANCE = 2, ULTIMO = 6;                       // ULTIMO: o último capítulo que já se joga até o fim
  // O que cada coisa faz: rotulo, segundos de mão ocupada, o que dá, o que pede e o barulho que faz (raio em metros).
  var COISAS = {
    'mala-comboio': { rot: 'vasculhar', faz: 'vasculhando', dura: 1.6, da: [['agua-limpa', 1], ['pano', 2]], ouve: 7 },
    'porta-luvas': { rot: 'vasculhar', faz: 'vasculhando', dura: 1.4, da: [['pe-de-cabra', 1]], ouve: 7 },
    'maleta-comboio': { rot: 'abrir', faz: 'abrindo', dura: 2, pede: 'pe-de-cabra', sem: 'semPe', da: [['radio-de-pilha', 1], ['atadura', 2]], ouve: 14, som: 'quebra-madeira' },
    'chave-da-igreja': { rot: 'pegar', da: [['chave-da-igreja', 1]] },
    'registro-caixa': { rot: 'encher', faz: 'enchendo', dura: 2.4, repete: true, usar: encherNaCaixa, ouve: 10, somVai: 'beber' },
    'caixa-suprimentos': { rot: 'abrir', faz: 'abrindo', dura: 2, pede: 'pe-de-cabra', sem: 'semPe', da: [['martelo', 1], ['prego', 30], ['madeira', 10]], ouve: 14, som: 'quebra-madeira' },
    'chave-da-ponte': { rot: 'pegar', da: [['chave-da-ponte', 1], ['pistola', 1], ['municao-9mm', 12]] },
    'portao-ponte': { rot: 'abrir', faz: 'abrindo', dura: 2.2, pede: 'chave-da-ponte', sem: 'semChavePonte', usar: abrirPonte, ouve: 24, som: 'portao', alcance: 3.4 },
    'cracha-cmc': { rot: 'pegar', da: [['cracha-cmc', 1]] },
    'volante-1': { rot: 'girar', faz: 'girando', dura: 15, guarda: true, usar: fecharRegistro, ouve: 30, somVai: 'registro-gira' },
    'volante-2': { rot: 'girar', faz: 'girando', dura: 15, guarda: true, usar: fecharRegistro, ouve: 30, somVai: 'registro-gira' },
    'guiche-rodoviaria': { rot: 'vasculhar', faz: 'vasculhando', dura: 1.8, da: [['chave-do-sedan', 1], ['pilha', 2]], ouve: 7 },
    'cama-sitio': { rot: 'dormir', repete: true, usar: deitar },
    'caixa-vermelha': { rot: 'abrir', faz: 'abrindo', dura: 1.4, da: [['chave-da-picape', 1]], ouve: 9, som: 'porta-metal' },
    'ferramentas-do-tiao': { rot: 'pegar', da: [['chave-inglesa', 1]], fica: true },
    'bancada-do-tiao': { rot: 'fabricar', repete: true, usar: oficina },
    'peca-bateria': { rot: 'pegar', da: [['bateria', 1]] },
    'peca-pneu': { rot: 'pegar', da: [['pneu', 1]] },
    macarico: { rot: 'pegar', da: [['macarico', 1]] },
    'armario-lab': { rot: 'abrir', faz: 'abrindo', dura: 1.6, da: [['antibiotico', 1], ['filtro-de-carvao', 1], ['kit-medico', 1], ['alcool', 2]], ouve: 8, som: 'porta-metal' },
    'portao-tunel': { rot: 'cortar', faz: 'cortando', dura: 90, pede: 'macarico', sem: 'semMacarico', pode: temGas, guarda: true, usar: abrirTunel, ouve: 70, origem: 'macarico', somVai: 'macarico-corta', icone: 'macarico', cada: 0.9, alcance: 1.6, frente: true },
    'gaveta-do-renan': { rot: 'abrir', faz: 'abrindo', dura: 1.4, usar: abrirGaveta, ouve: 8, som: 'porta-metal' },
    'cartao-da-quarentena': { rot: 'pegar', da: [['cartao-da-quarentena', 1]], depois: 'gaveta-do-renan' },
    'portao-serra': { rot: 'abrir', faz: 'abrindo', dura: 2.4, pede: 'cartao-da-quarentena', sem: 'semCartao', usar: abrirSerra, ouve: 30, som: 'portao', alcance: 4.4 },
  };
  var NA_GAVETA = ['bilhete-28', 'cartao-da-quarentena'];
  // O corte do portão do túnel: as levas de Afogados que o barulho chama, e quanto ele aguenta parado antes de esfriar até o último terço.
  var LEVAS = [15, 45, 75], LEVA = [8, 9, 9], ESPERA_CORTE = 15, TERCO = 30, GAS_PERTO = 7;
  // Quem espera em cada cena, até o objetivo `ate` fechar. As posições vêm de cenas.json (`bando-…`) ou daqui.
  var BANDOS = [
    { id: 'bando-vala', ate: 'c1-o4', de: 1 }, { id: 'bando-cela', ate: 'c2-o7', de: 1 }, { id: 'bando-isolamento', ate: 'c3-o2', de: 3 }, { id: 'bando-corredor', ate: 'c3-o3', de: 3 }, { id: 'bando-chafariz', ate: 'c3-o4', de: 3 },
    { id: 'bando-igreja', chao: 1, ate: 'c2-o4', de: 2 }, { id: 'bando-ligacao', chao: 1, ate: 'c4-o6', de: 4 }, { id: 'bando-avenida', chao: 1, ate: 'c4-o6', de: 4 }, { id: 'bando-tunel', chao: 1, ate: 'c4-o6', de: 4 }, { id: 'bando-pasto', chao: 1, ate: 'c5-o5', de: 5 },
    { id: 'bando-tanque', ate: 'c4-o3', de: 3 }, { id: 'bando-tiao', ate: 'c4-o4', de: 3 },
    { id: 'bando-entrada', chao: 1, ate: 'c5-o1', de: 5 }, { id: 'bando-hospital', chao: 1, ate: 'c5-o2', de: 5 }, { id: 'bando-comando', chao: 1, ate: 'c5-o3', de: 5 }, { id: 'bando-triagem', chao: 1, ate: 'c5-o5', de: 5 }, { id: 'bando-heliponto', chao: 1, ate: 'c5-o4', de: 5 }, { id: 'bando-paiol', chao: 1, ate: 'x-paiol', de: 5 },
  ];
  // bilhete lido → o que acontece
  var LEU = { 15: 'radio-09', 17: 'radio-10', 24: 'radio-15', 27: 'radio-17', 29: 'radio-18' };
  var VOZ = { Marta: 'voz-marta', 'Tião': 'voz-tiao', 'Capitão Renan': 'voz-renan' };

  // O capítulo 6 traz as coisas, os bandos e as regras dele (92-capitulo-6.js), por aqui.
  var CAP6 = null;
  function estender(E) { var k; CAP6 = E; for (k in TEXTOS) for (var n in E.textos[k]) TEXTOS[k][n] = E.textos[k][n]; for (k in E.coisas) COISAS[k] = E.coisas[k]; for (k in E.checa) CHECA[k] = E.checa[k]; BANDOS.push.apply(BANDOS, E.bandos); return MAO; }
  var H = {
    dados: null, cenas: null, ligada: true, c: 1, f: Object.create(null), b: Object.create(null), fila: [], relogio: 0, mostrado: '', alvoDe: '', calmo: 0, cartao: 0, abre: 0,
    caixa: 12, volta: Object.create(null), alarme: 0, somAlarme: 0, fogo: 0, corte: { parado: 0, leva: 0, faisca: 0, luz: null, avisou: false }, tunel: 0, serra: 0, gravacao: 0, andou: 0, ax: 0, az: 0, viu: '', testando: false,
  };
  function tx(k, n) { return n === undefined ? T[k] : T[k].replace('{n}', String(n)); }
  // O que o capítulo 6 usa daqui.
  var MAO = { get h() { return H; }, tem: tem, feita: feita, lugar: lugar, perto: perto, radio: radio, som: som, tx: tx, por: function (k) { H.f[k] = 1; H.mostrado = ''; }, tirar: function (k) { delete H.f[k]; }, concluir: concluir, conferir: conferir, gravar: gravar, largar: largar, pe: pe, trancas: trancas, fechar: function () { H.c = 7; H.mostrado = ''; gravar(); }, falar: function (id, r) { H.dados.radios[id] = r; radio(id); }, arrumarCenas: arrumarCenas, get noAr() { return F.id; } };
  function som(nome, vol, x, z) { if (typeof Som !== 'undefined') Som.tocar(nome, vol === undefined ? 1 : vol, x, z); }
  function tem(id) { return !!H.f[id]; }
  function cap(n) { var L = H.dados ? H.dados.capitulos : [], i; for (i = 0; i < L.length; i++) if (L[i].n === n) return L[i]; return null; }
  function lugar(id) { return typeof Cenas !== 'undefined' ? Cenas.lugar(id) : null; }
  function numeroDe(id) { return id.indexOf('bilhete-') === 0 ? Number(id.slice(8)) : 0; }
  function bilhete(n) { var L = H.dados ? H.dados.bilhetes : [], i; for (i = 0; i < L.length; i++) if (L[i].n === n) return L[i]; return null; }
  /** A coisa já foi lida, pega ou usada? */
  function feita(id) { var n = numeroDe(id); return n ? !!H.b[n] : !!H.f['x-' + id]; }
  function calmo() { return typeof Afogados === 'undefined' || Afogados.perseguindo <= 0; }

  // ── objetivos ────────────────────────────────────────────────────────────────────────────
  function perto(x, z, r) { var dx = Jogador.pos.x - x, dz = Jogador.pos.z - z; return dx * dx + dz * dz < r * r; }
  function fezTudo(o) { for (var i = 0; o.faz && i < o.faz.length; i++) if (!feita(o.faz[i])) return false; return !!o.faz; }
  var CHECA = {
    'c1-o3': function () { return tem('f-bebeu'); },
    'c1-o5': function () { return tem('f-dormiu'); },
    'c2-o5': function () { return tem('f-primeira-chuva'); },
    'c1-o4': function () { return perto(-690, 691, 12) || (tem('f-radio-pego') && perto(-700, 524, 30)); },      // quem deu a volta pelo mato também passou
    'c2-o7': function () { var p = Jogador.pos; return Mundo.zona(p.x, p.z) === 3 || (p.x > 4 && p.x < 80 && Math.abs(p.z - 200) < 70); },   // na outra margem, por onde for
    'c3-o5': function () { return H.andou >= 100; },
    'c4-o2': function () { return picapeAnda() && !!H.b[22]; },
    'c4-o6': function () { return tem('f-tunel-aberto'); },
    'c5-o5': function () { return tem('f-portao-aberto'); },
  };
  function fechou(o) { if (CHECA[o.id]) return CHECA[o.id](); if (o.faz) return fezTudo(o); return !!o.raio && perto(o.e[0], o.e[1], o.raio); }
  function atual() { var C = cap(H.c), i; if (C) for (i = 0; i < C.passos.length; i++) if (!C.passos[i].opc && !tem(C.passos[i].id) && vale(C.passos[i])) return C.passos[i]; return null; }
  function vale(o) { return H.c !== 6 || !CAP6 || CAP6.vale(o); }                                 // no 6, um caminho de cada vez
  // ── a picape e o gás do Tião ──
  function picape() { var L = typeof Veiculos !== 'undefined' ? Veiculos.frota : null, i; if (L) for (i = 0; i < L.length; i++) if (L[i].id === 'picape') return L[i]; return null; }
  function picapeAnda() { var V = picape(); return !V || !V.falta.length; }
  function temGas(L) { if (typeof Carga === 'undefined' || (Carga.onde !== 'bracos' && Carga.longeDe(L.x, L.z) < GAS_PERTO)) return true; Hud.aviso(tx('semGas'), 3); return false; }
  /** Para onde a marca aponta quando não é uma coisa parada da cena: a picape a consertar, o cilindro que ficou para trás. */
  function guia(o) {
    var V, p, L; if (H.c === 6 && CAP6) return CAP6.guia(o);
    if (o.id === 'c4-o2' && feita('peca-bateria') && feita('peca-pneu') && !picapeAnda()) { V = picape(); return { x: V.x, z: V.z, txt: o.depois }; }
    if (o.id === 'c4-o4' && H.b[24] && typeof Carga !== 'undefined' && Carga.onde) { p = Carga.pos; return { x: p.x, z: p.z }; }
    if (o.id === 'c4-o6' && typeof Carga !== 'undefined' && Carga.onde && (L = lugar('portao-tunel'))) {
      if (Carga.longeDe(L.x, L.z) < GAS_PERTO) return { x: L.x, z: L.z, txt: o.depois };
      p = Carga.pos; if (Carga.onde === 'chao' || !perto(p.x, p.z, 25)) return { x: p.x, z: p.z };      // deixou para trás: primeiro o gás
    }
    return null;
  }
  function concluir(id) {
    if (tem(id)) return;
    H.f[id] = 1; H.mostrado = '';
    if (id === 'c1-o2') radio('radio-02'); else if (id === 'c2-o4') { Clima.marcar(0.85, 1.7, false); radio('radio-05'); }
    else if (id === 'c2-o5') radio('radio-06'); else if (id === 'c2-o6') radio('radio-07'); else if (id === 'c3-o4') radio('radio-11'); else if (id === 'c3-o5') radio('radio-12');
    if (id === 'c4-o1') Hud.aviso(tx('oficina'), 5);
    if (id === 'c1-o4') { H.alarme = 0; acender(0); }
    som('confirmar', 0.6);
    Eventos.emitir('passo-da-historia', 0, 0, 0, id);
    if (H.c === 6) { if (CAP6) CAP6.concluiu(id); return; }                                    // quem fecha o último capítulo é o final escolhido
    var C = cap(H.c), i; for (i = 0; C && i < C.passos.length; i++) if (!C.passos[i].opc && !tem(C.passos[i].id)) return;
    if (C && H.c <= ULTIMO) { H.cartao = H.c; H.c++; H.calmo = 0; trancas(); }
  }
  function conferir() {
    var C = cap(H.c), i, o, n = H.c;
    for (i = 0; C && i < C.passos.length && H.c === n; i++) { o = C.passos[i]; if (!tem(o.id) && (!o.via || vale(o)) && fechou(o)) concluir(o.id); }
    o = atual(); if (!o) { if (H.mostrado !== '-') { H.mostrado = '-'; Hud.objetivo(''); destacar(''); } return; }
    // de longe, a marca aponta o lugar; dentro dele, a coisa que falta
    var alvo = '', L = null, G = guia(o); if (G) { var kg = o.id + '@' + Math.round(G.x / 4) + ',' + Math.round(G.z / 4) + (G.txt ? '+' : ''); if (kg !== H.mostrado) { H.mostrado = kg; Hud.objetivo(G.txt || o.txt, G.x, G.z); destacar(''); } return; }
    for (i = 0; o.faz && i < o.faz.length; i++) if (!feita(o.faz[i])) { alvo = o.faz[i]; break; }
    if (o.id === 'c1-o5' && !tem('f-dormiu')) alvo = 'cama-sitio';
    if (alvo) { L = lugar(alvo); if (L && (!L.pronto || !perto(L.x, L.z, 70))) L = null; }
    var chave = o.id + (L ? ':' + alvo : ''); if (chave === H.mostrado) return; H.mostrado = chave;
    if (L) Hud.objetivo(o.txt, L.x, L.z); else if (o.e) Hud.objetivo(o.txt, o.e[0], o.e[1]); else Hud.objetivo(o.txt);
    destacar(L ? alvo : '');
  }
  function destacar(id) { if (typeof Cenas !== 'undefined') Cenas.destacar(id); }

  // ── mexer nas coisas ───────────────────────────────────────────────────────────────────────
  var O = { rotulo: '', dist: 0, usar: agir, que: '', alvo: null, id: '' }, M = { id: '', t: 0, dura: 0, x: 0, z: 0, ouve: 0, som: 0 };
  /** Dá para mexer nela agora? O que já se pegou some; o que é de um capítulo adiante ainda pode (chegar cedo não trava ninguém). */
  function serve(id) { var D = COISAS[id]; if (NA_GAVETA.indexOf(id) >= 0 && !feita('gaveta-do-renan')) return false; if (numeroDe(id)) return !!bilhete(numeroDe(id)); return !!D && (!D.quando || D.quando(id)) && (D.repete || !feita(id)); }
  function oferecer(x, y, z, fx, fz) {
    O.rotulo = '';
    if (!H.ligada || !H.cenas) return null;
    if (M.id) { O.rotulo = t('parar'); O.id = ''; O.dist = 0; return O; }
    if (Inventario.usando) return null;
    var i, id, L, D, dx, dz, d, nota, melhor = 9;
    for (i = 0; i < H.cenas.length; i++) {
      id = H.cenas[i]; L = lugar(id); if (!L || !L.pronto) continue;
      dx = L.x - x; dz = L.z - z; d = dx * dx + dz * dz; if (d > 12 || !serve(id)) continue;
      D = COISAS[id]; d = Math.sqrt(d); if (d > (D && D.alcance || ALCANCE) || L.y - y > 2.1 || L.y - y < -1) continue;
      if (d > 0.6 && (dx * fx + dz * fz) / d < 0.35) continue;
      if (D && D.frente && dx * Math.sin(L.giro) + dz * Math.cos(L.giro) < 0.15) continue;      // só pelo lado de fora
      if (typeof Construcoes !== 'undefined' && Construcoes.dentro(L.x, L.y + 0.4, L.z) && !Construcoes.dentro(x, y + 1, z)) continue;     // pela parede não
      nota = d + (d > 0.6 ? 1 - (dx * fx + dz * fz) / d : 0) + (feita(id) || (D && D.repete) ? 1.2 : -0.35);     // o que ainda não se viu ganha do já lido e (com a distância encurtada) do móvel ao lado
      if (id === 'cartao-da-quarentena' && !H.b[28]) nota += 0.6;                          // na gaveta, o bilhete antes do cartão
      if (nota < melhor) { melhor = nota; O.id = id; O.alvo = L; O.rotulo = T[D ? D.rot : 'ler']; O.que = D && D.da && !D.dura ? 'ponto' : D && D.rot === 'dormir' ? '' : 'movel'; O.dist = Math.max(0, feita(id) || (D && D.repete) ? nota : nota * 0.4); }
    }
    return O.rotulo ? O : null;
  }
  function agir() {
    if (M.id) { largar(true); return; }
    var id = O.id, n = numeroDe(id), D = COISAS[id]; if (!id) return;
    if (n) { ler(n); return; }
    if (D.pede && Inventario.conta(D.pede) < (D.quantos || 1)) { Hud.aviso(tx(D.sem), 3); som('macaneta', 0.9, O.alvo.x, O.alvo.z); return; }
    if (D.pode && !D.pode(O.alvo)) { som('cancelar', 0.6); return; }
    if (D.confirma && D.confirma(id, function () { comecar(id, D); })) return;               // o passo sem volta pergunta antes
    comecar(id, D);
  }
  function comecar(id, D) {
    if (!D.dura) { terminar(id, D); return; }
    M.id = id; M.t = D.guarda ? H.volta[id] || 0 : 0; M.dura = D.dura; M.x = Jogador.pos.x; M.z = Jogador.pos.z; M.ouve = M.som = 0; Entrada.desligar('correr');
    if (id === 'portao-tunel') { M.som = 0.5; document.body.classList.add('no-corte'); som('macarico-acende', 1, O.alvo.x, O.alvo.z); }
  }
  function largar(avisa) { if (!M.id) return; if (COISAS[M.id].guarda) H.volta[M.id] = M.t; if (M.id === 'portao-tunel') { H.corte.parado = 0; H.corte.avisou = false; apagar(); } M.id = ''; Hud.progresso(-1); if (avisa) som('cancelar', 0.7); }
  function id0() { return M.id; }
  function andarMao(dt) {
    if (!M.id) return;
    var D = COISAS[M.id], p = Jogador.pos, dx = p.x - M.x, dz = p.z - M.z;
    if (Sobrevivencia.morto) { largar(false); return; }
    if (dx * dx + dz * dz > 0.16) { largar(true); if (D.guarda) Hud.aviso(tx('solte'), 2); return; }
    M.t += dt; M.ouve -= dt; M.som -= dt;
    if (D.anda) D.anda(id0(), M.t / D.dura, dt);
    if (M.som <= 0) { M.som = D.cada || 1; som(D.somVai || 'vasculhar', 0.9, p.x, p.z); }
    if (M.ouve <= 0) { M.ouve = 0.9; Eventos.emitir('barulho', p.x, p.z, Jogador.agachado && !D.guarda ? D.ouve * 0.6 : D.ouve, D.origem || 'historia'); }
    if (M.id === 'portao-tunel') { if (Entrada.acao('atirar') || Entrada.acao('mirar')) { largar(false); return; } cortar(dt); }      // quem puxa a arma larga o maçarico
    if (D.guarda && M.id === 'portao-tunel' && typeof Cenas !== 'undefined') Cenas.estado(M.id, 0.9 * Math.min(1, M.t / D.dura)); else
    if (D.guarda && typeof Cenas !== 'undefined') Cenas.estado(M.id, Math.min(1, M.t / D.dura));
    Hud.progresso(Math.min(1, M.t / M.dura), T[D.faz], D.icone || '');
    if (M.t < M.dura) return;
    var id = M.id; M.id = ''; Hud.progresso(-1); terminar(id, D);
  }
  function terminar(id, D) {
    var i, n;
    if (D.da) {
      for (i = 0; i < D.da.length; i++) { // o que não couber cai no chão: item da história nunca se perde
        if (D.pesa || Inventario.ehArma(D.da[i][0])) { if (Inventario.ehArma(D.da[i][0]) && Inventario.conta(D.da[i][0]) > 0) continue; Inventario.devolver(D.da[i][0], D.da[i][1]); Eventos.emitir('item-pego', D.da[i][0], D.da[i][1], 0, 'historia'); continue; }   // cabe sempre: pesa, mas não fica para trás
        n = Inventario.adicionar(D.da[i][0], D.da[i][1], 'historia');
        if (n < D.da[i][1] && typeof Saque !== 'undefined' && Saque.soltar) Saque.soltar(Jogador.pos.x, Jogador.pos.z, D.da[i][0], D.da[i][1] - n, 0);
      }
      som('pegar', 1);
    }
    if (D.som) som(D.som, 0.9, Jogador.pos.x, Jogador.pos.z);
    if (D.usar && D.usar(id) === false) return;
    if (!D.repete) { H.f['x-' + id] = 1; aparencia(id); }
    if (id === 'maleta-comboio') { H.f['f-radio-pego'] = 1; radio('radio-01'); }
    if (id === 'macarico' && !tem('f-tiao-calou')) radio('radio-14');
    conferir(); gravar();
  }
  function gravar() { if (typeof Jogo !== 'undefined' && Jogo.gravarAoSair && !H.testando) Jogo.gravarAoSair(); }
  function encherNaCaixa(id) {
    if (H.caixa <= 0) { Hud.aviso(tx('vaziaAcabou'), 2.5); return false; }
    var g = Math.min(Inventario.conta('garrafa-vazia'), H.caixa), n = 0;
    Sobrevivencia.consumir({ sede: 40 });
    while (n < g && Inventario.remover('garrafa-vazia', 1)) { if (!Inventario.adicionar('agua-limpa', 1, 'silencio')) { Inventario.adicionar('garrafa-vazia', 1, 'silencio'); break; } n++; }
    H.caixa -= Math.max(1, n); H.f['x-' + id] = 1;
    if (n) Eventos.emitir('item-pego', 'agua-limpa', n, 0, 'poco');
    Hud.aviso(n ? tx('cheia', n) : tx('bebeu'), 3); Eventos.emitir('item-usado', 'poco', 1, 0, 'beber');
  }
  function abrirPonte() { H.f['f-ponte-aberta'] = 1; H.portao = 0.001; Hud.aviso(tx('portao'), 3); }
  function abrirSerra() { H.f['f-portao-aberto'] = 1; H.serra = 0.001; Hud.aviso(tx('serra'), 4); radio('radio-19'); }
  /** O bilhete e o cartão só existem com a gaveta aberta. */
  function naGaveta() { if (typeof Cenas !== 'undefined') NA_GAVETA.forEach(function (k) { Cenas.sumir(k, !feita('gaveta-do-renan') || (!numeroDe(k) && feita(k))); }); }
  function abrirGaveta(id) { H.f['x-' + id] = 1; naGaveta(); }
  function fecharRegistro(id) {
    H.f['x-' + id] = 1; delete H.volta[id];
    if (feita('volante-1') && feita('volante-2')) { H.f['f-registro-fechado'] = 1; H.seca = 0.001; Hud.aviso(tx('registros'), 4); } else Hud.aviso(tx('registro'), 3);
  }
  /** Um passo de corte: faíscas e clarão no ponto em brasa, e as levas que o barulho traz. */
  function cortar(dt) {
    var L = lugar('portao-tunel'), K = H.corte, q = typeof Cenas !== 'undefined' && Cenas.pontaDoCorte ? Cenas.pontaDoCorte(ponta) : null, n; if (!L) return;
    if (!q) { q = ponta; q.x = L.x; q.y = L.y + 1.5; q.z = L.z; } K.em = q;
    var fx = Jogador.pos.x - q.x, fz = Jogador.pos.z - q.z, d = Math.sqrt(fx * fx + fz * fz) || 1; fx /= d; fz /= d;
    K.faisca -= dt;
    if (K.faisca <= 0) { K.faisca = 0.05; Efeitos.soltar('luz', 1, q.x + fx * 0.06, q.y, q.z + fz * 0.06, 0, 0, 0, 0, 0); Efeitos.soltar('faisca', 3, q.x + fx * 0.05, q.y, q.z + fz * 0.05, fx, 0.15, fz, 3.4, 0.9); if (Math.random() < 0.22) Efeitos.soltar('fumaca', 1, q.x + fx * 0.08, q.y, q.z + fz * 0.08, fx * 0.4, 0.8, fz * 0.4, 0.5, 0.5); }
    while (K.leva < 3 && M.t >= LEVAS[K.leva]) {
      n = LEVA[K.leva]; if (Clima.chuva > 0.05) n = 12;                                      // na chuva, a horda quase dobra
      var de = [0.25, -0.6, 0.05][K.leva]; Afogados.abrirVagas(n); Afogados.levar(L.x, L.z + 6, n, de, 74, 4); if (!K.leva) Hud.aviso(tx('ouviram'), 4); som('horda-longe', 1, L.x + Math.sin(de) * 60, L.z + Math.cos(de) * 60); K.leva++;
    }
  }
  var ponta = { x: 0, y: 0, z: 0 };
  function apagar() { H.corte.faisca = 0; document.body.classList.remove('no-corte'); }
  /** Parado, o corte espera um pouco e depois esfria até o último terço vencido. */
  function esfriar(dt) {
    var v = H.volta['portao-tunel'], K = H.corte, piso; if (!v || M.id === 'portao-tunel' || tem('f-tunel-aberto')) return;
    piso = Math.floor(v / TERCO + 1e-6) * TERCO; K.parado += dt; if (K.parado < ESPERA_CORTE || v <= piso) return;
    if (!K.avisou) { K.avisou = true; if (v - piso > 2 && perto(lugar('portao-tunel').x, lugar('portao-tunel').z, 60)) Hud.aviso(tx('esfria'), 3); }
    v = Math.max(piso, v - dt * 1.5); H.volta['portao-tunel'] = v; if (typeof Cenas !== 'undefined') Cenas.estado('portao-tunel', 0.9 * v / COISAS['portao-tunel'].dura);
  }
  function abrirTunel(id) { delete H.volta[id]; H.f['f-tunel-aberto'] = 1; if (Inventario.conta('macarico') > 0) Inventario.remover('macarico', 1); H.tunel = 0.001; apagar(); som('tunel-cai', 1, Jogador.pos.x, Jogador.pos.z); Eventos.emitir('barulho', Jogador.pos.x, Jogador.pos.z, 80, 'macarico'); Hud.aviso(tx('tunel'), 4); }
  function oficina() { Jogo.abrirMochila({ fabricar: 'bancada-mecanica' }); return false; }
  function deitar() {
    var L = lugar('cama-sitio'); if (!L || typeof Estruturas === 'undefined') return false;
    Estruturas.deitarEm({ x: L.x, y: L.y, z: L.z, rumo: L.giro }, !tem('f-dormiu')); return false;
  }
  /** O estado guardado vira aparência: o que se pegou some, a tampa fica aberta. */
  function aparencia(id) {
    if (typeof Cenas === 'undefined') return; var D = COISAS[id]; if (!D) return;
    if (id === 'maleta-comboio') Cenas.sumir('radio-de-pilha', feita(id)); else if (id === 'guiche-rodoviaria') Cenas.sumir('chave-do-sedan', feita(id));
    if (id === 'portao-tunel') { Cenas.estado(id, feita(id) ? 1 : 0.9 * (H.volta[id] || 0) / D.dura); return; }
    if (D.rot === 'pegar' && !D.fica) Cenas.sumir(id, feita(id)); else if (!D.repete) Cenas.estado(id, feita(id) ? 1 : H.volta[id] ? H.volta[id] / D.dura : 0);
  }
  function arrumarCenas() {
    if (typeof Cenas === 'undefined') return;
    for (var id in COISAS) aparencia(id);
    naGaveta(); if (CAP6) CAP6.arrumar();
    Cenas.estado('chafariz', tem('f-registro-fechado') ? 0 : 1); acender(0);
  }

  // ── ler e o diário ───────────────────────────────────────────────────────────────────────
  function folhaDe(n, fim) { var B = bilhete(n); Leitura.abrir({ n: n, papel: B.papel, titulo: B.titulo, lugar: B.lugar, texto: B.txt, assina: B.assina, fim: fim }); }
  function ler(n) {
    if (!bilhete(n)) return;
    var novo = !H.b[n]; H.b[n] = 1;
    if (typeof Leitura !== 'undefined') Jogo.abrirFolha({ abre: function (fim) { folhaDe(n, fim); }, botao: function (b) { Leitura.botao(b, true); }, some: function () { Leitura.fechar(); } });
    else Hud.aviso(bilhete(n).txt, 8);
    if (novo) { if (LEU[n]) radio(LEU[n]); if (n === 24) H.f['f-tiao-calou'] = 1; if (n === 29) H.f['f-nilo-achado'] = 1; Eventos.emitir('bilhete', n, 0, 0, ''); conferir(); }
  }
  /** `aba`: 0 bilhetes, 1 rádio, 2 mapa (é onde a bússola leva). */
  function abrirDiario(aba) {
    if (!H.ligada || typeof Diario === 'undefined' || !H.dados) return false;
    var C = cap(H.c) || cap(H.dados.capitulos.length), a = atual(), objs = [], bils = [], rads = [], k;
    C.passos.forEach(function (o) { if (o.via && CAP6 && CAP6.fechado(o)) return; objs.push({ txt: (o.opc ? tx('quando') + o.txt.charAt(0).toLowerCase() + o.txt.slice(1) : o.txt), feito: tem(o.id), atual: !!a && a.id === o.id }); });
    if (H.c > ULTIMO) { // depois do fim: o que o vale ainda tem para mostrar
      objs = []; var falta = tx('falta'), lidos = Object.keys(H.b).length;
      objs.push({ txt: falta[0].replace('{n}', lidos), feito: lidos >= 33, atual: lidos < 33 }, { txt: falta[1], feito: tem('c4-o5'), atual: false }, { txt: falta[2], feito: tem('f-nilo-achado'), atual: false }, { txt: falta[3], feito: tem('x-armario-da-torre'), atual: false }, { txt: falta[4], feito: tem('x-aguentou'), atual: false }, { txt: tem('f-fim-comportas') ? falta[6] : falta[5], feito: false, atual: false });
    }
    if (typeof Base !== 'undefined' && H.c > 1) { // a base não segura a história, mas o diário lembra dela
      var n = 0; for (k = 0; k < Base.lotes.length; k++) n += Base.pecas(k).length;
      objs.push({ txt: tx('quando') + T.obra, feito: n >= 6, atual: false }, { txt: tx('quando') + T.cama, feito: !!(typeof Estruturas !== 'undefined' && Estruturas.cama), atual: false });
    }
    H.dados.bilhetes.forEach(function (B) { if (B.cap > ULTIMO && !H.b[B.n]) return; bils.push(H.b[B.n] ? { n: B.n, titulo: B.titulo, lugar: B.lugar, papel: B.papel, texto: B.txt, assina: B.assina } : null); });
    for (k = 1; k <= 23; k++) { var id = 'radio-' + (k < 10 ? '0' : '') + k, r = H.dados.radios[id]; if (k !== 22 && (tem(id) || k <= 21 || k === 23)) rads.push(tem(id) ? { quem: r.quem, texto: r.txt } : null); }
    Jogo.abrirFolha({
      abre: function (fim) { Diario.abrir({ capitulo: H.c > ULTIMO ? undefined : C.n, titulo: H.c > ULTIMO ? tx('falta')[7] : C.titulo, objetivos: objs, bilhetes: bils, radios: rads, aba: aba === 2 ? 2 : 0, fim: fim }); },
      botao: function (b) { if (typeof Leitura !== 'undefined' && Leitura.aberta) Leitura.botao(b, true); else Diario.botao(b, true); }, some: function () { if (typeof Leitura !== 'undefined' && Leitura.aberta) Leitura.fechar(); Diario.fechar(); },
    });
    return true;
  }

  // ── rádio ──────────────────────────────────────────────────────────────────────────────────
  // Uma transmissão por vez, em pedaços de até duas linhas, e nunca com Afogado atrás. A voz são sílabas de 26-som-radio.
  var F = { id: '', partes: [], i: 0, t: 0, dura: 0, silaba: 0, letras: 0, chia: 0, voz: '', quieto: 0, el: null, quem: null, texto: null, escrito: -1 };
  var REPETE = { 'radio-16': 1, 'radio-22': 1 };                      // a gravação do Exército e o aviso de chuva tocam de novo
  function radio(id) { if (!H.ligada || (!REPETE[id] && tem(id)) || H.fila.indexOf(id) >= 0 || F.id === id) return; H.fila.push(id); }
  function partir(s) { // junta frases curtas até umas 92 letras; frase comprida quebra na vírgula ou no espaço
    var L = [], q = '', max = 92;
    (s.match(/[^.!?]+[.!?]+/g) || [s]).forEach(function (fr) {
      fr = fr.trim();
      while (fr.length > max) { var k = fr.lastIndexOf(', ', max); if (k < 30) k = fr.lastIndexOf(' ', max); if (q) { L.push(q); q = ''; } L.push(fr.slice(0, k + 1).trim()); fr = fr.slice(k + 1).trim(); }
      if (q && (q + ' ' + fr).length > max) { L.push(q); q = fr; } else q = q ? q + ' ' + fr : fr;
    });
    if (q) L.push(q); return L;
  }
  function montarFaixa() {
    if (F.el) return;
    var s = document.createElement('style');
    s.textContent = '#no-ar{position:absolute;left:50%;top:calc(62px*var(--k));width:min(58vw,calc(430px*var(--k)));transform:translate(-50%,-8px);display:flex;gap:calc(11px*var(--k));align-items:stretch;padding:calc(7px*var(--k)) calc(13px*var(--k)) calc(8px*var(--k)) calc(9px*var(--k));opacity:0;visibility:hidden;'
      + 'background:linear-gradient(rgba(12,20,18,.86),rgba(10,16,14,.78));border-left:4px solid var(--voz,#d9b36a);border-radius:2px;transition:opacity .22s,transform .22s,visibility 0s .22s;pointer-events:none}'
      + '#no-ar.on{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .22s,transform .22s;pointer-events:auto}'
      + '#no-ar svg{width:calc(30px*var(--k));height:calc(38px*var(--k));flex:none;color:var(--voz,#d9b36a);align-self:center}#no-ar .corpo{flex:1;min-width:0;text-align:left}'
      + '#no-ar b{display:flex;align-items:center;gap:7px;font-size:max(12px,12.5px*var(--k));line-height:1.1;letter-spacing:.06em;text-transform:uppercase;color:var(--voz,#d9b36a)}#no-ar b i{display:inline-flex;gap:2px;align-items:flex-end;height:10px}'
      + '#no-ar b i u{width:2px;height:100%;background:currentColor;transform-origin:50% 100%;transform:scaleY(.25)}#no-ar p{margin:calc(3px*var(--k)) 0 0;font-size:max(14px,15.5px*var(--k));line-height:1.28;font-weight:600;color:var(--creme);min-height:2.56em;text-wrap:pretty}#no-ar p span{opacity:0}'
      + 'body.radio-no-ar #aviso{top:calc(146px*var(--k))}body.radio-no-ar #regiao-placa{top:calc(176px*var(--k))}body.radio-no-ar #objetivo{opacity:0}body.parado #no-ar{visibility:hidden}'
      + 'body.no-corte #ocupado{top:calc(118px*var(--k));transform:scale(.74)}body.no-corte.radio-no-ar #ocupado{top:calc(196px*var(--k))}'          // no corte, a brasa fica à vista
      + '#abertura{position:absolute;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;text-align:center;color:#ece5cf;font-family:var(--letra);pointer-events:none;background:#060a09}'
      + '#abertura.on{display:flex;animation:abre-cap 5.2s ease-in-out forwards}#abertura small{font-size:15px;letter-spacing:.32em;text-indent:.32em;text-transform:uppercase;color:#d9b36a}#abertura strong{font-size:clamp(34px,11vh,58px);line-height:1.05;font-weight:800;text-transform:uppercase;letter-spacing:.02em;margin:10px 0 12px}'
      + '#abertura hr{width:210px;height:9px;border:0;margin:0;background:radial-gradient(ellipse at 50% 0,rgba(143,192,182,.85),transparent 68%)}@keyframes abre-cap{0%{opacity:1;background:#060a09}30%{opacity:1;background:#060a09}62%{opacity:1;background:rgba(6,10,9,.25)}100%{opacity:0;background:rgba(6,10,9,0)}}'
      + '#abertura.leve.on{animation-name:abre-leve}@keyframes abre-leve{0%{opacity:0;background:rgba(6,10,9,.5)}12%,62%{opacity:1;background:rgba(6,10,9,.34)}100%{opacity:0;background:rgba(6,10,9,0)}}'
      + '#virada{position:absolute;inset:0;display:none;pointer-events:auto;align-items:center;justify-content:center;flex-direction:column;text-align:center;color:#ece5cf;font-family:var(--letra);padding:0 12vw;cursor:pointer;background:linear-gradient(rgba(5,9,8,.93),rgba(8,14,13,.86) 48%,rgba(17,38,38,.9) 52%,rgba(4,10,10,.97))}'
      + '#virada.on{display:flex;animation:sobe-cap .5s ease-out}@keyframes sobe-cap{0%{opacity:0}100%{opacity:1}}#virada small{font-size:14px;letter-spacing:.3em;text-indent:.3em;text-transform:uppercase;color:#d9b36a}#virada strong{font-size:clamp(28px,9vh,46px);line-height:1.05;font-weight:800;text-transform:uppercase;margin:6px 0 12px}'
      + '#virada p{margin:0;max-width:560px;font-size:18px;line-height:1.42;font-weight:500;text-wrap:balance;color:#ddd6c0}#virada ul{list-style:none;display:flex;gap:26px;margin:18px 0 0;padding:0;font-size:14px;color:#a9b3a6}#virada ul b{color:#ece5cf;font-size:17px;margin-right:5px;font-variant-numeric:tabular-nums}#virada em{position:absolute;bottom:20px;font-style:normal;font-size:14px;opacity:.65}'
      + '@media (prefers-reduced-motion:reduce){#virada.on{animation:none}}';
    document.head.appendChild(s);
    F.el = document.createElement('div'); F.el.id = 'no-ar'; F.el.setAttribute('role', 'status');
    F.el.innerHTML = '<svg viewBox="0 0 30 38" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M8 13V2M4 13h22v22H4z"/><circle cx="12" cy="25" r="4.5"/><path d="M20 20h3M20 25h3M20 30h3M8 17h14"/></svg><div class="corpo"><b><em style="font-style:normal"></em><i><u></u><u></u><u></u><u></u><u></u></i></b><p></p></div>';
    $('hud').appendChild(F.el); F.quem = F.el.querySelector('em'); F.texto = F.el.querySelector('p'); F.barras = F.el.querySelectorAll('u');
    F.el.addEventListener('pointerdown', protegido(function (ev) { ev.stopPropagation(); ev.preventDefault(); adiantar(); }, 'no-ar'));
    var ab = document.createElement('div'); ab.id = 'abertura'; ab.className = 'camada'; $('seguir').parentNode.insertBefore(ab, $('seguir')); F.abertura = ab;
    var vi = document.createElement('div'); vi.id = 'virada'; vi.className = 'camada'; $('seguir').parentNode.insertBefore(vi, $('seguir')); F.virada = vi;
  }
  function sintonizar(id) {
    var r = H.dados.radios[id]; if (!r) return; montarFaixa();
    F.id = id; F.partes = partir(r.txt); F.i = -1; F.voz = VOZ[r.quem] || 'voz-marta'; F.t = 0; F.dura = 0.55; F.chia = 0; F.el.style.setProperty('--voz', r.quem === 'Tião' ? '#e0905a' : r.quem === 'Marta' ? '#8fc6b8' : '#b9b48c');
    F.quem.textContent = r.quem; F.texto.innerHTML = ''; F.el.className = 'on'; document.body.classList.add('radio-no-ar'); som('radio-abre', 1);
  }
  function parte(i) {
    F.i = i; F.t = 0; F.escrito = -1; F.silaba = 0.05; var s = F.partes[i]; F.letras = s.length; F.dura = s.length * 0.052 + 1.25;   // lê-se com folga: umas 19 letras por segundo
  }
  /** Um toque completa a fala; outro passa para a próxima. */
  function adiantar() { if (!F.id) return; if (F.i >= 0 && F.t < F.letras * 0.052) F.t = F.letras * 0.052; else F.t = F.dura; }
  function calar() { F.id = ''; if (F.el) F.el.className = ''; document.body.classList.remove('radio-no-ar'); }
  function andarRadio(dt) {
    if (!F.id) {
      F.quieto = calmo() ? F.quieto + dt : 0;
      if (!H.fila.length || F.quieto < 1.4 || Sobrevivencia.morto || H.cartao || (typeof Estruturas !== 'undefined' && Estruturas.dormindo)) return;
      if (!tem('f-radio-pego') && H.c < 2) return;
      if (H.fila[0] === 'radio-16' && !gravacaoAoAlcance()) { H.fila.shift(); H.gravacao = 5; return; }
      sintonizar(H.fila[0]); return;
    }
    if (Sobrevivencia.morto) { calar(); return; }
    if (F.id === 'radio-16' && !gravacaoAoAlcance()) { H.f['radio-16'] = 1; if (H.fila[0] === 'radio-16') H.fila.shift(); H.gravacao = 20; calar(); return; }   // saiu de perto: a voz fica para trás
    F.t += dt; F.chia -= dt; if (F.chia <= 0) { F.chia = 2.2; som('radio-chiado', 1); }
    if (F.t >= F.dura) {
      if (F.i + 1 < F.partes.length) parte(F.i + 1); else { som('radio-fecha', 1); var id = F.id; if (id !== 'radio-22') H.f[id] = 1; if (id === 'radio-16') H.gravacao = PAUSA_DA_GRAVACAO; if (H.fila[0] === id) H.fila.shift(); calar(); F.quieto = -1; gravar(); }
      return;
    }
    if (F.i < 0) return;
    var s = F.partes[F.i], n = Math.min(F.letras, Math.floor(F.t / 0.052) + 1), falando = n < F.letras;
    if (n !== F.escrito) { F.escrito = n; F.texto.textContent = s.slice(0, n); if (falando) { var r = document.createElement('span'); r.textContent = s.slice(n); F.texto.appendChild(r); } }   // o resto já ocupa o lugar: a linha não pula
    F.silaba -= dt;
    if (falando && F.silaba <= 0) { var c = s.charAt(n - 1); if (/[,.!?:]/.test(c)) F.silaba = c === ',' ? 0.17 : 0.3; else { var cx = F.id === 'radio-16' ? corneta(90) : null; if (cx) som(F.voz, 1, cx[1], cx[2]); else som(F.voz, 0.8 + Math.random() * 0.3); F.silaba = 0.12 + Math.random() * 0.07; } }
    for (var i = 0; i < F.barras.length; i++) { var h = falando && F.silaba > 0.02 ? 0.3 + 0.7 * Math.abs(Math.sin(F.t * (9 + i * 2.7) + i)) : 0.2; F.barras[i].style.transform = 'scaleY(' + h.toFixed(2) + ')'; }
  }

  // A gravação do capitão sai das cornetas do acampamento (`alto-falante` do mapa) e se repete enquanto ninguém chegar à mesa dele.
  var PAUSA_DA_GRAVACAO = 150, CORNETAS = null;
  function corneta(r) {
    if (!CORNETAS) CORNETAS = (Estradas.mapa().objetos || []).filter(function (q) { return q[0] === 'alto-falante'; });
    for (var i = 0, m = null, d = r * r; i < CORNETAS.length; i++) { var x = CORNETAS[i][1] - Jogador.pos.x, z = CORNETAS[i][2] - Jogador.pos.z; if (x * x + z * z < d) { d = x * x + z * z; m = CORNETAS[i]; } }
    return m;
  }

  function gravacaoAoAlcance() { return !tem('c5-o3') && !!corneta(75); }

  // ── abertura e virada de capítulo ────────────────────────────────────────────────────────────
  function abertura(n) { // o nome do capítulo sobre o mundo que clareia; não para o jogo (do 2 em diante, sem apagar a tela de quem anda)
    var C = cap(n); if (!C) return; montarFaixa();
    F.abertura.innerHTML = '<small></small><strong></strong><hr>'; F.abertura.firstChild.textContent = tx('capitulo') + ' ' + n; F.abertura.children[1].textContent = C.titulo;
    F.abertura.classList.remove('on'); F.abertura.classList.toggle('leve', n > 1); void F.abertura.offsetWidth; F.abertura.classList.add('on'); F.fimAbertura = 5.3; som('capitulo', 0.9);
  }
  function virada(n) {
    var C = cap(n); if (!C) return; montarFaixa();
    var nb = 0, mb = 0, nr = 0, desde = 0, sai = null;
    H.dados.bilhetes.forEach(function (B) { if (B.cap === n) { mb++; if (H.b[B.n]) nb++; } }); for (var k in H.f) if (k.indexOf('radio-') === 0) nr++;
    function passar() { if (Date.now() - desde < 600 || !sai) return; var f = sai; sai = null; F.virada.classList.remove('on'); f(); H.abre = n + 1; }
    Jogo.abrirFolha({
      abre: function (fim) {
        sai = fim; desde = Date.now();
        F.virada.innerHTML = '<small></small><strong></strong><p></p><ul><li><b></b><span></span></li><li><b></b><span></span></li><li><b></b><span></span></li></ul><em></em>';
        F.virada.children[0].textContent = tx('capitulo') + ' ' + n; F.virada.children[1].textContent = C.titulo; F.virada.children[2].textContent = C.fim; F.virada.children[4].textContent = T.seguir;
        [[nb + '/' + mb, T.bilhetes], [nr, T.radio], [Jogo.relogio.dia, T.dia]].forEach(function (q, i) { var li = F.virada.querySelectorAll('li')[i]; li.firstChild.textContent = q[0]; li.lastChild.textContent = q[1]; if (i === 2) { li.insertBefore(li.lastChild, li.firstChild); li.firstChild.style.marginRight = '5px'; } });
        F.virada.classList.add('on'); F.virada.onpointerup = protegido(function (ev) { ev.stopPropagation(); passar(); }, 'virada'); som('capitulo', 1);
      },
      botao: function (b) { if (b === 'a' || b === 'b' || b === 'start') passar(); }, some: function () { sai = null; F.virada.classList.remove('on'); },
    });
  }

  // ── trancas, bandos, alarme, chuva ───────────────────────────────────────────────────────────
  function comChave(item, sem) { return function () { if (item && Inventario.conta(item) > 0) return true; Hud.aviso(tx(sem), 3); som('macaneta', 1); return false; }; }
  function trancas() {
    if (typeof Construcoes === 'undefined' || !Construcoes.trancar || !H.portas) return;
    var P = H.portas, k, R = {
      'igreja-da-vila': comChave('chave-da-igreja', 'semChaveIgreja'), 'igreja-lateral': comChave('chave-da-igreja', 'semChaveIgreja'), 'mercadinho-frente': comChave('', 'frente'), 'mercadinho-frente-2': comChave('', 'frente'),
      'escritorio-cmc': comChave('cracha-cmc', 'semCracha'), cela: comChave('', 'trancada'), paiol: comChave('cartao-da-quarentena', 'semCartao'),
      'usina-fundos': function () { return feita('macarico') || comChave('', 'fundos')(); },     // por dentro se abre: quem já tem o maçarico sai por ela
    };
    if (CAP6) for (k in CAP6.portas) R[k] = CAP6.portas[k](comChave);
    for (k in P) if (R[k]) Construcoes.trancar(P[k], H.ligada ? R[k] : null);
  }
  function pe(x, z) { return Colisao.pisoEm(x, z, Mundo.altura(x, z) + 0.4); }
  function andarBandos() {
    if (typeof Afogados === 'undefined' || !Afogados.plantar) return;
    for (var i = 0; i < BANDOS.length; i++) {
      var B = BANDOS[i], G = H.gente && H.gente[B.id], L = lugar(B.id), k; if (!G || !L) continue;
      var longe = !perto(L.x, L.z, 88);
      if (B.posto) { if (longe && !perto(L.x, L.z, 132)) B.posto = false; continue; }
      if (longe || H.c < B.de || tem(B.ate) || !L.pronto || perto(L.x, L.z, G.minimo || 14)) continue;     // ninguém nasce na frente de quem olha
      B.posto = true; for (k = 0; k < G.length; k++) Afogados.plantar(G[k][0], G[k][1], G[k][2], G[k][3], B.chao ? pe(G[k][1], G[k][2]) : L.y + (G[k][4] || 0));   // `chao`: ao ar livre, em terreno inclinado, cada um pisa no seu
    }
  }
  function acender(v) { if (typeof Cenas !== 'undefined') Cenas.estado('sedan-alarme', v); }
  function disparar() { H.f['x-alarme'] = 1; H.alarme = 15; H.somAlarme = 0; Hud.aviso(tx('alarme'), 2.4); }
  function andarAlarme(dt) {
    var L = lugar('sedan-alarme'); if (!L) return;
    if (H.alarme <= 0) {
      if (H.c === 1 && !tem('c1-o4') && !tem('x-alarme') && (perto(L.x, L.z, 2.15) || (Jogador.correndo && perto(L.x, L.z, 7)))) disparar();
      return;
    }
    H.alarme -= dt; H.somAlarme -= dt; acender(H.alarme > 0 && H.alarme * 2 % 1 > 0.5 ? 1 : 0);
    if (H.somAlarme <= 0) { H.somAlarme = 1.05; som('alarme-carro', 1, L.x, L.z); Eventos.emitir('barulho', L.x, L.z, 80, 'alarme'); }
  }
  Eventos.ouvir('chuva', function (forca, a, b, estado) {
    if (!H.ligada || !H.dados) return;
    if (estado === 'aviso' && tem('c2-o5') && H.viu !== 'aviso') radio('radio-22');
    H.viu = estado;
  });
  Eventos.ouvir('item-usado', function (id, q, z, tipo) { if (tipo === 'beber' && (tem('c1-o2') || feita('mala-comboio'))) H.f['f-bebeu'] = 1; });
  Eventos.ouvir('acordou', function (horas) { if (H.c === 1 && horas >= 2) H.f['f-dormiu'] = 1; });
  Eventos.ouvir('dano-jogador', function (q, x, z, tipo) { if (M.id && tipo !== 'fome' && tipo !== 'sede') largar(true); });
  Eventos.ouvir('entrou-zona', function (id) {
    if (!H.ligada || !H.dados) return;
    if (id === 3) radio('radio-08');
    if (id === 4 && H.c >= 4) radio('radio-13');
    if (id === 5 && H.c >= 5) radio('radio-16');
  });

  // ── o sistema ──────────────────────────────────────────────────────────────────────────────
  function atualizar(dt) {
    if (!H.ligada || !H.dados) return;
    if (F.fimAbertura > 0) { F.fimAbertura -= dt; if (F.fimAbertura <= 0) F.abertura.classList.remove('on'); }
    if (H.abre) { abertura(H.abre); H.abre = 0; }
    if ((H.fogo -= dt) <= 0) { H.fogo = 2.2; var cal = lugar('caldeira'); if (cal && perto(cal.x, cal.z, 22)) som('fogueira', 0.8, cal.x, cal.z); }      // a caldeira que ninguém apagou
    if (CAP6 && H.c >= 6) CAP6.atualizar(dt);
    andarMao(dt); andarRadio(dt); andarAlarme(dt); esfriar(dt);
    if (H.tunel > 0 && H.tunel < 1) { H.tunel = Math.min(1, H.tunel + dt / 2.2); if (typeof Cenas !== 'undefined') Cenas.estado('portao-tunel', 0.9 + 0.1 * H.tunel); }
    if (H.portao > 0 && H.portao < 1) { H.portao = Math.min(1, H.portao + dt / 1.8); if (typeof Cenas !== 'undefined') Cenas.estado('portao-ponte', H.portao); }
    if (H.seca > 0 && H.seca < 1) { H.seca = Math.min(1, H.seca + dt / 6); if (typeof Cenas !== 'undefined') Cenas.estado('chafariz', 1 - H.seca); }
    if (H.serra > 0 && H.serra < 1) { H.serra = Math.min(1, H.serra + dt / 5); if (typeof Cenas !== 'undefined') Cenas.estado('portao-serra', H.serra); }
    if (H.gravacao > 0) H.gravacao -= dt;
    H.relogio -= dt; if (H.relogio > 0) return; H.relogio = 0.4;
    if (H.c === 5 && !tem('c5-o3') && H.gravacao <= 0 && !H.fila.length && !F.id && corneta(48)) radio('radio-16');
    if (H.c === 3 && !tem('c3-o5') && typeof Veiculos !== 'undefined') { // dirigir 100 m pela cidade com motor
      var V = Veiculos.dirigindo ? Veiculos.atual : null, p = Jogador.pos;
      if (V && V.id !== 'bicicleta' && Mundo.zona(p.x, p.z) === 3) { if (H.ax || H.az) H.andou += Math.min(20, Math.sqrt((p.x - H.ax) * (p.x - H.ax) + (p.z - H.az) * (p.z - H.az))); H.ax = p.x; H.az = p.z; } else H.ax = H.az = 0;
    }
    if (H.c === 1 && !tem('c1-o4') && tem('f-radio-pego') && lugar('sedan-alarme') && perto(lugar('sedan-alarme').x, lugar('sedan-alarme').z, 40)) radio('radio-03');
    if (H.c === 1 && perto(-700, 520, 26)) radio('radio-04');
    if (H.c >= 4 && !tem('f-picape') && picape() && picapeAnda()) { H.f['f-picape'] = 1; if (!tem('f-tiao-calou')) radio('radio-23'); }
    if (CAP6 && H.c >= 6) CAP6.olhar();
    if (tem('c2-o4') && !tem('f-primeira-chuva')) { // a chuva da história: vale também para quem dormiu por cima dela; quem morreu antes ganha outra
      var ch = Clima.marcada; if (!ch) Clima.marcar(0.85, 1.7, false); else if (Jogo.relogio.dia * 24 + Jogo.relogio.hora > ch.ate + 0.1) H.f['f-primeira-chuva'] = 1;
    }
    if (tem('c2-o4') && !tem('f-primeira-chuva') && !tem('x-bateram') && Clima.chuva > 0.3 && !Clima.exposto && typeof Afogados !== 'undefined') { // dentro de casa na primeira chuva: quatro vêm bater na porta
      H.f['x-bateram'] = 1; Afogados.abrirVagas(4); Afogados.levar(Jogador.pos.x, Jogador.pos.z, 4, Jogador.yaw + Math.PI, 46, 1); som('horda-longe', 0.8, Jogador.pos.x - Math.sin(Jogador.yaw) * 40, Jogador.pos.z - Math.cos(Jogador.yaw) * 40);
    }
    if (H.c === 4 && !tem('x-mala-do-tunel') && perto(478, -128, 26) && typeof Saque !== 'undefined') { H.f['x-mala-do-tunel'] = 1; Saque.soltar(476, -134, 'municao-9mm', 30, 0); Saque.soltar(476, -134, 'kit-medico', 1, 0); }   // o que o Tião deixou perto do portão
    if (H.c > ULTIMO && !tem('f-fim-comportas') && Jogo.relogio.dia % 5 === 0 && Jogo.relogio.hora >= 16 && H.chuvaGrande !== Jogo.relogio.dia) { H.chuvaGrande = Jogo.relogio.dia; Clima.marcar(2, 5, true); }   // de cinco em cinco dias, a chuva grande
    if (H.c === 5 && tem('c5-o3') && !tem('x-na-volta') && perto(-414, -148, 60)) H.f['x-na-volta'] = 1;
    Clima.segurar(!tem('f-primeira-chuva') && Jogo.relogio.dia < 6);     // antes da primeira chuva da história, nenhuma sorteada (mas não para sempre)
    conferir(); andarBandos();
    if (H.cartao) { H.calmo = calmo() && !M.id && Jogador.modo === 'ape' ? H.calmo + 0.4 : 0; if (H.calmo > 1.2) { var n = H.cartao; H.cartao = 0; gravar(); virada(n); } }
  }
  function zerar(ligada) {
    largar(false); calar(); if (F.abertura) F.abertura.classList.remove('on'); if (F.virada) F.virada.classList.remove('on');
    H.ligada = ligada; H.c = 1; H.f = Object.create(null); H.b = Object.create(null); H.fila = []; H.mostrado = ''; H.relogio = 0; H.cartao = 0; H.abre = 0; H.caixa = 12; H.volta = Object.create(null); H.portao = 0; H.seca = 0; H.viu = ''; H.alarme = 0; H.tunel = 0; H.serra = 0; H.gravacao = 0; H.corte.leva = 0; H.corte.parado = 0; H.corte.em = null; H.andou = 0; H.ax = H.az = 0; F.quieto = 0; F.fimAbertura = 0;
    if (CAP6) CAP6.zerar(); BANDOS.forEach(function (B) { B.posto = false; }); trancas(); arrumarCenas(); if (!ligada) { Hud.objetivo(''); Clima.segurar(false); if (typeof Cenas !== 'undefined') { Cenas.estado('portao-ponte', 1); Cenas.estado('portao-tunel', 1); Cenas.estado('portao-serra', 1); } }
    if (typeof Carga !== 'undefined') Carga.ligar(ligada);
  }
  function lista(d) { return Array.isArray(d) ? d : []; }
  Sistemas.registrar({
    nome: 'historia', ordem: 78,
    iniciar: function () {
      montarFaixa(); Jogador.registrarInteracao(oferecer);
      Promise.all(['historia', 'cenas'].map(function (n) { return Ativos.json('dados/' + n + '.json').catch(function () { return null; }); })).then(function (r) {
        H.dados = r[0]; if (!r[1]) return;
        H.cenas = Object.keys(r[1].coisas).filter(function (id) { return COISAS[id] || numeroDe(id); }); H.portas = r[1].portas || {}; H.gente = r[1].gente || {}; trancas(); arrumarCenas();
      }).catch(function (e) { if (window.console && console.warn) console.warn('[historia]', e && e.message); });
    },
    novaPartida: function () {
      zerar(!(window.__PULSY_TEST__ && window.__PULSY_TEST__.semHistoria));
      if (H.ligada) { Armas.desarmar(); H.abre = 1; }
    },
    atualizar: atualizar,
    salvar: function () { return H.ligada ? { c: H.c, f: Object.keys(H.f), b: Object.keys(H.b).map(Number), q: H.fila.slice(0, 6), a: H.caixa, t: Math.floor((H.volta['portao-tunel'] || 0) / TERCO), k: H.cartao || undefined, s: typeof Capitulo6 !== 'undefined' ? Capitulo6.guardar() : undefined } : undefined; },
    carregar: function (d) {
      if (!H.ligada) return;
      H.abre = 0;
      if (!d || typeof d !== 'object') { // partida de antes da história: quem já tinha base e armas entra no capítulo 2, com o rádio na mão
        H.c = 2; ['c1-o1', 'c1-o2', 'c1-o3', 'c1-o4', 'c1-o5', 'f-radio-pego', 'f-dormiu', 'f-bebeu', 'x-mala-comboio', 'x-porta-luvas', 'x-maleta-comboio', 'radio-02', 'radio-03', 'radio-04'].forEach(function (k) { H.f[k] = 1; });
        H.fila = ['radio-01']; if (Inventario.conta('radio-de-pilha') < 1) Inventario.adicionar('radio-de-pilha', 1, 'silencio'); arrumarCenas(); return;
      }
      H.c = Number.isInteger(d.c) && d.c >= 1 && d.c <= 7 ? d.c : 1;
      lista(d.f).forEach(function (k) { if (typeof k === 'string' && /^[a-z0-9-]{2,40}$/.test(k)) H.f[k] = 1; });
      lista(d.b).forEach(function (n) { if (Number.isInteger(n) && n >= 1 && n <= 33) H.b[n] = 1; });
      H.fila = lista(d.q).filter(function (k) { return typeof k === 'string' && /^radio-\d\d$/.test(k); }); H.caixa = Number.isFinite(d.a) ? limitar(d.a, 0, 12) : 12;
      if (d.t === 1 || d.t === 2) { H.volta['portao-tunel'] = d.t * TERCO; H.corte.leva = d.t; } H.tunel = tem('f-tunel-aberto') ? 1 : 0;
      H.cartao = Number.isInteger(d.k) && d.k >= 1 && d.k <= ULTIMO && d.k === H.c - 1 ? d.k : 0;
      if (typeof Capitulo6 !== 'undefined') Capitulo6.voltar(d.s);
      if (tem('f-tunel-aberto') && Inventario.conta('macarico') > 0) Inventario.remover('macarico', 1);
      if (tem('c4-chegou')) delete H.f['c4-chegou'];                            // marcas das versões em que a história parava antes
      delete H.f['fim-por-ora'];
      H.portao = tem('f-ponte-aberta') ? 1 : 0; H.serra = tem('f-portao-aberto') ? 1 : 0; H.seca = tem('f-registro-fechado') ? 1 : 0; arrumarCenas(); if (typeof Cenas !== 'undefined') Cenas.estado('portao-ponte', H.portao);
    },
  });

  var RETORNOS = { 2: [-700, 526], 3: [24, 200], 4: [121, 180], 5: [470, -100], 6: [-346, -366] }, GARAGEM = [560, 816], POSTO = [488, -256], FAZENDA = [-414, -148];
  Eventos.ouvir('espolio', function () { if (H.ligada) H.f['x-aguentou'] = 1; });
  Eventos.ouvir('carga', function (x, z, n, que) { if (H.ligada && que === 'pegou' && !feita('cilindro-de-gas')) { H.f['x-cilindro-de-gas'] = 1; H.relogio = 0; } });
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.historia = {
    estado: function () { var a = atual(); return { ligada: H.ligada, c: H.c, f: Object.keys(H.f), b: Object.keys(H.b).map(Number), fila: H.fila.slice(), toca: F.id, passo: a ? a.id : '', mostrado: H.mostrado, mao: M.id, cartao: H.cartao, alarme: H.alarme, caixa: H.caixa, corte: H.volta['portao-tunel'] || 0 }; },
    ler: ler, usar: function (id) { terminar(id, COISAS[id]); }, concluir: concluir, por: function (k) { H.f[k] = 1; }, capitulo: function (n) { H.c = n; H.mostrado = ''; trancas(); arrumarCenas(); }, radio: radio, adiantar: adiantar, partir: partir, dados: function () { return H.dados; },
    lugar: lugar, feita: feita, portas: function () { return H.portas; }, diario: abrirDiario, oferta: function () { var y = Jogador.yaw, o = oferecer(Jogador.pos.x, Jogador.pos.y, Jogador.pos.z, -Math.sin(y), -Math.cos(y)); return o ? { id: o.id, rotulo: o.rotulo } : null; }, virada: virada, abertura: abertura, calar: function () { H.fila = []; calar(); }, bandos: function () { return BANDOS.map(function (B) { return [B.id, !!B.posto]; }); }, coisas: function () { return Object.keys(COISAS); },
  };
  return {
    get capitulo() { return H.ligada ? Math.min(6, H.c) : 6; }, get acabou() { return H.ligada && H.c > ULTIMO; }, estender: estender, get mexendo() { return M.id; }, get ligada() { return H.ligada; }, tem: tem, abrirDiario: abrirDiario,
    get retorno() { return !H.ligada ? null : H.c === 4 && tem('c4-o1') ? GARAGEM : H.c === 5 && tem('x-na-volta') ? FAZENDA : H.c === 5 && tem('c5-o1') ? POSTO : H.c === 6 && CAP6 && CAP6.retorno() ? CAP6.retorno() : RETORNOS[Math.min(6, H.c)] || null; },
    /** No cerco da crista, quem cai volta para a barragem, não para a cama do outro lado do vale. */
    get cerco() { return !!(H.ligada && H.c === 6 && CAP6 && CAP6.cerco && CAP6.cerco()); },
    /** Maçarico na mão: o Jogador faz o gesto e a arma some. */
    get cortando() { return M.id === 'portao-tunel'; }, get corteEm() { return H.corte.em || null; },
    /** A oficina do Tião vale como bancada mecânica (com gerador) para quem está nela. */
    bancadaPerto: function (x, z) { var L = H.ligada ? lugar('bancada-do-tiao') : null; return !!L && L.pronto && (L.x - x) * (L.x - x) + (L.z - z) * (L.z - z) < 9; },
    /** Com o registro geral fechado, a cidade tem menos Afogados (não há mais água parada que os junte). */
    densidade: function (x, z) { return (H.ligada && tem('f-registro-fechado') && Mundo.zona(x, z) === 3 ? 0.55 : 1) * (H.ligada && tem('f-fim-comportas') ? 0.5 : 1); },
    /** Sem água parada no vale, a chuva não junta mais horda nem leva ninguém até a base. */
    get secou() { return H.ligada && tem('f-fim-comportas'); },
  };
})();
