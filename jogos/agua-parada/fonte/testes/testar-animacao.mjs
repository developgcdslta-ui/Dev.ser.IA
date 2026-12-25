#!/usr/bin/env node
/**
 * Teste da animação (33-malhas-personagem.js, 50-jogador.js, 62-afogados.js e a queda em 80-jogo.js):
 * mistura entre poses, pé que não patina, som do passo no pouso, golpe do Afogado no tempo certo,
 * reação ao tiro, morte que se vê e que conta uma vez só, e nada de memória crescendo.
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-animacao.mjs
 *     opções: --cartucho <arquivo>   --capturas <pasta>
 */
import { abrir, conferir, terminar, esperar } from './comum.mjs';

console.log('\n[Animação]');
const jogo = await abrir({ largura: 640, altura: 320, escala: 1 }); // mede ossos, não pixels: tela pequena para o laço andar depressa
const { pg } = jogo;
conferir(await jogo.comecar(), 'começa a partida');
await jogo.telaCheia(true);

/** O laboratório: laço na mão, um lugar plano e aberto, e as medidas tiradas das matrizes desenhadas. */
const montarLaboratorio = () => pg(() => {
  window.requestAnimationFrame = () => 1;
  const T = window.__PULSY_TEST__, t = window.__aguaParada.teste, G = window.PulsyGame, PX = -760, PZ = 660;
  t.qualidade('baixa'); T.afogados.ambiente(false); T.afogados.limpar(); if (T.ajuda) T.ajuda('desligado');
  const L = window.__lab = {
    T, t, G, PX, PZ, af: T.afogados,
    passo(s) { t.avancar(Math.max(1 / 30, s)); },
    solta() { G.onAxis(0, 0); ['a', 'b', 'x', 'y', 'l', 'r'].forEach((k) => G.onButton(k, false)); },
    zerar(cam, arma) { L.solta(); L.af.limpar(); t.teleportar(PX, PZ); T.armas.equipar(arma || 'pistola'); t.olharPara(0, 0.03, 1); t.avancar(1 / 30); t.olharPara(0, 0.03, cam || 3); L.passo(1); },
    toque(b, s) { G.onButton(b, true); L.passo(s || 0.1); G.onButton(b, false); },
    /** Eixos de cada parte do boneco `i` do lote, sem escala. */
    eixos(B, i) {
      return B.lugares.map((m) => {
        const r = [];
        for (let c = 0; c < 3; c++) { const o = i * 16 + c * 4, n = Math.hypot(m[o], m[o + 1], m[o + 2]) || 1; r.push(m[o] / n, m[o + 1] / n, m[o + 2] / n); }
        return r;
      });
    },
    /** Graus que cada parte girou entre dois quadros. */
    giros(a, b) { return a.map((p, k) => { let d = 0; for (let q = 0; q < 9; q++) d += p[q] * b[k][q]; return Math.acos(Math.max(-1, Math.min(1, (d - 1) / 2))) * 57.2958; }); },
    /** Roda `n` quadros e devolve o maior giro de uma parte num quadro só, e de quem foi. */
    rodar(B, i, n, fazer) {
      let pior = 0, quem = '', quando = -1, canela = 0, resto = 0, ant = L.eixos(B, i);
      for (let k = 0; k < n; k++) {
        if (fazer) fazer(k);
        t.avancar(1 / 30);
        const at = L.eixos(B, i), g = L.giros(ant, at);
        g.forEach((x, q) => { if (String(B.ordem[q]).startsWith('canela')) canela = Math.max(canela, x); else if (x > resto) resto = x; if (x > pior) { pior = x; quem = String(B.ordem[q]); quando = k; } });
        ant = at;
      }
      return { pior: +pior.toFixed(1), quem, quando, canela: +canela.toFixed(1), resto: +resto.toFixed(1) };
    },
    /** Calcanhar e ponta dos dois pés, no mundo (o pé dobra no tornozelo, dentro da placa de vídeo). */
    pes(B, i) {
      const r = [];
      ['canelaE', 'canelaD'].forEach((nome, k) => {
        const m = B.lugares[B.ordem.indexOf(nome)], o = i * 16, a = B.pose[k ? 'canelaDp' : 'canelaEp'], c = Math.cos(a), s = Math.sin(a);
        [-0.075, 0.15].forEach((z) => {
          const y = -0.06 * c - z * s - 0.37, w = -0.06 * s + z * c;
          r.push([m[o + 4] * y + m[o + 8] * w + m[o + 12], m[o + 5] * y + m[o + 9] * w + m[o + 13], m[o + 6] * y + m[o + 10] * w + m[o + 14]]);
        });
      });
      return r;
    },
  };
});
await montarLaboratorio();
const dados = await pg(() => { const B = window.__lab.T.boneco(); return { ordem: B && B.ordem, partes: B && B.lugares.length }; });
conferir(dados.partes >= 10 && dados.ordem.includes('canelaE'), 'o lote do sobrevivente mostra as partes ao teste', dados);

