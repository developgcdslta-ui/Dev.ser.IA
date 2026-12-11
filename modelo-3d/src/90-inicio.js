// O contrato com o Console. Definido aqui, ainda no script síncrono, antes de qualquer carregamento:
// a ponte do Console só chama depois que a página terminou de rodar este script.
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
};

Entrada.aoApertar(protegido(Jogo.aoBotao, 'botao'));
Entrada.ligarToque(); // no Console, só aparece na tela cheia (veja Jogo.aplicarToque)

document.addEventListener('visibilitychange', protegido(function () { Jogo.pausaDaAba(document.visibilityState === 'hidden'); }, 'visibilidade'));
window.addEventListener('pagehide', protegido(function () { Jogo.gravarAoSair(); }, 'pagehide'));

// Diagnóstico (só leitura) para quem desenvolve: no console do navegador, __modelo3d.info().
window.__modelo3d = {
  estado: function () { return Jogo.estado; },
  info: function () { return Palco.info(); },
};
if (window.__PULSY_TEST__) window.__modelo3d.teste = Jogo.teste;

Jogo.iniciar();
