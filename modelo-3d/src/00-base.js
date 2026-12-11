// Base: identidade do jogo, textos, utilidades. Tudo aqui é ES2019 (WebView 69+): nada de `?.`,
// `??`, campos de classe ou `static {}` — o montador recusa.

var JOGO_ID = 'modelo-3d';                 // prefixo das chaves de save: troque pelo slug do seu jogo
var NO_CONSOLE = !!window.__pulsyConsole;  // dentro do Console Pulsy (a ponte é injetada antes deste script)

var IDIOMA = (function () {
  var l = String(navigator.language || 'pt-BR').toLowerCase();
  if (l.indexOf('pt') === 0) return 'pt-BR';
  if (l.indexOf('es') === 0) return 'es';
  return 'en';
})();

// Textos da interface. Os da fase (objetivo etc.) vêm dos dados em ativos/dados/.
var TXT = {
  'pt-BR': {
    carregando: 'Carregando…', titulo: 'Robô do Vale', subtitulo: 'Modelo de cartucho 3D do Console Pulsy',
    novo: 'Novo jogo', continuar: 'Continuar', comoJogar: 'Como jogar', som: 'Som', qualidade: 'Qualidade',
    ligado: 'ligado', desligado: 'desligado', auto: 'automática', alta: 'alta', media: 'média', baixa: 'baixa',
    pausa: 'Pausa', recomecar: 'Recomeçar', menu: 'Menu', confirmar: 'aperte Ⓐ de novo',
    recorde: 'Recorde', semRecorde: 'Sem recorde ainda', venceu: 'Vale completo!', tempo: 'Tempo',
    novoRecorde: 'Novo recorde!', jogarDeNovo: 'Jogar de novo', seguir: 'Ⓐ para seguir',
    legendaMenu: '↑↓ escolhe · Ⓐ confirma · Ⓑ volta · − som',
    sairCheia: 'Sair da tela cheia',
    legendaJogo: 'Ⓐ pula · Ⓑ corre · Ⓧ câmera atrás · Ⓛ Ⓡ giram · Ⓨ medidor · + pausa',
    ajuda: ['Analógico ou direcional: andar', 'Analógico direito, Ⓛ Ⓡ: girar a câmera', 'Ⓐ pular · Ⓑ segurado: correr',
      'Ⓧ põe a câmera atrás do robô', 'Ⓨ mostra o medidor (qps, desenhos, triângulos)', '+ pausa · − liga e desliga o som'],
    semWebgl: 'Este aparelho não roda 3D (falta WebGL2). Atualize o Android System WebView.',
    erro: 'Algo deu errado ao carregar o jogo.', voltar: 'Voltar', cristais: 'cristais',
  },
  en: {
    carregando: 'Loading…', titulo: 'Valley Robot', subtitulo: 'Pulsy Console 3D cartridge template',
    novo: 'New game', continuar: 'Continue', comoJogar: 'How to play', som: 'Sound', qualidade: 'Quality',
    ligado: 'on', desligado: 'off', auto: 'auto', alta: 'high', media: 'medium', baixa: 'low',
    pausa: 'Paused', recomecar: 'Restart', menu: 'Menu', confirmar: 'press Ⓐ again',
    recorde: 'Best', semRecorde: 'No record yet', venceu: 'Valley complete!', tempo: 'Time',
    novoRecorde: 'New record!', jogarDeNovo: 'Play again', seguir: 'Ⓐ to continue',
    legendaMenu: '↑↓ choose · Ⓐ confirm · Ⓑ back · − sound',
    sairCheia: 'Leave full screen',
    legendaJogo: 'Ⓐ jump · Ⓑ run · Ⓧ camera behind · Ⓛ Ⓡ turn · Ⓨ meter · + pause',
    ajuda: ['Stick or d-pad: walk', 'Right stick, Ⓛ Ⓡ: turn the camera', 'Ⓐ jump · hold Ⓑ: run',
      'Ⓧ puts the camera behind the robot', 'Ⓨ shows the meter (fps, draw calls, triangles)', '+ pause · − sound on/off'],
    semWebgl: 'This device cannot run 3D (no WebGL2). Update Android System WebView.',
    erro: 'Something went wrong while loading.', voltar: 'Back', cristais: 'crystals',
  },
  es: {
    carregando: 'Cargando…', titulo: 'Robot del Valle', subtitulo: 'Plantilla de cartucho 3D de la Consola Pulsy',
    novo: 'Nuevo juego', continuar: 'Continuar', comoJogar: 'Cómo jugar', som: 'Sonido', qualidade: 'Calidad',
    ligado: 'sí', desligado: 'no', auto: 'automática', alta: 'alta', media: 'media', baixa: 'baja',
    pausa: 'Pausa', recomecar: 'Reiniciar', menu: 'Menú', confirmar: 'pulsa Ⓐ otra vez',
    recorde: 'Récord', semRecorde: 'Aún sin récord', venceu: '¡Valle completo!', tempo: 'Tiempo',
    novoRecorde: '¡Nuevo récord!', jogarDeNovo: 'Jugar otra vez', seguir: 'Ⓐ para seguir',
    legendaMenu: '↑↓ elige · Ⓐ confirma · Ⓑ vuelve · − sonido',
    sairCheia: 'Salir de pantalla completa',
    legendaJogo: 'Ⓐ salta · Ⓑ corre · Ⓧ cámara detrás · Ⓛ Ⓡ giran · Ⓨ medidor · + pausa',
    ajuda: ['Stick o cruceta: caminar', 'Stick derecho, Ⓛ Ⓡ: girar la cámara', 'Ⓐ saltar · mantén Ⓑ: correr',
      'Ⓧ pone la cámara detrás del robot', 'Ⓨ muestra el medidor (fps, llamadas, triángulos)', '+ pausa · − sonido'],
    semWebgl: 'Este celular no ejecuta 3D (falta WebGL2). Actualiza Android System WebView.',
    erro: 'Algo salió mal al cargar el juego.', voltar: 'Volver', cristais: 'cristales',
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
