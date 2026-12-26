// Saves: só localStorage (o Console isola por cartucho). DUAS chaves:
//   partida — { versao, semente, relogio, sistemas: { o que cada Sistemas.salvar() devolveu } }. "Novo jogo" apaga.
//   prefs   — som, volume, imagem, controles, câmera, dificuldade, recorde de dias. Nunca apaga.
// Num jogo grande o save cresce: guarde ÍNDICES e estados, nunca geometria nem textos (teto ~250 KB).
var Saves = (function () {
  var CHAVE_PARTIDA = JOGO_ID + '.partida.v1';
  var CHAVE_PREFS = JOGO_ID + '.prefs.v1';
  var VERSAO = 1;

  function num(v, padrao, min, max) {
    var n = v === null || v === undefined || v === '' ? NaN : Number(v); // Number(null) é 0: campo ausente tem de cair no padrão
    return Number.isFinite(n) ? limitar(n, min, max) : padrao; // nunca `Number(v) || padrao`: o 0 é válido
  }

  function ler(chave) {
    try { return JSON.parse(localStorage.getItem(chave) || 'null'); } catch (e) { return null; }
  }
  function gravar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); return true; } catch (e) { return false; } // cheio ou bloqueado: o jogo segue
  }

  function deLista(v, lista) { return lista.indexOf(v) >= 0 ? v : lista[0]; }
  function prefsPadrao() {
    return {
      versao: VERSAO, som: true, vol: 8, musica: 8, qualidade: 'auto', sombra: false, medidor: false, camera: 3,
      sens: 5, sensMira: 4, inverterY: false, mao: 'direita', manche: 'flutuante', atirar2: false, mirarModo: 'alternar', ima: 'auto',
      dificuldade: 'normal', diasMax: 0, dicas: '',
    };
  }
  function lerPrefs() {
    var d = ler(CHAVE_PREFS);
    var p = prefsPadrao();
    if (!d || typeof d !== 'object') return p;
    // Migração: quando VERSAO subir, converta aqui o formato antigo em vez de jogá-lo fora.
    p.som = d.som !== false;
    p.vol = Math.round(num(d.vol, 8, 0, 10));
    p.musica = Math.round(num(d.musica, 8, 0, 10));
    p.qualidade = deLista(d.qualidade, ['auto', 'alta', 'media', 'baixa']);
    p.sombra = d.sombra === true;
    p.sens = Math.round(num(d.sens, 5, 1, 10));
    p.sensMira = Math.round(num(d.sensMira, 4, 1, 10));
    p.inverterY = d.inverterY === true;
    p.mao = deLista(d.mao, ['direita', 'esquerda']);
    p.manche = deLista(d.manche, ['flutuante', 'fixo']);
    p.atirar2 = d.atirar2 === true;
    p.mirarModo = deLista(d.mirarModo, ['alternar', 'segurar']);
    p.ima = deLista(d.ima, ['auto', 'desligado', 'leve', 'forte']);
    p.dificuldade = deLista(d.dificuldade, ['normal', 'leve', 'dura']);
    p.medidor = d.medidor === true;
    p.camera = d.camera === 1 ? 1 : 3;
    p.diasMax = num(d.diasMax, 0, 0, 99999);
    p.dicas = typeof d.dicas === 'string' && /^[a-z,]{0,300}$/.test(d.dicas) ? d.dicas : '';
    return p;
  }
  function gravarPrefs(p) { return gravar(CHAVE_PREFS, p); }

  function existePartida() {
    try { return localStorage.getItem(CHAVE_PARTIDA) !== null; } catch (e) { return false; }
  }

  /** A partida válida, ou null (ausente OU corrompida: use existePartida() para separar os dois). */
  function lerPartida() {
    var d = ler(CHAVE_PARTIDA);
    if (!d || typeof d !== 'object' || !d.sistemas || typeof d.sistemas !== 'object') return null;
    var j = d.sistemas.jogador;
    if (!j || !Array.isArray(j.p) || j.p.length !== 3 || !j.p.every(function (v) { return Number.isFinite(v); })) return null;
    // Migração: quando VERSAO subir, converta aqui. Cada sistema valida a sua parte em carregar().
    var r = d.relogio && typeof d.relogio === 'object' ? d.relogio : {};
    return {
      versao: VERSAO, semente: num(d.semente, 0, 0, 1e12),
      relogio: { dia: Math.floor(num(r.dia, 1, 1, 99999)), hora: num(r.hora, 16.5, 0, 24) },
      sistemas: d.sistemas, acordar: d.acordar === true, // morreu e fechou o jogo: acorda no ponto de retorno
    };
  }
  function gravarPartida(p) { p.versao = VERSAO; return gravar(CHAVE_PARTIDA, p); }
  function apagarPartida() { try { localStorage.removeItem(CHAVE_PARTIDA); } catch (e) { /* segue */ } }

  return {
    prefsPadrao: prefsPadrao, lerPrefs: lerPrefs, gravarPrefs: gravarPrefs, lerPartida: lerPartida, gravarPartida: gravarPartida,
    apagarPartida: apagarPartida, existePartida: existePartida,
  };
})();
