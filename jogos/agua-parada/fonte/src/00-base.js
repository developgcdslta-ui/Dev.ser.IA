// Base: identidade do jogo, textos, utilidades. Tudo aqui é ES2019 (WebView 69+): nada de `?.`,
// `??`, campos de classe ou `static {}` — o montador recusa.

var JOGO_ID = 'agua-parada';               // prefixo das chaves de save
var NO_CONSOLE = !!window.__pulsyConsole;  // dentro do Console Pulsy (a ponte é injetada antes deste script)

var IDIOMA = (function () {
  var l = String(navigator.language || 'pt-BR').toLowerCase();
  if (l.indexOf('pt') === 0) return 'pt-BR';
  if (l.indexOf('es') === 0) return 'es';
  return 'en';
})();

// Textos da interface (pt-BR completo; en e es caem no pt-BR quando falta a chave).
// O jogo é jogado em tela cheia, com os botões dele: nenhum texto fala dos botões do Console. `tn` troca {n}.
var TXT = {
  'pt-BR': {
    carregando: 'Carregando…', titulo: 'Água Parada', subtitulo: 'Vale do Corisco',
    novo: 'Novo jogo', continuar: 'Continuar', comoJogar: 'Como jogar', opcoes: 'Opções', som: 'Som', volume: 'Volume', qualidade: 'Qualidade',
    ligado: 'ligado', desligado: 'desligado', sim: 'sim', nao: 'não', auto: 'automática', alta: 'alta', media: 'média', baixa: 'baixa',
    pausa: 'Pausa', recomecar: 'Recomeçar', menu: 'Menu', confirmar: 'toque de novo para confirmar',
    novoConfirmar: 'apagar a partida? toque de novo',
    seguir: 'Toque para seguir', seguirTeclado: 'Clique ou Enter para seguir',
    medidor: 'Medidor', dia: 'Dia', camera: 'Câmera', pessoa1: '1ª pessoa', pessoa3: '3ª pessoa',
    semPartida: 'Nenhuma partida salva', comPartida: 'Partida salva',
    portaJogar: 'Toque para jogar', portaVoltar: 'Toque para voltar ao jogo', portaTela: 'O jogo abre em tela cheia, com botões próprios', portaAbrindo: 'Abrindo a tela cheia…', portaGuardada: 'Sua partida está guardada',
    sairCheia: 'Sair da tela cheia', telaCheia: 'Tela cheia',
    abaControles: 'Controles', abaJogo: 'Imagem, som e jogo', sensMira: 'Sensibilidade mirando', mao: 'Mão dos botões', direita: 'direita', esquerda: 'esquerda', manche: 'Manche', flutuante: 'flutuante', fixo: 'fixo',
    atirar2: 'Segundo botão de atirar', mirarModo: 'Mirar', alternar: 'alternar', segurar: 'segurar', ima: 'Ímã de mira', imaAuto: 'automático', forte: 'forte', objetivo: 'Objetivo',
    sens: 'Sensibilidade do olhar', inverterY: 'Inverter Y',
    sombras: 'Sombras do sol',
    dificuldade: 'Dificuldade', leve: 'leve', normal: 'normal', dura: 'dura',
    difBaixar: 'baixar não tem volta: toque de novo', difProximo: 'Dificuldade: vale para o próximo jogo novo', difSoBaixa: 'Dificuldade: durante a partida só dá para baixar',
    opcoesPadrao: 'Restaurar padrões',
    aviso: 'Aviso', orgao: 'Companhia Mineradora Corisco', carimbo: 'Interditado',
    cheiaNegada: 'O Console não abriu a tela cheia: jogando aqui mesmo',
    semFolego: 'Sem fôlego', recarregue: 'Recarregue', semMunicao: 'Sem munição', vidaBaixa: 'Você está mal: saia daí',
    somLigado: 'Som ligado', somDesligado: 'Som desligado', amanheceu: 'Dia {n}. Mais uma manhã no vale',
    objSitio: 'Encontre a casa do sítio', objVila: 'Siga até a Vila do Entroncamento', objFeito: 'Você chegou',
    morteTitulo: 'Você afundou', causa: 'Causa', diasVivos: 'Dias vivos', recorde: 'Recorde', novoRecorde: 'novo recorde',
    morteAcorda: 'Você acorda no dia {n}, junto ao comboio.', nadaPerdido: 'Nada se perdeu.', acordar: 'Acordar',
    causas: {
      andarilho: 'Pego por um andarilho', corredor: 'Alcançado por um corredor', inchado: 'Sufocado por um inchado', blindado: 'Derrubado por um blindado',
      sirene: 'Cercado', queda: 'Queda', fome: 'Fome', sede: 'Sede', chuva: 'Chuva contaminada', desconhecida: 'O vale',
    },
    norte: ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'],
    dicas: ['Agachado você faz menos barulho.', 'Tiro chama quem está longe.', 'Sem fôlego não dá para fugir. Guarde um pouco.', 'Eles perdem o rastro se você sumir de vista.'],
    ajudaPaginas: [
      { titulo: 'Andar e olhar', acoes: [['andar', 'Andar'], ['olhar', 'Olhar'], ['correr', 'Correr'], ['agachar', 'Agachar'], ['pular', 'Pular'], ['camera', 'Trocar a câmera']] },
      { titulo: 'Lutar e barulho', acoes: [['atirar', 'Bater ou atirar'], ['mirar', 'Mirar'], ['recarregar', 'Recarregar'], ['trocar-arma', 'Trocar de arma'], ['interagir', 'Usar, abrir']],
        texto: 'Todo barulho chama os Afogados. A escala sob a mira mostra o quanto você acabou de se expor.' },
      { titulo: 'Ficar vivo', linhas: [['vida', 'A vida volta devagar se ninguém te acertar.'], ['folego', 'Correr, pular e bater gastam fôlego. Zerado, você só anda.'],
        ['bussola', 'A marca na bússola aponta o objetivo.'], ['onda', 'Se a água te levar, você acorda no dia seguinte, junto ao comboio.']] },
    ],
    // como se faz com o polegar o que não é um botão desenhado na tela
    comoFaz: { andar: 'polegar esquerdo', olhar: 'arraste o lado direito', correr: 'empurre até o fim', 'trocar-arma': 'toque na arma, embaixo', interagir: 'aparece perto do que dá para usar' },
    teclaEspaco: 'Espaço',
    semWebgl: 'Este aparelho não roda 3D (falta WebGL2). Atualize o Android System WebView.',
    erro: 'Algo deu errado ao carregar o jogo.', voltar: 'Voltar', proxima: 'Próxima',
    zonas: ['Ermo', 'Rodovia', 'Vila do Entroncamento', 'Santa Aurora', 'Distrito Industrial', 'Zona de Quarentena', 'Serra do Corisco'],
  },
  en: {
    carregando: 'Loading…', subtitulo: 'Corisco Valley',
    novo: 'New game', continuar: 'Continue', comoJogar: 'How to play', opcoes: 'Options', som: 'Sound', volume: 'Volume', qualidade: 'Quality',
    ligado: 'on', desligado: 'off', sim: 'yes', nao: 'no', auto: 'auto', alta: 'high', media: 'medium', baixa: 'low',
    pausa: 'Paused', recomecar: 'Restart', menu: 'Menu', confirmar: 'tap again to confirm',
    novoConfirmar: 'erase the saved game? tap again',
    seguir: 'Tap to continue', seguirTeclado: 'Click or Enter to continue',
    medidor: 'Meter', dia: 'Day', camera: 'Camera', pessoa1: '1st person', pessoa3: '3rd person',
    semPartida: 'No saved game', comPartida: 'Saved game',
    portaJogar: 'Tap to play', portaVoltar: 'Tap to return to the game', portaTela: 'The game opens in full screen with its own buttons', portaAbrindo: 'Opening full screen…', portaGuardada: 'Your game is saved',
    sairCheia: 'Leave full screen', telaCheia: 'Full screen',
    abaControles: 'Controls', abaJogo: 'Picture, sound and game', sensMira: 'Aiming sensitivity', mao: 'Button hand', direita: 'right', esquerda: 'left', manche: 'Move stick', flutuante: 'floating', fixo: 'fixed',
    atirar2: 'Second fire button', mirarModo: 'Aim', alternar: 'toggle', segurar: 'hold', ima: 'Aim magnet', imaAuto: 'auto', forte: 'strong', objetivo: 'Goal',
    sens: 'Look sensitivity', inverterY: 'Invert Y',
    sombras: 'Sun shadows',
    dificuldade: 'Difficulty', leve: 'easy', normal: 'normal', dura: 'hard',
    difBaixar: 'lowering is final: tap again', difProximo: 'Difficulty: applies to the next new game', difSoBaixa: 'Difficulty: during a game you can only lower it',
    opcoesPadrao: 'Restore defaults',
    aviso: 'Notice', orgao: 'Corisco Mining Company', carimbo: 'Off limits',
    cheiaNegada: 'The Console did not open full screen: playing here',
    semFolego: 'Out of breath', recarregue: 'Reload', semMunicao: 'No ammo', vidaBaixa: 'You are badly hurt: get out',
    somLigado: 'Sound on', somDesligado: 'Sound off', amanheceu: 'Day {n}. Another morning in the valley',
    objSitio: 'Find the farmhouse', objVila: 'Head to Vila do Entroncamento', objFeito: 'You made it',
    morteTitulo: 'You went under', causa: 'Cause', diasVivos: 'Days alive', recorde: 'Best', novoRecorde: 'new best',
    morteAcorda: 'You wake up on day {n}, next to the convoy.', nadaPerdido: 'Nothing was lost.', acordar: 'Wake up',
    causas: { andarilho: 'Caught by a walker', corredor: 'Run down by a runner', inchado: 'Smothered by a bloated one', blindado: 'Beaten by an armored one', sirene: 'Surrounded', queda: 'A fall', fome: 'Hunger', sede: 'Thirst', chuva: 'Tainted rain', desconhecida: 'The valley' },
    norte: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
    dicas: ['Crouching makes less noise.', 'Gunshots call the ones far away.', 'Out of breath you cannot run away. Save some.', 'They lose your trail if you drop out of sight.'],
    ajudaPaginas: [
      { titulo: 'Move and look', acoes: [['andar', 'Walk'], ['olhar', 'Look'], ['correr', 'Run'], ['agachar', 'Crouch'], ['pular', 'Jump'], ['camera', 'Switch camera']] },
      { titulo: 'Fighting and noise', acoes: [['atirar', 'Hit or shoot'], ['mirar', 'Aim'], ['recarregar', 'Reload'], ['trocar-arma', 'Swap weapon'], ['interagir', 'Use, open']],
        texto: 'Every noise calls the Drowned. The scale under the crosshair shows how much you just gave away.' },
      { titulo: 'Staying alive', linhas: [['vida', 'Health comes back slowly if nobody hits you.'], ['folego', 'Running, jumping and hitting cost breath. At zero you can only walk.'],
        ['bussola', 'The mark on the compass points to your goal.'], ['onda', 'If the water takes you, you wake up the next day by the convoy.']] },
    ],
    // como se faz com o polegar o que não é um botão desenhado na tela
    comoFaz: { andar: 'left thumb', olhar: 'drag the right side', correr: 'push all the way', 'trocar-arma': 'tap the weapon below', interagir: 'shows up near things you can use' },
    teclaEspaco: 'Space',
    semWebgl: 'This device cannot run 3D (no WebGL2). Update Android System WebView.',
    erro: 'Something went wrong while loading.', voltar: 'Back', proxima: 'Next',
  },
  es: {
    carregando: 'Cargando…', subtitulo: 'Valle del Corisco',
    novo: 'Nuevo juego', continuar: 'Continuar', comoJogar: 'Cómo jugar', opcoes: 'Opciones', som: 'Sonido', volume: 'Volumen', qualidade: 'Calidad',
    ligado: 'sí', desligado: 'no', sim: 'sí', nao: 'no', auto: 'automática', alta: 'alta', media: 'media', baixa: 'baja',
    pausa: 'Pausa', recomecar: 'Reiniciar', menu: 'Menú', confirmar: 'toca otra vez para confirmar',
    novoConfirmar: '¿borrar la partida? toca otra vez',
    seguir: 'Toca para seguir', seguirTeclado: 'Clic o Enter para seguir',
    medidor: 'Medidor', dia: 'Día', camera: 'Cámara', pessoa1: '1ª persona', pessoa3: '3ª persona',
    semPartida: 'Sin partida guardada', comPartida: 'Partida guardada',
    portaJogar: 'Toca para jugar', portaVoltar: 'Toca para volver al juego', portaTela: 'El juego se abre en pantalla completa, con botones propios', portaAbrindo: 'Abriendo la pantalla completa…', portaGuardada: 'Tu partida está guardada',
    sairCheia: 'Salir de pantalla completa', telaCheia: 'Pantalla completa',
    abaControles: 'Controles', abaJogo: 'Imagen, sonido y juego', sensMira: 'Sensibilidad al apuntar', mao: 'Mano de los botones', direita: 'derecha', esquerda: 'izquierda', manche: 'Palanca', flutuante: 'flotante', fixo: 'fija',
    atirar2: 'Segundo botón de disparo', mirarModo: 'Apuntar', alternar: 'alternar', segurar: 'mantener', ima: 'Imán de mira', imaAuto: 'automático', forte: 'fuerte', objetivo: 'Objetivo',
    sens: 'Sensibilidad de la vista', inverterY: 'Invertir Y',
    sombras: 'Sombras del sol',
    dificuldade: 'Dificultad', leve: 'fácil', normal: 'normal', dura: 'dura',
    difBaixar: 'bajar no tiene vuelta: toca otra vez', difProximo: 'Dificultad: vale para el próximo juego nuevo', difSoBaixa: 'Dificultad: durante la partida solo se puede bajar',
    opcoesPadrao: 'Restaurar valores',
    aviso: 'Aviso', orgao: 'Compañía Minera Corisco', carimbo: 'Clausurado',
    cheiaNegada: 'La Consola no abrió la pantalla completa: se juega aquí',
    semFolego: 'Sin aliento', recarregue: 'Recarga', semMunicao: 'Sin munición', vidaBaixa: 'Estás mal: sal de ahí',
    somLigado: 'Sonido activado', somDesligado: 'Sonido apagado', amanheceu: 'Día {n}. Otra mañana en el valle',
    objSitio: 'Encuentra la casa de la finca', objVila: 'Sigue hasta Vila do Entroncamento', objFeito: 'Llegaste',
    morteTitulo: 'Te hundiste', causa: 'Causa', diasVivos: 'Días vivo', recorde: 'Récord', novoRecorde: 'nuevo récord',
    morteAcorda: 'Despiertas el día {n}, junto al convoy.', nadaPerdido: 'No se perdió nada.', acordar: 'Despertar',
    causas: { andarilho: 'Atrapado por un andante', corredor: 'Alcanzado por un corredor', inchado: 'Asfixiado por un hinchado', blindado: 'Derribado por un blindado', sirene: 'Rodeado', queda: 'Caída', fome: 'Hambre', sede: 'Sed', chuva: 'Lluvia contaminada', desconhecida: 'El valle' },
    norte: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
    dicas: ['Agachado haces menos ruido.', 'Un disparo llama a los que están lejos.', 'Sin aliento no puedes huir. Guarda un poco.', 'Pierden tu rastro si desapareces de su vista.'],
    ajudaPaginas: [
      { titulo: 'Caminar y mirar', acoes: [['andar', 'Caminar'], ['olhar', 'Mirar'], ['correr', 'Correr'], ['agachar', 'Agacharse'], ['pular', 'Saltar'], ['camera', 'Cambiar la cámara']] },
      { titulo: 'Pelear y hacer ruido', acoes: [['atirar', 'Golpear o disparar'], ['mirar', 'Apuntar'], ['recarregar', 'Recargar'], ['trocar-arma', 'Cambiar de arma'], ['interagir', 'Usar, abrir']],
        texto: 'Todo ruido llama a los Ahogados. La escala bajo la mira muestra cuánto te acabas de exponer.' },
      { titulo: 'Seguir vivo', linhas: [['vida', 'La vida vuelve despacio si nadie te golpea.'], ['folego', 'Correr, saltar y golpear gastan aliento. En cero solo caminas.'],
        ['bussola', 'La marca en la brújula señala el objetivo.'], ['onda', 'Si el agua te lleva, despiertas al día siguiente junto al convoy.']] },
    ],
    // como se faz com o polegar o que não é um botão desenhado na tela
    comoFaz: { andar: 'pulgar izquierdo', olhar: 'arrastra el lado derecho', correr: 'empuja hasta el fin', 'trocar-arma': 'toca el arma, abajo', interagir: 'aparece cerca de lo que se puede usar' },
    teclaEspaco: 'Espacio',
    semWebgl: 'Este celular no ejecuta 3D (falta WebGL2). Actualiza Android System WebView.',
    erro: 'Algo salió mal al cargar el juego.', voltar: 'Volver', proxima: 'Siguiente',
  },
};
function t(chave) {
  var d = TXT[IDIOMA] || TXT['pt-BR'];
  return d[chave] !== undefined ? d[chave] : TXT['pt-BR'][chave];
}
function tn(chave, n) { return String(t(chave)).replace('{n}', String(n)); }

