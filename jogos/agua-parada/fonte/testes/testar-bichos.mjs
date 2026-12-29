#!/usr/bin/env node
/**
 * Bichos (63), o que se mexe no ar (49) e o vento no capim (43): nascem fora da vista, fogem, não atravessam
 * parede nem água funda, avisam de Afogado, não vazam e cabem no orçamento.
 *
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-bichos.mjs
 */
import { abrir, conferir, esperar, terminar } from './comum.mjs';

const jogo = await abrir({ largura: 828, altura: 411, escala: 1 }), pg = jogo.pg;
conferir(await jogo.comecar(), 'a partida começa');
const programas0 = await pg(() => window.__aguaParada.info().programas);
await pg(() => {
  const a = window.__PULSY_TEST__.afogados; a.ambiente(false); a.limpar();
  window.requestAnimationFrame = () => 0;                     // daqui em diante o tempo só anda pela mão do teste
  // e não se pinta nada: aqui se conta e se mede (as chamadas são contadas antes da placa de vídeo)
  const P = window.WebGL2RenderingContext.prototype; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) P[k] = () => {};
  // o jogador do teste não morre de sede nem de queda no meio da volta
  const t = window.__aguaParada.teste, s = window.__PULSY_TEST__.sobrevivencia, anda = t.avancar; window.__parou = 0;
  t.avancar = (d) => { s.definir(100, 100); s.barras(100, 100); anda(d); if (window.__aguaParada.estado() !== 'jogando' && !window.__parou) window.__parou = [window.__aguaParada.estado(), s.estado().causa, t.posicao()]; };
  window.__sons = []; window.__PULSY_TEST__.bichos.ouvir((n, x, z) => window.__sons.push([n, x, z]));
  window.__aguaParada.teste.qualidade('media');
  window.__PULSY_TEST__.clima.fixar(16, 0);                     // tarde seca o teste todo; a noite e a chuva têm a parte delas
});
await esperar(200);
const B = (f, a) => pg(f, a);

console.log('\n[Quem mora onde]');
const ninhos = await B(() => window.__PULSY_TEST__.bichos.ninhos());
const por = {}; for (const n of ninhos) por[n.e] = (por[n.e] || 0) + 1;
conferir(['cao', 'galinha', 'boi', 'cavalo', 'ave', 'garca'].every((e) => por[e] > 2), `seis espécies com lugar certo no mapa (${JSON.stringify(por)})`, por);
conferir(ninhos.filter((n) => n.fio).length > 10, `há bandos nos fios (${ninhos.filter((n) => n.fio).length})`);
const iguais = await B(() => { const W = window.__PULSY_TEST__.bichos, t = window.__aguaParada.teste, ver = () => { t.teleportar(300, 700); t.teleportar(-690, 545); t.avancar(0.1); return [...new Set(W.lista().map((b) => b.ninho))].sort().join(); }; return [ver(), ver()]; });
conferir(iguais[0] === iguais[1] && iguais[0].length > 5, 'o mesmo lugar tem sempre os mesmos moradores', iguais);

