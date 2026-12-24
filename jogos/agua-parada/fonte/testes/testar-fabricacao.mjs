#!/usr/bin/env node
/**
 * Fabricação e baú (59-fabricacao, 54-inventario, 74-mochila), só com o dedo.
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-fabricacao.mjs [--capturas <pasta>] [--cartucho <arquivo>]
 *
 * A base e as estruturas são de mentira, pelo contrato de `50-arquitetura.md` §4.3.1 (`fabricacao.dubles`): o teste
 * vale com ou sem os módulos de verdade no cartucho. O baú é a lista [[id, qtd, balas?], …] que a tela recebe.
 */
import { abrir, conferir, esperar, terminar } from './comum.mjs';

const jogo = await abrir({ prefs: { som: false } });
const { pg, pagina } = jogo;
const T = (nome, ...a) => pg(([n, aa]) => window.__aguaParada.teste[n](...aa), [nome, a]);
const de = (mod, nome, ...a) => pg(([m, n, aa]) => window.__PULSY_TEST__[m][n](...aa), [mod, nome, a]);
const conta = (id) => de('inventario', 'conta', id), inv = () => de('inventario', 'estado'), fab = () => de('mochila', 'fab'), bau = () => de('mochila', 'bau'), moch = () => de('mochila', 'estado');
const andar = (s) => T('avancar', s), igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ── dedo de verdade ─────────────────────────────────────────────────────────────────────────
const cdp = await pagina.context().newCDPSession(pagina);
const dedo = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
const centro = (sel, i = 0) => pg(([s, k]) => {
  const e = [...document.querySelectorAll(s)].filter((x) => x.getBoundingClientRect().width > 0)[k]; if (!e) return null;
  if (e.closest('.f-lista,.b-grade')) e.scrollIntoView({ block: 'nearest' });
  const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}, [sel, i]);
async function tocar(sel, i = 0, ms = 40) {
  const c = await centro(sel, i); if (!c) return false;
  await dedo('touchStart', c.x, c.y); await esperar(ms); await dedo('touchEnd'); await esperar(70);
  return true;
}
const texto = (sel) => pg((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0); return e ? e.textContent : ''; }, sel);
const pronto = async () => { const ok = await jogo.estado(['mochila'], 2500) === 'mochila'; await esperar(180); return ok; };
async function abrirFab(posto) { await andar(0.1); await pg((p) => window.__PULSY_TEST__.mochila.pedir({ fabricar: p }), posto || ''); await andar(0.05); return pronto(); }
async function abrirBau(carga = 60, titulo = '') { await andar(0.1); await pg(([c, t]) => window.__PULSY_TEST__.mochila.pedir({ bau: { titulo: t, carga: c, itens: window.D.bau, mudou() { window.D.mudou++; } } }), [carga, titulo]); await andar(0.05); return pronto(); }
async function fechar() { await tocar('#mochila .m-fechar'); return await jogo.estado(['jogando'], 2500) === 'jogando'; }
const receita = async (id) => { const c = await pg((x) => window.__PULSY_TEST__.fabricacao.lista().find((r) => r.id === x).aba, id); await tocar('.f-cats button', ['agua-e-comida', 'remedio', 'material', 'equipamento', 'arma', 'municao'].indexOf(c)); return tocar(`.f-linha[data-id="${id}"]`); };
/** Mochila limpa com estes itens, baú com aqueles, e o que há em volta. */
const cena = (itens, noBau = [], perto = {}, lote = 1) => pg(([I, B, P, L]) => {
  const inv = window.__PULSY_TEST__.inventario; inv.esvaziar(); inv.dar('mochila-de-trilha', 1); inv.vestir('mochila-de-trilha'); I.forEach((e) => inv.dar(...e));
  const D = window.D = { bau: B, perto: P, lote: L, entrou: 0, mudou: 0 }, soma = (id) => D.bau.filter((x) => x[0] === id).reduce((s, x) => s + x[1], 0);
  window.__PULSY_TEST__.fabricacao.dubles({
    Base: {
      loteEm: () => D.lote, conta: (id) => inv.conta(id) + (D.lote >= 0 ? soma(id) : 0), entrar: () => { D.entrou++; },
      gastar: (pares) => {                      // de propósito: a mochila primeiro, depois o baú
        if (pares.some(([id, n]) => inv.conta(id) + soma(id) < n)) return false;
        pares.forEach(([id, n]) => { const m = Math.min(n, inv.conta(id)); if (m) inv.remover(id, m); n -= m; for (const x of D.bau) if (x[0] === id && n > 0) { const q = Math.min(n, x[1]); x[1] -= q; n -= q; } });
        D.bau = D.bau.filter((x) => x[1] > 0); return true;
      },
    },
    Estruturas: { bancadas: () => D.perto },
  });
}, [itens, noBau, perto, lote]);