// ── 1. sem estalo entre poses ───────────────────────────────────────────────────────────────
console.log('\n[Transições]');
// Graus num quadro de 1/30 s. A canela correndo e o corpo na meia-volta passam disso por natureza; levantar a
// arma também, porque ela sobe em 0,1 s (56-armas.js), para a bala já sair da boca.
const LIMITE = 20, FOLGA = { 'andar → correr': 30, 'correr (ritmo)': 30, 'meia-volta': 30, 'mirar': 62, 'deixar de mirar': 25 };
const trans = await pg(() => {
  const L = window.__lab, G = L.G, B = L.T.boneco(), r = {};
  const anda = (x, y) => G.onAxis(x, y);
  L.zerar(3); r.parado = L.rodar(B, 0, 60);
  L.zerar(3); r['parado → andar'] = L.rodar(B, 0, 14, (k) => { if (!k) anda(0, -0.55); });
  r['andar (ritmo)'] = L.rodar(B, 0, 40);
  r['andar → parado'] = L.rodar(B, 0, 16, (k) => { if (!k) anda(0, 0); });
  L.zerar(3); anda(0, -0.55); L.passo(1); r['andar → correr'] = L.rodar(B, 0, 16, (k) => { if (!k) { anda(0, -1); G.onButton('b', true); } });
  r['correr (ritmo)'] = L.rodar(B, 0, 40);
  L.zerar(3); r['agachar'] = L.rodar(B, 0, 12, (k) => { if (!k) G.onButton('b', true); if (k === 2) G.onButton('b', false); });
  r['levantar'] = L.rodar(B, 0, 12, (k) => { if (!k) G.onButton('b', true); if (k === 2) G.onButton('b', false); });
  L.zerar(3); r['mirar'] = L.rodar(B, 0, 12, (k) => { if (!k) G.onButton('l', true); if (k === 2) G.onButton('l', false); });
  r['deixar de mirar'] = L.rodar(B, 0, 12, (k) => { if (!k) G.onButton('l', true); if (k === 2) G.onButton('l', false); });
  L.zerar(3); r['pular e pousar'] = L.rodar(B, 0, 36, (k) => { if (!k) G.onButton('y', true); if (k === 2) G.onButton('y', false); });
  L.zerar(3); anda(0, -0.8); L.passo(0.6); r['meia-volta'] = L.rodar(B, 0, 20, (k) => { if (!k) anda(0, 0.8); });
  L.zerar(3); r['levar um golpe'] = L.rodar(B, 0, 16, (k) => { if (!k) L.T.sobrevivencia.ferir(5, 'andarilho', L.PX, L.PZ - 1); });
  L.T.sobrevivencia.definir(100); L.solta();
  return r;
});
for (const k of Object.keys(trans)) conferir(trans[k].pior <= (FOLGA[k] || LIMITE), `${k}: no máximo ${trans[k].pior}° por quadro de 1/30 s (${trans[k].quem})`, trans[k]);

// ── 2. o pé que apoia não patina ────────────────────────────────────────────────────────────
console.log('\n[Passada]');
const passada = await pg(() => {
  const L = window.__lab, G = L.G, B = L.T.boneco();
  const medir = (nome, cam, armar) => {
    L.zerar(cam); armar(); L.passo(1.2);
    let pousos = 0, desliza = 0, dist = 0, bobMin = 9, bobMax = -9, ant = null, pa = L.t.posicao();
    L.T.aoPisar(() => { pousos++; });
    const N = 90;
    for (let k = 0; k < N; k++) {
      L.t.avancar(1 / 30);
      const p = L.t.posicao(), f = L.pes(B, 0), tq = B.lugares[B.ordem.indexOf('tronco')];
      dist += Math.hypot(p[0] - pa[0], p[2] - pa[2]);
      const h = tq[13] - p[1]; bobMin = Math.min(bobMin, h); bobMax = Math.max(bobMax, h);
      // apoio = o ponto do pé que ficou encostado de um quadro ao outro (a menos de 1,2 cm do chão)
      if (ant) for (let q = 0; q < 4; q += 2) {
        let menor = 9;
        for (let z = 0; z < 2; z++) if (f[q + z][1] - p[1] < 0.012 && ant.f[q + z][1] - ant.p[1] < 0.012) menor = Math.min(menor, Math.hypot(f[q + z][0] - ant.f[q + z][0], f[q + z][2] - ant.f[q + z][2]));
        if (menor < 9) desliza += menor;
      }
      ant = { f, p }; pa = p;
    }
    L.T.aoPisar(null); L.solta();
    return { nome, vel: +(dist / (N / 30)).toFixed(2), cadencia: Math.round(pousos / (N / 30) * 60), deslizeCm: +(desliza / Math.max(1, pousos) * 100).toFixed(1), balancoCm: +((bobMax - bobMin) * 100).toFixed(1) };
  };
  return {
    devagar: medir('andar devagar', 3, () => G.onAxis(0, -0.5)),
    andar: medir('andar', 3, () => G.onAxis(0, -0.8)),
    correr: medir('correr', 3, () => { G.onAxis(0, -1); G.onButton('b', true); }),
    lado: medir('mirando, de lado', 3, () => { L.toque('l'); G.onAxis(1, 0); }),
    tras: medir('mirando, para trás', 3, () => { L.toque('l'); G.onAxis(0, 1); }),
  };
});
for (const k of Object.keys(passada)) { const m = passada[k]; conferir(m.vel > 0.4 && m.deslizeCm < 8, `${m.nome} a ${m.vel} m/s: o pé de apoio desliza ${m.deslizeCm} cm por passo, ${m.cadencia} passos/min, tronco ${m.balancoCm} cm`, m); }
conferir(passada.correr.cadencia <= 205 && passada.correr.vel > 5, `correr fica em ${passada.correr.cadencia} passos/min (teto humano ~200)`, passada.correr);
conferir(passada.correr.balancoCm < 12, `o tronco sobe e desce ${passada.correr.balancoCm} cm correndo`, passada.correr);

