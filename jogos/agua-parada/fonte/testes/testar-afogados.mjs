#!/usr/bin/env node
/**
 * Teste dos Afogados (62-afogados.js): abre o cartucho num Chrome sem janela, nas condições do
 * Console (ponte simulada, rede barrada), começa a partida e confere surgimento, perseguição,
 * ataque, barulho, queda e o teto de desenho com 40 ativos.
 *
 *     (a partir de modelo-3d/)  CHROME=/caminho/do/chrome node ../jogos/agua-parada/fonte/testes/testar-afogados.mjs
 *     opções: --cartucho <arquivo>   --capturas <pasta>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.resolve(AQUI, '../../../../modelo-3d');
const { chromium } = createRequire(path.join(KIT, 'package.json'))('playwright-core');

const args = process.argv.slice(2);
const opcao = (nome) => { const i = args.indexOf(nome); return i >= 0 && args[i + 1] ? args[i + 1] : null; };
const ARQUIVO = path.resolve(opcao('--cartucho') || path.join(AQUI, '../../cartucho.html'));
const CAPTURAS = opcao('--capturas') ? path.resolve(opcao('--capturas')) : null;
const ORIGEM = 'https://save-teste.pulsy.game/';

function acharChrome() {
  const candidatos = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
  const achado = candidatos.find((c) => fs.existsSync(c));
  if (!achado) { console.error('✗ Chrome não encontrado. Defina CHROME=/caminho/do/chrome'); process.exit(2); }
  return achado;
}

let falhas = 0;
function conferir(cond, msg, extra) {
  if (cond) console.log(`  ✓ ${msg}`);
  else { falhas++; console.log(`  ✗ ${msg}${extra !== undefined ? ` → ${JSON.stringify(extra)}` : ''}`); }
}
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const html = fs.readFileSync(ARQUIVO, 'utf8');
const navegador = await chromium.launch({
  executablePath: acharChrome(), headless: true,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});
const PONTE = `
  window.__pulsyConsole = { version: 4, sessions: true, weaponDeck: true, screen: 'cabin', teste: true };
  window.__pulsyScreen = function (m) { return m === 'full' || m === 'cabin'; };
  window.__pulsyCross = function () { return 'padrao'; };
  window.__PULSY_TEST__ = {};
  window.__violacoes = [];
  document.addEventListener('securitypolicyviolation', function (e) { window.__violacoes.push(e.violatedDirective + ' ' + e.blockedURI); });
`;

const contexto = await navegador.newContext({ viewport: { width: 420, height: 370 }, deviceScaleFactor: 1.75, locale: 'pt-BR' });
await contexto.route('**/*', (rota) => (rota.request().url() === ORIGEM
  ? rota.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html })
  : rota.abort()));
const pagina = await contexto.newPage();
const erros = [];
pagina.on('pageerror', (e) => erros.push(String(e && e.message ? e.message : e)));
pagina.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') erros.push(m.text()); });
await pagina.addInitScript(PONTE);
await pagina.goto(ORIGEM, { waitUntil: 'load' });
const errosDoJogo = () => erros.filter((e) => !/GPU stall|swiftshader|Automatic fallback to software|GroupMarkerNotSet/i.test(e));

const pg = (codigo, arg) => pagina.evaluate(codigo, arg);
async function esperarEstado(quais, ms = 60000) {
  const fim = Date.now() + ms;
  let ultimo = null;
  while (Date.now() < fim) {
    ultimo = await pg(() => (window.__aguaParada ? window.__aguaParada.estado() : 'sem-diagnostico')).catch(() => null);
    if (quais.includes(ultimo)) return ultimo;
    await esperar(150);
  }
  return ultimo;
}
async function capturar(nome) {
  if (!CAPTURAS) return;
  fs.mkdirSync(CAPTURAS, { recursive: true });
  await pagina.screenshot({ path: path.join(CAPTURAS, nome) });
}

