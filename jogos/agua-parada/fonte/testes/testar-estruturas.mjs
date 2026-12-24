#!/usr/bin/env node
/**
 * Estruturas da base (67), luzes de quem constrói (53) e dormir (52): cada uma faz o que `pecas.json` e 30 §9.2 dizem.
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-estruturas.mjs [--cartucho <arquivo>]
 * A Base é um dublê (duble-base.mjs): a 66 tem o teste dela.
 */
import { abrir, conferir, terminar, esperar } from './comum.mjs';
import { DUBLE } from './duble-base.mjs';
const jogo = await abrir(); const { pg } = jogo;
conferir(await jogo.comecar(), 'a partida começa'); await jogo.telaCheia(true);
const perto = (a, b, m = 0.02) => Math.abs(a - b) <= m;
await pg(() => { const W = window.__PULSY_TEST__; W.afogados.ambiente(false); W.afogados.limpar(); });
const programas = await pg(() => window.__aguaParada.info().programas);
await pg(DUBLE);
await pg(() => {
  const W = window.__PULSY_TEST__, t = window.__aguaParada.teste, B = window.__base;
  window.E = W.estruturas; window.I = W.inventario; window.S = W.sobrevivencia; window.C = W.clima; window.t = t; window.avisos = []; window.abriu = []; E.aoAbrir((f) => window.abriu.push(f));
  /** Cena limpa: hora, chuva, mochila vazia, jogador de frente para a estrutura (ao sul dela, olhando para o norte). */
  window.cena = (h, chuva, id, dados, teto) => { if (Estruturas_dorme()) E.acordar; W.afogados.limpar(); B.limpar(); I.esvaziar(); C.fixar(h, chuva); C.fixar(null, chuva); S.definir(100, 100); S.barras(80, 80); window.abriu.length = 0; if (id === 'cama') t.avancar(7); const p = id ? B.por(id, 0, 7, 7, 0, 0, dados || {}) : null; if (teto) B.telhado(0, 6, 8, 6, 9); if (p) { t.teleportar(p.x, p.z + (id === 'cama' || id === 'bancada-mecanica' ? 2.6 : 1.6)); t.olharPara(0, 0.1, 3); } t.avancar(0.6); return p; };
  window.Estruturas_dorme = () => !!E.sono();
});
const est = () => pg(() => E.lista());
const c1 = () => pg(() => E.contato());

console.log('\n malhas (57)');
let m = await pg(() => {
  const M = window.__PULSY_TEST__.malhasBase, ids = M.ids(), t0 = performance.now(), T = ids.map((id) => [id, M.tri(id, 0, 0), M.tri(id, 0, 1), M.tri(id, 0, 2)]), ms = performance.now() - t0;
  // um terreno cheio: 400 peças em 16 × 16 células (casa grande de três andares, cerca em volta e uma de cada estrutura), visto do meio e da beira
  const L = [], p = (id, x, z) => L.push({ id, variacao: L.length % 3, x, z }), E2 = ['bau', 'cama', 'fogueira', 'bancada', 'bancada-mecanica', 'coletor-de-chuva', 'purificador', 'gerador', 'holofote', 'armadilha-de-espinhos', 'escada-de-madeira', 'escada-de-mao', 'barricada'];
  for (let i = 0; i < 64; i++) p('cerca-farpada', i < 32 ? (i % 16) * 2 : i % 2 * 32, i < 32 ? (i % 2) * 32 : (i - 32)); E2.forEach((id, i) => p(id, 8 + i, 8 + i)); for (let i = 0; i < 12; i++) p('armadilha-de-espinhos', i * 2, 30);
  const casa = ['fundacao-de-madeira', 'piso-de-madeira', 'telhado-de-madeira', 'parede-de-tijolo', 'janela-de-madeira', 'parede-de-metal', 'parede-de-madeira']; for (let i = 0; L.length < 400; i++) p(casa[i % 7], 8 + (i * 2) % 16, 8 + Math.floor(i / 8) % 8 * 2);
  const N = {}; for (const q of ['alta', 'media', 'baixa']) N[q] = [[16, 16], [16, 34], [60, 16]].map(([x, z]) => { const r = M.niveis(L, x, z, q); return [r[0], [0, 1, 2].map((n) => r[1].filter((v) => v === n).length)]; });
  return { n: ids.length, T, ms, N, pecas: L.length };
});
conferir(m.n === 34 && m.T.every((x) => x[1] >= x[2] && x[2] >= x[3] && x[3] > 0), `34 peças em três níveis (${m.ms.toFixed(0)} ms para fazer todas)`, m.T.filter((x) => !(x[1] >= x[2] && x[2] >= x[3])));
conferir(m.pecas === 400 && m.N.alta.every((v) => v[0] <= 12000) && m.N.media.every((v) => v[0] <= 8000) && m.N.baixa.every((v) => v[0] <= 5000), '400 peças cabem em 12, 8 e 5 mil triângulos', m.N); console.log('   ', JSON.stringify(m.N));

