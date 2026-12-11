#!/usr/bin/env node
/**
 * Abre o cartucho num Chrome de verdade (sem janela), nas condições do Console, e joga pelo
 * contrato PulsyGame. Não substitui o teste no aparelho: o WebGL aqui é o SwiftShader (CPU),
 * então qps e temperatura NÃO valem; vale tudo o que quebra: CSP, rede, erro, sessão, controle.
 *
 *     npm run testar
 *     npm run testar -- --cartucho ../jogos/meu-jogo/cartucho.html --capturas ./capturas
 *     CHROME=/caminho/do/chrome npm run testar
 *
 * O que confere:
 *  - abre na origem própria (https://save-teste.pulsy.game/, como o Console), com a CSP da casca;
 *  - nenhuma requisição de rede, nenhuma violação de CSP, nenhum erro não tratado;
 *  - window.PulsyGame com os métodos do contrato e a ponte simulada (__pulsyConsole v4);
 *  - o 3D desenha de verdade (pixels variados no centro da tela);
 *  - no modelo-3d (window.__modelo3d.teste): começar, andar, pegar cristal, pausar, Salvar e sair,
 *    reabrir e Continuar (volta pausado), pausa do Console, vencer, recorde e Novo jogo.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opcao = (nome) => { const i = args.indexOf(nome); return i >= 0 && args[i + 1] ? args[i + 1] : null; };
const ARQUIVO = path.resolve(opcao('--cartucho') || path.join(KIT, 'cartucho-modelo-3d.html'));
const CAPTURAS = opcao('--capturas') ? path.resolve(opcao('--capturas')) : null;
const ORIGEM = 'https://save-teste.pulsy.game/';

function acharChrome() {
  const candidatos = [
    process.env.CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const achado = candidatos.find((c) => fs.existsSync(c));
  if (!achado) { console.error('✗ Chrome não encontrado. Defina CHROME=/caminho/do/chrome'); process.exit(2); }
  return achado;
}

let falhas = 0;
let passos = 0;
function conferir(cond, msg, extra) {
  passos++;
  if (cond) console.log(`  ✓ ${msg}`);
  else { falhas++; console.log(`  ✗ ${msg}${extra !== undefined ? ` → ${JSON.stringify(extra)}` : ''}`); }
}
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const html = fs.readFileSync(ARQUIVO, 'utf8');
const navegador = await chromium.launch({
  executablePath: acharChrome(), headless: true,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});

// A ponte simulada: o mínimo que o Console injeta antes do cartucho (o resto é dele, não do jogo).
const PONTE = `
  window.__pulsyConsole = { version: 4, sessions: true, weaponDeck: true, screen: 'cabin', teste: true };
  window.__pulsyScreen = function (m) { if (m !== 'full' && m !== 'cabin') return false; window.__ultimoPedidoDeTela = m; return true; };
  window.__pulsyCross = function () { return 'padrao'; };
  window.__PULSY_TEST__ = {};
  // Como no aparelho: "esconder os botões do jogo" vem LIGADO por padrão.
  document.addEventListener('DOMContentLoaded', function () {
    var s = document.createElement('style');
    s.textContent = '[data-pulsy-touch-controls]{display:none !important}';
    document.head.appendChild(s);
  });
  // O que a cabine faz depois de aplicar o modo (__pulsyScreenChanged na ponte real).
  window.__simTela = function (m) {
    window.__pulsyConsole.screen = m;
    if (window.PulsyGame && window.PulsyGame.onScreen) window.PulsyGame.onScreen(m);
    window.dispatchEvent(new CustomEvent('pulsy-screen', { detail: { mode: m } }));
    window.dispatchEvent(new Event('resize'));
  };
`;
const VIGIAS = `
  window.__violacoes = [];
  document.addEventListener('securitypolicyviolation', function (e) { window.__violacoes.push(e.violatedDirective + ' ' + e.blockedURI); });
`;

async function abrir(contexto, { console: noConsole }) {
  const pagina = await contexto.newPage();
  const erros = [];
  const rede = [];
  pagina.on('pageerror', (e) => erros.push(String(e && e.message ? e.message : e)));
  pagina.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  pagina.on('request', (r) => { if (r.url() !== ORIGEM && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) rede.push(r.url()); });
  await pagina.addInitScript(VIGIAS + (noConsole ? PONTE : 'window.__PULSY_TEST__ = {};'));
  await pagina.goto(ORIGEM, { waitUntil: 'load' });
  return { pagina, erros, rede };
}

async function esperarEstado(pagina, quais, ms = 60000) {
  const fim = Date.now() + ms;
  let ultimo = null;
  while (Date.now() < fim) {
    ultimo = await pagina.evaluate(() => (window.__modelo3d ? window.__modelo3d.estado() : 'sem-diagnostico')).catch(() => null);
    if (quais.includes(ultimo)) return ultimo;
    await esperar(150);
  }
  return ultimo;
}
const pg = (pagina, codigo, arg) => pagina.evaluate(codigo, arg);
const botao = async (pagina, b, segurar = 90) => {
  await pg(pagina, (x) => window.PulsyGame.onButton(x, true), b);
  await esperar(segurar);
  await pg(pagina, (x) => window.PulsyGame.onButton(x, false), b);
};
async function capturar(pagina, nome) {
  if (!CAPTURAS) return;
  fs.mkdirSync(CAPTURAS, { recursive: true });
  await pagina.screenshot({ path: path.join(CAPTURAS, nome) });
}

console.log(`\nCartucho: ${path.relative(process.cwd(), ARQUIVO)} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);

// ── 1. dentro do Console (cabine do S10: ~420×370 CSS, dpr 1,75) ─────────────────────────────
{
  console.log('\n[Console · cabine 420×370]');
  const contexto = await navegador.newContext({ viewport: { width: 420, height: 370 }, deviceScaleFactor: 1.75 });
  await contexto.route('**/*', (rota) => (rota.request().url() === ORIGEM
    ? rota.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html })
    : rota.abort()));
  const { pagina, erros, rede } = await abrir(contexto, { console: true });

  const contrato = await pg(pagina, () => {
    const g = window.PulsyGame || {};
    return ['onButton', 'onAxis', 'onPause', 'saveSession', 'resumeSession', 'newSession'].filter((m) => typeof g[m] !== 'function');
  });
  conferir(contrato.length === 0, 'window.PulsyGame com o contrato completo', contrato);

  const t0 = Date.now();
  const estado = await esperarEstado(pagina, ['titulo', 'erro']);
  conferir(estado === 'titulo', `carregou e abriu o título (${Date.now() - t0} ms no SwiftShader)`, estado);
  const temTeste = await pg(pagina, () => !!(window.__modelo3d && window.__modelo3d.teste));

  if (temTeste && estado === 'titulo') {
    await esperar(400); // a trava do título
    const amostra = await pg(pagina, () => window.__modelo3d.teste.amostrar());
    conferir(amostra && amostra.coresDistintas >= 12, 'o 3D desenha (cores variadas na tela)', amostra);
    await capturar(pagina, 'titulo-cabine.png');

    await botao(pagina, 'a');
    conferir(await esperarEstado(pagina, ['jogando'], 3000) === 'jogando', 'Ⓐ no título começa a partida');
    const antes = await pg(pagina, () => window.__modelo3d.teste.posicao());
    await pg(pagina, () => window.PulsyGame.onAxis(0, -1));
    await esperar(1500);
    await pg(pagina, () => window.PulsyGame.onAxis(0, 0));
    const depois = await pg(pagina, () => window.__modelo3d.teste.posicao());
    conferir(Math.hypot(depois[0] - antes[0], depois[2] - antes[2]) > 1, 'o analógico anda com o robô', { antes, depois });
    await capturar(pagina, 'jogando-cabine.png');

    await pg(pagina, () => window.__modelo3d.teste.irParaCristal(0));
    await esperar(600);
    conferir((await pg(pagina, () => window.__modelo3d.teste.partida())).pegos.length === 1, 'pegou o 1º cristal');

    await botao(pagina, 'start');
    conferir(await esperarEstado(pagina, ['pausa'], 2000) === 'pausa', '+ pausa');
    await botao(pagina, 'b');
    conferir(await esperarEstado(pagina, ['jogando'], 2000) === 'jogando', 'Ⓑ fecha a pausa (B nunca pausa)');
    await botao(pagina, 'b', 300);
    conferir(await pg(pagina, () => window.__modelo3d.estado()) === 'jogando', 'Ⓑ segurado no jogo não pausa');

    await pg(pagina, () => window.PulsyGame.onPause(true));
    conferir(await pg(pagina, () => window.__modelo3d.estado()) === 'aguardando', 'onPause(true) congela o jogo');
    await pg(pagina, () => window.PulsyGame.onPause(false));
    await esperar(300);
    conferir(await pg(pagina, () => window.__modelo3d.estado()) === 'aguardando', 'onPause(false) volta PAUSADO ("Ⓐ para seguir")');
    await capturar(pagina, 'seguir-cabine.png');
    await botao(pagina, 'a');
    conferir(await esperarEstado(pagina, ['jogando'], 2000) === 'jogando', 'Ⓐ segue');

    // Tela cheia (ponte v4): a cabine some e o jogo vira o controle. O Console esconde os botões do
    // jogo com !important (o padrão do aparelho); o jogo tem de trazê-los de volta só na tela cheia.
    const visivel = (seletor) => pg(pagina, (s) => getComputedStyle(document.querySelector(s)).display, seletor);
    conferir(await visivel('#toque') === 'none', 'na cabine, os botões de toque do jogo ficam escondidos');
    await pagina.setViewportSize({ width: 828, height: 411 });
    await pg(pagina, () => window.__simTela('full'));
    await esperar(250);
    const cheia = { toque: await visivel('#toque'), botaoCheia: await visivel('#cheia'), tela: (await pg(pagina, () => window.__modelo3d.info())).tela };
    conferir(cheia.toque === 'block' && cheia.botaoCheia === 'none' && cheia.tela === 'full', 'tela cheia: os botões de toque voltam e o ⛶ some', cheia);
    await capturar(pagina, 'jogando-tela-cheia.png');
    await pagina.click('#toque .botao.mais');
    conferir(await esperarEstado(pagina, ['pausa'], 2000) === 'pausa', 'tela cheia: o + de toque pausa');
    const itemSair = await pg(pagina, () => [...document.querySelectorAll('#tela li[data-i]')].findIndex((li) => /tela cheia/i.test(li.textContent)));
    conferir(itemSair >= 0, 'a pausa da tela cheia oferece "Sair da tela cheia"', itemSair);
    if (itemSair >= 0) await pagina.click(`#tela li[data-i="${itemSair}"]`);
    conferir((await pg(pagina, () => window.__ultimoPedidoDeTela)) === 'cabin', '"Sair da tela cheia" pede a cabine ao Console');
    await pagina.setViewportSize({ width: 420, height: 370 });
    await pg(pagina, () => window.__simTela('cabin'));
    await esperar(250);
    const volta = { toque: await visivel('#toque'), estado: await pg(pagina, () => window.__modelo3d.estado()), tela: (await pg(pagina, () => window.__modelo3d.info())).tela };
    conferir(volta.toque === 'none' && volta.estado === 'pausa' && volta.tela === 'cabin', 'de volta à cabine: botões escondidos e a pausa continua', volta);
    await botao(pagina, 'b');
    conferir(await esperarEstado(pagina, ['jogando'], 2000) === 'jogando', 'Ⓑ fecha a pausa na cabine');

    const sessao = await pg(pagina, () => window.PulsyGame.saveSession());
    conferir(sessao && sessao.exact === true && /1\/12/.test(sessao.summary), 'saveSession devolve ponto exato e resumo', sessao);
    const salvo = await pg(pagina, () => Object.keys(localStorage));
    conferir(salvo.some((k) => /partida/.test(k)) && salvo.some((k) => /prefs/.test(k)), 'partida e preferências em chaves separadas', salvo);

    // "Salvar e sair" → reabrir → "Continuar": o Console chama resumeSession logo depois de carregar.
    await pagina.reload({ waitUntil: 'load' });
    const retomou = await pg(pagina, () => window.PulsyGame.resumeSession());
    conferir(retomou === true, 'resumeSession() aceita mesmo antes de terminar de carregar');
    conferir(await esperarEstado(pagina, ['aguardando', 'erro']) === 'aguardando', 'Continuar volta pausado com "Ⓐ para seguir"');
    conferir((await pg(pagina, () => window.__modelo3d.teste.partida())).pegos.length === 1, 'o cristal pego continuou pego');
    await botao(pagina, 'a');
    await esperarEstado(pagina, ['jogando'], 2000);

    for (let i = 1; i < 12; i++) {
      await pg(pagina, (k) => window.__modelo3d.teste.irParaCristal(k), i);
      await esperar(250);
    }
    conferir(await esperarEstado(pagina, ['vencendo', 'fim'], 3000) !== null, 'os 12 cristais vencem a fase');
    conferir(await esperarEstado(pagina, ['fim'], 5000) === 'fim', 'tela de fim');
    await capturar(pagina, 'fim-cabine.png');
    const prefs = await pg(pagina, () => Object.keys(localStorage).filter((k) => /prefs/.test(k)).map((k) => JSON.parse(localStorage.getItem(k)))[0]);
    conferir(prefs && Number.isFinite(prefs.recorde), 'recorde gravado nas preferências', prefs);
    conferir(await pg(pagina, () => !Object.keys(localStorage).some((k) => /partida/.test(k))), 'a partida vencida sai do save');

    await pg(pagina, () => window.PulsyGame.newSession());
    const depoisNovo = await pg(pagina, () => Object.keys(localStorage));
    conferir(depoisNovo.some((k) => /prefs/.test(k)), 'newSession() mantém recorde e preferências', depoisNovo);

    const info = await pg(pagina, () => window.__modelo3d.info());
    console.log(`  · desenho: ${info.desenhos} chamadas, ${info.triangulos} triângulos, qualidade ${info.qualidade}, pr ${info.pr}`);
  }

  const violacoes = await pg(pagina, () => window.__violacoes || []);
  conferir(violacoes.length === 0, 'nenhuma violação da CSP do Console', violacoes);
  conferir(rede.length === 0, 'nenhuma requisição de rede', rede);
  conferir(erros.length === 0, 'nenhum erro no console do navegador', erros);
  await contexto.close();
}