console.log('\n[Nascem e somem fora da vista]');
const volta = await B(() => {
  const W = window.__PULSY_TEST__, b = W.bichos, t = window.__aguaParada.teste, r = { nasceram: 0, pousando: 0, aVista: [], sumiram: 0, sumiuAVista: [], max: 0, proibidos: [], maior: 0 };
  t.teleportar(-760, 560); t.avancar(0.1);
  const rota = [[-700, 560], [-560, 420], [-600, 262], [-430, 262], [-430, 100], [-420, -120], [-300, 340], [-690, 500]];
  let x = -760, z = 560, antes = new Map(b.lista().map((q) => [q.id + '/' + q.ninho, q])), k = 0; const longe = 95;
  for (const [ax, az] of rota) for (let L = Math.hypot(ax - x, az - z); L > 4; L = Math.hypot(ax - x, az - z)) {
    x += (ax - x) / L * 3.2; z += (az - z) / L * 3.2; k++;       // 6 m/s em saltos de 3,2 m (menos de 3 o jogo entende como queda), olhando para os lados
    t.olharPara(Math.atan2(-(ax - x), -(az - z)) + Math.sin(k * 0.12) * 1.2, 0.05, 1);
    W.ambienteAndar(x, z); t.avancar(0.5334);
    const agora = new Map(b.lista().map((q) => [q.id + '/' + q.ninho, q]));
    for (const [c, q] of agora) { if (q.proibido) r.proibidos.push([q.especie, q.estado, q.x, q.z]); if (!antes.has(c)) { r.nasceram++; if (q.estado === 'pousa') r.pousando++; if (q.dist < longe - 3 && !b.escondido(q.x, q.z, -1.5)) r.aVista.push([q.especie, q.estado, Math.round(q.dist)]); } }
    for (const [c, q] of antes) if (!agora.has(c)) { r.sumiram++; if (Math.hypot(q.x - x, q.z - z) < longe - 3 && !b.escondido(q.x, q.z, -1.5)) r.sumiuAVista.push([q.especie, q.estado, Math.round(q.dist)]); }
    antes = agora; r.max = Math.max(r.max, agora.size);
  }
  r.km = k * 3.2 / 1000; return r;
});
conferir(volta.nasceram > 40 && !volta.aVista.length, `em ${volta.km.toFixed(1)} km a pé nasceram ${volta.nasceram} (${volta.pousando} chegando voando), nenhum à vista`, volta.aVista.slice(0, 6));
conferir(volta.sumiram > 20 && !volta.sumiuAVista.length, `e os ${volta.sumiram} que sumiram já estavam longe ou às costas`, volta.sumiuAVista.slice(0, 6));
conferir(!volta.proibidos.length && volta.max <= 34, `ninguém pisou em casa nem em água funda; até ${volta.max} de uma vez`, volta.proibidos.slice(0, 5));

console.log('\n[Medo]');
const medo = await B(() => {
  const W = window.__PULSY_TEST__, b = W.bichos, t = window.__aguaParada.teste, r = {};
  b.ambiente(false); t.teleportar(-668, 600); t.avancar(0.2); const p = t.posicao();
  for (const e of ['cao', 'galinha', 'boi', 'cavalo', 'ave', 'garca']) {
    b.limpar(); b.por(e, p[0] + 13, p[2], 0, 1); t.avancar(0.5); const a = b.lista()[0]; b.barulho(p[0], p[2], 60, 'pistola'); t.avancar(2.6);
    const d = b.lista()[0]; r[e] = [Math.round(a.dist), d ? Math.round(Math.hypot(d.x - p[0], d.z - p[2])) : 99, d ? d.estado : 'sumiu', d ? +(d.y - a.y).toFixed(1) : 0];
  }
  // bicho encurralado às vezes contorna o obstáculo e volta um pouco (uns 3% das fugas): uma só não prova nada, valem cinco
  r.fugas = {}; for (const e of ['cao', 'galinha', 'boi', 'cavalo']) { r.fugas[e] = []; for (let k = 0; k < 5; k++) {
    b.limpar(); b.por(e, p[0] + 13, p[2], 0, 1); t.avancar(0.5); b.barulho(p[0], p[2], 60, 'pistola'); t.avancar(2.6); const d = b.lista()[0]; r.fugas[e].push(d ? Math.round(Math.hypot(d.x - p[0], d.z - p[2])) : 99); } }
  // passo: agachado chega perto, correndo levanta o bando
  const chegar = (v) => { b.limpar(); for (let i = 0; i < 5; i++) b.por('ave', p[0] + 20, p[2] + i * 0.4, 0, 1); W.ambienteAndar(p[0], p[2]); let d = 20; for (; d > 1; d -= v / 30) { W.ambienteAndar(p[0] + 20 - d, p[2]); t.avancar(1 / 30); if (b.lista().every((q) => q.estado === 'espera' || q.estado === 'voa')) break; } return +d.toFixed(1); };
  r.andando = chegar(3);
  // longe do barulho ninguém se mexe
  b.limpar(); b.por('boi', p[0] + 13, p[2], 0, 1); b.barulho(p[0] + 13, p[2] + 60, 60, 'pistola'); r.longe = b.lista()[0].estado;
  // o passo do jogador, no evento, não espanta sozinho: vale a distância
  b.barulho(p[0] + 13, p[2] + 5, 14, 'passo'); r.passo = b.lista()[0].estado;
  return r;
});
for (const e of ['cao', 'galinha', 'boi', 'cavalo']) conferir(medo.fugas[e].filter((d) => d > 16).length >= 4, `${e}: tiro a 13 m, em cinco vezes correu para ${medo.fugas[e].join(', ')} m`, medo.fugas[e]);
for (const e of ['ave', 'garca']) conferir(medo[e][1] > medo[e][0] + 5 && medo[e][3] > 3, `${e}: levantou voo (${medo[e][3]} m de altura, a ${medo[e][1]} m)`, medo[e]);
conferir(medo.andando > 2.5 && medo.andando < 8, `o bando levanta com o jogador a ${medo.andando} m`, medo.andando);
conferir(medo.longe === 'calmo' && medo.passo === 'calmo', 'barulho distante e passo ao longe não assustam', medo);

