#!/usr/bin/env node
/**
 * A Serra do Corisco (13-serra, 89-represa, 90-malhas-serra): por onde se anda, o que trava, a água da represa, a mina e o custo.
 * A história de lá é de testar-historia --parte 6 e 7.
 *
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-serra.mjs [--cartucho <arquivo>] [--parte 1|2|3|4]
 *     partes: 1 = chão, passagens, água e lacre; 2, 3 e 4 = custo no pior giro, na alta, na média e na baixa.
 */
import { abrir, conferir, opcao, terminar } from './comum.mjs';
const parte = Number(opcao('--parte') || 0), jogo = await abrir({ prefs: { som: false }, largura: 828, altura: 411 }), { pg } = jogo;
conferir(await jogo.comecar(), 'começa a partida');
await pg(() => {
  const W = window.W = window.__PULSY_TEST__, t = window.t = window.__aguaParada.teste; W.afogados.ambiente(false); W.afogados.limpar(); W.ataque.pausa(1e9); W.clima.fixar(11, 0); window.requestAnimationFrame = () => 0;
  window.irA = (x, z, y) => { t.teleportar(x, z, y); t.avancar(0.6); W.cenario.terminar(); t.avancar(0.3); };
  /** Há caminho a pé de A a B neste piso? Busca em grade de meio metro: [chegou, células visitadas]. */
  window.passa = (A, B, y) => { const V = new Set(), F = [[Math.round(A[0] * 2), Math.round(A[1] * 2)]], bx = Math.round(B[0] * 2), bz = Math.round(B[1] * 2); let n = 0;
    while (F.length && n++ < 20000) { const [x, z] = F.shift(); if (Math.abs(x - bx) < 2 && Math.abs(z - bz) < 2) return [true, n]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + a) + ',' + (z + b); if (V.has(k)) continue; V.add(k); const X = (x + a) / 2, Z = (z + b) / 2; if (Math.abs(W.colisao.pisoEm(X, Z, y + 0.3) - y) < 0.3 && W.colisao.livre(X, Z, 0.34, y)) F.push([x + a, z + b]); } } return [false, n]; };
  /** Um corpo de gente que segue os pontos em linha reta, com a colisão de quem joga: [onde parou, quantos pontos fez, maior degrau]. */
  window.anda = (P, y0) => { const c = { x: P[0][0], z: P[0][1], y: W.colisao.pisoEm(P[0][0], P[0][1], y0), raio: 0.32, altura: 1.7 }; let ant = c.y, pior = 0, k = 1, preso = 0;
    while (k < P.length && preso < 40) { const dx = P[k][0] - c.x, dz = P[k][1] - c.z, d = Math.hypot(dx, dz); if (d < 0.35) { k++; continue; } const x = c.x, z = c.z; W.colisao.mover(c, dx / d * 0.1, dz / d * 0.1); c.y = W.colisao.pisoEm(c.x, c.z, c.y + 0.42); pior = Math.max(pior, Math.abs(c.y - ant)); ant = c.y; preso = Math.hypot(c.x - x, c.z - z) < 0.03 ? preso + 1 : 0; }
    return { x: +c.x.toFixed(1), z: +c.z.toFixed(1), y: +c.y.toFixed(1), fez: k, de: P.length, degrau: +pior.toFixed(2) }; };
});

