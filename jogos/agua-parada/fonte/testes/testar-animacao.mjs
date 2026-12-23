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
      let pior = 0, quem = '', quando = -1, ant = L.eixos(B, i);
      for (let k = 0; k < n; k++) {
        if (fazer) fazer(k);
        t.avancar(1 / 30);
        const at = L.eixos(B, i), g = L.giros(ant, at);
        g.forEach((x, q) => { if (x > pior) { pior = x; quem = String(B.ordem[q]); quando = k; } });
        ant = at;
      }
      return { pior: +pior.toFixed(1), quem, quando };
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
conferir(af.acordar.pior <= LIMITE, `parado → perseguindo sem estalo (${af.acordar.pior}°, ${af.acordar.quem})`, af.acordar);
conferir(af.contato >= 366 && af.contato <= 434, `o golpe do Afogado pega ${af.contato} ms depois de começar`, af.contato);
conferir(af.cabeca > 8 && af.tronco > 5, `tiro na cabeça e no tronco mexem o corpo em menos de 170 ms (${af.cabeca}° e ${af.tronco}°)`, af);
conferir(af.alturas[1] > 0.7 && af.alturas[4] < 0.5, `a queda passa pelo meio (cabeça a ${af.alturas.join(' → ')} m)`, af.alturas);
conferir(af.levantar.pior <= LIMITE * 1.25, `deitado → levantar → andar sem estalo (${af.levantar.pior}°, ${af.levantar.quem})`, af.levantar);

// ── 5. memória ──────────────────────────────────────────────────────────────────────────────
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

// ── 6. a morte se vê, e conta uma vez só ────────────────────────────────────────────────────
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
  conferir(queda.h0 > 1.2 && queda.h1 < 0.5 && queda.visivel, `nesse tempo o corpo cai (cabeça de ${queda.h0} a ${queda.h1} m), à vista`, queda);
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
