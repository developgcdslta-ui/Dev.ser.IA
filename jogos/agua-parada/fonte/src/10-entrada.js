// Entrada: o controle do Console (PulsyGame), o teclado/mouse e o toque viram UM estado, e o jogo
// lê AÇÕES ('pular', 'correr', 'camera'...), nunca botões. Um botão pode ter duas ações (toque curto e
// segurar): quem decide é este módulo. Dois modos de controle:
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
  var arrasteCamera = 0;        // giro acumulado pelo dedo (radianos), consumido por quadro
  var arrastePitch = 0;
  var arrasteMouse = 0;         // o do mouse vem separado: a ajuda de mira não vale para ele
  var arrasteMousePitch = 0;
  var fonteOlhar = 'toque';     // de onde veio o último olhar: 'toque' | 'console' | 'mouse'
  var ouvinte = null;
  // Ações por modo do jogador: ação → [botão lógico, tipo, segundos]. Tipos:
  //   'direta'  vale enquanto o botão está apertado (borda ao apertar);
  //   'alterna' cada aperto liga ou desliga (mirar);
  //   'toque'   dispara AO SOLTAR antes de TOQUE s;
  //   'segurar' dispara depois de N s apertado e vale enquanto continuar apertado.
  // Plano 40-controles-e-telas.md §0, §1.1, §1.3 e §1.4.
  var TOQUE = 0.3;
  var ACOES = {
    ape: {
      atirar: ['a', 'direta'], mirar: ['l', 'alterna'],
      agachar: ['b', 'toque'], correr: ['b', 'segurar', 0.3],
      interagir: ['x', 'toque'], recarregar: ['x', 'segurar', 0.4],
      pular: ['y', 'toque'], camera: ['y', 'segurar', 0.5],
      'trocar-arma': ['r', 'toque'], 'arma-anterior': ['r', 'segurar', 0.4],
      pausa: ['start', 'direta'], mochila: ['select', 'direta'],
    },
    // No volante o Ⓡ é freio de mão; na bicicleta, pedalar forte (quem decide é 64-veiculos).
    veiculo: {
      acelerar: ['a', 'direta'], frear: ['b', 'direta'], sair: ['x', 'direta'], buzina: ['y', 'toque'], camera: ['y', 'segurar', 0.5],
      'olhar-tras': ['l', 'direta'], 'freio-de-mao': ['r', 'direta'], pausa: ['start', 'direta'], mochila: ['select', 'direta'],
    },
    // Construindo não há `atirar`: o Ⓐ é `colocar`, e a arma nunca fica sabendo. `interagir` (porta e escada da base) vem só pelo botão de toque e pela tecla F.
    construcao: {
      colocar: ['a', 'direta'], girar: ['x', 'direta'], ferramenta: ['y', 'toque'], camera: ['y', 'segurar', 0.5], 'peca-anterior': ['l', 'direta'], 'peca-proxima': ['r', 'direta'],
      'sair-obra': ['b', 'direta'], catalogo: ['select', 'direta'], pausa: ['start', 'direta'],
    },
  };
  // Por modo, os botões de duas funções: { b, toque, segurar, limite } (montado uma vez, sem alocar por quadro).
  var DUPLOS = {};
  (function () {
    for (var m in ACOES) {
      var lista = []; var porBotao = {};
      for (var nome in ACOES[m]) {
        var d = ACOES[m][nome];
        if (d[1] !== 'toque' && d[1] !== 'segurar') continue;
        var e = porBotao[d[0]];
        if (!e) { e = porBotao[d[0]] = { b: d[0], toque: '', segurar: '', limite: 1e9 }; lista.push(e); }
        if (d[1] === 'toque') e.toque = nome; else { e.segurar = nome; e.limite = d[2]; }
      }
      DUPLOS[m] = lista;
    }
  })();
  var modo = 'ape';
  var relogio = 0;                 // segundos de JOGO (anda em tique): pausado, nada vira "segurar"
  var desde = Object.create(null); // botão de duas funções → relógio em que foi apertado
  var virou = Object.create(null); // botão → já passou do limite e virou "segurar"
  var ligada = Object.create(null); // ação 'alterna' ligada
  var presa = Object.create(null); // ação 'alterna' ligada só enquanto um botão estiver apertado (mouse direito)
  var direta = Object.create(null); // ação apertada sem botão lógico (tecla própria, botão de toque próprio)
  var borda = Object.create(null); // ação → apertou desde a última leitura
  function limparAcoes() {
    borda = Object.create(null); desde = Object.create(null); virou = Object.create(null);
    ligada = Object.create(null); direta = Object.create(null); presa = Object.create(null);
  }
  Eventos.ouvir('modo', function (a, b, c, novo) { if (ACOES[novo]) { modo = novo; limparAcoes(); } });

  // No veículo, W e S são os pedais. Só o teclado: no Console o direcional vem junto com o analógico, que é o volante.
  function pedal(nome) { return modo === 'veiculo' && ((nome === 'acelerar' && estado.teclado.up) || (nome === 'frear' && estado.teclado.down)); }
  /** A ação vale agora? (direta: botão apertado; segurar: passou do limite; alterna: ligada) */
  function acao(nome) {
    var d = ACOES[modo][nome];
    if (pedal(nome)) return true;
    if (direta[nome] && !(d && d[1] === 'alterna')) return true; // na que alterna, manda o ligado, não o dedo
    if (!d) return false;
    if (d[1] === 'alterna') return !!ligada[nome] || !!presa[nome];
    if (d[1] === 'toque') return false;
    if (d[1] === 'segurar') return !!virou[d[0]] && segurado(d[0]);
    return segurado(d[0]);
  }
  /** A ação foi disparada desde a última pergunta? (borda: consumida ao ler) */
  function apertou(nome) { if (borda[nome]) { borda[nome] = false; return true; } return false; }
  function disparar(nome) {
    var d = ACOES[modo][nome];
    if (d && d[1] === 'alterna') ligada[nome] = !ligada[nome];
    borda[nome] = true;
  }
  function marcarBorda(b) {
    var mapa = ACOES[modo];
    for (var nome in mapa) {
      var d = mapa[nome];
      if (d[0] !== b) continue;
      if (d[1] === 'direta' || d[1] === 'alterna') disparar(nome);
      else { desde[b] = relogio; virou[b] = false; }
    }
  }
  /** O botão foi solto: se era de duas funções e não chegou a virar "segurar", é um toque curto. */
  function aoSoltar(b) {
    if (desde[b] === undefined) return;
    var lista = DUPLOS[modo];
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].b === b && !virou[b] && lista[i].toque && relogio - desde[b] < TOQUE) borda[lista[i].toque] = true;
    }
    delete desde[b]; virou[b] = false;
  }
  /** Anda o relógio do jogo e vira "segurar" o que passou do limite. Chamado uma vez por passo. */
  function tique(dt) {
    relogio += dt;
    var lista = DUPLOS[modo];
    for (var i = 0; i < lista.length; i++) {
      var e = lista[i];
      if (desde[e.b] === undefined || virou[e.b] || !segurado(e.b)) continue;
      if (relogio - desde[e.b] >= e.limite) { virou[e.b] = true; if (e.segurar) borda[e.segurar] = true; }
    }
  }
  /** Ação apertada direto, sem botão lógico (tecla própria ou botão de toque próprio). */
  function acaoDireta(nome, v) {
    if (v && !direta[nome]) disparar(nome);
    direta[nome] = !!v;
  }

  /** Liga uma ação que alterna só enquanto `v` (botão direito do mouse, ou "Mirar: segurar" nas opções). */
  function prender(nome, v) { if (v && !presa[nome]) borda[nome] = true; presa[nome] = !!v; if (!v) ligada[nome] = false; }
  /** O jogo desliga uma ação (correr, pular e usar saem da mira; mirar sai da corrida). */
  function desligar(nome) { ligada[nome] = false; presa[nome] = false; direta[nome] = false; }

  function seguradoBruto(b) { return !!(estado.console[b] || estado.teclado[b] || estado.toque[b]); }
  function segurado(b) { return !bloqueado[b] && seguradoBruto(b); }

  function definir(fonte, b, v) {
    var antes = segurado(b);
    estado[fonte][b] = v;
    if (antes && !seguradoBruto(b)) aoSoltar(b);
    if (!seguradoBruto(b)) delete bloqueado[b];
    if (v && !antes && segurado(b)) { marcarBorda(b); if (ouvinte) ouvinte(b); }
  }

  /** Solta tudo (pausa, perder o foco, trocar de tela). */
  function soltarTudo() {
    for (var i = 0; i < FONTES.length; i++) estado[FONTES[i]] = {};
    eixoConsole.x = eixoConsole.y = 0;
    eixoConsoleD.x = eixoConsoleD.y = 0;
    eixoToque.x = eixoToque.y = 0;
    arrasteCamera = 0; arrastePitch = 0; arrasteMouse = 0; arrasteMousePitch = 0; giroCheio = 0;
    bloqueado = {}; olhando = false;
    limparAcoes();
  }

  /** O que está apertado agora só volta a valer depois de solto (ex.: o Ⓐ que despausou não pula). */
  function exigirSoltar() {
    var todos = ['up', 'down', 'left', 'right', 'a', 'b', 'x', 'y', 'l', 'r', 'start', 'select'];
    for (var i = 0; i < todos.length; i++) if (seguradoBruto(todos[i])) bloqueado[todos[i]] = true;
    borda = Object.create(null); desde = Object.create(null); virou = Object.create(null); direta = Object.create(null);
    presa = Object.create(null);
    arrasteCamera = 0; arrastePitch = 0; arrasteMouse = 0; arrasteMousePitch = 0; giroCheio = 0;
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

  /**
   * Volante, -1 (esquerda) a 1 (direita). O manche e o analógico valem só no eixo X, com o meio mais fino que as
   * pontas; tecla e direcional são tudo ou nada, e quem amacia é o veículo. `m` = o que `mover` acabou de devolver.
   */
  function volante(m) {
    if (Math.abs(eixoToque.x) > 0.02) return eixoToque.x;
    var x = eixoConsole.x;
    if (Math.abs(x) > 0.08) { var u = (Math.abs(x) - 0.08) / 0.92; return (x < 0 ? -1 : 1) * Math.pow(u, 1.4); }
    return Math.abs(eixoConsole.y) > 0.2 ? 0 : (segurado('right') ? 1 : 0) - (segurado('left') ? 1 : 0);
  }

  // ── olhar ────────────────────────────────────────────────────────────────────────────────
  // Curva e números: plano 40 §7. Analógico: |v|^1,8 com 150°/s de yaw e 90°/s de pitch; encostado no
  // fim por 0,35 s, cresce até 1,6 vez (virar para trás sem perder a mira fina).
  var YAW_MAX = 2.618, PITCH_MAX = 1.571, MORTA = 0.12;
  var ganho = 1, ganhoMira = 1 / 1.2, sinalY = 1;   // escala de 1 a 10: cada ponto vale 1,2 vez
  var fator = 1, freio = 1, giroCheio = 0;
  /**
   * Preferências do jogador (campos do plano 40 §9; o que faltar fica no padrão): sens, sensMira,
   * inverterY, mao, manche, atirar2, mirarModo, ima. Pode ser chamada a qualquer hora, inclusive na pausa.
   */
  function configurar(p) {
    p = p || {};
    var olhar = Number.isFinite(p.sens) ? limitar(p.sens, 1, 10) : 5;
    ganho = Math.pow(1.2, olhar - 5);
    ganhoMira = Math.pow(1.2, (Number.isFinite(p.sensMira) ? limitar(p.sensMira, 1, 10) : olhar - 1) - 5); // sem campo próprio: um ponto abaixo do olhar
    sinalY = p.inverterY === true ? -1 : 1;
    if (typeof Toque !== 'undefined') Toque.configurar(p);
    if (typeof Jogador !== 'undefined') Jogador.ajudaDeMira(p.ima);
  }
  /** O Jogador diz a cada passo como o olhar rende: mirando?, quanto o zoom fechou (0..1) e o freio sobre um alvo. */
  function ajustarOlhar(mirando, zoom, freioDoAlvo) { fator = (mirando ? ganhoMira : ganho) * zoom; freio = freioDoAlvo; }

  /** Giro da câmera neste quadro: dedo, mouse e analógico direito. Também anda o relógio dos botões. */
  function camera(dt, saida) {
    tique(dt);
    var gx = eixoConsoleD.x, gy = eixoConsoleD.y, m = Math.sqrt(gx * gx + gy * gy), f = fator * freio;
    saida.yaw = 0; saida.pitch = 0;
    if (m > MORTA) {
      fonteOlhar = 'console';
      var v = Math.min(1, (m - MORTA) / (1 - MORTA));
      giroCheio = v > 0.88 ? giroCheio + dt : 0;
      var c = Math.pow(v, 1.8) / m * (1 + 0.6 * limitar((giroCheio - 0.35) / 0.3, 0, 1)) * dt * f;
      saida.yaw = -gx * c * YAW_MAX; saida.pitch = gy * c * PITCH_MAX * sinalY;
    } else giroCheio = 0;
    saida.yaw -= arrasteCamera * f + arrasteMouse * fator;
    saida.pitch += (arrastePitch * f + arrasteMousePitch * fator) * sinalY;
    arrasteCamera = 0; arrastePitch = 0; arrasteMouse = 0; arrasteMousePitch = 0;
    return saida;
  }

  // ── o Console ────────────────────────────────────────────────────────────────────────────
  // Guarda do losango: Ⓧ e Ⓑ que chegam com o Ⓐ ainda apertado são o polegar escorregando.
  function doConsole(b, v) {
    if (v && (b === 'x' || (b === 'b' && modo !== 'veiculo')) && estado.console.a) return;   // dirigindo, Ⓐ e Ⓑ juntos é frear acelerando
    definir('console', b, v);
  }
  function num(v) { var n = Number(v); return Number.isFinite(n) ? limitar(n, -1, 1) : 0; }
  function eixo(x, y) { eixoConsole.x = num(x); eixoConsole.y = num(y); }
  function eixoDireito(x, y) { eixoConsoleD.x = num(x); eixoConsoleD.y = num(y); }

  // ── o teclado (o mesmo arquivo roda no navegador) ─────────────────────────────────────────
  // Navegação e menus apertam o botão lógico; as ações do jogo têm tecla própria (plano §1.1).
  var TECLAS = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right', Enter: 'a', KeyJ: 'a', Backspace: 'b', KeyP: 'start', KeyM: 'select',
  };
  // tecla → [ação, botão que ela vale nos menus ('' = nenhum)]
  var TECLAS_ACAO = {
    Space: ['pular', 'a'], KeyV: ['camera', ''], KeyC: ['agachar', ''], ControlLeft: ['agachar', ''],
    ShiftLeft: ['correr', ''], ShiftRight: ['correr', ''], KeyE: ['interagir', ''], KeyF: ['interagir', ''],
    KeyR: ['recarregar', ''], KeyQ: ['trocar-arma', ''], Tab: ['mochila', ''], KeyI: ['mochila', ''],
    Digit1: ['atalho-1', ''], Digit2: ['atalho-2', ''], Digit3: ['atalho-3', ''], Digit4: ['atalho-4', ''],
  };
  // No veículo a mesma tecla faz outra coisa (plano 40 §1.3): E sai, H buzina, Espaço é freio de mão, B olha para trás.
  var TECLAS_VEICULO = {
    KeyE: ['sair', ''], KeyF: ['sair', ''], KeyH: ['buzina', ''], Space: ['freio-de-mao', 'a'], ShiftLeft: ['forte', ''], ShiftRight: ['forte', ''], KeyB: ['olhar-tras', ''],
    KeyV: ['camera', ''], KeyC: ['camera', ''], Tab: ['mochila', ''], KeyI: ['mochila', ''],
  };
  // Construindo (plano 40 §1.4): R gira, T troca a ferramenta, Q e E passam as peças, Tab abre o catálogo, Backspace sai.
  var TECLAS_OBRA = {
    Space: ['colocar', 'a'], KeyR: ['girar', ''], KeyT: ['ferramenta', ''], KeyV: ['camera', ''], KeyQ: ['peca-anterior', ''], KeyE: ['peca-proxima', ''], KeyF: ['interagir', ''],
    Tab: ['catalogo', ''], KeyI: ['catalogo', ''],
  };
  function teclaDeAcao(codigo) { if (modo === 'construcao') return TECLAS_OBRA[codigo] || (TECLAS_ACAO[codigo] ? ['', ''] : undefined); return modo === 'veiculo' ? TECLAS_VEICULO[codigo] || (TECLAS_ACAO[codigo] ? ['', ''] : undefined) : TECLAS_ACAO[codigo]; }
  window.addEventListener('keydown', protegido(function (ev) {
    var b = TECLAS[ev.code];
    var t = teclaDeAcao(ev.code);
    // Esc: volta nos menus (Ⓑ) e pausa no jogo (⊕).
    if (ev.code === 'Escape') b = Telas.aberta ? 'b' : 'start';
    if (!b && !t) return;
    ev.preventDefault();
    if (ev.repeat) return;
    if (b) definir('teclado', b, true);
    else { if (t[0]) acaoDireta(t[0], true); if (t[1] && ouvinte) ouvinte(t[1]); }
  }, 'keydown'));
  window.addEventListener('keyup', protegido(function (ev) {
    if (ev.code === 'Escape') { definir('teclado', 'b', false); definir('teclado', 'start', false); return; }
    var b = TECLAS[ev.code];
    var t = teclaDeAcao(ev.code);
    if (b) definir('teclado', b, false);
    else if (t && t[0]) acaoDireta(t[0], false);
  }, 'keyup'));
  window.addEventListener('blur', protegido(soltarTudo, 'blur'));

  // ── o toque: quem desenha e liga os botões é o módulo Toque (12-toque.js); aqui só chega o resultado ──
  function doToque(b, v) { definir('toque', b, v); }
  function mancheToque(x, y) { eixoToque.x = x; eixoToque.y = y; }
  function arrastar(dYaw, dPitch) { arrasteCamera += dYaw; arrastePitch += dPitch; fonteOlhar = 'toque'; }
  function arrastarMouse(dYaw, dPitch) { arrasteMouse += dYaw; arrasteMousePitch += dPitch; fonteOlhar = 'mouse'; }
  var olhando = false;            // há um dedo parado na área de olhar (a câmera do veículo não volta ao centro)
  function segurarOlhar(v) { olhando = !!v; }
  function pausar() { if (ouvinte) ouvinte('start'); }

  function aoApertar(fn) { ouvinte = fn; }

  return {
    console: doConsole, eixo: eixo, eixoDireito: eixoDireito, segurado: segurado,
    segurarOlhar: segurarOlhar, get olhando() { return olhando; },
    mover: movimento, volante: volante, olhar: camera, acao: acao, apertou: apertou, soltarTudo: soltarTudo, exigirSoltar: exigirSoltar, aoApertar: aoApertar, toque: doToque, mancheToque: mancheToque, arrastar: arrastar, acaoDireta: acaoDireta, tique: tique,
    arrastarMouse: arrastarMouse, prender: prender, desligar: desligar, pausar: pausar,
    configurar: configurar, ajustarOlhar: ajustarOlhar, get fonteOlhar() { return fonteOlhar; },
  };
})();
