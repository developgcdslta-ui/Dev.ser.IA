#!/usr/bin/env node
/**
 * Água e margens (47, 43, 94, 89, 97): a planta nasce no lugar certo, a árvore da margem reflete, quem pisa faz roda, dá para subir
 * no trapiche, e a silhueta do horizonte não atravessa o morro.
 *
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-agua.mjs
 */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { abrir, conferir, terminar } from './comum.mjs';
const MAPA = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../ativos/dados/mapa.json'), 'utf8'));
const jogo = await abrir({ largura: 828, altura: 411, escala: 1, prefs: { som: false } }), pg = jogo.pg;
conferir(await jogo.comecar(), 'a partida começa');
await pg(() => { const W = window.__PULSY_TEST__; W.afogados.ambiente(false); W.afogados.limpar(); window.requestAnimationFrame = () => 0; window.__aguaParada.teste.qualidade('alta'); W.clima.fixar(9.5, 0); });

console.log('\n[Plantas]');
for (const [nome, x, z] of [['açude do sítio', -757, 604], ['rio', -96, -281], ['rio ao sul', 200, 700], ['açude do Ivo', -300, 368]]) {
  const r = await pg(([x, z]) => { const W = window.__PULSY_TEST__, t = window.__aguaParada.teste, A = W.agua; t.teleportar(x, z); t.avancar(2); const L = W.vegetacao.daAgua(), T = L.filter((q) => q[0] === 4), B = L.filter((q) => q[0] === 5);
    return { taboa: T.length, aguape: B.length, longe: T.filter((q) => A.margem(q[1], q[3]) > 0.9 || A.margem(q[1], q[3]) < -2.4).length, funda: T.filter((q) => q[2] + q[4] < (A.nivel(q[1], q[3]) === null ? -99 : A.nivel(q[1], q[3])) + 0.35).length, seca: B.filter((q) => !(A.fundo(q[1], q[3]) > 0.2)).length, solta: B.filter((q) => Math.abs(q[2] - A.nivel(q[1], q[3])) > 0.1).length, desenhos: window.__aguaParada.info().desenhos }; }, [x, z]);
  conferir(r.taboa > 12 && r.aguape > 12, `${nome}: ${r.taboa} de taboa e ${r.aguape} de aguapé em volta`, r);
  conferir(!r.longe && !r.funda && !r.seca && !r.solta, `${nome}: taboa só na beira rasa, aguapé só boiando`, r);
}
const pista = await pg(() => { const t = window.__aguaParada.teste, W = window.__PULSY_TEST__; let n = 0, f = 0; for (const [x, z] of [[-101, 176], [-60, 205], [184, 690]]) { t.teleportar(x, z); t.avancar(1.5); const L = W.vegetacao.daAgua(); n += L.length; f += L.filter((q) => W.estradas.ocupa(q[1], q[3], 0.5)).length; } return [n, f]; });
conferir(pista[1] === 0, 'nenhuma planta d\'água em cima de estrada ou ponte', pista);

console.log('\n[O que a cheia deixou]');
const agua = MAPA.objetos.filter((o) => o[0] === 'arvore-afogada' || o[0] === 'canoa-afundada'), fundo = await pg((L) => L.map((o) => [o[0], o[1], o[2], +window.__PULSY_TEST__.agua.fundo(o[1], o[2]).toFixed(2)]), agua);
conferir(agua.length > 25 && fundo.every((f) => f[3] > 0.25), `as ${agua.length} árvores mortas e canoas estão dentro d'água`, fundo.filter((f) => !(f[3] > 0.25)));
for (const o of MAPA.objetos.filter((q) => q[0] === 'trapiche')) {
  const r = await pg(([x, z, g]) => { const t = window.__aguaParada.teste, W = window.__PULSY_TEST__, s = Math.sin(g * Math.PI / 180), c = Math.cos(g * Math.PI / 180); t.teleportar(x - s * 1.6, z - c * 1.6); t.avancar(1); W.cenario.terminar(); t.olharPara(Math.atan2(-s, -c), 0, 3); const ini = t.posicao(); window.PulsyGame.onAxis(0, -1); t.avancar(1.9); window.PulsyGame.onAxis(0, 0); t.avancar(0.3); const p = t.posicao(); return { andou: (p[0] - x) * s + (p[2] - z) * c, alto: p[1] - W.agua.nivel(p[0], p[2]), ini, p }; }, [o[1], o[2], o[3]]);
  conferir(r.andou > 1.5 && r.alto > 0.1, `dá para andar no trapiche de (${o[1]}, ${o[2]}): ${r.andou.toFixed(1)} m, ${(r.alto * 100).toFixed(0)} cm acima da água`, r);
}

