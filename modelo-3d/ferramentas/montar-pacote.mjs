#!/usr/bin/env node
/**
 * Monta o MESMO projeto do montar.mjs como cartucho em PACOTE (docs/09-cartucho-em-pacote.md):
 *
 *     node ferramentas/montar-pacote.mjs --projeto ../jogos/meu-jogo/fonte --saida ../jogos/meu-jogo/pacote
 *     node ferramentas/montar-pacote.mjs ... --minificar
 *
 *   index.html        a casca, sem a <meta> de CSP (o app manda a dele) e sem script dentro
 *   motor/lista.js    o índice dos ativos
 *   motor/jogo.js     o three mínimo + os módulos src/NN-*.js, no mesmo escopo único
 *   <pasta>/...       cada pasta de ativos/, como está. Cada uma vira uma PARTE do download:
 *                     separe por lugar do jogo, e a atualização baixa só a que mudou
 *
 * O código do jogo não muda. Só src/05-ativos.js é trocado por pacote/05-ativos.js, que tem a mesma
 * interface e lê arquivos. Ativo solto na raiz de ativos/ não entra: ponha numa pasta.
 *
 * Ler arquivo é assíncrono. Módulo que precisa de um ativo NA HORA em que o código roda (e por isso o
 * lê direto da etiqueta script[data-ativo]) continua funcionando: o montador acha o nome do ativo no
 * módulo e põe a etiqueta em motor/lista.js. Use só para dado pequeno: ele abre junto com o jogo.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import * as acorn from 'acorn';
import { threeSemRede } from '../three/sem-rede.mjs';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opcao = (nome) => { const i = args.indexOf(nome); return i >= 0 && args[i + 1] ? args[i + 1] : null; };
function erro(msg) { console.error(`✗ ${msg}`); process.exit(1); }
const mb = (n) => `${(n / 1048576).toFixed(2)} MB`;

const PROJETO = path.resolve(opcao('--projeto') || KIT);
const SAIDA = path.resolve(opcao('--saida') || path.join(KIT, 'pacote-montado'));
const MARCA = '.gerado-por-montar-pacote';
const TIPOS = {
  '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.ktx2': 'image/ktx2', '.tex': 'application/octet-stream', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4',
  '.json': 'application/json', '.txt': 'text/plain', '.bin': 'application/octet-stream', '.wasm': 'application/wasm', '.woff2': 'font/woff2',
};

// Só apaga a pasta de saída se foi este montador que a fez: --saida errado não leva a fonte embora.
if (fs.existsSync(SAIDA) && fs.readdirSync(SAIDA).length && !fs.existsSync(path.join(SAIDA, MARCA))) erro(`${SAIDA} existe e não foi gerada por este montador: escolha outra pasta`);

// ── o three mínimo (o mesmo do cartucho de um HTML) ───────────────────────────────────────────
const pastaThree = path.join(KIT, 'node_modules', 'three');
if (!fs.existsSync(path.join(pastaThree, 'src', 'Three.js'))) erro('three não instalado: rode `npm install` na pasta modelo-3d');
const versaoThree = JSON.parse(fs.readFileSync(path.join(pastaThree, 'package.json'), 'utf8')).version;
if (!/^0\.186\./.test(versaoThree)) erro(`three ${versaoThree}: o kit está pinado no 0.186.x (r186)`);
const nomesDoProjeto = path.join(PROJETO, 'three', 'nomes.mjs');
const three = (await esbuild.build({
  entryPoints: [fs.existsSync(nomesDoProjeto) ? nomesDoProjeto : path.join(KIT, 'three', 'nomes.mjs')], bundle: true, format: 'iife', globalName: 'THREE',
  minify: true, target: ['chrome69'], legalComments: 'none', charset: 'utf8', write: false, logLevel: 'warning', plugins: [threeSemRede(pastaThree)],
})).outputFiles[0].text.trim();

// ── os módulos, em ordem de número, com a leitura de ativos do pacote ─────────────────────────
const pastaSrc = path.join(PROJETO, 'src');
const modulos = fs.existsSync(pastaSrc) ? fs.readdirSync(pastaSrc).filter((f) => /^\d\d-[\w-]+\.js$/.test(f)).sort() : [];
if (!modulos.length) erro(`nenhum módulo em ${pastaSrc}`);
if (!modulos.includes('05-ativos.js')) erro('falta src/05-ativos.js (é ele que o pacote troca)');
let jogo = modulos.map((f) => {
  const origem = f === '05-ativos.js' ? path.join(KIT, 'pacote', f) : path.join(pastaSrc, f);
  return `// ════ ${f} ════\n${fs.readFileSync(origem, 'utf8').replace(/\s+$/, '')}\n`;
}).join('\n');
// Ativos lidos na hora, fora de Ativos: sem isto o jogo abriria, mas sem esse dado.
const naHora = new Set();
for (const f of modulos.filter((m) => m !== '05-ativos.js')) {
  const fonte = fs.readFileSync(path.join(pastaSrc, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, '$1');
  if (!/data-ativo/.test(fonte)) continue;
  const nomes = [...fonte.matchAll(/['"]([\w.-]+(?:\/[\w.-]+)+\.\w+)['"]/g)].map((m) => m[1]).filter((n) => fs.existsSync(path.join(PROJETO, 'ativos', n)));
  if (!nomes.length) erro(`${f} lê script[data-ativo] direto, e não achei o nome do ativo no módulo: escreva o caminho inteiro ('dados/mapa.json') ou leia por Ativos`);
  nomes.forEach((n) => naHora.add(n));
}
if (args.includes('--minificar')) jogo = (await esbuild.transform(`(function(){${jogo}\n})();`, { minify: true, target: 'chrome69', charset: 'utf8' })).code.trim();
const codigo = `(function(){\n'use strict';\n/*! three.js r186 (three@${versaoThree}) · MIT License · Copyright © 2010-2026 three.js authors */\n${three}\n${jogo}\n})();\n`;
try { acorn.parse(codigo, { ecmaVersion: 2020, sourceType: 'script' }); } catch (e) { erro(`sintaxe inválida: ${e.message}`); }

// ── a casca ───────────────────────────────────────────────────────────────────────────────────
let casca = fs.readFileSync(path.join(PROJETO, 'casca.html'), 'utf8').replace(/<!--(?!__ATIVOS__)[\s\S]*?-->\n?/g, '');
const tira = (re, por, oque) => { if (!re.test(casca)) erro(`a casca não tem ${oque}`); casca = casca.replace(re, () => por); };
tira(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/, '', 'a <meta> de CSP');
tira(/<!--__ATIVOS__-->\n?/, '', 'o marcador <!--__ATIVOS__-->');
tira(/<script>\s*\/\*__CODIGO__\*\/\s*<\/script>/, '<script src="motor/lista.js"></script>\n<script src="motor/jogo.js"></script>', 'o <script>/*__CODIGO__*/</script>');

// ── grava ─────────────────────────────────────────────────────────────────────────────────────
fs.rmSync(SAIDA, { recursive: true, force: true });
fs.mkdirSync(path.join(SAIDA, 'motor'), { recursive: true });
fs.writeFileSync(path.join(SAIDA, MARCA), 'Pasta gerada: não edite. Veja modelo-3d/ferramentas/montar-pacote.mjs\n');
const indice = {}; let pesoAtivos = 0;
const raiz = path.join(PROJETO, 'ativos');
(function varrer(pasta) {
  if (!fs.existsSync(pasta)) return;
  for (const nome of fs.readdirSync(pasta).sort()) {
    const arq = path.join(pasta, nome);
    if (fs.statSync(arq).isDirectory()) { varrer(arq); continue; }
    if (nome.startsWith('.') || /\.(?:md|blend\d?|txt\.orig)$/i.test(nome)) continue;
    const id = path.relative(raiz, arq).split(path.sep).join('/');
    const tipo = TIPOS[path.extname(nome).toLowerCase()];
    if (!tipo) erro(`ativo com extensão desconhecida: ${id} (use ${Object.keys(TIPOS).join(' ')})`);
    if (!/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)+$/.test(id) || /^motor\//i.test(id)) erro(`ativo "${id}": numa pasta (que não seja motor/), só com letras sem acento, números, _ - .`);
    fs.mkdirSync(path.dirname(path.join(SAIDA, id)), { recursive: true });
    fs.copyFileSync(arq, path.join(SAIDA, id));
    const tamanho = fs.statSync(arq).size;
    indice[id] = { tipo, bytes: tamanho }; pesoAtivos += tamanho;
  }
})(raiz);
const etiquetas = [...naHora].map((n) => [n, fs.readFileSync(path.join(raiz, n)).toString('base64')]);
fs.writeFileSync(path.join(SAIDA, 'motor', 'lista.js'), `window.PULSY_ATIVOS = ${JSON.stringify(indice)};\n`
  + (etiquetas.length ? `// lidos na hora em que o código roda (o navegador não executa este tipo)\n${JSON.stringify(etiquetas)}.forEach(function (a) {\n  var s = document.createElement('script');\n  s.type = 'application/octet-stream'; s.setAttribute('data-ativo', a[0]); s.textContent = a[1];\n  document.head.appendChild(s);\n});\n` : ''));
fs.writeFileSync(path.join(SAIDA, 'motor', 'jogo.js'), codigo);
fs.writeFileSync(path.join(SAIDA, 'index.html'), casca);
const config = path.join(PROJETO, 'pacote.json');
if (fs.existsSync(config)) fs.copyFileSync(config, path.join(SAIDA, 'pacote.json'));
console.log(`\n✓ pacote em ${SAIDA}\n  motor  ${mb(Buffer.byteLength(codigo))} (${modulos.length} módulos)\n  ativos ${mb(pesoAtivos)} (${Object.keys(indice).length} arquivos)\n  confira: node ../ferramentas/pacote.mjs conferir ${path.relative(process.cwd(), SAIDA).split(path.sep).join('/')}`);
