#!/usr/bin/env node
/**
 * As duas cidades: mapa, fachadas, prédio que só se monta de perto, colisão, custo e envio à placa.
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-cidade.mjs [--cartucho <arquivo>] [--capturas <pasta>] [--parte 1|2|3|4]
 *     partes: 1 = mapa e prédios, 2 = custo na alta, 3 = na média, 4 = na baixa. Sem --parte, tudo (uns 3 minutos).
 */
import { abrir, conferir, terminar, opcao } from './comum.mjs';
const parte = Number(opcao('--parte') || 0);
const jogo = await abrir(), { pg } = jogo;
await jogo.comecar(); await jogo.telaCheia(true);
await pg(() => { const W = window.W = window.__PULSY_TEST__; window.t = window.__aguaParada.teste; W.afogados.ambiente(false); W.afogados.limpar(); W.ataque.pausa(1e9); W.clima.fixar(15, 0); t.qualidade('media'); });

let r;
if (!parte || parte === 1) {
// ── o mapa ──
r = await pg(() => {
  const l = W.predios.lista(), F = W.fachadas.lista(), ids = new Set(l.map((p) => p.id)), urb = F.filter((p) => !p.casca), fech = F.filter((p) => p.casca), bate = [];
  const cx = (p) => { const q = l.find((o) => o.id === p.id); return q; };
  const Q = urb.map(cx).filter(Boolean);
  for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) { const a = Q[i], b = Q[j], d = Math.hypot(a.x - b.x, a.z - b.z); if (d < Math.min(a.hx, a.hz) + Math.min(b.hx, b.hz) - 0.1) bate.push(a.id + '×' + b.id); }
  return { ids: ids.size === l.length, urb: urb.length, fech: fech.length, falta: urb.filter((p) => !p.tris).length, bate, tris: Math.max(...F.map((p) => p.tris[0])), media: F.reduce((s, p) => s + p.tris[0], 0) / F.length };
});
conferir(r.ids && r.urb >= 150 && r.fech >= 250 && !r.falta, 'as cidades têm mais de 150 prédios em que se entra e 250 fechados, cada um com id próprio', r);
conferir(!r.bate.length, 'nenhum prédio em que se entra está dentro de outro', r.bate);
conferir(r.media < 70 && r.tris < 260, 'de longe um prédio custa poucas dezenas de triângulos', { media: Math.round(r.media), pior: r.tris });

// ── de longe fachada, de perto o prédio ──
r = await pg(() => {
  const u = W.fachadas.lista().filter((p) => !p.casca && /^cid-/.test(p.id)), p = u.find((q) => Math.hypot(q.x - 300, q.z - 120) < 40) || u[0], o = {};
  t.teleportar(p.x + 170 > 610 ? p.x - 170 : p.x + 170, 124); t.avancar(3); o.longe = W.fachadas.lista().find((q) => q.id === p.id).some;
  const portas0 = W.predios.portas().filter((q) => q.id.indexOf(p.id + ':') === 0).length;
  t.teleportar(p.x, 124); t.avancar(6); W.cenario.terminar(); t.avancar(0.6);
  o.perto = W.fachadas.lista().find((q) => q.id === p.id); o.portas = [portas0, W.predios.portas().filter((q) => q.id.indexOf(p.id + ':') === 0).length]; o.rec = W.recipientes.lista().filter((q) => q.predio === p.id).length; o.id = p.id; o.d = Math.hypot(p.x - t.posicao().x, p.z - t.posicao().z);
  return o;
});
conferir(r.longe === false && r.portas[0] === 0, 'de longe o prédio é só a fachada', r);
conferir(r.portas[1] > 0 && r.rec > 0, 'de perto ele tem porta e o que vasculhar', r);

// ── todo prédio em que se entra: monta, tem porta de fora que abre e sala livre atrás dela ──
r = await pg(() => {
  const ruim = [], tudo = W.fachadas.lista().filter((p) => !p.casca), arqs = {}; let n = 0;
  for (const p of tudo) { arqs[p.arq] = (arqs[p.arq] || 0) + 1; if (arqs[p.arq] > 2) continue; n++;
    t.teleportar(p.x, p.z); t.avancar(0.5); for (let k = 0; k < 14; k++) t.avancar(0.25); W.cenario.terminar(); t.avancar(0.3);
    const P = W.predios.portas().filter((q) => q.id.indexOf(p.id + ':') === 0), R = W.recipientes.lista().filter((q) => q.predio === p.id); if ((!P.length && !/^tenda-/.test(p.arq)) || (!R.length && !/usina|guarita|tenda-fechada/.test(p.arq))) /* tenda se entra pela aba, sem porta; a fechada é só a lona */ ruim.push([p.id, p.arq, P.length, R.length]); }
  return { ruim, n, arqs };
});
conferir(!r.ruim.length, `os ${Object.keys(r.arqs).length} tipos de prédio montam com porta (menos as tendas) e recipientes`, r.ruim);

// ── fechado é sólido ──
r = await pg(() => {
  const p = W.fachadas.lista().filter((q) => q.casca && Math.hypot(q.x - 300, q.z - 120) < 90)[0]; t.teleportar(p.x > 300 ? p.x - 12 : p.x + 12, p.z); t.avancar(0.6);
  return { x: p.x, z: p.z, livre: W.colisao ? W.colisao.livre(p.x, p.z, 0.3) : null };
});
conferir(r.livre !== true, 'prédio fechado é sólido', r);

}

// ── o que se vê e o que custa ──
const TETO = { alta: [60, 80000], media: [48, 55000], baixa: [36, 38000] }, LUGAR = { cruzamento: [300, 120], comercio: [330, 2], baixo: [302, 250], praca: [262, 150], leste: [560, 120], distrito: [518, 600], usina: [680, 625] };
const estouro = [];
for (const q in TETO) { if (parte && { alta: 2, media: 3, baixa: 4 }[q] !== parte) continue; const l = [];
  for (const n in LUGAR) { const v = await pg(([x, z, q]) => { t.qualidade(q); t.teleportar(x, z); t.avancar(2.5); W.cenario.terminar(); t.avancar(0.5); let c = 0, m = 0; for (let i = 0; i < 8; i++) { t.olharPara(i * Math.PI / 4, 0.05, 3); t.avancar(0.2); const d = t.quemDesenha(); let a = 0, b = 0; for (const k in d) { a += d[k][0]; b += d[k][1]; } c = Math.max(c, a); m = Math.max(m, b); } return [c, m]; }, [...LUGAR[n], q]);
    l.push(`${n} ${v[0]}/${(v[1] / 1000).toFixed(1)}`); if (v[0] > TETO[q][0] || v[1] > TETO[q][1]) estouro.push([q, n, ...v]); }
  console.log(`  · ${q} (chamadas/mil triângulos): ${l.join(' · ')}`); }
if (parte !== 1) conferir(!estouro.length, 'as cidades cabem no teto de chamadas e triângulos nas três qualidades', estouro);

if (!parte || parte === 3) {
await pg(() => { t.qualidade('media'); t.teleportar(262, 124); t.olharPara(-1.5, 0.06, 3); t.avancar(4); }); await jogo.capturar('cidade-avenida.png');
await pg(() => { t.teleportar(690, 640); t.olharPara(0.2, 0.0, 3); t.avancar(4); }); await jogo.capturar('distrito-usina.png');
}
conferir(!jogo.erros().length, 'sem erro na página', jogo.erros().slice(0, 4));
await jogo.fechar(); terminar('cidade');