// ── 2. no navegador comum (sem Console): toque e teclado ─────────────────────────────────────
{
  console.log('\n[Navegador · 800×450, sem Console]');
  const contexto = await navegador.newContext({ viewport: { width: 800, height: 450 }, deviceScaleFactor: 1 });
  await contexto.route('**/*', (rota) => (rota.request().url() === ORIGEM
    ? rota.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html })
    : rota.abort()));
  const { pagina, erros, rede } = await abrir(contexto, { console: false });
  const estado = await esperarEstado(pagina, ['titulo', 'erro']);
  conferir(estado === 'titulo', 'abriu o título fora do Console', estado);
  if (estado === 'titulo' && await pg(pagina, () => !!(window.__modelo3d && window.__modelo3d.teste))) {
    await esperar(400);
    await pagina.keyboard.press('Space');
    conferir(await esperarEstado(pagina, ['jogando'], 3000) === 'jogando', 'Espaço começa (teclado)');
    const toque = await pg(pagina, () => getComputedStyle(document.getElementById('toque')).display);
    conferir(toque !== 'none', 'controles de toque aparecem fora do Console', toque);
    await pagina.keyboard.down('KeyW'); await esperar(800); await pagina.keyboard.up('KeyW');
    await capturar(pagina, 'jogando-navegador.png');
    await pagina.keyboard.press('KeyP');
    conferir(await esperarEstado(pagina, ['pausa'], 2000) === 'pausa', 'P pausa (teclado)');
  }
  const violacoes = await pg(pagina, () => window.__violacoes || []);
  conferir(violacoes.length === 0, 'nenhuma violação da CSP', violacoes);
  conferir(rede.length === 0, 'nenhuma requisição de rede', rede);
  conferir(erros.length === 0, 'nenhum erro', erros);
  await contexto.close();
}

await navegador.close();
console.log(`\n${falhas ? '✗' : '✓'} ${passos - falhas}/${passos} conferências${CAPTURAS ? ` · capturas em ${CAPTURAS}` : ''}\n`);
process.exitCode = falhas ? 1 : 0;
