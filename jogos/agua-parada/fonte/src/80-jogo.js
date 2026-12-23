// O jogo: estados, laço, HUD, pausa, tela cheia e a sessão do Console (Salvar e sair / Continuar / Novo jogo).
//
// Estados: carregando → titulo → jogando ⇄ pausa (menu) / aguardando ("Ⓐ para seguir").
// O laço (requestAnimationFrame) só roda quando há o que mexer; nos menus desenha a 20 qps.
// O laço não conhece os sistemas pelo nome: chama Sistemas.atualizar(dt) e cada um faz a sua parte.
var Jogo = (function () {
  var estado = 'carregando';
  var prefs = null;
  var partida = { dia: 1, hora: 8 };
  var pausaConsole = false;   // onPause(true) do Console (⚙, ⌂, app em segundo plano)
  var pausaOculta = false;    // aba/WebView oculta
  var pedido = null;          // 'retomar' | 'novo' chegou antes de terminar de carregar
  var raf = 0, ultimo = 0, tMundo = 0, ultimoMenu = 0, hudAte = 0, desdeSave = 0;
  var SALVAR_A_CADA = 120;    // segundos de jogo

  // ── HUD ─────────────────────────────────────────────────────────────────────────────────
  var hudLigado = false;
  var hudZona = -1, hudX = 1e9, hudZ = 1e9;
  function mostrarHud(v) {
    hudLigado = !!v;
    $('hud').style.display = v ? 'block' : 'none';
    aplicarToque();
  }
  /**
   * Dois modos de controle. Na cabine, quem controla é o joystick do Console. Na TELA CHEIA (e no
   * navegador) não há controle: os botões de toque do jogo aparecem e o jogo vira o controle.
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
    else if (estado === 'aguardando') Palco.desenhar();
  }
  function atualizarHud(forcar) {
    var agoraMs = agora();
    if (!forcar && agoraMs < hudAte) return;
    hudAte = agoraMs + 250; // DOM a cada 250 ms, nunca a cada quadro, e só quando o texto muda
    var p = Jogador.pos;
    var z = Mundo.zona(p.x, p.z);
    if (z !== hudZona) { hudZona = z; $('regiao').textContent = Mundo.nomeZona(z); }
    var x = Math.round(p.x), zz = Math.round(p.z);
    if (x !== hudX || zz !== hudZ) { hudX = x; hudZ = zz; $('coords').textContent = x + ', ' + zz; }
  }
  function atualizarMedidor() {
    var el = $('medidor');
    if (!prefs.medidor) { el.style.display = 'none'; return; }
    var i = Palco.info();
    el.style.display = 'block';
    el.textContent = i.qps + ' qps · ' + i.ms + ' ms\n' + i.desenhos + ' desenhos · ' + (i.triangulos / 1000).toFixed(1) + 'k tri\n'
      + 'qualidade ' + i.qualidade + (i.escolha === 'auto' ? ' (auto)' : '') + ' · pr ' + i.pr + ' · ' + i.tela + '\n'
      + Pedacos.total + ' pedaços · ' + i.geometrias + ' geo';
  }
  var medidorAte = 0;

  // ── laço ────────────────────────────────────────────────────────────────────────────────
  function pausado() { return pausaConsole || pausaOculta; }
  function precisaLaco() { return !pausado() && (estado === 'jogando' || estado === 'titulo'); }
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
      if (estado === 'jogando') {
        passo(dt);
        Palco.desenhar();
        Palco.medir(dtMs);
        if (prefs.medidor && t > medidorAte) { medidorAte = t + 500; atualizarMedidor(); }
      } else if (t - ultimoMenu >= 50) {
        ultimoMenu = t;
        tMundo += 0.05;
        Jogador.cameraVitrine(tMundo);
        Palco.desenhar();
      }
    } catch (e) {
      if (window.console && console.warn) console.warn('[quadro]', e && e.message ? e.message : e);
    }
  }

  function passo(dt) {
    tMundo += dt;
    Sistemas.atualizar(dt); // cada sistema em try/catch (veja 00-base.js)
    atualizarHud(false);
    desdeSave += dt;
    if (desdeSave >= SALVAR_A_CADA) gravarPartidaAgora();
  }

  // ── partida ─────────────────────────────────────────────────────────────────────────────
  function fotografia() {
    return { versao: 1, semente: Mundo.semente, relogio: { dia: partida.dia, hora: partida.hora }, sistemas: Sistemas.salvar() };
  }
  function gravarPartidaAgora() {
    if (estado === 'jogando' || estado === 'pausa' || estado === 'aguardando') { desdeSave = 0; Saves.gravarPartida(fotografia()); }
  }
  function resumo() {
    var p = Jogador.pos;
    return t('dia') + ' ' + partida.dia + ' · ' + Mundo.nomeZona(Mundo.zona(p.x, p.z));
  }

  function comecar(pausadoAoEntrar) {
    var p = Jogador.pos;
    Pedacos.preparar(p.x, p.z); // o chão em volta existe antes do 1º quadro
    Jogador.redesenhar();
    Telas.esconder();
    mostrarHud(true);
    atualizarHud(true);
    Palco.zerarMedida();
    desdeSave = 0;
    if (pausadoAoEntrar) aguardar();
    else { estado = 'jogando'; Entrada.exigirSoltar(); Som.pausar(false); Sistemas.aoPausar(false); }
    garantirLaco();
  }

  function novoJogo() {
    Saves.apagarPartida();
    partida = { dia: 1, hora: 8 };
    Sistemas.novaPartida();
    Jogador.definirCamera(prefs.camera);
    comecar(false);
  }

  function continuarPartida(p) {
    partida = { dia: p.relogio.dia, hora: p.relogio.hora };
    Sistemas.novaPartida();
    Sistemas.carregar(p.sistemas);
    comecar(true); // volta PAUSADO: "Ⓐ para seguir"
  }

  function aguardar() {
    estado = 'aguardando';
    Som.pausar(true);
    Sistemas.aoPausar(true);
    $('seguir').textContent = t('seguir');
    $('seguir').style.display = 'block';
    Palco.desenhar();
  }
  function seguir() {
    $('seguir').style.display = 'none';
    estado = 'jogando';
    Entrada.exigirSoltar(); // o Ⓐ que despausou não vira pulo
    Som.pausar(false);
    Sistemas.aoPausar(false);
    Palco.zerarMedida();
    garantirLaco();
  }

  // ── telas ───────────────────────────────────────────────────────────────────────────────
  function irTitulo() {
    estado = 'titulo';
    mostrarHud(false);
    $('seguir').style.display = 'none';
    $('medidor').style.display = 'none';
    Som.pausar(pausado());
    var existe = !!Saves.lerPartida();
    var itens = [];
    if (existe) itens.push({ rotulo: t('continuar'), acao: function () { var p = Saves.lerPartida(); if (p) continuarPartida(p); else novoJogo(); } });
    itens.push({ rotulo: t('novo'), confirmar: existe, acao: novoJogo });
    itens.push({ rotulo: t('comoJogar'), acao: function () { ajuda(irTitulo); } });
    itens.push({ rotulo: t('som'), valor: function () { return Som.ligado() ? t('ligado') : t('desligado'); }, acao: function () { alternarSom(); } });
    Telas.mostrar({
      titulo: t('titulo'), grande: true, sub: t('subtitulo'),
      texto: [existe ? t('comPartida') : t('semPartida')],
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
    if (estado === 'jogando') Sistemas.aoPausar(true);
    estado = 'pausa';
    $('seguir').style.display = 'none';
    Som.pausar(true);
    var cheia = NO_CONSOLE && Palco.tela === 'full';
    var itens = [
      { rotulo: t('continuar'), acao: fecharPausa },
      { rotulo: t('som'), valor: function () { return Som.ligado() ? t('ligado') : t('desligado'); }, acao: function () { alternarSom(); } },
      { rotulo: t('qualidade'), valor: function () { return t(ROTULO_Q[Palco.escolha]); }, acao: trocarQualidade },
      { rotulo: t('medidor'), valor: function () { return prefs.medidor ? t('ligado') : t('desligado'); }, acao: alternarMedidor },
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
    Sistemas.aoPausar(false);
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
  function alternarSom() {
    prefs.som = Som.alternar();
    Saves.gravarPrefs(prefs);
    if (Telas.aberta) Telas.redesenhar();
  }
  function alternarMedidor() {
    prefs.medidor = !prefs.medidor;
    Saves.gravarPrefs(prefs);
    atualizarMedidor();
    if (Telas.aberta) Telas.redesenhar();
  }

  function mostrarErro(msg) {
    estado = 'erro';
    $('carregando').style.display = 'none';
    mostrarHud(false);
    Telas.mostrar({ titulo: t('erro'), texto: [msg] });
  }

  // ── entrada ─────────────────────────────────────────────────────────────────────────────
  // Só o que vale com o laço parado (menus, pausa, som). Pular, correr e câmera são AÇÕES lidas
  // pelo Jogador a cada quadro. B nunca pausa.
  function aoBotao(b) {
    if (b === 'select') { if (estado !== 'carregando') alternarSom(); return; } // − em qualquer tela
    if (estado === 'carregando' || estado === 'erro') return;
    if (Telas.aberta) { Telas.botao(b); return; }
    if (estado === 'aguardando') { if (b === 'a' || b === 'start') seguir(); return; }
    if (estado === 'jogando' && b === 'start') abrirPausa();
  }

  // ── pausa de fora (Console ou aba oculta) ───────────────────────────────────────────────
  function aplicarPausaExterna() {
    if (pausado()) {
      Entrada.soltarTudo();
      Som.pausar(true);
      if (estado === 'jogando') { gravarPartidaAgora(); aguardar(); }
    } else {
      // Voltou: o jogo continua PARADO até Ⓐ ou + ("Ⓐ para seguir"). Menus voltam a tocar.
      if (estado === 'titulo') Som.pausar(false);
      garantirLaco();
    }
  }
  function pausaExterna(p) { pausaConsole = !!p; aplicarPausaExterna(); }
  function pausaDaAba(oculta) { pausaOculta = !!oculta; aplicarPausaExterna(); }

  // ── sessão do Console ───────────────────────────────────────────────────────────────────
  function salvarSessao() {
    if (prefs) { if (estado === 'jogando' || estado === 'pausa' || estado === 'aguardando') prefs.camera = Jogador.cam; Saves.gravarPrefs(prefs); }
    if (estado === 'jogando' || estado === 'pausa' || estado === 'aguardando') {
      gravarPartidaAgora();
      return { exact: true, summary: resumo() };
    }
    return { exact: true, summary: t('menu') };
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
    Saves.apagarPartida(); // a partida; as preferências ficam
    if (estado === 'carregando') { pedido = 'novo'; return; }
    if (estado !== 'erro') { Sistemas.novaPartida(); irTitulo(); }
  }

  // ── início ──────────────────────────────────────────────────────────────────────────────
  function iniciar() {
    prefs = Saves.lerPrefs();
    Som.iniciar(prefs.som);
    $('carregando-texto').textContent = t('carregando');
    if (!Palco.criar($('jogo'))) { mostrarErro(t('semWebgl')); return; }
    Palco.escolher(prefs.qualidade);

    var barra = $('carregando-barra');
    Ativos.textura('texturas/chao.png', { repetir: true }).then(function (tex) {
      barra.style.width = '60%';
      Mundo.texChao = tex;
      Sistemas.iniciar();       // uma vez, depois de o Palco existir
      Sistemas.novaPartida();
      Jogador.definirCamera(prefs.camera);
      var p0 = Jogador.pos;
      Pedacos.preparar(p0.x, p0.z);
      Jogador.redesenhar();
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

  function info() {
    var i = Palco.info();
    var p = Jogador.pos;
    i.pedacos = Pedacos.total; i.afogados = typeof Afogados !== 'undefined' ? Afogados.ativos : 0; i.zona = Mundo.zona(p.x, p.z); i.camera = Jogador.cam;
    return i;
  }

  return {
    iniciar: iniciar, aoBotao: aoBotao, mudouTela: mudouTela, pausaExterna: pausaExterna, pausaDaAba: pausaDaAba,
    salvarSessao: salvarSessao, retomarSessao: retomarSessao, novaSessao: novaSessao, info: info,
    gravarAoSair: function () { gravarPartidaAgora(); if (prefs) { if (estado !== 'carregando' && estado !== 'erro') prefs.camera = Jogador.cam; Saves.gravarPrefs(prefs); } },
    get estado() { return estado; },
    // Só para testes automáticos (window.__PULSY_TEST__ definido antes da página carregar).
    teste: {
      teleportar: function (x, z) { Jogador.teleportar(x, z); atualizarHud(true); Palco.desenhar(); },
      avancar: function (segundos) { var n = Math.round(segundos * 30); for (var i = 0; i < n && estado === 'jogando'; i++) passo(1 / 30); Palco.desenhar(); },
      olharPara: function (yaw, pitch, cam) { if (cam) Jogador.definirCamera(cam); Jogador.olharPara(yaw, pitch); Palco.desenhar(); },
      qualidade: function (nome) { Palco.escolher(nome); Palco.desenhar(); },
      posicao: function () { var p = Jogador.pos; return [p.x, p.y, p.z]; },
      olhar: function () { return { yaw: Jogador.yaw, pitch: Jogador.pitch, cam: Jogador.cam, rumo: Jogador.rumo, corpoVisivel: Jogador.cam === 3 }; },
      mundo: function (x, z) { return { altura: Mundo.altura(x, z), zona: Mundo.zona(x, z) }; },
      pedacos: function () { return { total: Pedacos.total, gerados: Pedacos.gerados, descartados: Pedacos.descartados, pendentes: Pedacos.pendentes, formas: Colisao.total }; },
      sistemas: function () { return Sistemas.nomes(); },
      amostrar: function () { return Palco.amostrar(); },
      // Pior caso de desenho: gira 360° no lugar e devolve o máximo de chamadas e triângulos.
      varrer: function (qualidade) {
        var maxD = 0, maxT = 0, yaw = Jogador.yaw, pitch = Jogador.pitch, antes = Palco.escolha;
        if (qualidade) Palco.escolher(qualidade);
        for (var i = 0; i < 24; i++) {
          Jogador.olharPara(yaw + i * Math.PI / 12, 0.1);
          Palco.desenhar();
          var r = Palco.info();
          if (r.desenhos > maxD) maxD = r.desenhos;
          if (r.triangulos > maxT) maxT = r.triangulos;
        }
        Jogador.olharPara(yaw, pitch);
        if (qualidade) Palco.escolher(antes);
        return { desenhos: maxD, triangulos: maxT };
      },
    },
  };
})();