console.log('\n[Reflexo e rodas]');
const R = await pg(() => { const t = window.__aguaParada.teste, W = window.__PULSY_TEST__, c = () => { const p = t.posicao(), L = W.agua.arvores(), o = t.olhar(); return { n: L.length, tras: L.filter((a) => (a[0] - p[0]) * -Math.sin(o.yaw) + (a[1] - p[2]) * -Math.cos(o.yaw) < -6).length }; }; t.teleportar(-97, -281); t.avancar(1); t.olharPara(-Math.PI / 2, 0, 3); t.avancar(0.4); const a = c(); t.olharPara(Math.PI / 2, 0, 3); const b = c(); return [a, b]; });
conferir(R.every((r) => r.n > 0 && r.tras === 0), 'as árvores refletidas são as que estão à frente, mesmo logo depois de virar', R);
const O = await pg(() => { const t = window.__aguaParada.teste, A = window.__PULSY_TEST__.agua; t.teleportar(-757, 599); t.avancar(4); const antes = A.ondas().length; t.olharPara(0, 0, 3); window.PulsyGame.onAxis(0, -1); t.avancar(1.6); window.PulsyGame.onAxis(0, 0); const p = t.posicao(), L = A.ondas(), perto = L.filter((o) => Math.hypot(o[0] - p[0], o[1] - p[2]) < 6).length; t.teleportar(-690, 540); t.avancar(4); window.PulsyGame.onAxis(0, -1); t.avancar(1.5); window.PulsyGame.onAxis(0, 0); const q = t.posicao(); return { antes, perto, seco: A.ondas().filter((o) => Math.hypot(o[0] - q[0], o[1] - q[2]) < 6).length }; });
conferir(O.perto >= 2 && O.seco === 0, 'andar na água abre rodas; no seco, nenhuma', O);

console.log('\n[Represa e horizonte]');
const G = await pg(() => { const t = window.__aguaParada.teste, W = window.__PULSY_TEST__, r = {}; t.teleportar(-80, -905); t.avancar(1); let M = null; window.__aguaParada.teste.olharPara(0, 0.05, 1); for (const q of ['alta', 'media', 'baixa']) { t.qualidade(q); t.avancar(0.2); r[q] = t.varrer(null).triangulos; } t.qualidade('alta'); return r; });
conferir(G.alta <= 80000 && G.media <= 55000 && G.baixa <= 38000, `a represa cabe no teto (${G.alta} · ${G.media} · ${G.baixa} triângulos)`, G);
const H = await pg(() => { const t = window.__aguaParada.teste, H = window.__PULSY_TEST__.horizonte; t.teleportar(-96, -281); t.avancar(0.5); const a = H.morros(); return { a, tapados: a.filter((m) => m[2] > 0.01).length, faces: H.faces() }; });
conferir(H.a.length > 12 && H.tapados > 0 && H.faces < 900, `o morro tapa o que está atrás dele (${H.tapados} de ${H.a.length} marcos com terreno na frente)`, H);

const erros = jogo.erros(), viol = await jogo.violacoes();
conferir(!erros.length && !viol.length, 'nenhum erro no console nem violação da CSP', { erros: erros.slice(0, 5), viol });
await jogo.fechar();
terminar('testar-agua');
