#!/usr/bin/env node
/**
 * Estruturas com a Base DE VERDADE (precisa de um cartucho com 66-base): põe pelo contrato, usa, grava, carrega, fotografa.
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/base-de-verdade.mjs --cartucho <arquivo> [--capturas <pasta>]
 */
import { abrir, conferir, terminar, esperar } from './comum.mjs';
const jogo = await abrir(), { pg } = jogo; await jogo.comecar(); await jogo.telaCheia(true);
if (!(await pg(() => !!window.__PULSY_TEST__.base))) { console.log('  este cartucho não tem a 66-base: nada a conferir'); await jogo.fechar(); process.exit(0); }
let r = await pg(() => {
  const W = window.__PULSY_TEST__, t = window.__aguaParada.teste, B = W.base; window.t = t; window.C = W.clima; window.E = W.estruturas; W.afogados.ambiente(false); W.afogados.limpar(); t.qualidade('media'); t.teleportar(-700, 566); t.avancar(0.5);
  const X = 5, Z = 4, no = [], p = (id, x, z, a, g) => { const q = B.por(id, 0, X + x, Z + z, a, g); if (!q) no.push(id + '@' + [x, z, a, g]); return q; };
  for (let x = 0; x < 4; x++) for (let z = 0; z < 3; z++) p('fundacao-de-madeira', x, z, 0, 0);
  for (let x = 0; x < 4; x++) { p(x % 2 ? 'janela-de-madeira' : 'parede-de-madeira', x, 0, 0, 0); p(x === 1 ? 'vao-de-madeira' : x === 3 ? 'janela-de-madeira' : 'parede-de-madeira', x, 2, 0, 2); }
  for (let z = 0; z < 3; z++) { p('parede-de-madeira', 0, z, 0, 1); p(z === 1 ? 'janela-de-metal' : 'parede-de-metal', 3, z, 0, 3); }
  p('porta-de-madeira', 1, 2, 0, 2); for (let x = 0; x < 4; x++) for (let z = 0; z < 3; z++) p('telhado-de-madeira', x, z, 1, 0);
  window.cama = p('cama', 3, 0, 0, 0); window.bau = p('bau', 2, 0, 0, 0); p('bancada', 0, 1, 0, 1); window.fogo = p('fogueira', -1, 5, 0, 0); window.colet = p('coletor-de-chuva', -2, 2, 0, 0); p('purificador', -3, 2, 0, 0); window.ger = p('gerador', 5, 1, 0, 0); p('holofote', 4, 4, 0, 0); window.arm = p('armadilha-de-espinhos', 2, 7, 0, 0); p('portao-de-garagem', -3, 8, 0, 2); p('bancada-mecanica', 6, -2, 0, 0);
  t.avancar(0.6); return { no, l: E.lista().map((v) => [v.id, +v.x.toFixed(1), +v.y.toFixed(2), +v.z.toFixed(1), v.teto]) };
});
conferir(r.l.length >= 9, 'as estruturas postas pela Base chegam às Estruturas', r); if (r.no.length) console.log('   recusadas pela Base:', r.no.join('  '));
r = await pg(() => { if (window.fogo) { window.fogo.dados.a = 1; window.fogo.dados.q = 200; window.fogo.dados.l = 4; } if (window.ger) { window.ger.dados.g = 5; window.ger.dados.a = 1; window.ger.dados.q = 100; } if (window.colet) window.colet.dados.n = 6; window.bau.dados.i = [['madeira', 9]]; C.fixar(22, 0); t.avancar(0.6); return { f: E.fachos().length, luz: E.lista().map((v) => [v.id, v.luz]), cama: E.cama() }; });
conferir(r.f === 1 && r.luz.some((v) => v[0] === 'fogueira' && v[1] > 0) && r.cama, 'fogueira, gerador e holofote acendem; a cama coberta já é ponto de retorno', r);
const foto = async (nome, h, c, x, z, yaw, pitch, cam) => { await pg(([hh, cc, a, b, y, p, k]) => { C.fixar(hh, cc); t.teleportar(-716 + a * 2, 544 + b * 2); t.olharPara(y, p, k); t.avancar(2.5); t.teleportar(-716 + a * 2, 544 + b * 2); t.olharPara(y, p, k); }, [h, c, x, z, yaw, pitch, cam]); await esperar(350); await jogo.capturar(nome + '.png'); const i = await pg(() => { const n = window.__aguaParada.info(), d = t.quemDesenha(); return [n.desenhos, n.triangulos, Object.entries(d).filter(([k]) => /^base|^luzes/.test(k))]; }); console.log('   ', nome, JSON.stringify(i)); };
await foto('base-dia', 15.5, 0, 4, 13.5, -0.3, 0.05, 3); await foto('base-noite', 22.5, 0, 6, 13.2, 0.05, 0.08, 3); await foto('base-quarto', 9, 0, 7.4, 5.9, -0.7, 0.25, 1); await foto('base-quarto-noite', 22, 0, 7.4, 5.9, -0.7, 0.25, 1); await foto('base-dentes', 11, 0, 15, 8, 1.2, 0, 3);
r = await pg(() => { C.fixar(22, 0); C.fixar(null, 0); window.__PULSY_TEST__.sobrevivencia.barras(80, 80); const c = window.cama; t.teleportar(c.x - 1.6, c.z + 0.3); t.olharPara(-1.5, 0.1, 3); t.avancar(0.3); const k = E.contato(); E.usar(); const s = !!E.sono(); let n = 0; while (E.sono() && n++ < 60) t.avancar(0.5); return { k, s, hora: t.relogio(), pos: t.posicao(), cama: E.cama(), y: c.y }; });
conferir(r.s && Math.abs(r.pos[1] - r.y) < 0.3, 'dorme e levanta em cima do piso, ao lado da cama', r);
// a casa vai de (-706, 552) a (-698, 558): quem levanta tem de estar DENTRO dela
const dentro = (p) => p[0] > -706 && p[0] < -698 && p[2] > 552 && p[2] < 558;
conferir(dentro(r.pos), 'levanta dentro de casa, e não do outro lado da parede', r.pos);
r = await pg(() => { t.avancar(0.2); const p = JSON.parse(localStorage.getItem('agua-parada.partida.v1')); return { e: p.sistemas.estruturas, tam: JSON.stringify(p.sistemas.base || {}).length }; });
conferir(r.e && r.e.c, 'a noite dormida ficou gravada com a cama', r);
// o ataque acorda quem dorme, e eles vêm
r = await pg(() => { const A = window.__PULSY_TEST__.ataque, c = window.cama; C.fixar(23, 0.6); C.fixar(null, 0.6); window.__PULSY_TEST__.sobrevivencia.barras(80, 80); const v = E.cama(); t.teleportar(v.x, v.z); t.olharPara(v.rumo, 0.1, 3); t.avancar(0.3); const k = E.contato(); E.usar(); t.avancar(1.5); const s = !!E.sono(); A.comecar(0); t.avancar(0.2); const f = { k, s, depois: !!E.sono(), e: A.estado().estado, pos: t.posicao() }; t.avancar(34); f.vieram = window.__PULSY_TEST__.afogados.lista().length; A.terminar(); A.zerar(); A.pausa(1e9); window.__PULSY_TEST__.afogados.limpar(); window.__PULSY_TEST__.sobrevivencia.barras(80, 80); return f; });
conferir(r.s && !r.depois && r.e === 'aviso' && dentro(r.pos) && r.vieram > 0, 'o ataque acorda quem dorme, dentro de casa, e eles chegam', r);
// morrer longe e acordar na cama da base
r = await pg(async () => { const c = window.cama; t.teleportar(-760, 700); t.avancar(0.3); window.__PULSY_TEST__.sobrevivencia.ferir(500, 'queda'); t.avancar(5); await new Promise((ok) => setTimeout(ok, 300)); return { e: window.__aguaParada.estado(), c: [c.x, c.y, c.z], g: JSON.parse(localStorage.getItem('agua-parada.partida.v1')).sistemas.jogador.p }; });
conferir(Math.hypot(r.g[0] - r.c[0], r.g[2] - r.c[2]) < 2.5 && Math.abs(r.g[1] - r.c[1]) < 0.4, 'a morte já grava que se acorda na cama', r);
await esperar(700); await pg(() => { window.PulsyGame.onButton('a', true); window.PulsyGame.onButton('a', false); }); await esperar(900);
r = await pg(() => ({ e: window.__aguaParada.estado(), p: t.posicao(), c: [window.cama.x, window.cama.y, window.cama.z], hora: C.estado().hora, teto: window.__PULSY_TEST__.base.pecas(0).length }));
conferir(Math.hypot(r.p[0] - r.c[0], r.p[2] - r.c[2]) < 2.5 && Math.abs(r.p[1] - r.c[1]) < 0.4 && dentro(r.p) && r.teto > 20, 'depois da morte acorda dentro de casa, ao lado da cama, com a base de pé', r); await esperar(600); await pg(() => { if (window.__aguaParada.estado() !== 'jogando') { window.PulsyGame.onButton('a', true); window.PulsyGame.onButton('a', false); } }); await esperar(500); conferir((await pg(() => window.__aguaParada.estado())) === 'jogando', 'e segue jogando'); await pg(() => t.avancar(0.5)); await jogo.capturar('acordou.png');
r = await pg(() => { const n = E.lista().length, antes = window.__PULSY_TEST__.saque.estado().sacos.length; window.__PULSY_TEST__.base.tirar(window.bau, 'destruida'); window.__PULSY_TEST__.base.tirar(window.cama, 'destruida'); t.avancar(0.3); const s = window.__PULSY_TEST__.saque.estado().sacos; return { n, depois: E.lista().length, cama: E.cama(), sacos: s.length - antes, tem: JSON.stringify(s) }; });
conferir(r.depois === r.n - 2 && !r.cama && /"madeira",\d+/.test(r.tem), 'baú destruído larga o que tinha; sem cama não há ponto de retorno', r);
conferir(jogo.erros().length === 0, 'sem erros', jogo.erros().slice(0, 4)); await jogo.fechar(); terminar('base de verdade');
