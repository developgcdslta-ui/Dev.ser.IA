// Telas em DOM (texto nítido em qualquer densidade): porta, título, pausa, opções, ajuda, morte. O caminho
// principal é o toque (alvos de 44 px ou mais); teclado e controle físico também navegam: ↑↓ escolhe,
// ←→ muda, A confirma, B volta. Quatro aparências do mesmo mundo: 'porta' e 'titulo' (letreiro na linha
// d'água), 'papel' (aviso de quarentena da CMC) e 'morte' (a água sobe).
// Regras do Console aplicadas aqui: confirmação em escolha sem volta (2º toque em até 2 s) e trava de
// ~500 ms depois que uma tela importante aparece (o jogador ainda está martelando o botão).
var Telas = (function () {
  var T = { atual: null, foco: 0, desde: 0, trava: 0, confirmando: -1, confirmandoAte: 0, voltar: null };
  var el = null, repetir = 0;

  function escapar(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function icone(nome, classe) { return '<svg class="ic ' + (classe || '') + '" aria-hidden="true"><use href="#i-' + nome + '"/></svg>'; }

  // Letreiro do título: as letras afundam na linha d'água. `textLength` fixa a largura em qualquer fonte.
  var LETRAS = '<text x="4" y="86" textLength="632" lengthAdjust="spacingAndGlyphs">ÁGUA PARADA</text>';
  var ONDA = 'M0 60 q20 -5 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0';
  var LETREIRO = '<svg class="letreiro" viewBox="0 0 640 122" role="img" aria-label="Água Parada"><defs>'
    + '<clipPath id="acima"><path d="' + ONDA + ' V-20 H0 Z"/></clipPath><clipPath id="abaixo"><path d="' + ONDA + ' V122 H0 Z"/></clipPath>'
    + '<linearGradient id="fundo-agua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc0b6"/><stop offset="1" stop-color="#8fc0b6" stop-opacity=".25"/></linearGradient></defs>'
    + '<g clip-path="url(#acima)" class="seco">' + LETRAS + '</g>'
    + '<g clip-path="url(#abaixo)"><g class="molhado" transform="translate(3 0) skewX(-3)">' + LETRAS + '</g><g class="reflexo" transform="translate(6 134) scale(1 -.52) skewX(5)">' + LETRAS + '</g></g>'
    + '<path class="linha-agua" d="' + ONDA + '"/></svg>';

  /**
   * def = { tipo: 'papel' | 'titulo' | 'morte' | 'porta', classe, titulo, sub, carimbo, texto: [linhas], corpo: html pronto,
   *         notas: [[título, texto]], abas: [nomes], aba, irAba(i),
   *         itens: [{ rotulo, valor(), acao(), mudar(±1), confirmar, confirmarRotulo, apagado, nivel() 0..1, porNivel(0..1) }],
   *         virar(±1): troca de página, legenda, trava (ms), voltar(), botaoVoltar, aoMais(), foco,
   *         cheia(): mostra o ⛶, tocar(): a tela inteira é um botão, lembrar(): botão apertado onde só vale toque }
   */
  function mostrar(def) {
    el = el || $('tela');
    T.atual = def;
    T.foco = def.foco && def.itens && def.foco < def.itens.length ? def.foco : 0;
    T.desde = agora();
    T.trava = def.trava || 0;
    T.confirmando = -1;
    T.voltar = def.voltar || null;
    pararRepeticao();
    el.className = 'camada tipo-' + (def.tipo || 'papel') + (T.trava ? ' travada' : '');
    document.body.classList.add('em-tela');
    desenhar();
    if (T.trava) setTimeout(protegido(function () { if (T.atual === def) el.classList.remove('travada'); }, 'tela'), T.trava);
  }

  function esconder() {
    el = el || $('tela');
    T.atual = null;
    pararRepeticao();
    el.className = 'camada oculta';
    el.innerHTML = '';
    document.body.classList.remove('em-tela');
  }

  function linhas(d) {
    var h = '<ul class="itens">';
    d.itens.forEach(function (it, i) {
      var confirmando = i === T.confirmando && agora() < T.confirmandoAte;
      var direita = '';
      if (it.nivel) {
        var n = it.nivel(), cheios = Math.round(n * 10), k;
        direita = '<span class="nivel">';
        for (k = 0; k < 10; k++) direita += '<b class="' + (k < cheios ? 'on' : '') + '"></b>';
        direita += '</span><span class="valor num">' + escapar(it.valor()) + '</span>';
      } else if (it.valor) direita = '<span class="valor">' + (it.mudar ? '<s>‹</s>' : '') + escapar(it.valor()) + (it.mudar ? '<s>›</s>' : '') + '</span>';
      h += '<li data-i="' + i + '" class="' + (i === T.foco ? 'foco' : '') + (confirmando ? ' confirmar' : '') + (it.apagado ? ' apagado' : '') + '">'
        + '<span class="rotulo">' + escapar(confirmando ? t(it.confirmarRotulo || 'confirmar') : it.rotulo) + '</span>' + (confirmando ? '' : direita) + '</li>';
    });
    return h + '</ul>';
  }

  function desenhar() {
    var d = T.atual;
    if (!d) return;
    var tipo = d.tipo || 'papel', h = '';
    if (tipo === 'morte') h += '<div class="agua"><svg class="crista" viewBox="0 0 1200 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12 q50 -14 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 V24 H0 Z"/></svg></div>';
    h += '<div class="caixa' + (d.classe ? ' ' + d.classe : '') + '">';
    if (d.botaoVoltar && d.voltar) h += '<button class="bt-voltar" data-voltar>' + icone('voltar') + '<span>' + escapar(t('voltar')) + '</span></button>';
    h += '<header>';
    if (tipo === 'titulo' || tipo === 'porta') h += LETREIRO;
    else if (tipo === 'papel') h += '<div class="orgao">' + icone('gota') + '<span>' + escapar(t('orgao')) + '</span></div>';
    if (d.titulo && tipo !== 'titulo' && tipo !== 'porta') h += '<h2>' + escapar(d.titulo) + '</h2>';
    if (d.carimbo) h += '<div class="carimbo">' + escapar(d.carimbo) + '</div>';
    if (d.sub) h += '<p class="sub">' + escapar(d.sub) + '</p>';
    if (d.notas) { h += '<dl class="notas">'; d.notas.forEach(function (n) { h += '<dt>' + escapar(n[0]) + '</dt><dd>' + escapar(n[1]) + '</dd>'; }); h += '</dl>'; }
    if (d.abas) { h += '<nav class="abas">'; d.abas.forEach(function (n, i) { h += '<button data-aba="' + i + '" class="' + (i === d.aba ? 'atual' : '') + '">' + escapar(n) + '</button>'; }); h += '</nav>'; }
    h += '</header><div class="miolo">';
    (d.texto || []).forEach(function (l) { h += '<p>' + escapar(l) + '</p>'; });
    if (d.corpo) h += d.corpo;
    if (d.itens && d.itens.length) h += linhas(d);
    h += '</div>';
    if (d.legenda) h += '<div class="legenda">' + escapar(d.legenda) + '</div>';
    h += '</div>';
    if (d.cheia) h += '<button class="bt-cheia" data-cheia aria-label="' + escapar(t('telaCheia')) + '">' + icone('cheia') + '</button>';
    el.innerHTML = h;
    ligarToque(d);
    var foco = el.querySelector('li.foco');   // tela baixa: a lista rola até o item em foco
    if (foco && foco.parentNode.parentNode.scrollHeight > foco.parentNode.parentNode.clientHeight + 1 && foco.scrollIntoView) foco.scrollIntoView({ block: 'nearest' });
  }

  // Um item por dedo: pointerup em cima do item. O alvo é o próprio elemento, não uma busca por ponto.
  function ligarToque(d) {
    var lis = el.querySelectorAll('li[data-i]'), i;
    for (i = 0; i < lis.length; i++) lis[i].addEventListener('pointerup', protegido(function (ev) {
      var idx = Number(ev.currentTarget.getAttribute('data-i'));
      if (!Number.isInteger(idx) || travada()) return;
      // valor deslizante: tocar na escala põe naquele ponto (o começo dela é 0); no nome, diminui um; no número, vai ao máximo
      var caixa = ev.currentTarget.getBoundingClientRect(), it = d.itens[idx];
      T.foco = idx;
      if (it.nivel) {
        var regua = ev.currentTarget.querySelector('.nivel').getBoundingClientRect();
        if (ev.clientX > Math.min(regua.left - 4, caixa.left + caixa.width * 0.5)) it.porNivel(limitar((ev.clientX - regua.left) / regua.width, 0, 1)); else it.mudar(-1);
        Som.menu(); desenhar(); return;
      }
      escolher();
    }, 'tela'));
    var v = el.querySelector('[data-voltar]');
    if (v) v.addEventListener('pointerup', protegido(function () { if (!travada()) { Som.cancelar(); d.voltar(); } }, 'voltar'));
    var pg = el.querySelectorAll('[data-virar]');
    for (i = 0; i < pg.length; i++) pg[i].addEventListener('pointerup', protegido(function (ev) { Som.menu(); d.virar(Number(ev.currentTarget.getAttribute('data-virar'))); }, 'virar'));
    var abas = el.querySelectorAll('[data-aba]');
    for (i = 0; i < abas.length; i++) abas[i].addEventListener('pointerup', protegido(function (ev) { Som.menu(); d.irAba(Number(ev.currentTarget.getAttribute('data-aba'))); }, 'aba'));
    var c = el.querySelector('[data-cheia]');
    if (c) c.addEventListener('pointerup', protegido(function () { d.cheia(); }, 'cheia'));
  }

  function travada() { return agora() - T.desde < T.trava; }

  function escolher() {
    var d = T.atual;
    if (!d || !d.itens || !d.itens.length || travada()) return;
    var it = d.itens[T.foco];
    if (it.apagado) return;
    if (it.confirmar && T.confirmando === T.foco && agora() < T.confirmandoDe + 500) return;   // toque duplo sem querer não vale por confirmação
    if (it.confirmar && !(T.confirmando === T.foco && agora() < T.confirmandoAte)) {
      T.confirmando = T.foco;
      T.confirmandoDe = agora(); T.confirmandoAte = agora() + 2600;
      Som.menu();
      desenhar();
      setTimeout(protegido(function () { if (T.confirmando >= 0 && agora() >= T.confirmandoAte) { T.confirmando = -1; desenhar(); } }, 'tela'), 2650);
      return;
    }
    T.confirmando = -1;
    Som.confirmar();
    if (it.acao) it.acao(); else if (it.mudar) { it.mudar(1); desenhar(); }
  }

  function pararRepeticao() { if (repetir) { clearTimeout(repetir); repetir = 0; } }
  /** Direção segurada repete: 350 ms no primeiro passo, depois 120 ms. */
  function agendarRepeticao(b, ms) {
    pararRepeticao();
    repetir = setTimeout(protegido(function () {
      repetir = 0;
      if (!T.atual || !Entrada.segurado(b)) return;
      direcao(b); agendarRepeticao(b, 120);
    }, 'repetir'), ms);
  }
  function direcao(b) {
    var d = T.atual, n = d.itens ? d.itens.length : 0, passo = b === 'up' || b === 'left' ? -1 : 1;
    T.confirmando = -1;
    if (b === 'up' || b === 'down') {
      if (n > 1) { T.foco = (T.foco + n + passo) % n; Som.menu(); desenhar(); }
      return;
    }
    if (d.virar) { Som.menu(); d.virar(passo); return; }
    var it = n ? d.itens[T.foco] : null;
    if (it && it.mudar && !it.apagado) {
      if (it.confirmar) { escolher(); return; }
      Som.menu(); it.mudar(passo); desenhar();
    }
  }

  /** Devolve true se a tela consumiu o botão. */
  function botao(b) {
    var d = T.atual;
    if (!d) return false;
    if (b === 'select') return false;           // − é do jogo inteiro (som)
    if (d.tocar) { if (d.lembrar) d.lembrar(); return true; } // a porta só abre com um toque de verdade
    if (travada()) return true;
    if (b === 'up' || b === 'down' || b === 'left' || b === 'right') { direcao(b); if (T.atual === d) agendarRepeticao(b, 350); return true; }
    if ((b === 'l' || b === 'r') && d.irAba) { Som.menu(); d.irAba(d.aba + (b === 'l' ? -1 : 1)); return true; }
    if ((b === 'l' || b === 'r') && d.virar) { Som.menu(); d.virar(b === 'l' ? -1 : 1); return true; }
    if (b === 'a') { if (d.itens) escolher(); else if (d.virar) d.virar(1); return true; }
    if (b === 'b') { if (T.voltar) { Som.cancelar(); T.voltar(); } return true; }
    if (b === 'start') { if (d.aoMais) d.aoMais(); else if (T.voltar) T.voltar(); return true; }
    return true;
  }

  // Papel velho: um quadradinho de fibra gerado uma vez vira a textura de todas as folhas.
  function papel() {
    try {
      var c = document.createElement('canvas'); c.width = c.height = 128;
      var g = c.getContext('2d'), im = g.createImageData(128, 128), s = Sorte.de(9, 7, 3), i;
      for (i = 0; i < im.data.length; i += 4) { var n = s(); im.data[i] = n < 0.5 ? 60 : 255; im.data[i + 1] = n < 0.5 ? 46 : 246; im.data[i + 2] = n < 0.5 ? 24 : 220; im.data[i + 3] = Math.abs(n - 0.5) * 34; }
      g.putImageData(im, 0, 0);
      g.strokeStyle = 'rgba(70,52,26,.10)';
      for (i = 0; i < 26; i++) { var x = s() * 128, y = s() * 128; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s() * 16 - 8, y + s() * 16 - 8, x + s() * 26 - 13, y + s() * 26 - 13); g.stroke(); }
      document.documentElement.style.setProperty('--fibra', 'url(' + c.toDataURL('image/png') + ')');
    } catch (e) { /* sem a fibra, o papel fica liso */ }
  }
  papel();
  // Um ouvinte só, para sempre: o elemento da tela é o mesmo, o que muda é a definição.
  $('tela').addEventListener('pointerup', protegido(function () { if (T.atual && T.atual.tocar && agora() - T.desde > 60) T.atual.tocar(); }, 'porta'));

  return { mostrar: mostrar, esconder: esconder, botao: botao, redesenhar: desenhar, escapar: escapar, icone: icone, letreiro: LETREIRO, get aberta() { return !!T.atual; } };
})();