conferir(await jogo.comecar(), 'começa a partida');
await pg(() => { const a = window.__PULSY_TEST__.afogados; a.ambiente(false); a.limpar(); window.requestAnimationFrame = () => 0; }); await esperar(100);
await andar(0.5);

// ── as contas ───────────────────────────────────────────────────────────────────────────────
console.log('\n[Receitas]');
{
  const TUDO = { fogueira: true, bancada: true, 'bancada-mecanica': true };
  const L = await de('fabricacao', 'lista');
  conferir(L.length === 47, 'sem história, as 47 receitas que servem estão à vista (4 de arremesso esperam)', L.length);
  await cena([], [], TUDO, -1);
  const r = await pg((perto) => {
    const F = window.__PULSY_TEST__.fabricacao, I = window.__PULSY_TEST__.inventario, ruins = [], sem = [], soltas = [];
    for (const R of F.lista()) {
      [0, 1, 2, 3].forEach((i) => I.guardar(i)); I.esvaziar(); I.dar('mochila-militar', 1); I.vestir('mochila-militar');
      if (F.fazer(R.id) === 'feito') sem.push(R.id);
      if (R.ferramenta) I.dar(R.ferramenta, 1);
      R.usa.forEach(([id, n]) => I.dar(id, n + 1));
      const antes = {}; R.usa.concat([R.da]).forEach(([id]) => { antes[id] = I.conta(id); });
      const m = F.fazer(R.id), certo = R.usa.every(([id, n]) => I.conta(id) === antes[id] - n + (id === R.da[0] ? R.da[1] : 0)) && I.conta(R.da[0]) === antes[R.da[0]] + R.da[1];
      if (m !== 'feito' || !certo) ruins.push([R.id, m]);
      if (R.ferramenta && I.conta(R.ferramenta) !== 1) soltas.push(R.id);
      // com um a menos do primeiro ingrediente não faz, e nada some
      const e = I.conta(R.usa[0][0]); if (e) I.remover(R.usa[0][0], e); const foto = JSON.stringify(I.estado().n);
      if (F.fazer(R.id) === 'feito' || JSON.stringify(I.estado().n) !== foto) sem.push(R.id + ' (falta 1)');
      const arma = I.pilhas().find((p) => p.cat === 'arma' && p.id === R.da[0]); if (arma) I.largar(R.da[0], 1);
    }
    return { ruins, sem, soltas };
  }, TUDO);
  conferir(!r.ruins.length, 'as 47 gastam exatamente os ingredientes e dão exatamente o resultado', r.ruins);
  conferir(!r.sem.length, 'nenhuma sai sem ingrediente, e a tentativa não gasta nada', r.sem);
  conferir(!r.soltas.length, 'a ferramenta não se gasta', r.soltas);
  const nomes = await pg(() => { const tem = new Set(window.__PULSY_TEST__.mochila.icones()), F = window.__PULSY_TEST__.fabricacao, f = new Set(); F.lista().forEach((R) => [R.da, ...R.usa, [R.bancada], ...(R.ferramenta ? [[R.ferramenta]] : [])].forEach(([id]) => { if (!tem.has(id)) f.add(id); })); return [...f]; });
  conferir(!nomes.length, 'todo ingrediente, resultado, ferramenta e bancada tem desenho', nomes);
}
{
  await cena([['madeira', 9], ['pano', 9], ['sucata', 9], ['serrote', 1], ['martelo', 1], ['corda', 1], ['mola', 1], ['lenha', 6], ['agua-suja', 3]], [], {});
  const m = (id) => de('fabricacao', 'falta', id), por = (p) => pg((x) => { window.D.perto = x; }, p);
  conferir(await m('rec-corda') === '' && await m('rec-carvao') === 'bancada' && await m('rec-besta') === 'bancada' && await m('rec-cano') === 'bancada', 'longe de tudo só há as receitas de mão');
  await por({ fogueira: true }); conferir(await m('rec-carvao') === '' && await m('rec-besta') === 'bancada', 'a fogueira libera as da fogueira, e só elas');
  conferir(await m('rec-agua-fervida') === 'ferramenta', 'ferver água pede a panela');
  await por({ bancada: true }); conferir(await m('rec-besta') === '' && await m('rec-carvao') === 'bancada' && await m('rec-cano') === 'bancada', 'a bancada libera as da bancada');
  await por({ 'bancada-mecanica': true }); conferir(await m('rec-cano') === '' && await m('rec-besta') === 'bancada', 'a mecânica libera as da mecânica');
  const t1 = await de('fabricacao', 'tempo', 'rec-cano'); await por({ 'bancada-mecanica': true, gerador: true }); const t2 = await de('fabricacao', 'tempo', 'rec-cano');
  conferir(t1 === 8 && t2 === 4 && await de('fabricacao', 'tempo', 'rec-corda') === 5, 'com o gerador ligado a mecânica leva a metade; o resto não muda', { t1, t2 });

  // relógio, fome e sede
  await por({}); await pg(() => { window.__PULSY_TEST__.sobrevivencia.sarar(); window.__PULSY_TEST__.sobrevivencia.barras(80, 80); }); await T('relogio', 2, 23.95);
  await de('fabricacao', 'fazer', 'rec-corda'); const h = await T('relogio'), v = await de('sobrevivencia', 'estado');
  conferir(h.dia === 3 && Math.abs(h.hora - (23.95 + 5 / 60 - 24)) < 0.001, 'o relógio anda o tempo da receita e vira o dia', h);
  conferir(v.fome < 80 && v.fome > 79.5 && v.sede < v.fome && v.sede > 79.5, 'a fome e a sede desse tempo caem junto', { fome: v.fome, sede: v.sede });
  await T('relogio', 2, 14);

  // perigo
  await pg(() => { const a = window.__PULSY_TEST__.afogados, p = window.__aguaParada.teste.posicao(); a.limpar(); a.por('andarilho', p[0] + 9, p[2], 0, 'perseguindo'); }); await andar(0.1);
  const antes = await conta('pano'), perigo = await de('fabricacao', 'fazer', 'rec-corda');
  conferir(perigo === 'perigo' && await conta('pano') === antes, 'com Afogado atrás de você a menos de 15 m não se fabrica', perigo);
  await pg(() => { const a = window.__PULSY_TEST__.afogados, p = window.__aguaParada.teste.posicao(); a.limpar(); a.por('andarilho', p[0] + 24, p[2], 0, 'perseguindo'); }); await andar(0.05);
  conferir(await m('rec-corda') === '', 'a 24 m ainda dá tempo');
  await de('afogados', 'limpar'); await andar(0.1);

  // baús do terreno
  await cena([['pano', 1]], [['pano', 5], ['serrote', 1]], {});
  const q = await de('fabricacao', 'fazer', 'rec-corda');
  conferir(q === 'feito' && await conta('pano') === 0 && igual(await pg(() => window.D.bau), [['pano', 3], ['serrote', 1]]), 'dentro do terreno, o que falta na mochila sai do baú', await pg(() => window.D.bau));
  await pg(() => { window.D.lote = -1; });
  conferir(await m('rec-corda') === 'itens', 'fora do terreno o baú não conta');

  // peso e espaço
  await cena([['cimento', 1], ['agua-suja', 1]], [], { bancada: true });
  await pg(() => { const I = window.__PULSY_TEST__.inventario; I.vestir('x'); I.dar('tijolo', 500); }); let a = await inv(); let f = await de('fabricacao', 'fazer', 'rec-lenha');
  await de('inventario', 'dar', 'madeira', 1);
  await cena([['sucata', 1], ['martelo', 1]], [['sucata', 40]], { bancada: true });
  await pg(() => { const I = window.__PULSY_TEST__.inventario; I.remover('sucata', 1); I.dar('tijolo', 500); while (I.dar('prego', 1)); }); a = await inv();
  f = await de('fabricacao', 'fazer', 'rec-prego'); let b = await inv();
  conferir(f === 'peso' && igual(a.n, b.n) && (await pg(() => window.D.bau[0][1])) === 40, 'se o resultado pesa demais não faz, diz que é o peso e nada some', { f, a: a.peso });
  const cheia = ['pano', 'fita-adesiva', 'corda', 'plastico', 'isqueiro', 'analgesico', 'biscoito', 'manga', 'pilha', 'lampada', 'mola', 'gazua', 'martelo', 'lanterna', 'parafuso', 'prego', 'circuito', 'agua-limpa', 'agua-suja', 'garrafa-vazia', 'rapadura', 'carne-seca', 'antibiotico', 'tala', 'adrenalina', 'ervas-medicinais', 'polvora', 'vidro', 'carvao', 'arame', 'kit-medico'];
  await cena(cheia.map((x) => [x, 1]), [['pano', 9], ['alcool', 3], ['sucata', 9]], { bancada: true }); a = await inv();
  f = await de('fabricacao', 'fazer', 'rec-atadura'); b = await inv();
  conferir(a.espacos === 30 && f === 'feito' && b.espacos === 30, 'mochila cheia: a pilha que o ingrediente desocupa serve ao resultado', { f, a: a.espacos, b: b.espacos });
  f = await de('fabricacao', 'fazer', 'rec-virote'); await de('inventario', 'dar', 'fita-adesiva', 1); await pg(() => { window.D.bau.push(['madeira', 5]); });
  f = await de('fabricacao', 'fazer', 'rec-virote'); const g = await inv();
  conferir(f === 'espaco' && igual(g.n, (await inv()).n) && await pg(() => window.D.bau.find((x) => x[0] === 'madeira')[1]) === 5, 'sem espaço para mais uma pilha não faz, e diz que é o espaço', f);
}

