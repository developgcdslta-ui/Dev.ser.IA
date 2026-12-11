// Entrada: o controle do Console (PulsyGame), o teclado/mouse e o toque viram UM estado, e o jogo
// lê AÇÕES ('pular', 'correr', 'camera'...), nunca botões. Dois modos de controle:
// - na cabine vale o controle do Console; na tela cheia (e no navegador) valem os botões de toque
//   do próprio jogo, que apertam os mesmos botões lógicos;
// - aperto (borda de subida) é entregue na hora a Entrada.aoApertar (menus respondem com o laço parado).
var Entrada = (function () {
  var FONTES = ['console', 'teclado', 'toque'];
  var estado = { console: {}, teclado: {}, toque: {} };
  var bloqueado = {};           // botão que precisa ser SOLTO antes de valer de novo
  var eixoConsole = { x: 0, y: 0 };
  var eixoConsoleD = { x: 0, y: 0 };
  var eixoToque = { x: 0, y: 0 };
  var arrasteCamera = 0;        // giro acumulado pelo dedo ou mouse (radianos), consumido por quadro
  var arrastePitch = 0;
  var ouvinte = null;
  // Ações por modo do jogador (botão lógico do Console). Etapa 1: só a pé; Ⓛ/Ⓡ ainda giram a câmera.
  var ACOES = {
    ape: { pular: 'a', correr: 'b', interagir: 'x', camera: 'y', pausa: 'start' },
    veiculo: { acelerar: 'a', frear: 'b', sair: 'x', camera: 'y', pausa: 'start' },
    construcao: { interagir: 'a', camera: 'y', pausa: 'start' },
  };
  var modo = 'ape';
  var borda = Object.create(null); // ação → apertou desde a última leitura
  Eventos.ouvir('modo', function (a, b, c, novo) { if (ACOES[novo]) { modo = novo; borda = Object.create(null); } });

  /** A ação está segurada agora? */
  function acao(nome) { var b = ACOES[modo][nome]; return b ? segurado(b) : false; }
  /** A ação foi apertada desde a última pergunta? (borda: consumida ao ler) */
  function apertou(nome) { if (borda[nome]) { borda[nome] = false; return true; } return false; }
  function marcarBorda(b) {
    var mapa = ACOES[modo];
    for (var nome in mapa) if (mapa[nome] === b) borda[nome] = true;
  }

  function seguradoBruto(b) { return !!(estado.console[b] || estado.teclado[b] || estado.toque[b]); }
  function segurado(b) { return !bloqueado[b] && seguradoBruto(b); }

  function definir(fonte, b, v) {
    var antes = segurado(b);
    estado[fonte][b] = v;
    if (!seguradoBruto(b)) delete bloqueado[b];
    if (v && !antes && segurado(b)) { marcarBorda(b); if (ouvinte) ouvinte(b); }
  }

  /** Solta tudo (pausa, perder o foco, trocar de tela). */
  function soltarTudo() {
    for (var i = 0; i < FONTES.length; i++) estado[FONTES[i]] = {};
    eixoConsole.x = eixoConsole.y = 0;
    eixoConsoleD.x = eixoConsoleD.y = 0;
    eixoToque.x = eixoToque.y = 0;
    arrasteCamera = 0; arrastePitch = 0;
    bloqueado = {};
    borda = Object.create(null);
  }

  /** O que está apertado agora só volta a valer depois de solto (ex.: o Ⓐ que despausou não pula). */
  function exigirSoltar() {
    var todos = ['up', 'down', 'left', 'right', 'a', 'b', 'x', 'y', 'l', 'r', 'start', 'select'];
    for (var i = 0; i < todos.length; i++) if (seguradoBruto(todos[i])) bloqueado[todos[i]] = true;
    borda = Object.create(null);
    arrasteCamera = 0; arrastePitch = 0;
  }

  /** Direção de andar, -1..1. O analógico manda; o direcional é reserva (o Console aperta os dois). */
  function movimento(saida) {
    var ax = eixoConsole.x;
    var ay = eixoConsole.y;
    if (Math.abs(ax) > 0.2 || Math.abs(ay) > 0.2) { saida.x = ax; saida.y = ay; return saida; }
    if (Math.abs(eixoToque.x) > 0.05 || Math.abs(eixoToque.y) > 0.05) { saida.x = eixoToque.x; saida.y = eixoToque.y; return saida; }
    var x = (segurado('right') ? 1 : 0) - (segurado('left') ? 1 : 0);
    var y = (segurado('down') ? 1 : 0) - (segurado('up') ? 1 : 0);
    if (x && y) { x *= 0.7071; y *= 0.7071; }
    saida.x = x; saida.y = y;
    return saida;
  }

  /** Giro da câmera neste quadro: analógico direito, Ⓛ/Ⓡ e o arrasto do dedo. */
  function camera(dt, saida) {
    var gx = eixoConsoleD.x;
    var gy = eixoConsoleD.y;
    if (Math.abs(gx) < 0.12) gx = 0;
    if (Math.abs(gy) < 0.12) gy = 0;
    var lr = (segurado('r') ? 1 : 0) - (segurado('l') ? 1 : 0);
    saida.yaw = -(gx * 2.6 + lr * 2.2) * dt - arrasteCamera;
    saida.pitch = gy * 1.6 * dt + arrastePitch;
    arrasteCamera = 0; arrastePitch = 0;
    return saida;
  }

  // ── o Console ────────────────────────────────────────────────────────────────────────────
  function doConsole(b, v) { definir('console', b, v); }
  function num(v) { var n = Number(v); return Number.isFinite(n) ? limitar(n, -1, 1) : 0; }
  function eixo(x, y) { eixoConsole.x = num(x); eixoConsole.y = num(y); }
  function eixoDireito(x, y) { eixoConsoleD.x = num(x); eixoConsoleD.y = num(y); }

  // ── o teclado (o mesmo arquivo roda no navegador) ─────────────────────────────────────────
  var TECLAS = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right', Space: 'a', Enter: 'a', KeyJ: 'a', Escape: 'b', Backspace: 'b',
    ShiftLeft: 'b', ShiftRight: 'b', KeyK: 'b', KeyC: 'x', KeyF: 'x', KeyV: 'y', KeyQ: 'l', KeyE: 'r', KeyP: 'start', KeyM: 'select',
  };
  window.addEventListener('keydown', protegido(function (ev) {
    var b = TECLAS[ev.code];
    if (!b) return;
    ev.preventDefault();
    if (!ev.repeat) definir('teclado', b, true);
  }, 'keydown'));
  window.addEventListener('keyup', protegido(function (ev) {
    var b = TECLAS[ev.code];
    if (b) definir('teclado', b, false);
  }, 'keyup'));
  window.addEventListener('blur', protegido(soltarTudo, 'blur'));

  // ── o toque: quem desenha e liga os botões é o módulo Toque (12-toque.js); aqui só chega o resultado ──
  function doToque(b, v) { definir('toque', b, v); }
  function mancheToque(x, y) { eixoToque.x = x; eixoToque.y = y; }
  function arrastar(dYaw, dPitch) { arrasteCamera += dYaw; arrastePitch += dPitch; }

  function aoApertar(fn) { ouvinte = fn; }

  return {
    console: doConsole, eixo: eixo, eixoDireito: eixoDireito, segurado: segurado,
    mover: movimento, olhar: camera, acao: acao, apertou: apertou, soltarTudo: soltarTudo, exigirSoltar: exigirSoltar, aoApertar: aoApertar, toque: doToque, mancheToque: mancheToque, arrastar: arrastar,
  };
})();