if (parte < 2) {
  console.log('\nA barragem');
  let r = await pg(() => { irA(-80, -880, 52.05); return [passa([-174, -880], [14, -880], 52.05), passa([-160, -880], [-80, -879], 52.05)]; });
  conferir(r.every((q) => q[0]), 'há caminho a pé por toda a crista, entre os carros e os sacos de areia', r);
  r = await pg(() => { const f = []; for (let x = -176; x <= 16; x += 4) for (const s of [-1, 1]) { if (s > 0 && x > -174 && x < -160) continue; // a chegada da escada
       const c = { x, z: -880, y: 52.05, raio: 0.32, altura: 1.7 }; for (let i = 0; i < 80; i++) W.colisao.mover(c, 0, s * 0.1); if (Math.abs(c.z + 880) > 4.6) f.push([x, s, +c.z.toFixed(1)]); } return f; });
  conferir(!r.length, 'a mureta e o guarda-corpo seguram dos dois lados', r.slice(0, 6));
  r = await pg(() => { irA(-140, -866); const s = anda([[-129, -863], [-128.6, -867.4], [-146, -867.4], [-163, -867.4], [-167, -868.4], [-167, -876.5]], 28); return s; });
  console.log('  · escada:', JSON.stringify(r));
  conferir(r.y > 51.5, 'a escada leva do pátio da casa de força à crista', r);
  r = await pg(() => { const a = W.represa.estado().descarga; W.represa.comporta(1, 1); t.avancar(0.5); const b = W.represa.estado().descarga; irA(-80, -930, 60); const M = window.__PULSY_TEST__.mundo || {}, cheio = t.mundo(-80, -930); W.represa.vazia(true); t.avancar(0.5); const seco = t.mundo(-80, -930), c = W.represa.estado().descarga; W.represa.vazia(false); W.represa.comporta(1, 0); W.represa.comporta(0, 0); W.represa.comporta(2, 0); t.avancar(0.3); return { a, b, c, cheio, seco, volta: W.represa.estado() }; });
  conferir(r.a === 0 && Math.abs(r.b - 1 / 3) < 0.02 && r.c === 0 && r.volta.aberta.every((v) => v === 0), 'cada comporta solta um terço da água; vazia, não sai mais nada', r);

  console.log('\nA mina');
  r = await pg(() => { irA(-620, -670); const R = { desce: anda([[-619.2, -640], [-619, -660], [-619, -690], [-619, -707], [-620, -711], [-617.6, -719]], 12) }; R.volta = anda([[-619, -707], [-619, -690], [-619, -660], [-619.2, -640]], 10); W.represa.lacrar(true); t.avancar(0.3); R.lacre = anda([[-619.2, -648], [-619, -660]], 12); W.represa.lacrar(false); t.avancar(0.2); R.abriu = anda([[-619.2, -648], [-619, -660]], 12); return R; });
  conferir(r.desce.fez === r.desce.de && r.desce.degrau < 0.3 && r.volta.fez === r.volta.de, 'desce-se a pé da boca até a fonte, e volta-se', r);
  conferir(r.lacre.z > -656 && r.abriu.fez === 2, 'lacrada, a boca não deixa passar', [r.lacre, r.abriu]);
  r = await pg(async () => { irA(-620, -716); for (let i = 0; i < 30; i++) { await new Promise((r) => setTimeout(r, 30)); t.avancar(1 / 30); } const a = W.clima.estado ? W.clima.estado() : {}; const L = Array.from(W.clima.listas().clima); return { breu: a.breu, luz: [L[19], L[27]] }; });
  conferir(r.luz[0] > 4 && r.luz[1] > 4, 'na câmara, duas luzes acesas mesmo de dia', r);

  console.log('\nOs prédios e os lugares');
  r = await pg(() => { const R = {}, L = { 'torre-de-radio': [-395, -526, 3], 'mineiro-3': [-565, -612, 1], 'mina-do-corisco': [-638, -645, 2], 'paiol-da-mina': [-601, -644, 1], captacao: [-275, -885, 2], 'casa-de-forca': [-122, -843, 1] }; for (const id in L) { irA(L[id][0], L[id][1]); R[id] = [W.predios.portas().filter((p) => p.id.indexOf(id + ':') === 0).length, L[id][2], W.recipientes.lista().filter((q) => q.predio === id).length]; } return R; });
  conferir(Object.values(r).every((q) => q[0] >= q[1]), 'todo prédio da serra tem porta', r); conferir(Object.values(r).every((q) => q[2] > 0), 'e tem o que vasculhar', r);
  // o paiol: o que se vasculha não mudou de lugar na lista (é a chave do save), e da porta se chega à mesa do Ivo e às prateleiras
  r = await pg(() => { irA(-601, -641.5); const y = W.colisao.pisoEm(-601, -641.5, t.mundo(-601, -641.5).altura + 0.5), L = W.recipientes.lista().filter((q) => q.predio === 'paiol-da-mina'); return { n: L.length, ids: L.map((q) => q.id), mesa: passa([-601, -641.5], [-601, -646], y), leste: passa([-601, -641.5], [-597.8, -643.2], y), oeste: passa([-601, -641.5], [-603.6, -642.6], y) }; });
  conferir(r.mesa[0] && r.leste[0] && r.oeste[0], 'no paiol se anda da porta até a mesa e os dois lados', r);
  r = await pg(() => __PULSY_TEST__.pecas()); conferir(r[0][2].cabelo <= 276 && Object.entries(r[1][2]).every((q) => q[1] <= 300) && Object.entries(r[2][2]).every((q) => q[1] <= 72), 'cabelos, capacetes e bonés cabem no lugar que têm', r);
  r = await pg(() => [[-174.5, -880], [-606, -628], [-380, -518], [-346, -366]].map(([x, z]) => { irA(x, z); const y = W.colisao.pisoEm(x, z, t.mundo(x, z).altura + 0.5); return [x, z, W.colisao.livre(x, z, 0.4, y), +(y - t.mundo(x, z).altura).toFixed(2)]; }));
  conferir(r.every((q) => q[2] && Math.abs(q[3]) < 0.5), 'os lugares em que se acorda estão livres', r);
}

const TETO = { alta: [60, 80000], media: [48, 55000], baixa: [36, 38000] }, LUGAR = { torre: [-384, -526], vila: [-520, -566], patio: [-620, -640], camara: [-619, -712], captacao: [-262, -880], forca: [-122, -826], 'sala-das-maquinas': [-122, -838], crista: [-100, -880, 52.05], canion: [-90, -800] }, estouro = [];
if (parte !== 1) console.log('\nCusto no pior giro');
for (const q in TETO) { if (parte === 1 || (parte && { alta: 2, media: 3, baixa: 4 }[q] !== parte)) continue; const l = [];
  for (const n in LUGAR) { const v = await pg(([x, z, y, q]) => { t.qualidade(q); irA(x, z, y === null ? undefined : y); t.avancar(1.5); W.cenario.terminar(); t.avancar(0.4); let c = 0, m = 0; for (let i = 0; i < 8; i++) { t.olharPara(i * Math.PI / 4, 0.05, 3); t.avancar(0.1); const d = t.quemDesenha(); let a = 0, b = 0; for (const k in d) { a += d[k][0]; b += d[k][1]; } c = Math.max(c, a); m = Math.max(m, b); } return [c, m]; }, [LUGAR[n][0], LUGAR[n][1], LUGAR[n][2] || null, q]);
    l.push(`${n} ${v[0]}/${(v[1] / 1000).toFixed(1)}`); if (v[0] > TETO[q][0] || v[1] > TETO[q][1]) estouro.push([q, n, ...v]); }
  console.log(`  · ${q} (chamadas/mil triângulos): ${l.join(' · ')}`); }
if (parte !== 1) conferir(!estouro.length, 'a serra cabe no teto de chamadas e triângulos', estouro);
const erros = jogo.erros(); conferir(!erros.length, 'sem erro', erros);
await jogo.fechar(); terminar('serra');