console.log(`\nCartucho: ${ARQUIVO} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)\n[Afogados]`);
conferir(await esperarEstado(['titulo', 'erro']) === 'titulo', 'carregou e abriu o título');
await esperar(500);
await pg(() => window.PulsyGame.onButton('a', true)); await esperar(90); await pg(() => window.PulsyGame.onButton('a', false));
conferir(await esperarEstado(['jogando'], 4000) === 'jogando', 'Ⓐ começa a partida');
conferir(await pg(() => !!(window.__PULSY_TEST__.afogados) && window.__aguaParada.teste.sistemas().includes('afogados')), 'sistema "afogados" registrado, com gancho de teste');

// Tudo daqui em diante roda com o laço na mão (teste.avancar), sem o surgimento de ambiente.
await pg(() => { const a = window.__PULSY_TEST__.afogados; a.ambiente(false); a.limpar(); window.__danos = 0; window.__mortos = 0; });

// 1. surgem a 10–25 m, de pé no chão, 6 partes desenhadas
const surg = await pg(() => {
  const a = window.__PULSY_TEST__.afogados, t = window.__aguaParada.teste, p = t.posicao(), o = t.olhar();
  // à frente da câmera (a câmera olha para yaw; o corpo, para rumo)
  const fx = Math.sin(o.rumo), fz = Math.cos(o.rumo);
  let n = 0;
  for (let k = 0; k < 4; k++) n += a.surgir('andarilho', 2, p[0] + fx * (12 + k * 3) + fz * (k - 1.5) * 3, p[2] + fz * (12 + k * 3) - fx * (k - 1.5) * 3);
  t.avancar(0.1);
  const l = a.lista();
  return { n, lote: a.lote(), dist: l.map((e) => Math.hypot(e.x - p[0], e.z - p[2])), chao: l.every((e) => Math.abs(e.y - t.mundo(e.x, e.z).altura) < 0.01), info: window.__aguaParada.info() };
});
conferir(surg.n === 8 && surg.dist.every((d) => d >= 8 && d <= 27), 'surgem 8 Afogados entre 10 e 25 m do jogador', surg.dist.map((d) => +d.toFixed(1)));
conferir(surg.lote.partes === 6 && surg.lote.capacidade === 40 && surg.lote.visivel && surg.lote.ativos === 8 && surg.chao, 'lote de 40 com 6 partes desenhadas, pés no chão', surg.lote);
await capturar('afogados-surgidos.png');

// 2. jogador parado: eles chegam e o dano dispara
const chegada = await pg(() => {
  const a = window.__PULSY_TEST__.afogados, t = window.__aguaParada.teste, p = t.posicao();
  // o evento é observado pelo gancho de barulho? não: conta pelo estado "atacando" e pela distância
  let atacou = false, perto = 1e9, estados = {};
  a.barulho(p[0], p[2], 60); // chama os que nasceram de costas
  for (let k = 0; k < 40 && !atacou; k++) {
    t.avancar(0.5);
    const l = a.lista();
    for (const e of l) { perto = Math.min(perto, Math.hypot(e.x - p[0], e.z - p[2])); if (e.estado === 'atacando') atacou = true; }
  }
  t.avancar(1.0);
  for (const e of a.lista()) estados[e.estado] = (estados[e.estado] || 0) + 1;
  return { atacou, perto, estados, danos: window.__PULSY_TEST__.afogados.danos ? window.__PULSY_TEST__.afogados.danos() : -1 };
});
conferir(chegada.atacou && chegada.perto < 1.6, 'com o jogador parado, eles chegam e atacam', chegada);
conferir(chegada.danos > 0, `o evento dano-jogador dispara (${chegada.danos} golpes)`, chegada);
await capturar('afogados-atacando.png');

