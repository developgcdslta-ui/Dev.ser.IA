#!/usr/bin/env node
/**
 * As animações das armas (14-jeito-das-armas.js, 56-armas.js), em 1ª e em 3ª pessoa: golpes que variam, recarga em que a peça
 * se mexe, gesto à toa que começa e para, mão esquerda na arma e braço sem estalo.
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-coreografia.mjs [--parte 1..3] [--cartucho <arquivo>]
 */
import { abrir, conferir, terminar } from './comum.mjs';
const PARTE = process.argv.indexOf('--parte'), parte = (n) => PARTE < 0 || Number(process.argv[PARTE + 1]) === n;
const jogo = await abrir({ largura: 640, altura: 320, escala: 1 }), { pg } = jogo;
await jogo.comecar();
await pg(() => {
  window.requestAnimationFrame = () => 1;
  const T = window.__PULSY_TEST__, t = window.__aguaParada.teste, G = window.PulsyGame;
  t.qualidade('baixa'); t.desligar('hud'); t.desligar('toque'); T.afogados.ambiente(false); T.afogados.limpar();
  const L = window.__lab = {
    T, t, G, A: T.armas, CORPO: ['facao', 'pe-de-cabra', 'bastao', 'machado'], LONGAS: ['escopeta', 'rifle-de-caca', 'fuzil', 'besta', 'arma-de-cano', 'submetralhadora'],
    passo(s) { for (let i = Math.max(1, Math.round(s * 30)); i > 0; i--) t.avancar(1 / 30); },
    zerar(id, cam) {
      G.onAxis(0, 0); ['a', 'b', 'x', 'y', 'l', 'r'].forEach((k) => G.onButton(k, false)); T.afogados.limpar(); T.sobrevivencia.definir(100, 100);
      t.teleportar(-760, 660); T.armas.dar('facao'); T.armas.dar(id); T.armas.darMunicao(id, 90); T.armas.equipar(id); T.armas.porPente(id, 6); t.olharPara(0, 0.03, cam || 1); L.passo(1); T.armas.zerarVez();
    },
    /** Quantos graus cada parte do corpo gira no pior quadro de 1/30 s, em `n` quadros. */
    girar(n, fazer) {
      const B = T.boneco(), eixos = () => B.lugares.map((m) => { const r = []; for (let c = 0; c < 3; c++) { const o = c * 4, q = Math.hypot(m[o], m[o + 1], m[o + 2]) || 1; r.push(m[o] / q, m[o + 1] / q, m[o + 2] / q); } return r; });
      let ant = eixos(), pior = 0, quem = '', quando = 0, longe = 0;
      for (let k = 0; k < n; k++) {
        if (fazer) fazer(k); t.avancar(1 / 30); const at = eixos(), e = T.armas.pega(); if (e.conduz > 0.99) longe = Math.max(longe, e.longe);
        at.forEach((p, i) => { let d = 0; for (let q = 0; q < 9; q++) d += p[q] * ant[i][q]; const g = Math.acos(Math.max(-1, Math.min(1, (d - 1) / 2))) * 57.2958; if (g > pior && !String(B.ordem[i]).startsWith('canela')) { pior = g; quem = String(B.ordem[i]); quando = k; } });
        ant = at;
      }
      return { pior: +pior.toFixed(1), quem, quando, longe: +(longe * 100).toFixed(1) };
    },
  };
});

