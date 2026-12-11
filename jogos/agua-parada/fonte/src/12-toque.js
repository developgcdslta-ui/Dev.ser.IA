// Toque: os botões de toque do PRÓPRIO jogo (navegador e tela cheia do Console; na cabine o controle é
// o do Console e esta camada fica escondida). Manche flutuante na metade esquerda, arrastar na direita
// para olhar, e um conjunto de botões por modo do jogador (a pé, veículo, construção).
// Cada botão aperta o mesmo botão lógico do Console: a Entrada traduz em ação.
var Toque = (function () {
  // Botões à mostra e o que cada um faz, por modo. Etapa 1: só a pé tem conjunto próprio.
  var CONJUNTOS = {
    ape: { a: 'Pular', b: 'Correr', y: 'Câmera', start: 'Pausar' },
    veiculo: { a: 'Acelerar', b: 'Frear', y: 'Câmera', start: 'Pausar' },
    construcao: { a: 'Colocar', y: 'Câmera', start: 'Pausar' },
  };
  var modo = 'ape';

  /** Mostra só os botões do conjunto do modo e atualiza o nome de cada um. */
  function trocar(novo) {
    var conjunto = CONJUNTOS[novo];
    if (!conjunto) return;
    modo = novo;
    var botoes = $('toque').querySelectorAll('[data-pulsy-button]');
    for (var i = 0; i < botoes.length; i++) {
      var nome = conjunto[botoes[i].getAttribute('data-pulsy-button')];
      botoes[i].style.display = nome ? '' : 'none';
      if (nome) botoes[i].setAttribute('aria-label', nome);
    }
  }
  Eventos.ouvir('modo', function (a, b, c, novo) { trocar(novo); });

  function ligar() {
    var camada = $('toque');
    var manche = $('manche');
    var bolinha = manche.firstElementChild;
    var dedoManche = null; var origem = { x: 0, y: 0 };
    var dedoCamera = null; var ultimoX = 0; var ultimoY = 0;
    var RAIO = 44;

    camada.addEventListener('pointerdown', protegido(function (ev) {
      if (ev.target && ev.target.getAttribute && ev.target.getAttribute('data-pulsy-button')) return;
      // Dedo: manche flutuante na metade esquerda, olhar na direita. Mouse (navegador): arrastar sempre olha.
      var esquerda = ev.pointerType !== 'mouse' && ev.clientX < window.innerWidth * 0.5;
      if (esquerda && dedoManche === null) {
        dedoManche = ev.pointerId; origem.x = ev.clientX; origem.y = ev.clientY;
        manche.style.left = ev.clientX + 'px'; manche.style.top = ev.clientY + 'px'; manche.style.display = 'block';
        bolinha.style.transform = '';
      } else if (!esquerda && dedoCamera === null) {
        dedoCamera = ev.pointerId; ultimoX = ev.clientX; ultimoY = ev.clientY;
      } else return;
      try { camada.setPointerCapture(ev.pointerId); } catch (e) { /* sem captura: segue */ }
      ev.preventDefault();
    }, 'toque'));
    camada.addEventListener('pointermove', protegido(function (ev) {
      if (ev.pointerId === dedoManche) {
        var dx = ev.clientX - origem.x; var dy = ev.clientY - origem.y;
        var d = Math.hypot(dx, dy);
        if (d > RAIO) { dx *= RAIO / d; dy *= RAIO / d; }
        Entrada.mancheToque(dx / RAIO, dy / RAIO);
        bolinha.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      } else if (ev.pointerId === dedoCamera) {
        Entrada.arrastar((ev.clientX - ultimoX) * 0.008, (ev.clientY - ultimoY) * 0.006);
        ultimoX = ev.clientX; ultimoY = ev.clientY;
      }
    }, 'toque'));
    function soltar(ev) {
      if (ev.pointerId === dedoManche) { dedoManche = null; Entrada.mancheToque(0, 0); manche.style.display = 'none'; }
      if (ev.pointerId === dedoCamera) dedoCamera = null;
    }
    camada.addEventListener('pointerup', protegido(soltar, 'toque'));
    camada.addEventListener('pointercancel', protegido(soltar, 'toque'));

    var botoes = camada.querySelectorAll('[data-pulsy-button]');
    for (var i = 0; i < botoes.length; i++) {
      (function (el) {
        var b = el.getAttribute('data-pulsy-button');
        el.addEventListener('pointerdown', protegido(function (ev) { ev.preventDefault(); ev.stopPropagation(); Entrada.toque(b, true); }, 'botao'));
        var solta = protegido(function () { Entrada.toque(b, false); }, 'botao');
        el.addEventListener('pointerup', solta);
        el.addEventListener('pointercancel', solta);
        el.addEventListener('pointerleave', solta);
      })(botoes[i]);
    }
    trocar(modo);
  }

  return { ligar: ligar, trocar: trocar, get modo() { return modo; } };
})();