console.log('\n baú');
await pg(() => { window.p = cena(14, 0, 'bau'); });
let c = await c1(); conferir(c && c.rotulo === 'Abrir baú', 'perto dele o botão diz "Abrir baú"', c);
let r = await pg(() => { E.usar(); const f = window.abriu[0].bau; f.itens.push(['madeira', 7], ['pistola', 1, 9]); f.mudou(); return { titulo: f.titulo, carga: f.carga, i: window.p.dados.i, baus: 1 }; });
conferir(r.titulo === 'Baú' && r.carga === 60 && r.i.length === 2, 'abre a mochila com { bau } de 60 kg e o que se põe fica na peça', r);
r = await pg(() => { const antes = window.__PULSY_TEST__.saque.estado().sacos.length; window.__base.tirar(window.p); const s = window.__PULSY_TEST__.saque.estado().sacos; return { antes, depois: s.length, itens: s[s.length - 1] && s[s.length - 1].itens }; });
conferir(r.depois > r.antes && JSON.stringify(r.itens).includes('["madeira",7]') && JSON.stringify(r.itens).includes('pistola'), 'desmontado, os itens ficam num saco no chão', r);

console.log('\n bancadas');
r = await pg(() => { cena(14, 0, 'bancada'); const a = E.bancadas(), rot = E.contato().rotulo; E.usar(); const f = window.abriu[0]; t.teleportar(-700, 540); const longe = E.bancadas(); return { a, rot, f, longe }; });
conferir(r.a.bancada && !r.a.fogueira && r.rot === 'Fabricar' && r.f.fabricar === 'bancada' && !r.longe.bancada, 'a bancada vale a até 3 m e abre { fabricar: "bancada" }', r);
r = await pg(() => { cena(14, 0, 'bancada-mecanica'); const a = E.bancadas(), g = window.__base.por('gerador', 0, 12, 7, 0, 0, { g: 2 }), e0 = E.energia(); E.usar(); g.dados.a = 1; t.avancar(0.5); const a2 = E.bancadas(); g.dados.a = 0; return { a, a2, a3: E.bancadas(), e0, f: window.abriu[0] }; });
conferir(r.a['bancada-mecanica'] && r.f.fabricar === 'bancada-mecanica' && !r.a.gerador && r.a2.gerador && !r.a3.gerador, 'bancada mecânica: abre a dela, e `gerador` diz se há um ligado no terreno', r);

console.log('\n fogueira');
r = await pg(() => { const p = cena(22, 0, 'fogueira', { l: 0 }), a = E.contato().rotulo; I.dar('lenha', 3); const b = E.contato().rotulo; E.usar(); t.avancar(0.6); return { a, b, d: p.dados, conta: I.conta('lenha'), luz: E.lista()[0].luz, b2: E.bancadas().fogueira, acoes: E.contato().acoes, abre: (E.usar(0), window.abriu[0]), cl: C.listas().clima.slice(16, 32), f: E.lista()[0] }; });
conferir(r.a === 'Sem lenha' && r.b === 'Acender fogueira' && r.d.a === 1 && r.d.l === 2 && r.conta === 0, 'sem lenha avisa; com lenha acende e leva a da mochila', r);
conferir(r.b2 && r.luz > 5 && [0, 8].some((o) => perto(r.cl[o], r.f.x) && r.cl[o + 3] > 3 && r.cl[o + 7] > 8), 'acesa vale como fogo de cozinhar e clareia o mundo de verdade', r.cl);
conferir(r.acoes[0] === 'Cozinhar e ferver' && r.acoes.includes('Apagar') && r.abre.fabricar === 'fogueira', 'acesa, oferece cozinhar (abre { fabricar: "fogueira" }) e apagar', r.acoes);
r = await pg(() => { const p = E.lista()[0]; return p.dados; });
const queima = await pg(() => { for (let i = 0; i < 24; i++) { C.avancar(0.5); t.avancar(0.3); } const p = E.lista()[0]; return { d: p.dados, luz: p.luz, b: E.bancadas().fogueira }; });
conferir(!queima.d.a && queima.luz === 0 && !queima.b, '3 lenhas acabam depois de 12 min (12 horas do jogo) e ela apaga', queima);
r = await pg(() => { const p = cena(22, 0, 'fogueira', { l: 2 }); E.usar(); t.avancar(0.4); const antes = p.dados.a; C.fixar(null, 0.6); t.avancar(1); const depois = p.dados.a; E.usar(); return { antes, depois, denovo: p.dados.a }; });
conferir(r.antes === 1 && !r.depois && !r.denovo, 'a chuva apaga e não deixa acender ao relento', r);
r = await pg(() => { const p = cena(22, 0.6, 'fogueira', { l: 2 }, true); E.usar(); t.avancar(2.5); return p.dados; });
conferir(r.a === 1, 'com telhado em cima ela pega e fica acesa na chuva', r);

