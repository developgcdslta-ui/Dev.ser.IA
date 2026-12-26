#!/usr/bin/env node
/**
 * Dedos que se mexem e o item na mão ao comer, beber e se curar (15-coisas-na-mao.js, 34-malhas-armas.js, 56-armas.js),
 * em 1ª e em 3ª pessoa.
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-maos.mjs [--parte 1..4] [--cartucho <arquivo>]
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
    T, t, G, A: T.armas, IDS: T.coisas.ids(),
    passo(s) { for (let i = Math.max(1, Math.round(s * 30)); i > 0; i--) t.avancar(1 / 30); },
    zerar(id, cam) {
      G.onAxis(0, 0); ['a', 'b', 'x', 'y', 'l', 'r'].forEach((k) => G.onButton(k, false)); T.afogados.limpar(); T.sobrevivencia.definir(100, 100);
      t.teleportar(-760, 660); if (id === 'maos') for (let i = 0; i < 4; i++) T.armas.porAtalho(i, null); else { T.armas.dar(id); T.armas.darMunicao(id, 90); T.armas.equipar(id); T.armas.porPente(id, 6); }
      t.olharPara(0, 0.03, cam || 1); L.passo(1.2);
    },
    /** Usa o item pela mochila; se o corpo não precisa dele agora, toca só o gesto. */
    usar(id) { T.inventario.esvaziar(); T.sobrevivencia.definir(40, 40, 40, 40); T.inventario.dar(id, 1); const r = T.inventario.usar(id), g = T.coisas.gesto(id, 'curar'); if (r !== 'feito' && r !== 'usando') T.gesticular(g.nome, g.dura, 1, id); return r; },
  };
});

if (parte(1)) {
  console.log('\n[Dedos, em 1ª pessoa]');
  const m = await pg(() => {
    const H = window.__PULSY_TEST__.armas.maos(), r = {};
    for (const nome in H) {
      if (!H[nome] || !H[nome].attributes) continue;
      const a = H[nome].attributes, p = a.position.array, m1 = a.mexe1, m2 = a.mexe2, o = r[nome] = { dedos: {}, anda: 0, encolhe: 0 };
      if (!m1) continue;
      for (let i = 0; i < m1.count; i++) { const w = m1.getW(i); if (w < 1.5) { o.anda = Math.max(o.anda, Math.hypot(m1.getX(i), m1.getY(i), m1.getZ(i))); continue; } o.dedos[w - 2] = 1; }
      // a meio caminho, nenhuma aresta de dedo murcha nem estica demais
      const em = (i, u) => [0, 1, 2].map((q) => p[i * 3 + q] + m1.array[i * 4 + q] * u + m2.array[i * 3 + q] * u * u);
      let soma = [0, 0, 0]; for (let i = 0; i < m1.count; i += 3) if (m1.getW(i) > 1.5) [0, 0.5, 1].forEach((u, k) => { const A = em(i, u), B = em(i + 1, u), C = em(i + 2, u); soma[k] += Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) + Math.hypot(C[0] - B[0], C[1] - B[1], C[2] - B[2]); });
      o.encolhe = +Math.max(Math.abs(soma[1] / soma[0] - 1), Math.abs(soma[2] / soma[0] - 1)).toFixed(3); o.dedos = Object.keys(o.dedos).map(Number).sort((x, y) => x - y).join('');
    }
    return r;
  });
  const maos = Object.keys(m).filter((n) => n !== 'manga');
  conferir(maos.length === 10 && maos.every((n) => m[n].dedos === (/^direita/.test(n) ? '01234' : '56789')), 'as dez mãos têm os cinco dedos do lado certo', m);
  conferir(maos.every((n) => m[n].anda === 0 && m[n].encolhe < 0.12), 'o dedo dobra sem murchar, e palma e manga ficam paradas', m);

  // face do avesso: a dobra do dedo vira o triângulo e a placa não o desenha (na 0.17.0, 52 dos 464 na mão solta)
  const avesso = await pg(() => {
    const H = window.__PULSY_TEST__.armas.maos(), r = {};
    for (const nome in H) {
      const A = H[nome] && H[nome].attributes; if (!A || !A.mexe1) continue;
      const p = A.position.array, a = A.mexe1.array, b = A.mexe2.array, N = [A.normal.array, A.normal2.array]; let pior = 0;
      for (const u of [0, 0.25, 0.5, 0.75, 1]) {
        let ruim = 0, soma = 0;
        for (let i = 0; i < p.length / 3; i += 3) {
          if (a[i * 4 + 3] < 1.5) continue;
          const c = [0, 1, 2].map((k) => [0, 1, 2].map((q) => p[(i + k) * 3 + q] + a[(i + k) * 4 + q] * u + b[(i + k) * 3 + q] * u * u)), m = [0, 0, 0];
          for (let k = 0; k < 3; k++) N.forEach((n, z) => { const v = (i + k) * 3, l = Math.hypot(n[v], n[v + 1], n[v + 2]) || 1; for (let q = 0; q < 3; q++) m[q] += n[v + q] / l * (z ? u : 1 - u); });
          const e = [0, 1, 2].map((q) => c[1][q] - c[0][q]), f = [0, 1, 2].map((q) => c[2][q] - c[0][q]), x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], ar = Math.hypot(...x);
          soma += ar; if (x[0] * m[0] + x[1] * m[1] + x[2] * m[2] < 0) ruim += ar;
        }
        pior = Math.max(pior, ruim / soma);
      }
      r[nome] = +(pior * 100).toFixed(2);
    }
    return r;
  });
  conferir(Object.keys(avesso).length === 10 && Object.values(avesso).every((v) => v < 0.7), 'nenhum dedo furado: as faces continuam para fora em toda a dobra (% da área do avesso)', avesso);

  const d = await pg(() => {
    const L = window.__lab, A = L.A, r = {};
    L.zerar('pistola'); r.solto = A.dedos()[0];
    L.G.onButton('a', true); let menor = 9; for (let i = 0; i < 5; i++) { L.t.avancar(1 / 30); menor = Math.min(menor, A.dedos()[0]); } L.G.onButton('a', false); r.tiro = menor; L.passo(1.6); r.depois = A.dedos()[0];
    A.porPente('pistola', 0); L.passo(0.1); A.recarregar(); let maior = -9, pinca = 9, polegar = 0; for (let i = 0; i < 45; i++) { L.t.avancar(1 / 30); const q = A.dedos(); if (A.vista().mao) { maior = Math.max(maior, q[5]); pinca = Math.min(pinca, q[5]); } polegar = Math.max(polegar, q[4]); } r.pinca = [pinca, maior]; r.polegar = polegar;
    L.zerar('maos'); r.nuas = A.dedos().slice(1, 4); L.G.onButton('a', true); L.passo(0.2); r.punho = A.dedos().slice(1, 4); L.G.onButton('a', false); L.passo(0.9); r.reabre = A.dedos().slice(1, 4);
    L.zerar('facao'); r.firme = A.dedos().slice(0, 5); r.finito = A.dedos().every(Number.isFinite); r.malhas = A.malhas().length;
    return r;
  });
  conferir(d.solto > 0.8 && d.tiro < 0.25 && d.depois > 0.8, 'o indicador fica fora do gatilho, aperta no tiro e sai de novo', d);
  conferir(d.pinca[0] < 0.1 && d.pinca[1] > 0.5 && d.polegar > 0.4, 'na recarga a pinça abre vazia e fecha na peça; o polegar aperta o retém', d);
  conferir(d.nuas.every((v) => v > 0.7) && d.punho.every((v) => v < 0.2) && d.reabre.every((v) => v > 0.6), 'mão nua solta, soco de punho fechado', d);
  conferir(d.firme.every((v) => v < 0.35) && d.finito, 'no cabo os dedos ficam fechados', d);
}

