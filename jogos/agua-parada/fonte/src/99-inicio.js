// O contrato com o Console. Definido aqui, ainda no script síncrono, antes de qualquer carregamento:
// a ponte do Console só chama depois que a página terminou de rodar este script.
var SEM_DECK = { enabled: false, unlocked: [], current: '' }; // um objeto só: o Console consulta sempre
window.PulsyGame = {
  onButton: protegido(function (botao, apertado) { Entrada.console(String(botao), !!apertado); }, 'onButton'),
  onAxis: protegido(function (x, y) { Entrada.eixo(x, y); }, 'onAxis'),
  onAxisRight: protegido(function (x, y) { Entrada.eixoDireito(x, y); }, 'onAxisRight'), // câmera
  onPause: protegido(function (pausado) { Jogo.pausaExterna(pausado); }, 'onPause'),
  onScreen: protegido(function (modo) { Jogo.mudouTela(modo); }, 'onScreen'),          // 'cabin' | 'full' (já aplicado)
  saveSession: function () {
    try { return Jogo.salvarSessao(); } catch (e) { return { exact: false, summary: 'Ponto seguro' }; }
  },
  resumeSession: function () {
    try { return Jogo.retomarSessao(); } catch (e) { return false; }
  },
  newSession: protegido(function () { Jogo.novaSessao(); }, 'newSession'),
  // Deck de armas nativo: só aparece na cabine, onde este jogo não é jogado. A troca é nos botões do jogo.
  getWeaponControls: function () { return SEM_DECK; },
  selectWeapon: function () { return false; },
};

Entrada.aoApertar(protegido(Jogo.aoBotao, 'botao'));
Toque.ligar(); // os botões do jogo aparecem com a partida (veja Jogo.mostrarHud)

// Aparelho em pé: o aviso "vire" (casca.html, #deite) cobre a partida, e o jogo espera pausado por trás dele.
// Na cabine não: lá a porta "Toque para jogar" tem de continuar à mão, e a tela cheia já deita o aparelho.
var EM_PE = window.matchMedia ? window.matchMedia('(max-aspect-ratio: 3/4)') : null;
var olharTela = protegido(function () { Jogo.pausaDaAba(document.visibilityState === 'hidden' || !!(EM_PE && EM_PE.matches && document.body.classList.contains('com-toque'))); }, 'visibilidade');
document.addEventListener('visibilitychange', olharTela);
if (EM_PE) { if (EM_PE.addEventListener) EM_PE.addEventListener('change', olharTela); else if (EM_PE.addListener) EM_PE.addListener(olharTela); }
window.addEventListener('pagehide', protegido(function () { Jogo.gravarAoSair(); }, 'pagehide'));

// Diagnóstico (só leitura) para quem desenvolve: no console do navegador, __aguaParada.info().
window.__aguaParada = {
  estado: function () { return Jogo.estado; },
  info: function () { return Jogo.info(); },
};
if (window.__PULSY_TEST__) window.__aguaParada.teste = Jogo.teste;

Jogo.iniciar();
