// Toque: os botões de toque do PRÓPRIO jogo (navegador e tela cheia do Console; na cabine o controle é
// o do Console e esta camada fica escondida). Manche flutuante na metade esquerda, arrastar na direita
// para olhar, e um conjunto de botões por modo do jogador (a pé, veículo, construção).
// Cada botão leva o data-pulsy-button do botão do Console a que equivale; os de ação própria (data-acao)
// disparam a ação na hora, sem esperar o "soltar" do toque curto.
var Toque = (function () {
  // Botões à mostra por modo: a chave é a ação do botão (data-acao) ou, sem ela, o botão lógico.
  // A pé segue o plano 40 §2.1. Veículo e construção ainda são provisórios (botões lógicos).
  var CONJUNTOS = {
    ape: { a: 'Atirar', mirar: 'Mirar', recarregar: 'Recarregar', agachar: 'Agachar', pular: 'Pular', interagir: 'Interagir',
      'trocar-arma': 'Trocar de arma', camera: 'Câmera', mochila: 'Mochila', start: 'Pausar' },
    veiculo: { a: 'Acelerar', agachar: 'Frear', camera: 'Câmera', start: 'Pausar' },
    construcao: { a: 'Colocar', camera: 'Câmera', start: 'Pausar' },
  };
  var modo = 'ape';
  function chave(el) { return el.getAttribute('data-acao') || el.getAttribute('data-pulsy-button'); }

  /** Mostra só os botões do conjunto do modo e atualiza o nome de cada um. */
  function trocar(novo) {
    var conjunto = CONJUNTOS[novo];
    if (!conjunto) return;
    modo = novo;
    var botoes = $('toque').querySelectorAll('.botao');
    for (var i = 0; i < botoes.length; i++) {
      var nome = conjunto[chave(botoes[i])];
      botoes[i].style.display = nome ? '' : 'none';
      if (nome) botoes[i].setAttribute('aria-label', nome);
    }
  }
  /** Ação contextual: com rótulo o botão aparece; sem alvo ('' ou nada) ele não existe e a área volta a ser de olhar. */
  function contexto(rotulo) {
    var el = $('toque').querySelector('.botao.x');
    el.hidden = !rotulo;
    if (rotulo) { el.textContent = rotulo; el.setAttribute('aria-label', rotulo); }
  }
  Eventos.ouvir('modo', function (a, b, c, novo) { trocar(novo); });

  function ligar() {
    var camada = $('toque');
    var manche = $('manche');
    var bolinha = manche.firstElementChild;
    var dedoManche = null; var origem = { x: 0, y: 0 };
    var dedoCamera = null; var ultimoX = 0; var ultimoY = 0;
    var k = 1;                       // escala do desenho: altura / 411, entre 0,85 e 1,3
    var foraDesde = 0; var correndo = false;
    function medir() { k = limitar(window.innerHeight / 411, 0.85, 1.3); camada.style.setProperty('--k', String(k)); }
    window.addEventListener('resize', protegido(medir, 'toque'));
    medir();
    function soltarManche() {
      dedoManche = null; foraDesde = 0;
      Entrada.mancheToque(0, 0); manche.style.display = 'none';
      if (correndo) { correndo = false; Entrada.acaoDireta('correr', false); manche.classList.remove('correndo'); }
    }

    camada.addEventListener('pointerdown', protegido(function (ev) {
      if (ev.target && ev.target.classList && ev.target.classList.contains('botao')) return;
      // Dedo: manche flutuante na zona da esquerda (45% da largura, abaixo de y 150), olhar no resto.
      // Mouse (navegador): arrastar sempre olha.
      var esquerda = ev.pointerType !== 'mouse' && ev.clientX < window.innerWidth * 0.45 && ev.clientY > 150 * k;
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
        // Curso de 52 px, zona morta de 6 px; passar de 84 px por 150 ms liga correr até soltar o manche.
        var dx = ev.clientX - origem.x; var dy = ev.clientY - origem.y;
        var d = Math.hypot(dx, dy);
        var curso = 52 * k; var morta = 6 * k;
        if (d > 84 * k) {
          if (!foraDesde) foraDesde = ev.timeStamp || 1;
          else if (!correndo && ev.timeStamp - foraDesde >= 150) { correndo = true; Entrada.acaoDireta('correr', true); manche.classList.add('correndo'); }
        } else if (!correndo) foraDesde = 0;
        if (d > curso) { dx *= curso / d; dy *= curso / d; d = curso; }
        var f = d > morta ? (d - morta) / (curso - morta) / d : 0;
        Entrada.mancheToque(dx * f, dy * f);
        bolinha.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      } else if (ev.pointerId === dedoCamera) {
        Entrada.arrastar((ev.clientX - ultimoX) * 0.008, (ev.clientY - ultimoY) * 0.006);
        ultimoX = ev.clientX; ultimoY = ev.clientY;
      }
    }, 'toque'));
    function soltar(ev) {
      if (ev.pointerId === dedoManche) soltarManche();
      if (ev.pointerId === dedoCamera) dedoCamera = null;
    }
    camada.addEventListener('pointerup', protegido(soltar, 'toque'));
    camada.addEventListener('pointercancel', protegido(soltar, 'toque'));
    window.addEventListener('blur', protegido(function () { if (dedoManche !== null) soltarManche(); dedoCamera = null; }, 'toque'));

    // Cada dedo fica com o botão em que nasceu até levantar (captura): não escorrega para o vizinho.
    // Botão com data-acao dispara a ação na hora; os outros apertam o botão lógico do Console.
    var botoes = camada.querySelectorAll('.botao');
    for (var i = 0; i < botoes.length; i++) {
      (function (el) {
        var b = el.getAttribute('data-pulsy-button');
        var acao = el.getAttribute('data-acao');
        function definir(v) {
          // fora do conjunto a pé, o botão com ação própria vale o botão lógico (conjuntos provisórios)
          if (acao && modo === 'ape') Entrada.acaoDireta(acao, v); else if (b) Entrada.toque(b, v); else if (acao) Entrada.acaoDireta(acao, v);
          el.classList.toggle('apertado', v);
          if (v && acao === 'mirar') el.classList.toggle('aceso', Entrada.acao('mirar'));
        }
        el.addEventListener('pointerdown', protegido(function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          try { el.setPointerCapture(ev.pointerId); } catch (e) { /* sem captura: segue */ }
          definir(true);
        }, 'botao'));
        var solta = protegido(function (ev) { ev.stopPropagation(); definir(false); }, 'botao');
        el.addEventListener('pointerup', solta);
        el.addEventListener('pointercancel', solta);
      })(botoes[i]);
    }
    trocar(modo);
  }

  return { ligar: ligar, trocar: trocar, contexto: contexto, get modo() { return modo; } };
})();