function limitar(v, min, max) { return v < min ? min : v > max ? max : v; }
function misturar(a, b, k) { return a + (b - a) * k; }
// Suavização que não depende do qps: k = 1 - e^(-velocidade·dt)
function suave(velocidade, dt) { return 1 - Math.exp(-velocidade * dt); }
function anguloMisturar(a, b, k) {
  var d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}
function agora() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
function formatarTempo(s) {
  s = Math.max(0, Math.floor(s));
  var m = Math.floor(s / 60);
  var r = s % 60;
  return m + ':' + (r < 10 ? '0' : '') + r;
}
function $(id) { return document.getElementById(id); }

// Exceção que escapa vira "Este cartucho travou" no Console. Todo ponto de entrada (rAF, eventos,
// promessas, métodos do PulsyGame) passa por aqui.
function protegido(fn, nome) {
  return function () {
    try {
      return fn.apply(this, arguments);
    } catch (e) {
      if (window.console && console.warn) console.warn('[' + (nome || 'jogo') + ']', e && e.message ? e.message : e);
      return undefined;
    }
  };
}

// ── Eventos: barramento mínimo. Os dados são 3 números e 1 valor: emitir não aloca nada. ────────
var Eventos = (function () {
  var ouvintes = Object.create(null);
  function ouvir(nome, fn) { (ouvintes[nome] || (ouvintes[nome] = [])).push(fn); }
  function emitir(nome, a, b, c, d) {
    var lista = ouvintes[nome];
    if (!lista) return;
    for (var i = 0; i < lista.length; i++) {
      try { lista[i](a, b, c, d); } catch (e) {
        if (window.console && console.warn) console.warn('[evento ' + nome + ']', e && e.message ? e.message : e);
      }
    }
  }
  return { ouvir: ouvir, emitir: emitir };
})();

