#!/usr/bin/env node
/**
 * Teste do que se arremessa (82-arremesso.js, 56-armas.js, 54-inventario.js, 12-toque.js, 62-afogados.js): arco e voo,
 * granada, garrafa, isca, atalho que aponta para a mochila, cancelar com o dedo, save, morte e custo de desenho.
 *
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-arremesso.mjs [--parte 1..4]
 *     opções: --cartucho <arquivo>   --capturas <pasta>
 */
import { abrir, conferir, esperar, terminar } from './comum.mjs';

const jogo = await abrir({ largura: 828, altura: 411 });
conferir(await jogo.comecar(), 'começa a partida');
const { pg } = jogo;
await pg(() => {
  window.requestAnimationFrame = () => 1;
  const J = window.__PULSY_TEST__, t = window.__aguaParada.teste, G = window.PulsyGame, af = J.afogados, ar = J.armas, inv = J.inventario, X = -760, Z = 660;
  af.ambiente(false); af.limpar(); J.ajuda('desligado'); J.clima.fixar(12, 0);
  const C = window.C = {
    J, t, G, af, ar, inv, X, Z, voo: () => J.arremesso.estado(),
    // campo limpo, `id` na mão com `n` unidades, olhando para o norte
    pronto(id, n = 3, cam = 1, pitch = 0.05) {
      af.limpar(); J.arremesso.limpar(); J.sobrevivencia.curar(100); ['granada', 'garrafa-incendiaria', 'isca-sonora'].forEach((x) => { const q = inv.conta(x); if (q) inv.remover(x, q); });
      t.teleportar(X, Z); inv.dar(id, n); t.avancar(1); ar.equipar(id);   // a mão termina de subir antes de trocar
      t.olharPara(0, pitch, cam); t.avancar(1);
    },
    lancar(segura = 0.4) { G.onButton('a', true); t.avancar(segura); const arco = C.voo().arco; G.onButton('a', false); t.avancar(0.2); return arco; },
    ate(fn, s = 8, passo = 0.1) { let k = 0; while (!fn() && k < s) { t.avancar(passo); k += passo; } return k; },
    tecla(c, s) { const e = (n) => window.dispatchEvent(new KeyboardEvent(n, { code: c, key: c, bubbles: true })); e('keydown'); t.avancar(s); e('keyup'); },
    vida: () => J.sobrevivencia.estado().vida,
    z: (id) => af.lista().find((e) => e.id === id),
  };
});
const PARTE = process.argv.indexOf('--parte'), parte = (n) => PARTE < 0 || Number(process.argv[PARTE + 1]) === n;

