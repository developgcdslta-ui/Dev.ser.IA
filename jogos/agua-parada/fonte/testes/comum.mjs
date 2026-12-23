/**
 * O que todo teste do Água Parada repete: achar o Chrome, abrir o cartucho nas condições do Console
 * (ponte simulada, rede barrada, pt-BR), começar a partida e conferir.
 *
 *     import { abrir, conferir, opcao, terminar } from './comum.mjs';
 *     const jogo = await abrir();            // { pagina, pg, erros, violacoes, comecar, estado, capturar, fechar }
 *     await jogo.comecar();                  // passa pelo título com Ⓐ
 *     const x = await jogo.pg(() => window.__aguaParada.teste.posicao());
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.resolve(AQUI, '../../../../modelo-3d');
const { chromium } = createRequire(path.join(KIT, 'package.json'))('playwright-core');
const ORIGEM = 'https://save-teste.pulsy.game/';

const args = process.argv.slice(2);
export const opcao = (nome) => { const i = args.indexOf(nome); return i >= 0 && args[i + 1] ? args[i + 1] : null; };
export const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

let falhas = 0, total = 0;
export function conferir(cond, msg, extra) {
  total++;
  if (cond) console.log(`  ✓ ${msg}`);
  else { falhas++; console.log(`  ✗ ${msg}${extra !== undefined ? ` → ${JSON.stringify(extra)}` : ''}`); }
  return !!cond;
}
export function terminar(nome) {
  console.log(falhas ? `\n✗ ${nome}: ${total - falhas}/${total} conferências\n` : `\n✓ ${nome}: ${total}/${total} conferências\n`);
  process.exit(falhas ? 1 : 0);
}

function acharChrome() {
  const candidatos = [process.env.CHROME, '/opt/pw-browsers/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
  const achado = candidatos.find((c) => fs.existsSync(c));
  if (!achado) { console.error('✗ Chrome não encontrado. Defina CHROME=/caminho/do/chrome'); process.exit(2); }
  return achado;
}

const PONTE = `
  window.__pulsyConsole = { version: 4, sessions: true, weaponDeck: true, screen: 'cabin', teste: true };
  window.__pulsyScreen = function (m) { return m === 'full' || m === 'cabin'; };
  window.__pulsyCross = function () { return 'padrao'; };
  window.__PULSY_TEST__ = {};
  window.__violacoes = [];
  document.addEventListener('securitypolicyviolation', function (e) { window.__violacoes.push(e.violatedDirective + ' ' + e.blockedURI); });
  window.__simTela = function (m) {
    window.__pulsyConsole.screen = m;
    if (window.PulsyGame && window.PulsyGame.onScreen) window.PulsyGame.onScreen(m);
    window.dispatchEvent(new Event('resize'));
  };
`;

/** Abre o cartucho (--cartucho <arquivo> ou o do jogo). `largura/altura`: 420×370 = cabine, 828×411 = tela cheia. */
export async function abrir({ largura = 420, altura = 370, escala = 1.75, prefs = null } = {}) {
  const arquivo = path.resolve(opcao('--cartucho') || path.join(AQUI, '../../cartucho.html'));
  const capturas = opcao('--capturas') ? path.resolve(opcao('--capturas')) : null;
  const html = fs.readFileSync(arquivo, 'utf8');
  console.log(`\nCartucho: ${arquivo} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);
  const navegador = await chromium.launch({
    executablePath: acharChrome(), headless: true,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
  });
  const contexto = await navegador.newContext({ viewport: { width: largura, height: altura }, deviceScaleFactor: escala, locale: 'pt-BR' });
  await contexto.route('**/*', (rota) => (rota.request().url() === ORIGEM
    ? rota.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html })
    : rota.abort()));
  const pagina = await contexto.newPage();
  const brutos = [];
  pagina.on('pageerror', (e) => brutos.push(String(e && e.message ? e.message : e)));
  pagina.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') brutos.push(m.text()); });
  await pagina.addInitScript(PONTE);
  if (prefs) await pagina.addInitScript((p) => { try { localStorage.setItem('agua-parada.prefs.v1', JSON.stringify(p)); } catch (e) { /* segue */ } }, prefs);
  await pagina.goto(ORIGEM, { waitUntil: 'load' });
  const pg = (codigo, arg) => pagina.evaluate(codigo, arg);
  async function estado(quais, ms = 60000) {
    const fim = Date.now() + ms;
    let ultimo = null;
    while (Date.now() < fim) {
      ultimo = await pg(() => (window.__aguaParada ? window.__aguaParada.estado() : 'sem-diagnostico')).catch(() => null);
      if (quais.includes(ultimo)) return ultimo;
      await esperar(120);
    }
    return ultimo;
  }
  async function botao(b, ms = 90) {
    await pg((x) => window.PulsyGame.onButton(x, true), b); await esperar(ms);
    await pg((x) => window.PulsyGame.onButton(x, false), b);
  }
  return {
    pagina, pg, estado, botao,
    erros: () => brutos.filter((e) => !/GPU stall|swiftshader|Automatic fallback to software|GroupMarkerNotSet/i.test(e)),
    violacoes: () => pg(() => window.__violacoes),
    async comecar() { await estado(['titulo', 'erro']); await esperar(450); await botao('a'); return (await estado(['jogando'], 6000)) === 'jogando'; },
    async telaCheia(sim = true) {
      await pagina.setViewportSize(sim ? { width: 828, height: 411 } : { width: 420, height: 370 });
      await pg((m) => window.__simTela(m), sim ? 'full' : 'cabin'); await esperar(200);
    },
    async capturar(nome) { if (!capturas) return null; fs.mkdirSync(capturas, { recursive: true }); const f = path.join(capturas, nome); await pagina.screenshot({ path: f }); return f; },
    fechar: () => navegador.close(),
  };
}