for (const metade of [0, 1]) if (parte(metade ? 4 : 2)) {
  console.log('\n[Item na mão, em 1ª pessoa]');
  const g = await pg((metade) => {
    const L = window.__lab, r = {};
    L.zerar('pistola');
    for (const id of L.IDS.filter((_, i) => i % 2 === metade)) {
      L.passo(0.1); const o = r[id] = { usou: L.usar(id), item: 0, caras: {}, naTela: 0, chamadas: 0, dir: 0 };
      for (let i = 0; i < 130; i++) {
        L.t.avancar(1 / 30); const M = L.A.malhas(); o.chamadas = Math.max(o.chamadas, M.length); const it = M.filter((q) => q.forma.startsWith(id + '|'));
        if (it.length) { o.item++; if (o.item === 12) o.barra = document.body.classList.contains('com-item'); it.forEach((q) => { o.caras[q.forma.split('|').slice(1).join('')] = 1; if (Math.abs(q.tela[0]) < 1 && Math.abs(q.tela[1]) < 1) o.naTela++; }); }
        if (o.item && !it.length && M.some((q) => q.forma === 'arma')) { o.volta = i; break; }
      }
      o.caras = Object.keys(o.caras).length; L.passo(0.5); o.barraVolta = !document.body.classList.contains('com-item'); o.arma = L.A.malhas().some((q) => q.forma === 'arma');
    }
    return r;
  }, metade);
  const ids = Object.keys(g);
  conferir(ids.every((n) => g[n].barra && g[n].barraVolta), 'a barra de atalhos sai da frente do item e volta depois', ids.filter((n) => !g[n].barra || !g[n].barraVolta));
  conferir(ids.length === (metade ? 11 : 12) && ids.every((k) => g[k].item >= 20 && g[k].naTela >= 12), ids.length + ' itens de comer, beber e curar aparecem na mão, dentro da tela', g);
  conferir(ids.filter((k) => !/adrenalina/.test(k)).every((k) => g[k].caras >= 2), 'o que se come ou bebe diminui; a faixa e a colher entram em cena', ids.filter((k) => g[k].caras < 2));
  conferir(ids.every((k) => g[k].chamadas <= 4 && g[k].arma && g[k].volta > 0), 'nunca mais de quatro malhas, e a arma volta sozinha', g);

  if (!metade) continue;
  const f = await pg(() => {
    const L = window.__lab, r = {};
    L.zerar('pistola'); L.usar('lata-de-feijao'); L.passo(1); r.comendo = L.A.malhas().some((q) => /lata\|/.test(q.forma));
    const antes = L.A.estado().pente; L.G.onButton('a', true); r.quadros = -1; for (let i = 0; i < 20; i++) { L.t.avancar(1 / 30); if (r.quadros < 0 && L.A.malhas().some((q) => q.forma === 'arma')) r.quadros = i + 1; } L.G.onButton('a', false); r.antes = antes; r.depois = L.A.estado().pente;
    L.passo(1); r.sobra = L.A.malhas().some((q) => /lata\|/.test(q.forma));
    // tirado do lugar no meio da refeição (morrer, carregar): sem erro, e a arma está lá
    L.usar('rapadura'); L.passo(1); try { L.t.teleportar(-740, 660); L.passo(0.3); r.muda = L.A.malhas().some((q) => q.forma === 'arma'); } catch (e) { r.muda = String(e.message); }
    // porta e coisa do chão: a mão esquerda vai lá, a arma fica
    for (const nome of ['porta', 'pegar']) for (const id of ['pistola', 'facao']) { L.zerar(id); L.T.gesticular(nome, 0.7, 1); let alto = -9, arma = true; for (let i = 0; i < 22; i++) { L.t.avancar(1 / 30); const M = L.A.malhas(), e = M.find((q) => q.nome === 'mao-esquerda'); if (e && Math.abs(e.tela[0]) < 1) alto = Math.max(alto, e.tela[1]); arma = arma && M.some((q) => q.forma === 'arma'); } r[nome + id] = [+alto.toFixed(2), arma]; }
    return r;
  });
  conferir(f.comendo && f.quadros > 0 && f.quadros <= 6 && f.depois < f.antes && !f.sobra, 'atirou no meio da comida: a arma volta na hora e o item some', f);
  conferir(f.muda === true, 'levado a outro lugar no meio da refeição: a arma volta, sem erro', f);
  conferir(['portapistola', 'portafacao', 'pegarpistola', 'pegarfacao'].every((k) => f[k][0] > -1.8 && f[k][1]), 'a mão esquerda vai à maçaneta e ao chão sem largar a arma', f);
}

