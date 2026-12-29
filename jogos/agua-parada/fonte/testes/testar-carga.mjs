#!/usr/bin/env node
/**
 * Carga: a sombra de contato pintada nas malhas (32) dá o mesmo que a conta ingênua, e o que fica para depois do título
 * (Sistemas.deixar) vem em passos curtos. O tamanho do passo é contado em triângulos sombreados, não em tempo: o tempo muda de máquina.
 *
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-carga.mjs
 */
process.env.SEM_FILA = '1';
import { abrir, conferir, terminar } from './comum.mjs';

const jogo = await abrir({ largura: 828, altura: 411, escala: 1, prefs: { som: false } }), pg = jogo.pg;
await jogo.estado(['porta', 'titulo', 'erro']);

console.log('\n[Sombra de contato]');
const S = await pg(() => {
  const { ocluir, raios } = window.__PULSY_TEST__.sombra, R = []; for (let i = 0; i < raios.length; i += 3) R.push([raios[i], raios[i + 1], raios[i + 2]]);
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], um = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  // a definição, sem atalho nenhum: cada raio contra cada triângulo (Möller–Trumbore)
  function ingenua(p, n, alcance, forca, chao) {
    const nv = p.length / 3, P = [], N = [], G = new Map(), dono = [], F = [];
    for (let v = 0; v < nv; v++) { P.push([p[v * 3], p[v * 3 + 1], p[v * 3 + 2]]); N.push([n[v * 3], n[v * 3 + 1], n[v * 3 + 2]]); }
    for (let v = 0; v < nv; v++) { const t = v - v % 3, k = P[v].map((q) => Math.round(q * 1000) + 0) + '|' + N[v].map((q) => Math.round(q * 6) + 0), m = [0, 1, 2].map((i) => (P[t][i] + P[t + 1][i] + P[t + 2][i]) / 3); if (!G.has(k)) G.set(k, { v, m: [0, 0, 0], q: 0 }); const g = G.get(k); g.m = g.m.map((q, i) => q + m[i]); g.q++; dono.push(g); }
    for (const g of G.values()) {
      const o = P[g.v], nn = um(N[g.v]), d = sub(g.m.map((q) => q / g.q), o), dl = Math.hypot(...d) || 1, e = Math.min(dl * 0.25, alcance * 0.12), O = o.map((q, i) => q + d[i] / dl * e + nn[i] * alcance * 0.012);
      const u = Math.abs(nn[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], a = um(cruz(u, nn)), b = cruz(nn, a); let soma = 0;
      for (const r of R) {
        const D = [0, 1, 2].map((i) => a[i] * r[0] + b[i] * r[1] + nn[i] * r[2]); let perto = alcance;
        if (chao && D[1] < -0.01) perto = Math.min(perto, Math.max(0, O[1] / -D[1]));
        for (let t = 0; t < nv; t += 3) { const e1 = sub(P[t + 1], P[t]), e2 = sub(P[t + 2], P[t]), h = cruz(D, e2), det = dot(e1, h); if (Math.abs(det) < 1e-12) continue; const s = sub(O, P[t]), uu = dot(s, h) / det; if (uu < 0 || uu > 1) continue; const q = cruz(s, e1), vv = dot(D, q) / det; if (vv < 0 || uu + vv > 1) continue; const d2 = dot(e2, q) / det; if (d2 > 1e-5 && d2 < perto) perto = d2; }
        soma += 1 - perto / alcance;
      }
      g.f = 1 - forca * soma / R.length;
    }
    return dono.map((g) => g.f);
  }
  let semente = 7; const ac = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  function obra(caixas, grao, torto) {
    const p = [], n = [];
    for (let c = 0; c < caixas; c++) {
      const x = ac() * 1.6, y = ac() * 0.8 + 0.01, z = ac() * 1.6, l = [0.05 + ac() * 0.5, 0.05 + ac() * 0.5, 0.05 + ac() * 0.5], g = ac() * 3, cg = Math.cos(g), sg = Math.sin(g), gira = (v) => [v[0] * cg + v[2] * sg, v[1], -v[0] * sg + v[2] * cg];
      for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
        const u = (k + 1) % 3, w = (k + 2) % 3, Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const v = [0, 0, 0]; v[k] = s * l[k] / 2; v[u] = i * s * l[u] / 2; v[w] = j * l[w] / 2; if (torto && i > 0 && j > 0) v[k] += 0.04; return v; }), nn = [0, 0, 0]; nn[k] = s; const ng = gira(nn);
        for (const i of [0, 1, 2, 0, 2, 3]) { const v = gira(Q[i]); p.push(v[0] + x, v[1] + y, v[2] + z); n.push(ng[0] * grao, ng[1] * grao, ng[2] * grao); }
      }
    }
    return [p, n];
  }
  const saida = [];
  for (const [nome, caixas, grao, torto, alcance, chao] of [['poucas caixas', 4, 1, false, 0.4, true], ['muitas caixas', 34, 1, false, 0.42, false], ['alcance curto', 30, 1, false, 0.12, true], ['faces tortas', 20, 1, true, 0.5, false], ['normal já marcada com o material', 12, 2.5, false, 0.5, true]]) {
    const [p, n] = obra(caixas, grao, torto), F = ingenua(p, n, alcance, 0.6, chao), C = ocluir(p, n, new Float64Array(p.length).fill(1), alcance, 0.6, chao); let pior = 0, fora = 0, escuros = 0;
    F.forEach((f, i) => { const d = Math.abs(f - C[i * 3]); if (d > pior) pior = d; if (d > 1e-4) fora++; if (f < 0.9) escuros++; });
    saida.push({ nome, vertices: F.length, escuros, fora, pior: +pior.toFixed(6) });
  }
  return saida;
});
for (const s of S) conferir(s.fora <= s.vertices * 0.002 && s.escuros > 10, `${s.nome}: igual à conta ingênua (${s.vertices} vértices, ${s.escuros} na sombra)`, s);

console.log('\n[O que fica para depois do título]');
const f = await pg(async () => {
  const t = window.__aguaParada.teste, c = window.__PULSY_TEST__.sombra.conta, L = []; let falta = 1, n = 0;
  while (falta && n++ < 5000) { const v = c.vezes, q = c.triangulos; falta = t.umaDaFila(); L.push([c.triangulos - q, c.vezes - v]); if (n % 20 === 0) await new Promise((r) => setTimeout(r, 0)); }
  L.sort((a, b) => b[0] - a[0]); return { passos: L.length, falta, L: L.slice(0, 5), juntos: L.filter((q) => q[1] > 1 && q[0] > 1500).length };
});
conferir(f.falta === 0 && f.passos > 40, `a fila acaba (${f.passos} passos)`, f);
conferir(f.L[0][0] <= 2000, `nenhum passo sombreia mais de 2.000 triângulos (o maior: ${f.L[0][0]})`, f);
conferir(f.juntos === 0, 'nenhum passo junta duas formas pesadas', f);
const erros = jogo.erros();
conferir(!erros.length, 'nenhum erro no console', erros.slice(0, 5));
await jogo.fechar();
terminar('testar-carga');
