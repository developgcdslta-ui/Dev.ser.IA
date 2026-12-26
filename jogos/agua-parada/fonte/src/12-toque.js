// Toque: os botões de toque do PRÓPRIO jogo, o controle principal (o jogo é feito para a tela cheia).
// Manche flutuante de um lado, arrastar do outro para olhar, e um conjunto de botões por modo do jogador
// (a pé, veículo, construção). Cada ação tem o seu botão e responde ao ENCOSTAR, nunca ao soltar.
//
// Vários dedos: cada um ganha um papel ao encostar (manche, olhar ou o botão em que nasceu) e fica com ele
// até levantar. O dedo do Atirar também gira a mira ao arrastar. Medidas e curvas: plano 40 §2.1 e §7.
// O HTML e o CSS dos botões são da casca; aqui nascem por código os atalhos de arma, a munição tocável e o
// segundo Atirar (classes `t-...`), a não ser que a casca já traga elementos com o mesmo `data-acao`.
var Toque = (function () {
  // Botões à mostra por modo: a chave é a ação do botão (data-acao) ou, sem ela, o botão lógico.
  var CONJUNTOS = {
    ape: { a: 'Atirar', mirar: 'Mirar', recarregar: 'Recarregar', agachar: 'Agachar', pular: 'Pular', interagir: 'Interagir',
      camera: 'Câmera', mochila: 'Mochila', start: 'Pausar' },
    veiculo: { acelerar: 'Acelerar', frear: 'Frear', 'freio-de-mao': 'Freio de mão', buzina: 'Buzina', 'olhar-tras': 'Olhar para trás', sair: 'Sair', camera: 'Câmera', mochila: 'Mochila', start: 'Pausar' },
    construcao: { colocar: 'Colocar', girar: 'Girar', ferramenta: 'Ferramenta', 'peca-anterior': 'Peça anterior', 'peca-proxima': 'Próxima peça', catalogo: 'Catálogo', 'sair-obra': 'Sair da obra',
      interagir: 'Interagir', camera: 'Câmera', start: 'Pausar' },
  };
  var CORRER_EM = 80, ACOMPANHA = 90, CURSO = 52, ZONA_MORTA = 6; // px de desenho (× k)
  var modo = 'ape', k = 1;          // k = escala do desenho: altura / 411, entre 0,85 e 1,3
  var opcoes = { esquerda: false, fixo: false, atirar2: false, segurarMira: false };
  var camada = null, manche = null, bolinha = null, atalhos = [], municao = null, atirar2 = null;

  function chave(el) { return el.getAttribute('data-acao') || el.getAttribute('data-pulsy-button'); }
  function novo(tag, classe, pai) { var el = document.createElement(tag); el.className = classe; pai.appendChild(el); return el; }

  /** Mostra só os botões do conjunto do modo e atualiza o nome de cada um. */
  function trocar(m) {
    var conjunto = CONJUNTOS[m];
    if (!conjunto) return;
    modo = m;
    var botoes = $('toque').querySelectorAll('.botao');
    for (var i = 0; i < botoes.length; i++) {
      var nome = conjunto[chave(botoes[i])];
      botoes[i].style.display = nome ? '' : 'none';
      if (nome) botoes[i].setAttribute('aria-label', nome);
    }
    if (manche) manche.classList.toggle('volante', m === 'veiculo');
    if (camada) { soltarDedos(); if (opcoes.esquerda) espelhar(); }
    mostrarBarra();
  }
  /** Ação contextual: com rótulo o botão aparece; sem alvo ('' ou nada) ele não existe e a área volta a ser de olhar. */
  function contexto(rotulo) {
    var el = $('toque').querySelector('[data-acao="interagir"]');
    if (!el) return;
    el.hidden = !rotulo;
    if (!rotulo) return;
    var texto = el.querySelector('[data-rotulo]') || el;
    texto.textContent = rotulo; el.setAttribute('aria-label', rotulo);
    if (opcoes.esquerda) espelhar();
  }

  // ── ponteiro do mouse (só no navegador) ──────────────────────────────────────────────────
  // Um clique sem arrastar prende o ponteiro: o mouse passa a olhar direto. É um pedido, não uma exigência:
  // recusado (ou fora do navegador), arrastar com o botão esquerdo continua olhando. Esc solta e pausa.
  var soltamosNos = false;
  function preso() { return !!document.pointerLockElement && document.pointerLockElement === $('toque'); }
  function prenderPonteiro() {
    var el = $('toque');
    if (NO_CONSOLE || preso() || typeof el.requestPointerLock !== 'function' || Telas.aberta) return;
    try {
      var p = el.requestPointerLock();
      if (p && typeof p.catch === 'function') p.catch(function () { /* recusado: segue no arrasto */ });
    } catch (e) { /* sem trava: segue no arrasto */ }
  }
  function soltarPonteiro() {
    if (!preso() || !document.exitPointerLock) return;
    soltamosNos = true;
    try { document.exitPointerLock(); } catch (e) { /* já solto */ }
  }
  document.addEventListener('pointerlockchange', protegido(function () {
    if (preso()) { soltamosNos = false; return; }
    if (!soltamosNos && !Telas.aberta) Entrada.pausar(); // o navegador engole o Esc que solta o ponteiro
    soltamosNos = false;
  }, 'ponteiro'));
  // Mouse: esquerdo atira, direito segura a mira. `buttons` diz os que estão apertados, inclusive o segundo.
  var botoesMouse = 0, andouMouse = 0, mouseX = 0, mouseY = 0;
  function lerMouse(ev) {
    var b = ev.buttons;
    if (modo === 'construcao') { if ((b & 1) !== (botoesMouse & 1)) Entrada.acaoDireta('colocar', !!(b & 1)); if ((b & 2) !== (botoesMouse & 2)) Entrada.acaoDireta('girar', !!(b & 2)); botoesMouse = b; return; }
    if (modo === 'veiculo') { if ((b & 2) !== (botoesMouse & 2)) Entrada.acaoDireta('olhar-tras', !!(b & 2)); botoesMouse = b; return; }
    if ((b & 1) !== (botoesMouse & 1)) Entrada.acaoDireta('atirar', !!(b & 1));
    if ((b & 2) !== (botoesMouse & 2)) Entrada.prender('mirar', !!(b & 2));
    botoesMouse = b;
  }
  function soltarMouse() { if (botoesMouse) { Entrada.acaoDireta('atirar', false); Entrada.prender('mirar', false); botoesMouse = 0; } }

  // ── olhar com o dedo ─────────────────────────────────────────────────────────────────────
  // 0,0055 rad por pixel, de 0,7 vez (dedo devagar: mira fina) a 1,6 (dedo rápido: vira o corpo).
  var olhar = { id: null, x: 0, y: 0, t: 0, novo: false };
  function nascer(dedo, ev) { dedo.novo = true; dedo.id = ev.pointerId; dedo.x = ev.clientX; dedo.y = ev.clientY; dedo.t = ev.timeStamp || 0; }
  function girar(dedo, ev, vezes) {
    var dx = ev.clientX - dedo.x, dy = ev.clientY - dedo.y, t = ev.timeStamp || 0, dt = Math.max(4, t - dedo.t);
    dedo.x = ev.clientX; dedo.y = ev.clientY; dedo.t = t;
    var anda = Math.sqrt(dx * dx + dy * dy), g = 0.0055 / k * limitar(0.7 + anda / k / dt * 1000 / 1200, 0.7, 1.6) * vezes;
    // O navegador do celular pode segurar os primeiros pixels do arrasto (até uns 14) e entregar todos de uma vez: deles só
    // vale o que o dedo andou em dois quadros, senão a mira dá um pulo de 2° ao começar.
    if (dedo.novo && dt > 34 && anda > 0) g *= 1 - Math.min(1, 14 * k / anda) * (1 - 34 / dt);
    dedo.novo = false;
    Entrada.arrastar(dx * g, dy * g * 0.75);
  }

  // ── manche ───────────────────────────────────────────────────────────────────────────────
  var pau = { id: null, x: 0, y: 0, fora: false, tempo: 0, correndo: false, armado: true };
  function por(x, y) { manche.style.left = x + 'px'; manche.style.top = y + 'px'; }
  function correr(v) {
    if (pau.correndo === v) return;
    pau.correndo = v;
    Entrada.acaoDireta('correr', v);
    manche.classList.toggle('correndo', v);
  }
  function pegarManche(ev) {
    pau.id = ev.pointerId; pau.fora = false; pau.tempo = 0; pau.armado = true;
    if (opcoes.fixo) { pau.x = opcoes.esquerda ? window.innerWidth - 120 * k : 120 * k; pau.y = window.innerHeight - 111 * k; }
    else { pau.x = ev.clientX; pau.y = ev.clientY; }
    por(pau.x, pau.y);
    manche.style.display = 'block'; bolinha.style.transform = '';
    if (opcoes.fixo) moverManche(ev);
  }
  // No veículo o manche é um volante: só o eixo X, curso de 64 px. A base acompanha o dedo que passa do fim, para a
  // volta responder na hora.
  function girarVolante(ev) {
    var curso = 64 * k, dx = ev.clientX - pau.x, m = ZONA_MORTA * k;
    if (Math.abs(dx) > curso * 1.12) { pau.x += dx - (dx < 0 ? -1 : 1) * curso * 1.12; dx = ev.clientX - pau.x; por(pau.x, pau.y); }
    dx = limitar(dx, -curso, curso);
    var u = Math.max(0, (Math.abs(dx) - m) / (curso - m));
    Entrada.mancheToque((dx < 0 ? -1 : 1) * Math.pow(u, 1.25), 0);
    bolinha.style.transform = 'translate(' + dx + 'px,0)';
  }
  function moverManche(ev) {
    if (modo === 'veiculo') { girarVolante(ev); return; }
    var dx = ev.clientX - pau.x, dy = ev.clientY - pau.y, d = Math.sqrt(dx * dx + dy * dy);
    pau.fora = d > CORRER_EM * k;
    if (!pau.fora) { pau.tempo = 0; pau.armado = true; }
    if (pau.correndo && d < CURSO * 0.5 * k) correr(false);   // trouxe o dedo de volta ao meio: parou de correr
    // passou do anel: a base acompanha, para o polegar nunca ficar sem volta
    if (d > ACOMPANHA * k && !opcoes.fixo) { var sobra = 1 - ACOMPANHA * k / d; pau.x += dx * sobra; pau.y += dy * sobra; por(pau.x, pau.y); }
    var curso = CURSO * k, morta = ZONA_MORTA * k, c = Math.min(d, curso);
    if (d > 0) { dx *= c / d; dy *= c / d; }
    // curva: o começo é mais fino (andar devagar faz menos barulho) e o fim do curso dá tudo
    var u = c > morta ? (c - morta) / (curso - morta) : 0, f = c > 0 ? Math.pow(u, 1.3) / c : 0;
    Entrada.mancheToque(dx * f, dy * f);
    bolinha.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  }
  function soltarManche() {
    pau.id = null; pau.fora = false; pau.tempo = 0;
    Entrada.mancheToque(0, 0);
    correr(false);
    if (manche) manche.style.display = 'none';
  }
  function soltarDedos() {
    if (pau.id !== null) soltarManche();
    olhar.id = null; Entrada.segurarOlhar(false); soltarMouse();
    if (!camada) return;
    var el = camada.querySelectorAll('.apertado');
    for (var i = 0; i < el.length; i++) el[i].classList.remove('apertado');
  }

  // ── atalhos e munição ────────────────────────────────────────────────────────────────────
  // Silhuetas próprias, num quadro de 32 × 20. Uma por família: arma parecida usa a mesma.
  var DESENHOS = {
    pistola: 'M4 5h22v5H15l-1 3h-3l-2 6H4l2-9H4z',
    revolver: 'M3 6h11l1-1h12v4H17v3h-5l-3 7H4l3-9H3z',
    submetralhadora: 'M2 6h20v2h7v2h-7v2h-5l1 7h-4l-1-7h-3l-2 5H4l2-5H2z',
    escopeta: 'M1 9l8-2h22v2H20v2h-9l-2 1-7 3z',
    fuzil: 'M1 8l7-1 2-2h10v2h11v2H21v1h-4l1 6h-4l-1-6h-3l-1 3H7l1-3-7 3z',
    besta: 'M1 9h22c0-3-2-5-4-6l1-1c5 2 6 6 6 8s-1 6-6 8l-1-1c2-1 4-3 4-6H9l-2 3H2z',
    'lanca-chamas': 'M2 5h8v11H2zM11 8h13v3H15l-1 5h-3zM25 9l6-3-2 3 2 3z',
    'lanca-granadas': 'M1 7h6V5h20v6h-9l-1 5h-3l-1-5H9l-2 4H3z',
    'pe-de-cabra': 'M3 17L22 5c2-2 5-3 7-1l-1 3c-2-1-3-1-5 1L5 19z',
    bastao: 'M3 16L25 3c3-1 5 2 3 4L6 19z', facao: 'M3 17l5-4L26 3l2 1-2 5L11 16l-6 3z',
    machado: 'M4 17L20 6l-2-3c4-2 9 0 10 5l-4 3-2-3L6 19z', granada: 'M13 2h6l5 2 1 7-2 1-1-6-3-1v2c3 1 5 3 5 6 0 4-3 6-7 6s-7-2-7-6c0-3 2-5 5-6V4h-2z',
    'garrafa-incendiaria': 'M14 6h4v3c3 1 4 3 4 5v4c0 1-1 2-2 2h-8c-1 0-2-1-2-2v-4c0-2 1-4 4-5zM16 5c-2-1-2-3 0-5 0 1 3 2 2 4 1 0 1-1 1-1 1 2 0 3-1 3z',
    'isca-sonora': 'M12 1l3 2-4 3-1-2zM20 1l-3 2 4 3 1-2zM16 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM15 7v5l4 2 1-1-3-2V7zM10 18l-2 2h3l1-1zM22 18l2 2h-3l-1-1zM5 7L3 6c-2 3-2 7 0 10l2-1c-1-2-1-6 0-8zM27 7l2-1c2 3 2 7 0 10l-2-1c1-2 1-6 0-8z',
    maos: 'M9 8h3V3h2v5h1V2h2v6h1V3h2v6h1V5h2v8c0 4-3 6-6 6-4 0-5-2-6-4L7 11l2-1z',
  };
  var PARECE = { 'arma-de-cano': 'escopeta', 'rifle-de-caca': 'fuzil' };
  function desenho(id) {
    return '<svg viewBox="0 0 32 20" width="70%" aria-hidden="true" style="display:block;margin:0 auto;pointer-events:none"><path fill="currentColor" d="' + (DESENHOS[PARECE[id] || id] || DESENHOS.maos) + '"/></svg>';
  }
  var ESTILO = '.t-atalho{position:absolute;bottom:calc(12px*var(--k) + env(safe-area-inset-bottom));width:calc(44px*var(--k));height:calc(44px*var(--k));padding:0;'
    + 'border-radius:10px;border:2px solid rgba(255,255,255,.22);background:rgba(10,14,18,.42);color:rgba(255,255,255,.72);font:700 12px/1 system-ui,sans-serif;touch-action:none;transition:border-color .12s,background .12s}'
    + '.t-atalho .n{position:absolute;left:4px;top:3px;font-size:12px;opacity:.6}.t-atalho .q{display:block;height:12px;font-size:12px;margin-top:1px}'
    + '.t-atalho svg{margin-top:calc(9px*var(--k) - 2px)!important}.t-atalho.vazio{opacity:.35}'
    + '.t-atalho.na-mao{border-color:#ffc43d;color:#fff;background:rgba(40,32,12,.6)}.t-atalho.sem-bala .q{color:#ff8a6b}.t-atalho.apertado{border-color:#fff}'
    + '.t-municao{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(56px*var(--k) + env(safe-area-inset-bottom));min-width:calc(194px*var(--k));height:calc(30px*var(--k));padding:0;'
    + 'border:0;background:none;color:#fff;font:700 15px/1 system-ui,sans-serif;text-shadow:0 1px 3px #000,0 0 2px #000;touch-action:none;white-space:nowrap}'
    + '.t-municao .nome{font-weight:600;font-size:12px;opacity:.75;margin-right:8px}.t-municao .res{opacity:.7;font-size:13px}.t-municao.pouca .pen{color:#ff8a6b}'
    + '.t-municao .anel{position:absolute;left:50%;bottom:2px;height:3px;width:60%;margin-left:-30%;border-radius:3px;background:rgba(255,255,255,.2);overflow:hidden;opacity:0}'
    + '.t-municao .anel i{display:block;height:100%;width:100%;background:#ffc43d;transform-origin:0 50%;transform:scaleX(0)}.t-municao.carregando .anel{opacity:1}'
    // cada um na sua camada: sem isto, o passo do anel repinta o painel inteiro (no S10+, 30 em vez de 60 quadros ao recarregar)
    + '#toque .botao.rec .anel,#toque .t-municao .anel,#toque .t-municao .anel i{will-change:transform}'
    // comendo, bebendo ou se curando em 1ª pessoa, a barra sai da frente do item; os botões continuam valendo
    + '#toque .t-atalho,#toque .t-municao{will-change:opacity}.t-atalho,.t-municao{transition:opacity .18s}body.com-item #toque .t-atalho,body.com-item #toque .t-municao{opacity:.12}'
    + '.t-atirar2{position:absolute;left:calc(16px*var(--k) + env(safe-area-inset-left));top:calc(160px*var(--k));width:calc(56px*var(--k));height:calc(56px*var(--k));border-radius:50%;padding:0;'
    + 'border:2px solid rgba(255,255,255,.35);background:rgba(0,0,0,.28);color:#fff;touch-action:none}.t-atirar2.apertado{border-color:#fff;transform:scale(1.08)}'
    + '.t-folga{position:absolute;inset:-9px;border-radius:50%}';

  // ── botões do veículo ────────────────────────────────────────────────────────────────────
  // Nascem aqui, com as medidas do plano 40 §2.4: pedais do lado do polegar, o resto num arco acima deles. Mesma cara
  // dos da casca (classe `botao`). Na bicicleta o freio de mão vira "pedalar forte".
  var PEDAL = '<path d="M8 3h8l1.5 17a1.5 1.5 0 0 1-1.500 1.500h-8A1.500 1.500 0 0 1 6.500 20z"/><path d="M9 8h6M8.700 12h6.600M8.400 16h7.200"/>', FREIO = '<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M8 10v5M12 10v5M16 10v5"/>';
  var DO_VEICULO = [
    ['acelerar', 've', PEDAL, 42, 57, 84, 42], ['frear', 've', FREIO, 156, 35, 66, 36], ['freio-de-mao', 've', '', 164, 112, 50, 28],
    ['buzina', 've', '<path d="M4 9.500v5h3.500L13 19V5L7.500 9.500z"/><path d="M16 9a4.500 4.500 0 0 1 0 6M18.700 6.500a8 8 0 0 1 0 11"/>', 12, 157, 48, 27], ['olhar-tras', 've', '<path d="M4 6.500h16v8.500H4z"/><path d="M12 15v3M9 9.500h6M9 9.500l2-1.700M9 9.500l2 1.700"/>', 82, 157, 48, 27],
    ['sair', 've ve-sair', '<path d="M13 4H6v16h7M10.500 12H20M16.500 8.500L20 12l-3.500 3.500"/>', 188, 167, 0, 22],
  ];
  var MAO = '<circle cx="12" cy="12" r="6.500"/><path d="M10.500 15.200V8.800h2.200a1.900 1.900 0 0 1 0 3.900h-2.200M3.800 6.500a10 10 0 0 0 0 11M20.200 6.500a10 10 0 0 1 0 11"/>', FORTE = '<path d="M5 13l7-7 7 7M5 19l7-7 7 7"/>';
  var ESTILO_VE = '#toque .botao.ve svg{display:block;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;pointer-events:none;filter:drop-shadow(0 1px 1px rgba(0,0,0,.6))}'
    + '#toque .botao.ve.apertado svg{filter:none}#toque .botao.ve-sair{border-radius:6px;gap:calc(7px*var(--k));font-size:calc(16px*var(--k));font-family:var(--letra);font-weight:800;}'
    + '#toque .botao.ve-sair .anel-sair{position:absolute;left:0;bottom:-2px;height:4px;width:0;background:var(--placa)}#toque .botao.ve-sair.pular.apertado{color:var(--tinta);background:var(--creme)}#toque .botao.ve-sair.pular.apertado .anel-sair{width:100%;transition:width .6s linear}'
    + '#manche.volante{width:calc(196px*var(--k));height:calc(60px*var(--k));margin:calc(-30px*var(--k)) 0 0 calc(-98px*var(--k));border-radius:calc(30px*var(--k));background:linear-gradient(90deg,rgba(8,14,12,.42),rgba(8,14,12,.12) 50%,rgba(8,14,12,.42))}'
    + '#manche.volante::before{content:"";position:absolute;left:50%;top:18%;bottom:18%;width:2px;margin-left:-1px;background:rgba(240,233,212,.4)}';
  function criarBotoesDoVeiculo() {
    var css = document.createElement('style'), i; css.textContent = ESTILO_VE; document.head.appendChild(css);
    for (i = 0; i < DO_VEICULO.length; i++) {
      var D = DO_VEICULO[i], el = novo('button', 'botao ' + D[1], camada), lado = D[5] ? 'calc(' + D[5] + 'px*var(--k))' : '';
      el.setAttribute('data-acao', D[0]);
      el.style.cssText = 'right:calc(' + D[3] + 'px*var(--k) + env(safe-area-inset-right));bottom:calc(' + D[4] + 'px*var(--k) + env(safe-area-inset-bottom));width:' + (lado || 'calc(120px*var(--k))') + ';height:' + (lado || 'calc(48px*var(--k))') + (i === 0 ? ';border-width:3px;border-color:rgba(240,233,212,.7)' : '');
      el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:calc(' + D[6] + 'px*var(--k));height:calc(' + D[6] + 'px*var(--k))">' + (D[2] || MAO) + '</svg>' + (D[0] === 'sair' ? '<span data-texto>Sair</span><i class="anel-sair"></i>' : '');
    }
  }
  /** Entrou num veículo: na bicicleta o botão do freio de mão é o de pedalar forte. */
  function veiculo(id, sair, forte) {
    var el = camada && camada.querySelector('.botao[data-acao="freio-de-mao"]'); if (!el) return;
    el.querySelector('svg').innerHTML = id === 'bicicleta' ? FORTE : MAO; el.setAttribute('aria-label', id === 'bicicleta' ? forte : 'Freio de mão'); rotuloSair(sair);
  }
  function rotuloSair(s) {
    var el = camada && camada.querySelector('.botao[data-acao="sair"]'); if (!el) return;
    el.querySelector('[data-texto]').textContent = s; el.setAttribute('aria-label', s); el.classList.toggle('pular', typeof Veiculos !== 'undefined' && Veiculos.velocidade > 2);
  }

  // ── [BASE] botões da construção (plano 40 §2.3) ──────────────────────────────────────────
  // Colocar fica no lugar do Atirar e, como ele, gira a mira ao arrastar. O que está escrito neles é da 66-base.
  // [ação, desenho, da direita, de baixo, largura, altura, tamanho do ícone]
  var DA_OBRA = [
    ['colocar', '<path d="M3 21l8.500-8.500M9 6l3.500-3.500 9 4.500-2.500 2.500-2-.5-2.500 2.500L10 8z"/>', 54, 57, 76, 76, 38], ['girar', '<path d="M20 12a8 8 0 1 1-2.500-5.800M20.500 2.500v4.500H16"/>', 78, 147, 56, 56, 30],
    ['ferramenta', '<path d="M4 7h13l-3-3M20 17H7l3 3"/>', 12, 143, 48, 48, 26], ['peca-anterior', '<path d="M15 4l-8 8 8 8"/>', 491, 12, 44, 44, 24], ['catalogo', '', 343, 12, 142, 44, 0],
    ['peca-proxima', '<path d="M9 4l8 8-8 8"/>', 293, 12, 44, 44, 24], ['sair-obra', '<path d="M13 4H6v16h7M10.500 12H20M16.500 8.500L20 12l-3.500 3.500"/>', 144, 12, 84, 44, 20],
  ];
  function criarBotoesDaObra() {
    for (var i = 0; i < DA_OBRA.length; i++) {
      var D = DA_OBRA[i], el = novo('button', 'botao ve ob ob-' + D[0], camada);
      el.setAttribute('data-acao', D[0]);
      el.style.cssText = 'right:calc(' + D[2] + 'px*var(--k) + env(safe-area-inset-right));bottom:calc(' + D[3] + 'px*var(--k) + env(safe-area-inset-bottom));width:calc(' + D[4] + 'px*var(--k));height:calc(' + D[5] + 'px*var(--k))';
      el.innerHTML = (D[6] ? '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:calc(' + D[6] + 'px*var(--k));height:calc(' + D[6] + 'px*var(--k))">' + D[1] + '</svg>' : '') + '<span data-texto></span>';
    }
  }

  function criarBarra() {
    var css = document.createElement('style'); css.textContent = ESTILO; document.head.appendChild(css);
    for (var i = 1; i <= 4; i++) {
      var el = camada.querySelector('[data-acao="atalho-' + i + '"]');
      if (!el) {
        el = novo('button', 't-atalho', camada);
        el.setAttribute('data-acao', 'atalho-' + i);
        el.style.left = 'calc(50% + ' + (-97 + (i - 1) * 50) + 'px * var(--k))';
      }
      atalhos.push(el);
      ligarBotao(el);
    }
    municao = document.getElementById('municao');
    if (!municao) {
      municao = novo('button', 't-municao', camada);
      municao.innerHTML = '<span class="nome"></span><span class="pen"></span><span class="res"></span><span class="anel"><i></i></span>';
    }
    municao.setAttribute('data-acao', 'recarregar');
    municao.setAttribute('aria-label', 'Munição: tocar recarrega');
    ligarBotao(municao);
    atirar2 = novo('button', 't-atirar2', camada);
    atirar2.setAttribute('data-pulsy-button', 'a'); atirar2.setAttribute('aria-label', 'Atirar'); atirar2.style.display = 'none';
    atirar2.innerHTML = '<svg viewBox="0 0 24 24" width="56%" style="display:block;margin:auto;pointer-events:none"><path fill="none" stroke="currentColor" stroke-width="2" d="M12 2v6M12 16v6M2 12h6M16 12h6"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>';
    ligarBotao(atirar2);
  }
  // O que está escrito na barra: só se mexe no DOM quando muda.
  var escrito = { ids: ['', '', '', ''], q: [-2, -2, -2, -2], mao: '', pen: -2, res: -2, nome: '', carga: -1 };
  var arma = {}, relogioBarra = 0;
  function mostrarBarra() {
    var v = modo === 'ape' && typeof Armas !== 'undefined';
    for (var i = 0; i < atalhos.length; i++) atalhos[i].style.display = v ? '' : 'none';
    if (municao) municao.style.display = v ? '' : 'none';
    if (atirar2) atirar2.style.display = v && opcoes.atirar2 ? '' : 'none';
  }
  function texto(el, classe, t) { var e = el.querySelector('.' + classe); if (e) e.textContent = t; }
  function atualizarBarra(dt) {
    if (!municao || typeof Armas === 'undefined' || modo !== 'ape') return;
    relogioBarra -= dt;
    Armas.estado(arma);
    var c = arma.recarregando > 0 ? Math.round(arma.recarregando * 40) : -1;
    lancando(arma.arremesso ? arma.preparando ? 2 : 1 : 0);
    if (c !== escrito.carga) {
      escrito.carga = c; municao.classList.toggle('carregando', c >= 0);
      var b = municao.querySelector('.anel i'); if (b) b.style.transform = 'scaleX(' + Math.max(0, c) / 40 + ')';
    }
    if (relogioBarra > 0 && arma.id === escrito.mao && arma.pente === escrito.pen) return;
    relogioBarra = 0.15;
    if (arma.nome !== escrito.nome || arma.pente !== escrito.pen || arma.reserva !== escrito.res) {
      escrito.nome = arma.nome; escrito.pen = arma.pente; escrito.res = arma.reserva;
      texto(municao, 'nome', arma.id === 'maos' || arma.nome === 'Mãos' ? '' : arma.nome); texto(municao, 'pen', arma.arremesso ? '× ' + arma.pente : arma.corpo ? '' : arma.pente); texto(municao, 'res', arma.corpo ? '' : ' / ' + arma.reserva);
      municao.classList.toggle('pouca', !arma.corpo && arma.pente <= arma.tamanho * 0.25);
    }
    var mudouMao = arma.id !== escrito.mao; escrito.mao = arma.id;
    for (var i = 0; i < atalhos.length; i++) {
      var id = Armas.atalho(i) || '', q = id ? Armas.balas(id) : -1, el = atalhos[i];
      if (id !== escrito.ids[i]) {
        el.innerHTML = '<span class="n">' + (i + 1) + '</span>' + (id ? desenho(id) : '') + '<span class="q"></span>';
        el.classList.toggle('vazio', !id); el.setAttribute('aria-label', id ? Armas.nome(id) : 'Atalho ' + (i + 1) + ' vazio');
        escrito.q[i] = -2;
      }
      if (q !== escrito.q[i]) { escrito.q[i] = q; texto(el, 'q', q >= 0 ? String(q) : ''); el.classList.toggle('sem-bala', q === 0); }
      if (mudouMao || id !== escrito.ids[i]) el.classList.toggle('na-mao', !!id && id === arma.id);
      escrito.ids[i] = id;
    }
  }

  // Com coisa de jogar na mão, o Atirar vira Lançar. Com o braço armado, o Recarregar vira Cancelar: vale tocar nele com
  // outro dedo ou levar até ele o dedo que segura e soltar ali.
  var lance = -1, botaoA = null, botaoRec = null;
  function lancando(q) {
    if (q === lance) return; lance = q; naMao = -1;
    botaoA = botaoA || $('toque').querySelector('.botao.a'); botaoRec = botaoRec || $('toque').querySelector('.botao.rec'); if (!botaoA || !botaoRec) return;
    botaoA.querySelector('use').setAttribute('href', q ? '#i-lancar' : '#i-atirar'); botaoA.setAttribute('aria-label', q ? t('lancar') : 'Atirar');
    botaoRec.querySelector('use').setAttribute('href', q === 2 ? '#i-fechar' : '#i-recarregar'); botaoRec.setAttribute('aria-label', q === 2 ? t('cancelar') : 'Recarregar');
    botaoRec.classList.toggle('cancela', q === 2); botaoRec.classList.toggle('a-toa', q === 1); botaoRec.classList.remove('sobre');
  }
  function noCancelar(ev) {
    if (lance !== 2 || !botaoRec) return false; var r = botaoRec.getBoundingClientRect(), f = 10 * k;
    return ev.clientX > r.left - f && ev.clientX < r.right + f && ev.clientY > r.top - f && ev.clientY < r.bottom + f;
  }

  // ── cada botão ───────────────────────────────────────────────────────────────────────────
  // O dedo fica com o botão em que nasceu até levantar (captura): não escorrega para o vizinho.
  function ligarBotao(el) {
    var b = el.getAttribute('data-pulsy-button'), nome = el.getAttribute('data-acao'), miraNele = (b === 'a' && !nome) || nome === 'colocar';
    // Os do polegar direito também giram a câmera se o dedo sair arrastando: Mirar e ajustar é um gesto só, sem levantar.
    var arrasta = !miraNele && el.classList.contains('botao') && !el.classList.contains('topo');
    var dedo = { id: null, x: 0, y: 0, t: 0, novo: false, preso: true };
    function definir(v) {
      if ((modo === 'veiculo' || modo === 'construcao') && nome) { Entrada.acaoDireta(nome, v); el.classList.toggle('apertado', v); return; }
      if (nome === 'mirar' && modo === 'ape' && opcoes.segurarMira) Entrada.prender('mirar', v);
      // fora do conjunto a pé, o botão com ação própria vale o botão lógico (conjuntos provisórios)
      else if (nome && (modo === 'ape' || !b)) Entrada.acaoDireta(nome, v);
      else if (miraNele && modo === 'ape') Entrada.acaoDireta('atirar', v);
      else if (b) Entrada.toque(b, v);
      el.classList.toggle('apertado', v);
    }
    el.addEventListener('pointerdown', protegido(function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (dedo.id !== null && dedo.id !== ev.pointerId) return; // já tem dedo aqui
      try { el.setPointerCapture(ev.pointerId); } catch (e) { /* sem captura: segue */ }
      nascer(dedo, ev); dedo.preso = true;
      definir(true);
    }, 'botao'));
    el.addEventListener('pointermove', protegido(function (ev) {
      if (ev.pointerId !== dedo.id) return;
      ev.stopPropagation();
      if (miraNele) { if (lance === 2) { var c = noCancelar(ev); botaoRec.classList.toggle('sobre', c); if (c) { nascer(dedo, ev); dedo.novo = false; return; } } girar(dedo, ev, 0.8); } // Atirar também mira
      else if (arrasta && modo === 'ape') {
        if (!dedo.preso) girar(dedo, ev, 1);
        else if (Math.abs(ev.clientX - dedo.x) + Math.abs(ev.clientY - dedo.y) > 10 * k) { nascer(dedo, ev); dedo.preso = dedo.novo = false; } // um toque torto não mexe a mira
      }
    }, 'botao'));
    var solta = protegido(function (ev) {
      ev.stopPropagation();
      if (ev.pointerId !== dedo.id) return;
      if (miraNele && ev.type !== 'lostpointercapture' && (ev.type === 'pointercancel' ? lance === 2 : noCancelar(ev))) Armas.cancelarArremesso();
      dedo.id = null; definir(false);
    }, 'botao');
    el.addEventListener('pointerup', solta);
    el.addEventListener('pointercancel', solta);
    el.addEventListener('lostpointercapture', solta);
    if (miraNele && el !== atirar2) novo('i', 't-folga', el); // o polegar que erra por pouco ainda atira
  }

  /** Canhoto: cada botão vai para a mesma distância da outra borda (lê o CSS da casca). Os do topo ficam. */
  function espelhar() {
    var L = camada.querySelectorAll('.botao'), i;
    for (i = 0; i < L.length; i++) { if (L[i].posto === undefined) L[i].posto = L[i].style.right; L[i].style.left = ''; L[i].style.right = L[i].posto; }
    if (atirar2) { atirar2.style.left = ''; atirar2.style.right = ''; }
    if (!opcoes.esquerda) return;
    var w = window.innerWidth;
    for (i = 0; i < L.length; i++) {
      var r = L[i].getBoundingClientRect();
      if (r.width > 0 && r.top > 80 * k && !/ob-(peca|cat)/.test(L[i].className)) { // ◀ peça ▶ fica no meio: espelhada, a seta de voltar iria para a direita
        L[i].style.left = (w - r.right) + 'px'; L[i].style.right = 'auto'; }
    }
    if (atirar2) { atirar2.style.right = 'calc(16px * var(--k))'; atirar2.style.left = 'auto'; }
  }
  function configurar(p) {
    opcoes.esquerda = p.mao === 'esquerda'; opcoes.fixo = p.manche === 'fixo';
    opcoes.atirar2 = p.atirar2 === true; opcoes.segurarMira = p.mirarModo === 'segurar';
    if (!camada) return;
    document.body.classList.toggle('canhoto', opcoes.esquerda);
    mostrarBarra(); espelhar();
  }
  function medir() {
    k = limitar(window.innerHeight / 411, 0.85, 1.3);
    camada.style.setProperty('--k', String(k));
    espelhar();
  }

  function ligar() {
    camada = $('toque'); manche = $('manche'); bolinha = manche.querySelector('i') || manche.firstElementChild;
    window.addEventListener('resize', protegido(medir, 'toque'));

    camada.addEventListener('pointerdown', protegido(function (ev) {
      ev.preventDefault();
      if (ev.pointerType === 'mouse') {
        lerMouse(ev);
        if (ev.button === 0) andouMouse = 0;
        mouseX = ev.clientX; mouseY = ev.clientY;
        try { camada.setPointerCapture(ev.pointerId); } catch (e) { /* sem captura: segue */ }
        return;
      }
      var w = window.innerWidth, x = opcoes.esquerda ? w - ev.clientX : ev.clientX;
      if (ev.clientX < 10 || ev.clientX > w - 10) return;            // palma e gesto do sistema na borda
      if (x < w * 0.45 && ev.clientY > 150 * k) { if (pau.id !== null) return; pegarManche(ev); }
      else { if (olhar.id !== null) return; nascer(olhar, ev); Entrada.segurarOlhar(true); }
      try { camada.setPointerCapture(ev.pointerId); } catch (e) { /* sem captura: segue */ }
    }, 'toque'));
    camada.addEventListener('pointermove', protegido(function (ev) {
      if (ev.pointerType === 'mouse') {
        lerMouse(ev);
        if (preso()) { Entrada.arrastarMouse((ev.movementX || 0) * 0.0022, (ev.movementY || 0) * 0.0022); return; }
        if (!botoesMouse) return;
        var mx = ev.clientX - mouseX, my = ev.clientY - mouseY;
        andouMouse += Math.abs(mx) + Math.abs(my);
        Entrada.arrastarMouse(mx * 0.005, my * 0.004);
        mouseX = ev.clientX; mouseY = ev.clientY;
      } else if (ev.pointerId === pau.id) moverManche(ev);
      else if (ev.pointerId === olhar.id) girar(olhar, ev, 1);
    }, 'toque'));
    function soltar(ev) {
      if (ev.pointerType === 'mouse') {
        lerMouse(ev);
        if (ev.type === 'pointerup' && ev.button === 0 && andouMouse < 6) prenderPonteiro();
      } else if (ev.pointerId === pau.id) soltarManche();
      else if (ev.pointerId === olhar.id) { olhar.id = null; Entrada.segurarOlhar(false); }
    }
    camada.addEventListener('pointerup', protegido(soltar, 'toque'));
    camada.addEventListener('pointercancel', protegido(soltar, 'toque'));
    window.addEventListener('blur', protegido(soltarDedos, 'toque'));
    camada.addEventListener('contextmenu', protegido(function (ev) { ev.preventDefault(); }, 'toque'));
    camada.addEventListener('wheel', protegido(function (ev) {
      ev.preventDefault();
      if (modo !== 'ape' && modo !== 'construcao') return;
      var nome = modo === 'construcao' ? (ev.deltaY > 0 ? 'peca-proxima' : 'peca-anterior') : ev.deltaY > 0 ? 'trocar-arma' : 'arma-anterior';
      Entrada.acaoDireta(nome, true); Entrada.acaoDireta(nome, false);
    }, 'toque'), { passive: false });

    criarBotoesDoVeiculo(); criarBotoesDaObra();
    var botoes = camada.querySelectorAll('.botao');
    for (var i = 0; i < botoes.length; i++) if (!/^atalho-/.test(chave(botoes[i]) || '')) ligarBotao(botoes[i]);
    criarBarra();
    medir();
    trocar(modo);
    Entrada.configurar(Saves.lerPrefs());
  }

  Eventos.ouvir('modo', function (a, b, c, m) { trocar(m); });
  // Mirar e Agachar ficam acesos enquanto valem (correr e pular desligam sozinhos). Só mexe no DOM ao mudar.
  var luzes = { mirar: false, agachar: false }, elLuz = {};
  // O conjunto a pé conforme o que está na mão: com arma de mão, o botão grande bate e o Mirar empurra; Recarregar some.
  var naMao = -1;
  function pelaMao() {
    var q = typeof Armas === 'undefined' ? 0 : Armas.deFogo ? 0 : Armas.deMao ? 1 : 2; if (q === naMao) return; naMao = q;
    var c = $('toque'), a = c.querySelector('.botao.a:not([data-acao])'), m = c.querySelector('[data-acao="mirar"]'), r = c.querySelector('.botao.rec'); c.classList.toggle('de-mao', q === 1);
    if (a) a.setAttribute('aria-label', q === 1 ? t('bater') : t('atirar')); if (a && q < 2) a.querySelector('use').setAttribute('href', q ? '#i-punho' : '#i-atirar');
    if (m) { m.setAttribute('aria-label', q === 1 ? t('empurrar') : t('mirar')); m.querySelector('use').setAttribute('href', q === 1 ? '#i-empurrar' : '#i-mirar'); }
    if (r) r.hidden = q === 1;
  }
  function acender(nome, v) {
    if (luzes[nome] === v) return;
    luzes[nome] = v;
    var el = elLuz[nome] || (elLuz[nome] = $('toque').querySelector('[data-acao="' + nome + '"]'));
    if (el) el.classList.toggle('aceso', v);
  }
  Sistemas.registrar({
    nome: 'toque', ordem: 78,
    atualizar: function (dt) {
      // O tempo no anel conta aqui, não no movimento: dedo parado no fim do curso também corre.
      if (pau.id !== null && pau.fora && pau.armado) { pau.tempo += dt; if (pau.tempo >= 0.12) { pau.armado = false; correr(true); } }
      if (pau.correndo && !Entrada.acao('correr')) correr(false); // o jogo tirou da corrida (mirou, sem fôlego)
      pelaMao(); acender('mirar', Entrada.acao('mirar')); acender('agachar', Jogador.agachado);
      atualizarBarra(dt);
    },
    aoPausar: function (p) { if (p) { soltarDedos(); soltarPonteiro(); } },
  });

  return { veiculo: veiculo, rotuloSair: rotuloSair, ligar: ligar, trocar: trocar, contexto: contexto, configurar: configurar, soltarPonteiro: soltarPonteiro, get modo() { return modo; } };
})();
