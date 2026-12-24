#!/usr/bin/env node
/**
 * A volta de saque: dados, sorteio, inventário, mochila, fome e sede, morte e save (54, 68, 74, 52, 72 e 80).
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-saque.mjs [--capturas <pasta>] [--cartucho <arquivo>]
 *
 * Os móveis são de mentira, pelo mesmo contrato de `Construcoes.recipientePerto`: o teste não depende das casas.
 * A mochila é usada só com o dedo (toque de verdade, pelo CDP). O que depende de `Armas.porAtalho` (escolher o
 * atalho e guardar arma) só é conferido se a função existir; sem ela, confere-se a reserva.
 */
import { abrir, conferir, esperar, terminar } from './comum.mjs';

const PARTIDA = 'agua-parada.partida.v1';
const jogo = await abrir({ prefs: { som: false } });
const { pg, pagina } = jogo;
const T = (nome, ...a) => pg(([n, aa]) => window.__aguaParada.teste[n](...aa), [nome, a]);
const de = (mod, nome, ...a) => pg(([m, n, aa]) => window.__PULSY_TEST__[m][n](...aa), [mod, nome, a]);
const inv = () => de('inventario', 'estado'), saque = () => de('saque', 'estado'), moch = () => de('mochila', 'estado'), vida = () => de('sobrevivencia', 'estado');
const conta = (id) => de('inventario', 'conta', id);
const andar = (s) => T('avancar', s);

