#!/usr/bin/env node
/**
 * Os prédios de cidade (73-predios-urbanos.js): cada arquétipo e cada uso, de pé e andado por dentro.
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-predios.mjs [--so <arq|uso>] [--capturas <pasta>] [--cartucho <arquivo>]
 *
 * O jogo abre duas vezes: na primeira, procura terreno livre e plano no mapa de verdade; na segunda, põe ali um
 * prédio de cada (`__PULSY_TEST__.prediosExtras`). De cada um confere: medida, altura, triângulos, lado cego
 * (colados), recipientes e, com uma enchente que parte da rua pela mesma colisão de quem joga (raio 0,4 m,
 * degrau e rampa de verdade), que se chega a todo cômodo, a todo andar e a todo recipiente.
 */
import { readFileSync } from 'node:fs';
import { abrir, conferir, opcao, terminar } from './comum.mjs';

// o galpao-metal é um vão só, com mezanino e treliça: passa dos 3500 de uma vez, e aqui o teto dele é 4200
// arquétipo: [largura, fundo, andares, teto de triângulos fora / dentro de uma vez, mínimo de recipientes]
const ARQ = {
  'sobrado-loja': [8, 12, 2, 1800, 2500, 6], 'sobrado-colado': [8, 10, 2, 1800, 2500, 6], 'casa-colada': [8, 10, 1, 1800, 2500, 6], 'loja-colada': [8, 12, 1, 1800, 2500, 6],
  supermercado: [24, 16, 1, 4500, 3500, 12], rodoviaria: [24, 12, 1, 4500, 3500, 6], predio: [12, 12, 4, 4500, 3500, 16], hospital: [24, 16, 2, 4500, 3500, 20], publico: [20, 12, 2, 4500, 3500, 12],
  matriz: [24, 14, 1, 4500, 3500, 3], quartel: [16, 12, 1, 4500, 3500, 6], 'galpao-metal': [20, 16, 1, 4500, 4200, 12], 'galpao-usina': [20, 16, 1, 4500, 3500, 8], guarita: [4, 4, 1, 1800, 2500, 1],
};
const COLADOS = ['sobrado-loja', 'sobrado-colado', 'casa-colada', 'loja-colada'];
const so = opcao('--so', '');

let jogo = await abrir({ prefs: { som: false } });
conferir(await jogo.comecar(), 'começa a partida');
const { usos, livres: planos } = await jogo.pg(() => {
  const W = window.__PULSY_TEST__, t = window.__aguaParada.teste, L = [], P = W.predios.lista(), usos = {};
  for (const u in W.urbanos.usos) usos[u] = Object.keys(W.urbanos.usos[u].plantas || {});
  for (let z = -900; z <= 900 && L.length < 6000; z += 13) for (let x = -900; x <= 900 && L.length < 6000; x += 13) {
    let a = 1e9, b = -1e9, ruim = false;
    for (let i = -15; i <= 15 && !ruim; i += 5) for (let k = -15; k <= 15; k += 5) { const m = t.mundo(x + i, z + k); a = Math.min(a, m.altura); b = Math.max(b, m.altura); if (b - a > 0.9) { ruim = true; break; } }
    if (!ruim && P.every((p) => Math.abs(p.x - x) > 36 || Math.abs(p.z - z) > 36)) L.push([x, z]);
  }
  return { usos, livres: L };
});
// longe das cidades (também há prédio fechado lá), dos objetos do mapa e dos lotes
const mapa = JSON.parse(readFileSync(new URL('../ativos/dados/mapa.json', import.meta.url), 'utf8'));
const livres = planos.filter(([x, z]) => mapa.cascas.every((c) => Math.abs(c[0] - x) > 40 || Math.abs(c[1] - z) > 40) && mapa.objetos.every((o) => Math.hypot(o[1] - x, o[2] - z) > 24) && !(x > 40 && x < 690 && z > -200 && z < 430) && !(x > 420 && x < 850 && z > 480 && z < 890)).reduce((L, q) => (L.every((o) => Math.abs(o[0] - q[0]) > 36 || Math.abs(o[1] - q[1]) > 36) && L.push(q), L), []).slice(0, 60);
// o mesmo sorteio de Construcoes: o id decide a cena da moradia e quem mora em cima da loja
const espalhar = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h; };
const idDe = (n, arq, cena) => { for (let k = 0; ; k++) if (espalhar(`teste-${n}-${arq}-${k}`) % 4 === cena) return `teste-${n}-${arq}-${k}`; };
await jogo.fechar();