// ── 3. o som do passo sai quando o pé encosta ───────────────────────────────────────────────
const pouso = await pg(() => {
  const L = window.__lab, G = L.G, B = L.T.boneco(), r = {};
  for (const [nome, armar] of [['andar', () => G.onAxis(0, -0.8)], ['correr', () => { G.onAxis(0, -1); G.onButton('b', true); }]]) {
    L.zerar(3); armar(); L.passo(1.2);
    // altura de cada pé, quadro a quadro, e em que quadro o passo soou
    const alt = [], sons = [];
    let k = 0;
    L.T.aoPisar(() => sons.push(k));
    for (; k < 90; k++) { L.t.avancar(1 / 30); const f = L.pes(B, 0), y = L.t.posicao()[1]; alt.push([Math.min(f[0][1], f[1][1]) - y, Math.min(f[2][1], f[3][1]) - y]); }
    L.T.aoPisar(null); L.solta();
    const toques = [];
    for (let i = 1; i < alt.length; i++) for (let p = 0; p < 2; p++) if (alt[i][p] < 0.02 && alt[i - 1][p] >= 0.02) toques.push(i);
    const atraso = sons.filter((s) => s > 3 && s < 86).map((s) => Math.min(...toques.map((x) => Math.abs(x - s))));
    r[nome] = { sons: sons.length, toques: toques.length, pior: Math.max(...atraso) };
  }
  // parado e no ar não soa passo
  L.zerar(3); let n = 0; L.T.aoPisar(() => n++); L.passo(2); L.T.aoPisar(null); r.parado = n;
  return r;
});
for (const k of ['andar', 'correr']) conferir(pouso[k].sons >= 5 && pouso[k].pior <= 2 && Math.abs(pouso[k].sons - pouso[k].toques) <= 1, `${k}: cada passo soa quando o pé encosta (no máximo ${pouso[k].pior} quadro(s) de diferença)`, pouso[k]);
conferir(pouso.parado === 0, 'parado não soa passo', pouso.parado);

// ── 4. Afogados: mistura, reação, ataque e queda ────────────────────────────────────────────
console.log('\n[Afogados]');
const af = await pg(() => {
  const L = window.__lab, a = L.af, B = a.loteTodo(), r = {};
  const um = (estado, dist) => { L.zerar(3); const i = a.por('andarilho', L.PX, L.PZ - dist, 0, estado, 0); L.passo(0.5); return i; };
  // parados: cada um no seu jeito, e nenhum congelado
  L.zerar(3);
  const ids = []; for (let k = 0; k < 6; k++) ids.push(a.por('andarilho', L.PX + 60 + k * 2, L.PZ - 60, Math.PI, 'parado', k));
  L.passo(0.5);
  const e0 = ids.map((i) => L.eixos(B, i)); L.passo(1.5);
  const e1 = ids.map((i) => L.eixos(B, i));
  const cab = B.ordem.indexOf('cabeca');
  r.vivos = ids.map((i, k) => +Math.max(...L.giros(e0[k], e1[k])).toFixed(1));
  let igual = 1e9; for (let p = 0; p < 3; p++) for (let q = p + 1; q < 3; q++) igual = Math.min(igual, Math.max(...L.giros(e1[p], e1[q])));
  r.diferentes = +igual.toFixed(1); r.cabeca = cab >= 0;
  // acorda, persegue
  let i = um('parado', 14); a.barulho(L.PX, L.PZ, 60);
  r.acordar = L.rodar(B, i, 40);
  // ataque: começa e o golpe pega aos 400 ms
  L.zerar(3); i = a.por('andarilho', L.PX, L.PZ - 3.2, 0, 'perseguindo', 0);
  let comeco = -1, golpe = -1, antes = a.danos(); r.atacar = { pior: 0 };
  for (let k = 0; k < 200 && golpe < 0; k++) {
    const g = L.rodar(B, i, 1), e = a.lista().find((x) => x.id === i);
    if (comeco < 0 && e && e.estado === 'atacando') comeco = k;
    if (g.pior > r.atacar.pior) r.atacar = g;
    if (a.danos() > antes) golpe = k;
  }
  r.contato = comeco >= 0 && golpe >= 0 ? Math.round((golpe - comeco) * 1000 / 30) : -1;
  // tiro na cabeça e no tronco, sem derrubar: vê-se a reação
  for (const [nome, parte] of [['cabeca', 'cabeca'], ['tronco', 'tronco']]) {
    i = um('perseguindo', 9); const x0 = L.eixos(B, i);
    a.ferir(i, 5, 0, -1, parte, false, 1);
    let maior = 0; for (let k = 0; k < 5; k++) { L.t.avancar(1 / 30); maior = Math.max(maior, Math.max(...L.giros(x0, L.eixos(B, i)))); }
    r[nome] = +maior.toFixed(1);
  }
  // queda: do acerto ao chão
  i = um('perseguindo', 9); const topo = (id) => a.cabeca(id)[1] - a.lista().find((x) => x.id === id).y;
  const h0 = topo(i); a.ferir(i, 1, 0, -1, 'tronco', true, 4);
  const alturas = []; r.cair = { pior: 0 };
  for (let k = 0; k < 30; k++) { const g = L.rodar(B, i, 1); if (g.pior > r.cair.pior) r.cair = g; alturas.push(+(topo(i)).toFixed(2)); }
  r.alturas = [h0, alturas[5], alturas[11], alturas[17], alturas[29]].map((x) => +x.toFixed(2));
  const l = a.lista().find((x) => x.id === i); r.estadoCaido = l && l.estado;
  r.levantar = L.rodar(B, i, 110);
  a.limpar();
  return r;
});
conferir(af.vivos.every((g) => g > 0.5), 'parados, os Afogados se mexem', af.vivos);
conferir(af.diferentes > 8, `e há três jeitos de ficar parado (diferem ${af.diferentes}° ou mais)`, af.diferentes);
conferir(af.acordar.resto <= LIMITE && af.acordar.canela <= 30, `parado → perseguindo sem estalo (${af.acordar.resto}°; a canela, que já vem correndo, ${af.acordar.canela}°)`, af.acordar);
conferir(af.contato >= 366 && af.contato <= 434, `o golpe do Afogado pega ${af.contato} ms depois de começar`, af.contato);
conferir(af.cabeca > 8 && af.tronco > 5, `tiro na cabeça e no tronco mexem o corpo em menos de 170 ms (${af.cabeca}° e ${af.tronco}°)`, af);
conferir(af.alturas[1] > 0.7 && af.alturas[4] < 0.5, `a queda passa pelo meio (cabeça a ${af.alturas.join(' → ')} m)`, af.alturas);
conferir(af.levantar.pior <= LIMITE * 1.25, `deitado → levantar → andar sem estalo (${af.levantar.pior}°, ${af.levantar.quem})`, af.levantar);