// ── dedo de verdade ─────────────────────────────────────────────────────────────────────────
const cdp = await pagina.context().newCDPSession(pagina);
const dedo = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
async function centro(sel, i = 0) {
  return pg(([s, k]) => { const e = [...document.querySelectorAll(s)].filter((x) => x.getBoundingClientRect().width > 0)[k]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, [sel, i]);
}
async function tocar(sel, i = 0) {
  const c = await centro(sel, i);
  if (!c) return false;
  await dedo('touchStart', c.x, c.y); await esperar(40); await dedo('touchEnd'); await esperar(60);
  return true;
}
const celaDe = (id) => pg((x) => [...document.querySelectorAll('.m-cela')].filter((e) => e.getBoundingClientRect().width > 0).findIndex((c) => c.querySelector('use').getAttribute('href') === '#it-' + x), id);
async function tocarItem(id) { const i = await celaDe(id); return i >= 0 && tocar('.m-cela', i); }
async function abrirMochila() { await esperar(110); await tocar('#toque .botao.moch'); await andar(0.05); const e = await jogo.estado(['mochila'], 2500); await esperar(180); return e === 'mochila'; }
async function fecharMochila() { await tocar('.m-folha .m-fechar'); return (await jogo.estado(['jogando'], 2500)) === 'jogando'; }

// Um móvel de mentira à frente de quem joga; `lado` afasta os outros da mesma casa.
const porMoveis = (lista) => pg((L) => {
  const p = window.__aguaParada.teste.posicao(), y = window.__aguaParada.teste.olhar().yaw, fx = -Math.sin(y), fz = -Math.cos(y);
  window.__PULSY_TEST__.saque.falsos(L.map((m, i) => ({ id: m[0], tipo: m[1], categoria: m[2], predio: m[3] || 'teste', zona: 0, x: p[0] + fx * (1.2 + i * 6), y: p[1], z: p[2] + fz * (1.2 + i * 6) })));
}, lista);
const CASA = [['geladeira:1', 'geladeira', 'saque-cozinha'], ['fogao:1', 'fogao', 'saque-cozinha'], ['armario:1', 'armario', 'saque-cozinha'], ['armario:2', 'armario', 'saque-casa'], ['comoda:1', 'comoda', 'saque-casa'], ['estante:1', 'estante', 'saque-casa'], ['gaveta:1', 'gaveta', 'saque-casa']]
  .map(([a, b, c]) => [`casa-do-sitio:${a}`, b, c, 'casa-do-sitio']);

conferir(await jogo.comecar(), 'começa a partida');
await pg(() => { const a = window.__PULSY_TEST__.afogados; a.ambiente(false); a.limpar(); window.__PULSY_TEST__.sobrevivencia.sorte(1); });
await pg(() => { window.requestAnimationFrame = function () { return 0; }; }); await esperar(100);   // só `avancar` anda o jogo
await andar(0.6);
const temAtalho = (await inv()).escolheAtalho;
console.log(temAtalho ? '  (com Armas.porAtalho)' : '  (sem Armas.porAtalho: confere a reserva)');

// ── sorteio ─────────────────────────────────────────────────────────────────────────────────
console.log('\n[Sorteio]');
{
  await porMoveis(CASA);
  const r = await pg(() => {
    const S = window.__PULSY_TEST__.saque, F = []; const p = window.__aguaParada.teste.posicao();
    for (let i = 0; i < 400; i++) F.push({ id: 'x:armario:' + i, tipo: 'armario', categoria: ['saque-casa', 'saque-cozinha', 'saque-mercado', 'saque-farmacia'][i % 4], predio: 'x' + i, zona: 0, x: p[0], y: p[1], z: p[2] });
    const a = F.map((f) => JSON.stringify(S.conteudo(f))), b = F.slice().reverse().map((f) => JSON.stringify(S.conteudo(f))).reverse();
    return { igual: a.join() === b.join(), variados: new Set(a).size, chaves: new Set(F.map((f) => S.chave(f.id))).size };
  });
  conferir(r.igual && r.variados > 150 && r.chaves === 400, 'o mesmo móvel dá sempre o mesmo conteúdo, em qualquer ordem; móveis diferentes variam', r);
  const casa = await pg((L) => { const S = window.__PULSY_TEST__.saque, p = window.__aguaParada.teste.posicao(), n = {}; L.forEach((m) => S.conteudo({ id: m[0], tipo: m[1], categoria: m[2], predio: m[3], x: p[0], y: p[1], z: p[2] }).forEach((e) => { n[e[0]] = (n[e[0]] || 0) + e[1]; })); return n; }, CASA);
  conferir(casa['agua-limpa'] >= 2 && casa['lata-de-feijao'] >= 1 && casa.atadura >= 2 && casa['municao-9mm'] >= 12 && casa['mochila-escolar'] >= 1, 'a casa do sítio sempre rende água, comida, atadura, munição e uma mochila', casa);
  const um = await pg((m) => { const S = window.__PULSY_TEST__.saque, p = window.__aguaParada.teste.posicao(), r = { id: m[0], tipo: m[1], categoria: m[2], predio: m[3], x: p[0], y: p[1], z: p[2] }; S.falsos([r]); return S.conteudo(r).map((e) => e[0]); }, CASA[2]);
  conferir(['agua-limpa', 'atadura', 'municao-9mm'].every((x) => um.includes(x)), 'mesmo com um móvel só, o garantido está nele', um);
  const armas = await pg(() => { const S = window.__PULSY_TEST__.saque, n = {}; for (let k = 0; k < 3000; k++) S.sortear('saque-militar', 1, k).forEach((e) => { n[e[0]] = (n[e[0]] || 0) + 1; }); return n; });
  conferir(!armas['lanca-granadas'] && !armas['granada-40'] && Object.keys(armas).length > 4, 'arma de capítulo mais adiante não sai no começo', armas);
}

// ── vasculhar com o dedo ────────────────────────────────────────────────────────────────────
console.log('\n[Vasculhar]');
{
  await porMoveis(CASA); await andar(0.4);
  const rotulo = await pg(() => { const b = document.querySelector('#toque .botao.x'); return b.hidden ? '' : b.textContent.trim(); });
  conferir(/^Vasculhar$/i.test(rotulo), 'diante do móvel aparece VASCULHAR', rotulo);
  await tocar('#toque .botao.x'); await andar(0.6);
  let s = await saque();
  const anel = await pg(() => ({ v: document.getElementById('ocupado').className, t: document.querySelector('#ocupado b').textContent, o: Number(document.querySelectorAll('#ocupado circle')[1].style.strokeDashoffset) }));
  conferir(s.fazendo === 'movel' && s.t > 0.3 && anel.v === 'visivel' && /Vasculhando/.test(anel.t) && anel.o < 170 && anel.o > 60, 'o toque começa a busca e o anel fecha', { s: s.fazendo, t: s.t, anel });
  await pg(() => window.PulsyGame.onAxis(0, 1)); await andar(0.7); await pg(() => window.PulsyGame.onAxis(0, 0));
  s = await saque();
  conferir(!s.fazendo && s.abertos === 0, 'andar interrompe, e nada é aberto', s);
  await porMoveis(CASA); await andar(0.4); await tocar('#toque .botao.x'); await andar(0.5);
  await pg(() => { window.__PULSY_TEST__.sobrevivencia.ferir(5, 'andarilho'); }); await andar(0.1);
  conferir(!(await saque()).fazendo, 'apanhar também interrompe');
  await andar(0.6);
  const ouviu = await pg(() => { const H = window.__PULSY_TEST__.hud, S = window.__PULSY_TEST__.saque; S.contato(); S.agir(); window.__aguaParada.teste.avancar(0.3); return H.estado().barulho; });
  conferir(ouviu > 0, 'vasculhar faz barulho', ouviu);
  await andar(2.6);
  conferir(await jogo.estado(['mochila'], 1500) === 'mochila', 'terminada a busca, abre a lista');
  await esperar(200);
  const m = await moch(), t0 = await T('relogio'), p0 = await T('posicao');
  conferir(m.modo === 'saque' && m.itens.length > 1 && m.ms < 100, `a lista mostra o que há dentro (${m.itens.length} coisas, ${m.ms.toFixed(1)} ms para abrir)`, m);
  await jogo.capturar('saque.png');
  await andar(1);
  conferir(JSON.stringify(await T('relogio')) === JSON.stringify(t0) && JSON.stringify(await T('posicao')) === JSON.stringify(p0), 'com a lista aberta o mundo está parado');

  // tira um, grava e recarrega no meio: nada dobra, nada some
  const id = m.itens[0][0], n = m.itens[0][1], antes = await conta(id);
  await tocar('.m-achado', 0);
  conferir(await conta(id) === antes + n && (await moch()).itens.length === m.itens.length - 1, `tocar num item pega (${id} × ${n})`);
  const resto = (await moch()).itens, tinha = await inv();
  await pg(() => window.PulsyGame.saveSession());
  await pg(() => window.PulsyGame.resumeSession());
  conferir(await jogo.estado(['aguardando'], 3000) === 'aguardando' && !(await moch()).aberta, 'retomar com a lista aberta volta em "Toque para seguir"');
  await jogo.botao('a'); await jogo.estado(['jogando'], 2000);
  await pg(() => { const a = window.__PULSY_TEST__.afogados; a.ambiente(false); a.limpar(); });
  await andar(0.6);
  const volta = await inv(), sobra = Object.values((await saque()).sobras);
  conferir(JSON.stringify(volta.n) === JSON.stringify(tinha.n) && volta.peso === tinha.peso, 'a mochila volta igual', { volta: volta.n, tinha: tinha.n });
  conferir(sobra.length === 1 && JSON.stringify(sobra[0]) === JSON.stringify(resto), 'o que ficou no móvel continua lá, sem dobrar', { sobra, resto });
  await andar(0.3);
  const c = await de('saque', 'contato');
  conferir(c && c.rotulo === 'Abrir', 'o móvel já revirado oferece ABRIR', c);
  await tocar('#toque .botao.x'); await andar(0.1); await jogo.estado(['mochila'], 1500); await esperar(200);
  await tocar('.m-tudo');
  conferir(await jogo.estado(['jogando'], 1500) === 'jogando' && !Object.keys((await saque()).sobras).length, '"Pegar tudo" leva o resto e fecha sozinho');
  await andar(0.6);
  const v = await de('saque', 'contato'), pegos = (await de('hud', 'estado')).pegos;
  conferir(v && v.rotulo === 'Vazio', 'e o móvel fica VAZIO para sempre', v);
  conferir(pegos.length > 0 && pegos.length <= 4, 'o HUD mostra o que se pegou, em até 4 linhas', pegos);
}

// ── peso, pilhas, munição e armas ───────────────────────────────────────────────────────────
console.log('\n[Inventário]');
{
  const r = await pg(() => {
    const I = window.__PULSY_TEST__.inventario, o = {};
    I.esvaziar(); const vazio = I.estado().peso;
    o.cinco = I.dar('lata-de-feijao', 5); o.peso = Math.round((I.estado().peso - vazio) * 100) / 100;
    o.muito = I.dar('tijolo', 500); o.cheio = I.estado(); o.mais = I.dar('tijolo', 1); o.motivo = I.estado().motivo;
    I.esvaziar(); o.pregos = I.dar('prego', 99999); o.esp = I.estado(); 
    I.esvaziar(); const ids = ['pano', 'fita-adesiva', 'corda', 'plastico', 'isqueiro', 'atadura', 'analgesico', 'biscoito', 'manga', 'pilha', 'lampada', 'alcool', 'mola', 'gazua', 'martelo', 'lanterna', 'parafuso', 'prego', 'circuito', 'agua-limpa', 'agua-suja', 'garrafa-vazia', 'rapadura', 'carne-seca', 'antibiotico', 'tala', 'adrenalina', 'ervas-medicinais', 'polvora', 'vidro', 'carvao', 'arame', 'mandioca', 'kit-medico'];
    o.entrou = ids.map((x) => I.dar(x, 1)); o.espacos = I.estado().espacos; o.chave = I.dar('chave-da-igreja', 1);
    I.esvaziar(); return o;
  });
  conferir(r.cinco === 5 && r.peso === 2, 'cinco latas pesam 2 kg', { n: r.cinco, peso: r.peso });
  conferir(r.muito > 0 && r.muito < 500 && r.cheio.peso <= r.cheio.limite * 1.2 + 0.001 && r.mais === 0 && r.motivo === 'peso', 'além de 120% do limite nada entra, e diz que é o peso', { muito: r.muito, peso: r.cheio.peso, motivo: r.motivo });
  conferir(r.espacos <= 30 && r.entrou.filter((x) => !x).length >= 1 && r.chave === 1, `30 pilhas no máximo (${r.espacos} usadas); chave não ocupa espaço`, r);

  await pg(() => { const I = window.__PULSY_TEST__.inventario; I.esvaziar(); I.dar('tijolo', 500); }); await andar(0.7);
  const pes = await vida();
  conferir(pes.passo === 0.7 && pes.podeCorrer === false, 'acima do limite: passo 0,7 e sem correr', pes);
  await de('inventario', 'esvaziar'); await andar(0.6);

  // uma fonte só de munição
  await de('inventario', 'dar', 'municao-9mm', 30);
  const a1 = await pg(() => ({ m: window.__PULSY_TEST__.inventario.conta('municao-9mm'), hud: Number(document.querySelector('.t-municao .res').textContent.replace(/\D/g, '')) }));
  await andar(0.3);
  const a2 = await pg(() => Number(document.querySelector('.t-municao .res').textContent.replace(/\D/g, '')));
  conferir(a1.m === 30 && a2 === 30, 'a munição da mochila é a reserva da arma', { a1, a2 });
  await pg(() => { window.PulsyGame.onButton('a', true); }); await andar(0.1); await pg(() => window.PulsyGame.onButton('a', false)); await andar(0.5);
  await pg(() => window.PulsyGame.onButton('l', true)); await pg(() => window.PulsyGame.onButton('l', false));
  const pil = await pg(() => window.__PULSY_TEST__.inventario.pilhas().filter((p) => p.id === 'municao-9mm').reduce((s, p) => s + p.n, 0));
  conferir(pil === await conta('municao-9mm'), 'e a grade mostra a mesma conta', pil);
  const dup = await pg(() => { const I = window.__PULSY_TEST__.inventario; return [I.dar('pistola', 1, 5), I.estado().motivo]; });
  conferir(dup[0] === 0 && dup[1] === 'ja-tem', 'arma repetida não entra duas vezes', dup);
  await pg(() => { const I = window.__PULSY_TEST__.inventario; I.dar('revolver', 1, 6); I.dar('facao', 1); I.dar('escopeta', 1, 2); });
  const at = await pg(() => window.__PULSY_TEST__.inventario.pilhas().filter((p) => p.cat === 'arma').map((p) => p.id + ':' + p.atalho));
  conferir(at.length === 5 && at.filter((x) => /:-1$/.test(x)).length === 1, 'as armas enchem os 4 atalhos; a quinta fica guardada', at);

  // colete e mochila
  const ves = await pg(() => { const I = window.__PULSY_TEST__.inventario; I.dar('mochila-escolar', 1); I.dar('colete-acolchoado', 1); I.vestir('mochila-escolar'); I.vestir('colete-acolchoado'); return I.estado(); });
  conferir(ves.limite > 20 && ves.dano < 1, 'mochila vestida aumenta o limite; colete reduz o golpe', { limite: ves.limite, dano: ves.dano });
}

// ── a mochila, só com o dedo ────────────────────────────────────────────────────────────────
console.log('\n[Mochila]');
{
  await pg(() => { const I = window.__PULSY_TEST__.inventario, S = window.__PULSY_TEST__.sobrevivencia; [['agua-limpa', 2], ['lata-de-feijao', 2], ['agua-suja', 1], ['pastilha-purificadora', 1], ['atadura', 3], ['prego', 24], ['pano', 3], ['chave-da-igreja', 1]].forEach((e) => I.dar(e[0], e[1])); S.sarar(); S.definir(55, 90); S.barras(40, 30); });
  await andar(0.3);
  conferir(await abrirMochila(), 'o botão Mochila abre a mochila');
  const m = await moch();
  conferir(m.modo === 'mochila' && m.ms < 100, `abre em ${m.ms.toFixed(1)} ms`, m);
  await tocarItem('lata-de-feijao'); await tocar('.m-acoes button', 0);
  let v = await vida();
  conferir(Math.round(v.fome) === 70 && await conta('lata-de-feijao') === 1, 'Comer: +30 de fome e uma lata a menos', v.fome);
  await tocarItem('agua-limpa'); await tocar('.m-acoes button', 0);
  v = await vida();
  conferir(v.sede > 60 && await conta('agua-limpa') === 1 && await conta('garrafa-vazia') === 1, 'Beber: mata a sede e devolve a garrafa', v.sede);
  await tocarItem('pastilha-purificadora'); await tocar('.m-acoes button', 0);
  conferir(await conta('agua-limpa') === 2 && await conta('agua-suja') === 0, 'a pastilha purifica a água suja');
  await tocarItem('atadura'); await tocar('.m-acoes button', 0);
  v = await vida();
  conferir(Math.round(v.vida) === 70, 'Usar a atadura: +15 de vida', v.vida);
  await tocarItem('prego'); await tocar('[data-m="largar"]'); await tocar('[data-m="larga-metade"]');
  conferir(await conta('prego') === 12 && (await saque()).sacos.some((s) => s.itens.some((e) => e[0] === 'prego' && e[1] === 12)), 'Largar → Metade divide a pilha: 12 na mochila, 12 no chão');
  await tocarItem('chave-da-igreja');
  conferir(!(await centro('[data-m="largar"]')), 'chave de missão não tem botão de largar');
  if (temAtalho) {
    const solta = await pg(() => window.__PULSY_TEST__.inventario.pilhas().find((p) => p.cat === 'arma' && p.atalho < 0).id);
    await tocarItem(solta); await tocar('.m-vaga', 1);
    let a = await pg((x) => window.__PULSY_TEST__.inventario.pilhas().find((p) => p.id === x).atalho, solta);
    conferir(a === 1, `tocar no atalho 2 com a arma escolhida a põe lá (${solta})`, a);
    const de1 = await centro('.m-cela', await celaDe(solta)), para = await centro('.m-vaga', 3);
    await dedo('touchStart', de1.x, de1.y); for (let k = 1; k <= 6; k++) { await dedo('touchMove', de1.x + (para.x - de1.x) * k / 6, de1.y + (para.y - de1.y) * k / 6); await esperar(30); }
    await jogo.capturar('mochila-arrastar.png'); await dedo('touchEnd'); await esperar(80);
    a = await pg((x) => window.__PULSY_TEST__.inventario.pilhas().find((p) => p.id === x).atalho, solta);
    conferir(a === 3, 'arrastar a arma até o atalho 4 também', a);
    await tocarItem(solta); await tocar('[data-m="guardar"]');
    a = await pg(() => window.__PULSY_TEST__.inventario.pilhas().filter((p) => p.cat === 'arma'));
    conferir(a.find((p) => p.id === solta).atalho === -1 && a.length === 5, 'Guardar tira do atalho sem perder a arma', a);
  } else {
    const solta = await pg(() => window.__PULSY_TEST__.inventario.pilhas().find((p) => p.cat === 'arma' && p.atalho < 0).id);
    await tocarItem(solta); await tocar('[data-m="equipar"]');
    const a = await pg(() => window.__PULSY_TEST__.inventario.pilhas().filter((p) => p.cat === 'arma'));
    conferir(a.length === 5 && a.find((p) => p.id === solta).atalho >= 0, 'Equipar troca com a da mão sem perder nenhuma arma', a);
  }
  await tocar('.m-abas button', 1);
  const cats = await pg(() => [...document.querySelectorAll('.m-cela:not(.vaga)')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.className.match(/c-(\w+)/)[1]));
  conferir(cats.length > 0 && cats.every((c) => /comida|agua/.test(c)), 'a aba Comer só mostra comida e bebida', cats);
  conferir(await fecharMochila(), 'Fechar volta ao jogo');
  const lugar = await pg(() => { const r = document.querySelector('#toque .botao.moch').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await abrirMochila();
  conferir(await pg(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e.closest('.m-fechar'); }, lugar), 'o mesmo ponto da tela que abre, fecha');
  // Voltar do aparelho/controle
  await jogo.botao('b'); conferir(await jogo.estado(['jogando'], 1500) === 'jogando', 'e o Voltar também fecha');
  // pausa de fora com a mochila aberta
  await abrirMochila();
  await pg(() => window.PulsyGame.onPause(true)); await pg(() => window.PulsyGame.onPause(false));
  conferir((await moch()).aberta && await pg(() => window.__aguaParada.estado()) === 'mochila', 'a pausa do Console com a mochila aberta não devolve ninguém na ação');
  await jogo.botao('b'); await jogo.estado(['jogando'], 1500);
  const sel = await pg(() => { const a = window.__aguaParada.teste; window.PulsyGame.onButton('select', true); window.PulsyGame.onButton('select', false); a.avancar(0.2); const e = window.__aguaParada.estado(); window.PulsyGame.onButton('select', true); window.PulsyGame.onButton('select', false); a.avancar(0.1); return e; });
  conferir(sel === 'jogando', 'o − continua sendo só o som');
}

// ── desenho dos itens e tamanhos de tela ────────────────────────────────────────────────────
console.log('\n[Tela]');
{
  const falta = await pg(() => { const tem = new Set(window.__PULSY_TEST__.mochila.icones()); return window.__PULSY_TEST__.dados ? window.__PULSY_TEST__.dados.ids().filter((x) => !tem.has(x)) : [...document.querySelectorAll('symbol[id^="it-"]')].length; });
  conferir(Array.isArray(falta) ? !falta.length : falta > 110, `todo item tem desenho próprio (${falta} símbolos)`, falta);
}
const medir = (raiz) => pg((sel) => {
  const R = document.querySelector(sel), pequenos = [], fora = [], baixos = [], ruins = [], cortados = [], B = [];
  const w = document.createTreeWalker(R, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const s = w.currentNode.textContent.trim(), e = w.currentNode.parentElement; if (!s || e.closest('svg')) continue;
    const r = document.createRange(); r.selectNodeContents(w.currentNode); const c = r.getBoundingClientRect(); if (!c.width) continue;
    if (parseFloat(getComputedStyle(e).fontSize) < 12) pequenos.push(s);
    if (c.left < 0 || c.right > innerWidth + 1 || c.top < 0 || c.bottom > innerHeight + 1) fora.push(s);
    const b = e.closest('button'); if (b) { const q = b.getBoundingClientRect(); if (c.left < q.left - 1 || c.right > q.right + 1 || c.bottom > q.bottom + 1.5 || c.top < q.top - 1.5) cortados.push(s); }
  }
  for (const e of R.querySelectorAll('button,.m-ficha,.m-texto,.m-efeitos,.m-nota,.m-corpo,.m-estados,.m-peso,h4,h2')) { const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0) B.push({ e, n: e.className || e.tagName, x1: r.left, y1: r.top, x2: r.right, y2: r.bottom }); }
  for (const b of B) { if (b.e.tagName === 'BUTTON' && (b.x2 - b.x1 < 43.5 || b.y2 - b.y1 < 43.5)) baixos.push(b.n + ' ' + Math.round(b.x2 - b.x1) + '×' + Math.round(b.y2 - b.y1)); if (b.x1 < -0.5 || b.y1 < -0.5 || b.x2 > innerWidth + 0.5 || b.y2 > innerHeight + 0.5) fora.push(b.n); }
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue; if (a.x1 < b.x2 - 0.6 && b.x1 < a.x2 - 0.6 && a.y1 < b.y2 - 0.6 && b.y1 < a.y2 - 0.6) ruins.push(a.n + ' × ' + b.n); }
  return { pequenos, fora, baixos: [...new Set(baixos)], ruins: ruins.slice(0, 6), cortados };
}, raiz);
const limpo = (m) => Object.values(m).every((l) => !l.length);
await T('teleportar', -640, 640);   // longe do saco que se largou
await pg(() => { const I = window.__PULSY_TEST__.inventario, S = window.__PULSY_TEST__.sobrevivencia; I.dar('kit-de-reparo-de-arma', 1); I.dar('prato-de-arroz-e-feijao', 1); S.ligar('sangramento'); S.ligar('fratura'); S.ligar('enjoo'); S.definir(38); });
for (const [l, a] of [[828, 411], [740, 360], [915, 412], [1280, 720]]) {
  await pagina.setViewportSize({ width: l, height: a }); await esperar(200);
  await abrirMochila();
  const r = {};
  for (const id of ['pistola', 'prato-de-arroz-e-feijao', 'atadura', 'kit-de-reparo-de-arma', 'mochila-escolar']) { conferir(await tocarItem(id) && (await moch()).sel === id, `${l}×${a}: ${id} escolhido`, await moch()); r[id] = await medir('.m-folha'); }
  await tocarItem('prego'); await tocar('[data-m="largar"]'); r.largar = await medir('.m-folha');
  await tocarItem('atadura'); await jogo.capturar(`mochila-${l}x${a}.png`);
  const ruins = Object.entries(r).filter(([, m]) => !limpo(m));
  conferir(!ruins.length, `${l}×${a}: mochila inteira, sem sobreposição, alvos de 44 px e texto de 12 px`, ruins);
  await fecharMochila();
  await porMoveis([[`tela:${l}`, 'porta-malas', 'saque-mercado', 'casa-do-sitio']]); await andar(0.4);
  await pg(() => { const S = window.__PULSY_TEST__.saque; S.contato(); S.agir(); }); await andar(3); await jogo.estado(['mochila'], 1500); await esperar(200);
  const q = await medir('.m-saque'); conferir(limpo(q) && (await moch()).modo === 'saque', `${l}×${a}: a lista do saque também`, q);
  await jogo.capturar(`saque-${l}x${a}.png`);
  await tocar('.m-saque .m-fechar'); await jogo.estado(['jogando'], 1500);
}
await pagina.setViewportSize({ width: 828, height: 411 }); await esperar(150);

