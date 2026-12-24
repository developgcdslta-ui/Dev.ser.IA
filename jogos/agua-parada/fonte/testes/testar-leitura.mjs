#!/usr/bin/env node
/**
 * Ler um papel e folhear o diário (75-leitura, 27-som-papel e o botão Diário da 74): plano 50 §4.8.
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-leitura.mjs [--capturas <pasta>] [--cartucho <arquivo>]
 *
 * Os 33 bilhetes passam por quatro telas: nada cortado, letra legível, alvo de 44 px, texto inteiro. O dedo é de verdade (CDP).
 * Nada aqui depende do módulo Historia: ele é de mentira quando existe só para o botão da mochila.
 */
import fs from 'node:fs';
import { abrir, conferir, esperar, terminar } from './comum.mjs';

const H = JSON.parse(fs.readFileSync(new URL('../ativos/dados/historia.json', import.meta.url), 'utf8'));
const BILHETES = H.bilhetes.map((b) => ({ n: b.n, papel: b.papel, titulo: b.titulo, lugar: b.lugar, texto: b.txt, assina: b.assina }));
const RADIOS = Object.values(H.radios).map((r) => ({ quem: r.quem, texto: r.txt }));
const TELAS = [[828, 411], [740, 360], [667, 375], [915, 412]];
const jogo = await abrir({ prefs: { som: false } });
const { pg, pagina } = jogo;
await jogo.entrar();
await pg(() => { window.requestAnimationFrame = function () { return 0; }; });       // o vale atrás fica parado, como no jogo
const cdp = await pagina.context().newCDPSession(pagina);
const dedo = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
async function tocarEm(x, y) { await dedo('touchStart', x, y); await esperar(40); await dedo('touchEnd'); await esperar(50); }
async function centro(sel, i = 0) { return pg(([s, k]) => { const e = document.querySelectorAll(s)[k]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, [sel, i]); }
async function tocar(sel, i = 0) { const c = await centro(sel, i); if (!c) return false; await tocarEm(c.x, c.y); return true; }
const ler = (d) => pg((x) => { window.__fins = 0; window.__PULSY_TEST__.leitura.abrir(Object.assign({ fim() { window.__fins++; } }, x)); }, d);
const folhear = (d) => pg((x) => { window.__finsD = 0; window.__PULSY_TEST__.diario.abrir(Object.assign({ fim() { window.__finsD++; } }, x)); }, d);
const L = () => pg(() => Object.assign(window.__PULSY_TEST__.leitura.estado(), { fins: window.__fins }));
const D = () => pg(() => Object.assign(window.__PULSY_TEST__.diario.estado(), { fins: window.__finsD }));
const botaoL = (b, v) => pg(([x, y]) => window.__PULSY_TEST__.leitura.botao(x, y), [b, v]), botaoD = (b) => pg((x) => window.__PULSY_TEST__.diario.botao(x, true), b);
const passou = () => esperar(300);                                                  // a trava de abertura

console.log('\n[Letras]');
for (let i = 0; i < 40 && !(await L()).letras; i++) await esperar(100);
const letras = await pg(() => ['AP Mao', 'AP Forma', 'AP Maquina'].map((f) => document.fonts.check(`20px "${f}"`, 'Água ção') && [...document.fonts].some((x) => x.family.replace(/"/g, '') === f && x.status === 'loaded')));
conferir(letras.every(Boolean), 'as três letras embutidas carregam sem rede', letras);

/** O que dá errado no papel ou no diário aberto agora: lista vazia = tudo certo. */
// Espera a folha assentar: medida no meio da subida, ela "sai da tela" (acontecia com a máquina ocupada).
const examinar = (raiz) => pg(async (id) => {
  await Promise.all(document.getElementById(id).getAnimations({ subtree: true }).map((a) => a.finished.catch(() => 0)));
  const W = innerWidth, A = innerHeight, erros = [], el = document.getElementById(id), papel = el.querySelector('.l-papel');
  const caixa = papel ? papel.getBoundingClientRect() : null, andar = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let menor = 999, corpo = 999;
  while (andar.nextNode()) {
    const n = andar.currentNode, pai = n.parentElement;
    if (!n.data.trim() || pai.closest('svg')) continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(), f = parseFloat(getComputedStyle(pai).fontSize);
    if (!b.width) continue;
    menor = Math.min(menor, f); if (pai.closest('.l-texto') && !pai.closest('.l-perg em')) corpo = Math.min(corpo, f);
    const rola = pai.closest('.d-rola'), dentro = papel && papel.contains(n);
    if (b.left < -0.5 || b.right > W + 0.5 || (!rola && (b.top < -0.5 || b.bottom > A + 0.5))) erros.push('fora da tela: ' + n.data.slice(0, 30));
    // a caixa da letra manuscrita é mais alta que a tinta: 6 px de folga
    if (dentro && (b.left < caixa.left + 4 || b.right > caixa.right - 4 || b.top < caixa.top - 6 || b.bottom > caixa.bottom + 6)) erros.push('fora do papel: ' + n.data.slice(0, 30));
  }
  if (papel) {
    const c = el.querySelector('.l-corpo'); if (c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1) erros.push(`o corpo passa da folha: ${c.scrollWidth}×${c.scrollHeight} em ${c.clientWidth}×${c.clientHeight}`);
    if (caixa.left < 0 || caixa.right > W || caixa.top < 0 || caixa.bottom > A) erros.push('o papel sai da tela');
    const lado = el.querySelector('.l-lado').getBoundingClientRect(); if (caixa.right > lado.left) erros.push('o papel cobre o Fechar');
    const f = el.querySelector('.l-ficha').getBoundingClientRect(), b = el.querySelector('.l-fechar').getBoundingClientRect(); if (f.top < b.bottom) erros.push('o título encosta no Fechar');
    const m = el.querySelector('.l-meio, .l-tabela'); if (m) { const t = el.querySelector('.l-texto').getBoundingClientRect(); m.querySelectorAll('i').forEach((i) => { if (i.getBoundingClientRect().right > t.left) erros.push('a página da esquerda invade a direita: ' + i.textContent); }); }
    const linhas = [...el.querySelectorAll('.l-topo, .l-titulo, .l-texto, .l-ass, .l-pe, .l-campos')].map((x) => [x.className, x.offsetTop, x.offsetTop + x.offsetHeight]);
    for (let i = 1; i < linhas.length; i++) if (linhas[i][1] < linhas[i - 1][2] - 8 && !el.querySelector('.t-crianca')) erros.push(`${linhas[i][0]} em cima de ${linhas[i - 1][0]}`);
  }
  if (menor < 12) erros.push('letra de ' + menor + ' px'); if (corpo < 18) erros.push('texto de ' + corpo + ' px');
  el.querySelectorAll('button').forEach((x) => { const w = x.offsetWidth, h = x.offsetHeight; if (w && (w < 44 || h < 44)) erros.push(`alvo de ${w}×${h}: ${x.textContent.slice(0, 20)}`); });
  return erros;
}, raiz);
const so = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

for (const [w, h] of TELAS) {
  console.log(`\n[${w} × ${h}]`);
  await pagina.setViewportSize({ width: w, height: h }); await pg(() => window.__simTela('full')); await esperar(150);
  const ruins = [], faltando = []; let pior = 0, maisLento = 0;
  for (const b of BILHETES) {
    await ler(b); await esperar(230);
    const e = await examinar('leitura'); if (e.length) ruins.push([b.n, ...e.slice(0, 3)]);
    const t = await pg(() => { const q = (s) => [...document.querySelectorAll('#leitura ' + s)].map((x) => x.textContent).join(' '); return { t: q('.l-corpo'), f: q('.l-ficha') }; });
    const escrito = so(t.t.replace(/sim ?não/g, ' ')); let resto = so(b.texto);
    if (![...b.texto.split(/[.:?] /)].every((p) => escrito.includes(so(p))) || !escrito.includes(so(b.assina || '')) || !so(t.f).includes(so(b.titulo + b.lugar)) || resto.length > escrito.length) faltando.push(b.n);
    const s = await L(); pior = pior ? Math.min(pior, s.f) : s.f; maisLento = Math.max(maisLento, s.ms);
    if (w === 828) await jogo.capturar(`papel-${String(b.n).padStart(2, '0')}.png`);
    await pg(() => window.__PULSY_TEST__.leitura.fechar());
  }
  conferir(!ruins.length, `os 33 papéis cabem inteiros, com letra legível (a menor: ${pior} px) e alvo de 44 px`, ruins);
  conferir(!faltando.length, 'texto, assinatura, título e lugar completos em todos', faltando);
  conferir(maisLento < 250, `abre rápido (pior: ${maisLento.toFixed(0)} ms neste processador)`, maisLento);

  const objetivos = H.capitulos[1].passos.map((p, i) => ({ txt: p.txt, feito: i < 3, atual: i === 3 }));
  const casos = { vazio: { capitulo: 1, titulo: H.capitulos[0].titulo, objetivos: [], bilhetes: BILHETES.map(() => null), radios: RADIOS.map(() => null) },
    meio: { capitulo: 2, titulo: H.capitulos[1].titulo, objetivos: objetivos.slice(0, 4), bilhetes: BILHETES.map((b, i) => (i % 3 ? null : b)), radios: RADIOS.map((r, i) => (i < 6 ? r : null)) },
    cheio: { capitulo: 3, titulo: H.capitulos[2].titulo, objetivos, bilhetes: BILHETES, radios: RADIOS }, nada: {} };
  for (const nome of Object.keys(casos)) {
    await folhear(casos[nome]); await esperar(230);
    const e = await examinar('diario'); if (w === 828 && nome !== 'nada') await jogo.capturar(`diario-${nome}.png`);
    await passou(); await tocar('.d-aba', 1); e.push(...await examinar('diario')); if (w === 828 && nome !== 'nada') await jogo.capturar(`diario-${nome}-radio.png`);
    const s = await D(); await pg(() => window.__PULSY_TEST__.diario.fechar());
    const C = casos[nome], n = [(C.bilhetes || []).filter(Boolean).length, (C.radios || []).filter(Boolean).length];
    conferir(!e.length && s.aba === 1 && s.achados.join() === n.join(), `diário ${nome}: nada cortado, ${n.join(' bilhetes e ')} falas`, { e: e.slice(0, 5), s });
  }
}

// ── abrir e fechar ──────────────────────────────────────────────────────────────────────────
console.log('\n[Fechar o papel]');
await pagina.setViewportSize({ width: 828, height: 411 }); await pg(() => window.__simTela('full')); await esperar(150);
{
  const b = BILHETES[5];
  await ler(b); await tocar('.l-fechar');
  conferir((await L()).aberta, 'o toque dado ao abrir não fecha sem querer');
  const cedo = await pg((d) => { const T = window.__PULSY_TEST__.leitura; T.fechar(); T.abrir(d); return [T.botao('a', true), T.botao('b', true), T.estado().aberta]; }, b);
  conferir(cedo.every(Boolean), 'nem o botão A apertado cedo demais', cedo);
  await ler(b); await passou(); await tocar('.l-papel');
  conferir((await L()).aberta, 'tocar no papel não fecha');
  await tocar('.l-fechar'); let s = await L();
  conferir(!s.aberta && s.fins === 1, 'tocar em Fechar fecha e chama fim() uma vez', s);
  await ler(b); await passou(); await tocarEm(755, 200); s = await L();
  conferir(!s.aberta && s.fins === 1, 'tocar fora do papel também', s);
  for (const x of ['a', 'b', 'x', 'start']) { await ler(b); await passou(); const r = [await botaoL('up', true), await botaoL(x, false), (await L()).aberta, await botaoL(x, true), await botaoL(x, true)]; s = await L(); conferir(r.join() === 'true,true,true,true,false' && !s.aberta && s.fins === 1, `botão ${x}: fecha ao apertar, uma vez só`, { r, s }); }
  await pg(() => { window.__vazou = 0; window.addEventListener('keydown', () => { window.__vazou++; }); });
  for (const x of ['Enter', 'Space', 'Escape', 'Backspace']) { await ler(b); await passou(); await pagina.keyboard.press(x); s = await L(); conferir(!s.aberta && s.fins === 1, `tecla ${x} fecha`, s); }
  conferir(await pg(() => window.__vazou) === 0 && await pg(() => window.__aguaParada.estado()) === 'titulo', 'e a tecla não chega ao jogo que está atrás');
  await ler(b); await ler(BILHETES[0]); await pg(() => window.__PULSY_TEST__.leitura.fechar()); await pg(() => window.__PULSY_TEST__.leitura.fechar());
  conferir((await L()).fins === 2, 'abrir um papel com outro aberto fecha o primeiro (e chama o fim() dele); fechar duas vezes não repete');
  await ler({ n: 77, papel: 'desconhecido', titulo: 'Novo', texto: 'Um papel que ninguém previu.' }); await esperar(230);
  conferir(!(await examinar('leitura')).length && (await L()).papel === 'caderno', 'papel de tipo desconhecido vira folha de caderno');
  await pagina.setViewportSize({ width: 667, height: 375 }); await esperar(200);
  conferir(!(await examinar('leitura')).length, 'girar ou mudar a tela com o papel aberto refaz a folha');
  await pagina.setViewportSize({ width: 828, height: 411 }); await pg(() => window.__PULSY_TEST__.leitura.fechar());
}

console.log('\n[Diário]');
{
  const d = { capitulo: 3, titulo: 'Santa Aurora', objetivos: H.capitulos[2].passos.map((p, i) => ({ txt: p.txt, feito: i < 2, atual: i === 2 })), bilhetes: BILHETES.map((b, i) => (i === 1 ? null : b)), radios: RADIOS.map((r, i) => (i > 9 ? null : r)) };
  await folhear(d); await passou();
  const m = await pg(() => [...document.querySelectorAll('.d-mini')].map((x) => x.className).join(' ')), f = await pg(() => document.querySelectorAll('.d-falta').length);
  conferir(['aviso', 'caderno', 'crianca', 'oficial', 'laudo', 'livro', 'parede'].every((p) => m.includes(p)) && f === 1, 'cada bilhete com a cara do seu papel; o que falta é só o lugar', f);
  // o dedo rola a lista sem abrir nada
  const c = await centro('.d-mini', 7); await dedo('touchStart', c.x, c.y); for (let i = 1; i <= 8; i++) { await dedo('touchMove', c.x, c.y - i * 22); await esperar(16); } await dedo('touchEnd'); await esperar(500);
  const r1 = (await D()).rola[0]; conferir(r1 > 60 && !(await L()).aberta, `arrastar rola a lista (${r1.toFixed(0)} px) e não abre papel`);
  const k = await pg(() => { const R = document.querySelector('.d-dir .d-rola').getBoundingClientRect(); return [...document.querySelectorAll('.d-mini')].findIndex((x) => { const b = x.getBoundingClientRect(); return b.top > R.top + 10 && b.bottom < R.bottom; }); });
  await tocar('.d-mini', k); let s = await L();
  conferir(s.aberta && s.n === d.bilhetes.filter(Boolean)[k].n, 'tocar numa miniatura abre aquele papel', { s, k });
  conferir(await pg(() => { const f = document.querySelector('.l-fechar').getBoundingClientRect(); return !!document.elementFromPoint(f.left + 9, f.top + 9).closest('#leitura'); }), 'a leitura fica por cima do diário');
  await passou(); await tocar('.l-fechar'); s = await D();
  conferir(!(await L()).aberta && s.aberto && Math.abs(s.rola[0] - r1) < 1 && s.fins === 0, 'fechar o papel volta ao diário no mesmo ponto', s);
  await passou(); await tocar('.d-aba', 1); await tocar('.d-fala', 2); s = await L();
  conferir(s.aberta && s.papel === 'radio' && so(await pg(() => document.querySelector('#leitura .l-texto').textContent)) === so(RADIOS[2].texto), 'a fala do rádio abre inteira', s);
  await passou(); conferir(await botaoD('b') === true && !(await L()).aberta && (await D()).aberto, 'B no diário com papel aberto fecha só o papel');
  await passou(); await tocar('.d-fechar'); s = await D();
  conferir(!s.aberto && s.fins === 1, 'Fechar fecha o diário e chama fim() uma vez', s);

  await folhear(d); await passou();
  const passos = []; for (const x of ['down', 'down', 'right', 'down', 'left', 'up']) { await botaoD(x); passos.push((await D()).foco); }
  conferir(passos.join() === '0,3,4,7,6,3', 'as direções andam pela grade', passos);
  for (let i = 0; i < 14; i++) await botaoD('down');
  conferir(await pg(() => { const R = document.querySelector('.d-dir .d-rola').getBoundingClientRect(), b = document.querySelector('.d-mini.foco').getBoundingClientRect(); return b.top >= R.top && b.bottom <= R.bottom + 1; }), 'e a lista acompanha o foco');
  const foco = (await D()).foco; await botaoD('a'); conferir((await L()).aberta, 'A lê'); await passou(); await pagina.keyboard.press('Escape');
  s = await D(); conferir(s.aberto && s.foco === foco && !(await L()).aberta, 'Esc volta ao mesmo bilhete', s);
  await botaoD('r'); conferir((await D()).aba === 1, 'R troca de aba'); await passou(); await botaoD('b'); s = await D();
  conferir(!s.aberto && s.fins === 1, 'B fecha o diário', s);
  await folhear(d); await botaoD('down'); await botaoD('a'); await passou(); await botaoD('a'); await pg(() => window.__PULSY_TEST__.diario.fechar());
  conferir(!(await L()).aberta && !(await D()).aberto && (await D()).fins === 1, 'fechar o diário por fora leva junto o papel aberto');
}

console.log('\n[Botão na mochila]');
{
  await jogo.comecar(); await pg(() => { const a = window.__PULSY_TEST__.afogados; a.ambiente(false); a.limpar(); });
  const temHistoria = await pg(() => !!(window.__PULSY_TEST__.mochila.diario && window.__PULSY_TEST__.mochila.diario()));
  await pg(() => { window.__PULSY_TEST__.mochila.pedir(null); window.__aguaParada.teste.avancar(0.05); }); await jogo.estado(['mochila'], 3000); await esperar(200);
  const b = await pg(() => { const x = document.querySelector('.m-diario'), f = document.querySelector('.m-folha .m-fechar'); return { ve: x.offsetWidth > 0, fechar: [f.offsetWidth, f.offsetHeight] }; });
  conferir(b.ve === temHistoria && b.fechar[1] >= 44, temHistoria ? 'com história, o botão Diário aparece' : 'sem Historia.abrirDiario, o botão Diário fica escondido', b);
  await pg(() => document.querySelector('.m-folha').classList.add('com-diario'));
  for (const [w, h] of TELAS) {
    await pagina.setViewportSize({ width: w, height: h }); await esperar(120);
    const m = await pg(() => { const a = document.querySelector('.m-diario'), f = document.querySelector('.m-folha .m-fechar'), n = document.querySelector('.m-abas').getBoundingClientRect(), A = a.getBoundingClientRect(), Q = f.getBoundingClientRect(); return { junto: A.left >= n.right && A.right <= Q.left && Q.right <= innerWidth, alvo: Math.min(A.width, A.height, Q.width, Q.height), cabe: a.scrollWidth <= a.clientWidth + 1 && f.scrollWidth <= f.clientWidth + 1 }; });
    conferir(m.junto && m.alvo >= 44 && m.cabe, `Diário e Fechar lado a lado em ${w} × ${h}`, m);
  }
  await jogo.capturar('mochila-diario.png');
}
conferir(!jogo.erros().length, 'nenhum erro no caminho', jogo.erros().slice(0, 5));
conferir(!(await jogo.violacoes()).length && !jogo.rede().length, 'nada foi à rede nem feriu a segurança do Console', await jogo.violacoes());
await jogo.fechar();
terminar('leitura e diário');