console.log('\n coletor de chuva');
r = await pg(() => { const p = cena(14, 0.6, 'coletor-de-chuva'); C.fixar(14, 0.6); const r0 = E.contato().rotulo; return { r0, d: p.dados }; });
conferir(r.r0 === 'Coletor vazio', 'vazio, o rótulo diz que está vazio', r);
r = await pg(() => { const p = cena(8, 0.6, 'coletor-de-chuva'); const h0 = window.__aguaParada.teste.relogio(); C.fixar(null, 0.6); for (let i = 0; i < 15; i++) { C.avancar(0.1); C.fixar(null, 0.6); t.avancar(0.26); } return { n: p.dados.n, rot: E.contato().rotulo, malha: E.malha(), h0, h1: window.__aguaParada.teste.relogio() }; });
conferir(r.n >= 2 && r.n <= 4 && r.rot === `Pegar água suja (${r.n})` && r.malha.visivel, 'na chuva enche 1 água suja a cada 30 s de jogo, o rótulo conta e o nível aparece', r);
r = await pg(() => { const p = window.__base.pecas(0)[0], n = p.dados.n; E.usar(); return { n, d: p.dados.n, conta: I.conta('agua-suja') }; });
conferir(r.d === 0 && r.conta === r.n, 'pegar leva tudo para a mochila', r);
r = await pg(() => { const p = cena(8, 1, 'coletor-de-chuva', {}, false); for (let i = 0; i < 80; i++) { C.avancar(0.1); C.fixar(null, 1); t.avancar(0.26); } const q = p.dados.n; const s = cena(8, 0, 'coletor-de-chuva'); C.avancar(3); t.avancar(0.3); return { q, seco: s.dados.n || 0 }; });
conferir(r.q === 10 && r.seco === 0, 'guarda no máximo 10 e não enche no seco', r);

console.log('\n purificador');
r = await pg(() => { const p = cena(8, 0, 'purificador'); const a = E.contato().rotulo; I.dar('agua-suja', 7); const b = E.contato().rotulo; E.usar(); const q = { s: p.dados.s, conta: I.conta('agua-suja') }; C.avancar(2.5); t.avancar(0.3); const d = JSON.parse(JSON.stringify(p.dados)); const rot = E.contato(); E.usar(0); return { a, b, q, d, rot, limpa: I.conta('agua-limpa') }; });
conferir(r.a === 'Purificador vazio' && r.b === 'Pôr água suja (5)' && r.q.s === 5 && r.q.conta === 2, 'a fila aceita 5 garrafas', r);
conferir(r.d.l === 2 && r.d.s === 3 && r.d.f === 18 && r.rot.rotulo === 'Pegar água limpa (2)' && r.limpa === 2, '1 por minuto de jogo, o filtro conta e o rótulo diz quantas há', r);
r = await pg(() => { const p = cena(8, 0, 'purificador', { s: 3, f: 1 }); C.avancar(3); t.avancar(0.3); const d = JSON.parse(JSON.stringify(p.dados)); E.usar(0); const semF = E.contato().rotulo; I.dar('filtro-de-carvao', 1); const com = E.contato().rotulo; E.usar(0); return { d, semF, com, f: p.dados.f }; });
conferir(r.d.l === 1 && r.d.f === 0 && r.semF === 'Filtro gasto' && r.com === 'Trocar o filtro' && r.f === 20, 'com o filtro gasto ele para até trocar (20 garrafas)', r);
r = await pg(() => { const p = cena(8, 0, 'purificador'), c = window.__base.por('coletor-de-chuva', 0, 8, 7, 0, 0, { n: 6 }); C.avancar(4); t.avancar(0.3); return { p: p.dados, c: c.dados }; });
conferir(r.p.l === 4 && r.p.s + r.c.n === 2, 'ao lado de um coletor, puxa a água suja sozinho', r);