const casos = [];
for (const a in ARQ) if (!COLADOS.includes(a) || a.endsWith('colad' + (a === 'casa-colada' ? 'a' : 'o'))) for (let k = 0; k < (a === 'casa-colada' || a === 'sobrado-colado' ? 4 : 1); k++) casos.push([a, '', k]);
for (const u in usos) for (const a of usos[u]) for (const b of a === '*' ? ['sobrado-loja', 'loja-colada'] : [a]) casos.push([b, u, 0]);
const feitos = casos.filter((c) => !so || c[0] === so || c[1] === so);
conferir(livres.length >= Math.min(20, feitos.length), `há terreno livre para os prédios de teste (${livres.length} lotes, ${feitos.length} prédios)`);

const linhas = [];
for (let de = 0; de < feitos.length; de += livres.length) {
  const lote = feitos.slice(de, de + livres.length);
  const extras = lote.map((c, i) => [idDe(de + i, c[0], c[1] ? (de + i) % 4 : c[2]), c[0], livres[i][0], livres[i][1], i % 4, (i * 5) % 18, c[1]]);
  jogo = await abrir({ prefs: { som: false }, ponte: `window.__PULSY_TEST__.prediosExtras = ${JSON.stringify(extras)};` });
  await jogo.comecar();
  await jogo.pg(() => { const W = window.__PULSY_TEST__; W.afogados.ambiente(false); W.afogados.limpar(); window.requestAnimationFrame = () => 0; });
  for (const [i, e] of extras.entries()) {
    const r = await jogo.pg(andarPeloPredio, e), [larg, fundo, andares, tf, td, minimo] = ARQ[e[1]], nome = e[1] + (e[6] ? ' · ' + e[6] : lote[i][2] ? ' · cena ' + (lote[i][2] + 1) : '');
    linhas.push(`${nome.padEnd(34)} ${String(r.fora).padStart(5)} fora ${String(r.dentro).padStart(5)} dentro ${String(r.recipientes).padStart(3)} recip.  ${r.altura.toFixed(1)} m`);
    const falhas = [];
    if (Math.abs(r.larg - larg) > 0.01 || Math.abs(r.fundo - fundo) > 0.01) falhas.push(`mede ${r.larg} × ${r.fundo}, devia ser ${larg} × ${fundo}`);
    if (r.andares !== andares) falhas.push(`${r.andares} andares`);
    if (r.fora > tf) falhas.push(`${r.fora} triângulos por fora (teto ${tf})`);
    if (r.dentro > td) falhas.push(`${r.dentro} triângulos de interior de uma vez (teto ${td})`);
    if (r.recipientes < minimo) falhas.push(`${r.recipientes} recipientes (mínimo ${minimo})`);
    if (r.semCaminho.length) falhas.push('não se chega a: ' + r.semCaminho.join(', '));
    if (r.presos.length) falhas.push('recipiente fora de alcance: ' + r.presos.join(', '));
    if (r.portasTapadas.length) falhas.push('porta com móvel na frente: ' + r.portasTapadas.join(', '));
    if (COLADOS.includes(e[1]) && r.vaza > 0.015) falhas.push(`passa ${r.vaza.toFixed(3)} m da divisa`); // o reclame pintado na empena sai 1,2 cm
    if (COLADOS.includes(e[1]) && r.janelaNoLado) falhas.push('tem abertura no lado do vizinho');
    conferir(!falhas.length, nome + (falhas.length ? ` [${e.slice(0, 1)} em ${e.slice(2, 5)}]: ` + falhas.join('; ') : ''));
  }
  conferir(!jogo.erros().length, 'nenhum erro no console ' + jogo.erros().slice(0, 2).join(' | '));
  if (de + livres.length < feitos.length) await jogo.fechar();
}
console.log('\n' + linhas.join('\n'));
await jogo.fechar();
terminar('Prédios');

