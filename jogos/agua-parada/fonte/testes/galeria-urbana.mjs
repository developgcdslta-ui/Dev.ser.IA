// Galeria das formas de 77-malhas-urbanas.js (NÃO entra no jogo): uma folha por grupo, a versão de perto em cima
// e a de longe embaixo, e a tabela de medidas e triângulos.
//   node galeria-urbana.mjs [--saida pasta] [--giro graus] [--tabela] [id[:variação] ...]
// Sem ids fotografa tudo, seis por folha. Monta um projeto de rascunho dentro da pasta de saída.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), FONTE = path.join(AQUI, '..'), KIT = path.join(AQUI, '../../../../modelo-3d');
const args = process.argv.slice(2), op = (n, p) => { const i = args.indexOf(n); if (i < 0) return p; const v = args[i + 1]; args.splice(i, 2); return v; };
const saida = path.resolve(op('--saida', path.join(AQUI, 'capturas-urbana'))), giro = +op('--giro', 35), alto = +op('--alto', 0.38), porFolha = +op('--por', 6), nome = op('--nome', '');
const soTabela = args.includes('--tabela'); const pedidos = args.filter((a) => a !== '--tabela');
const { chromium } = await import(pathToFileURL(path.join(KIT, 'node_modules/playwright-core/index.mjs')).href);

const GALERIA = `var Galeria = (function () {
  var tela = document.getElementById('jogo'), render = new THREE.WebGLRenderer({ canvas: tela, antialias: true, preserveDrawingBuffer: true }), cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.05, 400), atual = null, cx = new THREE.Box3(), c = new THREE.Vector3(), t = new THREE.Vector3();
  render.toneMapping = THREE.ACESFilmicToneMapping; render.toneMappingExposure = 1.05; render.autoClear = false; cena.background = new THREE.Color(0x9fa9a6);
  var chao = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: 0x74736a })); chao.rotation.x = -Math.PI / 2; cena.add(chao, new THREE.HemisphereLight(0x9fb4c8, 0x4a4632, 3.0)); var sol = new THREE.DirectionalLight(0xffd9a0, 3.4); sol.position.set(-7, 6.2, 9); cena.add(sol);
  function medir(id, v) { var g = Malhas.objeto(id, v), l = Malhas.objetoLeve(id, v); g.computeBoundingBox(); g.boundingBox.getSize(t); return [id, v, +t.x.toFixed(2), +t.z.toFixed(2), +g.boundingBox.max.y.toFixed(2), Malhas.triangulos(g), l ? Malhas.triangulos(l) : 0]; }
  function folha(itens, giro, alto) { var L = innerWidth, A = innerHeight, n = itens.length, i, k; render.setSize(L, A, false); render.setScissorTest(true); render.clear();
    for (i = 0; i < n; i++) for (k = 0; k < 2; k++) { var g = k ? Malhas.objetoLeve(itens[i][0], itens[i][1]) : Malhas.objeto(itens[i][0], itens[i][1]); if (!g) continue; if (atual) cena.remove(atual); atual = new THREE.Mesh(g, Malhas.material('cenario')); cena.add(atual); if (!k) { cx.setFromObject(atual); cx.min.y = Math.max(0, cx.min.y); cx.getCenter(c); cx.getSize(t); }
      var w = Math.floor(L / n), h = Math.floor(A / 2), a = giro * Math.PI / 180, r = Math.max(Math.hypot(t.x, t.z) / (w / h), t.y * 1.1) * 0.42, d = r / Math.tan(0.262) + Math.hypot(t.x, t.z) * 0.3; cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.set(c.x + Math.sin(a) * d, Math.max(1.0, c.y + d * alto), c.z + Math.cos(a) * d); cam.lookAt(c); render.setViewport(i * w, k ? 0 : h, w, h); render.setScissor(i * w, k ? 0 : h, w, h); render.render(cena, cam); } }
  return { medir: medir, folha: folha, ids: function () { return (Array.isArray(Malhas.objetos) ? Malhas.objetos : Object.keys(Malhas.objetos)).filter(function (i) { return Malhas.objetoLeve(i, 0); }); }, variacoes: function (i) { return Malhas.variacoes(i); } };
})(); window.__g = Galeria;`;
const CASCA = '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data: blob:; media-src data: blob:; font-src data:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; connect-src \'none\'; frame-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'"><title>Galeria urbana</title><style>html,body{margin:0;overflow:hidden}#jogo{display:block;width:100vw;height:100vh}</style></head><body><canvas id="jogo"></canvas><!--__ATIVOS__--><script>/*__CODIGO__*/</script></body></html>';
const proj = path.join(saida, 'projeto'); fs.rmSync(proj, { recursive: true, force: true }); fs.mkdirSync(path.join(proj, 'src'), { recursive: true });
for (const f of fs.readdirSync(path.join(FONTE, 'src'))) if (/^\d+-malhas/.test(f)) fs.copyFileSync(path.join(FONTE, 'src', f), path.join(proj, 'src', f));
fs.writeFileSync(path.join(proj, 'src/00-base.js'), "var JOGO_ID = 'galeria-urbana'; function nada() { return {}; } var Construcoes = { movel: nada, arrumar: nada, uso: nada, registrar: nada, oficina: { arquetipo: nada } }, Sistemas = { registrar: nada, deixar: nada }, Eventos = { ouvir: nada, emitir: nada }, Palco = { aoDesenhar: nada, direcaoSol: { x: 0, y: 1, z: 0 } };\n"); fs.writeFileSync(path.join(proj, 'src/99-galeria.js'), GALERIA); fs.writeFileSync(path.join(proj, 'casca.html'), CASCA);
try { execFileSync('npm', ['run', 'montar', '--', '--projeto', proj, '--saida', path.join(saida, 'galeria.html')], { cwd: KIT, stdio: 'pipe' }); } catch (e) { console.log(String(e.stdout).slice(-1500), String(e.stderr).slice(-1500)); process.exit(1); }
const exe = ['/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', '/opt/pw-browsers/chromium'].find((f) => fs.existsSync(f));
const nav = await chromium.launch({ executablePath: exe, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
try {
  const pag = await nav.newPage({ viewport: { width: 1680, height: 900 } }); pag.on('pageerror', (e) => console.log('ERRO', e.stack.slice(0, 700)));
  await pag.goto(pathToFileURL(path.join(saida, 'galeria.html')).href); await pag.waitForFunction(() => !!window.__g, null, { timeout: 15000 });
  const ids = pedidos.length ? pedidos.map((p) => p.split(':')) : (await pag.evaluate(() => window.__g.ids())).map((i) => [i]), lista = [];
  for (const [i, v] of ids) { if (v !== undefined) lista.push([i, +v]); else { const n = await pag.evaluate((q) => window.__g.variacoes(q), i); for (let k = 0; k < n; k++) lista.push([i, k]); } }
  for (const [i, v] of lista) { const m = await pag.evaluate(([a, b]) => window.__g.medir(a, b), [i, v]); console.log(`${(m[0] + ':' + m[1]).padEnd(24)} ${m[2]} × ${m[3]} × ${m[4]} m   ${m[5]} / ${m[6]}${m[6] * 3 > m[5] + 6 ? '  LEVE>1/3' : ''}`); }
  if (!soTabela) for (let k = 0; k < lista.length; k += porFolha) { await pag.evaluate(([l, g, a]) => window.__g.folha(l, g, a), [lista.slice(k, k + porFolha), giro, alto]); await pag.screenshot({ path: path.join(saida, `${nome || 'folha'}-${String(k / porFolha + 1).padStart(2, '0')}.png`) }); }
} finally { await nav.close(); }
