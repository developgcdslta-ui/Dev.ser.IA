// Motorista de prova: segue uma rota pelo eixo e pelos botões do contrato, como um dedo faria.
/** Instala `window.__piloto(rota, opcoes)` na página. A rota é [[x, z, velocidade], …]. */
export async function instalarPiloto(jogo) {
  await jogo.pg(() => {
    window.__piloto = function (rota, op) {
      op = op || {};
      var T = __PULSY_TEST__.veiculos, t = __aguaParada.teste, k = 0, tempo = 0, dt = op.passo || 0.1, max = op.max || 120, saida = { rastro: [], picoV: 0, buracos: 0, perto: 1e9, batidas: 0 }, A = 0, B = 0, vida = null, e;
      function botao(n, v) { PulsyGame.onButton(n, !!v); }
      while (tempo < max) {
        e = T.estado(); if (!e || e.fase !== 'dirige') { saida.fim = 'fora'; break; }
        if (vida !== null && e.vida < vida - 0.5) saida.batidas++; vida = e.vida;
        while (k < rota.length && Math.hypot(rota[k][0] - e.x, rota[k][1] - e.z) < Math.max(5, e.v * 0.75)) k++;
        if (k >= rota.length) { saida.fim = 'chegou'; break; }
        var err = Math.atan2(rota[k][0] - e.x, rota[k][1] - e.z) - e.rumo; err = Math.atan2(Math.sin(err), Math.cos(err));
        // desvia do que está no caminho, como quem dirige olhando para a frente
        var livre = __PULSY_TEST__.colisao.livre, alc = Math.max(9, e.v * 1.5), melhor = -1, desvio = 0;
        for (var q = 0; q < 15; q++) {
          var g = (q % 2 ? 1 : -1) * Math.ceil(q / 2) * 0.07, h = e.rumo + err + g, d = 2.6; if (Math.abs(err + g) > 1.2) continue;
          while (d < alc && livre(e.x + Math.sin(h) * d, e.z + Math.cos(h) * d, op.folga || 1.15)) d += 0.9;
          if (d > melhor + 2) { melhor = d; desvio = g; } if (d >= alc) break;
        }
        err += desvio;
        PulsyGame.onAxis(Math.max(-1, Math.min(1, -err * 2.6 + e.giro * 0.35)), 0);
        var quer = Math.min(rota[k][2] || 30, melhor < alc ? Math.max(4, melhor * 0.75) : 30), a = e.v < quer, b = e.v > quer + 2.5; if (a !== A) botao('a', A = a); if (b !== B) botao('b', B = b);
        t.avancar(dt); tempo += dt; saida.picoV = Math.max(saida.picoV, e.v);
        if (op.cada) op.cada(e, tempo, saida);
        if (saida.rastro.length < tempo) saida.rastro.push([+e.v.toFixed(1), Math.round(e.x), Math.round(e.z), +e.vl.toFixed(1), e.solo[0]]);
      }
      if (A) botao('a', false); if (B) botao('b', false); PulsyGame.onAxis(0, 0);
      saida.tempo = tempo; saida.parada = k; return saida;
    };
  });
}
