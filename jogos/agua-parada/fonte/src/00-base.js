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
var TXT = {
  'pt-BR': {
    carregando: 'Carregando…', titulo: 'Água Parada', subtitulo: 'Vale do Corisco · protótipo técnico',
    novo: 'Novo jogo', continuar: 'Continuar', comoJogar: 'Como jogar', som: 'Som', qualidade: 'Qualidade',
    ligado: 'ligado', desligado: 'desligado', auto: 'automática', alta: 'alta', media: 'média', baixa: 'baixa',
    pausa: 'Pausa', recomecar: 'Recomeçar', menu: 'Menu', confirmar: 'aperte Ⓐ de novo',
    seguir: 'Ⓐ para seguir', medidor: 'Medidor', dia: 'Dia', camera: 'Câmera', pessoa1: '1ª pessoa', pessoa3: '3ª pessoa',
    semPartida: 'Nenhuma partida salva', comPartida: 'Partida salva',
    legendaMenu: '↑↓ escolhe · Ⓐ confirma · Ⓑ volta · − som',
    sairCheia: 'Sair da tela cheia',
    legendaJogo: 'Ⓨ pula · Ⓑ agacha · Ⓑ segurado corre · + pausa',
    ajuda: ['Analógico ou direcional: andar', 'Analógico direito: olhar', 'Ⓨ pular · Ⓨ segurado: 1ª ou 3ª pessoa',
      'Ⓑ agachar · Ⓑ segurado: correr', 'Na tela cheia (⛶): arraste a metade direita para olhar', '+ pausa · − liga e desliga o som'],
    semWebgl: 'Este aparelho não roda 3D (falta WebGL2). Atualize o Android System WebView.',
    erro: 'Algo deu errado ao carregar o jogo.', voltar: 'Voltar',
    zonas: ['Ermo', 'Rodovia', 'Vila do Entroncamento', 'Santa Aurora', 'Distrito Industrial', 'Zona de Quarentena', 'Serra do Corisco'],
  },
  en: {
    carregando: 'Loading…', subtitulo: 'Corisco Valley · technical prototype',
    novo: 'New game', continuar: 'Continue', comoJogar: 'How to play', som: 'Sound', qualidade: 'Quality',
    ligado: 'on', desligado: 'off', auto: 'auto', alta: 'high', media: 'medium', baixa: 'low',
    pausa: 'Paused', recomecar: 'Restart', menu: 'Menu', confirmar: 'press Ⓐ again',
    seguir: 'Ⓐ to continue', medidor: 'Meter', dia: 'Day', camera: 'Camera', pessoa1: '1st person', pessoa3: '3rd person',
    semPartida: 'No saved game', comPartida: 'Saved game',
    legendaMenu: '↑↓ choose · Ⓐ confirm · Ⓑ back · − sound',
    sairCheia: 'Leave full screen',
    legendaJogo: 'Ⓨ jump · Ⓑ crouch · hold Ⓑ run · + pause',
    ajuda: ['Stick or d-pad: walk', 'Right stick: look', 'Ⓨ jump · hold Ⓨ: 1st or 3rd person',
      'Ⓑ crouch · hold Ⓑ: run', 'In full screen (⛶): drag the right half to look', '+ pause · − sound on and off'],
    semWebgl: 'This device cannot run 3D (no WebGL2). Update Android System WebView.',
    erro: 'Something went wrong while loading.', voltar: 'Back',
  },
  es: {
    carregando: 'Cargando…', subtitulo: 'Valle del Corisco · prototipo técnico',
    novo: 'Nuevo juego', continuar: 'Continuar', comoJogar: 'Cómo jugar', som: 'Sonido', qualidade: 'Calidad',
    ligado: 'sí', desligado: 'no', auto: 'automática', alta: 'alta', media: 'media', baixa: 'baja',
    pausa: 'Pausa', recomecar: 'Reiniciar', menu: 'Menú', confirmar: 'pulsa Ⓐ otra vez',
    seguir: 'Ⓐ para seguir', medidor: 'Medidor', dia: 'Día', camera: 'Cámara', pessoa1: '1ª persona', pessoa3: '3ª persona',
    semPartida: 'Sin partida guardada', comPartida: 'Partida guardada',
    legendaMenu: '↑↓ elige · Ⓐ confirma · Ⓑ vuelve · − sonido',
    sairCheia: 'Salir de pantalla completa',
    legendaJogo: 'Ⓨ salta · Ⓑ se agacha · mantén Ⓑ corre · + pausa',
    ajuda: ['Stick o cruceta: caminar', 'Stick derecho: mirar', 'Ⓨ saltar · mantén Ⓨ: 1ª o 3ª persona',
      'Ⓑ agacharse · mantén Ⓑ: correr', 'En pantalla completa (⛶): arrastra la mitad derecha para mirar', '+ pausa · − sonido'],
    semWebgl: 'Este celular no ejecuta 3D (falta WebGL2). Actualiza Android System WebView.',
    erro: 'Algo salió mal al cargar el juego.', voltar: 'Volver',
  },
};
function t(chave) {
  var d = TXT[IDIOMA] || TXT['pt-BR'];
  return d[chave] !== undefined ? d[chave] : TXT['pt-BR'][chave];
}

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
