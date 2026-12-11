// Saves: só localStorage (o Console isola por cartucho). DUAS chaves:
//   partida — onde o robô está, o que já pegou, o tempo. "Novo jogo" apaga.
//   prefs   — som, qualidade, recorde, medidor. Nunca apaga.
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
    var p = { versao: VERSAO, som: true, qualidade: 'auto', recorde: null, medidor: false };
    if (!d || typeof d !== 'object') return p;
    // Migração: quando VERSAO subir, converta aqui o formato antigo em vez de jogá-lo fora.
    p.som = d.som !== false;
    p.qualidade = ['auto', 'alta', 'media', 'baixa'].indexOf(d.qualidade) >= 0 ? d.qualidade : 'auto';
    p.recorde = d.recorde === null || d.recorde === undefined ? null : num(d.recorde, null, 0, 359999);
    p.medidor = d.medidor === true;
    return p;
  }
  function gravarPrefs(p) { return gravar(CHAVE_PREFS, p); }

  function existePartida() {
    try { return localStorage.getItem(CHAVE_PARTIDA) !== null; } catch (e) { return false; }
  }

  /** A partida válida, ou null (ausente OU corrompida: use existePartida() para separar os dois). */
  function lerPartida() {
    var d = ler(CHAVE_PARTIDA);
    if (!d || typeof d !== 'object' || !Array.isArray(d.pos) || d.pos.length !== 3) return null;
    var pos = d.pos.map(function (v) { return num(v, NaN, -500, 500); });
    if (pos.some(function (v) { return !Number.isFinite(v); })) return null;
    return {
      versao: VERSAO, pos: pos, rumo: num(d.rumo, 0, -100, 100),
      camYaw: num(d.camYaw, NaN, -1e4, 1e4), camPitch: num(d.camPitch, NaN, -2, 2),
      pegos: Array.isArray(d.pegos) ? d.pegos.filter(function (i) { return Number.isInteger(i) && i >= 0 && i < 1000; }) : [],
      tempo: num(d.tempo, 0, 0, 359999),
    };
  }
  function gravarPartida(p) { p.versao = VERSAO; return gravar(CHAVE_PARTIDA, p); }
  function apagarPartida() { try { localStorage.removeItem(CHAVE_PARTIDA); } catch (e) { /* segue */ } }

  return {
    lerPrefs: lerPrefs, gravarPrefs: gravarPrefs, lerPartida: lerPartida, gravarPartida: gravarPartida,
    apagarPartida: apagarPartida, existePartida: existePartida,
  };
})();