if (parte(3)) {
  console.log('\n[Item na mão, em 3ª pessoa]');
  const c = await pg(() => {
    const L = window.__lab, T = L.T, r = {}, B = T.boneco(), ponto = (nome) => { const m = B.lugares[B.ordem.indexOf(nome)], y = -0.33; return [m[4] * y + m[12], m[5] * y + m[13], m[6] * y + m[14]]; };
    for (const id of ['lata-de-milho', 'agua-limpa', 'agua-de-coco', 'carne-seca', 'prato-de-arroz-e-feijao', 'analgesico', 'adrenalina', 'atadura', 'tala']) {
      L.zerar('fuzil', 3); L.passo(0.4); const base = L.A.malhas().length, o = r[id] = { base, item: 0, longe: 0, mais: 0, estalo: 0, abre: 0 }; L.usar(id); let ant = null;
      for (let i = 0; i < 110; i++) {
        L.t.avancar(1 / 30); const M = L.A.malhas(), it = M.find((q) => q.nome === 'arma-movel' && q.forma.startsWith(id + '|')), e = ponto('antebracoE');
        if (ant) o.estalo = Math.max(o.estalo, Math.hypot(e[0] - ant[0], e[1] - ant[1], e[2] - ant[2])); ant = e; o.mais = Math.max(o.mais, M.length - base); o.abre = Math.max(o.abre, B.mao[0]);
        if (it) { o.item++; o.longe = Math.max(o.longe, Math.hypot(it.centro[0] - e[0], it.centro[1] - e[1], it.centro[2] - e[2])); }
      }
      o.arma = L.A.malhas().some((q) => q.forma === 'arma'); o.sobra = L.A.malhas().length - base; ['longe', 'estalo', 'abre'].forEach((k) => { o[k] = +o[k].toFixed(3); });
    }
    L.zerar('pistola', 3); r.soltaE = B.mao[0]; r.soltaD = B.mao[1]; L.zerar('maos', 3); r.nua = [B.mao[0], B.mao[1]];
    return r;
  });
  const it = Object.keys(c).filter((k) => typeof c[k] === 'object' && !Array.isArray(c[k]));
  conferir(it.every((k) => c[k].item >= 20 && c[k].longe < 0.14), 'o item acompanha a mão esquerda do boneco', c);
  conferir(it.every((k) => c[k].mais <= 1 && c[k].arma && c[k].sobra === 0), 'no máximo uma malha a mais durante o gesto, e a arma volta', c);
  conferir(it.every((k) => c[k].estalo < 0.3), 'o braço não estala ao entrar e sair do gesto', c);
  conferir(c.soltaE > 0.6 && c.soltaD < 0.05 && c.nua.every((v) => v > 0.6), 'mão vazia fica solta; a que segura a arma, fechada', c);
}
const erros = jogo.erros(); conferir(erros.length === 0, 'nenhum erro no console', erros.slice(0, 3));
await terminar('maos');
