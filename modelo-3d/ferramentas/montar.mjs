#!/usr/bin/env node
/**
 * Monta um cartucho 3D de UM arquivo só a partir de um projeto em várias partes:
 *
 *     npm run montar                                   # → cartucho-modelo-3d.html
 *     npm run montar -- --saida ../jogos/meu-jogo/cartucho.html
 *     npm run montar -- --minificar                    # minifica também o código do jogo
 *     npm run montar -- --projeto ../jogos/meu-jogo/fonte --saida ../jogos/meu-jogo/cartucho.html
 *
 * O projeto tem:
 *   casca.html   a página: CSP do Console, estilos, HTML dos menus e os marcadores
 *                /*__CODIGO__*\/ (dentro de um <script>) e <!--__ATIVOS__-->
 *   src/NN-*.js  os módulos do jogo, em ordem de número, num escopo só (uma IIFE em modo estrito)
 *   ativos/      modelos .glb, imagens .webp/.png, sons .ogg/.mp3, dados .json/.bin/.txt
 *   three/nomes.mjs  (opcional) os nomes do three que o jogo usa; sem ele, vale o do kit
 *
 * O three entra minificado como `var THREE` (só os nomes de three/nomes.mjs, sem rede).
 * Cada ativo vira um <script type="application/octet-stream" data-ativo="..."> em base64, que o
 * navegador NÃO executa; o jogo lê com `Ativos.*` (src/05-ativos.js) só quando precisa.
 * Ativos que encolhem com gzip (GLB, JSON, dados) vão compactados e o jogo descompacta com
 * DecompressionStream, sem rede.
 *
 * Confere antes de gravar: nada proibido pelo Console no código (rede, eval/Function, import(),
 * WebAssembly, Worker, armazenamento fora do localStorage), sintaxe ES2019 (WebView 69+) e o teto
 * de 6 MB que o app aplica ao baixar (ConsoleLibrary.MAX_HTML_BYTES). Mostra o orçamento de bytes.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import * as acorn from 'acorn';
import { threeSemRede } from '../three/sem-rede.mjs';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const LIMITE = 6 * 1024 * 1024;        // o app recusa acima disso
const ALERTA = 4.5 * 1024 * 1024;      // perto do teto: sobra pouco para crescer
const IDEAL = 2 * 1024 * 1024;

const args = process.argv.slice(2);
const opcao = (nome) => { const i = args.indexOf(nome); return i >= 0 && args[i + 1] ? args[i + 1] : null; };
const PROJETO = path.resolve(opcao('--projeto') || KIT);
const SAIDA = path.resolve(opcao('--saida') || path.join(KIT, 'cartucho-modelo-3d.html'));
const MINIFICAR = args.includes('--minificar');

const MIME = {
  '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.ogg': 'audio/ogg', '.opus': 'audio/ogg', '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.json': 'application/json', '.txt': 'text/plain',
  '.bin': 'application/octet-stream',
};

const PROIBIDOS = [
  [/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|importScripts)\s*\(/, 'rede (bloqueada no Console e recusada pelo validador)'],
  [/\b(?:eval|Function)\s*\(/, 'execução dinâmica eval/Function (recusada pelo validador)'],
  [/\b(?:sessionStorage|indexedDB|openDatabase)\b/, 'armazenamento fora do localStorage'],
  [/\bimport\s*\(/, 'import() dinâmico (não há de onde importar no cartucho)'],
  [/\bWebAssembly\b/, 'WebAssembly (a CSP do Console não tem wasm-unsafe-eval)'],
  [/\bnew\s+(?:Shared)?Worker\s*\(/, 'Worker (a CSP do Console bloqueia workers de blob:)'],
  [/<\/script/i, '"</script" fecharia o <script> no meio do código'],
  [/(?:src|href)\s*=\s*["']https?:/i, 'referência a http(s)'],
];

function erro(msg) { console.error(`✗ ${msg}`); process.exit(1); }
const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
const mb = (n) => `${(n / 1048576).toFixed(2)} MB`;

// ── 1. o three mínimo, sem rede, como IIFE (var THREE) ────────────────────────────────────────
const pastaThree = path.join(KIT, 'node_modules', 'three');
if (!fs.existsSync(path.join(pastaThree, 'src', 'Three.js'))) erro('three não instalado: rode `npm install` na pasta modelo-3d');
const versaoThree = JSON.parse(fs.readFileSync(path.join(pastaThree, 'package.json'), 'utf8')).version;
if (!/^0\.186\./.test(versaoThree)) erro(`three ${versaoThree}: o kit está pinado no 0.186.x (r186), o mesmo medido no aparelho`);
// A lista de nomes do three é do PROJETO (cada jogo usa o que precisa); sem ela, a do kit.
const NOMES_THREE = fs.existsSync(path.join(PROJETO, 'three', 'nomes.mjs')) ? path.join(PROJETO, 'three', 'nomes.mjs') : path.join(KIT, 'three', 'nomes.mjs');
const t0 = performance.now();
const threeBuild = await esbuild.build({
  entryPoints: [NOMES_THREE], bundle: true, format: 'iife', globalName: 'THREE',
  minify: true, target: ['chrome69'], legalComments: 'none', charset: 'utf8', write: false, logLevel: 'warning',
  plugins: [threeSemRede(pastaThree)],
});
const three = `/*! three.js r186 (three@${versaoThree}) · MIT License · Copyright © 2010-2026 three.js authors */\n`
  + threeBuild.outputFiles[0].text.trim();

// ── 2. os módulos do jogo, em ordem de número ─────────────────────────────────────────────────
const pastaSrc = path.join(PROJETO, 'src');
if (!fs.existsSync(pastaSrc)) erro(`falta a pasta ${pastaSrc}`);
const modulos = fs.readdirSync(pastaSrc).filter((f) => /^\d\d-[\w-]+\.js$/.test(f)).sort();
if (!modulos.length) erro('nenhum módulo src/NN-nome.js');
const numeros = modulos.map((f) => f.slice(0, 2));
if (new Set(numeros).size !== numeros.length) erro(`dois módulos com o mesmo número: ${numeros.join(',')}`);
let codigoJogo = modulos.map((f) => `// ════ ${f} ════\n${fs.readFileSync(path.join(pastaSrc, f), 'utf8').replace(/\s+$/, '')}\n`).join('\n');
if (MINIFICAR) {
  // Só o jogo: a fonte legível fica no repositório (a curadoria recusa minificado sem fonte).
  // Embrulhado numa função CHAMADA: uma função só declarada não tem efeito e o minificador a apagaria.
  // Os nomes do jogo ficam no escopo dessa função; THREE continua visível (escopo de fora).
  codigoJogo = (await esbuild.transform(`(function(){${codigoJogo}\n})();`, { minify: true, target: 'chrome69', charset: 'utf8' })).code.trim();
  if (codigoJogo.length < 1000) erro('a minificação devolveu quase nada: confira o código');
}
const iife = `(function(){\n'use strict';\n${three}\n${codigoJogo}\n})();`;