// ── a aba, com o dedo ───────────────────────────────────────────────────────────────────────
console.log('\n[Aba Fabricar]');
{
  await cena([['madeira', 8], ['prego', 30], ['fita-adesiva', 2], ['pano', 9], ['alcool', 4], ['sucata', 6], ['corda', 1], ['mola', 1], ['serrote', 1]], [], {}, -1);
  await andar(0.3); await tocar('#toque .botao.moch'); await andar(0.05); conferir(await pronto(), 'a mochila abre pelo botão');
  const n = Number(await texto('.m-abas .fab i')), ms = (await moch()).ms;
  conferir(n > 0 && ms < 100, `a aba Fabricar diz quantas receitas dão agora (${n}; a mochila abriu em ${ms.toFixed(1)} ms)`);
  await tocar('.m-abas .fab');
  conferir((await moch()).aba === 5 && !(await centro('.f-obra')), 'fora de um terreno não há "Modo construção"');
  await receita('rec-bastao');
  conferir((await fab()).sel === 'rec-bastao' && /Bastão/.test(await texto('.f-det h3')) && (await pg(() => document.querySelectorAll('.f-ing').length)) === 3, 'tocar numa receita mostra os ingredientes', await fab());
  const h0 = (await T('relogio')).hora; await tocar('.f-fazer');
  const arma = await pg(() => window.__PULSY_TEST__.inventario.pilhas().find((p) => p.id === 'bastao'));
  conferir(arma && arma.cat === 'arma' && arma.atalho >= 0 && await conta('madeira') === 6 && await conta('prego') === 24, 'fabricar o bastão: entra como arma, num atalho', arma);
  conferir((await T('relogio')).hora > h0 && /Feito: Bastão/.test(await texto('.f-det .m-nota')), 'o aviso diz o que saiu, e o relógio andou', await texto('.f-det .m-nota'));
  await tocar('.f-fazer'); conferir(await conta('madeira') === 6 && /uma arma de cada/.test(await texto('.f-det .m-nota')), 'um segundo bastão não sai, e a tela diz por quê', await texto('.f-det .m-nota'));
  await receita('rec-atadura'); await tocar('.f-fazer');
  conferir(await conta('atadura') === 2 && await conta('pano') === 7 && await conta('alcool') === 3, 'um toque faz uma: 2 ataduras');
  const c = await centro('.f-fazer'); await dedo('touchStart', c.x, c.y); await esperar(300);
  const anel = await pg(() => parseFloat(getComputedStyle(document.querySelectorAll('.f-anel circle')[1]).strokeDashoffset));
  await esperar(450); const umaSo = await conta('atadura'); await esperar(1300); await dedo('touchEnd'); await esperar(80);
  conferir(anel < 110 && anel > 5 && umaSo === 4 && await conta('atadura') === 8 && await conta('pano') === 1, 'segurar repete, com o anel fechando, até acabar o ingrediente', { anel, umaSo, fim: await conta('atadura'), pano: await conta('pano') });
  await receita('rec-lenha'); const d = await centro('.f-fazer'); await dedo('touchStart', d.x, d.y); await esperar(120); await dedo('touchMove', d.x - 200, d.y - 120); await esperar(700); await dedo('touchEnd'); await esperar(60);
  conferir(await conta('lenha') === 0, 'arrastar o dedo para fora do botão desiste');
  await receita('rec-besta');
  conferir(/Precisa de bancada por perto/.test(await texto('.f-det .m-nota')) && await pg(() => document.querySelector('.f-fazer').classList.contains('apagado')), 'longe da bancada, a besta diz o que falta', await texto('.f-det .m-nota'));
  await tocar('.f-fazer', 0, 900); conferir(await conta('besta') === 0, 'e o botão apagado não faz nada, nem segurando');
  await tocar('.f-filtro');
  let L = (await fab()).ordem; const da = await pg((ids) => ids.filter((x) => window.__PULSY_TEST__.fabricacao.falta(x) === '').length, L);
  conferir((await fab()).soDa && L.length === da && !L.includes('rec-besta'), 'o filtro deixa só o que dá para fazer', L);
  await tocar('.f-filtro'); L = (await fab()).ordem; conferir(L.length === 4, 'e desmarcar traz as 4 de volta (as de arremesso esperam)', L.length);
  await tocar('.f-cats button', 2);
  const r0 = await centro('.f-lista'), s0 = (await fab()).sel; await dedo('touchStart', r0.x, r0.y + 90); for (let k = 1; k <= 8; k++) { await dedo('touchMove', r0.x, r0.y + 90 - k * 22); await esperar(25); } await dedo('touchEnd'); await esperar(250);
  const rol = await pg(() => [document.querySelector('.f-lista').scrollTop, document.scrollingElement.scrollTop]);
  conferir(rol[0] > 80 && rol[1] === 0 && (await fab()).sel === s0, 'a lista rola com o dedo, a página não, e rolar não escolhe', { rol, s0, s1: (await fab()).sel });
  conferir(await fechar(), 'Fechar volta ao jogo');

  await pg(() => { window.D.perto = { bancada: true }; window.D.lote = 1; });
  conferir(await abrirFab('bancada') && (await moch()).aba === 5 && (await fab()).posto === 'bancada', 'a bancada abre direto na aba Fabricar', await fab());
  await receita('rec-besta'); await tocar('.f-fazer');
  const be = await pg(() => ({ b: window.__PULSY_TEST__.inventario.conta('besta'), t: window.__PULSY_TEST__.armas.estado().atalhos, s: window.__PULSY_TEST__.inventario.conta('serrote') }));
  conferir(be.b === 1 && be.t.includes('besta') && be.s === 1, 'na bancada, a besta sai, e o serrote fica', be);
  conferir(/martelo/.test(await texto('.f-obra')) && await tocar('.f-obra') && (await moch()).aberta && await pg(() => window.D.entrou) === 0, 'sem martelo, "Modo construção" aparece apagado, com o motivo', await texto('.f-obra'));
  await receita('rec-martelo'); await tocar('.f-fazer');
  conferir(await conta('martelo') === 1 && !(await pg(() => document.querySelector('.f-obra').classList.contains('apagado'))), 'feito o martelo, ele acende');
  await tocar('.f-obra'); conferir(await jogo.estado(['jogando'], 1500) === 'jogando' && await pg(() => window.D.entrou) === 1, 'e tocar fecha a mochila e entra na construção');
}