// ── fome e sede ─────────────────────────────────────────────────────────────────────────────
console.log('\n[Meia hora]');
{
  await de('saque', 'falsos', null);
  const sem = await pg(() => { const S = window.__PULSY_TEST__.sobrevivencia; S.sarar(); S.definir(100, 100); S.barras(70, 35); const r = {}; for (let m = 1; m <= 30; m++) { S.passar(60, false, true); r[m] = S.estado(); } return { dez: r[10], fim: r[30] }; });
  console.log(`    sem saque: aos 10 min fome ${sem.dez.fome.toFixed(0)}, sede ${sem.dez.sede.toFixed(0)}, vida ${sem.dez.vida.toFixed(0)}; aos 30 min fome ${sem.fim.fome.toFixed(0)}, sede ${sem.fim.sede.toFixed(0)}, vida ${sem.fim.vida.toFixed(0)}`);
  conferir(sem.dez.vida > 95 && !sem.fim.morto && sem.fim.vida < 60, 'sem achar nada, os 10 primeiros minutos não ferem; em 30 a sede cobra, sem matar', sem.fim);
  const com = await pg((L) => {
    const S = window.__PULSY_TEST__.sobrevivencia, I = window.__PULSY_TEST__.inventario, Q = window.__PULSY_TEST__.saque, p = window.__aguaParada.teste.posicao();
    I.esvaziar(); S.sarar(); S.definir(100, 100); S.barras(70, 35);
    const F = L.map((m) => ({ id: m[0], tipo: m[1], categoria: m[2], predio: m[3], zona: 0, x: p[0], y: p[1], z: p[2] })); Q.falsos(F);
    S.passar(180, false, true);                        // chegar à casa e vasculhar tudo: 3 min
    const gasto = { fome: 70 - S.estado().fome, sede: 35 - S.estado().sede };
    F.forEach((f) => Q.conteudo(f).forEach((e) => I.dar(e[0], e[1])));
    let rende = { fome: 0, sede: 0 }, pior = 100;
    for (let m = 4; m <= 30; m++) {
      S.passar(60, false, true);
      for (let k = 0; k < 6; k++) { const v = S.estado(), P = I.pilhas(), a = v.sede < 60 && P.find((x) => x.id === 'agua-limpa' || x.id === 'agua-de-coco') || v.fome < 60 && P.find((x) => x.cat === 'comida' && x.id !== 'arroz-cru' && x.id !== 'mandioca'); if (!a || I.usar(a.id) !== 'feito') break; const w = S.estado(); rende.fome += Math.max(0, w.fome - v.fome); rende.sede += Math.max(0, w.sede - v.sede); }
      pior = Math.min(pior, S.estado().sede, S.estado().fome);
    }
    Q.falsos(null); return { gasto, rende, pior, fim: S.estado() };
  }, CASA);
  console.log(`    com a casa do sítio: chegar custa fome ${com.gasto.fome.toFixed(0)} e sede ${com.gasto.sede.toFixed(0)}; ela rende fome +${com.rende.fome.toFixed(0)} e sede +${com.rende.sede.toFixed(0)}; aos 30 min fome ${com.fim.fome.toFixed(0)}, sede ${com.fim.sede.toFixed(0)}, vida ${com.fim.vida.toFixed(0)}`);
  conferir(com.rende.fome > com.gasto.fome * 3 && com.rende.sede > com.gasto.sede * 3, 'uma casa rende bem mais do que custa chegar a ela', com);
  conferir(com.fim.vida > 90 && com.pior > 0, 'e segura a meia hora sem ferir', com.fim);
  const suja = await pg(() => { const S = window.__PULSY_TEST__.sobrevivencia, I = window.__PULSY_TEST__.inventario; S.sorte(0); S.barras(60, 20); S.definir(100); I.dar('agua-suja', 1); I.usar('agua-suja'); const v = S.estado(); S.passar(60, false, true); const w = S.estado(); S.sarar(); S.sorte(1); return { sede: v.sede, enjoo: v.est.enjoo, vida: w.vida }; });
  conferir(suja.sede > 40 && suja.enjoo > 0 && suja.vida < 98, 'água suja mata a sede e pode enjoar', suja);
}