// ── 3. conferências do código ─────────────────────────────────────────────────────────────────
for (const [re, motivo] of PROIBIDOS) {
  const m = iife.match(re);
  if (m) {
    const onde = iife.slice(0, m.index).split('\n').length;
    erro(`o código tem ${motivo}: "${m[0]}" (linha ${onde} do script montado)`);
  }
}
try {
  acorn.parse(iife, { ecmaVersion: 2019, sourceType: 'script' });
} catch (e) {
  erro(`sintaxe acima de ES2019 ou inválida (${e.message}). WebView antigo daria "cartucho travou"`);
}

// ── 4. os ativos ──────────────────────────────────────────────────────────────────────────────
const pastaAtivos = path.join(PROJETO, 'ativos');
const ativos = [];
function varrer(pasta) {
  if (!fs.existsSync(pasta)) return;
  if (fs.existsSync(path.join(pasta, '.so-no-pacote'))) return; // texturas grandes: só no cartucho em pacote (docs/09); o jogo tem de ter a reserva por código
  for (const nome of fs.readdirSync(pasta).sort()) {
    const arq = path.join(pasta, nome);
    if (fs.statSync(arq).isDirectory()) { varrer(arq); continue; }
    if (nome.startsWith('.') || /\.(?:md|blend\d?|txt\.orig)$/i.test(nome)) continue;
    const ext = path.extname(nome).toLowerCase();
    if (!MIME[ext]) erro(`ativo com extensão desconhecida: ${path.relative(pastaAtivos, arq)} (use ${Object.keys(MIME).join(' ')})`);
    if (ext === '.gltf') erro('use .glb (binário): o .gltf aponta para arquivos externos');
    const bruto = fs.readFileSync(arq);
    const gz = zlib.gzipSync(bruto, { level: 9 });
    const compactar = gz.length <= bruto.length * 0.92;
    const conteudo = compactar ? gz : bruto;
    const id = path.relative(pastaAtivos, arq).split(path.sep).join('/');
    if (!/^[\w./-]+$/.test(id)) erro(`nome de ativo só com letras, números, _ - . / (${id})`);
    ativos.push({ id, mime: MIME[ext], bruto: bruto.length, gz: compactar, b64: conteudo.toString('base64') });
  }
}
varrer(pastaAtivos);
const tagsAtivos = ativos.map((a) => `<script type="application/octet-stream" data-ativo="${a.id}" data-tipo="${a.mime}" data-gz="${a.gz ? 1 : 0}" data-bytes="${a.bruto}">${a.b64}</script>`).join('\n');