// ── o baú ───────────────────────────────────────────────────────────────────────────────────
console.log('\n[Baú]');
{
  await cena([['madeira', 8], ['prego', 130], ['atadura', 3], ['chave-da-igreja', 1], ['municao-9mm', 30], ['revolver', 1, 4]], [['pano', 14], ['lenha', 3]]);
  const casa = (lado, id) => pg(([l, x]) => [...document.querySelectorAll(`.b-grade[data-lado="${l}"] button`)].findIndex((c) => c.querySelector('use').getAttribute('href') === '#it-' + x), [lado, id]);
  const tocarCasa = async (lado, id, ms) => { const i = await casa(lado, id); return i >= 0 && tocar(`.b-grade[data-lado="${lado}"] button`, i, ms); };
  const no = async (id) => ((await bau()).itens.find((x) => x[0] === id) || [id, 0])[1];
  conferir(await abrirBau(), 'o baú abre'); conferir((await moch()).modo === 'bau' && (await texto('.b-topo h2')) === 'Mochila', 'com a mochila de um lado e ele do outro');
  await tocarCasa(1, 'pano'); conferir(await conta('pano') > 0 && await conta('pano') + await no('pano') === 14, 'tocar no baú traz a pilha', { m: await conta('pano'), b: await no('pano') });
  await tocarCasa(0, 'atadura'); conferir(await conta('atadura') === 0 && await no('atadura') === 3 && await pg(() => window.D.mudou) === 2, 'tocar na mochila guarda a pilha, e `mudou` é chamado', await bau());
  await tocarCasa(0, 'chave-da-igreja'); conferir(await conta('chave-da-igreja') === 1 && /fica com você/.test(await texto('.b-pe .m-nota')), 'chave não sai da mochila');
  await tocarCasa(0, 'prego', 480); let q = (await bau()).q;
  conferir(q && q.id === 'prego' && q.total === 130 && q.n === 65, 'segurar abre "quantos"', q);
  await jogo.capturar('bau-quantos.png');
  await tocar('[data-m="q-mais"]'); await tocar('[data-m="q-mais"]'); await tocar('[data-m="q-menos"]'); conferir((await bau()).q.n === 66, '− e + andam de um em um');
  const g = await pg(() => { const r = document.querySelector('.q-corre').getBoundingClientRect(); return [r.left, r.right, r.top + r.height / 2]; });
  await dedo('touchStart', (g[0] + g[1]) / 2, g[2]); await dedo('touchMove', g[0] + 40, g[2]); await dedo('touchMove', g[0] - 9, g[2]); await dedo('touchEnd'); await esperar(60);
  conferir((await bau()).q.n === 1, 'a régua corre com o dedo até 1', (await bau()).q); await tocar('[data-m="q-metade"]'); await tocar('[data-m="q-vai"]');
  conferir(await conta('prego') === 65 && await no('prego') === 65 && !(await bau()).q, 'e guarda a metade');
  await tocar('[data-m="dividir"]'); await tocarCasa(1, 'prego'); q = (await bau()).q; conferir(q && q.total === 65, '"Escolher quantos" faz o toque perguntar', q);
  await dedo('touchStart', 12, 200); await dedo('touchEnd'); await esperar(60); conferir(!(await bau()).q && await no('prego') === 65, 'tocar fora desiste'); await tocar('[data-m="dividir"]');
  await tocar('[data-m="materiais"]');
  conferir(await conta('madeira') === 0 && await conta('prego') === 0 && await conta('pano') === 0 && await no('madeira') === 8 && await no('prego') === 130 && await no('pano') === 14 && await conta('municao-9mm') === 30, 'Guardar materiais leva todos os materiais, e só eles', await bau());
  // armas
  await tocarCasa(0, 'revolver'); let rv = (await bau()).itens.find((x) => x[0] === 'revolver');
  conferir(await conta('revolver') === 0 && igual(rv, ['revolver', 1, 4]), 'a arma vai com as balas do pente', rv);
  await tocarCasa(1, 'revolver'); const pil = await pg(() => window.__PULSY_TEST__.inventario.pilhas().find((p) => p.id === 'revolver')), res = await conta('municao-38');
  conferir(pil.atalho >= 0 && res === 0 && !(await no('revolver')), 'e volta para um atalho, sem bala a mais na reserva', { pil, res });
  await tocarCasa(0, 'revolver'); rv = (await bau()).itens.find((x) => x[0] === 'revolver'); conferir(igual(rv, ['revolver', 1, 4]), 'ida e volta: as mesmas 4 balas', rv);
  await de('inventario', 'dar', 'facao', 1); await de('inventario', 'dar', 'escopeta', 1, 0); await tocar('[data-m="dividir"]'); await tocar('[data-m="dividir"]'); await tocarCasa(1, 'revolver');
  const quatro = await pg(() => ({ a: window.__PULSY_TEST__.armas.estado().atalhos, p: window.__PULSY_TEST__.inventario.pilhas().find((p) => p.id === 'revolver'), b: window.__PULSY_TEST__.inventario.balas('revolver') }));
  conferir(quatro.p && quatro.p.atalho === -1 && quatro.b === 4, 'com os 4 atalhos cheios ele fica guardado, e as balas não dobram', quatro);
  await tocar('[data-m="tirar-tudo"]'); conferir((await bau()).itens.length === 0 && await conta('madeira') === 8 && await conta('prego') === 130 && await conta('lenha') === 3 && /Vazio/.test(await texto('.b-vazio')), 'Pegar tudo esvazia o baú', await bau());
  await jogo.capturar('bau-vazio.png'); conferir(await fechar(), 'e fecha');

  await cena([['tijolo', 12], ['pistola', 1, 3]], [['pistola', 1, 5]]); const pt = await pg(() => window.__PULSY_TEST__.fabricacao.item('tijolo').peso);
  await abrirBau(5 * pt + 1.3, 'Porta-malas'); await tocar('[data-m="materiais"]');
  conferir(/Porta-malas/.test(await pg(() => document.querySelectorAll('.b-topo h2')[1].textContent)) && await no('tijolo') + await conta('tijolo') === 12 && await no('tijolo') > 0 && await conta('tijolo') > 0 && /não cabe/.test(await texto('.b-pe .m-nota')), 'o limite de peso vale: guarda o que cabe, o resto fica', await bau());
  await tocarCasa(1, 'pistola'); conferir(igual((await bau()).itens.find((x) => x[0] === 'pistola'), ['pistola', 1, 5]) && /já tem/.test(await texto('.b-pe .m-nota')), 'arma repetida fica no baú, com as balas dela', await bau());
  await fechar();
  if (await de('inventario', 'temPorBalas')) {
    await pg(() => { [0, 1, 2, 3].forEach((i) => window.__PULSY_TEST__.inventario.guardar(i)); });   // atalhos livres: o revólver entra com o pente cheio
    await cena([['revolver', 1, 5]]); conferir(await de('inventario', 'balas', 'revolver') === 5, 'um revólver com 5 balas');
    await abrirBau(); await tocarCasa(0, 'revolver'); await fechar(); await de('inventario', 'dar', 'revolver', 1, 0);
    conferir(await de('inventario', 'balas', 'revolver') === 0, 'outro revólver não herda as balas do que ficou no baú');
  } else console.log('  (sem Armas.porBalas: uma segunda arma igual herdaria o pente da que está no baú; não conferido)');
}

