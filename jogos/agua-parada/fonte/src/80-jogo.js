// O jogo: estados, laço, porta da tela cheia, pausa, morte e a sessão do Console (Salvar e sair /
// Continuar / Novo jogo).
//
// O jogo é jogado em TELA CHEIA, com os botões dele. O Console sempre abre o cartucho na cabine e só dá a
// tela cheia depois de um toque de verdade: por isso a primeira tela é a PORTA ("Toque para jogar").
//
// Estados: carregando → porta → titulo → jogando ⇄ mochila / pausa / aguardando ("Toque para seguir") / morte.
// Voltar à cabine no meio do jogo grava, para e mostra a porta outra vez. Sem ponte de tela (app antigo) ou
// se o Console não abrir a tela cheia, vale a RESERVA: joga-se na área que houver, com os mesmos botões.
//
// O laço (requestAnimationFrame) só roda quando há o que mexer; nos menus desenha a 20 qps.
// O laço não conhece os sistemas pelo nome: chama Sistemas.atualizar(dt) e cada um faz a sua parte.
var Jogo = (function () {
  var estado = 'carregando';
  var prefs = null;
  var partida = { dia: 1, hora: 16.5 };
  var viva = false;           // há uma partida em andamento atrás da tela atual
  var carregado = false;      // o mundo está pronto
  var reserva = false;        // sem tela cheia: joga na cabine mesmo
  var pausaConsole = false;   // onPause(true) do Console (⚙, ⌂, app em segundo plano)
  var pausaOculta = false;    // aba/WebView oculta
  var pedido = null;          // 'retomar' | 'novo' chegou antes de o jogo poder atender (carregando ou na porta)
  var morreu = false;         // o jogador morreu neste passo: tratado depois de todos os sistemas
  var fim = null;             // o que a tela da morte mostra (e a marca de que a morte já foi gravada)
  var QUEDA = 1.4, caindo = 0; // segundos em que se vê o corpo cair antes da tela da morte
  var raf = 0, ultimo = 0, tMundo = 0, ultimoMenu = 0, desdeSave = 0, medidorAte = 0, esperaTela = 0, recusas = 0;
  var SALVAR_A_CADA = 120;    // segundos de jogo
  var RETORNO_X = -760, RETORNO_Z = 700;  // ponto de retorno do capítulo 1: junto ao comboio (plano 30 §12.1)
  // A história começa numa tarde; quem morre acorda ao amanhecer do dia seguinte. Quem anda o relógio é o Clima.
  var COMECO = 16.5, ACORDA = 6;
  var pedeFolha = null, folha = null;   // a folha da história a abrir e a que está aberta (veja mostrarFolha)
  var pedeMochila = null;     // o que abrir quando o passo acabar: { fonte } (a mochila nunca abre no meio de um passo)

  // ── tela cheia, porta e reserva ─────────────────────────────────────────────────────────
  function temPonte() { return NO_CONSOLE && typeof window.__pulsyScreen === 'function'; }
  function precisaPorta() { return temPonte() && Palco.tela !== 'full' && !reserva; }

  function abrirPorta() {
    semMochila();
    estado = 'porta';
    Som.pausar(true);
    mostrarHud(viva);
    $('seguir').style.display = 'none';
    $('carregando').style.display = 'none';
    $('medidor').style.display = 'none';
    var volta = viva || pedido === 'retomar';
    Telas.mostrar({
      tipo: 'porta', classe: viva ? 'volta' : '',
      corpo: '<div class="toque-aqui"><span class="dedo">' + Telas.icone('dedo') + '</span><strong>' + Telas.escapar(t(volta ? 'portaVoltar' : 'portaJogar')) + '</strong></div>'
        + '<p class="miudo" id="porta-texto">' + Telas.escapar(t(volta ? 'portaGuardada' : 'portaTela')) + '</p>',
      tocar: pedirTelaCheia,
      lembrar: function () { var c = $('tela').querySelector('.toque-aqui'); if (c) c.style.animationName = c.style.animationName === 'lembrar-a' ? 'lembrar-b' : 'lembrar-a'; },
    });
  }
  /** Só pode ser chamada dentro de um toque de verdade: o Console exige. */
  function pedirTelaCheia() {
    if (esperaTela) return;
    var el = $('porta-texto');
    // `false` = o Console achou o toque velho demais. Não é recusa: a porta fica e o próximo toque vale.
    if (window.__pulsyScreen('full') === false && ++recusas < 4) { if (el) el.textContent = t('portaDeNovo'); return; }
    recusas = 0;
    if (el) el.textContent = t('portaAbrindo');
    esperaTela = setTimeout(protegido(function () {
      esperaTela = 0;
      if (Palco.tela === 'full') return;
      reserva = true;                         // o Console não abriu: joga-se aqui mesmo
      if (estado === 'porta') { atravessar(); Hud.aviso(t('cheiaNegada'), 5); }
    }, 'tela-cheia'), 2500);
  }
  /** Passou pela porta (ou não precisou dela): segue para onde o jogador estava indo. */
  function atravessar() {
    if (!carregado) { estado = 'carregando'; Telas.esconder(); $('carregando').style.display = 'flex'; return; }
    var p = pedido; pedido = null;
    if (p === 'retomar') aplicarRetomada();
    else if (p === 'novo' || !viva) irTitulo();
    else if (fim) telaMorte();
    else { Telas.esconder(); mostrarHud(true); aguardar(); }
    if (pausado()) aplicarPausaExterna();
  }
  /** onScreen do Console (o modo JÁ aplicado): re-mede, e abre ou fecha a porta. */
  function mudouTela(modo) {
    Palco.modoTela(modo);
    Entrada.soltarTudo();
    if (modo === 'full') {
      if (esperaTela) { clearTimeout(esperaTela); esperaTela = 0; }
      reserva = false;
      if (estado === 'porta') atravessar();
      else if (viva) mostrarHud(true);
    } else if (precisaPorta() && estado !== 'porta' && estado !== 'carregando' && estado !== 'erro') {
      gravarPartidaAgora();
      if (estado === 'jogando') Sistemas.aoPausar(true);
      abrirPorta();
    }
    redesenharParado();
  }
  // Com o laço parado, a tela nova (outro tamanho) precisa de um desenho.
  function redesenharParado() { if (carregado && estado !== 'jogando') { enquadrar(); Palco.desenhar(); } }
  /** No título o personagem fica no terço da direita: a esquerda é do letreiro e do menu. */
  function enquadrar() {
    var c = Palco.camera, w = window.innerWidth, h = window.innerHeight;
    if (!c) return;
    if (!viva && estado === 'porta') c.setViewOffset(w, h, w * 0.3, -h * 0.12, w, h);   // na porta, só o vale
    else if (!viva && w > h * 1.3) c.setViewOffset(w, h, -w * 0.2, -h * 0.05, w, h); else c.clearViewOffset();
  }

  // ── HUD e medidor ───────────────────────────────────────────────────────────────────────
  // Os botões de toque aparecem sempre que há partida, dentro ou fora do Console (ele esconde
  // [data-pulsy-touch-controls] com !important; a classe com-toque vence no CSS).
  function mostrarHud(v) {
    document.body.classList.toggle('com-toque', !!v);
    Hud.mostrar(v);
    if (v && typeof EM_PE !== 'undefined' && EM_PE && EM_PE.matches) setTimeout(olharTela, 0);
    if (v) aplicarControles();  // com os botões à mostra dá para medir: o canhoto espelha pela medida
  }
  function atualizarMedidor() {
    var el = $('medidor');
    if (!prefs.medidor || !viva) { el.style.display = 'none'; return; }
    var i = Palco.info(), p = Jogador.pos;
    el.style.display = 'block';
    $('coords').textContent = Math.round(p.x) + ', ' + Math.round(p.z);
    $('medidor-texto').textContent = i.qps + ' qps · ' + i.ms + ' ms\n' + i.desenhos + ' desenhos · ' + (i.triangulos / 1000).toFixed(1) + 'k tri\n'
      + i.qualidade + (i.escolha === 'auto' ? ' (auto)' : '') + ' · pr ' + i.pr + '\n' + Pedacos.total + ' pedaços · ' + i.geometrias + ' geo';
  }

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
    if (morreu) { morreu = false; pedeMochila = null; if (!fim) morrer(); }
    if (fim) { caindo -= dt; if (caindo <= 0) telaMorte(); return; }   // a morte já está gravada: só falta o corpo cair
    if (pedeFolha) { var pf = pedeFolha; pedeFolha = null; mostrarFolha(pf); return; }
    if (Entrada.apertou('mochila') && !pedeMochila) pedeMochila = { fonte: null };
    if (pedeMochila) { var m = pedeMochila; pedeMochila = null; mostrarMochila(m.fonte); return; }
    desdeSave += dt;
    if (desdeSave >= SALVAR_A_CADA) gravarPartidaAgora();
  }
  // ── mochila e saque: o mundo para enquanto a folha está aberta (plano 40 §5) ─────────────
  function mostrarMochila(fonte) {
    estado = 'mochila';
    Inventario.cancelarUso();
    Entrada.soltarTudo();
    Sistemas.aoPausar(true);
    document.body.classList.add('em-folha');
    Som.mundo(0.35);
    Mochila.abrir(fonte, fecharMochila);
  }
  // Outras folhas por cima do jogo parado (papel lido, diário, abertura de capítulo): `f.abre(fim)` mostra, `f.botao(b)` ouve,
  // `f.some()` tira da tela sem chamar o fim.
  function mostrarFolha(f) {
    var vinha = estado === 'mochila';
    if (!vinha && estado !== 'jogando') return false;
    if (Mochila.aberta) Mochila.esconder();
    if (folha) { var velha = folha; folha = null; velha.some(); }
    if (!vinha) { Inventario.cancelarUso(); Entrada.soltarTudo(); Sistemas.aoPausar(true); document.body.classList.add('em-folha'); Som.mundo(0.35); }
    estado = 'mochila'; folha = f;
    f.abre(function () { if (folha === f) { folha = null; fecharMochila(); } });
    return true;
  }
  function fecharMochila() {
    if (estado !== 'mochila') return;
    document.body.classList.remove('em-folha');
    desdeSave = Math.max(desdeSave, SALVAR_A_CADA - 8);   // mexeu no que tem: grava logo
    retomarLaco();
    Hud.refazer();
  }
  /** Fecha sem voltar ao jogo: quem chama já vai mostrar outra tela. */
  function semMochila() {
    pedeMochila = null; pedeFolha = null;
    if (folha) { var f = folha; folha = null; f.some(); document.body.classList.remove('em-folha'); }
    if (!Mochila.aberta) return;
    Mochila.esconder();
    document.body.classList.remove('em-folha');
  }

  // ── partida ─────────────────────────────────────────────────────────────────────────────
  function fotografia() {
    return { versao: 1, semente: Mundo.semente, relogio: { dia: partida.dia, hora: Math.round(partida.hora * 100) / 100 }, sistemas: Sistemas.salvar() };
  }
  // Morto não grava: o save certo (já acordado no dia seguinte) foi escrito no instante da morte.
  function gravarPartidaAgora() {
    if (viva && !fim) { desdeSave = 0; if (Saves.gravarPartida(fotografia()) !== false && estado === 'jogando') Hud.salvou(); }
  }
  function resumoDe(dia, x, z) { return t('dia') + ' ' + dia + ' · ' + Mundo.nomeZona(Mundo.zona(x, z)); }
  /** Onde acorda quem não tem cama: o ponto seguro do capítulo (plano 30 §12.1). */
  function retorno() { var r = typeof Historia !== 'undefined' ? Historia.retorno : null; return r || [RETORNO_X, RETORNO_Z]; }
  function resumo() { return fim ? resumoDe(partida.dia + 1, retorno()[0], retorno()[1]) : resumoDe(partida.dia, Jogador.pos.x, Jogador.pos.z); }

  function comecar(pausadoAoEntrar) {
    var p = Jogador.pos;
    viva = true; fim = null; morreu = false;
    Pedacos.preparar(p.x, p.z); // o chão em volta existe antes do 1º quadro
    enquadrar();
    Jogador.redesenhar();
    Telas.esconder();
    mostrarHud(true);
    Hud.refazer();
    atualizarMedidor();
    Som.submergir(false);
    desdeSave = 0;
    if (pausadoAoEntrar) aguardar(); else retomarLaco();
  }

  function novoJogo() {
    Saves.apagarPartida();
    semMochila();
    partida = { dia: 1, hora: COMECO };
    Sistemas.novaPartida();
    Sobrevivencia.definirDificuldade(prefs.dificuldade);
    Jogador.definirCamera(prefs.camera);
    comecar(false);
  }

  function continuarPartida(p) {
    semMochila();
    partida = { dia: p.relogio.dia, hora: p.relogio.hora };
    Sistemas.novaPartida();
    Sobrevivencia.definirDificuldade(prefs.dificuldade);
    Sistemas.carregar(p.sistemas);
    if (p.acordar) porNoRetorno();
    comecar(true); // volta PAUSADO: "Toque para seguir"
  }

  function aguardar() {
    estado = 'aguardando';
    Som.mundo(0); Som.pausar(pausado());        // o mundo cala; o contexto só para na pausa de fora, e os menus se ouvem
    Sistemas.aoPausar(true);
    $('seguir-texto').textContent = t(NO_CONSOLE ? 'seguir' : 'seguirTeclado');
    $('seguir').style.display = 'flex';
    document.body.classList.add('parado');
    Palco.desenhar();
  }
  // Volta a rodar. O botão que retomou só vale de novo depois de solto: não vira tiro nem pulo.
  function retomarLaco() {
    document.body.classList.remove('parado', 'em-folha');
    estado = 'jogando';
    Entrada.exigirSoltar();
    Som.pausar(false); Som.mundo(1);
    Sistemas.aoPausar(false);
    Palco.zerarMedida();
    garantirLaco();
  }
  function seguir() {
    $('seguir').style.display = 'none';
    retomarLaco();
  }

  // ── morte e retorno (plano 30 §12.1) ────────────────────────────────────────────────────
  Eventos.ouvir('jogador-morto', function () { morreu = true; });

  /** Chão livre mais perto de (x, z), longe de tronco, pedra e parede. O pedaço tem de estar gerado. */
  function chaoLivre(x, z) {
    for (var r = 0; r <= 16; r += 1) {
      var n = r ? 8 + r * 2 : 1;
      for (var i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
        if (Colisao.livre(px, pz, 0.8)) return [px, pz];
      }
    }
    return [x, z];
  }
  function camaDeVoltar() { return typeof Historia !== 'undefined' && Historia.cerco ? null : typeof Estruturas !== 'undefined' ? Estruturas.cama : null; }
  /** Acorda na cama da base, se houver uma de pé; senão, onde o jogo começou. */
  function ondeAcorda() {
    if (camaDeVoltar()) return t('ondeCama');
    var R = typeof Historia !== 'undefined' && Historia.retorno; return R ? t('ondeZona').replace('{zona}', Mundo.nomeZona(Mundo.zona(R[0], R[1]))) : t('ondeComboio');
  }
  function porNoRetorno() {
    var c = camaDeVoltar();
    if (c) { Jogador.teleportar(c.x, c.z); Jogador.posicionar(c.x, c.z, c.rumo, c.y); return; }
    var R = retorno(); Jogador.teleportar(R[0], R[1]);
    var p = chaoLivre(R[0], R[1]);
    Jogador.posicionar(p[0], p[1], Math.PI);
  }

  /** A câmera preferida é a de quem anda a pé: a do volante não muda a escolha. */
  function lembrarCamera() { if (viva && Jogador.modo === 'ape') prefs.camera = Jogador.cam; }
  function morrer() {
    var dias = Math.max(1, partida.dia - Sobrevivencia.nasceu + 1), antes = prefs.diasMax;
    // Grava JÁ como vai acordar: fechar o jogo na tela da morte não desfaz nada nem perde a partida.
    var f = fotografia(), j = f.sistemas.jogador;
    f.relogio = { dia: partida.dia + 1, hora: ACORDA };
    var c = camaDeVoltar();
    if (j && c) { j.p = [c.x, c.y, c.z]; j.r = c.rumo; j.yaw = c.rumo + Math.PI; j.pitch = 0.15; }
    else if (j) { var R = retorno(); j.p = [R[0], Mundo.altura(R[0], R[1]), R[1]]; j.r = Math.PI / 2 + 0.2; j.yaw = Math.PI * 1.5 + 0.2; j.pitch = 0.22; }
    f.sistemas.sobrevivencia = Sobrevivencia.dadosDeAcordar(partida.dia + 1);
    f.acordar = true;
    Saves.gravarPartida(f);
    fim = { dia: partida.dia, causa: Sobrevivencia.causa, dias: dias, recorde: Math.max(antes, dias), novo: dias > antes && antes > 0 };
    prefs.diasMax = fim.recorde;
    lembrarCamera();
    Saves.gravarPrefs(prefs);
    Entrada.soltarTudo();
    caindo = QUEDA;           // o laço continua (estado 'jogando') e quem está morto não lê a entrada
  }
  function telaMorte() {
    if (estado === 'jogando') Sistemas.aoPausar(true);
    estado = 'morte';
    Entrada.soltarTudo();
    var causas = t('causas');
    function linha(nome, valor, extra) { return '<div><dt>' + Telas.escapar(nome) + '</dt><dd>' + Telas.escapar(valor) + (extra ? ' <em>' + Telas.escapar(extra) + '</em>' : '') + '</dd></div>'; }
    Telas.mostrar({
      tipo: 'morte', titulo: t('morteTitulo'), trava: 500, sub: causas[fim.causa] || causas.desconhecida,
      corpo: '<dl>' + linha(t('dia'), fim.dia) + linha(t('diasVivos'), fim.dias, fim.novo ? t('novoRecorde') : '') + linha(t('recorde'), fim.recorde) + '</dl>'
        + '<p>' + Telas.escapar(tn('morteAcorda', fim.dia + 1).replace('{onde}', ondeAcorda()) + ' ' + t(Inventario.caida ? 'perdeuMochila' : 'nadaPerdido')) + '</p>',
      itens: [{ rotulo: t('acordar'), acao: acordar }, { rotulo: t('menu'), confirmar: true, acao: function () { irTitulo(); } }],
      aoMais: acordar,
    });
  }
  function acordar() {
    partida.dia = fim.dia + 1; partida.hora = ACORDA; Clima.secar();
    if (typeof Afogados !== 'undefined') Afogados.limpar();   // o vale recomeça: os próximos nascem a 45 m ou mais
    Sobrevivencia.acordar(partida.dia);
    porNoRetorno();
    Hud.limparDanos();
    comecar(true);
    gravarPartidaAgora();
  }

  // ── telas ───────────────────────────────────────────────────────────────────────────────
  // Na reserva (o Console recusou uma vez) o título e a pausa oferecem o ⛶ para tentar de novo.
  function cantoCheia() { return temPonte() && Palco.tela !== 'full' ? function () { window.__pulsyScreen('full'); } : null; }

  function irTitulo(foco) {
    semMochila();
    estado = 'titulo';
    viva = false; fim = null;
    document.body.classList.remove('parado');
    mostrarHud(false);
    $('seguir').style.display = 'none';
    $('medidor').style.display = 'none';
    Som.submergir(false);
    Som.mundo(1); Som.pausar(pausado());
    var p = Saves.lerPartida(), itens = [];
    if (p) itens.push({ rotulo: t('continuar'), valor: function () { var s = p.sistemas.jogador.p; return resumoDe(p.relogio.dia, s[0], s[2]); }, acao: function () { var q = Saves.lerPartida(); if (q) continuarPartida(q); else novoJogo(); } });
    itens.push({ rotulo: t('novo'), confirmar: !!p, confirmarRotulo: 'novoConfirmar', acao: novoJogo });
    itens.push({ rotulo: t('opcoes'), acao: function () { opcoes(function () { irTitulo(itens.length - 2); }); } });
    itens.push({ rotulo: t('comoJogar'), acao: function () { ajuda(function () { irTitulo(itens.length - 1); }); } });
    Telas.mostrar({
      tipo: 'titulo', sub: t('subtitulo'), itens: itens, trava: 350, foco: Number.isFinite(foco) ? foco : 0, cheia: cantoCheia(),
      aoMais: function () { itens[0].acao(); }, // + começa (Continuar ou Novo jogo, o 1º da lista)
    });
    enquadrar();
    garantirLaco();
  }

  // Como jogar: o desenho de cada botão do jogo ao lado do que ele faz. Fora do Console mostra também a tecla.
  var ICONE_DA_ACAO = { andar: 'manche', olhar: 'olhar', correr: 'correr', agachar: 'agachar', pular: 'pular', camera: 'camera', atirar: 'atirar', mirar: 'mirar', recarregar: 'recarregar', 'trocar-arma': 'trocar', interagir: 'usar' };
  var TECLA_DA_ACAO = { andar: 'W A S D', correr: 'Shift', agachar: 'C', camera: 'V', recarregar: 'R', 'trocar-arma': '1 2 3 4', interagir: 'E' };
  function ajuda(voltar, pagina) {
    var P = t('ajudaPaginas'), n = Number.isFinite(pagina) ? pagina : 0, d = P[n], como = t('comoFaz'), h = '';
    if (d.acoes) {
      h += '<div class="acoes">';
      d.acoes.forEach(function (a) {
        var tecla = NO_CONSOLE ? '' : a[0] === 'pular' ? t('teclaEspaco') : TECLA_DA_ACAO[a[0]];
        h += '<div class="acao"><span class="bola">' + Telas.icone(ICONE_DA_ACAO[a[0]]) + '</span><span><strong>' + Telas.escapar(a[1]) + '</strong>'
          + (como[a[0]] ? '<small>' + Telas.escapar(como[a[0]]) + '</small>' : '') + '</span>' + (tecla ? '<kbd>' + tecla + '</kbd>' : '') + '</div>';
      });
      h += '</div>';
    }
    if (d.linhas) { h += '<div class="acoes linhas">'; d.linhas.forEach(function (a) { h += '<div class="acao">' + Telas.icone(a[0]) + '<span>' + Telas.escapar(a[1]) + '</span></div>'; }); h += '</div>'; }
    if (d.texto) h += '<p class="nota">' + Telas.escapar(d.texto) + '</p>';
    h += '<div class="paginas"><button data-virar="-1" aria-label="‹">' + Telas.icone('voltar') + '</button><span>' + (n + 1) + ' / ' + P.length + '</span><button data-virar="1" aria-label="›">' + Telas.icone('avancar') + '</button></div>';
    Telas.mostrar({
      classe: 'ajuda', titulo: d.titulo, corpo: h, voltar: voltar, botaoVoltar: true,
      virar: function (passo) { ajuda(voltar, (n + P.length + passo) % P.length); },
    });
  }

  function girar(lista, atual, passo) { return lista[(lista.indexOf(atual) + lista.length + passo) % lista.length]; }
  function simNao(v) { return t(v ? 'sim' : 'nao'); }
  var NA_ORDEM = { qualidade: ['auto', 'baixa', 'media', 'alta'], dificuldade: ['leve', 'normal', 'dura'], mao: ['direita', 'esquerda'], manche: ['flutuante', 'fixo'], mirarModo: ['alternar', 'segurar'], ima: ['auto', 'desligado', 'leve', 'forte'] };

  // Cada linha muda a preferência, aplica na hora e grava. `aplicar` roda depois da mudança.
  function linhaNivel(rotulo, campo, min, aplicar) {
    function por(v) { prefs[campo] = limitar(v, min, 10); aplicar(); Saves.gravarPrefs(prefs); }
    return { rotulo: t(rotulo), nivel: function () { return prefs[campo] / 10; }, valor: function () { return String(prefs[campo]); },
      mudar: function (p) { por(prefs[campo] + p); }, porNivel: function (k) { por(Math.round(k * 10)); } };
  }
  function linhaLista(rotulo, campo, aplicar) {
    return { rotulo: t(rotulo), valor: function () { return campo === 'ima' && prefs.ima === 'auto' ? t('imaAuto') : t(prefs[campo]); },
      mudar: function (p) { prefs[campo] = girar(NA_ORDEM[campo], prefs[campo], p); aplicar(); Saves.gravarPrefs(prefs); } };
  }
  function linhaSimNao(rotulo, campo, aplicar) {
    return { rotulo: t(rotulo), valor: function () { return simNao(prefs[campo]); }, mudar: function () { prefs[campo] = !prefs[campo]; aplicar(); Saves.gravarPrefs(prefs); } };
  }
  function nada() {}

  function opcoes(voltar, aba, foco) {
    var naPartida = viva, itens = [], k = aba === 1 ? 1 : 0;
    if (k === 0) {
      itens.push(linhaNivel('sens', 'sens', 1, aplicarControles), linhaNivel('sensMira', 'sensMira', 1, aplicarControles), linhaSimNao('inverterY', 'inverterY', aplicarControles), linhaLista('ima', 'ima', aplicarControles));
      itens.push(linhaLista('mao', 'mao', aplicarControles), linhaLista('manche', 'manche', aplicarControles), linhaLista('mirarModo', 'mirarModo', aplicarControles), linhaSimNao('atirar2', 'atirar2', aplicarControles));
    } else {
      itens.push({ rotulo: t('camera'), valor: function () { return t((naPartida ? Jogador.cam : prefs.camera) === 1 ? 'pessoa1' : 'pessoa3'); },
        mudar: function () { prefs.camera = (naPartida ? Jogador.cam : prefs.camera) === 1 ? 3 : 1; if (naPartida) { Jogador.definirCamera(prefs.camera); Palco.desenhar(); } Saves.gravarPrefs(prefs); } });
      itens.push(linhaLista('qualidade', 'qualidade', function () { Palco.escolher(prefs.qualidade); Palco.desenhar(); }));
      if (typeof Palco.sombra !== 'undefined') itens.push(linhaSimNao('sombras', 'sombra', function () { aplicarSombra(); Palco.desenhar(); }));
      itens.push(linhaSimNao('medidor', 'medidor', nada));
      // Som ligado e volume na mesma linha: 0 é desligado; subir de um som desligado no − religa no volume de antes.
      var porVol = function (v) { v = limitar(v, 0, 10); if (v > 0) prefs.vol = v; Som.volume(prefs.vol); if (Som.ligado() !== v > 0) alternarSom(); else Saves.gravarPrefs(prefs); };
      itens.push({ rotulo: t('som'), nivel: function () { return Som.ligado() ? prefs.vol / 10 : 0; }, valor: function () { return Som.ligado() ? String(prefs.vol) : '0'; },
        mudar: function (p) { porVol(Som.ligado() ? prefs.vol + p : p > 0 ? prefs.vol || 1 : 0); }, porNivel: function (k) { porVol(Math.round(k * 10)); } });
      itens.push(linhaNivel('musica', 'musica', 0, function () { Som.musica(prefs.musica); }));
      // Dificuldade: livre fora da partida (vale para a próxima); durante, só desce, e pede confirmação.
      if (naPartida) {
        var i = NA_ORDEM.dificuldade.indexOf(Sobrevivencia.dificuldade.nome), n = itens.length;
        itens.push({ rotulo: t('dificuldade'), valor: function () { return t(Sobrevivencia.dificuldade.nome); }, apagado: i <= 0, confirmar: true, confirmarRotulo: 'difBaixar',
          acao: function () { Sobrevivencia.definirDificuldade(NA_ORDEM.dificuldade[i - 1]); gravarPartidaAgora(); opcoes(voltar, 1, n); } });
      } else itens.push(linhaLista('dificuldade', 'dificuldade', nada));
      itens.push({ rotulo: t('opcoesPadrao'), confirmar: true, acao: function () { restaurarPadroes(); opcoes(voltar, 1, itens.length - 1); } });
    }
    Telas.mostrar({
      classe: 'opcoes', titulo: t('opcoes'), abas: [t('abaControles'), t('abaJogo')], aba: k, irAba: function (a) { opcoes(voltar, (a + 2) % 2); },
      itens: itens, voltar: voltar, botaoVoltar: true, foco: foco || 0, legenda: k ? t(naPartida ? 'difSoBaixa' : 'difProximo') : '',
    });
  }
  function restaurarPadroes() {
    var novo = Saves.prefsPadrao();
    novo.diasMax = prefs.diasMax;               // o recorde não é preferência
    prefs = novo;
    if (Som.ligado() !== prefs.som) Som.alternar();
    Som.volume(prefs.vol); Som.musica(prefs.musica);
    Palco.escolher(prefs.qualidade); aplicarSombra(); aplicarControles();
    if (viva) Jogador.definirCamera(prefs.camera);
    Saves.gravarPrefs(prefs);
    Palco.desenhar();
  }
  // Sensibilidade, inverter Y, canhoto, manche, mira e ímã: quem aplica é a Entrada (e o Toque).
  function aplicarControles() { if (typeof Entrada.configurar === 'function') Entrada.configurar(prefs); }
  function aplicarSombra() {
    if (typeof Palco.sombra === 'function') Palco.sombra(prefs.sombra);
    else if (typeof Palco.definirSombra === 'function') Palco.definirSombra(prefs.sombra);
    else if (typeof Palco.sombra !== 'undefined') Palco.sombra = prefs.sombra;
  }

  function abrirPausa(foco) {
    if (estado === 'jogando' || estado === 'aguardando') gravarPartidaAgora();
    if (estado === 'jogando') Sistemas.aoPausar(true);
    estado = 'pausa';
    Entrada.soltarTudo();
    $('seguir').style.display = 'none';
    $('medidor').style.display = 'none';
    document.body.classList.remove('parado');
    Som.mundo(0);
    var itens = [
      { rotulo: t('continuar'), acao: fecharPausa },
      { rotulo: t('opcoes'), acao: function () { opcoes(function () { abrirPausa(1); }); } },
      { rotulo: t('comoJogar'), acao: function () { ajuda(function () { abrirPausa(2); }); } },
      { rotulo: t('menu'), confirmar: true, acao: function () { gravarPartidaAgora(); irTitulo(); } },
      { rotulo: t('recomecar'), confirmar: true, confirmarRotulo: 'novoConfirmar', acao: novoJogo },
    ];
    var dicas = t('dicas'), obj = Hud.objetivoAtual, dica = dicas[partida.dia % dicas.length];
    Telas.mostrar({
      classe: 'pausa', titulo: t('pausa'), carimbo: t('dia') + ' ' + partida.dia, sub: Mundo.nomeZona(Mundo.zona(Jogador.pos.x, Jogador.pos.z)),
      notas: obj ? [[t('objetivo'), obj], [t('aviso'), dica]] : [[t('aviso'), dica]],
      itens: itens, voltar: fecharPausa, aoMais: fecharPausa, foco: Number.isFinite(foco) ? foco : 0, cheia: cantoCheia(),
    });
  }
  function fecharPausa() {
    Telas.esconder();
    atualizarMedidor();
    retomarLaco();
  }
  function alternarSom() {
    prefs.som = Som.alternar();
    Saves.gravarPrefs(prefs);
    if (Telas.aberta) Telas.redesenhar();
    else if (viva) Hud.aviso(t(prefs.som ? 'somLigado' : 'somDesligado'), 1.5);
  }

  function mostrarErro(msg) {
    semMochila();
    estado = 'erro'; viva = false;
    $('carregando').style.display = 'none';
    mostrarHud(false);
    Telas.mostrar({ titulo: t('erro'), texto: [msg] });
  }

  // ── entrada ─────────────────────────────────────────────────────────────────────────────
  // Só o que vale com o laço parado (menus, pausa, som). Pular, correr e câmera são AÇÕES lidas
  // pelo Jogador a cada quadro. B nunca pausa.
  function aoBotao(b) {
    if (estado === 'carregando' || estado === 'erro') return;
    if (b === 'select' && estado !== 'porta') { Entrada.apertou('mochila'); alternarSom(); return; } // − é som em qualquer tela (a mochila tem botão próprio)
    if (folha) { folha.botao(b); return; }
    if (Mochila.aberta) { Mochila.botao(b); return; }
    if (Telas.aberta) { Telas.botao(b); return; }
    if (estado === 'aguardando') { if (b === 'a' || b === 'start') seguir(); return; }
    if (estado === 'jogando' && b === 'start' && !fim) abrirPausa();   // caindo, não há o que pausar
  }
  $('seguir').addEventListener('pointerup', protegido(function (ev) { ev.stopPropagation(); if (estado === 'aguardando' && !pausado()) seguir(); }, 'seguir'));

  // ── pausa de fora (Console ou aba oculta) ───────────────────────────────────────────────
  function aplicarPausaExterna() {
    if (pausado()) {
      Entrada.soltarTudo();
      Som.pausar(true);
      if (estado === 'jogando' && fim) telaMorte();      // caindo: quem volta encontra a tela da morte, sem morrer de novo
      else if (estado === 'jogando') { gravarPartidaAgora(); aguardar(); }
      else if (estado === 'mochila') gravarPartidaAgora();   // a folha já é uma pausa: fica aberta
    } else {
      // Voltou: o jogo continua PARADO até o jogador tocar ("Toque para seguir"). O título volta a tocar.
      if (estado !== 'porta') Som.pausar(false);
      garantirLaco();
    }
  }
  /** A placa de vídeo sumiu com o jogo andando: para tudo, senão os Afogados mordem no escuro. Volta em "Toque para seguir". */
  function semVideo() { if (estado === 'jogando' && !fim) { Entrada.soltarTudo(); gravarPartidaAgora(); aguardar(); } }
  function pausaExterna(p) { pausaConsole = !!p; aplicarPausaExterna(); }
  function pausaDaAba(oculta) { pausaOculta = !!oculta; aplicarPausaExterna(); }

  // ── sessão do Console: aceita também na cabine; o pedido espera a tela cheia ─────────────
  function salvarSessao() {
    lembrarCamera();
    if (prefs) Saves.gravarPrefs(prefs);
    if (viva) {
      gravarPartidaAgora();
      return { exact: !fim, summary: resumo() }; // morto: volta acordado, que não é o mesmo ponto
    }
    var p = Saves.lerPartida();
    return { exact: true, summary: p ? resumoDe(p.relogio.dia, p.sistemas.jogador.p[0], p.sistemas.jogador.p[2]) : t('menu') };
  }
  function aplicarRetomada() {
    var p = Saves.lerPartida();
    if (p) continuarPartida(p); else irTitulo();
  }
  function retomarSessao() {
    if (Saves.existePartida() && !Saves.lerPartida()) return false; // save corrompido: o Console avisa
    if (estado === 'erro') return false;
    if (!carregado || precisaPorta()) { pedido = 'retomar'; if (estado === 'porta') abrirPorta(); return true; }
    aplicarRetomada();
    return true;
  }
  function novaSessao() {
    Saves.apagarPartida(); // a partida; as preferências ficam
    if (estado === 'erro') return;
    viva = false; fim = null;
    if (carregado) Sistemas.novaPartida();
    if (!carregado || precisaPorta()) { pedido = 'novo'; if (estado === 'porta') { abrirPorta(); redesenharParado(); } return; }
    irTitulo();
  }

  // ── início ──────────────────────────────────────────────────────────────────────────────
  function iniciar() {
    prefs = Saves.lerPrefs();
    Som.musica(prefs.musica); Som.iniciar(prefs.som, prefs.vol);
    $('carregando-marca').innerHTML = Telas.letreiro;
    $('carregando-texto').textContent = t('dicas')[Math.floor(Math.random() * t('dicas').length)];
    if (!Palco.criar($('jogo'))) { mostrarErro(t('semWebgl')); return; }
    Materiais.comecar();
    window.addEventListener('resize', protegido(redesenharParado, 'jogo-resize')); // depois do Palco, que re-mede antes
    if (window.__pulsyConsole && window.__pulsyConsole.screen === 'full') Palco.modoTela('full');
    Palco.escolher(prefs.qualidade);
    aplicarSombra();
    setTimeout(function () { montarVale(0); }, 30);   // um quadro de folga: a tela de carregar aparece antes do trabalho pesado
  }
  // A carga é em fatias, uma por tarefa: a barra anda e a página responde. A porta só aparece no fim: com ela aberta e a
  // página ocupada, o toque era atendido tarde demais, o Console já não aceitava o pedido e o jogo caía na cabine.
  var canal = typeof MessageChannel === 'function' ? new MessageChannel() : null, proxima = null, faltavam = 0;
  if (canal) canal.port1.onmessage = function () { var f = proxima; proxima = null; if (f) f(); };
  function depois(f) { if (canal && document.visibilityState === 'hidden') { proxima = f; canal.port2.postMessage(0); } else setTimeout(f, 0); } // escondida, a página só teria um passo por segundo
  function andarBarra(k) { $('carregando-barra').style.transform = 'scaleX(' + k.toFixed(3) + ')'; }
  function montarVale(passo) {
    var n = Sistemas.total, p = Jogador.pos, mais = passo + 1;
    try {
      if (passo < n) { if (Sistemas.iniciarUm(passo) === 'mais') mais = passo; andarBarra(0.1 + 0.4 * (passo + 1) / n); }   // uma vez, depois de o Palco existir
      else if (passo === n) { Sistemas.novaPartida(); Jogador.definirCamera(prefs.camera); }
      else if (passo === n + 1) {
        var faltam = Pedacos.prepararUmPouco(p.x, p.z, 24);
        faltavam = Math.max(faltavam, faltam);
        if (faltam) { mais = passo; andarBarra(0.5 + 0.4 * (1 - faltam / faltavam)); }
      } else if (passo === n + 2) {
        Jogador.redesenhar();
        if (typeof Efeitos !== 'undefined' && typeof Efeitos.preparar === 'function') Efeitos.preparar();
        andarBarra(0.95);
      } else if (passo === n + 3) {
        ensaio(true);
        Materiais.esperar(protegido(function () { Palco.compilar(protegido(function () { montarVale(mais); }, 'compilar')); }, 'materiais'));
        return;
      } else {
        Palco.aquecer();          // o que ainda está escondido compila agora, não no primeiro tiro
        ensaio(false);
        carregado = true; setTimeout(adiantar, 400);
        $('carregando').style.display = 'none';
        if (precisaPorta()) { abrirPorta(); Jogador.cameraVitrine(0); redesenharParado(); } else atravessar();
        return;
      }
    } catch (e) { mostrarErro(e && e.message ? e.message : String(e)); return; }
    depois(function () { montarVale(mais); });
  }

  function ensaio(sim) { try { Leitura.ensaiar(sim ? ['oficial', 1] : null); Diario.ensaiar(sim); Mochila.ensaiar(sim); if (!sim) Leitura.ensaiarResto(); } catch (e) { if (window.console) console.warn('[ensaio]', e && e.message); } }
  // O resto da carga (Sistemas.deixar) anda uns 5 ms por vez com o título, a mochila ou a pausa na tela; jogando, só com o jogador e a vista parados
  // há 1,5 s e de mãos livres (quem vasculha está parado, e o anel engasgava). Espera a tela assentar meio segundo a cada troca.
  var quieto = { x: 0, z: 0, yaw: 0, pitch: 0, e: '', desde: 0 };
  function adiantar() {
    var p = Jogador.pos, jogando = estado === 'jogando', agora = performance.now();
    if (estado !== quieto.e || (jogando && (Math.hypot(p.x - quieto.x, p.z - quieto.z) + Math.abs(Jogador.yaw - quieto.yaw) + Math.abs(Jogador.pitch - quieto.pitch) > 0.02 || Hud.ocupado))) { quieto.e = estado; quieto.desde = agora; }
    quieto.x = p.x; quieto.z = p.z; quieto.yaw = Jogador.yaw; quieto.pitch = Jogador.pitch;
    if (pausado() || estado === 'erro' || agora - quieto.desde < (jogando ? 1500 : 500)) Sistemas.pararDeixada(); else if (!Sistemas.umaDeixada(jogando && agora - quieto.desde < 6000)) return; // as que não se dividem esperam mais
    setTimeout(adiantar, 50);
  }

  function info() {
    var i = Palco.info();
    var p = Jogador.pos;
    i.pedacos = Pedacos.total; i.afogados = typeof Afogados !== 'undefined' ? Afogados.ativos : 0; i.zona = Mundo.zona(p.x, p.z); i.camera = Jogador.cam;
    return i;
  }

  return {
    iniciar: iniciar, aoBotao: aoBotao, mudouTela: mudouTela, pausaExterna: pausaExterna, semVideo: semVideo, pausaDaAba: pausaDaAba,
    salvarSessao: salvarSessao, /** Pede a mochila (fonte vazia) ou a lista de um recipiente; abre no fim do passo. */
    /** Abre outra folha { abre(fim), botao(b), some() }: já, se a mochila está aberta; senão, no fim do passo. */
    abrirFolha: function (f) { if (estado === 'mochila') mostrarFolha(f); else pedeFolha = f; },
    abrirMochila: function (fonte) { pedeMochila = { fonte: fonte || null }; },
    retomarSessao: retomarSessao, novaSessao: novaSessao, info: info,
    /** O fim da história: os dias desta vida entram no recorde. Devolve { dias, recorde, novo }. */
    fechouHistoria: function () { var d = Math.max(1, partida.dia - Sobrevivencia.nasceu + 1), a = prefs.diasMax; prefs.diasMax = Math.max(a, d); Saves.gravarPrefs(prefs); return { dias: d, recorde: prefs.diasMax, novo: d > a && a > 0 }; },
    gravarAoSair: function () { gravarPartidaAgora(); if (prefs) { lembrarCamera(); Saves.gravarPrefs(prefs); } },
    /** { dia, hora }: só leitura. */
    get relogio() { return partida; },
    get estado() { return estado; }, get prefs() { return prefs; },
    // Só para testes automáticos (window.__PULSY_TEST__ definido antes da página carregar).
    teste: {
      teleportar: function (x, z) { Jogador.teleportar(x, z); Hud.refazer(); atualizarMedidor(); Palco.desenhar(); },
      relogio: function (dia, hora) { if (Number.isFinite(dia)) partida.dia = dia; if (Number.isFinite(hora)) partida.hora = hora; return { dia: partida.dia, hora: partida.hora }; },
      prefs: function () { return JSON.parse(JSON.stringify(prefs)); },
      fila: function () { while (Sistemas.umaDeixada()) { /* quem espera no título encontra tudo pronto */ } },
      umaDaFila: function () { return Sistemas.umaDeixada(); },
      chaoLivre: chaoLivre, reserva: function () { return reserva; },
      avancar: function (segundos) { var n = Math.round(segundos * 30); for (var i = 0; i < n && estado === 'jogando'; i++) passo(1 / 30); Palco.desenhar(); },
      olharPara: function (yaw, pitch, cam) { if (cam) Jogador.definirCamera(cam); Jogador.olharPara(yaw, pitch); Palco.desenhar(); },
      qualidade: function (nome) { Palco.escolher(nome); Palco.desenhar(); },
      posicao: function () { var p = Jogador.pos; return [p.x, p.y, p.z]; },
      olhar: function () { return { yaw: Jogador.yaw, pitch: Jogador.pitch, cam: Jogador.cam, rumo: Jogador.rumo, corpoVisivel: Jogador.cam === 3 }; },
      mundo: function (x, z) { return { altura: Mundo.altura(x, z), zona: Mundo.zona(x, z) }; },
      pedacos: function () { return { total: Pedacos.total, gerados: Pedacos.gerados, descartados: Pedacos.descartados, pendentes: Pedacos.pendentes, formas: Colisao.total }; },
      sistemas: function () { return Sistemas.nomes(); },
      amostrar: function () { return Palco.amostrar(); },
      /** Mede o jogo sem uma parte: desligar('agua') tira da tela as malhas com esse nome e para o sistema de mesmo nome.
       *  desligar('agua', false) devolve. Malha que nascer depois não entra: chame de novo. Nomes: quemDesenha() e sistemas(), mais 'hud' e 'toque'. */
      desligar: function (nome, sim) {
        var n = 0, fora = sim !== false;
        if (nome === 'hud' || nome === 'toque') { $(nome).style.visibility = fora ? 'hidden' : ''; return 1; }
        Palco.cena.traverse(function (o) { if ((o.name || (o.parent && o.parent.name) || '').indexOf(nome) === 0 || (o.material && o.material.name === nome)) { if (fora) o.layers.set(31); else o.layers.set(0); n++; } });
        if (Sistemas.nomes().indexOf(nome) >= 0) Sistemas.calar(nome, fora);
        return n;
      },
      // Quem gasta as chamadas de desenho neste quadro: { nome: [vezes, triângulos] }.
      quemDesenha: function () {
        var R = {}, guardados = [];
        Palco.cena.traverse(function (o) {
          if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return;
          var antes = o.onBeforeRender; guardados.push(o, antes);
          o.onBeforeRender = function (r, c, k, g, m) {
            var n = o.name || (o.parent && o.parent.name) || '?', q = R[n + ' / ' + (m.name || m.type)] || (R[n + ' / ' + (m.name || m.type)] = [0, 0]);
            q[0]++; q[1] += Math.round((Math.min(g.index ? g.index.count : g.attributes.position.count, g.drawRange.count) / 3) * (o.isInstancedMesh ? o.count : 1));
            antes.apply(o, arguments);
          };
        });
        Palco.desenhar();
        for (var i = 0; i < guardados.length; i += 2) guardados[i].onBeforeRender = guardados[i + 1];
        return R;
      },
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