// ── ferido ──────────────────────────────────────────────────────────────────────────────────
console.log('\n[Ferido]');
{
  await pg(() => { const S = window.__PULSY_TEST__.sobrevivencia, I = window.__PULSY_TEST__.inventario; I.esvaziar(); S.sarar(); S.definir(60, 100); S.barras(80, 80); S.ligar('sangramento'); }); await andar(0.4);
  let h = await pg(() => ({ b: document.querySelector('[data-acao="enfaixar"]').getBoundingClientRect().width, a: window.__PULSY_TEST__.hud.estado() }));
  conferir(h.b === 0 && (/atadura/.test(h.a.aviso) || h.a.fila > 0), 'sangrando sem atadura: o HUD diz o que procurar', h);
  await de('inventario', 'dar', 'atadura', 1); await andar(0.4);
  const alvo = await pg(() => { const e = document.querySelector('[data-acao="enfaixar"]'), r = e.getBoundingClientRect(); return [r.width, r.height, e.textContent.trim()]; });
  conferir(alvo[0] >= 44 && alvo[1] >= 44 && alvo[2] === 'Enfaixar', 'com atadura aparece o botão Enfaixar', alvo);
  await jogo.capturar('hud-sangrando.png');
  await tocar('[data-acao="enfaixar"]'); await andar(0.3);
  const v = await vida();
  conferir(v.est.sangramento === 0 && v.vida > 74 && await conta('atadura') === 0, 'um toque estanca e cura', v);
  // com Afogado por perto o curativo leva tempo, com o mundo andando
  await pg(() => { const S = window.__PULSY_TEST__.sobrevivencia, I = window.__PULSY_TEST__.inventario, p = window.__aguaParada.teste.posicao(); S.definir(60); I.dar('atadura', 1); window.__PULSY_TEST__.afogados.surgir('andarilho', 1, p[0] + 18, p[2]); I.usar('atadura'); }); await andar(0.5);
  const e = await inv();
  conferir(e.usando === 'atadura' && await conta('atadura') === 1 && (await vida()).vida < 62, 'com Afogado por perto, o curativo leva tempo', e.usando);
  await andar(4); conferir(await conta('atadura') === 0 && (await vida()).vida > 73, 'e faz efeito no fim');
  await pg(() => window.__PULSY_TEST__.afogados.limpar());
}

