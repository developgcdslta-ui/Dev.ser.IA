#!/usr/bin/env node
/**
 * De onde vem o material da base (69-recursos.js): cortar árvore, toco, monte dos terrenos, caixa de ferramenta e save.
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-recursos.mjs [--capturas <pasta>] [--cartucho <arquivo>]
 */
import { abrir, conferir, esperar, terminar } from './comum.mjs';

const jogo = await abrir({ prefs: { som: false, qualidade: 'media' } });
const { pg } = jogo;
const T = (nome, ...a) => pg(([n, aa]) => window.__aguaParada.teste[n](...aa), [nome, a]);
const de = (mod, nome, ...a) => pg(([m, n, aa]) => window.__PULSY_TEST__[m][n](...aa), [mod, nome, a]);
const conta = (id) => de('inventario', 'conta', id), rec = () => de('recursos', 'estado');
const andar = (s) => T('avancar', s);
const foto = (n) => jogo.capturar(n + '.png');
/** Vira quem joga: yaw 0 = norte (−Z). */
const virar = (yaw, pitch = 0.1) => T('olharPara', yaw, pitch);

conferir(await jogo.comecar(), 'começa a partida');
await pg(() => { const a = window.__PULSY_TEST__.afogados; a.ambiente(false); a.limpar(); });
await pg(() => { window.requestAnimationFrame = function () { return 0; }; }); await esperar(100);
await andar(0.6);

console.log('\n[Árvore]');
await T('teleportar', -690, 610); await andar(0.6);
let L = await de('recursos', 'arvores', 60);
conferir(L.length > 2, `há árvores perto do sítio (${L.length})`);
const a = L.sort((p, q) => q.e - p.e)[0], b = L.find((x) => x.id !== a.id);
/** Põe quem joga a 1,2 m da árvore, de frente para ela. */
async function diante(t) {
  await T('teleportar', t.x, t.z + 1.2 + 0.26 * t.e); await andar(0.1);
  await virar(0); await andar(0.3);
}
await diante(a);
const olha = await T('olhar');
conferir(Math.abs(olha.yaw) < 0.05, 'olha para a árvore');
await de('inventario', 'dar', 'serrote', 1); await andar(0.3);
await foto('arvore-antes');
const antes = { m: await conta('madeira'), l: await conta('lenha') };
await pg(() => window.PulsyGame.onButton('x', true)); await andar(0.05); await pg(() => window.PulsyGame.onButton('x', false)); await andar(0.3);
conferir((await rec()).serrando, 'o botão de ação começa a serrar');
await andar(2.5); await foto('arvore-serrando');
await andar(5);
let e = await rec();
for (let i = 0; i < 12 && e.tombando < 0; i++) { await andar(0.1); e = await rec(); }
conferir(e.cortadas.length === 1, `a árvore caiu (${e.cortadas.length})`);
await foto('arvore-caindo'); await andar(1.2); await foto('arvore-caida'); await andar(2.5);
conferir((await rec()).tombando < 0 && (await conta('madeira')) >= antes.m + 2 && (await conta('lenha')) >= antes.l + 2, `rendeu ${await conta('madeira') - antes.m} de madeira e ${await conta('lenha') - antes.l} de lenha`);
conferir((await rec()).tocos === 1, 'ficou o toco'); await foto('toco');
conferir(!(await de('recursos', 'arvores', 60)).some((x) => x.id === a.id), 'a árvore saiu da colisão');
{
  const n = await pg((id) => { let k = 0; while (k < 9 && window.__PULSY_TEST__.recursos.golpear(id, 'machado')) k++; return k; }, b.id);
  conferir(n === 4, `machado derruba em 4 golpes (${n})`);
  await andar(4); conferir(!(await de('recursos', 'golpear', b.id, 'bastao')), 'bastão não corta');
}

console.log('\n[Montes]');
e = await rec();
conferir(e.montes.length === 4, `um monte em cada terreno (${e.montes.length})`);
for (const m of e.montes) {
  await T('teleportar', m.x + 1.3, m.z + 3.4); await andar(1.2);
  await virar(0, 0.25); await andar(0.7);
  const v = (await rec()).montes.find((q) => q.i === m.i), tri = await de('recursos', 'monte'), p = await T('posicao');
  conferir(v.colide && tri > 80 && tri < 1100, `monte ${m.i}: ${tri} triângulos, colide`);
  conferir(Math.abs(p[1] - m.y) < 1, `monte ${m.i} está no chão`);
  await foto('monte-' + m.i);
}

console.log('\n[Save]');
const cortadas = (await rec()).cortadas.slice().sort().join(';');
await pg(() => window.PulsyGame.saveSession());
const guardado = await pg(() => JSON.parse(localStorage.getItem('agua-parada.partida.v1')).sistemas.recursos);
conferir(guardado.c.slice().sort().join(';') === cortadas && guardado.m.length === 4, 'as árvores cortadas e os montes vão para o save');
await pg(() => window.PulsyGame.newSession()); await andar(0.5);
conferir((await rec()).cortadas.length === 0, 'novo jogo: a mata volta inteira');
conferir(jogo.erros().length === 0, 'nenhum erro', jogo.erros().slice(0, 3));
await jogo.fechar();
terminar('testar-recursos');
