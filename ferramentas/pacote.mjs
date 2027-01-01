#!/usr/bin/env node
/**
 * Cartucho em pacote (docs/09-cartucho-em-pacote.md), sem nenhuma dependência:
 *
 *     node ferramentas/pacote.mjs conferir <pasta>              as mesmas regras de quem publica na Loja
 *     node ferramentas/pacote.mjs servir <pasta> [--porta N]    joga no navegador, com a CSP do Console
 *
 * Abrir o index.html com dois cliques (file://) NÃO funciona: o navegador recusa ler os arquivos.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';

export const TETOS = { download: 120 * 1048576, aberto: 300 * 1048576, partes: 32, arquivos: 4000, html: 2 * 1048576 };
const EXTENSOES = new Set(['html', 'js', 'mjs', 'css', 'json', 'txt', 'wasm', 'glb', 'gltf', 'bin', 'ktx2', 'tex', 'webp', 'avif', 'png', 'jpg', 'jpeg', 'svg', 'ogg', 'mp3', 'm4a', 'woff2']);
const PRONTAS = new Set(['webp', 'avif', 'png', 'jpg', 'jpeg', 'ogg', 'mp3', 'm4a', 'woff2', 'ktx2']);
const TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', wasm: 'application/wasm', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', ogg: 'audio/ogg', mp3: 'audio/mpeg', woff2: 'font/woff2' };
const ext = (c) => path.extname(c).slice(1).toLowerCase();
export const tipoDe = (c) => TIPOS[ext(c)] || 'application/octet-stream';
const mb = (n) => `${(n / 1048576).toFixed(1)} MB`;

/** A política que o Console manda em TODAS as respostas do pacote. */
export const csp = (origem) => "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; "
  + `connect-src ${origem} blob: data:; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`;

/** Arquivos do pacote. Ficam de fora o pacote.json (configuração) e o que começa com ponto. */
export function listar(pasta, prefixo = '') {
  return fs.readdirSync(path.join(pasta, prefixo), { withFileTypes: true }).filter((i) => !i.name.startsWith('.') && !(prefixo === '' && i.name === 'pacote.json'))
    .flatMap((i) => (i.isDirectory() ? listar(pasta, prefixo + i.name + '/') : [prefixo + i.name])).sort();
}

