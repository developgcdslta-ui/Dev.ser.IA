// Telas em DOM (texto nítido em qualquer densidade): título, pausa, ajuda, fim. Navegáveis só com o
// controle: ↑↓ escolhe, Ⓐ confirma, Ⓑ volta. Também aceitam toque (navegador).
// Regras do Console aplicadas aqui: confirmação em escolha sem volta (2º Ⓐ em até 2 s) e trava de
// ~500 ms depois que uma tela importante aparece (o jogador ainda está martelando o botão).
var Telas = (function () {
  var T = { atual: null, foco: 0, desde: 0, trava: 0, confirmando: -1, confirmandoAte: 0, voltar: null };
  var el = null;

  function escapar(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /**
   * def = { titulo, sub, texto: [linhas], itens: [{ rotulo, valor(), acao(), confirmar }], legenda, trava (ms), voltar() }
   */
  function mostrar(def) {
    el = el || $('tela');
    T.atual = def;
    T.foco = 0;
    T.desde = agora();
    T.trava = def.trava || 0;
    T.confirmando = -1;
    T.voltar = def.voltar || null;
    el.classList.remove('oculta');
    desenhar();
  }

  function esconder() {
    el = el || $('tela');
    T.atual = null;
    el.classList.add('oculta');
    el.innerHTML = '';
  }

  function desenhar() {
    var d = T.atual;
    if (!d) return;
    var h = '<div class="caixa">';
    if (d.titulo) h += d.grande ? '<h1>' + escapar(d.titulo) + '</h1>' : '<h2>' + escapar(d.titulo) + '</h2>';
    if (d.sub) h += '<p>' + escapar(d.sub) + '</p>';
    (d.texto || []).forEach(function (l) { h += '<p>' + escapar(l) + '</p>'; });
    if (d.itens && d.itens.length) {
      h += '<ul class="itens">';
      d.itens.forEach(function (it, i) {
        var confirmar = i === T.confirmando && agora() < T.confirmandoAte;
        var valor = it.valor ? '<span class="valor">' + escapar(it.valor()) + '</span>' : '';
        h += '<li data-i="' + i + '" class="' + (i === T.foco ? 'foco' : '') + (confirmar ? ' confirmar' : '') + '"><span>'
          + escapar(confirmar ? t('confirmar') : it.rotulo) + '</span>' + valor + '</li>';
      });
      h += '</ul>';
    }
    if (d.legenda) h += '<div class="legenda">' + escapar(d.legenda) + '</div>';
    h += '</div>';
    el.innerHTML = h;
    var lis = el.querySelectorAll('li[data-i]');
    for (var i = 0; i < lis.length; i++) {
      lis[i].addEventListener('pointerup', protegido(function (ev) {
        var idx = Number(ev.currentTarget.getAttribute('data-i'));
        if (!Number.isInteger(idx)) return;
        T.foco = idx;
        escolher();
      }, 'tela'));
    }
  }

  function travada() { return agora() - T.desde < T.trava; }

  function escolher() {
    var d = T.atual;
    if (!d || !d.itens || !d.itens.length || travada()) return;
    var it = d.itens[T.foco];
    if (it.confirmar && !(T.confirmando === T.foco && agora() < T.confirmandoAte)) {
      T.confirmando = T.foco;
      T.confirmandoAte = agora() + 2000;
      Som.menu();
      desenhar();
      setTimeout(protegido(function () { if (T.confirmando >= 0 && agora() >= T.confirmandoAte) { T.confirmando = -1; desenhar(); } }, 'tela'), 2050);
      return;
    }
    T.confirmando = -1;
    Som.confirmar();
    it.acao();
  }

  /** Devolve true se a tela consumiu o botão. */
  function botao(b) {
    var d = T.atual;
    if (!d) return false;
    if (b === 'select') return false;           // − é do jogo inteiro (som)
    if (travada()) return true;
    var n = d.itens ? d.itens.length : 0;
    if (b === 'up' && n) { T.foco = (T.foco + n - 1) % n; T.confirmando = -1; Som.menu(); desenhar(); return true; }
    if (b === 'down' && n) { T.foco = (T.foco + 1) % n; T.confirmando = -1; Som.menu(); desenhar(); return true; }
    if (b === 'a') { escolher(); return true; }
    if (b === 'b') { if (T.voltar) { Som.menu(); T.voltar(); } return true; }
    if (b === 'start') { if (d.aoMais) d.aoMais(); else if (T.voltar) T.voltar(); return true; }
    return true;
  }

  return { mostrar: mostrar, esconder: esconder, botao: botao, redesenhar: desenhar, get aberta() { return !!T.atual; } };
})();
