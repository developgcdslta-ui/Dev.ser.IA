#!/usr/bin/env node
/**
 * Veículos: achar, entrar, dirigir, bater, atropelar, abastecer, consertar, salvar e largar (64, 61, 55, 23, 12, 10, 42).
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-veiculos.mjs [--capturas <pasta>] [--cartucho <arquivo>]
 *
 * Quem dirige é um motorista de prova (piloto-veiculo.mjs) que usa só o contrato do Console; entrar, acelerar, virar e sair
 * também são feitos com o dedo, nos botões da tela. O laço do jogo fica parado: só `avancar` anda o tempo.
 */
import { abrir, conferir, esperar, terminar, opcao } from './comum.mjs';
import { instalarPiloto } from './piloto-veiculo.mjs';

const jogo = await abrir({ prefs: { som: true } });
const { pg, pagina } = jogo;
const ve = (nome, ...a) => pg(([n, aa]) => window.__PULSY_TEST__.veiculos[n](...aa), [nome, a]);
const T = (nome, ...a) => pg(([n, aa]) => window.__aguaParada.teste[n](...aa), [nome, a]);
const andar = (s) => T('avancar', s);
const BICI = 0, SEDAN = 2, MOTO = 4, PICAPE = 9, FROTA = [BICI, SEDAN, MOTO, PICAPE];
const perto = (a, b, q) => Math.abs(a - b) <= q;

const cdp = await pagina.context().newCDPSession(pagina);
const dedos = new Map();
const mandar = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...dedos].map(([id, p]) => ({ id, x: p.x, y: p.y })) });
async function baixar(id, x, y) { dedos.set(id, { x, y }); await mandar('touchStart'); await esperar(30); }
async function mover(id, x, y) { dedos.set(id, { x, y }); await mandar('touchMove'); await esperar(30); }
async function subir(id) { dedos.delete(id); const ficam = [...dedos]; dedos.clear(); await mandar('touchEnd'); for (const [k, q] of ficam) { dedos.set(k, q); await mandar('touchStart'); } await esperar(30); }
const caixa = (sel) => pg((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, txt: e.hidden ? '' : e.textContent.trim() }; }, sel);
const acao = (n) => `#toque [data-acao="${n}"]`;
async function tocar(sel) { const c = await caixa(sel); if (!c || !c.w) return false; await baixar(9, c.x, c.y); await andar(0.04); await subir(9); await andar(0.04); return true; }
/** Põe o jogador na porta do veículo, de frente para ele. */
const naPorta = (i, lado = 1, z = 0.2, dist = 0.75) => pg(([i, lado, z, dist]) => {
  const V = __PULSY_TEST__.veiculos.frota()[i], s = Math.sin(V.rumo), c = Math.cos(V.rumo), meia = V.id === 'sedan' ? 0.9 : V.id === 'picape' ? 1 : 0.3, x = lado * (meia + dist), t = __aguaParada.teste;
  const px = V.x + c * x + s * z, pz = V.z - s * x + c * z; t.teleportar(px, pz); t.olharPara(Math.atan2(-(V.x + s * z - px), -(V.z + c * z - pz)), 0, 3); t.avancar(0.2);
}, [i, lado, z, dist]);
/** Tira os outros da frente e leva `i` para um trecho livre da rodovia. */
const naEstrada = (i, x = -640, z = 687, rumo = 1.785, cam = 3, op = {}) => pg(([i, x, z, rumo, cam, op, F]) => { const T = __PULSY_TEST__.veiculos; F.forEach((k) => { if (k !== i) T.levar(k, -300 + k * 8, -300, 0); }); __aguaParada.teste.teleportar(x, z + 6); T.levar(i, x, z, rumo, op); __PULSY_TEST__.sobrevivencia.definir(100, 100); if (cam) T.sentar(i, cam); __aguaParada.teste.avancar(0.1); }, [i, x, z, rumo, cam, op, FROTA]);

conferir(await jogo.comecar(), 'começa a partida');
await pg(() => { window.requestAnimationFrame = function () { return 0; }; }); await esperar(120);
await pg(() => { const a = __PULSY_TEST__.afogados; a.ambiente(false); a.limpar(); }); await instalarPiloto(jogo); await andar(0.3);
const programas0 = await pg(() => __aguaParada.info().programas);