console.log('\n gerador e holofote');
r = await pg(() => { const h = cena(23, 0, 'holofote'), a = E.contato().rotulo, g = window.__base.por('gerador', 0, 12, 7, 0, 0, {}); I.dar('gasolina', 2); window.barulhos = 0; t.teleportar(g.x, g.z + 1.6); t.olharPara(0, 0.1, 3); t.avancar(0.3); const b = E.contato(); E.usar(0); const c = E.contato(); E.usar(0); t.avancar(0.6); return { a, b, c, g: g.dados, d: E.lista().map((v) => [v.id, v.luz]), fachos: E.fachos(), cl: C.listas().clima.slice(16, 32) }; });
conferir(r.a === 'Holofote apagado' && r.b.rotulo === 'Pôr gasolina (2)' && r.c.rotulo === 'Ligar gerador (2 L)' && r.g.a === 1, 'sem energia o holofote não acende; o gerador recebe gasolina e liga', r);
conferir(r.fachos.length === 1 && r.fachos[0].alcance === 30 && perto(r.fachos[0].rumo, 0) && [r.cl[7], r.cl[15]].some((v) => perto(v, -30, 0.1)), 'ligado, o holofote a menos de 16 m acende: facho de 30 m para os outros módulos e luz no chão', r);
r = await pg(() => { const g = window.__base.pecas(0)[1]; C.avancar(6.2); t.avancar(0.3); const meio = g.dados.g; C.avancar(6); t.avancar(0.5); return { meio, g: g.dados, fachos: E.fachos().length }; });
conferir(r.meio === 0 && !r.g.a && r.fachos === 0, '1 gasolina dá 6 min; acabou, o motor para e o holofote apaga', r);
r = await pg(() => { const h = cena(23, 0, 'holofote'); window.__base.por('gerador', 0, 15, 15, 0, 0, { g: 5, a: 1, q: 100 }); t.avancar(0.5); return { f: E.fachos().length }; });
conferir(r.f === 0, 'gerador a mais de 16 m não alimenta', r);
r = await pg(() => { const p = cena(23, 0, 'gerador', { g: 3, a: 1, q: 300 }); const W = window.__PULSY_TEST__; if (W.ataque) { W.ataque.zerar(); W.ataque.pausa(1e9); } W.afogados.ambiente(false); W.afogados.limpar(); const s = window.__PULSY_TEST__.afogados.por('andarilho', p.x + 14, p.z, 0, 'parado'); t.avancar(3.2); const l = window.__PULSY_TEST__.afogados.lista(); return { e: l.map((a) => a.estado) }; });
conferir(r.e.length === 1 && r.e[0] !== 'parado', 'ligado, faz barulho e o Afogado a 14 m vem ver', r);
r = await pg(() => { const g = cena(12, 0, 'gerador', { g: 3, a: 1, q: 300 }), f = window.__base.por('fogueira', 0, 9, 9, 0, 0, { l: 2, a: 1, q: 100 }), pu = window.__base.por('purificador', 0, 5, 5, 0, 0, { s: 3 }); t.teleportar(-420, 330); t.avancar(0.5); C.avancar(2.2); t.avancar(0.3); return { g: g.dados, f: f.dados, pu: pu.dados, luz: E.lista().map((v) => v.luz) }; });
conferir(r.g.q > 298 && r.f.q > 98 && r.pu.l === 2 && r.luz.every((v) => v === 0), 'longe da base: gasolina e lenha esperam, a fila do purificador anda, nada fica iluminado', r);

console.log('\n armadilha');
r = await pg(() => { const p = cena(12, 0, 'armadilha-de-espinhos'); const inteira = E.contato(); p.dados.usos = 0; E.mudou(p); const a = E.contato(), v = E.variacao(p); E.usar(); const sem = p.dados.usos; I.dar('madeira', 5); E.usar(); return { inteira, a, v, sem, usos: p.dados.usos, conta: I.conta('madeira'), v2: E.variacao(p), refeitas: window.__base.refeitas.length }; });
conferir(!r.inteira && r.a.rotulo === 'Rearmar (2 tábuas)' && r.v === 9 && r.sem === 0 && r.usos === 12 && r.conta === 3 && r.v2 === 0 && r.refeitas === 2, 'gasta muda de desenho; rearmar custa 2 tábuas e volta a 12 usos', r);