if (parte(1)) {
  console.log('\n[Golpes, em 1ª pessoa]');
  const g = await pg(() => {
    const L = window.__lab, r = {};
    for (const id of L.CORPO.concat('maos')) {
      if (id === 'maos') { L.zerar('pe-de-cabra'); for (let i = 0; i < 4; i++) L.A.porAtalho(i, null); L.passo(0.6); L.A.zerarVez(); } else L.zerar(id);
      const o = r[id] = { arma: L.A.estado().id, quais: [], arcos: [], rastro: 0, sobra: false };
      for (let k = 0; k < 4; k++) {
        L.G.onButton('a', true); const arco = [];
        for (let i = 0; i < 20; i++) { L.t.avancar(1 / 30); if (i === 2) L.G.onButton('a', false); const v = L.A.vista().p; arco.push(v); if (i === 4) o.quais.push(L.A.golpe().qual); if (L.A.rastro()) o.rastro++; }
        o.arcos.push(arco); L.passo(0.7); if (L.A.rastro()) o.sobra = true;
      }
      let menor = 9; // o que separa dois golpes do trio, no quadro em que mais diferem
      for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) { const iA = o.quais.indexOf(a), iB = o.quais.indexOf(b); if (iA < 0 || iB < 0) { menor = 0; continue; } let d = 0; o.arcos[iA].forEach((p, i) => { const q = o.arcos[iB][i]; d = Math.max(d, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) + 0.2 * Math.hypot(p[3] - q[3], p[4] - q[4])); }); menor = Math.min(menor, d); }
      o.menor = +menor.toFixed(2); delete o.arcos;
    }
    return r;
  });
  for (const id of Object.keys(g)) conferir(g[id].quais.join() === '0,1,2,1' && g[id].menor > 0.15, `${id}: três golpes seguidos, cada um por um caminho (diferem ${g[id].menor})`, g[id]);
  conferir(Object.keys(g).every((id) => id === 'maos' || (g[id].rastro > 0 && !g[id].sobra)), 'o rastro da arma só aparece no golpe', g);

  console.log('\n[Gesto à toa]');
  const m = await pg(() => {
    const L = window.__lab, r = {};
    for (const id of L.CORPO.concat(L.LONGAS, 'pistola', 'revolver')) {
      L.zerar(id); const p0 = L.A.vista().p; L.A.conferir(); let anda = 0, n = 0; const o = r[id] = {};
      for (let i = 0; i < 200; i++) { L.t.avancar(1 / 30); if (L.A.mania() < 0) { if (n) break; continue; } n++; const p = L.A.vista().p; anda = Math.max(anda, Math.hypot(p[0] - p0[0], p[1] - p0[1], p[2] - p0[2]) + 0.2 * Math.hypot(p[3] - p0[3], p[4] - p0[4], p[5] - p0[5])); }
      const f = L.A.vista().p; o.dura = +(n / 30).toFixed(1); o.anda = +anda.toFixed(2); o.volta = +Math.hypot(f[0] - p0[0], f[1] - p0[1], f[2] - p0[2]).toFixed(3);
      L.A.conferir(); L.passo(0.5); const tem = L.A.mania() >= 0; L.G.onAxis(0, -0.8); L.passo(0.25); o.corta = tem && L.A.mania() < 0; L.G.onAxis(0, 0);
    }
    L.zerar('pistola'); let s = 0; while (s < 20 && L.A.mania() < 0) { L.passo(0.5); s += 0.5; } r.espera = s; return r;
  });
  const E = m.espera; delete m.espera;
  conferir(Object.values(m).every((o) => o.dura > 0.8 && o.anda > 0.03 && o.volta < 0.02), `as ${Object.keys(m).length} armas têm um gesto à toa que volta ao repouso`, m);
  conferir(Object.values(m).every((o) => o.corta), 'e andar corta o gesto na hora', m);
  conferir(E > 3 && E < 20, `parado com a pistola, o primeiro gesto vem sozinho em ${E} s`);
}