// ── 5. as mãos fora da arma ─────────────────────────────────────────────────────────────────
console.log('\n[Gestos]');
const gestos = {};
for (const movel of ['armario', 'balcao', 'mala']) {
  await montarLaboratorio();
  Object.assign(gestos, await pg((tipo) => {
  const L = window.__lab, T = L.T, G = L.G, B = T.boneco(), r = {};
  const mao = (n) => { const m = B.lugares[B.ordem.indexOf(n)], y = -0.28; return [m[12] + m[4] * y, m[13] + m[5] * y, m[14] + m[6] * y]; };
  const longe = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  /** Faz, acompanha `n` quadros: que gesto tocou, quanto as mãos andaram, o maior giro num quadro, e se acabou voltando ao repouso. */
  const provar = (nome, n, preparar, fazer) => {
    L.zerar(3); T.sobrevivencia.sarar(); T.sobrevivencia.definir(100, 100); if (preparar) preparar(); L.passo(0.4);
    const e0 = mao('antebracoE'), d0 = mao('antebracoD'), o = { visto: '', mao: 0, pior: 0, quem: '', sobra: -1 };
    for (let k = 0; k < n; k++) {
      const g = L.rodar(B, 0, 1, () => { if (!k) fazer(); if (k === 2) G.onButton('x', false); }), c = T.passada();
      if (c.gesto && c.gestoK > 0.9) o.visto = c.gesto;
      if (g.pior > o.pior) { o.pior = g.pior; o.quem = g.quem; }
      o.mao = Math.max(o.mao, longe(mao('antebracoE'), e0), longe(mao('antebracoD'), d0));
      if (window.__aguaParada.estado() !== 'jogando') break;
    }
    for (let k = 0; k < 200 && window.__aguaParada.estado() === 'jogando'; k++) L.t.avancar(1 / 30); // até a mochila abrir
    o.mao = +o.mao.toFixed(2); r[nome] = o;
  };
  const J = L.t.posicao;
  provar('vasculhar: ' + tipo, 24, () => { const p = J(); T.saque.falsos([{ id: 'mov:' + tipo, tipo, x: p[0], y: p[1], z: p[2] - 0.8, predio: 'p', zona: 1, categoria: 'casa' }]); }, () => G.onButton('x', true));
  return r;
  }, movel));
  for (let k = 0; k < 6 && await pg(() => window.__aguaParada.estado()) !== 'jogando'; k++) { await esperar(600); await jogo.botao('b'); }
}
const QUAL = { 'vasculhar: armario': 'vasculhar', 'vasculhar: balcao': 'vasculhar', 'vasculhar: mala': 'vasculhar' };
await montarLaboratorio();
Object.assign(gestos, await pg(() => {
  const L = window.__lab, T = L.T, B = T.boneco(), r = {};
  T.saque.falsos(null);
  const mao = (n) => { const m = B.lugares[B.ordem.indexOf(n)], y = -0.28; return [m[12] + m[4] * y, m[13] + m[5] * y, m[14] + m[6] * y]; };
  const longe = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const provar = (nome, n, fazer, limpa) => {
    L.zerar(3); T.sobrevivencia.sarar(); T.sobrevivencia.definir(100, 100); L.passo(0.4);
    const e0 = mao('antebracoE'), d0 = mao('antebracoD'), o = { visto: '', mao: 0, pior: 0, quem: '', sobra: -1 };
    for (let k = 0; k < n; k++) {
      const g = L.rodar(B, 0, 1, () => { if (!k) fazer(); }), c = T.passada();
      if (c.gesto && c.gestoK > 0.9) o.visto = c.gesto;
      if (g.pior > o.pior) { o.pior = g.pior; o.quem = g.quem; }
      o.mao = Math.max(o.mao, longe(mao('antebracoE'), e0), longe(mao('antebracoD'), d0));
    }
    if (limpa) limpa();
    L.passo(0.8); o.sobra = T.passada().gestoK; o.mao = +o.mao.toFixed(2); r[nome] = o;
  };
  provar('comer', 72, () => { T.sobrevivencia.barras(20, 20); T.inventario.dar('manga', 1); T.inventario.usar('manga'); });
  provar('beber', 50, () => { T.sobrevivencia.barras(20, 20); T.inventario.dar('agua-limpa', 1); T.inventario.usar('agua-limpa'); });
  provar('enfaixar com Afogado perto', 100, () => { L.af.por('andarilho', L.PX, L.PZ + 18, 0, 'parado', 0); T.inventario.dar('atadura', 1); T.sobrevivencia.definir(40, 100); T.inventario.usar('atadura'); });
  provar('pegar do chão', 28, () => T.gesticular('pegar', 0.75, 0));
  provar('abrir a porta', 22, () => T.gesticular('porta', 0.6, 1));
  provar('fechar a porta', 22, () => T.gesticular('porta', 0.6, 0));
  return r;
}));
const maos = await pg(() => {
  const L = window.__lab, G = L.G, r = {}; // com arma longa, a palma esquerda fica no cano, esteja o corpo como estiver
  for (const id of ['fuzil', 'escopeta', 'besta']) {
    L.T.armas.dar(id);
    for (const [n, f] of [['parado', () => {}], ['andando', () => G.onAxis(0, -0.8)], ['correndo', () => { G.onAxis(0, -1); G.onButton('b', true); }], ['mirando', () => L.toque('l')]]) { L.zerar(3, id); f(); L.passo(0.8); const m = L.T.maoNaArma(); r[id + ' ' + n] = [+(Math.hypot(m[0], m[1]) * 100).toFixed(1), +(-m[2] * 100).toFixed(0)]; }
  }
  L.zerar(3); return r;
});
conferir(Object.values(maos).every((d) => d[0] < 5 && d[1] > 12), `arma longa segura com as duas mãos (a esquerda a no máximo ${Math.max(...Object.values(maos).map((d) => d[0]))} cm do cano)`, maos);
Object.assign(QUAL, { comer: 'comer', beber: 'beber', 'enfaixar com Afogado perto': 'enfaixar', 'pegar do chão': 'pegar', 'abrir a porta': 'porta', 'fechar a porta': 'porta' });
for (const k of Object.keys(QUAL)) { const m = gestos[k]; conferir(m.visto === QUAL[k] && m.mao > 0.2 && m.pior <= 32 && m.sobra <= 0, `${k}: as mãos andam ${m.mao} m, sem estalo (${m.pior}°, ${m.quem})${m.sobra === 0 ? ', e voltam' : ''}`, m); }

