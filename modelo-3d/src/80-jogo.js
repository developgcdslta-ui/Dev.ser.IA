// O jogo: estados, laço, HUD, pausa e a sessão do Console (Salvar e sair / Continuar / Novo jogo).
//
// Estados: carregando → titulo → jogando ⇄ pausa (menu) / aguardando ("Ⓐ para seguir") → vencendo → fim.
// O laço (requestAnimationFrame) só roda quando há o que mexer; nos menus desenha a 20 qps.
var Jogo = (function () {
  var estado = 'carregando';
  var prefs = null;
  var partida = { pegos: [], tempo: 0 };
  var pausaConsole = false;   // onPause(true) do Console (⚙, ⌂, app em segundo plano)
  var pausaOculta = false;    // aba/WebView oculta
  var pedido = null;          // 'retomar' | 'novo' chegou antes de terminar de carregar
  var raf = 0, ultimo = 0, tMundo = 0, ultimoMenu = 0, hudAte = 0, vencendoAte = 0, objetivoAte = 0;

  // ── HUD ─────────────────────────────────────────────────────────────────────────────────
  var hudLigado = false;
  function mostrarHud(v) {
    hudLigado = !!v;
    $('hud').style.display = v ? 'block' : 'none';
    aplicarToque();
  }
  /**
   * Os botões de toque do jogo valem no navegador e na TELA CHEIA do Console: sem a cabine não há
   * controle, e o jogo vira o controle. Na cabine, quem controla é o joystick do Console.
   * (O Console esconde [data-pulsy-touch-controls] com !important; a classe com-toque vence no CSS.)
   */
  function aplicarToque() {
    var cheia = NO_CONSOLE && Palco.tela === 'full';
    document.body.classList.toggle('com-toque', hudLigado && (!NO_CONSOLE || cheia));
    // ⛶ só na cabine; na tela cheia sai-se pelo Voltar do Android ou pela pausa.
    $('cheia').style.display = hudLigado && NO_CONSOLE && !cheia && typeof window.__pulsyScreen === 'function' ? 'inline-block' : 'none';
  }
  /** onScreen do Console (o modo JÁ aplicado): re-mede, troca os botões e refaz a pausa aberta. */
  function mudouTela(modo) {
    Palco.modoTela(modo);
    Entrada.soltarTudo();
    aplicarToque();
    if (estado === 'pausa') abrirPausa();
  }
  function atualizarHud(forcar) {
    var t = agora();
    if (!forcar && t < hudAte) return;
    hudAte = t + 250; // DOM a cada 250 ms, nunca a cada quadro
    var total = Mundo.cristais.length;
    $('contagem').textContent = '◆ ' + partida.pegos.length + '/' + total;
    $('relogio').textContent = formatarTempo(partida.tempo);
    if (objetivoAte && t > objetivoAte) { $('objetivo').classList.remove('visivel'); objetivoAte = 0; }
  }
  function mostrarObjetivo() {
    var d = Mundo.dados;
    var txt = d && d.textos && (d.textos[IDIOMA] || d.textos['pt-BR']);
    $('objetivo').textContent = txt ? txt.objetivo : '';
    $('objetivo').classList.add('visivel');
    objetivoAte = agora() + 4000;
  }
  function atualizarMedidor() {
    var el = $('medidor');
    if (!prefs.medidor) { el.style.display = 'none'; return; }
    var i = Palco.info();
    el.style.display = 'block';
    el.textContent = i.qps + ' qps · ' + i.ms + ' ms\n' + i.desenhos + ' desenhos · ' + (i.triangulos / 1000).toFixed(1) + 'k tri\n'
      + 'qualidade ' + i.qualidade + (i.escolha === 'auto' ? ' (auto)' : '') + ' · pr ' + i.pr + ' · ' + i.tela;
  }

  // ── laço ────────────────────────────────────────────────────────────────────────────────
  function pausado() { return pausaConsole || pausaOculta; }
  function precisaLaco() {
    return !pausado() && (estado === 'jogando' || estado === 'vencendo' || estado === 'titulo' || estado === 'fim');
  }
  function garantirLaco() {
    if (!raf && precisaLaco()) { ultimo = 0; raf = requestAnimationFrame(quadro); }
  }
  function quadro(t) {
    raf = 0;
    if (!precisaLaco()) return;
    raf = requestAnimationFrame(quadro); // agenda ANTES: um erro neste quadro não mata o laço
    try {
      var dtMs = ultimo ? t - ultimo : 16.7;
      var dt = Math.min(dtMs / 1000, 1 / 30);
      ultimo = t;
      if (estado === 'jogando' || estado === 'vencendo') {
        passo(dt);
        Palco.desenhar();
        if (estado === 'jogando') Palco.medir(dtMs);
        if (prefs.medidor) atualizarMedidor();
      } else if (t - ultimoMenu >= 50) {
        ultimoMenu = t;
        tMundo += 0.05;
        Mundo.atualizarCristais(tMundo);
        Jogador.cameraVitrine(tMundo);
        Palco.desenhar();
      }
    } catch (e) {
      if (window.console && console.warn) console.warn('[quadro]', e && e.message ? e.message : e);
    }
  }

  function passo(dt) {
    tMundo += dt;
    var jogando = estado === 'jogando';
    if (jogando) partida.tempo += dt;
    Jogador.atualizar(dt, jogando);
    Mundo.atualizarCristais(tMundo);
    if (jogando) coletar();
    atualizarHud(false);
    if (estado === 'vencendo' && agora() >= vencendoAte) mostrarFim();
  }

  function coletar() {
    var p = Jogador.pos;
    var lista = Mundo.cristais;
    for (var i = 0; i < lista.length; i++) {
      var k = lista[i];
      if (k.pego) continue;
      var dx = p.x - k.x, dz = p.z - k.z;
      if (dx * dx + dz * dz < 1.3 && Math.abs(p.y + 0.6 - k.y) < 1.8) {
        k.pego = true;
        partida.pegos.push(i);
        Som.coletar();
        atualizarHud(true);
        gravarPartidaAgora(); // checkpoint: o cristal pego nunca volta
        if (partida.pegos.length >= lista.length) vencer();
      }
    }
  }

  // ── partida ─────────────────────────────────────────────────────────────────────────────
  function fotografia() {
    var p = Jogador.pos;
    var c = Jogador.camera;
    return { pos: [p.x, p.y, p.z], rumo: Jogador.rumo, camYaw: c.yaw, camPitch: c.pitch, pegos: partida.pegos.slice(), tempo: partida.tempo };
  }
  function gravarPartidaAgora() {
    if (estado === 'jogando' || estado === 'pausa' || estado === 'aguardando') Saves.gravarPartida(fotografia());
  }
  function resumo() {
    return partida.pegos.length + '/' + Mundo.cristais.length + ' ' + t('cristais') + ' · ' + formatarTempo(partida.tempo);
  }

  function comecar(pausadoAoEntrar) {
    Telas.esconder();
    mostrarHud(true);
    atualizarHud(true);
    mostrarObjetivo();
    Palco.zerarMedida();
    if (pausadoAoEntrar) aguardar();
    else { estado = 'jogando'; Entrada.exigirSoltar(); Som.pausar(false); }
    garantirLaco();
  }

  function novoJogo() {
    Saves.apagarPartida();
    partida = { pegos: [], tempo: 0 };
    Mundo.reiniciarCristais([]);
    Jogador.posicionar(0, 0, 0);
    Jogador.parar();
    comecar(false);
  }

  function continuarPartida(p) {
    partida = { pegos: p.pegos.slice(), tempo: p.tempo };
    Mundo.reiniciarCristais(partida.pegos);
    Jogador.posicionar(p.pos[0], p.pos[2], p.rumo, p.pos[1]);
    Jogador.parar();
    Jogador.definirCamera(p.camYaw, p.camPitch);
    comecar(true); // volta PAUSADO: "Ⓐ para seguir"
  }

  function aguardar() {
    estado = 'aguardando';
    Som.pausar(true);
    $('seguir').textContent = t('seguir');
    $('seguir').style.display = 'block';
    Palco.desenhar();
  }
  function seguir() {
    $('seguir').style.display = 'none';
    estado = 'jogando';
    Entrada.exigirSoltar(); // o Ⓐ que despausou não vira pulo
    Som.pausar(false);
    Palco.zerarMedida();
    garantirLaco();
  }

  function vencer() {
    estado = 'vencendo';
    vencendoAte = agora() + 1600;
    Saves.apagarPartida();
    var novo = prefs.recorde === null || partida.tempo < prefs.recorde;
    if (novo) { prefs.recorde = partida.tempo; Saves.gravarPrefs(prefs); }
    partida.novoRecorde = novo;
    Jogador.comemorar();
    Som.vitoria();
  }

  // ── telas ───────────────────────────────────────────────────────────────────────────────
  function irTitulo() {
    estado = 'titulo';
    mostrarHud(false);
    $('seguir').style.display = 'none';
    Som.pausar(pausado());
    var existe = !!Saves.lerPartida();
    var itens = [];
    if (existe) itens.push({ rotulo: t('continuar'), acao: function () { var p = Saves.lerPartida(); if (p) continuarPartida(p); else novoJogo(); } });
    itens.push({ rotulo: t('novo'), confirmar: existe, acao: novoJogo });
    itens.push({ rotulo: t('comoJogar'), acao: function () { ajuda(irTitulo); } });
    itens.push({ rotulo: t('som'), valor: function () { return Som.ligado() ? t('ligado') : t('desligado'); }, acao: function () { alternarSom(); } });
    Telas.mostrar({
      titulo: t('titulo'), grande: true, sub: t('subtitulo'),
      texto: [prefs.recorde === null ? t('semRecorde') : t('recorde') + ': ' + formatarTempo(prefs.recorde)],
      itens: itens, legenda: t('legendaMenu'), trava: 350,
      aoMais: function () { itens[0].acao(); }, // + começa (Continuar ou Novo jogo, o 1º da lista)
    });
    garantirLaco();
  }

  function ajuda(voltar) {
    Telas.mostrar({ titulo: t('comoJogar'), texto: t('ajuda'), itens: [{ rotulo: t('voltar'), acao: voltar }], legenda: t('legendaMenu'), voltar: voltar });
  }

  var ROTULO_Q = { auto: 'auto', alta: 'alta', media: 'media', baixa: 'baixa' };
  function abrirPausa() {
    if (estado === 'jogando' || estado === 'aguardando') gravarPartidaAgora();
    estado = 'pausa';
    $('seguir').style.display = 'none';
    Som.pausar(true);
    var cheia = NO_CONSOLE && Palco.tela === 'full';
    var itens = [
      { rotulo: t('som'), valor: function () { return Som.ligado() ? t('ligado') : t('desligado'); }, acao: function () { alternarSom(); } },
      { rotulo: t('qualidade'), valor: function () { return t(ROTULO_Q[Palco.escolha]); }, acao: trocarQualidade },
      { rotulo: t('comoJogar'), acao: function () { ajuda(abrirPausa); } },
      { rotulo: t('recomecar'), confirmar: true, acao: novoJogo },
      { rotulo: t('menu'), confirmar: true, acao: function () { gravarPartidaAgora(); irTitulo(); } },
    ];
    // Na tela cheia não há controle: o jogador sai por aqui (ou pelo Voltar). A pausa continua aberta.
    if (cheia) itens.splice(1, 0, { rotulo: t('sairCheia'), acao: function () { window.__pulsyScreen('cabin'); } });
    Telas.mostrar({
      titulo: t('pausa'), sub: resumo(), legenda: cheia ? '' : t('legendaJogo'), itens: itens,
      voltar: fecharPausa, aoMais: fecharPausa,
    });
  }
  function fecharPausa() {
    Telas.esconder();
    estado = 'jogando';
    Entrada.exigirSoltar();
    Som.pausar(false);
    Palco.zerarMedida();
    garantirLaco();
  }
  function trocarQualidade() {
    var ordem = ['auto', 'alta', 'media', 'baixa'];
    prefs.qualidade = ordem[(ordem.indexOf(Palco.escolha) + 1) % ordem.length];
    Palco.escolher(prefs.qualidade);
    Saves.gravarPrefs(prefs);
    Telas.redesenhar();
    Palco.desenhar();
  }

  function mostrarFim() {
    estado = 'fim';
    mostrarHud(false);
    Telas.mostrar({
      titulo: t('venceu'), grande: true,
      texto: [t('tempo') + ': ' + formatarTempo(partida.tempo),
        partida.novoRecorde ? t('novoRecorde') : t('recorde') + ': ' + formatarTempo(prefs.recorde)],
      itens: [{ rotulo: t('jogarDeNovo'), acao: novoJogo }, { rotulo: t('menu'), acao: irTitulo }],
      legenda: t('legendaMenu'), trava: 500, aoMais: novoJogo, // trava: ignora o botão martelado por ~500 ms
    });
  }

  function alternarSom() {
    prefs.som = Som.alternar();
    Saves.gravarPrefs(prefs);
    if (Telas.aberta) Telas.redesenhar();
  }
  function alternarMedidor() {
    prefs.medidor = !prefs.medidor;
    Saves.gravarPrefs(prefs);
    atualizarMedidor();
  }

  function mostrarErro(msg) {
    estado = 'erro';
    $('carregando').style.display = 'none';
    mostrarHud(false);
    Telas.mostrar({ titulo: t('erro'), texto: [msg] });
  }

  // ── entrada ─────────────────────────────────────────────────────────────────────────────
  function aoBotao(b) {
    if (b === 'select') { if (estado !== 'carregando') alternarSom(); return; } // − em qualquer tela
    if (estado === 'carregando' || estado === 'erro' || estado === 'vencendo') return;
    if (Telas.aberta) { Telas.botao(b); return; }
    if (estado === 'aguardando') { if (b === 'a' || b === 'start') seguir(); return; }
    if (estado === 'jogando') {
      if (b === 'start') abrirPausa();
      else if (b === 'a') Jogador.pular();
      else if (b === 'x') Jogador.cameraAtras();
      else if (b === 'y') alternarMedidor();
      // B é segurado (correr): lido no passo. B nunca pausa.
    }
  }

  // ── pausa de fora (Console ou aba oculta) ───────────────────────────────────────────────
  function aplicarPausaExterna() {
    if (pausado()) {
      Entrada.soltarTudo();
      Som.pausar(true);
      if (estado === 'jogando') { gravarPartidaAgora(); aguardar(); }
    } else {
      // Voltou: o jogo continua PARADO até Ⓐ ou + ("Ⓐ para seguir"). Menus voltam a tocar.
      if (estado === 'titulo' || estado === 'fim') Som.pausar(false);
      garantirLaco();
    }
  }
  function pausaExterna(p) { pausaConsole = !!p; aplicarPausaExterna(); }
  function pausaDaAba(oculta) { pausaOculta = !!oculta; aplicarPausaExterna(); }

  // ── sessão do Console ───────────────────────────────────────────────────────────────────
  function salvarSessao() {
    if (prefs) Saves.gravarPrefs(prefs);
    if (estado === 'jogando' || estado === 'pausa' || estado === 'aguardando') {
      gravarPartidaAgora();
      return { exact: true, summary: resumo() };
    }
    return { exact: true, summary: prefs && prefs.recorde !== null ? t('recorde') + ' ' + formatarTempo(prefs.recorde) : t('menu') };
  }
  function aplicarRetomada() {
    var p = Saves.lerPartida();
    if (p) continuarPartida(p); else irTitulo();
  }
  function retomarSessao() {
    if (Saves.existePartida() && !Saves.lerPartida()) return false; // save corrompido: o Console avisa
    if (estado === 'carregando') { pedido = 'retomar'; return true; }
    if (estado === 'erro') return false;
    aplicarRetomada();
    return true;
  }
  function novaSessao() {
    Saves.apagarPartida(); // a partida; prefs e recorde ficam
    if (estado === 'carregando') { pedido = 'novo'; return; }
    if (estado !== 'erro') irTitulo();
  }

  // ── início ──────────────────────────────────────────────────────────────────────────────
  function iniciar() {
    prefs = Saves.lerPrefs();
    Som.iniciar(prefs.som);
    $('carregando-texto').textContent = t('carregando');
    if (!Palco.criar($('jogo'))) { mostrarErro(t('semWebgl')); return; }
    Palco.escolher(prefs.qualidade);

    var feitos = 0;
    var barra = $('carregando-barra');
    function marcar(promessa) {
      return promessa.then(function (v) { feitos++; barra.style.width = Math.round(feitos / 4 * 100) + '%'; return v; });
    }
    Promise.all([
      marcar(Ativos.json('dados/fase-1.json')),
      marcar(Ativos.modelo('modelos/robo.glb')),
      marcar(Ativos.modelo('modelos/cristal.glb')),
      marcar(Ativos.textura('texturas/chao.png', { repetir: true })),
    ]).then(function (r) {
      var texSombra = Mundo.montar(r[0], r[2], r[3]);
      Jogador.montar(r[1], texSombra);
      Jogador.posicionar(0, 0, 0);
      $('carregando').style.display = 'none';
      estado = 'titulo';
      var p = pedido; pedido = null;
      if (p === 'retomar') aplicarRetomada(); else irTitulo();
      if (pausado()) aplicarPausaExterna();
    }).catch(function (e) {
      // Promessa rejeitada sem catch vira "Uncaught (in promise)" = "cartucho travou" no Console.
      mostrarErro(e && e.message ? e.message : String(e));
    });
  }

  $('cheia').addEventListener('pointerup', protegido(function () {
    if (typeof window.__pulsyScreen === 'function') window.__pulsyScreen(Palco.tela === 'full' ? 'cabin' : 'full');
  }, 'cheia'));

  return {
    iniciar: iniciar, aoBotao: aoBotao, mudouTela: mudouTela, pausaExterna: pausaExterna, pausaDaAba: pausaDaAba,
    salvarSessao: salvarSessao, retomarSessao: retomarSessao, novaSessao: novaSessao,
    gravarAoSair: function () { gravarPartidaAgora(); if (prefs) Saves.gravarPrefs(prefs); },
    get estado() { return estado; },
    // Só para testes automáticos (window.__PULSY_TEST__ definido antes da página carregar).
    teste: {
      irParaCristal: function (i) { var k = Mundo.cristais[i]; if (k) Jogador.posicionar(k.x + 0.3, k.z, 0); },
      partida: function () { return { pegos: partida.pegos.slice(), tempo: partida.tempo }; },
      posicao: function () { var p = Jogador.pos; return [p.x, p.y, p.z]; },
      amostrar: function () { return Palco.amostrar(); },
    },
  };
})();
