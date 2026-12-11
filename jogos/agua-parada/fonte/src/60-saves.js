// Saves: só localStorage (o Console isola por cartucho). DUAS chaves:
//   partida — { versao, semente, relogio, sistemas: { o que cada Sistemas.salvar() devolveu } }. "Novo jogo" apaga.
//   prefs   — som, qualidade, medidor, câmera preferida, maior número de dias. Nunca apaga.
// Num jogo grande o save cresce: guarde ÍNDICES e estados, nunca geometria nem textos (teto ~250 KB).
var Saves = (function () {
  var CHAVE_PARTIDA = JOGO_ID + '.partida.v1';
  var CHAVE_PREFS = JOGO_ID + '.prefs.v1';
  var VERSAO = 1;

  function num(v, padrao, min, max) {
    var n = Number(v);
    return Number.isFinite(n) ? limitar(n, min, max) : padrao; // nunca `Number(v) || padrao`: o 0 é válido
  }

  function ler(chave) {
    try { return JSON.parse(localStorage.getItem(chave) || 'null'); } catch (e) { return null; }
  }
  function gravar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); return true; } catch (e) { return false; } // cheio ou bloqueado: o jogo segue
  }

  function lerPrefs() {
    var d = ler(CHAVE_PREFS);
    var p = { versao: VERSAO, som: true, qualidade: 'auto', medidor: false, camera: 3, diasMax: 0 };
    if (!d || typeof d !== 'object') return p;
    // Migração: quando VERSAO subir, converta aqui o formato antigo em vez de jogá-lo fora.
    p.som = d.som !== false;
    p.qualidade = ['auto', 'alta', 'media', 'baixa'].indexOf(d.qualidade) >= 0 ? d.qualidade : 'auto';
    p.medidor = d.medidor === true;
    p.camera = d.camera === 1 ? 1 : 3;
    p.diasMax = num(d.diasMax, 0, 0, 99999);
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
      relogio: { dia: Math.floor(num(r.dia, 1, 1, 99999)), hora: num(r.hora, 8, 0, 24) },
      sistemas: d.sistemas,
    };
  }
  function gravarPartida(p) { p.versao = VERSAO; return gravar(CHAVE_PARTIDA, p); }
  function apagarPartida() { try { localStorage.removeItem(CHAVE_PARTIDA); } catch (e) { /* segue */ } }

  return {
    lerPrefs: lerPrefs, gravarPrefs: gravarPrefs, lerPartida: lerPartida, gravarPartida: gravarPartida,
    apagarPartida: apagarPartida, existePartida: existePartida,
  };
})();