if (parte(1)) {
console.log('\n[Na mão e nos atalhos]');
{
  const r = await pg(() => {
    const a0 = C.ar.estado().atalhos.slice(); C.inv.dar('granada', 2); const a1 = C.ar.estado(); C.inv.dar('isca-sonora', 1); C.inv.dar('garrafa-incendiaria', 1); const a2 = C.ar.estado().atalhos.slice(), p = C.inv.estado();
    C.ar.equipar('granada'); C.t.avancar(1); const m = C.ar.estado();
    return { a0, a1: a1.atalhos, naMao: a1.id, a2, m: [m.id, m.pente, m.arremesso], pilha: C.inv.pilhas().filter((x) => x.id === 'granada'), peso: p.peso };
  });
  conferir(r.a0[2] === null && r.a1[3] === 'granada' && r.naMao === 'pistola', 'a primeira granada vai para o último atalho livre e não tira a pistola da mão', r);
  conferir(r.a2.join() === 'pistola,pe-de-cabra,isca-sonora,granada', 'o segundo tipo ocupa o outro; o terceiro fica só na mochila', r.a2);
  conferir(r.m[0] === 'granada' && r.m[1] === 2 && r.pilha.length === 1 && r.pilha[0].n === 2 && r.pilha[0].atalho === 3, 'na mão conta quantas há; a mochila mostra uma pilha só, com o atalho marcado', r);
  const v = await pg(() => { const v = C.ar.vista(); const x = document.querySelector('#toque .botao.a use').getAttribute('href'), q = [...document.querySelectorAll('.t-atalho .q')].map((e) => e.textContent); return { ch: v.chamadas, tri: v.triangulos, x, q, pen: document.querySelector('#municao .pen, .t-municao .pen').textContent }; });
  conferir(v.ch === 1 && v.x === '#i-lancar' && v.q[3] === '2' && v.pen === '× 2', 'uma malha na mão, o botão de ataque vira Lançar e a barra mostra × 2', v);
}
console.log('\n[Arco e voo]');
for (const cam of [1, 3]) for (const id of ['granada', 'isca-sonora', 'garrafa-incendiaria']) {
  const r = await pg(([id, cam]) => {
    C.pronto(id, 2, cam); const arco = C.lancar(), n = C.inv.conta(id); let pouso = null;
    C.ate(() => { const e = C.voo(), v = e.voos[0]; if (id === 'garrafa-incendiaria') { if (e.fogos.length) pouso = e.fogos[0]; } else if (v && v.quicou > 0) pouso = v; return pouso; }, 4, 1 / 30);
    return { arco, n, pouso, d: pouso ? Math.hypot(pouso.x - arco.x, pouso.z - arco.z) : 99, longe: Math.hypot(arco.x - C.X, arco.z - C.Z) };
  }, [id, cam]);
  conferir(r.arco.mostra && r.arco.bateu && r.d < 0.7 && r.n === 1, `${cam}ª pessoa, ${id}: cai onde o arco mostrou (a ${r.longe.toFixed(1)} m, ${r.d.toFixed(2)} m de diferença) e gasta uma`, r);
}
{
  const r = await pg(() => { const L = []; for (const id of ['granada', 'garrafa-incendiaria', 'isca-sonora']) { let m = 0; C.pronto(id, 1, 1); C.G.onButton('a', true); for (let p = -0.1; p >= -0.71; p -= 0.15) { C.t.olharPara(0, p, 1); C.t.avancar(0.1); const a = C.voo().arco; if (a.bateu) m = Math.max(m, Math.hypot(a.x - C.X, a.z - C.Z)); } C.tecla('KeyR', 0.1); C.G.onButton('a', false); L.push(m); } return L; });
  conferir(Math.abs(r[0] - 20) < 3 && Math.abs(r[1] - 18) < 3 && Math.abs(r[2] - 22) < 3, `alcance máximo perto do planejado (20, 18 e 22 m): ${r.map((x) => x.toFixed(1)).join(', ')}`, r);
}
{
  const r = await pg(() => {
    const K = C.J.colisao, c = K.inserirCaixa({ x: C.X, z: C.Z - 4, lx: 4, lz: 0.1, tipo: 'parede' }); C.pronto('granada', 1); const a = C.lancar(); C.ate(() => C.voo().voos.some((v) => v.parado), 3); const v = C.voo().voos[0];
    C.pronto('granada', 1); C.t.teleportar(C.X, C.Z - 3.6); C.t.olharPara(0, 0, 1); C.t.avancar(0.2); C.lancar(); const colado = C.voo().voos[0]; return { c, a, v, colado, muro: C.Z - 4 };
  });
  conferir(r.v && r.v.z > r.muro && r.v.quicou >= 1, 'granada bate na parede e volta, não atravessa', r);
  conferir(r.colado && r.colado.z > r.muro, 'colado na parede também não passa para o outro lado', r.colado);
  await pg((c) => C.J.colisao.remover(c), r.c);
}
}
if (parte(2)) {
console.log('\n[Granada]');
{
  const r = await pg(() => {
    C.pronto('granada', 1); const ids = [0, 2, 5, 9].map((d) => C.af.por('andarilho', C.X + d, C.Z - 60, 0, 'parado')); const b = C.af.por('blindado', C.X, C.Z - 62, 0, 'parado'), v0 = C.z(b).vida;
    const e = C.J.afogados; C.J.arremesso.explodir(C.X, 1, C.Z - 60); const L = ids.map((i) => C.z(i).vida), vb = C.z(b).vida; C.t.avancar(0.1); return { L, v0, vb, vida: C.vida() };
  });
  conferir(r.L[0] === 0 && r.L[1] === 0 && r.L[2] === 0 && r.L[3] === 60 && r.vida === 100, 'mata quem está até 5 m, não toca em quem está a 9 m, e a 60 m o jogador não sente', r);
  conferir(r.vb < r.v0, 'o blindado também sente', r);
  const p = await pg(() => {
    const s = (d, muro) => { C.pronto('granada', 1); const K = C.J.colisao, c = muro ? K.inserirCaixa({ x: C.X, z: C.Z - 1.5, lx: 5, lz: 0.12, tipo: 'parede' }) : null; const i = C.af.por('andarilho', C.X + 1, C.Z + 0.5, 0, 'parado'); C.J.arremesso.explodir(C.X, 1, C.Z - d); const o = [C.vida(), C.z(i).vida]; if (c) K.remover(c); return o; };
    return { perto: s(5), muro: s(5, true), fora: s(8) };
  });
  conferir(p.perto[0] < 60 && p.perto[0] > 0 && p.muro[0] === 100 && p.muro[1] === 60 && p.fora[0] === 100, 'fere quem jogou (metade do dano) a 5 m; atrás de uma parede não fere ninguém', p);
  const f = await pg(() => { C.pronto('granada', 1); C.lancar(); return C.ate(() => !C.voo().voos.length, 5) + 0.08; });
  conferir(Math.abs(f - 3) < 0.2, `a espoleta leva 3 s (${f.toFixed(2)})`, f);
}
console.log('\n[Garrafa incendiária]');
{
  const r = await pg(() => {
    C.pronto('garrafa-incendiaria', 1); const a = C.af.por('andarilho', C.X, C.Z - 50, 0, 'parado'), b = C.af.por('andarilho', C.X + 5, C.Z - 50, 0, 'parado'); C.J.arremesso.acender(C.X, 1, C.Z - 50); C.t.avancar(1.3); const v1 = C.z(a).vida, vb = C.z(b).vida, e1 = C.z(a).estado, q = C.voo(); C.t.avancar(2.5); const v2 = (C.z(a) || { vida: 0 }).vida; const dura = 3.8 + C.ate(() => !C.voo().fogos.length, 9);
    return { v1, e1, corpos: q.corpos, ard: q.ardendo, v2, vb, dura };
  });
  conferir(r.v1 < 60 && r.v1 >= 30 && r.corpos === 1, 'quem está no fogo perde cerca de 20 por segundo e fica em chamas', r);
  conferir(r.v2 === 0 && r.vb === 60, 'parado no fogo, o andarilho cai; a 5 m, nada', r);
  conferir(r.e1 !== 'perseguindo', 'arder não conta a ninguém onde está o jogador', r.e1);
  conferir(Math.abs(r.dura - 8) < 0.3, `queima 8 s (${r.dura.toFixed(1)})`, r.dura);
  const q = await pg(() => {
    C.pronto('garrafa-incendiaria', 1); C.J.arremesso.acender(C.X, C.t.posicao()[1], C.Z); C.t.avancar(1.4); const v = C.vida(); C.J.clima.fixar(12, 0.6); C.pronto('garrafa-incendiaria', 1); C.J.arremesso.acender(C.X, 1, C.Z - 40); C.t.avancar(0.1); const chuva = C.voo().fogos[0].dura; C.J.clima.fixar(12, 0); return { v, chuva };
  });
  conferir(q.v < 92 && q.v > 60 && q.chuva === 4, 'queima o jogador (10 por segundo) e a chuva corta o tempo pela metade', q);
}
}
if (parte(3)) {
console.log('\n[Isca sonora]');
{
  const r = await pg(() => {
    C.pronto('isca-sonora', 2); const calmo = C.af.por('andarilho', C.X + 20, C.Z - 34, 0, 'parado'), cola = C.af.por('andarilho', C.X, C.Z + 60, 0, 'parado');
    C.lancar(); C.ate(() => C.voo().voos.some((v) => v.toca > 0), 4); const v0 = C.voo().voos[0], d0 = Math.hypot(C.z(calmo).x - v0.x, C.z(calmo).z - v0.z); C.t.avancar(9); const v = C.voo().voos[0], z = C.z(calmo), d1 = Math.hypot(z.x - v.x, z.z - v.z);
    const toca = 9 + C.ate(() => !C.voo().voos.some((x) => x.toca > 0), 15); C.t.avancar(9); return { d0, d1, est: z.estado, toca, some: C.voo().voos.length };
  });
  conferir(r.d1 < r.d0 - 8 && r.est === 'investigando', `chama quem está a ${r.d0.toFixed(0)} m: em 9 s chegou a ${r.d1.toFixed(1)} m dela`, r);
  conferir(Math.abs(r.toca - 20) < 0.4 && r.some === 0, `toca por 20 s (${r.toca.toFixed(1)}) e depois some`, r);
  const h = await pg(() => {
    C.pronto('isca-sonora', 2); C.t.olharPara(Math.PI, 0.05, 1); const L = []; for (let k = 0; k < 5; k++) L.push(C.af.por('andarilho', C.X + k * 1.4 - 3, C.Z + 27, Math.PI, 'perseguindo')); C.t.avancar(0.3);
    C.lancar(); C.ate(() => C.voo().voos.some((v) => v.toca > 0), 4); C.t.avancar(1); const v = C.voo().voos[0]; const larg = L.filter((i) => C.z(i).estado === 'investigando').length; C.t.avancar(5); const perto = L.filter((i) => Math.hypot(C.z(i).x - v.x, C.z(i).z - v.z) < 4).length;
    // em cima do jogador ninguém cai nessa
    C.pronto('isca-sonora', 2); const i = C.af.por('andarilho', C.X, C.Z - 3, 0, 'perseguindo'); C.J.arremesso.limpar(); C.t.olharPara(Math.PI, 0.05, 1); C.lancar(); C.t.avancar(2.5); return { larg, perto, cola: C.z(i).estado };
  });
  conferir(h.larg >= 4 && h.perto >= 4, 'quem perseguia de longe larga o jogador e fica em volta dela', h);
  conferir(h.cola === 'perseguindo' || h.cola === 'atacando', 'quem está em cima do jogador não cai nessa', h.cola);
}
}