console.log('\n[Formas e poses]');
const formas = await B(() => {
  const W = window.__PULSY_TEST__, b = W.bichos, t = window.__aguaParada.teste, r = { tri: b.info().tri, montagem: b.info().montagemMs, nivel: [], pose: {} }; W.afogados.limpar(); t.qualidade('alta'); W.clima.fixar(10, 'limpo');
  t.teleportar(-690, 575); t.olharPara(0, 0, 3); t.avancar(0.5); const p = t.posicao(); b.ambiente(false); b.estatua(true);
  for (const d of [4, 12, 40]) { b.limpar(); const i = b.por('cao', p[0], p[2] - d, 0, 0, 0); t.avancar(0.3); r.nivel.push(b.lista().find((q) => q.id === i).nivel); }
  for (const [n, ato] of [['senta', 2], ['deita', 3], ['coca', 4]]) { b.limpar(); const i = b.por('cao', p[0], p[2] - 6, 0, ato, 0); t.avancar(1.6); const a = b.canais(i), m = []; for (let k = 0; k < 8; k++) { t.avancar(1 / 30); m.push(b.canais(i)[16 + 11]); } r.pose[n] = { p: b.info().poses(i), y: a[1] - b.lista()[0].y, inclina: a[4], mexe: Math.max(...m) - Math.min(...m) }; }
  b.limpar(); b.estatua(false); b.ambiente(true); r.arv = [0, 1, 2, 3, 4].map((v) => [W.arvore('arvore', v), W.arvore('arvore-longe', v)]); return r;
});
conferir(formas.tri.every((q) => q[0] > q[1] * 1.8 && q[1] > q[2] * 1.8), 'cada bicho tem três formas, cada uma bem mais leve que a anterior', formas.tri.filter((q, i) => [0, 3, 10, 15, 16, 30].includes(i)));
conferir(formas.nivel.join() === '0,1,2', `o cão a 4, 12 e 40 m usa as formas ${formas.nivel.join(', ')}`, formas.nivel);
conferir(formas.tri[0][1] + 2 <= 780, 'a forma de perto do cão cabe na qualidade baixa', formas.tri[0]);
conferir(formas.montagem < 250, `os bichos se montam em ${Math.round(formas.montagem)} ms`, formas.montagem);
conferir(formas.pose.senta.p[0] > 0.98 && formas.pose.senta.inclina < -0.7 && formas.pose.deita.p[1] > 0.98 && formas.pose.deita.y < -0.24 && formas.pose.senta.mexe < 0.02 && formas.pose.coca.mexe > 0.1, 'o cão senta, deita no chão e coça a orelha com a pata de trás', formas.pose);
conferir(formas.arv.every((q) => q[0].placa === 0 && q[1].placa === 0) && formas.arv[2][0].folhas >= 40, 'nenhuma folha ou flor lê o canto do tronco (o ipê não vira placa)', formas.arv);
conferir(formas.arv.every((q) => q[0].triangulos <= 430 && q[1].triangulos <= 210), 'árvore até 430 triângulos de perto e 210 de longe', formas.arv.map((q) => q.map((a) => a.triangulos)));