export function conferir(pasta) {
  const problemas = [], avisos = [], partes = new Map(), vistos = new Set();
  const config = fs.existsSync(path.join(pasta, 'pacote.json')) ? JSON.parse(fs.readFileSync(path.join(pasta, 'pacote.json'), 'utf8')) : {};
  const entrada = config.entrada || 'index.html';
  const arquivos = listar(pasta);
  if (!arquivos.includes(entrada)) return { problemas: [`falta ${entrada}`], avisos, partes, aberto: 0, download: 0 };
  const html = fs.readFileSync(path.join(pasta, entrada), 'utf8');
  if (html.length > TETOS.html) problemas.push(`${entrada}: passa de 2 MB; ponha o conteúdo em arquivos`);
  if (/<script\b(?![^>]*\bsrc\s*=)[^>]*>\s*\S/i.test(html.replace(/<script\b[^>]*type\s*=\s*["']application\/json["'][^>]*>[\s\S]*?<\/script>/gi, ''))) problemas.push(`${entrada}: script dentro do HTML (bloqueado); use <script src="motor/jogo.js">`);
  if (/\son[a-z]+\s*=\s*["']/i.test(html)) problemas.push(`${entrada}: evento no HTML (onclick="…") é bloqueado; use addEventListener`);
  if (/(?:src|href)\s*=\s*["']\s*(?:https?:)?\/\//i.test(html)) problemas.push(`${entrada}: endereço da internet; o cartucho joga sem rede`);
  let codigo = html, aberto = 0;
  for (const c of arquivos) {
    const dados = fs.readFileSync(path.join(pasta, c));
    aberto += dados.length;
    if (!/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/.test(c) || c.length > 240 || c.startsWith('__pulsy/')) problemas.push(`${c}: nome com acento, espaço ou símbolo`);
    if (vistos.has(c.toLowerCase())) problemas.push(`${c}: outro arquivo tem o mesmo nome, só muda a caixa`);
    vistos.add(c.toLowerCase());
    if (!EXTENSOES.has(ext(c))) problemas.push(`${c}: tipo de arquivo não aceito`);
    const pasta1 = c.includes('/') ? c.split('/')[0] : '';
    const parte = !pasta1 || pasta1 === 'motor' ? 'base' : pasta1.toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(parte)) problemas.push(`pasta "${pasta1}": use só minúsculas, números e hífen`);
    const p = partes.get(parte) || { arquivos: 0, aberto: 0, download: 0 };
    p.arquivos++; p.aberto += dados.length; p.download += PRONTAS.has(ext(c)) ? dados.length : zlib.deflateRawSync(dados, { level: 9 }).length;
    partes.set(parte, p);
    if (!['js', 'mjs'].includes(ext(c))) continue;
    const js = dados.toString('utf8'); codigo += '\n' + js;
    if (/\b(?:eval|Function)\s*\(/.test(js)) problemas.push(`${c}: eval/Function (bloqueado)`);
    if (/\b(?:WebSocket|EventSource|RTCPeerConnection|XMLHttpRequest)\s*\(|\bsendBeacon\b/.test(js)) problemas.push(`${c}: usa rede; leia os arquivos do pacote com fetch("pasta/arquivo")`);
    if (/\b(?:fetch|import|importScripts|Worker)\s*\(\s*["'`]\s*(?:https?:)?\/\//.test(js)) problemas.push(`${c}: carrega da internet`);
    if (/\b(?:sessionStorage|indexedDB|serviceWorker)\b/.test(js)) problemas.push(`${c}: só o localStorage guarda progresso no Console`);
  }
  if (!/\bPulsyGame\b/.test(codigo)) problemas.push('falta o contrato window.PulsyGame');
  if (!/(?:touchstart|pointerdown|pointerup|["']click["'])/.test(codigo)) problemas.push('não possui controle por toque');
  if (!/\blocalStorage\b/.test(codigo)) avisos.push('não usa localStorage: o progresso não será salvo');
  if (!/webglcontextlost/.test(codigo) && /webgl2?["'`]/.test(codigo)) avisos.push('WebGL sem tratar webglcontextlost');
  const download = [...partes.values()].reduce((s, p) => s + p.download, 0);
  if (download > TETOS.download) problemas.push(`download de ${mb(download)} (até ${mb(TETOS.download)})`);
  else if (download > 60 * 1048576) avisos.push(`download de ${mb(download)}: o alvo é até 60 MB`);
  if (aberto > TETOS.aberto) problemas.push(`${mb(aberto)} no aparelho (até ${mb(TETOS.aberto)})`);
  if (partes.size > TETOS.partes) problemas.push(`${partes.size} pastas (até ${TETOS.partes} partes)`);
  if (arquivos.length > TETOS.arquivos) problemas.push(`${arquivos.length} arquivos (até ${TETOS.arquivos})`);
  return { problemas, avisos, partes, aberto, download };
}

export function servir(pasta, porta) {
  const permitidos = new Set(listar(pasta));
  const servidor = http.createServer((q, r) => {
    const origem = `http://${q.headers.host}`, c = decodeURIComponent(new URL(q.url, origem).pathname).slice(1) || 'index.html';
    const cab = { 'Content-Security-Policy': csp(origem), 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff' };
    if (!permitidos.has(c)) { r.writeHead(404, cab); return r.end(); } // como no aparelho: só o que está no pacote
    const f = path.join(pasta, c), total = fs.statSync(f).size, m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''), de = m ? +m[1] : 0;
    if (m && de < total) { r.writeHead(206, { ...cab, 'Content-Type': tipoDe(c), 'Content-Range': `bytes ${de}-${total - 1}/${total}`, 'Content-Length': total - de }); return fs.createReadStream(f, { start: de }).pipe(r); }
    r.writeHead(200, { ...cab, 'Content-Type': tipoDe(c), 'Content-Length': total }); fs.createReadStream(f).pipe(r);
  });
  return new Promise((ok) => servidor.listen(porta, '127.0.0.1', () => ok(servidor)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [acao, alvo] = process.argv.slice(2), pasta = alvo && path.resolve(alvo);
  if (!['conferir', 'servir'].includes(acao) || !pasta || !fs.existsSync(pasta)) { console.error('Uso: node ferramentas/pacote.mjs conferir|servir <pasta do pacote>'); process.exit(2); }
  const r = conferir(pasta);
  for (const [nome, p] of r.partes) console.log(`  ${nome.padEnd(20)} ${mb(p.download).padStart(9)} de download  ${String(p.arquivos).padStart(4)} arquivo(s)`);
  console.log(`  download ~${mb(r.download)} · no aparelho ${mb(r.aberto)}`);
  r.avisos.forEach((a) => console.log(`  ⚠ ${a}`)); r.problemas.forEach((a) => console.log(`  ✗ ${a}`));
  console.log(r.problemas.length ? `\n✗ ${r.problemas.length} problema(s)` : '\n✅ pacote dentro das regras');
  if (acao === 'conferir') process.exit(r.problemas.length ? 1 : 0);
  const i = process.argv.indexOf('--porta'), s = await servir(pasta, i > 0 ? +process.argv[i + 1] : 8123);
  console.log(`\nJogue em http://127.0.0.1:${s.address().port}  (Ctrl+C para parar)`);
}