// ── chão, morte e mochila caída ─────────────────────────────────────────────────────────────
console.log('\n[Chão e morte]');
{
  await pg(() => { const I = window.__PULSY_TEST__.inventario, S = window.__PULSY_TEST__.sobrevivencia; I.esvaziar(); S.sarar(); S.definir(100, 100); S.barras(80, 80); [['madeira', 4], ['lata-de-milho', 3], ['municao-9mm', 20], ['chave-da-igreja', 1], ['capacete-de-obra', 1]].forEach((e) => I.dar(e[0], e[1])); I.vestir('capacete-de-obra'); window.__aguaParada.teste.teleportar(-640, 640); });
  await andar(0.6);
  await de('inventario', 'largar', 'madeira', 3); await andar(0.4);
  const c = await de('saque', 'contato');
  conferir(c && c.rotulo === 'Pegar' && await conta('madeira') === 1, 'o que se larga vira um saco que se pega de volta', c);
  const desenho = await pg(() => { const i = window.__aguaParada.info(); return [i.desenhos, i.triangulos]; });
  console.log(`    desenhos ${desenho[0]}, triângulos ${desenho[1]}`);
  await tocar('#toque .botao.x'); await andar(0.4);
  conferir(await conta('madeira') === 4, 'e volta inteiro para a mochila');
  const armas = await pg(() => window.__PULSY_TEST__.inventario.pilhas().filter((p) => p.cat === 'arma' && p.atalho >= 0).map((p) => p.id).join());
  await pg(() => { window.__PULSY_TEST__.sobrevivencia.ferir(999, 'queda'); window.__aguaParada.teste.avancar(1.6); });
  conferir(/mochila ficou onde/.test(await pg(() => document.getElementById('tela').textContent)), 'a tela da morte diz onde a mochila ficou');
  const naMorte = await pg((k) => JSON.parse(localStorage.getItem(k)).sistemas.inventario, PARTIDA);
  conferir(naMorte.c && naMorte.c.itens.some((e) => e[0] === 'municao-9mm' && e[1] === 20) && !naMorte.i.some((e) => e[0] === 'madeira'), 'o save já é gravado com a mochila no chão', naMorte);
  await esperar(600); await jogo.pagina.click('#tela li[data-i="0"]'); await jogo.estado(['aguardando'], 3000); await jogo.botao('a'); await jogo.estado(['jogando'], 2000);
  await pg(() => { const a = window.__PULSY_TEST__.afogados; a.ambiente(false); a.limpar(); }); await andar(0.7);
  let i = await inv();
  const depois = await pg(() => window.__PULSY_TEST__.inventario.pilhas().filter((p) => p.cat === 'arma' && p.atalho >= 0).map((p) => p.id).join());
  conferir(depois === armas && i.vestido.cabeca === 'capacete-de-obra' && i.n['chave-da-igreja'] === 1 && !i.n.madeira && await conta('municao-9mm') === 0, 'ficam as armas dos atalhos, a roupa e a chave; o resto caiu', { depois, i });
  conferir(await pg(() => document.getElementById('marca-mochila').classList.contains('visivel')), 'a bússola aponta a mochila caída');
  await T('teleportar', i.caida.x, i.caida.z + 1); await T('olharPara', 0, 0.1, 3); await andar(0.7);
  await jogo.capturar('mochila-caida.png');
  const oferta = await de('saque', 'contato');
  await tocar('#toque .botao.x'); await andar(0.4);
  i = await inv();
  conferir(oferta && oferta.rotulo === 'Minha mochila' && !i.caida && i.n.madeira === 4 && i.n['lata-de-milho'] === 3 && await conta('municao-9mm') === 20, 'chegando lá, um toque recupera tudo', { oferta, i });
}

