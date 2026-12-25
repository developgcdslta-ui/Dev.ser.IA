// Dicas de primeira vez: uma frase curta na hora em que ela serve, e nunca mais. Só fala com a tela quieta (sem aviso, sem
// placa de lugar, sem rádio) e ninguém correndo atrás, menos as três que são do aperto. O que já foi dito fica nas preferências;
// "Restaurar padrões", nas opções, faz todas valerem de novo.
var Dicas = (function () {
  var TEXTOS = {
    'pt-BR': {
      andar: 'Dedo à esquerda anda. Dedo à direita olha em volta', correr: 'Empurre o manche até o fim para correr. O fôlego acaba', usar: 'Quando dá para mexer em algo, o botão aparece à direita', mochila: 'O que você pega vai para a mochila, no alto à direita',
      mapa: 'Toque na bússola para abrir o mapa do vale', agachar: 'Eles enxergam mal e ouvem bem. Agache e passe por trás', costas: 'Pelas costas, sem ser visto, o golpe vale por três', empurrar: 'Cercado? Mirar com arma de mão empurra quem está colado', recarregar: 'Pente vazio. Recarregue atrás de alguma coisa',
      sede: 'Com sede, o fôlego some. Água limpa mata; a do rio adoece', sangue: 'Você está sangrando. O botão claro, no alto, enfaixa', chuva: 'A chuva acorda todos eles. Entre numa casa e feche a porta', noite: 'De noite há mais deles, e mais rápidos. Uma cama leva até de manhã',
      carro: 'Motor se ouve longe. Desligue antes de descer', parado: 'Carro parado rende mais: gasolina do lado, com mangueira, e peças na frente, com chave inglesa', obra: 'Este terreno aceita uma base. Com martelo na mochila, toque em Construir', porta: 'Porta fechada segura por um tempo. Escute as batidas',
    },
  };
  var ICONE = { andar: 'manche', correr: 'correr', usar: 'usar', mochila: 'mochila', mapa: 'bussola', agachar: 'agachar', costas: 'agachar', empurrar: 'empurrar', recarregar: 'recarregar', sede: 'sede', sangue: 'ferida', chuva: 'chuva', noite: 'lua', carro: 'correr', parado: 'usar', obra: 'usar', porta: 'usar' };
  var URGENTE = { empurrar: 1, recarregar: 1, sangue: 1 };
  var S = { vistas: Object.create(null), fila: '', no: '', ate: 0, t: 0, lento: 0, pausa: 3, x0: 0, z0: 0, andou: 0, girou: 0, yaw: 0, el: null, ico: null, txt: null, jogo: 0 };

  function ligadas() { return !window.__PULSY_TEST__ || !!window.__PULSY_TEST__.dicas; }
  function tx(k) { return (TEXTOS[IDIOMA] || TEXTOS['pt-BR'])[k]; }
  function ler() { S.vistas = Object.create(null); String(Jogo.prefs.dicas || '').split(',').forEach(function (k) { if (k && ICONE[k]) S.vistas[k] = 1; }); }
  function guardar(k) { S.vistas[k] = 1; var p = Jogo.prefs; p.dicas = Object.keys(S.vistas).join(','); Saves.gravarPrefs(p); }
  function montar() {
    if (S.el) return;
    var s = document.createElement('style');
    s.textContent = '#dica{position:absolute;left:50%;top:calc(104px*var(--k));transform:translate(-50%,-6px);display:flex;align-items:center;gap:calc(9px*var(--k));max-width:min(60vw,calc(380px*var(--k)));padding:calc(6px*var(--k)) calc(14px*var(--k)) calc(6px*var(--k)) calc(9px*var(--k));background:rgba(236,227,200,.93);color:#1b211c;border-left:4px solid var(--placa);font:700 max(14px,calc(15px*var(--k)))/1.22 var(--letra);text-wrap:balance;text-shadow:none;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none}'
      + '#dica.visivel{opacity:1;transform:translate(-50%,0)}#dica .ic{flex:none;font-size:max(20px,calc(24px*var(--k)));color:#7a3a1c}body.parado #dica,body.radio-no-ar #dica{visibility:hidden}@media (prefers-reduced-motion:reduce){#dica{transition:none}}';
    document.head.appendChild(s);
    S.el = document.createElement('div'); S.el.id = 'dica'; S.el.setAttribute('role', 'status'); S.el.innerHTML = '<span></span><b></b>'; S.ico = S.el.firstChild; S.txt = S.el.lastChild; S.txt.style.fontWeight = '700';
    var av = $('aviso'); av.parentNode.insertBefore(S.el, av.nextSibling);
  }
  function pedir(k) { if (!S.vistas[k] && S.no !== k && (!S.fila || URGENTE[k])) S.fila = k; }
  function quieta() { return !document.body.classList.contains('radio-no-ar') && !$('aviso').classList.contains('visivel') && !$('regiao-placa').classList.contains('visivel'); }
  function mostrar(k) { montar(); S.no = k; S.fila = ''; S.ate = S.t + 3.2 + tx(k).length * 0.045; S.ico.innerHTML = Telas.icone(ICONE[k]); S.txt.textContent = tx(k); S.el.classList.add('visivel'); guardar(k); }
  function tirar() { S.no = ''; S.pausa = 6; if (S.el) S.el.classList.remove('visivel'); }

  // ── a hora de cada uma ──
  function olhar() {
    var p = Jogador.pos, V = Sobrevivencia, ape = Jogador.modo === 'ape', dx = p.x - S.x0, dz = p.z - S.z0, d = Math.sqrt(dx * dx + dz * dz), perseg = Afogados.perseguindo > 0; S.x0 = p.x; S.z0 = p.z;
    if (d < 12) S.andou += d; S.girou += Math.abs(Jogador.yaw - S.yaw); S.yaw = Jogador.yaw; S.jogo += 0.4;
    if (S.andou < 3 || S.girou < 0.3) { if (S.jogo > 1.6) pedir('andar'); } else if (S.no === 'andar' && S.t > S.ate - 2.6) tirar(); // já entendeu
    if (!S.vistas.andar) return;                             // antes de tudo, andar
    if (S.andou > 14) pedir('correr');
    if (ape && Afogados.porPerto(26)) { if (!perseg && !Jogador.agachado) pedir('agachar'); else if (!perseg && Jogador.agachado && Afogados.porPerto(7)) pedir('costas'); }
    if (perseg && ape && Afogados.porPerto(3) && Armas.deMao) pedir('empurrar');
    if (V.sede < 28) pedir('sede');
    if (Clima.estado === 'aviso' || (Clima.chuva > 0.1 && Clima.exposto)) pedir('chuva');
    if (Clima.hora >= 18.2 && Clima.hora < 22) pedir('noite');
    if (S.jogo > 45 && Hud.alvo) pedir('mapa');
    if (typeof Base !== 'undefined' && ape && Base.loteEm(p.x, p.z) >= 0 && Inventario.conta('martelo') > 0) pedir('obra');
    if (Clima.chuva > 0.3 && !Clima.exposto && Afogados.porPerto(14)) pedir('porta');
  }
  function atualizar(dt) {
    if (!ligadas()) return;
    S.t += dt;
    if ((S.lento -= dt) <= 0) { S.lento = 0.4; olhar(); }
    if (S.no) { if (S.t > S.ate || (Afogados.perseguindo > 0 && !URGENTE[S.no])) tirar(); return; }
    if ((S.pausa -= dt) > 0 && !URGENTE[S.fila]) return;
    if (S.fila && quieta() && (URGENTE[S.fila] || Afogados.perseguindo <= 0)) mostrar(S.fila);
  }
  Eventos.ouvir('item-pego', function (a, b, c, d) { if (ligadas() && d !== 'historia') pedir('mochila'); });
  Eventos.ouvir('pente-vazio', function () { if (ligadas()) pedir('recarregar'); });
  Eventos.ouvir('estado-jogador', function (a, b, c, d) { if (ligadas() && c && d === 'sangramento') pedir('sangue'); });
  Eventos.ouvir('modo', function (a, b, c, d) { if (ligadas() && d === 'veiculo') pedir('carro'); });
  Eventos.ouvir('vasculhou', function (x, z, n, id) { if (ligadas() && /:(sedan|sucata|picape|van|viatura):/.test(String(id))) pedir('parado'); });
  function zerar() { ler(); S.fila = ''; S.andou = S.girou = S.jogo = 0; S.pausa = 3; S.lento = 0.4; if (S.no) tirar(); S.x0 = Jogador.pos.x; S.z0 = Jogador.pos.z; S.yaw = Jogador.yaw; }
  Sistemas.registrar({ nome: 'dicas', ordem: 96, novaPartida: zerar, carregar: zerar, atualizar: atualizar });
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.dica = { estado: function () { return { no: S.no, fila: S.fila, vistas: Object.keys(S.vistas), andou: S.andou }; }, pedir: pedir, textos: function () { return TEXTOS['pt-BR']; } };
  return { pedir: function (k) { if (ligadas()) pedir(k); }, zerar: zerar };
})();