console.log('\n[Aviso de Afogado]');
const aviso = await B(() => {
  const W = window.__PULSY_TEST__, b = W.bichos, t = window.__aguaParada.teste, A = W.afogados, r = {};
  b.limpar(); A.limpar(); t.teleportar(-585, 263); const p = t.posicao(); const i = b.por('cao', p[0] + 3, p[2], 0, 0); t.avancar(0.5); r.antes = b.lista()[0].estado;
  A.por('andarilho', p[0] + 21, p[2] + 1, -1.57, 'parado'); window.__sons.length = 0; t.avancar(3); const c = b.lista()[0];
  r.depois = c.estado; r.latidos = window.__sons.filter((s) => s[0] === 'cao-late').length; r.rumo = Math.abs(Math.atan2(Math.sin(c.rumo - Math.PI / 2), Math.cos(c.rumo - Math.PI / 2)));
  const L = A.lista()[0]; A.limpar(); A.por('andarilho', c.x + 4, c.z, -1.57, 'parado'); t.avancar(1.5); const d = b.lista()[0]; r.fugiu = Math.hypot(d.x - c.x - 4, d.z - c.z);
  A.limpar(); t.avancar(9); r.calmou = b.lista()[0].estado;
  // galinha e bando também denunciam
  b.limpar(); for (let k = 0; k < 4; k++) b.por('ave', p[0] - 6, p[2] + k * 0.5, 0, 1); window.__sons.length = 0; A.por('andarilho', p[0] - 12, p[2], 1.57, 'parado'); t.avancar(0.8); r.bando = [b.lista().map((q) => q.estado).join(), window.__sons.map((s) => s[0]).join()]; A.limpar();
  return r;
});
conferir(aviso.antes !== 'late' && aviso.depois === 'late' && aviso.latidos >= 2 && aviso.rumo < 0.4, `o cão late virado para o Afogado a 18 m (${aviso.latidos} latidos em 3 s)`, aviso);
conferir(aviso.fugiu > 6 && aviso.calmou !== 'late', 'foge se ele chega perto e se acalma quando some', aviso);
conferir(/voa/.test(aviso.bando[0]) && /bando-voa/.test(aviso.bando[1]), 'o bando levanta voo quando o Afogado chega', aviso.bando);

console.log('\n[Paredes]');
const parede = await B(() => {
  const W = window.__PULSY_TEST__, b = W.bichos, C = W.colisao, t = window.__aguaParada.teste, r = { passos: 0, furou: [], proibidos: 0, voando: 0 }, s = {};
  b.ambiente(true); const fim = [[-697, 540], [-545, 262], [-428, 262], [-420, 180]];
  for (const [x, z] of fim) {
    t.teleportar(x, z); t.avancar(0.3); const p = t.posicao();
    for (let k = 0; k < 6; k++) { b.por('galinha', x + 4 - k * 1.5, z - 3 + (k % 3) * 3, k, 1); b.por('cao', x - 5, z + k, 0, 0); if (k < 5) b.por('ave', x - 2 + k, z + 3, 0, 1); }
    let antes = new Map(b.lista().map((q) => [q.id + '/' + q.ninho, q]));
    for (let k = 0; k < 210; k++) {
      if (k % 45 === 5) b.barulho(x + Math.sin(k) * 9, z + Math.cos(k) * 9, 60, 'pistola');
      t.avancar(1 / 30);
      const L = b.lista(), agora = new Map(L.map((q) => [q.id + '/' + q.ninho, q]));
      for (const q of L) {
        if (q.proibido) r.proibidos++;
        const a = antes.get(q.id + '/' + q.ninho); if (!a) continue;
        const dx = q.x - a.x, dy = q.y - a.y, dz = q.z - a.z, d = Math.hypot(dx, dy, dz); if (d < 0.004) continue;
        r.passos++; if (q.estado === 'voa') r.voando++;
        // quem anda sobe degrau de 0,45 m: olha-se acima disso. Reto de um ponto ao outro; dobrou a quina no meio do passo? então há um desvio curto que passa
        const cima = q.estado === 'voa' || q.estado === 'pousa' ? 0.15 : 0.5, barra = (p, q) => { const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], u = Math.hypot(ux, uy, uz) || 1, h = C.raio(p[0], p[1] + cima, p[2], ux / u, uy / u, uz / u, u, s); return h && h.tipo !== 'terreno' && h.tipo !== 'terra' && h.dist > 0 ? h.tipo : ''; };
        const A = [a.x, a.y, a.z], Z = [q.x, q.y, q.z], h = d < 2 ? barra(A, Z) : 'salto', lado = (k) => { const M = [(a.x + q.x) / 2 - dz / d * k, (a.y + q.y) / 2, (a.z + q.z) / 2 + dx / d * k]; return !barra(A, M) && !barra(M, Z); };
        if (h && (d >= 2 || !(lado(0.3) || lado(-0.3)))) r.furou.push([q.especie, q.estado, h, d.toFixed(2), a.x.toFixed(2), a.y.toFixed(2), a.z.toFixed(2)]);
      }
      antes = agora;
    }
  }
  return r;
});
conferir(parede.passos > 3000 && parede.voando > 200 && !parede.furou.length, `${parede.passos} passos em volta das casas, sob tiros, e nenhum atravessou parede (${parede.voando} voando)`, { n: parede.furou.length, L: parede.furou.slice(0, 6) });
conferir(parede.proibidos === 0, 'nem entrou em casa', parede.proibidos);