// ── 6. o peso do corpo do jogador ───────────────────────────────────────────────────────────
console.log('\n[Peso]');
const peso = await pg(() => {
  const L = window.__lab, T = L.T, G = L.G, B = T.boneco(), r = {}, S = T.sobrevivencia;

  const andou = (s) => { const a = L.t.posicao(); L.passo(s); const b = L.t.posicao(); return Math.hypot(b[0] - a[0], b[2] - a[2]) / s; };
  // curva: correndo para o norte e virando a leste, o corpo se deita para dentro (para leste e para trás de onde vinha)
  const curva = (lado) => { L.zerar(3); G.onAxis(0, -1); G.onButton('b', true); L.passo(1.2); let m = 0; for (let k = 0; k < 14; k++) { G.onAxis(lado * Math.sin(k * 0.12), -Math.cos(k * 0.12)); L.t.avancar(1 / 30); const c = T.passada().curva; if (Math.abs(c) > Math.abs(m)) m = c; } L.solta(); return m; };
  r.curvaE = curva(-1); r.curvaD = curva(1); r.reto = (() => { L.zerar(3); G.onAxis(0, -1); L.passo(1.5); const c = T.passada().curva; L.solta(); return c; })();
  // pouso: quanto mais alto, mais fundo o corpo dobra
  const cair = (h) => { L.zerar(3); const p = L.t.posicao(), q = B.lugares[B.ordem.indexOf('tronco')], alt = q[13] - p[1]; T.cairDe(h); let m = 0; for (let k = 0; k < 50; k++) { L.t.avancar(1 / 30); const o = L.t.posicao(); if (o[1] <= p[1] + 0.01) m = Math.max(m, alt - (q[13] - o[1])); } S.sarar(); S.definir(100, 100); return +m.toFixed(2); };
  r.baixo = cair(0.6); r.alto = cair(3);
  // sem fôlego
  L.zerar(3); S.definir(100, 100); G.onAxis(0, -1); G.onButton('b', true); L.passo(11.5); L.solta(); L.passo(1.6); r.arfa = T.passada().ofego; r.gestoArfa = T.passada().gesto; S.definir(100, 100); L.passo(4); r.arfaDepois = T.passada().ofego;
  // perna ruim: o corpo cai mais para um lado, e volta ao normal ao sarar
  const mede = () => { const q = B.lugares[B.ordem.indexOf('tronco')]; let a = 9, b = -9; for (let k = 0; k < 60; k++) { L.t.avancar(1 / 30); a = Math.min(a, q[4]); b = Math.max(b, q[4]); } return Math.abs(a + b) * 57.3; };
  L.zerar(3); G.onAxis(0, -0.8); L.passo(1.2); r.simetrico = +mede().toFixed(1);
  S.ligar('fratura'); L.passo(1.2); r.manco = +mede().toFixed(1); S.sarar(); L.solta();
  // água funda: mesmo comando, mais devagar
  L.zerar(3); G.onAxis(0, -0.8); L.passo(1); r.seco = andou(1);
  L.solta(); L.t.teleportar(-757, 588); L.t.olharPara(0, 0.03, 3); L.passo(0.5); G.onAxis(0, -0.8); L.passo(0.7); r.molhado = andou(0.6); r.fundo = T.passada().fundo; L.solta();
  return r;
});
conferir(peso.curvaE * peso.curvaD < 0 && Math.abs(peso.curvaE) > 0.05 && Math.abs(peso.curvaE) <= 0.3 && Math.abs(peso.reto) < 0.02, `correndo em curva o corpo deita para dentro (${(peso.curvaE * 57.3).toFixed(0)}° e ${(peso.curvaD * 57.3).toFixed(0)}°), e em linha reta não`, peso);
conferir(peso.alto > peso.baixo + 0.08, `pousar de 3 m dobra mais (${peso.alto} m) que de 0,6 m (${peso.baixo} m)`, peso);
conferir(peso.arfa > 0.6 && peso.gestoArfa === 'arfar' && peso.arfaDepois < 0.1, 'sem fôlego e parado, apoia as mãos e respira fundo; descansado, passa', peso);
conferir(peso.manco > peso.simetrico + 3, `perna ruim: o corpo cai ${peso.manco}° a mais para um lado que para o outro (sã: ${peso.simetrico}°)`, peso);
conferir(peso.fundo > 0.5 && peso.molhado < peso.seco * 0.85 && peso.molhado > peso.seco * 0.55, `água funda: ${peso.molhado.toFixed(2)} m/s em vez de ${peso.seco.toFixed(2)} (nunca menos de 60%)`, peso);