console.log('\n dormir');
const tentar = (h, chuva, teto, antes) => pg(([hh, ch, te, a]) => { const p = cena(hh, ch, 'cama', {}, te); if (a === 'fome') S.barras(5, 80); if (a === 'sede') S.barras(80, 5); if (a === 'perto') { window.__PULSY_TEST__.afogados.por('andarilho', p.x + 15, p.z, 0, 'parado'); } const m = E.motivo(); const c = E.contato(); E.usar(); const s = E.sono(); if (s) E.acordar('levantou'); t.avancar(0.3); return { m, rot: c && c.rotulo, dorme: !!s, aviso: document.getElementById('aviso') ? document.getElementById('aviso').textContent : '' }; }, [h, chuva, teto, antes]);
r = await tentar(22, 0, false); conferir(r.rot === 'Dormir' && r.m === 'semTeto' && !r.dorme && /telhado/.test(r.aviso), 'sem telhado não dorme, e o motivo aparece escrito', r);
r = await tentar(14, 0, true); conferir(r.m === 'hora' && !r.dorme, 'de dia, sem chuva, não dorme', r);
r = await tentar(14, 0.6, true); conferir(!r.m && r.dorme, 'de dia, com chuva, dorme', r);
r = await tentar(22, 0, true, 'fome'); conferir(r.m === 'fome' && !r.dorme, 'com fome abaixo de 10 não dorme', r);
r = await tentar(22, 0, true, 'sede'); conferir(r.m === 'sede' && !r.dorme, 'com sede abaixo de 10 não dorme', r);
r = await tentar(22, 0, true, 'perto'); conferir(r.m === 'perto' && !r.dorme, 'com Afogado a menos de 25 m não dorme', r);
r = await pg(() => { const p = cena(22, 0, 'cama', {}, true); S.definir(50, 30); S.barras(80, 80); S.ligar('fratura'); const f0 = S.estado().est || S.estado(); const dia = t.relogio().dia; E.usar(); t.avancar(0.5); const meio = { sono: E.sono(), tela: getComputedStyle(document.getElementById('sono')).display }; let k = 0; while (E.sono() && k++ < 60) t.avancar(0.5); const e = S.estado(); return { meio, k, e, rel: t.relogio(), dia, pos: t.posicao(), cama: E.cama(), p: [p.x, p.y, p.z], tela: getComputedStyle(document.getElementById('sono')).display }; });
conferir(r.meio.sono && r.meio.tela === 'flex' && perto(r.meio.sono.alvo, 8, 0.25), 'deita, a tela fecha e a noite tem 8 horas até as 6h', r.meio);
conferir(r.rel.dia === r.dia + 1 && perto(r.rel.hora, 6.15, 0.2) && r.tela === 'none', 'acorda às 6h do dia seguinte e a tela some', r.rel);
conferir(perto(r.e.vida, 90, 2) && perto(r.e.fome, 70, 1) && perto(r.e.sede, 65, 1) && r.e.folego === 100, 'a noite custa 10 de fome e 15 de sede e cura 40 de vida', r.e);
conferir(r.cama && Math.hypot(r.cama.x - r.p[0], r.cama.z - r.p[2]) < 2.6 && Math.hypot(r.pos[0] - r.cama.x, r.pos[2] - r.cama.z) < 0.5, 'levanta ao lado da cama, que vira o ponto de retorno', [r.cama, r.pos]);
r = await pg(() => { S.ligar('fratura'); const n = []; for (let i = 0; i < 2; i++) { C.fixar(22, 0); C.fixar(null, 0); S.barras(80, 80); t.teleportar(window.__base.pecas(0)[0].x, window.__base.pecas(0)[0].z + 2.6); t.olharPara(0, 0.1, 3); E.usar(); let k = 0; while (E.sono() && k++ < 60) t.avancar(0.5); n.push(JSON.stringify(S.estado())); } return n; });
conferir(/fratura/.test(r[0]) && r[0] !== r[1], 'a perna quebrada passa em duas noites', r.map((s) => s.slice(-160)));
const barulho = (f) => pg((quem) => { const p = cena(22, 0, 'cama', {}, true); E.usar(); t.avancar(4); const h = E.sono() && E.sono().horas; if (quem === 'longe') window.__PULSY_TEST__.afogados.barulho(p.x + 60, p.z, 100); if (quem === 'perto') window.__PULSY_TEST__.afogados.barulho(p.x + 20, p.z, 40); if (quem === 'dano') S.ferir(5, 'afogado', p.x + 1, p.z); if (quem === 'ataque') E.acordar('ataque'); if (quem === 'toque') document.getElementById('sono').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); const s = !!E.sono(); if (s) E.acordar('levantou'); t.avancar(0.4); return { h, s, aviso: document.getElementById('aviso').textContent, hora: t.relogio().hora, modo: t.olhar() }; }, f);
r = await barulho('longe'); conferir(r.h > 1 && r.s, 'barulho a 60 m não acorda', r);
r = await barulho('perto'); conferir(!r.s && /barulho/.test(r.aviso), 'barulho a 20 m acorda, com o motivo', r);
r = await barulho('dano'); conferir(!r.s, 'quem leva um golpe acorda', r);
r = await barulho('ataque'); conferir(!r.s && /base/.test(r.aviso), '`Estruturas.acordar("ataque")` acorda', r);
r = await barulho('toque'); conferir(!r.s && r.hora > 23 && r.hora < 24, 'um toque na tela levanta antes da hora', r);