// ── tamanhos de tela ────────────────────────────────────────────────────────────────────────
console.log('\n[Tela]');
const medir = (raiz) => pg((sel) => {
  const R = document.querySelector(sel), pequenos = [], fora = [], baixos = [], ruins = [], cortados = [], B = [], vis = (e) => { const L = e.closest('.f-lista,.b-grade'); if (!L) return true; const a = e.getBoundingClientRect(), b = L.getBoundingClientRect(); return a.top >= b.top - 1 && a.bottom <= b.bottom + 1; };
  const w = document.createTreeWalker(R, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const s = w.currentNode.textContent.trim(), e = w.currentNode.parentElement; if (!s || e.closest('svg,.f-mais') || !vis(e)) continue;
    const r = document.createRange(); r.selectNodeContents(w.currentNode); const c = r.getBoundingClientRect(); if (!c.width) continue;
    if (parseFloat(getComputedStyle(e).fontSize) < 12) pequenos.push(s);
    if (c.left < 0 || c.right > innerWidth + 1 || c.top < 0 || c.bottom > innerHeight + 1) fora.push(s);
    const b = e.closest('.f-ing,.f-det,button'), corta = getComputedStyle(e).textOverflow === 'ellipsis'; if (b && !corta) { const q = b.getBoundingClientRect(); if (c.left < q.left - 1 || c.right > q.right + 1 || c.bottom > q.bottom + 1.5 || c.top < q.top - 1.5) cortados.push(s + ' em ' + b.className + ' ' + [c.left - q.left, c.right - q.right, c.top - q.top, c.bottom - q.bottom].map(Math.round)); }
  }
  for (const e of R.querySelectorAll('button,.m-ficha,.f-ing,.f-pede,.f-fala,.m-nota,.m-peso,h2,.b-topo b')) { const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && vis(e)) B.push({ e, n: e.className || e.tagName, x1: r.left, y1: r.top, x2: r.right, y2: r.bottom }); }
  for (const b of B) { if (b.e.tagName === 'BUTTON' && (b.x2 - b.x1 < 43.5 || b.y2 - b.y1 < 43.5)) baixos.push(b.n + ' ' + Math.round(b.x2 - b.x1) + '×' + Math.round(b.y2 - b.y1)); if (b.x1 < -0.5 || b.y1 < -0.5 || b.x2 > innerWidth + 0.5 || b.y2 > innerHeight + 0.5) fora.push(b.n); }
  if (!R.querySelector('.m-quantos.aberto')) for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue; if (a.x1 < b.x2 - 0.6 && b.x1 < a.x2 - 0.6 && a.y1 < b.y2 - 0.6 && b.y1 < a.y2 - 0.6) ruins.push(a.n + ' × ' + b.n); }
  const c = R.querySelector('.f-corpo'); if (c && c.clientHeight && c.scrollHeight > c.clientHeight + 1) cortados.push('detalhe ' + c.scrollHeight + '>' + c.clientHeight);
  return { pequenos, fora, baixos: [...new Set(baixos)], ruins: ruins.slice(0, 6), cortados };
}, raiz);
const limpo = (m) => Object.values(m).every((l) => !l.length);
for (const [l, a] of [[828, 411], [740, 360], [915, 412], [1280, 720]]) {
  await pagina.setViewportSize({ width: l, height: a }); await esperar(200);
  await cena([['madeira', 9], ['prego', 130], ['fita-adesiva', 2], ['pano', 9], ['alcool', 4], ['sucata', 6], ['corda', 1], ['mola', 2], ['serrote', 1], ['municao-9mm', 30], ['agua-suja', 2], ['lata-de-feijao', 2], ['plastico', 2]], [['madeira', 30], ['prego', 120], ['agua-suja', 6], ['carvao', 4], ['rifle-de-caca', 1, 3]], { bancada: true });
  await abrirFab('bancada');
  const ruins = [], ids = (await de('fabricacao', 'lista')).map((r) => r.id);
  for (const id of ids) { await receita(id); if ((await fab()).sel !== id) ruins.push([id, 'não escolheu']); const m = await medir('.m-folha'); if (!limpo(m)) ruins.push([id, m]); if (id === 'rec-besta' || id === 'rec-lanca-chamas') await jogo.capturar(`fabricar-${id}-${l}x${a}.png`); }
  conferir(!ruins.length, `${l}×${a}: as 47 receitas cabem inteiras, alvos de 44 px e texto de 12 px`, ruins.slice(0, 4));
  await fechar(); await abrirBau();
  let m = await medir('.m-bau'); conferir(limpo(m), `${l}×${a}: o baú também`, m); await jogo.capturar(`bau-${l}x${a}.png`);
  await tocar('.b-grade[data-lado="0"] button[aria-label^="Prego"]', 0, 480); m = await medir('.m-quantos'); conferir(limpo(m) && !!(await bau()).q, `${l}×${a}: e o "quantos"`, m);
  await tocar('[data-m="q-vai"]'); await fechar();
}
conferir(!jogo.erros().length && !(await jogo.violacoes()).length && !jogo.rede().length, 'nenhum erro no console, violação da CSP nem pedido de rede', jogo.erros());
await jogo.fechar();
terminar('testar-fabricacao');