// 3. barulho longe faz um parado investigar
const barulho = await pg(() => {
  const a = window.__PULSY_TEST__.afogados, t = window.__aguaParada.teste, p = t.posicao(), o = t.olhar();
  a.limpar();
  // 40 m atrás do jogador: longe da visão (24 m)
  const x = p[0] - Math.sin(o.rumo) * 40, z = p[2] - Math.cos(o.rumo) * 40;
  let id = -1, antes = null;
  for (let k = 0; k < 12 && id < 0; k++) { a.limpar(); a.surgir('andarilho', 1, x, z); antes = a.lista()[0]; if (antes.estado === 'parado') id = antes.id; }
  const bx = antes.x - Math.sin(o.rumo) * 20, bz = antes.z - Math.cos(o.rumo) * 20;
  a.barulho(bx, bz, 8);   // fraco demais para chegar: não reage
  const surdo = a.lista()[0].estado;
  a.barulho(bx, bz, 40);
  const ouviu = a.lista()[0].estado;
  t.avancar(6);
  const depois = a.lista()[0];
  return { antes: antes.estado, surdo, ouviu, d0: Math.hypot(antes.x - bx, antes.z - bz), d1: Math.hypot(depois.x - bx, depois.z - bz), estado: depois.estado };
});
conferir(barulho.antes === 'parado' && barulho.surdo === 'parado' && barulho.ouviu === 'investigando' && barulho.d1 < barulho.d0 - 4, 'um barulho longe faz o Afogado parado ir investigar (e fora do raio não ouve)', barulho);

// 4. ferirEm até zerar: caído, afogado-morto, some
const queda = await pg(() => {
  const a = window.__PULSY_TEST__.afogados, t = window.__aguaParada.teste;
  const e = a.lista()[0];
  a.ferir(e.id, 25, 0, 1);
  const vivo = a.lista()[0];
  a.ferir(e.id, 25, 0, 1); a.ferir(e.id, 25, 0, 1);
  const caido = a.lista()[0];
  t.avancar(1);
  const aindaLa = a.lista().length;
  t.avancar(7);
  return { vida1: vivo.vida, estado: caido.estado, vida: caido.vida, aindaLa, depois: a.lista().length, mortos: a.mortos ? a.mortos() : -1 };
});
conferir(queda.vida1 === 35 && queda.estado === 'caido' && queda.vida === 0 && queda.aindaLa === 1 && queda.depois === 0, 'ferirEm tira vida; ao zerar cai e some depois de alguns segundos', queda);
conferir(queda.mortos === 1, 'o evento afogado-morto dispara uma vez', queda);

// 5. teto: 40 ativos, chamadas de desenho dentro do orçamento
const cheio = await pg(() => {
  const a = window.__PULSY_TEST__.afogados, t = window.__aguaParada.teste, p = t.posicao(), o = t.olhar();
  a.limpar();
  const fx = Math.sin(o.rumo), fz = Math.cos(o.rumo);
  let n = 0;
  for (let k = 0; k < 9; k++) n += a.surgir('andarilho', 5, p[0] + fx * (10 + (k % 3) * 5) + fz * (Math.floor(k / 3) - 1) * 6, p[2] + fz * (10 + (k % 3) * 5) - fx * (Math.floor(k / 3) - 1) * 6);
  t.avancar(1.5);
  const v = t.varrer();
  return { pedidos: n, ativos: a.lista().length, perto: a.perto(p[0], p[2], 60), varrer: v, info: window.__aguaParada.info() };
});
conferir(cheio.pedidos === 40 && cheio.ativos === 40 && cheio.perto === 40, 'o teto é 40: pedir 45 surge 40', { pedidos: cheio.pedidos, ativos: cheio.ativos, perto: cheio.perto });
conferir(cheio.varrer.desenhos <= 40, `com 40 ativos: ${cheio.varrer.desenhos} chamadas de desenho e ${cheio.varrer.triangulos} triângulos no pior giro (teto 40)`, cheio.varrer);
await capturar('afogados-40.png');

const fim = errosDoJogo();
conferir(fim.length === 0, 'nenhum erro nem aviso no console', fim.slice(0, 5));
conferir((await pg(() => window.__violacoes)).length === 0, 'nenhuma violação de CSP');

await navegador.close();
console.log(falhas ? `\n✗ ${falhas} falha(s)\n` : '\n✓ Afogados: tudo certo\n');
process.exit(falhas ? 1 : 0);