// --parte 1 a 6 roda só um pedaço: em paralelo a bateria anda mais depressa. Sem isso, roda tudo.
const PARTE = process.argv.indexOf('--parte'), parte = (n) => PARTE < 0 || Number(process.argv[PARTE + 1]) === n;
let bx, e, S, p, z1;
const zerarItem = async (id) => { const n = await inv('conta', id); if (n) await inv('remover', id, n); };
const inv = (n, ...a) => pg(([n, a]) => __PULSY_TEST__.inventario[n](...a), [n, a]), malas = (i) => ve('malas', i), tem = (L, id) => (L || []).filter((q) => q[0] === id).reduce((n, q) => n + q[1], 0), semLonge = async () => { await jogo.botao('b'); await jogo.estado(['jogando'], 2500); await andar(0.4); };
if (parte(1)) {
console.log('\nA frota');
const F0 = await ve('frota');
conferir(F0.length === 12 && F0.filter((v) => v.cenario).length === 1, '12 veículos fixos, um deles é o do comboio (cenário)', F0.length);
await T('teleportar', -548, 690); await andar(2);   // o cenário nasce aos poucos, e com a máquina cheia demora mais
let b0 = (await ve('frota'))[BICI]; for (let k = 0; k < 8 && !b0.posto; k++) { await andar(1); b0 = (await ve('frota'))[BICI]; }
conferir(b0.posto && Math.hypot(b0.x + 548, b0.z - 676) < 15 && !b0.falta.length, 'a primeira bicicleta está no posto, inteira', b0);

console.log('\nEntrar e sair pelo dedo');
await naEstrada(SEDAN, -640, 687, 1.785, 0); await naPorta(SEDAN);
bx = await caixa(acao('interagir'));
conferir(bx && /entrar/i.test(bx.txt), 'ao lado do sedã aparece o botão "Entrar"', bx && bx.txt);
await tocar(acao('interagir'));
e = await ve('estado'); conferir(e && e.fase === 'entra', 'o toque começa a entrada', e && e.fase);
await andar(0.5); e = await ve('estado'); conferir(e && e.porta > 0.3, 'no meio do caminho a porta está aberta', e && e.porta); await jogo.capturar('entrando-no-seda.png');
await andar(0.6); e = await ve('estado'); conferir(e && e.fase === 'dirige' && e.porta < 0.05, 'em 1 s está ao volante, porta fechada', e && [e.fase, e.porta]);
await andar(0.9); e = await ve('estado'); conferir(e.motor, 'o motor pegou');
const mot = () => pg(() => __PULSY_TEST__.motor.estado()); await esperar(150); await andar(0.1); let mo = await mot(); conferir(mo.tocando === 'sedan' && mo.nos <= 8, 'o som do motor toca, em poucos nós', mo);
const lac = await pg(() => __PULSY_TEST__.motor.lacos()); conferir(Object.values(lac).every((l) => l.every(([r, p, s]) => r > 0.05 && r < 0.6 && p <= 1.001 && s < 0.25)), 'cada laço de motor tem corpo e fecha sem estalo', lac);
const corpo = await ve('corpo'); conferir(corpo && corpo.alvo, 'o corpo está sentado', corpo && corpo.maoE);

console.log('\nBotões na tela');
const nomes = ['acelerar', 'frear', 'freio-de-mao', 'buzina', 'olhar-tras', 'sair'];
async function disposicao(l, a, canhoto) {
  await pagina.setViewportSize({ width: l, height: a }); await pg((c) => { if (c !== null) __PULSY_TEST__.configurar({ mao: c ? 'esquerda' : 'direita' }); }, canhoto); await esperar(120); await andar(0.1);
  const cs = [], ruins = []; for (const n of nomes) cs.push([n, await caixa(acao(n))]);
  for (const s of ['#painel-veiculo', '[data-acao="mochila"], .botao.moch', '#barras', '#bussola', '#relogio']) { const c = await caixa(s); if (c && c.w) cs.push([s, c]); }
  cs.forEach(([n, c], i) => { if (!c || !c.w || c.l < -1 || c.t < -1 || c.r > l + 1 || c.b > a + 1) ruins.push([n, 'fora', c]); if (i < 6 && c && Math.min(c.r - c.l, c.b - c.t) < 40) ruins.push([n, 'pequeno']); });
  for (let i = 0; i < 6; i++) for (let k = i + 1; k < cs.length; k++) { const A = cs[i][1], B = cs[k][1]; if (!A || !B) continue; const red = i < 5 && k < 5; const cruza = red ? Math.hypot(A.x - B.x, A.y - B.y) < (A.w + B.w) / 2 - 1 : A.l < B.r - 1 && B.l < A.r - 1 && A.t < B.b - 1 && B.t < A.b - 1; if (cruza) ruins.push([cs[i][0], cs[k][0]]); }
  return ruins;
}
for (const [l, a] of [[740, 360], [828, 411]]) for (const canhoto of [true, false]) { const r = await disposicao(l, a, canhoto); conferir(!r.length, `${l}×${a}${canhoto ? ' canhoto' : ''}: botões inteiros, com 40 px ou mais e sem sobrepor nada`, r); await jogo.capturar(`botoes-${l}${canhoto ? '-canhoto' : ''}.png`); }
const some = await pg(() => ['atirar', 'agachar', 'pular', 'recarregar'].filter((n) => { const x = document.querySelector('#toque [data-acao="' + n + '"]'); return x && x.getBoundingClientRect().width > 0; }));
conferir(!some.length, 'os botões de quem anda a pé somem', some);

console.log('\nDirigir com o dedo');
const ac = await caixa(acao('acelerar')); let v0 = await ve('estado');
await baixar(1, ac.x, ac.y); await andar(2.5); e = await ve('estado');
conferir(e.v > 9 && e.vf > 0, 'segurar o acelerador anda', e.v);
await baixar(2, 150, 280); await mover(2, 205, 285); await andar(0.7); let c1 = await ve('estado');
conferir(c1.dir < -0.6 && c1.rumo < v0.rumo - 0.1, 'o volante para a direita vira para a direita', [c1.dir, c1.rumo - v0.rumo]);
conferir(c1.mr > 0.02, 'e a carroceria deita para fora da curva', c1.mr);
await subir(2); await andar(0.5); e = await ve('estado'); conferir(Math.abs(e.dir) < 0.05, 'soltou, o volante volta ao meio', e.dir);
await subir(1); const fr = await caixa(acao('frear')); await baixar(3, fr.x, fr.y); await andar(0.4); e = await ve('estado'); conferir(e.ma < -0.03, 'freando, a frente mergulha', e.ma);
await andar(2.2); e = await ve('estado'); conferir(e.vf < -1 && e.vf > -6.6, 'parado, o mesmo pedal dá ré', e.vf); await subir(3);
await naEstrada(SEDAN, -985, 719, 1.6);
await pg(() => PulsyGame.onButton('a', true)); await andar(3); await pg(() => PulsyGame.onButton('a', false)); v0 = await ve('estado'); await tocar(acao('sair')); e = await ve('estado'); conferir(v0.v > 3 && e && e.fase === 'dirige', 'em movimento, um toque em sair não joga ninguém para fora', [v0.v, v0.x, v0.z, e && e.fase]);
await pg(() => PulsyGame.onButton('r', true)); await andar(3.5); await pg(() => PulsyGame.onButton('r', false)); e = await ve('estado'); conferir(e.v < 0.4, 'o freio de mão para', e.v);
await tocar(acao('sair')); e = await ve('estado'); conferir(e && e.fase === 'sai', 'parado, sai', e && e.fase); await andar(1.2);
p = await T('posicao'); S = (await ve('frota'))[SEDAN]; e = await ve('estado'); const dl = (p[0] - S.x) * Math.cos(S.rumo) - (p[2] - S.z) * Math.sin(S.rumo);
conferir(!e && dl > 1 && dl < 2.6 && !S.motor, 'fica de pé ao lado da porta do motorista, motor desligado', [e, dl, S.motor]); conferir(!(await mot()).tocando, 'e o som do motor some');
const x0 = p[0], z0 = p[2]; await pg(() => PulsyGame.onAxis(0, -1)); await andar(1); await pg(() => PulsyGame.onAxis(0, 0)); p = await T('posicao'); conferir(Math.hypot(p[0] - x0, p[2] - z0) > 1.5, 'e volta a andar a pé');

console.log('\nVelocidade máxima da tabela');
// reta de 260 m sem nada no caminho
for (const [i, nome, max, forte] of [[BICI, 'bicicleta', 7], [BICI, 'bicicleta com força', 9, 1], [MOTO, 'moto', 26], [SEDAN, 'sedã', 24], [PICAPE, 'picape', 20]]) {
  await naEstrada(i, -985, 719, 1.6); await ve('semDesenho', true); if (forte) await pg(() => PulsyGame.onButton('r', true));
  const r = await pg(() => __piloto([[-880, 712], [-780, 704]], { max: 60, passo: 1 / 30 })); if (forte) await pg(() => PulsyGame.onButton('r', false)); await ve('semDesenho', false);
  conferir(r.picoV > max * 0.9 && r.picoV < max * 1.05, `${nome}: chega a ${max} m/s`, r.picoV);
}
await naEstrada(SEDAN); const passos = [];
for (const q of [20, 30, 60]) { await naEstrada(SEDAN); await pg((n) => { const V = __PULSY_TEST__.veiculos; PulsyGame.onButton('a', true); PulsyGame.onAxis(0.25, 0); V.passo(1 / n, 2.5 * n); PulsyGame.onAxis(0, 0); PulsyGame.onButton('a', false); }, q); const s = await ve('estado'); passos.push([s.x, s.z, s.v]); }
conferir(passos.every((s) => Math.hypot(s[0] - passos[2][0], s[1] - passos[2][1]) < 0.6), 'a 20, 30 e 60 quadros por segundo o caminho é o mesmo', passos);

}
if (parte(2)) {
console.log('\nRodovia → Vila');
await naEstrada(MOTO, -985, 719, 1.6); await ve('semDesenho', true);
const rota = await pg(() => {
  const PD = __PULSY_TEST__.pedacos, faltam = []; PD.fatias();
  const r = __piloto([[-880, 712], [-810, 705, 14], [-760, 700, 11], [-690, 695, 11], [-676, 694], [-590, 675], [-545, 665, 11], [-515, 648, 9], [-505, 590], [-470, 440, 16], [-430, 330, 14], [-420, 304, 12], [-420, 268, 9]], { max: 110, passo: 1 / 30, cada: (e, t) => {
    for (let a = -3; a <= 3; a++) for (const d of [30, 75, 118]) { const h = e.rumo + a * 0.5, x = e.x + Math.sin(h) * d, z = e.z + Math.cos(h) * d; if (Math.abs(x) < 1020 && Math.abs(z) < 1020 && !PD.pronto(x, z)) faltam.push([+t.toFixed(1), a, d]); }
  } });
  r.faltam = faltam; r.fatias = PD.fatias().sort((a, b) => b - a); return r;
});
await ve('semDesenho', false);
conferir(rota.fim === 'chegou' && rota.tempo < 75, 'a moto vai da rodovia à praça', [rota.fim, rota.parada, rota.tempo]);
conferir(!rota.faltam.length, 'nenhum pedaço de chão faltando a menos de 120 m', rota.faltam.slice(0, 5));
conferir(rota.fatias.filter((f) => f > 8).length <= 2, 'fatia de geração até 8 ms (duas de folga: a máquina é dividida)', rota.fatias.slice(0, 5)); console.log('    pior fatia', rota.fatias[0].toFixed(1), 'ms');
await jogo.capturar('chegada-na-vila.png');

}
if (parte(3)) {
console.log('\nBater');
await naEstrada(SEDAN); const parede = await pg(() => { const e = __PULSY_TEST__.veiculos.estado(), d = 26, x = e.x + Math.sin(e.rumo) * d, z = e.z + Math.cos(e.rumo) * d; return { x, z, rumo: e.rumo, id: __PULSY_TEST__.colisao.inserirCaixa({ x, z, y: e.y - 2, lx: 6, lz: 0.2, altura: 6, rumo: e.rumo, tipo: 'parede' }) }; });
await pg(() => PulsyGame.onButton('a', true)); let passou = 0; for (let k = 0; k < 12; k++) { await andar(0.34); e = await ve('estado'); if ((e.x - parede.x) * Math.sin(parede.rumo) + (e.z - parede.z) * Math.cos(parede.rumo) > -1.6) passou++; if (k === 5) await jogo.capturar('batida.png'); } await pg(() => PulsyGame.onButton('a', false));
conferir(!passou && e.vida < 300, 'bate na parede, não atravessa e se amassa', [passou, e.vida, e.x, parede.x]);
await pg(() => PulsyGame.onButton('b', true)); await andar(2); await pg(() => PulsyGame.onButton('b', false)); let e2 = await ve('estado'); conferir(Math.hypot(e2.x - e.x, e2.z - e.z) > 1.5, 'e sai de ré, sem ficar preso', Math.hypot(e2.x - e.x, e2.z - e.z));
await ve('levar', SEDAN, parede.x - Math.sin(parede.rumo - 0.35) * 14, parede.z - Math.cos(parede.rumo - 0.35) * 14, parede.rumo - 1.2, {}); await ve('sentar', SEDAN, 3); await pg(() => PulsyGame.onButton('a', true)); await andar(2.6); e = await ve('estado'); await pg(() => PulsyGame.onButton('a', false)); conferir(e.v > 3, 'de raspão, desliza ao longo dela', e.v);
await pg((id) => __PULSY_TEST__.colisao.remover(id), parede.id);

console.log('\nAtropelar');
const porNaFrente = (d, tipo = 'andarilho') => pg(([d, tipo]) => { const e = __PULSY_TEST__.veiculos.estado(), A = __PULSY_TEST__.afogados; A.limpar(); return A.por(tipo, e.x + Math.sin(e.rumo) * d, e.z + Math.cos(e.rumo) * d, e.rumo + Math.PI, 'parado'); }, [d, tipo]);
await naEstrada(SEDAN); z1 = await porNaFrente(24); await pg(() => PulsyGame.onButton('a', true)); await andar(3); await pg(() => PulsyGame.onButton('a', false)); await jogo.capturar('atropelou.png');
let alvo = (await pg(() => __PULSY_TEST__.afogados.lista())).find((a) => a.id === z1); e = await ve('estado');
conferir((!alvo || alvo.vida <= 0 || /mort|ca/i.test(alvo.estado)) && e.vida < 300 && e.vida > 285, 'o sedã derruba o Afogado e se arranha', [alvo, e.vida]);
await naEstrada(BICI); z1 = await porNaFrente(14); await pg(() => PulsyGame.onButton('a', true)); await andar(3); await pg(() => PulsyGame.onButton('a', false)); e = await ve('estado'); conferir(!e || e.fase === 'cai', 'de bicicleta, quem cai é você', e && e.fase); await andar(2);
await pg(() => __PULSY_TEST__.afogados.limpar());

console.log('\nCair da moto');
await naEstrada(MOTO); const m0 = (await pg(() => __PULSY_TEST__.sobrevivencia.estado())).vida; const muro = await pg(() => { const e = __PULSY_TEST__.veiculos.estado(), d = 45; return __PULSY_TEST__.colisao.inserirCaixa({ x: e.x + Math.sin(e.rumo) * d, z: e.z + Math.cos(e.rumo) * d, y: e.y - 2, lx: 6, lz: 0.3, altura: 5, rumo: e.rumo, tipo: 'parede' }); });
await pg(() => PulsyGame.onButton('a', true)); let caiu = false; for (let k = 0; k < 40 && !caiu; k++) { await andar(0.1); e = await ve('estado'); caiu = !e || e.fase === 'cai'; } await pg(() => PulsyGame.onButton('a', false)); await andar(0.3); await jogo.capturar('queda-da-moto.png'); await andar(2.2);
e = await ve('estado'); const m1 = (await pg(() => __PULSY_TEST__.sobrevivencia.estado())).vida; S = (await ve('frota'))[MOTO]; conferir(caiu && !e && S.tombado && m1 < m0, 'bate forte: vai ao chão, se machuca e a moto fica tombada', [caiu, e && e.fase, S.tombado, m0, m1]);
await pg((id) => __PULSY_TEST__.colisao.remover(id), muro);
await naPorta(MOTO); bx = await caixa(acao('interagir')); conferir(bx && /levantar/i.test(bx.txt), 'e se levanta do chão', bx && bx.txt);

}
if (parte(4)) {
console.log('\nTanque, conserto e porta-malas');
await naEstrada(SEDAN, -640, 687, 1.785, 3, { comb: 0.0004 }); await pg(() => PulsyGame.onButton('a', true)); await andar(4); await pg(() => PulsyGame.onButton('a', false)); e = await ve('estado'); conferir(e.comb === 0 && !e.motor, 'o combustível acaba e o motor morre', [e.comb, e.motor]);
await andar(9); await tocar(acao('sair')); await andar(1.4); await pg(() => { __PULSY_TEST__.inventario.dar('gasolina', 2); }); await naPorta(SEDAN); bx = await caixa(acao('interagir'));
conferir(bx && /abastecer/i.test(bx.txt), 'com gasolina na mochila, o botão é "Abastecer"', bx && bx.txt); await tocar(acao('interagir')); await andar(1); conferir(await ve('obra'), 'abastecer leva tempo'); await andar(8); S = (await ve('frota'))[SEDAN]; conferir(S.comb >= 2, 'e enche o tanque', S.comb);
await ve('definir', SEDAN, { falta: ['pneu'] }); await naPorta(SEDAN); bx = await caixa(acao('interagir')); const semPneu = bx && bx.txt; await tocar(acao('interagir')); await andar(1.5); await pg(() => PulsyGame.onButton('a', true)); await andar(2.5); await pg(() => PulsyGame.onButton('a', false)); e = await ve('estado'); conferir(!e || (e.v < 0.2 && !e.motor), 'sem um pneu não anda', [semPneu, e && e.v]); if (e) { await tocar(acao('sair')); await andar(1.4); }
await pg(() => { __PULSY_TEST__.inventario.dar('pneu', 1); __PULSY_TEST__.inventario.dar('chave-inglesa', 1); }); await naPorta(SEDAN); bx = await caixa(acao('interagir')); await tocar(acao('interagir')); await andar(16); S = (await ve('frota'))[SEDAN]; conferir(!S.falta.length, 'com o pneu e a chave, conserta', [bx && bx.txt, S.falta]);
await naPorta(SEDAN, 0, -2.9, 0); await pg((i) => { const V = __PULSY_TEST__.veiculos.frota()[i], s = Math.sin(V.rumo), c = Math.cos(V.rumo), t = __aguaParada.teste; t.teleportar(V.x - s * 3.1, V.z - c * 3.1); t.olharPara(Math.atan2(-s, -c), 0.1, 3); t.avancar(0.2); }, SEDAN); bx = await caixa(acao('interagir')); conferir(bx && /porta-malas/i.test(bx.txt), 'atrás do carro está o porta-malas', bx && bx.txt); await tocar(acao('interagir')); await andar(0.4); await andar(3); const abriu = await jogo.estado(['mochila', 'jogando'], 1500); conferir((await ve('frota'))[SEDAN].itens >= 0, 'que abre como qualquer recipiente', abriu); await jogo.capturar('porta-malas.png');
conferir(await pg((i) => { const V = __PULSY_TEST__.veiculos.frota()[i]; return V.tampa; }, SEDAN) === 1, 'com a tampa de pé'); conferir(abriu === 'mochila' && (await pg(() => __PULSY_TEST__.mochila.estado())).modo === 'bau', 'e guarda, além de dar: mochila de um lado, porta-malas do outro');
{
  const guardar = async (id) => { const i = await pg((id) => [...document.querySelectorAll('.b-grade[data-lado="0"] button')].findIndex((b) => b.innerHTML.includes(id)), id); if (i < 0) return false; await pg((i) => { const b = document.querySelectorAll('.b-grade[data-lado="0"] button')[i], r = b.getBoundingClientRect(); window.__c = [r.left + r.width / 2, r.top + r.height / 2]; }, i); const [x, y] = await pg(() => window.__c); await baixar(9, x, y); await subir(9); await esperar(250); return true; };
  await semLonge(); await zerarItem('gasolina'); await inv('dar', 'gasolina', 3); await inv('dar', 'sucata', 4);
  const g0 = tem(await malas(SEDAN), 'gasolina'), s0 = tem(await malas(SEDAN), 'sucata');
  await tocar(acao('interagir')); await andar(0.4); await jogo.estado(['mochila'], 2500); await esperar(200);
  const p1 = await guardar('gasolina'), p2 = await guardar('sucata'); await jogo.capturar('porta-malas-guarda.png'); let M = await malas(SEDAN);
  conferir(p1 && p2 && tem(M, 'gasolina') === g0 + 3 && tem(M, 'sucata') >= s0 + 4 && await inv('conta', 'gasolina') === 0, 'o que se toca na mochila vai para o porta-malas', [p1, p2, M]);
  await semLonge(); await ve('definir', SEDAN, { comb: 10 }); await naPorta(SEDAN, -1, -1); bx = await caixa(acao('interagir')); await tocar(acao('interagir')); await andar(g0 + 5); M = await malas(SEDAN);
  conferir(/abastecer/i.test(bx.txt) && tem(M, 'gasolina') === 0 && (await ve('frota'))[SEDAN].comb >= 12.9, 'e a gasolina de lá abastece sem passar pela mochila', [bx.txt, M, (await ve('frota'))[SEDAN].comb]);

}
}
if (parte(6)) {
{
  console.log('\nMangueira e chave: os carros que ficaram na rua');
  await naEstrada(SEDAN, -640, 687, 1.785, 0, { comb: 5 }); await inv('dar', 'mangueira', 1); await zerarItem('chave-inglesa');
  await naPorta(SEDAN, -1, -1); bx = await caixa(acao('interagir')); conferir(/tirar gasolina/i.test(bx.txt), 'com a mangueira, do lado do tanque dá para tirar a gasolina dele', bx.txt); await tocar(acao('interagir')); await andar(5.2); await tocar(acao('interagir')); await andar(0.3);
  conferir(await inv('conta', 'gasolina') === 2 && Math.abs((await ve('frota'))[SEDAN].comb - 3) < 0.05, 'um litro a cada 2 s; parar no meio guarda o que já saiu', [await inv('conta', 'gasolina'), (await ve('frota'))[SEDAN].comb]);
  for (const k of FROTA) await ve('levar', k, -300 + k * 8, -300, 0, {});
  await T('teleportar', 262, 172); await andar(5); let P = []; for (let k = 0; k < 10 && P.length < 4; k++) { await andar(1); P = await ve('parados'); }
  conferir(P.length >= 4 && P.every((q) => q.litros >= 0 && q.litros <= 6) && new Set(P.map((q) => q.litros)).size > 1, 'há carros parados na cidade, com 0 a 6 litros cada', P.map((q) => [q.de, q.litros]));
  // vai até o lado (ou a frente) do carro e olha para ele; devolve o que o botão oferece
  const aoLado = (id, frente) => pg(([id, frente]) => { const q = __PULSY_TEST__.veiculos.parados().find((k) => k.id === id), t = __aguaParada.teste, s = Math.sin(q.rumo), c = Math.cos(q.rumo); for (const l of [1, -1]) for (const D of [0.55, 0.8]) { const lx = frente ? l * 0.3 : l * (q.meia[0] * q.escala + D), lz = frente ? q.meia[1] * q.escala + D : -0.6, x = q.x + c * lx + s * lz, z = q.z - s * lx + c * lz, ax = frente ? 0 : 0, az = frente ? q.meia[1] : lz, px = q.x + c * ax + s * az, pz = q.z - s * ax + c * az; t.teleportar(x, z); t.olharPara(Math.atan2(-(px - x), -(pz - z)), 0, 3); t.avancar(0.2); const o = __PULSY_TEST__.veiculos.contato(); if (o && o.que === (frente ? 'desmonte' : 'sifao')) return o.que; } return ''; }, [id, frente]);
  await zerarItem('gasolina'); let cheio = null; for (const q of P.filter((k) => k.litros >= 2)) if (await aoLado(q.id)) { cheio = q; break; }
  conferir(!!cheio, 'do lado de um deles, o botão é "Tirar gasolina"', cheio); bx = await caixa(acao('interagir')); await jogo.capturar('mangueira.png');
  await tocar(acao('interagir')); await andar(2.2); await tocar(acao('interagir')); await andar(0.2); let q1 = (await ve('parados')).find((k) => k.id === cheio.id);
  conferir(/tirar gasolina/i.test(bx.txt) && await inv('conta', 'gasolina') === 1 && q1.litros === cheio.litros - 1 && !q1.t, 'parou no meio: o resto continua no tanque', [bx.txt, q1]);
  await pg(() => PulsyGame.saveSession()); await pg(() => PulsyGame.resumeSession()); await esperar(500); await jogo.botao('a'); await jogo.estado(['jogando'], 4000); for (let k = 0; k < 10; k++) { await andar(1); q1 = (await ve('parados')).find((r) => r.id === cheio.id); if (q1) break; }
  conferir(q1 && q1.litros === cheio.litros - 1, 'salvar e voltar não enche o tanque de novo', q1);
  await aoLado(cheio.id); await tocar(acao('interagir')); await andar(cheio.litros * 2 + 1); q1 = (await ve('parados')).find((k) => k.id === cheio.id); conferir(await inv('conta', 'gasolina') === cheio.litros && q1.t && !(await aoLado(cheio.id)), 'seco, não oferece mais', [await inv('conta', 'gasolina'), cheio.litros, q1]);
  await inv('dar', 'chave-inglesa', 1); const suc = await inv('conta', 'sucata'); let motor = null; for (const q of P) if (await aoLado(q.id, true)) { motor = q; break; }
  bx = await caixa(acao('interagir')); conferir(motor && /desmontar/i.test(bx.txt), 'com a chave inglesa, na frente, "Desmontar carro"', [motor, bx.txt]); await jogo.capturar('desmonte.png');
  if (motor) { await tocar(acao('interagir')); await andar(10.6); const n = await inv('conta', 'sucata') - suc; conferir(n >= 2 && n <= 4 && !(await aoLado(motor.id, true)) && (await ve('parados')).find((k) => k.id === motor.id).m, 'rende de 2 a 4 sucatas, uma vez só', n); }
  { // o que se fez no carro aparece nele
    const doId = async (id) => (await ve('parados')).find((k) => k.id === id), abrindo = () => pg(() => __PULSY_TEST__.carrosAbertos());
    if (motor) { await andar(0.2); const antes = (await doId(motor.id)).vista[1]; await pg(() => PulsyGame.saveSession()); await pg(() => PulsyGame.resumeSession()); await esperar(500); await jogo.botao('a'); await jogo.estado(['jogando'], 4000); let q = null; for (let k = 0; k < 10 && !q; k++) { await andar(1); q = await doId(motor.id); } await andar(1); q = await doId(motor.id);
      conferir(antes === 1 && q.vista[1] === 1, 'desmontado, o carro fica sem motor e sem roda, também depois de salvar e voltar', [antes, q]); }
    const atras = (id) => pg((id) => { const q = __PULSY_TEST__.veiculos.parados().find((k) => k.id === id), t = __aguaParada.teste, s = Math.sin(q.rumo), c = Math.cos(q.rumo); for (const D of [0.5, 0.8]) for (const l of [0, 0.3, -0.3]) { const d = q.meia[1] * q.escala + D; t.teleportar(q.x - s * d + c * l, q.z - c * d - s * l); t.olharPara(Math.atan2(-s, -c), 0.1, 3); t.avancar(0.2); const o = __PULSY_TEST__.saque.contato(); if (o && o.que === 'movel') return true; } return false; }, id);
    let alvo = null; for (const q of await ve('parados')) if (q.vista[0] === 0 && q.de !== 'picape' && await atras(q.id)) { alvo = q; break; }
    conferir(!!alvo, 'há um porta-malas fechado para vasculhar', alvo);
    if (alvo) {
      await tocar(acao('interagir')); await andar(0.3); const meio = await abrindo(), v1 = (await doId(alvo.id)).vista[0]; await jogo.capturar('tampa-subindo.png'); await tocar(acao('interagir')); await andar(1.2); const fim = await abrindo(), v2 = (await doId(alvo.id)).vista[0];
      conferir(meio[0] === alvo.id && meio[1] > 0.1 && meio[1] < 1 && v1 === 2, 'vasculhar o porta-malas ergue a tampa à vista', [meio, v1]); conferir(fim[2] === 0 && v2 === 0, 'parar no meio a fecha de novo', [fim, v2]);
      await atras(alvo.id); await tocar(acao('interagir')); await andar(3); if (await jogo.estado(['mochila'], 1500) === 'mochila') { await jogo.botao('b'); await jogo.estado(['jogando'], 2500); } await andar(0.5); const f2 = await abrindo(), v3 = (await doId(alvo.id)).vista[0]; await jogo.capturar('tampa-aberta.png');
      conferir(f2[2] === 0 && v3 === 1, 'no fim ela fica aberta, já na malha do cenário', [f2, v3]);
    }
  }
  await naEstrada(BICI, -640, 687, 1.785, 0); await ve('semDesenho', false); await pg((i) => { const V = __PULSY_TEST__.veiculos.frota()[i], s = Math.sin(V.rumo), c = Math.cos(V.rumo), t = __aguaParada.teste; t.teleportar(V.x - s * 1.5 + c * 0.2, V.z - c * 1.5 - s * 0.2); t.olharPara(Math.atan2(-s, -c), 0.1, 3); t.avancar(0.2); }, BICI); bx = await caixa(acao('interagir')); conferir(/bagageiro/i.test(bx.txt), 'a bicicleta e a moto têm bagageiro', bx.txt);
  await tocar(acao('interagir')); await andar(0.4); conferir(await jogo.estado(['mochila'], 2500) === 'mochila' && (await malas(BICI)).length === 0, 'que abre vazio, pronto para guardar'); await semLonge();
  const naPeca = () => pg(() => __PULSY_TEST__.veiculos.cargaNaTela()); await andar(0.1); const antes = await naPeca(); await ve('definir', BICI, { itens: [['lenha', 2]] }); await andar(0.1); conferir(antes === 0 && await naPeca() === 1, 'e o que se guarda aparece amarrado na garupa', antes);
}

await ve('semDesenho', true); await naEstrada(SEDAN, -560, 679.5, 1.785, 0, { comb: 3 }); await pg(() => { const t = __aguaParada.teste, p = [-560, 684]; for (const [dx, dz] of [[2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2], [1.6, 1.6], [-1.6, -1.6]]) { t.teleportar(p[0] + dx, p[1] + dz); t.olharPara(Math.atan2(dx, dz), 0, 3); t.avancar(0.3); const c = __PULSY_TEST__.veiculos.contato(); if (c && c.que === 'bomba') return; } });
await ve('semDesenho', false); bx = await caixa(acao('interagir')); const l0 = (await ve('litros'))[0]; conferir(bx && /bomb|abastecer/i.test(bx.txt), 'a bomba do posto se oferece', bx && bx.txt); await tocar(acao('interagir')); await andar(26); S = (await ve('frota'))[SEDAN]; const l1 = (await ve('litros'))[0]; conferir(S.comb > 8 && l1 < l0 && perto(S.comb - 3, l0 - l1, 0.3), 'e passa a gasolina para o carro parado ao lado', [S.comb, l0, l1]); await jogo.capturar('bomba.png');

}
if (parte(5)) {
console.log('\nSalvar e voltar');
await naEstrada(SEDAN, -600, 678.5, 1.785, 3, { comb: 17.25, vida: 188 }); await andar(0.3); const an = (await ve('frota'))[SEDAN], ea = await ve('estado');
const tam = await pg(() => { PulsyGame.saveSession(); return JSON.stringify(JSON.parse(localStorage.getItem('agua-parada.partida.v1')).sistemas.veiculos).length; });
await ve('levar', SEDAN, -500, 660, 0, {}); await pg(() => PulsyGame.resumeSession()); await esperar(500); await jogo.botao('a'); await jogo.estado(['jogando'], 4000); await andar(0.3);
const de = (await ve('frota'))[SEDAN], ed = await ve('estado'); conferir(perto(de.x, an.x, 0.15) && perto(de.z, an.z, 0.15) && perto(de.rumo, an.rumo, 0.02) && perto(de.comb, an.comb, 0.1) && perto(de.vida, an.vida, 1), 'lugar, rumo, tanque e estado voltam iguais', [an, de]);
conferir(ed && ed.i === ea.i && ed.fase === 'dirige', 'e quem estava ao volante continua ao volante', ed && ed.fase); conferir(tam < 1500, 'o save dos veículos é pequeno', tam); console.log('    save:', tam, 'caracteres');
const velho = await pg(() => { const k = 'agua-parada.partida.v1', q = JSON.parse(localStorage.getItem(k)); delete q.sistemas.veiculos; localStorage.setItem(k, JSON.stringify(q)); return PulsyGame.resumeSession(); }); await esperar(500); await jogo.botao('a'); await jogo.estado(['jogando'], 4000); await andar(0.2);
conferir(velho && !(await ve('estado')), 'um save de antes dos veículos abre, a pé');
const torto = await pg(() => { const k = 'agua-parada.partida.v1', q = JSON.parse(localStorage.getItem(k)); q.sistemas.veiculos = { v: [[2, 'x', null, 1e99, 'a', -5, 'b'], [99, 1], 7, null], b: 'x', d: [55, 9] }; localStorage.setItem(k, JSON.stringify(q)); return PulsyGame.resumeSession(); }); await esperar(500); await jogo.botao('a'); await jogo.estado(['jogando'], 4000); await andar(0.2);
conferir(torto && (await ve('frota')).every((v) => [v.x, v.y, v.z, v.comb, v.vida].every(Number.isFinite)), 'e um save estragado não estraga nada');

console.log('\nCâmera e desempenho');
await naEstrada(SEDAN); await pg(() => { PulsyGame.onButton('y', true); }); await andar(0.7); await pg(() => { PulsyGame.onButton('y', false); }); e = await ve('estado'); conferir(e.cam === 1, 'segurar Y troca para a vista de dentro', e.cam);
const vidros = () => pg(() => { const L = []; __PULSY_TEST__.veiculos.cena().traverse((m) => { if (m.visible && /^veiculo-vidro/.test(m.name)) L.push(m.name); }); return L; });
await andar(0.1); let vi = await vidros(); conferir(vi.filter((n) => n === 'veiculo-vidro-dentro').length === 1, 'por dentro, o vidro leve toma o lugar do outro', vi);
const cobre = await pg(() => { const E = document.getElementById('estados'); [...E.children].forEach((c) => c.classList.add('visivel')); const a = E.getBoundingClientRect(), b = document.getElementById('painel-veiculo').getBoundingClientRect(), c = document.getElementById('barulho').getBoundingClientRect(); [...E.children].forEach((c) => c.classList.remove('visivel')); return [a.top >= b.bottom, a.right <= c.left || a.top >= c.bottom, a.bottom < innerHeight * 0.75]; });
conferir(cobre.every(Boolean), 'os avisos do corpo (Pesado, Sangrando) ficam abaixo do painel do carro, sem tapar o medidor', cobre);
await naEstrada(SEDAN, -640, 687, 1.785, 3); await pg(() => { const e = __PULSY_TEST__.veiculos.estado(), d = -3.2; window.__m = __PULSY_TEST__.colisao.inserirCaixa({ x: e.x + Math.sin(e.rumo) * d, z: e.z + Math.cos(e.rumo) * d, y: e.y - 2, lx: 6, lz: 0.2, altura: 7, rumo: e.rumo, tipo: 'parede' }); }); await andar(0.6); e = await ve('estado'); conferir(e.livre < 0.6, 'com uma parede atrás a câmera chega perto em vez de entrar nela', e.livre); conferir(e.sobe > 0.15, 'e sobe acima do teto, em vez de parar dentro do carro', e.sobe); await pg(() => __PULSY_TEST__.colisao.remover(window.__m));
const gasto = {}; for (const q of ['alta', 'media', 'baixa']) { await T('qualidade', q); await naEstrada(SEDAN); await ve('levar', MOTO, -632, 684, 1.2, {}); await andar(0.3); gasto[q] = await pg(() => { const V = __PULSY_TEST__.veiculos; let c = 0, t = 0; for (let k = 0; k < 8; k++) { V.olhar(k * Math.PI / 4, 0); __aguaParada.teste.avancar(0.034); const i = __aguaParada.info(); c = Math.max(c, i.desenhos); t = Math.max(t, i.triangulos); } return [c, t]; }); }
conferir(gasto.alta[0] <= 60 && gasto.alta[1] <= 80000 && gasto.media[0] <= 48 && gasto.media[1] <= 55000 && gasto.baixa[0] <= 36 && gasto.baixa[1] <= 38000, 'dirigindo, com outro parado à vista, a pior volta cabe no orçamento', gasto); console.log('   ', JSON.stringify(gasto));
conferir((await pg(() => __aguaParada.info().programas)) <= programas0 + 0, 'nada compilou no meio do jogo', [programas0, await pg(() => __aguaParada.info().programas)]);

}
const erros = jogo.erros(), viol = await jogo.violacoes(), rede = jogo.rede();
conferir(!erros.length && !viol.length && !rede.length, 'nenhum erro no console, violação da CSP nem pedido de rede', { erros, viol, rede });
await jogo.fechar();
terminar('testar-veiculos');