// ── save ────────────────────────────────────────────────────────────────────────────────────
console.log('\n[Save]');
{
  const tam = await pg((k) => {
    const S = window.__PULSY_TEST__.saque, I = window.__PULSY_TEST__.inventario, p = window.__aguaParada.teste.posicao(), N = 1500, s0 = JSON.parse(localStorage.getItem(k));
    window.PulsyGame.saveSession(); const s = JSON.parse(localStorage.getItem(k)); const L = [];
    for (let i = 0; i < N; i++) L.push(S.chave('predio-' + (i >> 3) + ':armario:' + i));
    s.sistemas.saque.a = L.join('.'); s.sistemas.saque.r = {}; for (let i = 0; i < 60; i++) s.sistemas.saque.r[L[i]] = [['lata-de-feijao', 2], ['agua-limpa', 1], ['pano', 3], ['fita-adesiva', 1], ['despertador', 1]];
    s.sistemas.saque.s = []; for (let i = 0; i < 60; i++) s.sistemas.saque.s.push([p[0] + i * 3, p[1], p[2], 0, [['madeira', 10], ['prego', 40]]]);
    localStorage.setItem(k, JSON.stringify(s)); const ok = window.PulsyGame.resumeSession(); window.PulsyGame.saveSession();
    const q = localStorage.getItem(k); return { ok, bytes: q.length, abertos: S.estado().abertos, sobras: Object.keys(S.estado().sobras).length, sacos: S.estado().sacos.length, iguais: s0 ? Object.keys(s0.sistemas).length : 0 };
  }, PARTIDA);
  conferir(tam.ok && tam.bytes < 60000 && tam.abertos >= 1500 && tam.sobras <= 40 && tam.sacos <= 40, `1500 móveis abertos, sobras e sacos no teto: save de ${(tam.bytes / 1024).toFixed(1)} KB`, tam);
  const lixo = await pg((k) => { const s = JSON.parse(localStorage.getItem(k)); s.sistemas.inventario = { i: [['nao-existe', 3], ['madeira', 'x'], null, ['pano', 2]], r: { cabeca: 'pistola', pes: 5 }, c: { x: 'a' } }; s.sistemas.saque = { a: 7, r: [1], s: 'x', p: [null, 3] }; s.sistemas['objetivo-provisorio'] = 1; localStorage.setItem(k, JSON.stringify(s)); const ok = window.PulsyGame.resumeSession(); return { ok, i: window.__PULSY_TEST__.inventario.estado() }; }, PARTIDA);
  conferir(lixo.ok && lixo.i.n.pano === 2 && !lixo.i.caida && !lixo.i.vestido.cabeca, 'save estranho: aproveita o que dá e não quebra', lixo);
  await jogo.botao('a'); await jogo.estado(['jogando'], 2000);
  // achado solto pegado em parte: não volta cheio depois de recarregar
  const po = await pg(() => { const t = window.__aguaParada.teste, S = window.__PULSY_TEST__.saque; t.teleportar(-752.5, 700); t.avancar(0.7); const p = S.estado().pontos.map((x) => x.k); return p.length; });
  await pg(() => { const t = window.__aguaParada.teste, P = window.__PULSY_TEST__.saque.estado().pontos, o = P.sort((a, b) => Math.hypot(a.x + 752.5, a.z - 698.4) - Math.hypot(b.x + 752.5, b.z - 698.4))[0]; if (o) t.teleportar(o.x, o.z + 0.5); t.avancar(0.5); });
  const cp = await de('saque', 'contato'), a0 = await conta('biscoito');
  await tocar('#toque .botao.x'); await andar(0.3);
  await pg(() => { window.PulsyGame.saveSession(); window.PulsyGame.resumeSession(); }); await jogo.estado(['aguardando'], 2000); await jogo.botao('a'); await jogo.estado(['jogando'], 2000); await andar(0.8);
  const po2 = await pg(() => window.__PULSY_TEST__.saque.estado().pontos.length);
  conferir(cp && cp.rotulo === 'Pegar' && await conta('biscoito') === a0 + 1 && po2 === po - 1, 'o achado do comboio se pega uma vez só, mesmo recarregando', { cp, po, po2 });
}