console.log('\n salvar e carregar');
r = await pg(() => { const p = cena(22, 0, 'cama'), relento = E.cama(); window.__base.telhado(0, 6, 8, 6, 9); const nova = !!E.cama(), so = E.salvar(); E.usar(); t.avancar(2); E.acordar('levantou'); const antes = Object.assign({}, E.cama()), g = E.salvar(); E.carregar({}); const vazio = !!E.salvar().c; E.carregar(JSON.parse(JSON.stringify(g))); const depois = E.cama(); E.carregar({ c: ['x', 1, 2, 3, 4] }); const torto = !!E.salvar().c; E.carregar(g); window.__base.tirar(p); return { relento, nova, so, antes, g, vazio, depois, torto, sem: E.cama(), salvo: !!localStorage.getItem('agua-parada.partida.v1') }; });
conferir(!r.relento && r.nova && !r.so.c, 'cama nova só vale de retorno com telhado em cima, mesmo antes de dormir nela', r);
conferir(r.antes && !r.vazio && r.depois && perto(r.depois.x, r.antes.x) && !r.torto && !r.sem && r.salvo, 'o ponto de retorno volta igual, save torto não quebra, e some com a cama; dormir grava a partida', r);
r = await pg(() => { const p = cena(22, 0, 'fogueira', { l: 2, a: 1, q: 100 }); const d = JSON.stringify(p.dados); window.__base.limpar(); window.__base.por('fogueira', 0, 7, 7, 0, 0, JSON.parse(d)); t.avancar(0.6); return { d, l: E.lista()[0] }; });
conferir(r.l.dados.a === 1 && r.l.luz > 0 && r.d.length < 60, 'uma fogueira acesa volta acesa só com `peca.dados`', r);
r = await pg(() => { cena(22, 0); for (let i = 0; i < 16; i++) window.__base.por('fogueira', 0, i % 8, 4 + 3 * Math.floor(i / 8), 0, 0, { l: 2, a: 1, q: 100 }); t.avancar(0.6); const n = E.lista().filter((v) => v.luz > 0).length; window.__base.limpar(); t.avancar(0.3); return { n, sobra: C.estado().luzes.length, bases: E.lista().length }; });
conferir(r.n === 12 && r.bases === 0 && r.sobra <= 12, '16 fogueiras: cabem 12 luzes, o resto fica sem halo e nada quebra; tirar devolve as vagas', r);

console.log('\n desenho');
await esperar(400);
r = await pg((antes) => ({ agora: window.__aguaParada.info().programas, antes }), programas);
conferir(r.agora > 0 && r.agora === r.antes, 'nenhum programa de vídeo novo depois do começo', r);
conferir((await pg(() => C.faltou())).length === 0, 'os trechos de shader que o clima troca foram achados', await pg(() => C.faltou()));
conferir(jogo.erros().length === 0 && (await jogo.violacoes()).length === 0, 'sem erros nem violações', jogo.erros().slice(0, 5));
await jogo.fechar(); terminar('estruturas');