// ── Sistemas: o laço não conhece ninguém pelo nome. Cada módulo se registra ao ser carregado e o
// Jogo chama todos na ordem do número do arquivo. Um sistema com erro não derruba os outros. ────
var Sistemas = (function () {
  var lista = [];
  function registrar(s) {
    if (!s || !s.nome) return;
    if (!Number.isFinite(s.ordem)) s.ordem = 99;
    var i = lista.length;
    while (i > 0 && lista[i - 1].ordem > s.ordem) i--;
    lista.splice(i, 0, s);
  }
  function avisar(s, metodo, e) {
    if (window.console && console.warn) console.warn('[' + s.nome + '.' + metodo + ']', e && e.message ? e.message : e);
  }
  function chamar(metodo, arg) {
    for (var i = 0; i < lista.length; i++) {
      var s = lista[i];
      if (typeof s[metodo] !== 'function') continue;
      try { s[metodo](arg); } catch (e) { avisar(s, metodo, e); }
    }
  }
  /** O que cada sistema quer guardar: { nome: dados }. Só fora do laço (pausa, sessão, a cada 2 min). */
  function salvar() {
    var saida = {};
    for (var i = 0; i < lista.length; i++) {
      var s = lista[i];
      if (typeof s.salvar !== 'function') continue;
      try { var d = s.salvar(); if (d !== undefined) saida[s.nome] = d; } catch (e) { avisar(s, 'salvar', e); }
    }
    return saida;
  }
  /** Entrega a cada sistema a sua parte (undefined em save antigo: o sistema usa os padrões). */
  function carregar(dados) {
    var d = dados && typeof dados === 'object' ? dados : {};
    for (var i = 0; i < lista.length; i++) {
      var s = lista[i];
      if (typeof s.carregar !== 'function') continue;
      try { s.carregar(d[s.nome]); } catch (e) { avisar(s, 'carregar', e); }
    }
  }
  return {
    registrar: registrar, salvar: salvar, carregar: carregar,
    iniciar: function () { chamar('iniciar'); },
    novaPartida: function () { chamar('novaPartida'); },
    atualizar: function (dt) { chamar('atualizar', dt); },
    aoPausar: function (p) { chamar('aoPausar', !!p); },
    descartar: function () { chamar('descartar'); },
    nomes: function () { return lista.map(function (s) { return s.nome; }); },
  };
})();

// ── Sorte: sorteio com semente. O mesmo (a, b, c) devolve sempre a mesma sequência: o pedaço
// (cx, cz) nasce igual em todo aparelho e em toda visita, sem guardar nada no save. ────────────
var Sorte = (function () {
  function de(a, b, c) {
    var h = 2166136261 >>> 0;
    h = Math.imul(h ^ ((a | 0) + 0x9e3779b9), 16777619) >>> 0;
    h = Math.imul(h ^ ((b | 0) + 0x85ebca6b), 16777619) >>> 0;
    h = Math.imul(h ^ ((c | 0) + 0xc2b2ae35), 16777619) >>> 0;
    var s = (h ^ (h >>> 15)) >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  return { de: de };
})();