console.log('\n[Orçamento]');
const LUGARES = [['começo', -760, 700], ['sítio', -690, 545], ['pasto', -652, 470], ['fazenda', -440, -180], ['açude', -757, 612], ['praça', -424, 268], ['vila', -575, 260], ['cidade', 300, 165]];
const TETO = { alta: [2, 6000], media: [2, 3000], baixa: [2, 800] };
for (const q of ['alta', 'media', 'baixa']) {
  const r = await B(([L, q]) => {
    const t = window.__aguaParada.teste, b = window.__PULSY_TEST__.bichos, R = { d: 0, t: 0, onde: '', quantos: 0 }; t.qualidade(q);
    for (const [n, x, z] of L) { t.teleportar(x, z); t.avancar(1); for (let k = 0; k < 12; k++) { t.olharPara(k * Math.PI / 6, 0.08, 1); const Q = t.quemDesenha(); let d = 0, tr = 0; for (const c in Q) if (/^(bichos|ar) /.test(c)) { d += Q[c][0]; tr += /^bichos/.test(c) ? b.info().triangulos : Q[c][1] - (52 + 49 + 68 + 70); } if (tr > R.t) { R.t = tr; R.onde = n; } R.d = Math.max(R.d, d); R.quantos = Math.max(R.quantos, b.info().desenhados); } }
    return R;
  }, [LUGARES, q]);
  conferir(r.d <= TETO[q][0] && r.t <= TETO[q][1] && r.quantos > 3, `${q}: ${r.d} chamadas (com a do ar), ${r.t} triângulos a mais no pior ponto (${r.onde}), até ${r.quantos} bichos à vista`, r);
}
const custo = await B(() => { const t = window.__aguaParada.teste, b = window.__PULSY_TEST__.bichos; t.qualidade('media'); let m = 0; for (const [x, z] of [[-690, 545], [-424, 268], [-575, 260]]) { t.teleportar(x, z); t.avancar(3); m = Math.max(m, b.info().custoMs); } return m; });
conferir(custo < 0.4, `JavaScript dos bichos: ${custo.toFixed(3)} ms por quadro`, custo);