if (parte(4)) {
console.log('\n[Botão, cancelar, última]');
{
  const r = await pg(() => {
    C.pronto('granada', 2); C.G.onButton('a', true); C.t.avancar(0.5); const seg = C.ar.estado(); C.tecla('KeyR', 0.1); const can = C.ar.estado(); C.t.avancar(0.5); const ainda = C.ar.estado(); C.G.onButton('a', false); C.t.avancar(0.6);
    const n = C.inv.conta('granada'), voos = C.voo().voos.length; C.G.onButton('a', true); C.t.avancar(1 / 30); C.G.onButton('a', false); C.t.avancar(0.7); return { seg: [seg.preparando, seg.lance], can: can.lance, ainda: ainda.lance, n, voos, toque: [C.inv.conta('granada'), C.voo().voos.length] };
  });
  conferir(r.seg[0] && r.can === 0 && r.ainda === 0 && r.n === 2 && r.voos === 0, 'segurar arma; Recarregar cancela, e soltar depois não joga nada', r);
  conferir(r.toque[0] === 1 && r.toque[1] === 1, 'um toque rápido também joga', r.toque);
  const u = await pg(() => {
    C.pronto('granada', 1); C.ar.equipar('pistola'); C.t.avancar(0.8); C.ar.equipar('granada'); C.t.avancar(0.8); C.lancar(); C.t.avancar(1); const e = C.ar.estado(); C.J.arremesso.limpar(); return { id: e.id, at: e.atalhos, n: C.inv.conta('granada') };
  });
  conferir(u.id === 'pistola' && u.at.indexOf('granada') < 0 && u.n === 0, 'jogou a última: o atalho esvazia e a mão volta à pistola', u);
  const p = await pg(() => { C.pronto('garrafa-incendiaria', 2); C.G.onButton('a', true); C.t.avancar(0.5); C.G.onPause(true); C.G.onPause(false); C.G.onButton('a', false); const e = C.ar.estado().lance; C.G.onButton('a', true); C.t.avancar(0.1); C.G.onButton('a', false); return e; });
  conferir(p === 0, 'pausar no meio desarma o braço', p);
  await esperar(700); await jogo.botao('a'); await jogo.estado(['jogando'], 5000);
  await esperar(700); const mo = await pg(() => { C.t.avancar(0.3); C.pronto('granada', 2); C.J.veiculos.levar(0, C.X + 2.2, C.Z, 0); C.G.onButton('a', true); C.t.avancar(0.4); const x = C.ar.estado().lance, de = [C.ar.estado().id, C.ar.estado().trocando, C.ar.estado().atalhos, window.__aguaParada.estado(), C.t.posicao(), C.J.veiculos.estado()]; C.J.veiculos.sentar(0); C.t.avancar(0.3); const y = C.ar.estado().lance; C.G.onButton('a', false); C.t.avancar(0.3); C.J.veiculos.sair(); C.t.avancar(2); return { x, y, de, n: C.inv.conta('granada'), v: C.voo().voos.length }; });
  conferir(mo.x === 1 && mo.y === 0 && mo.n === 2 && mo.v === 0, 'entrar no carro com o braço armado guarda a granada', mo);
  const m = await pg(() => { C.t.avancar(0.5); C.pronto('granada', 3); C.inv.equipar('granada', 1); const a = C.ar.estado().atalhos.slice(), pe = C.inv.conta('pe-de-cabra'); C.inv.guardar(C.ar.estado().atalhos.indexOf('granada')); const b = C.ar.estado().atalhos.slice(); const peso = C.inv.estado().peso; C.inv.equipar('granada', 3); return { a, pe, b, n: C.inv.conta('granada'), peso, peso2: C.inv.estado().peso }; });
  conferir(m.a[1] === 'granada' && m.pe === 1 && m.b.indexOf('granada') < 0 && m.n === 3 && m.peso === m.peso2, 'trocar de atalho e guardar não cria nem perde nada; o peso não muda', m);
}
console.log('\n[Com o dedo]');
const cdp = await jogo.pagina.context().newCDPSession(jogo.pagina);
const dedo = async (tipo, x, y) => { await cdp.send('Input.dispatchTouchEvent', { type: tipo, touchPoints: tipo === 'touchEnd' ? [] : [{ x, y, id: 1 }] }); await esperar(50); };
const centro = (sel) => pg((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
{
  await pg(() => C.pronto('granada', 3)); const [ax, ay] = await centro('#toque .botao.a'), [rx, ry] = await centro('#toque .botao.rec');
  await dedo('touchStart', ax, ay); await pg(() => C.t.avancar(0.5));
  const s = await pg(() => ({ l: C.ar.estado().lance, c: document.querySelector('.botao.rec').className, i: document.querySelector('.botao.rec use').getAttribute('href'), n: document.querySelector('.botao.rec').getAttribute('aria-label'), arco: C.voo().arco }));
  conferir(s.l === 1 && /cancela/.test(s.c) && s.i === '#i-fechar' && s.n === 'Cancelar', 'com o dedo no Lançar o arco aparece e o Recarregar vira Cancelar', s);
  await dedo('touchMove', ax - 40, ay - 10); await dedo('touchMove', ax - 70, ay - 20); await pg(() => C.t.avancar(0.1)); const a2 = await pg(() => C.voo().arco);
  conferir(Math.hypot(a2.x - s.arco.x, a2.z - s.arco.z) > 0.5, 'arrastar muda a pontaria', [s.arco, a2]);
  await jogo.capturar('arremesso-dedo.png');
  await dedo('touchMove', (ax + rx) / 2, (ay + ry) / 2); await dedo('touchMove', rx, ry); const sobre = await pg(() => /sobre/.test(document.querySelector('.botao.rec').className)); await dedo('touchEnd'); await pg(() => C.t.avancar(0.6));
  const f = await pg(() => ({ n: C.inv.conta('granada'), v: C.voo().voos.length, l: C.ar.estado().lance, c: document.querySelector('.botao.rec').className }));
  conferir(sobre && f.n === 3 && f.v === 0 && f.l === 0 && !/cancela/.test(f.c), 'soltar em cima do Cancelar guarda a granada', { sobre, ...f });
  await dedo('touchStart', ax, ay); await pg(() => C.t.avancar(0.5)); await dedo('touchEnd'); await pg(() => C.t.avancar(0.3));
  conferir((await pg(() => C.voo().voos.length)) === 1, 'soltar no botão joga'); await pg(() => C.J.arremesso.limpar());
}
console.log('\n[Save, morte, sons, custo]');
{
  const s = await pg(() => { C.pronto('isca-sonora', 2); const at = C.ar.estado().atalhos.slice(); const r = C.G.saveSession(); C.inv.remover('isca-sonora', 2); const ok = C.G.resumeSession(); return { at, r, ok }; });
  await esperar(600); await jogo.botao('a'); await jogo.estado(['jogando'], 8000);
  const d = await pg(() => { C.af.ambiente(false); C.af.limpar(); C.t.avancar(0.7); return { at: C.ar.estado().atalhos, n: C.inv.conta('isca-sonora'), id: C.ar.estado().id }; });
  conferir(d.n === 2 && d.at.join() === s.at.join() && d.id === 'isca-sonora', 'o save devolve quantidade, atalho e o que estava na mão', { s, d });
  const c = await pg(() => {
    const R = {}; C.pronto('garrafa-incendiaria', 3); for (const q of ['alta', 'media', 'baixa']) { C.t.qualidade(q); C.J.arremesso.limpar(); C.t.avancar(0.3); const base = C.t.quemDesenha(); const soma = (o) => Object.values(o).reduce((a, v) => [a[0] + v[0], a[1] + v[1]], [0, 0]); C.J.arremesso.acender(C.X, 1, C.Z - 7); C.J.arremesso.explodir(C.X + 6, 1, C.Z - 14); for (let k = 0; k < 6; k++) C.af.por('andarilho', C.X - 1 + k * 0.4, C.Z - 7, 0, 'parado'); C.G.onButton('a', true); C.t.avancar(0.4); const D = C.t.quemDesenha(); C.G.onButton('r', true); C.t.avancar(0.1); C.G.onButton('r', false); C.G.onButton('a', false); C.af.limpar(); C.t.avancar(0.5); R[q] = { base: soma(base), cheio: soma(D), meu: D['arremesso / arremesso'] }; } C.t.qualidade('auto'); return R;
  });
  conferir(Object.values(c).every((x) => x.meu && x.meu[0] === 1 && x.meu[1] < 1500 && x.cheio[0] - x.base[0] <= 7), 'arco, fogo, corpos e bola de fogo são uma chamada só', c);
  const t = await pg(() => { C.pronto('granada', 3); C.G.onButton('a', true); C.t.avancar(0.4); const a = performance.now(); for (let k = 0; k < 60; k++) C.t.avancar(1 / 30); const b = performance.now(); C.G.onButton('r', true); C.t.avancar(0.1); C.G.onButton('r', false); C.G.onButton('a', false); C.t.avancar(1); const e = performance.now(); for (let k = 0; k < 60; k++) C.t.avancar(1 / 30); return [(b - a) / 60, (performance.now() - e) / 60]; });
  conferir(t[0] - t[1] < 4, `mostrar o arco custa ${(t[0] - t[1]).toFixed(2)} ms por quadro nesta máquina`, t);
  const m = await pg(() => { C.pronto('granada', 2); C.J.sobrevivencia.ferir(500, 'explosao', C.X, C.Z); C.t.avancar(6); return { causa: C.J.sobrevivencia.estado().causa, at: C.ar.estado().atalhos }; });
  await esperar(900); const txt = await pg(() => document.body.innerText);
  conferir(m.causa === 'explosao' && /Perto demais da explosão/.test(txt) && m.at.indexOf('granada') < 0, 'morrer da própria granada tem causa escrita, e ela fica na mochila caída', m);
}
}
conferir(jogo.erros().length === 0, 'sem erros no console', jogo.erros().slice(0, 3));
conferir((await jogo.violacoes()).length === 0, 'sem violação de segurança');
await jogo.fechar();
terminar('arremesso');