// ── 7. cada tipo de Afogado no seu jeito ────────────────────────────────────────────────────
console.log('\n[Tipos de Afogado]');
const tipos = await pg(() => {
  const L = window.__lab, a = L.af, B = a.loteTodo(), TP = ['andarilho', 'corredor', 'inchado', 'sirene', 'blindado'], r = { contato: {}, desliza: {} };
  const jeito = (modo, t, fazer, pular) => { // média dos eixos de cada parte num ciclo: o porte, não o instante
    L.zerar(3); const i = a.por(t, L.PX, L.PZ - 26, 0, 'parado', 0); fazer(i); L.passo(pular);
    let s = null, ant = null, dist0 = null; const desl = [0, 0]; const n = 45;
    for (let k = 0; k < n; k++) {
      L.t.avancar(1 / 30); const e = L.eixos(B, i).slice(0, 10), f = L.pes(B, i), { y, z } = a.lista().find((x) => x.id === i);
      if (dist0 === null) dist0 = z;
      s = s ? s.map((p, q) => p.map((v, w) => v + e[q][w] / n)) : e.map((p) => p.map((v) => v / n));
      if (ant) for (let q = 0; q < 4; q += 2) { let m = 9; for (let z = 0; z < 2; z++) if (f[q + z][1] - y < 0.012 && ant[q + z][1] - y < 0.012) m = Math.min(m, Math.hypot(f[q + z][0] - ant[q + z][0], f[q + z][2] - ant[q + z][2])); if (m < 9) desl[q / 2] += m; }
      ant = f;
    }
    const z1 = a.lista().find((x) => x.id === i).z; r.desliza[modo + ' ' + t] = desl.map((x) => +(x / Math.abs(z1 - dist0) * 100).toFixed(1));
    return s;
  };
  const dist = (x, y) => { let m = 0; x.forEach((p, q) => { let d = 0; for (let c = 3; c < 6; c++) d += (p[c] - y[q][c]) ** 2; m += Math.sqrt(d) * 57.3; }); return m / x.length; };
  for (const [nome, fazer, pular] of [['vagar', (i) => a.andar(i, L.PX, L.PZ + 40), 1], ['perseguir', () => a.barulho(L.PX, L.PZ, 60), 1.6]]) {
    const p = TP.filter((t) => nome === 'vagar' || t !== 'sirene').map((t) => jeito(nome, t, fazer, pular)); let menor = 99;
    for (let x = 0; x < p.length; x++) for (let y = x + 1; y < p.length; y++) menor = Math.min(menor, dist(p[x], p[y]));
    r[nome] = +menor.toFixed(1);
  }
  // o golpe pega na mesma hora, seja quem for
  for (const t of TP) if (t !== 'sirene') { // a sirene grita de longe: por conta própria, nunca chega a bater
    L.zerar(3); L.T.sobrevivencia.definir(100, 100); const i = a.por(t, L.PX, L.PZ - 1.9, 0, 'perseguindo', 0); let c = -1, g = -1; const d0 = a.danos();
    for (let k = 0; k < 260 && g < 0; k++) { L.t.avancar(1 / 30); const e = a.lista().find((x) => x.id === i); if (e.estado === 'atacando') { if (c < 0) c = k; } else if (g < 0) c = -1; if (a.danos() > d0) g = k; }
    r.contato[t] = c >= 0 && g >= 0 ? Math.round((g - c) * 1000 / 30) : -1;
  }
  L.T.sobrevivencia.sarar(); L.T.sobrevivencia.definir(100, 100);
  // avista de longe: para, olha, e chega na hora em que chegaria
  L.zerar(3); let i = a.por('andarilho', L.PX, L.PZ - 24, 0, 'parado', 0); a.barulho(L.PX, L.PZ, 60);
  let parou = 0, hes = 0, z0 = null, t = 0, anda = 0;
  for (let k = 0; k < 150; k++) { L.t.avancar(1 / 30); const e = a.lista().find((x) => x.id === i), c = a.corpo(i); if (e.estado !== 'perseguindo') continue; if (z0 === null) z0 = e.z; t += 1 / 30; if (c.hesita > 0) { hes += 1 / 30; if (Math.abs(e.z - z0) < 0.05) parou++; } anda = e.z - z0; }
  r.hesita = +hes.toFixed(2); r.parou = parou; r.media = +(anda / t).toFixed(2);
  L.zerar(3); i = a.por('andarilho', L.PX, L.PZ - 24, 0, 'perseguindo', 0); L.passo(0.3); const w0 = a.lista().find((x) => x.id === i).z; L.passo(4); r.direto = +((a.lista().find((x) => x.id === i).z - w0) / 4).toFixed(2);
  // tropeço: o tronco vai, os joelhos dobram, e a posição não perde um metro sequer
  L.zerar(3); i = a.por('andarilho', L.PX, L.PZ - 24, 0, 'perseguindo', 0); L.passo(1); const topo = () => a.cabeca(i)[1] - a.lista().find((x) => x.id === i).y; let h0 = 9; for (let k = 0; k < 20; k++) { L.t.avancar(1 / 30); h0 = Math.min(h0, topo()); }
  a.tropecar(i); r.tropeco = { pior: 0 }; let h1 = 9; for (let k = 0; k < 24; k++) { const g = L.rodar(B, i, 1); if (g.pior > r.tropeco.pior) r.tropeco = g; h1 = Math.min(h1, topo()); } r.tropeca = [+h0.toFixed(2), +h1.toFixed(2)];
  // esbarrão entre dois
  L.zerar(3); i = a.por('andarilho', L.PX - 0.35, L.PZ - 20, 0, 'perseguindo', 0); const j = a.por('andarilho', L.PX + 0.35, L.PZ - 20, 0, 'perseguindo', 1); let e1 = 0, e2 = 0;
  for (let k = 0; k < 90; k++) { L.t.avancar(1 / 30); const p = a.corpo(i).esbarra, q = a.corpo(j).esbarra; if (Math.abs(p) > Math.abs(e1)) e1 = p; if (Math.abs(q) > Math.abs(e2)) e2 = q; } r.esbarra = [+e1.toFixed(2), +e2.toFixed(2)];
  // água: até 40% mais lento
  L.zerar(3); L.t.teleportar(-757, 560); L.passo(0.2); i = a.por('andarilho', -757, 588, Math.PI, 'parado', 0); a.andar(i, -757, 560); L.passo(0.8); const c0 = a.lista().find((x) => x.id === i); let f = 0, dz = 0, n = 0, za = c0.z;
  for (let k = 0; k < 45; k++) { L.t.avancar(1 / 30); const e = a.lista().find((x) => x.id === i); f = Math.max(f, a.corpo(i).fundo); if (a.corpo(i).fundo > 0.8) { dz += Math.abs(e.z - za); n++; } za = e.z; }
  r.fundo = +f.toFixed(2); r.molhado = n ? +(dz / n * 30).toFixed(2) : -1;
  L.zerar(3); i = a.por('andarilho', L.PX, L.PZ - 40, Math.PI, 'parado', 0); a.andar(i, L.PX, L.PZ - 80); L.passo(0.8); const s0 = a.lista().find((x) => x.id === i).z; L.passo(1.5); r.seco = +(Math.abs(a.lista().find((x) => x.id === i).z - s0) / 1.5).toFixed(2);
  a.limpar(); return r;
});
conferir(tipos.vagar > 5 && tipos.perseguir > 5, `cada tipo anda e persegue de um jeito (os dois mais parecidos diferem ${tipos.vagar}° e ${tipos.perseguir}° em média por parte)`, tipos);
// O andarilho e o blindado arrastam uma perna de propósito; a outra é a que apoia.
// A sirene vagando leva o pé rente ao chão (é o deslizar dela): o começo e o fim do passo contam como arrasto; no apoio o pé fica parado.
conferir(Object.keys(tipos.desliza).every((k) => Math.min(...tipos.desliza[k]) < (k === 'vagar sirene' ? 20 : 13)), `e em cada um o pé que apoia quase não patina (no máximo ${Math.max(...Object.values(tipos.desliza).map((d) => Math.min(...d)))} cm por metro andado)`, tipos.desliza);
conferir(Object.keys(tipos.contato).every((k) => tipos.contato[k] >= 366 && tipos.contato[k] <= 434), `o golpe pega na mesma hora nos quatro tipos que batem (${Object.values(tipos.contato).join(', ')} ms)`, tipos.contato);
conferir(tipos.hesita >= 0.15 && tipos.hesita <= 0.6 && tipos.parou > 3, `quem vê de longe para ${tipos.hesita} s olhando antes de vir`, tipos);
conferir(Math.abs(tipos.media - tipos.direto) < tipos.direto * 0.08, `e chega na mesma hora: ${tipos.media} m/s de média, contra ${tipos.direto} sem parar`, tipos);
conferir(tipos.tropeca[1] < tipos.tropeca[0] - 0.05 && tipos.tropeco.resto <= LIMITE && tipos.tropeco.canela <= 36, `tropeço: a cabeça vai de ${tipos.tropeca[0]} a ${tipos.tropeca[1]} m, sem estalo (${tipos.tropeco.resto}°; o joelho que prende, ${tipos.tropeco.canela}°)`, tipos);
conferir(tipos.esbarra[0] * tipos.esbarra[1] < 0, `esbarrão joga cada um para o seu lado (${tipos.esbarra.join(' e ')})`, tipos.esbarra);
conferir(tipos.fundo > 0.8 && tipos.molhado < tipos.seco * 0.85 && tipos.molhado > tipos.seco * 0.5, `Afogado na água funda: ${tipos.molhado} m/s em vez de ${tipos.seco}`, tipos);

