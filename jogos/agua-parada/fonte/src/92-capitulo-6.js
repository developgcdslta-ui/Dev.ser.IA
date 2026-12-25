// Capítulo 6 · Água Parada: a torre, a Galeria 9, a escolha, os dois caminhos e os dois finais. Enredo: plano/10-historia.md §4 e §7.
// O motor da história é 78; aqui estão as regras que só este capítulo tem. ONDE fica cada coisa: cenas.json; a forma: 91.
//
//   Caminho das comportas (a): painel → 3 volantes → 3 minutos na crista.   Caminho do lacre (b): cargas → pilares → detonador → bombas.
//   `f-via-a` / `f-via-b`       o caminho que o jogador começou por último; dá para trocar até o passo sem volta
//   `f-sem-volta-a` / `-b`      o passo sem volta foi dado: o outro caminho para de responder
//   `f-fim-comportas` / `f-fim-lacre`   o final que valeu; o capítulo vira 7 e o vale continua aberto
var Capitulo6 = (function () {
  var TEXTOS = {
    'pt-BR': {
      entregar: 'Dar a água', ligar: 'Ligar', desligar: 'Desligar', colocar: 'Pôr a carga', acionar: 'Acionar', segredo: 'Abrir',
      ligando: 'Ligando', colocando: 'Prendendo a carga', desligando: 'Desligando', passando: 'Passando as garrafas',
      semAgua: 'Marta precisa de 3 garrafas de água limpa', semSegredo: 'Fechado com segredo. São quatro números', semChaveiro: 'Trancada. É das chaves da Marta', semChavePaiol: 'Trancado. A chave não está aqui fora', martaTranca: 'Trancada por dentro. Tem uma portinhola do lado',
      semForca: 'Sem força. Ligue o painel da casa de força, lá embaixo', vejaMina: 'Marta pediu: veja a mina antes de escolher', semCarga: 'Falta a carga. O Ivo deixou três no paiol', doFora: 'Daqui você fica soterrado. Saia da mina', painelLigado: 'Força nos três volantes da crista', faltaVolante: 'Comportas por abrir: {n}', folga: 'Dez segundos para se ajeitar. Eles já vêm', sirene: 'A sirene da barragem. Eles vêm pela crista', aguente: 'Aguente na crista: {n}', volte: 'Volte para a crista da represa',
      chegouFonte: 'A água sobe pela fenda, e eles bebem de pé', cargas: 'Cargas por colocar: {n}', prontas: 'As três cargas estão postas. Saia da mina', bomba: 'Uma bomba parou. Falta a outra', perto: 'Comportas: casa de força', perto2: 'Lacre: paiol da mina',
      semVolta: 'Passo sem volta', ainda: 'Ainda não', deNovo: 'Apertar de novo',
      vA: ['Abrir as comportas?', 'O reservatório desce para o rio, e eles descem atrás da água. O vale fica limpo. Quem vive rio abaixo, não. Quando a primeira abrir, a sirene toca e todos vêm.', 'Abrir'],
      vB: ['Fechar a Galeria 9?', 'As cargas derrubam a galeria sobre a fonte. A água para, a represa fica como está, e eles ficam no vale. Rio abaixo ninguém vai saber.', 'Acionar'],
      fim: 'Fim', finalA: 'As comportas', finalB: 'O lacre', seguir2: 'Toque para seguir', dias: 'Dias vivos', recorde: 'Recorde', novo: 'novo recorde', lidos: 'Bilhetes lidos', voltar: 'Voltar ao vale', livre: 'O vale continua aberto. O que faltou ver ainda está lá',
      creditos: ['Água Parada', 'Uma história do Vale do Corisco', 'Um jogo do Console Pulsy', 'Obrigado por jogar até aqui'],
    },
    en: {
      entregar: 'Give water', ligar: 'Switch on', desligar: 'Switch off', colocar: 'Set the charge', acionar: 'Trigger', segredo: 'Open',
      ligando: 'Switching on', colocando: 'Strapping the charge', desligando: 'Switching off', passando: 'Passing the bottles',
      semAgua: 'Marta needs 3 bottles of clean water', semSegredo: 'Combination lock. Four numbers', semChaveiro: 'Locked. It takes one of Marta\'s keys', semChavePaiol: 'Locked. The key is not out here', martaTranca: 'Locked from inside. There is a hatch beside it',
      semForca: 'No power. Switch on the panel in the powerhouse below', vejaMina: 'Marta asked: see the mine before you choose', semCarga: 'No charge. Ivo left three in the magazine', doFora: 'You would be buried here. Get out of the mine', painelLigado: 'Power on the three crest wheels', faltaVolante: '{n} gates to go', sirene: 'The dam siren. They are coming along the crest', aguente: 'Hold the crest: {n}', volte: 'Get back to the dam crest',
      chegouFonte: 'The water rises through the crack, and they stand there drinking', cargas: '{n} charges to go', prontas: 'All three charges are set. Get out of the mine', bomba: 'One pump stopped. One to go', perto: 'Gates: powerhouse', perto2: 'Seal: mine magazine',
      semVolta: 'No turning back', ainda: 'Not yet', deNovo: 'Press again',
      vA: ['Open the gates?', 'The reservoir drains into the river, and they follow the water down. The valley is clean. The people downriver are not. When the first gate opens the siren sounds and all of them come.', 'Open'],
      vB: ['Close Gallery 9?', 'The charges bring the gallery down on the spring. The water stops, the lake stays as it is, and they stay in the valley. Downriver nobody will know.', 'Trigger'],
      fim: 'The end', finalA: 'The gates', finalB: 'The seal', seguir2: 'Tap to continue', dias: 'Days alive', recorde: 'Best', novo: 'new best', lidos: 'Notes read', voltar: 'Back to the valley', livre: 'The valley stays open. What you missed is still there',
      creditos: ['Água Parada', 'A story of the Corisco Valley', 'A Console Pulsy game', 'Thank you for playing this far'],
    },
    es: {
      entregar: 'Dar agua', ligar: 'Encender', desligar: 'Apagar', colocar: 'Poner la carga', acionar: 'Accionar', segredo: 'Abrir',
      ligando: 'Encendiendo', colocando: 'Sujetando la carga', desligando: 'Apagando', passando: 'Pasando las botellas',
      semAgua: 'Marta necesita 3 botellas de agua limpia', semSegredo: 'Cerrado con combinación. Son cuatro números', semChaveiro: 'Cerrada. Es de las llaves de Marta', semChavePaiol: 'Cerrado. La llave no está aquí afuera', martaTranca: 'Cerrada por dentro. Hay una ventanilla al lado',
      semForca: 'Sin energía. Enciende el panel de la casa de fuerza, abajo', vejaMina: 'Marta lo pidió: mira la mina antes de elegir', semCarga: 'Falta la carga. Ivo dejó tres en el polvorín', doFora: 'Aquí quedas sepultado. Sal de la mina', painelLigado: 'Energía en los tres volantes de la cresta', faltaVolante: 'Faltan {n} compuertas', sirene: 'La sirena de la presa. Vienen por la cresta', aguente: 'Aguanta en la cresta: {n}', volte: 'Vuelve a la cresta de la presa',
      chegouFonte: 'El agua sube por la grieta, y ellos beben de pie', cargas: 'Faltan {n} cargas', prontas: 'Las tres cargas están puestas. Sal de la mina', bomba: 'Una bomba se detuvo. Falta la otra', perto: 'Compuertas: casa de fuerza', perto2: 'Sello: polvorín de la mina',
      semVolta: 'Paso sin retorno', ainda: 'Todavía no', deNovo: 'Pulsa otra vez',
      vA: ['¿Abrir las compuertas?', 'El embalse baja al río, y ellos bajan tras el agua. El valle queda limpio. Quien vive río abajo, no. Al abrir la primera suena la sirena y vienen todos.', 'Abrir'],
      vB: ['¿Cerrar la Galería 9?', 'Las cargas derrumban la galería sobre la fuente. El agua para, la presa queda como está, y ellos se quedan en el valle. Río abajo nadie lo sabrá.', 'Accionar'],
      fim: 'Fin', finalA: 'Las compuertas', finalB: 'El sello', seguir2: 'Toca para seguir', dias: 'Días vivo', recorde: 'Récord', novo: 'nuevo récord', lidos: 'Notas leídas', voltar: 'Volver al valle', livre: 'El valle sigue abierto. Lo que faltó ver sigue allí',
      creditos: ['Água Parada', 'Una historia del Valle del Corisco', 'Un juego de Console Pulsy', 'Gracias por jugar hasta aquí'],
    },
  };
  var X; // as mãos que 78 empresta
  var ESPERA = 180, VOLANTES = ['volante-c1', 'volante-c2', 'volante-c3'], CARGAS = ['carga-1', 'carga-2', 'carga-3'], BOMBAS = ['bomba-1', 'bomba-2'];
  // As levas da crista: [segundo, quantos, de que ponta: -1 oeste, 1 leste, 0 as duas]. Em 180 s, 58 deles; nunca mais de 24 de pé.
  var LEVAS = [[3, 5, -1], [18, 5, 1], [36, 7, 0], [58, 7, -1], [78, 7, 1], [98, 9, 0], [120, 9, 0], [144, 9, 0]], DE_PE = 24;
  var S = { t: 0, leva: 0, sirene: 0, dito: -1, cai: 0, fuga: 0, folga: 0, fim: '', fotos: Object.create(null), pinga: 0, lacra: 0, poeira: 0, meta: '', ronco: 0 };
  function quantas(L) { var n = 0; L.forEach(function (k) { if (X.feita(k)) n++; }); return n; }
  function via() { return X.tem('f-via-b') ? 'b' : X.tem('f-via-a') ? 'a' : ''; }
  function escolher(v) { X.tirar(v === 'a' ? 'f-via-b' : 'f-via-a'); X.por('f-via-' + v); }
  function semVolta(v) { return X.tem('f-sem-volta-' + v); }
  function livre(v) { return !semVolta(v === 'a' ? 'b' : 'a') && !X.tem('f-fim-comportas') && !X.tem('f-fim-lacre'); }
  function aviso(k, s, n) { Hud.aviso(X.tx(k, n), s || 3); }

  // ── a confirmação do passo sem volta ─────────────────────────────────────────────────────────
  // Meio segundo sem ouvir ninguém, A duas vezes, B desiste. Serve para o toque, para o controle e para o teclado.
  var D = { el: null, desde: 0, vezes: 0, sim: null, fim: null };
  function estilo() {
    if (D.el) return;
    var s = document.createElement('style'), base = 'position:absolute;inset:0;display:none;pointer-events:auto;color:#ece5cf;font-family:var(--letra);';
    s.textContent = '#sem-volta{' + base + 'align-items:center;justify-content:center;background:rgba(5,9,8,.72)}#sem-volta.on{display:flex;animation:sobe-cap .25s ease-out}#sem-volta .caixa{width:min(86vw,560px);padding:18px 24px 20px;background:#0c1412;border-top:4px solid #c65a3a;text-align:left}'
      + '#sem-volta small{font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:#e58a62}#sem-volta strong{display:block;font-size:clamp(24px,7.4vh,36px);line-height:1.08;margin:4px 0 8px;text-wrap:balance}#sem-volta p{margin:0 0 16px;font-size:16px;line-height:1.42;color:#d5cfba;text-wrap:pretty}'
      + '#sem-volta .botoes{display:flex;gap:12px}#sem-volta button{flex:1;min-height:48px;border:2px solid #55625b;background:transparent;color:#ece5cf;font:700 16px var(--letra);cursor:pointer;transition:opacity .2s}#sem-volta button b{display:inline-block;min-width:22px;margin-right:8px;color:#d9b36a}#sem-volta .sim{border-color:#c65a3a}#sem-volta .sim.arma{background:#c65a3a;color:#140a06}#sem-volta .sim.arma b{color:#140a06}#sem-volta.surda button{opacity:.45}'
      + '@media (pointer:coarse){#sem-volta button b{display:none}}#fim-da-historia{' + base + 'background:#05080a;cursor:pointer;overflow:hidden}#fim-da-historia.on{display:block}#fim-da-historia canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1.1s}#fim-da-historia canvas.on{opacity:1;animation:anda-foto 26s linear forwards}@keyframes anda-foto{from{transform:scale(1)}to{transform:scale(1.09)}}'
      + '#fim-da-historia .veu{position:absolute;inset:0;background:linear-gradient(rgba(4,8,10,.25) 0,rgba(4,8,10,.05) 38%,rgba(4,8,10,.86) 78%,rgba(4,8,10,.95));transition:background 1s}#fim-da-historia.texto .veu{background:rgba(4,8,10,.84)}#fim-da-historia .fala{position:absolute;left:0;right:0;bottom:44px;padding:0 max(7vw,40px);display:flex;flex-direction:column;align-items:center;text-align:center}'
      + '#fim-da-historia p{margin:0;max-width:760px;font-size:clamp(17px,5.1vh,25px);line-height:1.38;font-weight:500;text-wrap:balance;text-shadow:0 1px 10px rgba(0,0,0,.8);animation:sobe-cap .8s ease-out}#fim-da-historia .marta{margin-top:14px;font-size:clamp(15px,4.1vh,19px);color:#a9d8cb}#fim-da-historia .marta b{display:block;font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:#8fc6b8;margin-bottom:2px}'
      + '#fim-da-historia em{position:absolute;bottom:14px;left:0;right:0;text-align:center;font-style:normal;font-size:13px;opacity:.6}#fim-da-historia.texto .fala{top:0;bottom:0;justify-content:center}#fim-da-historia h2{margin:0;font-size:clamp(36px,13vh,66px);font-weight:800;text-transform:uppercase;line-height:1;letter-spacing:.02em}#fim-da-historia h2+p{margin-top:14px;font-size:18px;color:#cfc9b4}'
      + '#fim-da-historia dl{display:flex;gap:42px;margin:0 0 20px}#fim-da-historia dl div{min-width:90px}#fim-da-historia dt{font-size:14px;color:#a9b3a6}#fim-da-historia dd{margin:0;font-size:clamp(30px,10vh,48px);font-weight:800;font-variant-numeric:tabular-nums}#fim-da-historia dd i{display:block;font:600 13px var(--letra);color:#d9b36a}'
      + 'body.no-final #hud,body.no-final #toque{visibility:hidden}@media (prefers-reduced-motion:reduce){#fim-da-historia canvas.on,#fim-da-historia p,#sem-volta.on{animation:none}}';
    document.head.appendChild(s);
    function camada(id) { var e = document.createElement('div'); e.id = id; e.className = 'camada'; $('seguir').parentNode.insertBefore(e, $('seguir')); return e; }
    D.el = camada('sem-volta'); F.el = camada('fim-da-historia');
  }
  function perguntar(T, sim) {
    estilo();
    Jogo.abrirFolha({
      abre: function (fim) {
        D.fim = fim; D.sim = sim; D.vezes = 0; D.desde = Date.now();
        D.el.innerHTML = '<div class="caixa" role="alertdialog" aria-modal="true"><small></small><strong></strong><p></p><div class="botoes"><button type="button" class="nao"><b>B</b><span></span></button><button type="button" class="sim"><b>A</b><span></span></button></div></div>';
        D.el.querySelector('small').textContent = X.tx('semVolta'); D.el.querySelector('strong').textContent = T[0]; D.el.querySelector('p').textContent = T[1]; D.el.querySelector('.nao span').textContent = X.tx('ainda'); D.sim2 = D.el.querySelector('.sim'); D.sim2.lastChild.textContent = T[2];
        D.el.querySelector('.nao').onpointerup = protegido(function (ev) { ev.stopPropagation(); responder(false); }, 'sem-volta'); D.sim2.onpointerup = protegido(function (ev) { ev.stopPropagation(); responder(true); }, 'sem-volta');
        D.el.className = 'camada on surda'; setTimeout(protegido(function () { D.el.classList.remove('surda'); }, 'sem-volta'), 520); X.som('capitulo', 0.7);
      },
      botao: function (b) { if (b === 'a') responder(true); else if (b === 'b' || b === 'start') responder(false); },
      some: function () { D.el.classList.remove('on'); D.fim = D.sim = null; },
    });
  }
  function responder(sim) {
    if (!D.fim || Date.now() - D.desde < 500) return;
    var f = D.fim, s = D.sim;
    if (sim && !D.vezes) { D.vezes = 1; D.desde = Date.now(); D.sim2.classList.add('arma'); D.sim2.lastChild.textContent = X.tx('deNovo'); D.el.classList.add('surda'); setTimeout(protegido(function () { D.el.classList.remove('surda'); }, 'sem-volta'), 520); X.som('navegar', 1); return; }
    D.el.classList.remove('on'); D.fim = D.sim = null; f(); X.som(sim ? 'confirmar' : 'cancelar', 0.9); if (sim) s();
  }

  // ── o que cada coisa faz ──────────────────────────────────────────────────────────────────────
  function daAgua(id) {
    Inventario.remover('agua-limpa', 3); X.por('f-marta-agua'); X.h.f['x-' + id] = 1; Inventario.devolver('chaveiro-da-usina', 1); Eventos.emitir('item-pego', 'chaveiro-da-usina', 1, 0, 'historia'); X.som('bau-abre', 0.8); X.radio('radio-20');
  }
  function ligarPainel() { escolher('a'); aviso('painelLigado', 4); X.som('gerador', 1); X.som('capitulo', 0.5); }
  function girou(id) {
    X.h.f['x-' + id] = 1; delete X.h.volta[id]; var n = quantas(VOLANTES); abrirVaos();
    if (n < 3) aviso('faltaVolante', 3, 3 - n);
  }
  function pegouCargas() { escolher('b'); }
  function pos(id) {
    Inventario.remover('carga-de-demolicao', 1); X.h.f['x-' + id] = 1; escolher('b'); var n = quantas(CARGAS); if (n === 3) { X.por('f-cargas-postas'); arrumar(); aviso('prontas', 5); } else aviso('cargas', 3, 3 - n);
  }
  function derrubar() {
    var M = Serra.mina, i; X.por('f-mina-lacrada'); Inventario.remover('detonador', 1); S.lacra = 3.2; S.poeira = 0;
    X.som('explosao', 1, M.X, M.ZB); X.som('tunel-cai', 1, M.X, M.ZB); if (typeof Represa !== 'undefined') Represa.lacrar(true);
    for (i = 0; i < 5; i++) { Efeitos.soltar('fogo', 10, M.X + (i - 2) * 0.8, M.PATIO + 1.2, M.ZB + 0.6, 0, 0.3, 1, 11, 0.7); Efeitos.soltar('terra', 26, M.X + (i - 2) * 0.9, M.PATIO + 1.4, M.ZB + 0.8, 0, 0.5, 1, 13, 0.8); } Efeitos.riscar(24, M.X, M.PATIO + 1.4, M.ZB + 1, 0, 0.5, 0.9, 15);
    Eventos.emitir('barulho', M.X, M.ZB, 160, 'explosao'); // quem estava lá dentro fica lá dentro
    if (Afogados.varrerCaixa) Afogados.varrerCaixa(M.X - 9, M.X + 9, M.ZF - 3, M.ZB);
  }
  function parouBomba(id) { X.h.f['x-' + id] = 1; S.pinga = 0; if (quantas(BOMBAS) < 2) aviso('bomba', 3); }
  function abrirVaos() { if (typeof Represa !== 'undefined') VOLANTES.forEach(function (k, i) { Represa.comporta(i, X.tem('f-fim-comportas') || X.feita(k) ? 1 : (X.h.volta[k] || 0) / 20); }); }
  function volante() { return { rot: 'girar', faz: 'girando', dura: 20, guarda: true, usar: girou, ouve: 26, somVai: 'registro-gira', alcance: 2.2, quando: function () { return livre('a'); },
    pode: function () { if (X.feita('painel-comportas')) return true; aviso('semForca', 4); return false; },
    confirma: function (id, segue) { if (semVolta('a')) return false; perguntar(T('vA'), function () { X.tirar('f-via-b'); X.por('f-via-a'); X.por('f-sem-volta-a'); X.concluir('c6-o3'); esvaziar(); S.sirene = 0; S.t = 0; aviso('sirene', 5); segue(); }); return true; },
    anda: function (id, q) { if (typeof Represa !== 'undefined') Represa.comporta(VOLANTES.indexOf(id), Math.min(1, q)); } }; }
  function T(k) { return X.tx(k); }
  function dentroDaMina() { return Serra.noVao(Jogador.pos.x, Jogador.pos.z, 0.4) || Jogador.pos.z < Serra.mina.ZB + 1.5; }
  var COISAS = {
    portinhola: { rot: 'entregar', faz: 'passando', dura: 1.6, pede: 'agua-limpa', quantos: 3, sem: 'semAgua', usar: daAgua, ouve: 5, somVai: 'vasculhar' },
    'armario-da-torre': { rot: 'segredo', faz: 'abrindo', dura: 2, pode: function () { if (X.tem('f-nilo-achado')) return true; aviso('semSegredo', 3); return false; }, pesa: true, da: [['municao-556', 60], ['granada', 2], ['kit-medico', 2], ['antibiotico', 1], ['agua-limpa', 2]], ouve: 6, som: 'porta-metal' },
    'chave-do-paiol': { rot: 'pegar', da: [['chave-do-paiol', 1]], quando: function () { return !!X.h.b[30]; } },
    'cargas-do-ivo': { rot: 'pegar', fica: true, faz: 'vasculhando', dura: 1.6, pesa: true, da: [['carga-de-demolicao', 3], ['detonador', 1]], usar: pegouCargas, ouve: 6, quando: function () { return livre('b'); } },
    'painel-comportas': { rot: 'ligar', faz: 'ligando', dura: 2.4, pode: function () { if (X.tem('f-fonte-vista')) return true; aviso('vejaMina', 4); return false; }, usar: ligarPainel, ouve: 40, som: 'porta-metal', alcance: 2.6, quando: function () { return livre('a'); } },
    'ponto-do-detonador': { rot: 'acionar', alcance: 2.4, quando: function () { return livre('b') && X.tem('f-cargas-postas'); }, pode: function () { if (!dentroDaMina()) return true; aviso('doFora', 4); return false; }, usar: derrubar,
      confirma: function (id, segue) { perguntar(T('vB'), function () { X.tirar('f-via-a'); X.por('f-via-b'); X.por('f-sem-volta-b'); X.concluir('c6-o3'); segue(); }); return true; } },
  };
  VOLANTES.forEach(function (k) { COISAS[k] = volante(); });
  CARGAS.forEach(function (k) { COISAS[k] = { rot: 'colocar', faz: 'colocando', dura: 5, pede: 'carga-de-demolicao', sem: 'semCarga', usar: pos, ouve: 6, som: 'obra-coloca', alcance: 1.7, quando: function () { return livre('b'); } }; });
  BOMBAS.forEach(function (k) { COISAS[k] = { rot: 'desligar', faz: 'desligando', dura: 1.6, usar: parouBomba, ouve: 10, som: 'porta-metal', quando: function () { return semVolta('b') && X.tem('f-mina-lacrada'); } }; });

  // Quem deu a volta pelo mato e chegou antes da hora encontra tudo no lugar, mas nada responde: o vale só se decide no capítulo 6.
  ['portinhola', 'armario-da-torre', 'chave-do-paiol', 'cargas-do-ivo', 'painel-comportas', 'ponto-do-detonador'].concat(VOLANTES, CARGAS, BOMBAS).forEach(function (k) {
    var antes = COISAS[k].quando; COISAS[k].quando = function () { return X.h.c >= 6 && (!antes || antes()); };
  });
  function esvaziar() { ['carga-de-demolicao', 'detonador'].forEach(function (id) { var n = Inventario.conta(id); if (n > 0) Inventario.remover(id, n); }); }   // escolhidas as comportas, 25 kg de carga não servem para mais nada

  // ── o caminho no HUD e no diário ──────────────────────────────────────────────────────────────
  /** Este passo está valendo agora? Sem caminho, quem fala é a escolha (c6-o3); com caminho, só os passos dele. */
  function vale(o) { var v = via(); if (o.id === 'c6-o3') return !v; return !o.via || (o.via === v && livre(v)); }
  function fechado(o) { return !livre(o.via) || (semVolta('a') && o.via === 'b') || (semVolta('b') && o.via === 'a'); }
  var A1 = [-122, -836], B1 = [-606, -644];
  function guia(o) {
    var p = Jogador.pos, L;
    if (o.id === 'c6-o1' && X.perto(o.e[0], o.e[1], 24) && (L = X.lugar('portinhola'))) return { x: L.x, z: L.z, txt: o.depois };
    if (o.id === 'c6-o2' && X.feita('bilhete-30') && X.feita('chave-do-paiol')) return { x: Serra.mina.X, z: Serra.mina.ZF + 6, txt: o.depois };
    if (o.id === 'c6-o3') { var da = Math.pow(p.x - A1[0], 2) + Math.pow(p.z - A1[1], 2), db = Math.pow(p.x - B1[0], 2) + Math.pow(p.z - B1[1], 2); return da < db ? { x: A1[0], z: A1[1], txt: X.tx('perto') } : { x: B1[0], z: B1[1], txt: X.tx('perto2') }; }
    return null;
  }
  function naCrista(m) { var p = Jogador.pos; return p.y > 49 && p.z < -872 + m && p.z > -888 - m && p.x > -200 - m && p.x < 40 + m; }
  var CHECA = {
    'c6-o2': function () { return X.tem('f-viu-fonte') && X.feita('bilhete-30') && X.feita('chave-do-paiol'); },
    'c6-o3': function () { return semVolta('a') || semVolta('b'); },
    'c6-a3': function () { return S.t >= ESPERA; },
  };
  function concluiu(id) {
    if (id === 'c6-o2') X.por('f-fonte-vista');
    if (id === 'c6-a3') acabar('comportas'); else if (id === 'c6-b4') acabar('lacre');
  }

  // ── a sirene e os três minutos ────────────────────────────────────────────────────────────────
  function porLeva(L) {
    var lados = L[2] ? [L[2]] : [-1, 1], n = Math.round(L[1] * (Clima.chuva > 0.05 ? 1.25 : 1)), k, s, x, z, y, i, p = Jogador.pos; Afogados.abrirVagas(n);
    for (k = 0; k < n && Afogados.ativos < DE_PE; k++) {
      s = lados[k % lados.length]; x = limitar(p.x + s * (44 + (k % 5) * 3.2), -192, 32); if (Math.abs(x - p.x) < 24) { s = -s; x = limitar(p.x + s * (44 + (k % 5) * 3.2), -192, 32); }
      z = -880 + ((k * 7) % 5 - 2) * 1.2; y = X.pe(x, z); i = Afogados.plantar(L[0] >= 120 && !k ? 'blindado' : k % 4 === 3 ? 'corredor' : k % 9 === 8 ? 'inchado' : 'andarilho', x, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, y);
      if (i >= 0 && Afogados.acordar) Afogados.acordar(i);
    }
    X.som('horda-longe', 1, p.x + lados[0] * 40, -880);
  }
  function segurar(dt) {
    if (!semVolta('a') || X.tem('f-fim-comportas') || X.h.c !== 6) return;
    S.sirene -= dt; if (S.sirene <= 0) { S.sirene = 2.55; X.som('sirene-barragem', 1, -80, -880); }
    if ((S.ronco -= dt) <= 0) { S.ronco = 3; Eventos.emitir('barulho', -80, -880, 110, 'alarme'); }
    if (Sobrevivencia.morto) { S.t = S.t >= 120 ? 120 : S.t >= 60 ? 60 : 0; for (S.leva = 0; S.leva < LEVAS.length && LEVAS[S.leva][0] < S.t;) S.leva++; S.folga = 10; S.dito = -1; return; }   // cada minuto aguentado fica
    var aqui = naCrista(14); S.fuga = aqui ? 0 : S.fuga + dt; if (!aqui) { if (S.fuga > 4 && S.dito !== -2 && X.tem('c6-a2')) { S.dito = -2; Hud.objetivo(X.tx('volte'), -80, -879); } return; }
    if (!X.tem('c6-a2')) { if ((S.cai += dt) > 16) { S.cai = 0; if (Afogados.ativos < 9) porLeva([0, 3, S.leva2 = S.leva2 === 1 ? -1 : 1]); } return; }   // enquanto se giram as outras duas, chegam poucos
    if (S.folga > 0) { S.folga -= dt; if (S.dito === -1) { S.dito = -3; aviso('folga', 4); } return; }
    S.t += dt; while (S.leva < LEVAS.length && S.t >= LEVAS[S.leva][0]) porLeva(LEVAS[S.leva++]);
    var f = Math.max(0, Math.ceil(ESPERA - S.t)); if (f !== S.dito) { S.dito = f; Hud.objetivo(X.tx('aguente', Math.floor(f / 60) + ':' + ('0' + f % 60).slice(-2))); }
  }
  function atualizar(dt) {
    segurar(dt);
    if (S.lacra > 0) { S.lacra -= dt; S.poeira -= dt; var M = Serra.mina; if (S.lacra <= 0) foto('lacre-1', [M.X + 9, M.PATIO + 4.5, M.ZB + 22], [M.X, M.PATIO + 3, M.ZB]);   // com o entulho já assentado
      if (S.poeira <= 0) { S.poeira = 0.09; Efeitos.soltar('poeira', 3, M.X + (Math.random() - 0.5) * 6, M.PATIO + Math.random() * 2.4, M.ZB + 1.6, (Math.random() - 0.5) * 0.6, 0.25, 1, 4.5, 0.6); Efeitos.soltar('fumaca', 1, M.X + (Math.random() - 0.5) * 4, M.PATIO + 2, M.ZB + 1.2, 0, 0.6, 0.6, 1.4, 0.6); } }
    if ((S.pinga -= dt) <= 0) { S.pinga = 1.9; BOMBAS.forEach(function (k) { var L = X.feita(k) ? null : X.lugar(k); if (L && X.perto(L.x, L.z, 40)) X.som('gerador', 0.55, L.x, L.z); }); }
    if (X.h.c > 6 && !S.fim && !F.fim && !X.tem('f-viu-o-fim')) S.fim = X.tem('f-fim-lacre') ? 'lacre' : X.tem('f-fim-comportas') ? 'comportas' : '';   // fechou o jogo antes de ver o final
    if (S.fim && !Sobrevivencia.morto && Jogador.modo === 'ape') { var q = S.fim; S.fim = ''; mostrarFinal(q); }
  }
  /** Duas vezes por segundo e pouco: quem chegou onde. */
  function olhar() {
    var p = Jogador.pos;
    if (X.h.c > 6) return;
    if (X.h.b[30] && !S.chave) { S.chave = 1; arrumar(); }
    if (!X.tem('f-viu-fonte') && Serra.noVao(p.x, p.z, 0) && p.z < Serra.mina.ZCAM - 1.5 && Math.abs(p.y - Serra.piso(p.z)) < 2) { X.por('f-viu-fonte'); aviso('chegouFonte', 5); X.gravar(); }
    if (X.tem('f-fonte-vista') && !X.tem('radio-21') && !Serra.noVao(p.x, p.z, 1)) X.radio('radio-21');
  }

  // ── os finais ─────────────────────────────────────────────────────────────────────────────────
  // Quatro telas, os créditos e a conta dos dias. A cena atrás de cada tela é o próprio vale, fotografado pelo jogo na hora.
  var F = { el: null, passo: 0, desde: 0, fim: null, telas: null };
  var FINAIS = {
    comportas: { flag: 'f-fim-comportas', nome: 'finalA', telas: ['As três comportas abrem. A represa, parada havia tanto tempo, volta a ser rio.', 'Na margem, os Afogados viram o rosto todos juntos e descem atrás da água pelo cânion. Em seis horas, o reservatório é um chão de lama rachando ao sol.', 'No vale, as poças secam e ninguém mais se junta em volta delas. Na chuva seguinte, as ruas ficam vazias.', 'Rio abaixo, depois da cerca, há cidades que bebem do Corisco. A bacia de contenção do plano nunca saiu do papel. A água corre. Você não sabe até onde.'],
      nilo: 'O vale é nosso de novo. E o Nilo está rio abaixo, em algum lugar. Vou descer atrás dessa água e avisar quem eu puder. Obrigada por ter escolhido. Eu não conseguia.', marta: 'O vale é nosso de novo. Rio abaixo tem gente que não sabe o que vem. Fico neste rádio até alguém de lá responder. Obrigada por ter escolhido. Eu não conseguia.',
      fotos: [['a1', [-60, 34, -815], [-82, 42, -874]], ['a2', [-152, 60, -874], [-84, 40, -930]], ['a3', [-108, 31, -790], [-70, 20, -740]], ['a4', [-40, 34, -806], [-76, 24, -740]]] },
    lacre: { flag: 'f-fim-lacre', nome: 'finalB', telas: ['A serra treme uma vez só. A Galeria 9 fecha sobre a fonte, e o que estava lá embaixo fica lá embaixo.', 'Na captação, as duas bombas param. Pela primeira vez desde o começo, nenhum cano do vale leva nada a lugar nenhum.', 'A represa continua cheia. Na margem, eles continuam de pé, olhando. Vão ficar assim por anos. O vale não volta a ser de ninguém.', 'Rio abaixo, as torneiras seguem limpas, e quem bebe delas nunca vai saber que você existiu. A água parou. Você ficou do lado de cá.'],
      nilo: 'Nada passa da cerca. O Nilo vai crescer bebendo água boa e achando que a avó foi teimosa. Foi. Eu fico na torre, avisando da chuva. Tem poço no sítio. Volte quando quiser.', marta: 'Nada passa da cerca. Amanhã alguém lá fora abre a torneira sem pensar em nada. Foi isso que a gente comprou. Eu fico na torre, avisando da chuva. O sítio é seu.',
      fotos: [['lacre-1'], ['b2', [-259, 57, -893], [-277, 55, -882]], ['b3', [-170, 55, -889], [-110, 50, -930]], ['b4', [-236, 66, -868], [-150, 48, -900]]] },
  };
  /** Uma foto do mundo com a câmera em `de`, olhando `para`: guarda numa tela pequena, sem o jogador nem as mãos. */
  function foto(nome, de, para) {
    if (typeof document === 'undefined' || !Palco.camera || Palco.perdido || !de) return;
    var c = Palco.camera, p = c.position.clone(), q = c.quaternion.clone(), tela = document.createElement('canvas'), gl = document.querySelector('canvas'), some = [], fov = c.fov, fg = Palco.cena.fog, fn = fg.near, ff = fg.far; if (!gl) return;
    Palco.cena.children.forEach(function (o) { if (o.visible && /^(jogador|mao|arma|sombras)/.test(o.name || '')) { some.push(o); o.visible = false; } }); if (Jogador.boneco && Jogador.boneco.mostrar) Jogador.boneco.mostrar(false);
    var filhos = c.children.map(function (o) { var v = o.visible; o.visible = false; return v; });
    c.position.set(de[0], de[1], de[2]); c.up.set(0, 1, 0); c.lookAt(para[0], para[1], para[2]); if (typeof Represa !== 'undefined') Represa.assentar();
    fg.far = Palco.q.longe; fg.near = fg.far * 0.55;                                          // na foto, o ar abre até onde o vale está desenhado
    try { Palco.desenhar(); fg.far = Palco.q.longe; fg.near = fg.far * 0.55; Palco.desenhar(); var k = Math.min(1, 1280 / gl.width); tela.width = Math.max(2, Math.round(gl.width * k)); tela.height = Math.max(2, Math.round(gl.height * k)); tela.getContext('2d').drawImage(gl, 0, 0, tela.width, tela.height); S.fotos[nome] = tela; } catch (e) { S.fotos[nome] = null; }
    some.forEach(function (o) { o.visible = true; }); c.children.forEach(function (o, i) { o.visible = filhos[i]; }); if (Jogador.boneco && Jogador.boneco.mostrar) Jogador.boneco.mostrar(Jogador.cam !== 1); c.position.copy(p); c.quaternion.copy(q); c.fov = fov; fg.near = fn; fg.far = ff; return S.fotos[nome];
  }
  function acabar(q) {
    var Q = FINAIS[q]; if (X.tem(Q.flag)) return;
    X.por(Q.flag); if (q === 'comportas') { VOLANTES.forEach(function (k, i) { Represa.comporta(i, 1); }); Afogados.limpar(); foto.apply(null, Q.fotos[0]); Represa.vazia(true); } else foto.apply(null, Q.fotos[1]);
    X.fechar(); Hud.objetivo(''); S.fim = q; X.gravar();
  }
  function mostrarFinal(q) {
    var Q = FINAIS[q], c; estilo();
    Q.fotos.forEach(function (f, i) { if (f.length > 1 && !S.fotos[f[0]] && !(q === 'comportas' && !i)) foto(f[0], f[1], f[2]); });
    c = Jogo.fechouHistoria();
    var n = Object.keys(X.h.b).length, fala = X.tem('f-nilo-achado') ? Q.nilo : Q.marta, cred = X.tx('creditos');
    var telas = Q.telas.map(function (t, i) { return { foto: Q.fotos[i][0], html: '<p></p>' + (i === 3 ? '<p class="marta"><b>Marta</b><span></span></p>' : ''), textos: i === 3 ? [t, fala] : [t] }; });
    telas.push({ texto: 1, html: '<h2></h2><p></p>', textos: [cred[0], cred.slice(1).join('. ') + '.'] });
    telas.push({ texto: 1, html: '<dl><div><dt>' + X.tx('dias') + '</dt><dd>' + c.dias + (c.novo ? '<i>' + X.tx('novo') + '</i>' : '') + '</dd></div><div><dt>' + X.tx('recorde') + '</dt><dd>' + c.recorde + '</dd></div><div><dt>' + X.tx('lidos') + '</dt><dd>' + n + '/33</dd></div></dl><p></p>', textos: [X.tx('livre')], ultimo: 1 });
    Jogo.abrirFolha({
      abre: function (fim) { F.fim = fim; F.telas = telas; F.passo = -1; F.desde = 0; F.el.innerHTML = '<div class="veu"></div><div class="fala"></div><em></em>'; Object.keys(S.fotos).forEach(function (k) { if (S.fotos[k]) { S.fotos[k].className = ''; F.el.insertBefore(S.fotos[k], F.el.firstChild); } }); F.el.className = 'camada on'; document.body.classList.add('no-final'); F.el.onpointerup = protegido(function (ev) { ev.stopPropagation(); avancar(); }, 'final'); avancar(); },
      botao: function (b) { if (b === 'a' || b === 'start') avancar(); },
      some: function () { F.el.className = 'camada'; F.fim = null; document.body.classList.remove('no-final'); },
    });
  }
  function avancar() {
    if (!F.fim || Date.now() - F.desde < 500) return;
    F.passo++; F.desde = Date.now(); var q = F.telas[F.passo], k;
    if (!q) { var f = F.fim; F.fim = null; F.el.className = 'camada'; F.el.innerHTML = ''; S.fotos = Object.create(null); document.body.classList.remove('no-final'); X.por('f-viu-o-fim'); f(); X.gravar(); return; }
    F.el.classList.toggle('texto', !!q.texto); if (!q.texto) for (k in S.fotos) if (S.fotos[k]) S.fotos[k].classList.toggle('on', k === (S.fotos[q.foto] ? q.foto : 'b3'));
    var c = F.el.querySelector('.fala'); c.innerHTML = q.html; [].forEach.call(c.querySelectorAll('h2,p:not(.marta),.marta span'), function (e, i) { e.textContent = q.textos[i] || ''; });
    F.el.querySelector('em').textContent = X.tx(q.ultimo ? 'voltar' : 'seguir2'); X.som(F.passo ? 'navegar' : 'capitulo', 1); if (F.passo === 3) X.som('radio-abre', 1);
  }

  // ── o mundo segundo o que foi guardado ────────────────────────────────────────────────────────
  function arrumar() {
    if (typeof Represa === 'undefined' || !X.h.ligada) return;
    var fimA = X.tem('f-fim-comportas'); if (fimA) Represa.vazia(true); else abrirVaos();
    Represa.lacrar(X.tem('f-mina-lacrada')); Cenas.sumir('chave-do-paiol', !X.h.b[30] || X.feita('chave-do-paiol'));
    Cenas.estado('ponto-do-detonador', X.tem('f-mina-lacrada') ? 1 : X.tem('f-cargas-postas') ? 0.5 : 0);
  }
  function zerar() { S.t = S.chave = S.leva = S.sirene = S.cai = S.fuga = S.lacra = S.ronco = S.pinga = 0; S.dito = -1; S.fim = ''; S.fotos = Object.create(null); if (typeof Represa !== 'undefined') { Represa.vazia(false); Represa.lacrar(false); for (var i = 0; i < 3; i++) Represa.comporta(i, 0); } }
  X = Historia.estender({
    textos: TEXTOS, coisas: COISAS, checa: CHECA, vale: vale, fechado: fechado, guia: guia, concluiu: concluiu, atualizar: atualizar, olhar: olhar, arrumar: arrumar, zerar: zerar,
    cerco: function () { return semVolta('a') && !X.tem('f-fim-comportas'); },
    retorno: function () { return semVolta('a') ? [-174.5, -880] : X.tem('c6-b2') || via() === 'b' ? [-606, -628] : X.tem('c6-o1') ? [-380, -518] : null; },
    portas: {
      'casa-de-forca': function (com) { return com('chaveiro-da-usina', 'semChaveiro'); }, 'captacao-frente': function (com) { return com('chaveiro-da-usina', 'semChaveiro'); }, 'captacao-fundos': function (com) { return com('chaveiro-da-usina', 'semChaveiro'); },
      'paiol-da-mina': function (com) { return com('chave-do-paiol', 'semChavePaiol'); }, 'marta-porta': function (com) { return com('', 'martaTranca'); }, 'marta-fundos': function (com) { return com('', 'martaTranca'); },
    },
    bandos: [
      { id: 'bando-vila', chao: 1, ate: 'c6-o2', de: 6 }, { id: 'bando-patio', chao: 1, ate: 'c6-b2', de: 6 }, { id: 'bando-fonte', chao: 1, ate: 'f-mina-lacrada', de: 6 }, { id: 'bando-forca', chao: 1, ate: 'c6-a1', de: 6 }, { id: 'bando-captacao', chao: 1, ate: 'c6-b4', de: 6 }, { id: 'bando-crista', chao: 1, ate: 'c6-a2', de: 6 },
    ],
  });
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.capitulo6 = { estado: function () { return { via: via(), t: S.t, leva: S.leva, sirene: S.sirene, pergunta: !!D.fim, vezes: D.vezes, final: F.fim ? F.passo : -1, fotos: Object.keys(S.fotos) }; }, responder: responder, avancar: avancar, segundos: function (n) { S.t = n; }, foto: foto, acabar: acabar };
  /** O cerco no save: [segundos, próxima leva]. */
  function guardar() { return S.t > 0 ? [Math.floor(S.t), S.leva] : undefined; }
  function voltar(d) { if (Array.isArray(d) && Number.isFinite(d[0]) && Number.isFinite(d[1])) { S.t = limitar(d[0], 0, ESPERA - 1); S.leva = limitar(Math.floor(d[1]), 0, LEVAS.length); } if (semVolta('a')) esvaziar(); }
  return { guardar: guardar, voltar: voltar, get esperando() { return semVolta('a') && X.h.c === 6; } };
})();