if (parte(2)) {
  console.log('\n[Item que entra na mochila]');
  const h = await pg(() => { const L = window.__lab, H = L.T.hud, r = []; L.t.desligar('hud', false); L.passo(4); ['madeira', 'prego', 'sucata'].forEach((id) => L.T.inventario.dar(id, 2)); for (let i = 0; i < 8; i++) { L.t.avancar(1 / 30); r.push(H.estado().pegos.length); } return r; });
  conferir(h[7] === 3 && h.every((n, i) => n - (i ? h[i - 1] : 0) <= 1), `três itens de uma vez entram um por quadro (${h.join(' ')})`, h);


  console.log('\n[Recarga: a peça que abre abre mesmo]');
  const r = await pg(() => {
    const L = window.__lab, r = {};
    for (const id of L.LONGAS.concat('pistola', 'revolver')) {
      L.zerar(id); L.A.porPente(id, 0); L.passo(0.1); const v0 = L.A.vista(), o = r[id] = { movel: 0, abre: 0, anda: 0 }; L.A.recarregar(); let n = 0, fim = 0;
      for (; n < 200; n++) { L.t.avancar(1 / 30); const v = L.A.vista(); if (!L.A.estado().recarregando && ++fim > 11) break; // a escopeta vazia bombeia logo depois do último cartucho
        o.movel = Math.max(o.movel, Math.abs(v.movel - v0.movel)); o.abre = Math.max(o.abre, Math.abs(v.abre - v0.abre)); o.anda = Math.max(o.anda, Math.abs(v.p[3] - v0.p[3]) + Math.abs(v.p[5] - v0.p[5]) + Math.hypot(v.p[0] - v0.p[0], v.p[1] - v0.p[1])); }
      o.dura = +(n / 30).toFixed(1); ['movel', 'abre', 'anda'].forEach((k) => { o[k] = +o[k].toFixed(2); });
    }
    return r;
  });
  for (const id of Object.keys(r)) conferir((r[id].movel > 0.7 || r[id].abre > 0.7) && r[id].anda > 0.15, `${id}: a peça móvel vai até o fim (${Math.max(r[id].movel, r[id].abre)}) e a arma se inclina`, r[id]);
}

if (parte(3)) {
  console.log('\n[Em 3ª pessoa: duas mãos e nada de estalo]');
  const c = await pg(() => {
    const L = window.__lab, G = L.G, r = {};
    const medir = (id, nome, n, f) => { r[id + ' ' + nome] = L.girar(n, f); };
    for (const id of ['bastao', 'machado', 'escopeta', 'fuzil', 'facao', 'pistola']) {
      const corpo = L.CORPO.includes(id);
      L.zerar(id, 3); medir(id, 'parado', 30);
      medir(id, 'gesto à toa', 120, (k) => { if (!k) L.A.conferir(); });
      L.zerar(id, 3); G.onAxis(0, -1); G.onButton('b', true); L.passo(0.8); medir(id, 'correndo', 30);
      L.zerar(id, 3); L.A.equipar(id === 'facao' ? 'pistola' : 'facao'); L.passo(0.8); medir(id, 'sacar', 30, (k) => { if (!k) L.A.equipar(id); }); r[id + ' sacar'].arma = L.A.estado().id === id;
      if (corpo) { L.zerar(id, 3); medir(id, 'golpes', 75, (k) => { if (k % 25 === 0) G.onButton('a', true); if (k % 25 === 3) G.onButton('a', false); }); } else { L.zerar(id, 3); L.A.porPente(id, 0); medir(id, 'recarga', 90, (k) => { if (!k) L.A.recarregar(); }); }
    }
    return r;
  });
  const LIMITE = { parado: 6, correndo: 30, 'gesto à toa': 30, sacar: 60, golpes: 75, recarga: 45 };
  for (const k of Object.keys(c)) { const tipo = k.slice(k.indexOf(' ') + 1); conferir(c[k].pior <= LIMITE[tipo], `${k}: no máximo ${c[k].pior}° por quadro (${c[k].quem})`, c[k]); }
  conferir(Object.keys(c).filter((k) => / sacar$/.test(k)).every((k) => c[k].arma && c[k].pior > 5), 'e o saque de cada arma é de verdade', c);
  const duas = Object.keys(c).filter((k) => /^(bastao|machado|escopeta|fuzil) (parado|correndo|golpes)/.test(k)), pior = duas.reduce((m, k) => Math.max(m, c[k].longe), 0);
  conferir(pior < 9, `a mão esquerda não larga o cabo nem o guarda-mão (no máximo ${pior} cm)`, Object.fromEntries(duas.map((k) => [k, c[k].longe])));
}
const erros = jogo.erros(); conferir(erros.length === 0, 'nenhum erro no console', erros.slice(0, 3));
await terminar('coreografia');