// ── 8. memória ──────────────────────────────────────────────────────────────────────────────
console.log('\n[Memória]');
{
  const cdp = await jogo.pagina.context().newCDPSession(jogo.pagina);
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
  const volta = () => pg(() => {
    const L = window.__lab, G = L.G;
    L.zerar(3);
    for (let k = 0; k < 12; k++) L.af.por('andarilho', L.PX + (k % 4) * 3 - 4, L.PZ - 14 - k, 0, 'perseguindo', k);
    for (let k = 0; k < 6; k++) { G.onAxis(k % 2 ? 0.8 : -0.8, -0.6); L.passo(0.5); L.toque(k % 2 ? 'b' : 'l'); }
    L.zerar(3);
    const i = window.__aguaParada.info(); return { g: i.geometrias, t: i.texturas };
  });
  await volta(); await volta();
  const a = await volta(), h0 = await heap(); await volta(); await volta(); await volta();
  const b = await volta(), h1 = await heap(), kb = Math.round((h1 - h0) / 1024);
  conferir(b.g <= a.g && b.t <= a.t, `geometrias e texturas não crescem (${b.g} e ${b.t})`, { a, b });
  conferir(kb < 200, `a memória do código não cresce (${kb} KB em 4 voltas)`, kb);
}

// ── 9. a morte se vê, e conta uma vez só ────────────────────────────────────────────────────
console.log('\n[Morte]');
{
  const PARTIDA = 'agua-parada.partida.v1';
  const espiar = () => pg((k) => {
    const L = window.__lab; if (!window.__gravou) { const real = Storage.prototype.setItem; window.__gravou = []; Storage.prototype.setItem = function (c, v) { if (c === k) window.__gravou.push(JSON.parse(v)); return real.call(this, c, v); }; }
    window.__gravou.length = 0; void L;
  }, PARTIDA);
  const ferir = () => pg(() => window.__lab.T.sobrevivencia.ferir(400, 'andarilho', window.__lab.PX, window.__lab.PZ - 2));
  const ver = () => pg(() => ({ estado: window.__aguaParada.estado(), gravou: window.__gravou.filter((s) => s.acordar).length, dia: window.__gravou.length ? window.__gravou[window.__gravou.length - 1].relogio.dia : -1, pos: window.__lab.t.posicao() }));
  const acordar = async () => { await esperar(700); await jogo.pagina.click('#tela li[data-i="0"]'); await jogo.estado(['aguardando'], 5000); await jogo.botao('a'); await jogo.estado(['jogando'], 5000); };
  const dia0 = (await pg(() => window.__aguaParada.teste.relogio())).dia;

  // o pior caso: morre com a arma apontada
  await pg(() => { window.__lab.zerar(3); window.__lab.toque('l'); window.__lab.passo(0.4); }); await espiar(); await ferir();
  const queda = await pg(() => {
    const L = window.__lab, B = L.T.boneco(), i = B.ordem.indexOf('cabeca'), p0 = L.t.posicao(), h = [];
    L.t.avancar(1 / 30); L.G.onAxis(0, -1); L.G.onButton('start', true); L.G.onButton('start', false);
    let k = 0, na1 = null; const g = { pior: 0 };
    for (; k < 60 && window.__aguaParada.estado() === 'jogando'; k++) { const x = L.rodar(B, 0, 1); if (x.pior > g.pior) Object.assign(g, x); h.push(B.lugares[i][13] - p0[1]); if (k === 1) na1 = { salvo: window.__gravou.filter((s) => s.acordar).length }; }
    const p1 = L.t.posicao(); L.solta();
    return { ms: Math.round((k + 1) * 1000 / 30), h0: +h[0].toFixed(2), h1: +h[h.length - 1].toFixed(2), g, na1, andou: Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), visivel: B.visivel };
  });
  const fim = await ver();
  conferir(queda.na1.salvo === 1, 'a morte é gravada na hora, antes de o corpo cair', queda.na1);
  conferir(queda.ms >= 1300 && queda.ms <= 1500 && fim.estado === 'morte', `a tela da morte espera ${queda.ms} ms`, { queda, fim });
  conferir(queda.h0 > 1.15 && queda.h1 < 0.5 && queda.visivel, `nesse tempo o corpo cai (cabeça de ${queda.h0} a ${queda.h1} m), à vista`, queda);
  conferir(queda.g.pior <= LIMITE * 1.25, `e cai sem estalo (${queda.g.pior}°, ${queda.g.quem})`, queda.g);
  conferir(queda.andou < 0.6, 'caindo, o analógico e o + não valem', queda.andou);
  conferir(fim.gravou === 1 && fim.dia === dia0 + 1, 'grava uma morte só, um dia a mais', fim);
  await acordar();

  // pausa do Console no meio da queda
  await montarLaboratorio(); await pg(() => window.__lab.zerar(3)); await espiar(); await ferir();
  await pg(() => { window.__lab.passo(0.4); window.PulsyGame.onPause(true); }); await esperar(80);
  const p1 = await ver(); await pg(() => window.PulsyGame.onPause(false)); await esperar(80);
  const p2 = await ver();
  conferir(p1.gravou === 1 && p2.gravou === 1 && p2.estado === 'morte' && p2.dia === dia0 + 2, 'pausa no meio da queda: a morte não se perde nem conta duas vezes', { p1, p2 });
  await acordar();

  // segundo plano no meio da queda
  await montarLaboratorio(); await pg(() => window.__lab.zerar(1)); await espiar(); await ferir();
  await pg(() => {
    window.__lab.passo(0.4);
    Object.defineProperty(document, 'hidden', { value: true, configurable: true }); Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pagehide'));
  });
  await esperar(80);
  await pg(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
  await esperar(80);
  const s = await ver();
  conferir(s.gravou === 1 && s.estado === 'morte' && s.dia === dia0 + 3, 'segundo plano no meio da queda, na 1ª pessoa: idem', s);
  await acordar();
  const v = await pg(() => ({ e: window.__aguaParada.estado(), v: window.__lab.T.sobrevivencia.estado().vida, dia: window.__aguaParada.teste.relogio().dia }));
  conferir(v.e === 'jogando' && v.v > 50 && v.dia === dia0 + 3, 'e acorda de pé, no dia seguinte', v);
}

const erros = jogo.erros();
conferir(erros.length === 0, 'nenhum erro no console', erros.slice(0, 4));
await jogo.fechar();
terminar('animação');
