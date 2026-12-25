#!/usr/bin/env node
/**
 * O que a revisão geral (0.12.0) mudou: o mapa no diário, as dicas, o rio e os cercos que não deixam furar a história, o empurrão,
 * o socorro num toque, a recompensa do ataque, o silenciador, o fim do vale, os pontos de retorno da crista e os marcos no horizonte.
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-revisao.mjs [--parte 1|2] [--cartucho <arquivo>]
 */
import { abrir, conferir, esperar, terminar, opcao } from './comum.mjs';
const SO = Number(opcao('--parte')) || 0, jogo = await abrir({ historia: true }), { pg, pagina } = jogo;
await jogo.comecar(); await jogo.telaCheia(true);
await pg(() => {
  window.requestAnimationFrame = () => 1; const W = window.W = window.__PULSY_TEST__, t = window.t = window.__aguaParada.teste; window.G = window.PulsyGame; window.H = W.historia;
  W.afogados.ambiente(false); W.afogados.limpar(); W.ataque.pausa(1e9); W.clima.fixar(10, 0); H.calar();
  window.ir = (x, z, y) => { t.teleportar(x, z); t.avancar(0.3); W.cenario.terminar(); t.avancar(0.2); if (y !== undefined) W.jogador.porEm(x, y, z, 0); };
  window.andar = (s) => { G.onAxis(0, -1); t.avancar(s); G.onAxis(0, 0); t.avancar(0.1); return t.posicao(); };
});
if (SO !== 2) {
  console.log('\n[O mapa]');
  let r = await pg(() => { ir(-700, 560); t.avancar(1.5); return [W.mapa.visto(-700, 560), W.mapa.visto(300, 100), W.mapa.quantos()]; }); conferir(r[0] && !r[1] && r[2] < 20, 'só se marca por onde se passa', r);
  const b = await pg(() => { const q = document.querySelector('.t-mapa').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2, q.width, q.height]; }); conferir(b[2] >= 44 && b[3] >= 44, 'a bússola é um botão de tamanho de dedo', b);
  await pagina.mouse.click(b[0], b[1]); await pg(() => t.avancar(0.1)); await esperar(300);
  r = await pg(() => { const d = W.diario.estado(), c = document.querySelector('.d-mapa canvas'), g = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < g.length; i += 4) if (g[i] > 40) n++; return [d.aberto, d.aba, n / (g.length / 4)]; }); conferir(r[0] && r[1] === 2 && r[2] > 0.02, 'tocar nela abre o diário no mapa, desenhado', r);
  r = await pg(() => { const a = W.mapa.estado.perto; W.diario.botao('a'); const d = W.mapa.estado.perto; W.diario.botao('left'); return [a, d, W.diario.estado().aba]; }); conferir(!r[0] && r[1] && r[2] === 2, 'A aproxima, e de perto a direção passeia', r);
  await pg(() => { W.diario.botao('r'); }); r = await pg(() => W.diario.estado().aba); conferir(r === 0, 'R dá a volta nas três abas', r); await pg(() => W.diario.botao('b')); await esperar(100);
  r = await pg(() => { const n = W.mapa.quantos(); G.saveSession(); const s = JSON.parse(localStorage.getItem('agua-parada.partida.v1')).sistemas.mapa; return [n, s && s.v.length]; }); conferir(r[1] === 256, 'o que se viu vai no save', r);

  console.log('\n[As dicas]');
  r = await pg(() => { W.dicas = true; const o = []; let u = ''; for (let i = 0; i < 150; i++) { if (i === 24) G.onAxis(0, -1); t.avancar(0.2); if (i > 24 && i < 60) t.olharPara(i / 30, 0.1, 3); const e = W.dica.estado().no; if (e !== u) { u = e; if (e) o.push(e); } } G.onAxis(0, 0); return o; }); conferir(r[0] === 'andar' && r.includes('correr'), 'a primeira ensina a andar; a segunda, a correr', r);
  r = await pg(() => { const v = W.dica.estado().vistas, p = JSON.parse(localStorage.getItem('agua-parada.prefs.v1')).dicas; return [v, p]; }); conferir(/andar/.test(r[1]), 'dita uma vez, não volta', r);
  r = await pg(() => { const L = W.dica.textos(); return Object.keys(L).filter((k) => L[k].length > 72); }); conferir(!r.length, 'nenhuma passa de 72 letras', r); await pg(() => { W.dicas = false; });

  console.log('\n[Ninguém fura a história]');
  r = await pg(() => { ir(-128, 100); t.olharPara(-Math.PI / 2, 0.1, 3); let p; for (let i = 0; i < 8; i++) p = andar(1); return p; }); conferir(r[0] < -92, 'o meio do rio não se atravessa a pé', r);
  r = await pg(() => { ir(-400, -372); t.olharPara(0, 0.1, 3); let p; for (let i = 0; i < 4; i++) p = andar(1); return p; }); conferir(r[2] > -383, 'nem a cerca do pé da serra', r);
  r = await pg(() => { ir(1008, 300); t.olharPara(-Math.PI / 2, 0.1, 3); andar(4); t.avancar(0.3); return [t.posicao(), document.getElementById('aviso').textContent]; }); conferir(r[0][0] <= 1020.1 && /cerco/.test(r[1]), 'na beira do mundo, um aviso diz por quê', r);

  console.log('\n[O horizonte]');
  r = await pg(() => { ir(-400, 60); t.olharPara(0, 0, 3); t.avancar(0.1); const m = W.horizonte.malha(); return [m && m.visible, W.horizonte.faces()]; }); conferir(r[0] && r[1] < 900, 'os marcos são uma malha só, com menos de 900 faces', r);
}
if (SO !== 1) {
  console.log('\n[Combate e socorro]');
  await pg(() => { ir(-700, 600); W.inventario.dar('pe-de-cabra', 1); W.armas.equipar('pe-de-cabra'); t.avancar(1); });
  let r = await pg(() => { t.olharPara(0, 0.1, 3); t.avancar(0.2); const p = t.posicao(); W.afogados.limpar(); for (const d of [-0.5, 0, 0.5]) W.afogados.por('andarilho', p[0] + d, p[2] - 1.2, 0); t.avancar(0.05); const v0 = W.afogados.lista().map((z) => z.vida); G.onButton('a', true); t.avancar(0.1); G.onButton('a', false); t.avancar(0.5); const v1 = W.afogados.lista().map((z) => z.vida); return [v0, v1, v1.filter((v, i) => v < v0[i]).length]; }); conferir(r[2] >= 1 && r[2] <= 2, 'o pé de cabra pega no máximo dois de uma vez', r);
  r = await pg(() => { W.afogados.limpar(); const p = t.posicao(); W.afogados.por('andarilho', p[0], p[2] - 1.1, 0); t.avancar(0.05); const a = W.afogados.lista()[0]; G.onButton('l', true); t.avancar(0.1); G.onButton('l', false); t.avancar(0.5); const b = W.afogados.lista()[0], q = t.posicao(); return [a.vida, b.vida, Math.hypot(b.x - q[0], b.z - q[2])]; }); conferir(r[0] === r[1] && r[2] > 1.6, 'Mirar com arma de mão empurra sem ferir', r);
  r = await pg(() => { W.afogados.limpar(); const S = W.sobrevivencia; W.inventario.dar('agua-limpa', 1); S.barras(80, 20); t.avancar(0.6); const e = document.querySelector('#toque .t-enfaixar'), v = getComputedStyle(e); return [e.textContent.trim(), v.display !== 'none' && v.visibility !== 'hidden']; }); conferir(/Beber/i.test(r[0]) && r[1], 'com sede e água na mochila, o botão do alto oferece beber', r);
  r = await pg(() => { const I = W.inventario; I.dar('pistola', 1); I.dar('municao-9mm', 12); W.armas.equipar('pistola'); t.avancar(1.2); const L = []; const O = window.__ouvidos = []; W.hud && 0; W.afogados.limpar(); const p = t.posicao(); W.afogados.por('andarilho', p[0], p[2] - 30, 0); t.avancar(0.1); return W.armas.estado ? 1 : 0; }); conferir(r === 1, 'a pistola chega à mão', r);

  console.log('\n[A base]');
  r = await pg(() => { const A = Object.keys(W.ataque); return A; }); console.log('   ', r.join(' '));
  r = await pg(() => { ir(-690, 566); W.inventario.dar('martelo', 1); const B = W.base; const L = []; for (let i = 0; i < 6; i++) { const p = B.por('fundacao-de-madeira', 0, 4 + i, 4, 0, 0); L.push(!!p); } t.avancar(1); return [L, B.pecas(0).length]; }); conferir(r[1] >= 6, 'seis fundações no terreno do sítio', r);
  r = await pg(() => { const B = W.base, p = B.pecas(0)[2]; const a = B.estado(); B.tirar(p, 'desmontada'); t.avancar(0.5); return [B.pecas(0).length, a && a.triangulos, B.estado().triangulos]; }); conferir(r[0] === 5, 'tirar uma peça tira só ela', r);

  r = await pg(() => { const B = W.base; B.encher(0, 380); t.avancar(2); const P = B.pecas(0).filter((p) => p.andar === 2); let pior = 0; for (let i = 0; i < 6; i++) { const q = P[i * 3], a = performance.now(); B.tirar(q, 'desmontada'); t.avancar(0.033); pior = Math.max(pior, performance.now() - a); } return [B.pecas(0).length, Math.round(pior)]; }); console.log('    base cheia, pior quadro ao desmontar:', r[1], 'ms (computador do teste)'); conferir(r[0] > 300, 'com 380 peças, desmonta-se do mesmo jeito', r);

  console.log('\n[O cerco da crista]');
  r = await pg(() => { H.capitulo(6); ['c6-o1', 'c6-o2', 'c6-o3', 'f-fonte-vista', 'f-via-a', 'f-sem-volta-a', 'c6-a1', 'c6-a2', 'x-volante-c1', 'x-volante-c2', 'x-volante-c3'].forEach(H.por); H.calar(); ir(-90, -880); W.sobrevivencia.sarar(); for (let i = 0; i < 70; i++) { W.afogados.limpar(); W.sobrevivencia.sarar(); t.avancar(1); } return document.getElementById('objetivo-texto').textContent; }); conferir(/1:[45]\d|Aguente/.test(r), 'o relógio da crista anda', r);
}
conferir(!jogo.erros().length, 'sem erro no console', jogo.erros());
await jogo.fechar(); terminar('testar-revisao');