console.log('\n[Hora e chuva]');
const hora = await B(() => {
  const W = window.__PULSY_TEST__, b = W.bichos, t = window.__aguaParada.teste, r = {}, S = window.__sons;
  const em = (h, c, x, z, s) => { W.clima.fixar(h, c); t.teleportar(300, 700); t.avancar(0.1); t.teleportar(x, z); t.avancar(0.2); S.length = 0; t.avancar(s); const n = {}; for (const q of S) n[q[0]] = (n[q[0]] || 0) + 1; const L = {}; for (const q of b.lista()) L[q.especie] = (L[q.especie] || 0) + 1; return { ar: W.arVivo.ja(), n, L }; };
  r.tarde = em(16, 0, -690, 545, 20); r.noite = em(23, 0, -690, 545, 20); r.manha = em(5.6, 0, -690, 545, 40);
  r.seco = em(14, 0, -757, 606, 40); r.chuva = em(14, 0.6, -757, 606, 40); r.temporal = em(14, 'tempestade', -757, 606, 5); W.clima.fixar(16, 0); W.arVivo.ja(); return r;
});
conferir(hora.tarde.ar.ceu === 1 && hora.noite.ar.ceu === 0 && hora.temporal.ar.ceu === 0, 'urubu plana de dia; à noite e na tempestade, não', hora);
conferir(hora.noite.ar.noite === 1 && hora.tarde.ar.noite === 0 && hora.temporal.ar.noite === 0, 'vagalume só na noite seca');
conferir(hora.tarde.L.ave > 0 && !hora.noite.L.ave && !hora.noite.L.galinha && !hora.temporal.L.ave && !hora.noite.n.passarinho, 'bando e galinha se recolhem à noite, e o bando na tempestade', [hora.tarde.L, hora.noite.L, hora.temporal.L]);
conferir(hora.manha.n.galo >= 2 && !hora.noite.n.galo, `o galo canta ao amanhecer (${hora.manha.n.galo} em 40 s), não à noite`, hora.manha.n);
conferir((hora.chuva.n.sapo || 0) > 2 * (hora.seco.n.sapo || 0) + 5, `sapo na chuva: ${hora.chuva.n.sapo} coaxos em 40 s, contra ${hora.seco.n.sapo || 0} no seco`, hora.chuva.n);
conferir(!(await B(() => window.__PULSY_TEST__.clima.faltou())).some((f) => /^(ar|capim|arbusto):/.test(f)), 'o clima encontrou no ar e no capim tudo o que troca', await B(() => window.__PULSY_TEST__.clima.faltou()));

console.log('\n[Quatro voltas pelo mapa]');
const vazou = await B(() => {
  const W = window.__PULSY_TEST__, t = window.__aguaParada.teste, V = [], pontos = [[-690, 545], [-424, 268], [-440, -180], [300, 165], [560, 640], [-300, 352]];
  for (let v = 0; v < 5; v++) { for (const [x, z] of pontos) { t.teleportar(x, z); t.avancar(1.2); } t.teleportar(-690, 545); W.bichos.limpar(); const i = window.__aguaParada.info(); V.push([i.geometrias, i.texturas, i.programas, W.colisao.total(), W.bichos.info().vivos]); }
  return V;
});
conferir(vazou.slice(1).every((v) => v.every((n, k) => n <= vazou[1][k])), 'geometrias, texturas, programas e formas de colisão não crescem', vazou);
conferir(vazou[4][2] <= programas0 && vazou[4][4] === 0, `nada compila no meio do jogo (${programas0} programas)`, [programas0, vazou[4]]);

console.log('\n[Desligar]');
const fora = await B(() => { const W = window.__PULSY_TEST__, b = W.bichos, t = window.__aguaParada.teste; t.teleportar(-690, 545); t.avancar(0.3); const antes = b.info().vivos; b.ambiente(false); t.avancar(1); t.teleportar(-424, 268); t.avancar(1.5); const i = b.info(), Q = Object.keys(t.quemDesenha()).filter((k) => /^bichos/.test(k)).length; b.ambiente(true); t.avancar(1); return { antes, vivos: i.vivos, Q, volta: b.info().vivos }; });
conferir(fora.antes > 3 && fora.vivos === 0 && fora.Q === 0 && fora.volta > 3, 'ambiente(false) some com todos e com a chamada; ambiente(true) traz de volta', fora);

const parou = await B(() => window.__parou);
conferir(!parou, 'a partida não parou no meio do teste', parou);
const erros = jogo.erros(), viol = await jogo.violacoes();
conferir(!erros.length && !viol.length, 'nenhum erro no console nem violação da CSP', { erros: erros.slice(0, 5), viol });
await jogo.fechar();
terminar('testar-bichos');
