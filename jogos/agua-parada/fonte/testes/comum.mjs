/**
 * O que todo teste do Água Parada repete: achar o Chrome, abrir o cartucho nas condições do Console
 * (ponte simulada, rede barrada, pt-BR), começar a partida e conferir.
 *
 *     import { abrir, conferir, opcao, terminar } from './comum.mjs';
 *     const jogo = await abrir();            // { pagina, pg, erros, violacoes, entrar, comecar, estado, capturar, fechar }
 *     await jogo.comecar();                  // toca na porta, vai para a tela cheia e começa um jogo novo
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
// O cartucho em pacote (--pacote <pasta>) é servido com a política e as regras do Console.
const { csp, listar, tipoDe } = await import('../../../../ferramentas/pacote.mjs');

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
  window.__pulsyScreen = function (m) { window.__ultimoPedidoDeTela = m; return m === 'full' || m === 'cabin'; };
  window.__pulsyCross = function () { return 'padrao'; };
  window.__PULSY_TEST__ = {};
  window.__violacoes = [];
  document.addEventListener('securitypolicyviolation', function (e) { window.__violacoes.push(e.violatedDirective + ' ' + e.blockedURI); });
  // Como no aparelho: "esconder os botões do jogo" vem LIGADO por padrão.
  document.addEventListener('DOMContentLoaded', function () {
    var s = document.createElement('style');
    s.textContent = '[data-pulsy-touch-controls]{display:none !important}';
    document.head.appendChild(s);
  });
  window.__simTela = function (m) {
    window.__pulsyConsole.screen = m;
    if (window.PulsyGame && window.PulsyGame.onScreen) window.PulsyGame.onScreen(m);
    window.dispatchEvent(new Event('resize'));
  };
`;

const SEM_PONTE = `
  window.__PULSY_TEST__ = {};
  window.__violacoes = [];
  document.addEventListener('securitypolicyviolation', function (e) { window.__violacoes.push(e.violatedDirective + ' ' + e.blockedURI); });
`;
export const CABINE = { width: 420, height: 370 };

/**
 * Abre o cartucho (--cartucho <arquivo> ou o do jogo) como o Console abre: na cabine, 420×370.
 * `--pacote <pasta>` abre o cartucho em pacote (modelo-3d/ferramentas/montar-pacote.mjs): os mesmos testes valem nos dois formatos.
 * `largura/altura` é a TELA CHEIA para onde `entrar()` e `comecar()` levam (828×411 = Galaxy S10).
 * `historia: true` começa pela história (mãos vazias, capítulo 1); sem isso, tudo vem liberado, com a pistola na mão.
 * `console: false` abre como um navegador comum, sem ponte. `ponte`: código a mais, antes do cartucho.
 */
export async function abrir({ largura = 828, altura = 411, escala = 1.75, prefs = null, console: noConsole = true, ponte = '', historia = false } = {}) {
  const arquivo = path.resolve(opcao('--cartucho') || path.join(AQUI, '../../cartucho.html'));
  const capturas = opcao('--capturas') ? path.resolve(opcao('--capturas')) : null;
  const pacote = opcao('--pacote') ? path.resolve(opcao('--pacote')) : null;
  const doPacote = new Set(pacote ? listar(pacote) : []);
  const html = fs.readFileSync(pacote ? path.join(pacote, 'index.html') : arquivo, 'utf8');
  console.log(pacote ? `\nPacote: ${pacote} (${doPacote.size} arquivos)` : `\nCartucho: ${arquivo} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);
  const navegador = await chromium.launch({
    executablePath: acharChrome(), headless: true,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
  });
  const contexto = await navegador.newContext({ viewport: noConsole ? CABINE : { width: largura, height: altura }, deviceScaleFactor: escala, locale: 'pt-BR' });
  const politica = pacote ? { 'content-security-policy': csp(ORIGEM.slice(0, -1)) } : {};
  const meu = (url) => url === ORIGEM || (!!pacote && url.startsWith(ORIGEM));
  await contexto.route('**/*', (rota) => {
    const url = rota.request().url();
    if (url === ORIGEM) return rota.fulfill({ status: 200, headers: { ...politica, 'content-type': 'text/html; charset=utf-8' }, body: html });
    if (!meu(url)) return rota.abort();
    const caminho = decodeURIComponent(new URL(url).pathname.slice(1));
    if (!doPacote.has(caminho)) return rota.fulfill({ status: 404, headers: politica, body: '' });
    return rota.fulfill({ status: 200, headers: { ...politica, 'content-type': tipoDe(caminho) }, body: fs.readFileSync(path.join(pacote, caminho)) });
  });
  const pagina = await contexto.newPage();
  const brutos = [], rede = [];
  pagina.on('request', (r) => { if (!meu(r.url()) && !/^(data|blob):/.test(r.url())) rede.push(r.url()); });
  pagina.on('pageerror', (e) => brutos.push(String(e && e.message ? e.message : e)));
  pagina.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') brutos.push(m.text()); });
  const semHistoria = historia ? '' : 'window.__PULSY_TEST__.semHistoria = true;\n';
  await pagina.addInitScript((noConsole ? PONTE : SEM_PONTE) + semHistoria + ponte);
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
    erros: () => brutos.filter((e) => !/GPU stall|GL Driver Message \(OpenGL, Performance|swiftshader|Automatic fallback to software|GroupMarkerNotSet/i.test(e)),
    violacoes: () => pg(() => window.__violacoes),
    rede: () => rede,
    /** Toca na porta e entrega a tela cheia, como o Console. Termina no título (ou em `espera`). */
    async entrar(espera = ['titulo']) {
      if (noConsole) {
        await estado(['porta', 'erro']);
        await esperar(120);
        await pagina.mouse.click(200, 200);
        await this.telaCheia(true);
      }
      const fim = await estado([...espera, 'erro']);
      if (fim === 'titulo' && !process.env.SEM_FILA) await pg(() => window.__aguaParada.teste.fila());   // como quem espera um pouco no título; SEM_FILA=1 é quem pula o título na hora
      return fim;
    },
    async comecar() { if ((await pg(() => window.__aguaParada.estado())) !== 'titulo') await this.entrar(); await esperar(450); await botao('a'); return (await estado(['jogando'], 8000)) === 'jogando'; },
    async telaCheia(sim = true) {
      await pagina.setViewportSize(sim ? { width: largura, height: altura } : CABINE);
      await pg((m) => window.__simTela(m), sim ? 'full' : 'cabin'); await esperar(200);
    },
    async capturar(nome) { if (!capturas) return null; fs.mkdirSync(capturas, { recursive: true }); const f = path.join(capturas, nome); await pagina.screenshot({ path: f }); return f; },
    fechar: () => navegador.close(),
  };
}