// ── os objetivos do começo ──────────────────────────────────────────────────────────────────
console.log('\n[Objetivos]');
{
  await pg(() => window.PulsyGame.newSession()); await jogo.estado(['titulo'], 3000); await esperar(450); await jogo.botao('a'); await jogo.estado(['jogando'], 3000);
  await pg(() => { const a = window.__PULSY_TEST__.afogados; a.ambiente(false); a.limpar(); });
  const objetivo = () => pg(() => document.getElementById('objetivo-texto').textContent);
  const o = []; await andar(0.8); o.push(await objetivo());
  await pg((L) => window.__PULSY_TEST__.saque.falsos(L.map((m, i) => ({ id: m[0], tipo: m[1], categoria: m[2], predio: m[3], zona: 0, x: -700 + i * 9, y: 0, z: 524 }))), CASA);
  await T('teleportar', -700, 524); await andar(1.2); o.push(await objetivo());
  await porMoveis(CASA); await andar(0.4); await pg(() => { const S = window.__PULSY_TEST__.saque; S.contato(); S.agir(); }); await andar(2.6); await jogo.estado(['mochila'], 1500); await esperar(200);
  await tocar('.m-tudo'); await jogo.estado(['jogando'], 1500); await andar(1.2); o.push(await objetivo());
  await abrirMochila(); await tocar('.m-abas button', 1); await tocarItem('agua-limpa'); await tocar('.m-acoes button', 0); await fecharMochila(); await andar(1.2); o.push(await objetivo());
  await pg(() => window.__PULSY_TEST__.inventario.dar('martelo', 1)); await andar(1.2); o.push(await objetivo());
  await pg(() => { const B = window.__PULSY_TEST__.base; for (let x = 0; x < 3; x++) for (let z = 0; z < 2; z++) B.por('fundacao-de-madeira', 0, 5 + x, 4 + z, 0, 0); }); await andar(1.2); o.push(await objetivo());
  conferir(/casa do sítio/.test(o[0]) && /Vasculhe/.test(o[1]) && /coma e beba/.test(o[2]) && /ferramentas/.test(o[3]) && o[4] !== o[3] && o[5] !== o[4] && /cama/i.test(o[5]), 'sítio → vasculhar → comer e beber → ferramentas → abrigo → cama', o);
}

const erros = jogo.erros(), viol = await jogo.violacoes(), rede = jogo.rede();
conferir(!erros.length && !viol.length && !rede.length, 'nenhum erro no console, violação da CSP nem pedido de rede', { erros, viol, rede });
await jogo.fechar();
terminar('testar-saque');
