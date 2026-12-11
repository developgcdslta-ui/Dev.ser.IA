// Entrada: o controle do Console (PulsyGame), o teclado e o toque viram UM estado.
// - aperto (borda de subida) é entregue na hora a Entrada.aoApertar (menus respondem mesmo com o laço parado);
// - o que fica segurado (andar, correr, girar a câmera) o jogo lê a cada quadro.
var Entrada = (function () {
  var FONTES = ['console', 'teclado', 'toque'];
  var estado = { console: {}, teclado: {}, toque: {} };
  var bloqueado = {};           // botão que precisa ser SOLTO antes de valer de novo
  var eixoConsole = { x: 0, y: 0 };
  var eixoConsoleD = { x: 0, y: 0 };
  var eixoToque = { x: 0, y: 0 };
  var arrasteCamera = 0;        // giro acumulado pelo dedo (radianos), consumido por quadro
  var ouvinte = null;

  function seguradoBruto(b) { return !!(estado.console[b] || estado.teclado[b] || estado.toque[b]); }
  function segurado(b) { return !bloqueado[b] && seguradoBruto(b); }

  function definir(fonte, b, v) {
    var antes = segurado(b);
    estado[fonte][b] = v;
    if (!seguradoBruto(b)) delete bloqueado[b];
    if (v && !antes && segurado(b) && ouvinte) ouvinte(b);
  }

  /** Solta tudo (pausa, perder o foco, trocar de tela). */
  function soltarTudo() {
    for (var i = 0; i < FONTES.length; i++) estado[FONTES[i]] = {};
    eixoConsole.x = eixoConsole.y = 0;
    eixoConsoleD.x = eixoConsoleD.y = 0;
    eixoToque.x = eixoToque.y = 0;
    arrasteCamera = 0;
    bloqueado = {};
  }

  /** O que está apertado agora só volta a valer depois de solto (ex.: o Ⓐ que despausou não pula). */
  function exigirSoltar() {
    var todos = ['up', 'down', 'left', 'right', 'a', 'b', 'x', 'y', 'l', 'r', 'start', 'select'];
    for (var i = 0; i < todos.length; i++) if (seguradoBruto(todos[i])) bloqueado[todos[i]] = true;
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
    saida.pitch = gy * 1.6 * dt;
    arrasteCamera = 0;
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
    ShiftLeft: 'b', ShiftRight: 'b', KeyK: 'b', KeyC: 'x', KeyF: 'y', KeyQ: 'l', KeyE: 'r', KeyP: 'start', KeyM: 'select',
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

  // ── o toque (navegador e tela cheia do Console; na cabine o controle é o do Console) ─────────
  function ligarToque() {
    var camada = $('toque');
    var manche = $('manche');
    var bolinha = manche.firstElementChild;
    var dedoManche = null; var origem = { x: 0, y: 0 };
    var dedoCamera = null; var ultimoX = 0;
    var RAIO = 44;

    camada.addEventListener('pointerdown', protegido(function (ev) {
      if (ev.target && ev.target.getAttribute && ev.target.getAttribute('data-pulsy-button')) return;
      var esquerda = ev.clientX < window.innerWidth * 0.45;
      if (esquerda && dedoManche === null) {
        dedoManche = ev.pointerId; origem.x = ev.clientX; origem.y = ev.clientY;
        manche.style.left = ev.clientX + 'px'; manche.style.top = ev.clientY + 'px'; manche.style.display = 'block';
        bolinha.style.transform = '';
      } else if (!esquerda && dedoCamera === null) {
        dedoCamera = ev.pointerId; ultimoX = ev.clientX;
      } else return;
      try { camada.setPointerCapture(ev.pointerId); } catch (e) { /* sem captura: segue */ }
      ev.preventDefault();
    }, 'toque'));
    camada.addEventListener('pointermove', protegido(function (ev) {
      if (ev.pointerId === dedoManche) {
        var dx = ev.clientX - origem.x; var dy = ev.clientY - origem.y;
        var d = Math.hypot(dx, dy);
        if (d > RAIO) { dx *= RAIO / d; dy *= RAIO / d; }
        eixoToque.x = dx / RAIO; eixoToque.y = dy / RAIO;
        bolinha.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      } else if (ev.pointerId === dedoCamera) {
        arrasteCamera += (ev.clientX - ultimoX) * 0.008;
        ultimoX = ev.clientX;
      }
    }, 'toque'));
    function soltar(ev) {
      if (ev.pointerId === dedoManche) { dedoManche = null; eixoToque.x = eixoToque.y = 0; manche.style.display = 'none'; }
      if (ev.pointerId === dedoCamera) dedoCamera = null;
    }
    camada.addEventListener('pointerup', protegido(soltar, 'toque'));
    camada.addEventListener('pointercancel', protegido(soltar, 'toque'));

    var botoes = camada.querySelectorAll('[data-pulsy-button]');
    for (var i = 0; i < botoes.length; i++) {
      (function (el) {
        var b = el.getAttribute('data-pulsy-button');
        el.addEventListener('pointerdown', protegido(function (ev) { ev.preventDefault(); ev.stopPropagation(); definir('toque', b, true); }, 'botao'));
        var solta = protegido(function () { definir('toque', b, false); }, 'botao');
        el.addEventListener('pointerup', solta);
        el.addEventListener('pointercancel', solta);
        el.addEventListener('pointerleave', solta);
      })(botoes[i]);
    }
  }

  function aoApertar(fn) { ouvinte = fn; }

  return {
    console: doConsole, eixo: eixo, eixoDireito: eixoDireito, segurado: segurado, movimento: movimento,
    camera: camera, soltarTudo: soltarTudo, exigirSoltar: exigirSoltar, aoApertar: aoApertar, ligarToque: ligarToque,
  };
})();