// ── 5. a casca ────────────────────────────────────────────────────────────────────────────────
const arqCasca = path.join(PROJETO, 'casca.html');
if (!fs.existsSync(arqCasca)) erro(`falta ${arqCasca}`);
let casca = fs.readFileSync(arqCasca, 'utf8').replace(/<!--(?!__ATIVOS__)[\s\S]*?-->\n?/g, '');
if (!/<meta http-equiv="Content-Security-Policy" content="default-src 'none';/.test(casca)) erro('a casca precisa da <meta> com a CSP do Console (veja casca.html do kit)');
for (const marca of ['/*__CODIGO__*/', '<!--__ATIVOS__-->']) {
  if (casca.split(marca).length !== 2) erro(`o marcador ${marca} precisa aparecer uma vez só na casca`);
}
const montado = casca.replace('<!--__ATIVOS__-->', () => tagsAtivos).replace('/*__CODIGO__*/', () => iife);

// ── 6. tamanho e orçamento ────────────────────────────────────────────────────────────────────
const bytes = Buffer.byteLength(montado);
const bThree = Buffer.byteLength(three);
const bJogo = Buffer.byteLength(codigoJogo);
const bAtivos = Buffer.byteLength(tagsAtivos);
const bCasca = bytes - bThree - bJogo - bAtivos;
console.log(`\nOrçamento do cartucho (teto do app: 6 MB; ideal: até 2 MB)`);
console.log(`  three r186 mínimo  ${kb(bThree).padStart(9)}`);
console.log(`  código do jogo     ${kb(bJogo).padStart(9)}  (${modulos.length} módulos${MINIFICAR ? ', minificado' : ''})`);
console.log(`  ativos (base64)    ${kb(bAtivos).padStart(9)}  (${ativos.length} arquivos)`);
for (const a of ativos) {
  console.log(`    · ${a.id.padEnd(34)} ${kb(a.bruto).padStart(8)} → ${kb(a.b64.length).padStart(8)}${a.gz ? '  gzip' : ''}`);
}
console.log(`  casca (HTML/CSS)   ${kb(bCasca).padStart(9)}`);
console.log(`  TOTAL              ${mb(bytes).padStart(9)}  = ${(bytes / LIMITE * 100).toFixed(0)}% do teto`);
if (bytes > LIMITE) erro(`o cartucho tem ${mb(bytes)} e passa do teto de 6 MB: o app não baixa. Veja docs/08-jogo-grande.md`);
if (bytes > ALERTA) console.log(`  ⚠ acima de ${mb(ALERTA)}: sobra pouco para atualizações. Veja docs/08-jogo-grande.md`);
else if (bytes > IDEAL) console.log('  aviso: acima de 2 MB o download e a 1ª abertura ficam mais lentos');

fs.mkdirSync(path.dirname(SAIDA), { recursive: true });
fs.writeFileSync(SAIDA, montado);
const ms = Math.round(performance.now() - t0);
console.log(`\n✓ ${path.relative(process.cwd(), SAIDA) || SAIDA} · sha256 ${createHash('sha256').update(montado).digest('hex').slice(0, 16)} · ${ms} ms\n`);