/** Roda dentro da página: abre as portas e enche o prédio a partir da rua. */
function andarPeloPredio(e) {
  const W = window.__PULSY_TEST__, t = window.__aguaParada.teste, C = W.colisao, A = W.urbanos.arquetipos[e[1]], p = W.predios.lista().find((q) => q.id === e[0]);
  t.teleportar(p.x, p.z); t.avancar(0.8); W.cenario.terminar(); t.avancar(0.3); W.cenario.terminar(); t.avancar(0.1); // na cidade o prédio só acorda na ronda seguinte
  W.predios.portas().forEach((q) => { if (q.id.startsWith(p.id + ':') && !q.aberta) W.predios.usar(q.id); });
  t.avancar(0.6);
  const y0 = W.predios.lista().find((q) => q.id === p.id).y, c = Math.cos(p.rumo), s = Math.sin(p.rumo), ox = (A.ox || 0) - p.hx, oz = (A.oz || 0) - p.hz;
  const mx = (x, z) => p.x + (ox + x) * c + (oz + z) * s, mz = (x, z) => p.z - (ox + x) * s + (oz + z) * c;
  const lx = (x, z) => (x - p.x) * c - (z - p.z) * s - ox, lz = (x, z) => (x - p.x) * s + (z - p.z) * c - oz;
  const nx = A.nx, nz = A.nz, alto = (A.pe || 1) * 3, vistos = new Map(), fila = [], D = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]], P = 0.25, F = 0.13;
  const chave = (x, y, z) => Math.round(x / F) + ',' + Math.round(z / F) + ',' + Math.round((y - y0) / 0.4);
  function entra(x, y, z) { const k = chave(lx(x, z), y, lz(x, z)); if (vistos.has(k)) return; vistos.set(k, [x, y, z]); fila.push([x, y, z]); }
  for (let k = 0; k <= 8; k++) { const u = -2.5 + (nx * 2 + 5) * k / 8, v = -(A.oz || 0) - 2.5; for (const w of [v, nz * 2 + 2.5]) entra(mx(u, w), C.pisoEm(mx(u, w), mz(u, w), y0 + 1), mz(u, w)); }
  const corpo = { x: 0, y: 0, z: 0, raio: 0.4, altura: 1.8 };
  while (fila.length && vistos.size < 250000) {
    const [x, y, z] = fila.shift();
    for (const [dx, dz] of D) {
      let cai = false; corpo.x = x; corpo.y = y; corpo.z = z;
      for (let meio = 0; meio < 3 && !cai; meio++) { C.mover(corpo, (dx * c + dz * s) * P / 3, (-dx * s + dz * c) * P / 3); const h = C.pisoEm(corpo.x, corpo.z, corpo.y + 0.42); cai = h < corpo.y - 0.6; corpo.y = h; } // queda não é caminho
      if (cai) continue;
      const u = lx(corpo.x, corpo.z), v = lz(corpo.x, corpo.z); if (u < -6 || v < -9 || u > nx * 2 + 4 || v > nz * 2 + 4) continue;
      entra(corpo.x, corpo.y, corpo.z);
    }
  }
  // cômodos: enchente pelas arestas abertas da planta
  const lugares = [...vistos.values()].map(([x, y, z]) => [lx(x, z), y - y0, lz(x, z)]), semCaminho = [], buracos = {};
  (A.escadas || []).forEach((l) => { const d = [[0, 1], [1, 0], [0, -1], [-1, 0]][l.d]; buracos[(l.de + 1) + ':' + l.i + ',' + l.j] = buracos[(l.de + 1) + ':' + (l.i + d[0]) + ',' + (l.j + d[1])] = 1; });
  A.plantas.forEach((pl, a) => {
    const visto = {}, X = (i, j) => pl[j * 2][i * 2 + 1], Z = (i, j) => pl[j * 2 + 1][i * 2];
    for (let j0 = 0; j0 < nz; j0++) for (let i0 = 0; i0 < nx; i0++) {
      if (visto[i0 + ',' + j0]) continue;
      const sala = [], f = [[i0, j0]]; visto[i0 + ',' + j0] = 1;
      while (f.length) { const [i, j] = f.pop(); sala.push([i, j]); [[i, j - 1, X(i, j)], [i, j + 1, X(i, j + 1)], [i - 1, j, Z(i, j)], [i + 1, j, Z(i + 1, j)]].forEach(([a2, b2, t2]) => { if (t2 === ' ' && a2 >= 0 && b2 >= 0 && a2 < nx && b2 < nz && !visto[a2 + ',' + b2]) { visto[a2 + ',' + b2] = 1; f.push([a2, b2]); } }); }
      const pisaveis = sala.filter((q) => !buracos[a + ':' + q]), chega = pisaveis.filter(([i, j]) => lugares.some((l) => Math.abs(l[1] - a * alto) < 0.35 && l[0] > i * 2 + 0.2 && l[0] < i * 2 + 1.8 && l[2] > j * 2 + 0.2 && l[2] < j * 2 + 1.8));
      if (pisaveis.length && chega.length / pisaveis.length < 0.5) semCaminho.push(`andar ${a}, cômodo de (${i0},${j0}): ${chega.length} de ${pisaveis.length} células`);
    }
  });
  if (e[1] === 'predio' && !lugares.some((l) => l[1] > 11.8 && l[0] < 4)) semCaminho.push('terraço');
  if (e[1] === 'matriz' && !lugares.some((l) => l[1] > 9.4)) semCaminho.push('sino');
  if (e[1] === 'galpao-metal' && !lugares.some((l) => l[1] > 2.9 && l[0] > 16.5 && l[2] < 4)) semCaminho.push('mezanino');
  if (e[1] === 'publico' && !lugares.some((l) => l[1] > 2.8 && l[2] < -0.45)) semCaminho.push('sacada');
  // porta: passa-se pelo meio do vão, dos dois lados
  const portasTapadas = [], dela = W.predios.portas().filter((q) => q.id.startsWith(p.id + ':'));
  dela.forEach((q) => { const u = lx(q.x, q.z), v = lz(q.x, q.z), y = q.y - y0; for (const sinal of [-0.55, 0.55]) { const ao = Math.abs(Math.sin(q.rumo - p.rumo)) > 0.5, au = u + (ao ? sinal : 0), av = v + (ao ? 0 : sinal); if (!lugares.some((l) => Math.abs(l[1] - y) < 0.9 && Math.hypot(l[0] - au, l[2] - av) < 0.36)) { portasTapadas.push(`andar ${Math.round(y / alto)} (${u.toFixed(1)}, ${v.toFixed(1)})`); break; } } });
  const recips = W.recipientes.lista().filter((q) => q.predio === p.id);
  const presos = recips.filter((q) => { const u = lx(q.x, q.z), v = lz(q.x, q.z); return !lugares.some((l) => Math.abs(l[1] - (q.y - y0)) < 1.0 && Math.hypot(l[0] - u, l[2] - v) < 1.35); }).map((q) => `${q.id.split(':').slice(1).join(':')} em (${lx(q.x, q.z).toFixed(1)}, ${lz(q.x, q.z).toFixed(1)}, y ${(q.y - y0).toFixed(1)})`);
  const d = W.construcoes(p.id), cx = W.urbanos.contorno(p.id);
  const janelaNoLado = A.plantas.some((pl) => { for (let j = 0; j < nz; j++) if (pl[j * 2 + 1][0] !== '#' || pl[j * 2 + 1][nx * 2] !== '#') return true; return false; });
  return { larg: p.hx * 2, fundo: p.hz * 2, andares: A.plantas.length, fora: Math.round(d.fora), dentro: d.dentro, recipientes: recips.length, semCaminho, presos, portasTapadas, janelaNoLado, vaza: Math.max(-cx[0], cx[3] - nx * 2), altura: cx[4] };
}
