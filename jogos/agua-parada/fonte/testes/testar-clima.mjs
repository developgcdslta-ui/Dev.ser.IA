#!/usr/bin/env node
/**
 * Clima: relógio, luz de cada hora, chuva, luzes da noite, lanterna, eventos e gravação.
 *
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-clima.mjs [--capturas <pasta>]
 */
import { abrir, conferir, terminar } from './comum.mjs';

const jogo = await abrir({ largura: 828, altura: 411, escala: 1 });
const { pg } = jogo;
const T = (nome, ...a) => pg(([n, args]) => window.__aguaParada.teste[n](...args), [nome, a]);
const C = (nome, ...a) => pg(([n, args]) => window.__PULSY_TEST__.clima[n](...args), [nome, a]);
const info = () => pg(() => window.__aguaParada.info());
/** Cor média (0..255) da tela, por faixa: [céu, meio, chão]. */
const cores = () => pg(() => window.__PULSY_TEST__.ambienteCores());
const media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const claro = (c) => c.map((x) => (x[0] + x[1] + x[2]) / 3);
conferir(await jogo.comecar(), 'a partida começa');
await jogo.telaCheia(true);
await pg(() => { const a = window.__PULSY_TEST__.afogados; a.ambiente(false); a.limpar(); window.__ev = []; });
await T('qualidade', 'media');
let e = await C('estado');
conferir(e.dia === 1 && e.hora >= 16.5 && e.hora < 16.8 && e.estado === 'limpo' && e.escuro === 0, 'partida nova: 16:30 do dia 1, céu limpo', e);
conferir((await C('faltou')).length === 0, 'todo material que escreve cor própria aprendeu a hora', await C('faltou'));

// O que deixa a tempestade leve na placa: se um trecho mudar de texto, a troca não acha o lugar e o peso volta calado.
await T('teleportar', -650, 689); await T('avancar', 0.4);
const fontes = await pg(() => {
  const gl = document.getElementById('jogo').getContext('webgl2'), usar = gl.useProgram, L = new Set();
  gl.useProgram = function (p) { if (p) L.add(p); return usar.call(gl, p); };
  window.__PULSY_TEST__.ambienteCores(); delete gl.useProgram;
  return Array.from(L).map((p) => gl.getAttachedShaders(p).map((s) => gl.getShaderSource(s)).filter((t) => /gl_FragColor|pc_fragColor/.test(t)).join('')).filter((t) => /texSombra/.test(t) && /LAMBERT/.test(t))
    .map((t) => ({ estrada: /sampler2DArray pisos/.test(t), fim: /vNevoa \) >= fogFar/.test(t), leve: (t.match(/textureLod\( texSolo/g) || []).length, junta: /0\.35 \+ junta;/.test(t), grossa: /texture2D\( texSolo, vXZ \* 0\.(031|17|63)/.test(t) }));
});
const chao = fontes.filter((f) => !f.estrada), pista = fontes.filter((f) => f.estrada);
conferir(chao.length > 0 && chao.every((f) => f.fim && f.leve === 5 && !f.grossa), 'o chão sai na névoa e lê o molhado pela leitura simples', fontes);
conferir(pista.length > 0 && pista.every((f) => f.fim && f.leve === 4 && !f.grossa && f.junta), 'a estrada também, e a água ainda corre na sarjeta', fontes);

console.log('\n— Relógio');
const h0 = (await C('estado')).hora;
await T('avancar', 30);
e = await C('estado');
conferir(Math.abs(e.hora - h0 - 0.5) < 0.02, `1 hora de jogo por minuto (${(e.hora - h0).toFixed(3)} h em 30 s)`, e);
await T('relogio', 1, 23.95);
const virou = await pg(() => {
  const t = window.__aguaParada.teste, r = [];
  t.avancar(6); r.push(t.relogio()); t.relogio(2, 5.98); t.avancar(3); r.push(document.getElementById('aviso').textContent); return r;
});
conferir(virou[0].dia === 2 && virou[0].hora < 0.2, 'à meia-noite o dia vira', virou[0]);
conferir(/Dia 2/.test(virou[1]), 'às 6h o jogo anuncia o dia', virou[1]);

console.log('\n— A luz de cada hora');
await C('fixar', 16.5); await T('teleportar', -700, 575); await T('olharPara', 0.15, 0.1, 3); await T('avancar', 0.4); await T('olharPara', 0.15, 0.1, 3);
const programas = (await info()).programas, chamadas = (await info()).desenhos, luz = {}, fases = {};
for (const h of [0, 4.39, 4.41, 5.5, 7, 7.99, 8.01, 12, 16.5, 18.25, 19.5, 21.7]) {
  fases[h] = await C('fixar', h); await T('avancar', 0.3); await T('olharPara', 0.15, 0.1, 3); luz[h] = claro(await cores());
}
const min = Math.min(...Object.values(luz).map((c) => Math.min(...c)));
conferir(fases[5.5] === 'amanhecer' && fases[12] === 'dia' && fases[16.5] === 'tarde' && fases[18.25] === 'por-do-sol' && fases[0] === 'noite', 'as cinco fases do dia', fases);
conferir(media(luz[0]) < media(luz[16.5]) * 0.55, 'à meia-noite céu e chão ficam bem mais escuros que às 16:30', { noite: luz[0], tarde: luz[16.5] });
conferir(min > 14, `e nenhuma hora vira breu: a faixa mais escura fica em ${min.toFixed(0)} de 255`, luz);
const salto = (a, b) => Math.max(...luz[a].map((x, i) => Math.abs(x - luz[b][i])));
conferir(salto(4.39, 4.41) < 3 && salto(7.99, 8.01) < 3, 'a luz troca de lado (4h24 e 8h) sem salto na tela', [salto(4.39, 4.41), salto(7.99, 8.01)]);
const passo = await pg(() => { // de 6 em 6 minutos, nada muda de repente
  const W = window.__PULSY_TEST__.clima, t = window.__aguaParada.teste; let pior = 0, onde = 0, antes = null;
  for (let h = 0; h < 24; h += 0.1) { W.fixar(h); t.olharPara(0.15, 0.1, 3); const l = W.listas(), v = l.nevoa.slice(3).concat(l.clima.slice(4, 7)); if (antes) v.forEach((x, i) => { if (Math.abs(x - antes[i]) > pior) { pior = Math.abs(x - antes[i]); onde = h; } }); antes = v; }
  return [pior, onde];
});
conferir(passo[0] < 0.13, `transição lenta: o maior degrau em 6 minutos de jogo é ${passo[0].toFixed(3)} (às ${passo[1].toFixed(1)} h)`, passo);
const ref = await pg(() => { window.__PULSY_TEST__.clima.fixar(16.5); window.__aguaParada.teste.olharPara(0.15, 0.1, 3); return window.__PULSY_TEST__.clima.listas(); });
conferir(Math.abs(ref.clima[4] - 1) < 1e-4 && Math.abs(ref.clima[7] - 1) < 1e-4 && ref.clima[32] === 1 && ref.clima[0] === 0 && ref.clima[1] === 0 && Math.abs(ref.nevoa[3] - 0xc9 / 255) < 1e-4, 'às 16:30 vale a luz de referência, sem tirar nem pôr', ref.clima);

console.log('\n— Noite: luzes e lanterna');
await C('fixar', 0); await C('lanterna', false); await T('avancar', 1); await T('olharPara', 0.15, 0.1, 3);
e = await C('estado');
const velas = e.luzes.filter((l) => l[0] === 'vela').length, fogos = e.luzes.filter((l) => l[0] === 'fogo').length, postes = e.luzes.filter((l) => l[0] === 'poste').length;
conferir(velas >= 3 && fogos >= 2 && postes === 3, `${velas} janelas com vela, ${fogos} fogueiras e ${postes} postes (${e.triLuzes} triângulos)`, e.luzes);
conferir(e.visiveis[0] && e.triLuzes <= 460 && (await info()).desenhos <= chamadas + 1, `de noite, uma chamada a mais (${chamadas} → ${(await info()).desenhos})`, e.visiveis);
const meio = () => pg(() => { // claridade do chão à frente do jogador
  window.__aguaParada.teste.olharPara(0.15, 0.25, 1); const c = document.getElementById('jogo'), gl = c.getContext('webgl2'), w = 40, p = new Uint8Array(w * w * 4);
  window.__aguaParada.teste.olharPara(0.15, 0.25, 1); gl.readPixels(gl.drawingBufferWidth / 2 - 20, gl.drawingBufferHeight * 0.45, w, w, gl.RGBA, gl.UNSIGNED_BYTE, p); let s = 0; for (let i = 0; i < p.length; i += 4) s += p[i] + p[i + 1] + p[i + 2]; return s / (p.length / 4) / 3;
});
const semL = await meio(); await C('lanterna', true); await T('avancar', 0.5); const comL = await meio();
conferir(comL > semL * 1.5, `a lanterna clareia o que está à frente (${semL.toFixed(0)} → ${comL.toFixed(0)})`, [semL, comL]);
await C('fixar', 13); await T('avancar', 1); conferir((await C('estado')).lanterna < 0.05, 'de dia ela se apaga sozinha');
const dentro = await pg(() => { const W = window.__PULSY_TEST__.clima, t = window.__aguaParada.teste, r = []; t.teleportar(-698.5, 520.5); for (const h of [16.5, 0]) { W.fixar(h); t.avancar(1.2); r.push([W.listas().clima[5], W.estado().dentro]); } t.teleportar(-700, 575); t.avancar(1.2); r.push([W.listas().clima[5], W.estado().dentro]); return r; });
conferir(dentro[0][1] === 1 && Math.abs(dentro[0][0] - 1) < 1e-3 && dentro[1][0] < dentro[2][0] * 0.7, 'dentro de casa a noite é mais escura que lá fora, e a tarde continua igual', dentro);

conferir((await pg(() => { const W = window.__PULSY_TEST__, t = window.__aguaParada.teste, r = []; for (const h of [13, 0]) { W.clima.fixar(h); t.avancar(0.3); r.push(W.som.estado().noite); } return r; })).join() === '0,1', 'o evento `tempo` chega ao som: grilo só de noite');

console.log('\n— Chuva');
await T('teleportar', -742, 699);
await C('fixar', 13, 0); await T('avancar', 0.4); await T('olharPara', -1.57, 0.1, 1); const seco = await info(), secoCor = claro(await cores());
await C('fixar', 13, 1); await T('avancar', 0.6); await T('olharPara', -1.57, 0.1, 1); const chove = await info(), choveCor = claro(await cores()); e = await C('estado');
conferir(chove.desenhos <= seco.desenhos + 3 && e.visiveis[1] && e.triChuva <= 1500, `chuva: ${chove.desenhos - seco.desenhos} chamada(s) e ${e.triChuva} triângulos a mais`, { seco, chove });
conferir(e.exposto === true && e.molhado === 1 && choveCor[0] < secoCor[0] * 0.9, 'o jogador ao ar livre está exposto e o céu fecha', { e, secoCor, choveCor });
await T('teleportar', -698.5, 520.5); await T('avancar', 0.6);
conferir((await C('estado')).exposto === false, 'debaixo de teto, não');
for (const q of ['baixa', 'alta', 'media']) { await T('qualidade', q); await T('olharPara', 1, 0.1, 1); }
await C('raio', 340, 1); await T('olharPara', 1, 0.1, 1);
const trovao = await C('raio', 1700);
conferir(Math.abs(trovao - 5) < 0.01, 'o trovão de um raio a 1.700 m chega 5 s depois', trovao);
conferir((await info()).programas === programas, `nenhum programa de vídeo novo ao anoitecer nem ao chover (${programas})`, (await info()).programas);
const plano = await pg(() => { const W = window.__PULSY_TEST__.clima, r = { dias: 0, fortes: 0, curta: 9, longa: 0, um: W.sortear(1) }; for (let d = 2; d < 1202; d++) { const p = W.sortear(d); if (!p) continue; r.dias++; if (p.forte) r.fortes++; r.curta = Math.min(r.curta, p.ate - p.de); r.longa = Math.max(r.longa, p.ate - p.de); } return r; });
conferir(plano.um === null && plano.dias > 360 && plano.dias < 480 && plano.fortes > plano.dias * 0.17 && plano.fortes < plano.dias * 0.33 && plano.curta >= 3 && plano.longa <= 6, `chove em ${(plano.dias / 12).toFixed(0)}% dos dias, de 3 a 6 min, ${(plano.fortes / plano.dias * 100).toFixed(0)}% tempestade; no dia 1, nunca`, plano);

console.log('\n— O que está entre a chuva e o ouvido');
{
  const V = (n, ...x) => pg(([n, x]) => window.__PULSY_TEST__.veiculos[n](...x), [n, x]), em = async (x, z) => { await T('teleportar', x, z); await T('avancar', 1.6); return C('ouvir'); };
  await C('fixar', 13, 1); const rua = await em(-742, 699), casa = await em(-698.5, 520.5);
  conferir(rua.som.join() === '1,0,0' && rua.exposto && casa.som[1] === 1 && casa.som[0] === 0.3 && !casa.exposto, 'na rua, só a chuva; em casa, a telha por cima', [rua, casa]);
  const tunel = await em(482, -160); conferir(tunel.som[1] === 0 && tunel.som[2] === 0 && tunel.som[0] < 0.3, 'na galeria não há telhado: só o que entra pela boca', tunel);
  await T('teleportar', -655, 688); await T('avancar', 1); await V('levar', 2, -655, 692, 1.4, { vida: 210, aberto: true, comb: 20 }); await V('sentar', 2, 1); await V('definir', 2, { motor: true }); await T('avancar', 1.5);
  const dentroDele = await C('ouvir'), a1 = (await V('frota'))[2]; await T('avancar', 0.3); const a2 = (await V('frota'))[2]; await jogo.capturar('chuva-no-carro.png');
  conferir(dentroDele.som[2] === 1 && dentroDele.som[0] < 0.3 && !dentroDele.exposto, 'dentro do carro a chuva bate na lata e não molha', dentroDele);
  conferir(Math.abs(dentroDele.caixa[0] - a1.x) < 0.6 && Math.abs(dentroDele.caixa[1] - a1.z) < 0.6 && dentroDele.latas >= 1, 'nenhum risco cai na cabine, e os respingos estouram na lataria', [dentroDele, a1.x, a1.z]);
  conferir(a1.limpa > 0.9 && a1.varre !== a2.varre, 'os limpadores trabalham', [a1.varre, a2.varre]); await C('fixar', 13, 0); await T('avancar', 3); const seco2 = (await V('frota'))[2]; conferir(seco2.varre === 0 && seco2.limpa === 0, 'e deitam quando ela para', seco2);
  await V('sair'); await T('avancar', 2); await T('teleportar', -742, 699); await T('avancar', 0.5);
}

console.log('\n— Uma chuva inteira, com aviso e eventos');
await C('fixar', null);
const vida = await pg(() => {
  const W = window.__PULSY_TEST__.clima, t = window.__aguaParada.teste, em = []; let d = 2, p; while (!(p = W.sortear(d))) d++;
  const anterior = W.sortear(d - 1), r = { d, p, estados: [], aviso: '' };
  if (window.__PULSY_TEST__.ataque) window.__PULSY_TEST__.ataque.pausa(1e9);   // aqui só o céu: a horda que vem com a chuva é do testar-ataque
  t.teleportar(-700, 575); t.relogio(d, 0); t.avancar(0.3); const abs = p.de - 2.2; t.relogio(Math.floor(abs / 24), abs % 24);
  let antes = '';
  for (let i = 0; i < (p.ate - p.de + 4) * 30; i++) { t.avancar(2); const s = W.estado(); if (s.estado !== antes) { antes = s.estado; r.estados.push([s.estado, +(s.dia * 24 + s.hora - p.de).toFixed(2), +s.falta.toFixed(2)]); if (s.estado === 'aviso') r.aviso = document.getElementById('aviso').textContent; } r.max = Math.max(r.max || 0, s.chuva); r.molhou = Math.max(r.molhou || 0, s.molhado); r.fim = s; if (window.__aguaParada.estado() !== 'jogando') break; }
  return r;
});
const nomes = vida.estados.map((x) => x[0]).join(' > ');
conferir(/aviso > (chuva|tempestade) > limpo$/.test(nomes) && Math.abs(vida.estados.find((x) => x[0] === 'aviso')[1] + 2) < 0.05, `limpo > ${nomes}: o aviso vem 2 min antes`, vida.estados);
conferir(vida.aviso.length > 10 && vida.max >= 0.6 && vida.molhou > 0.95, `com texto na tela: "${vida.aviso}"`, vida);

console.log('\n— Gravar e retomar');
await T('relogio', 3, 21.4); await T('avancar', 0.5);
const guardou = await pg(() => { const r = window.PulsyGame.saveSession(); return [r, JSON.parse(localStorage.getItem('agua-parada.partida.v1'))]; });
conferir(guardou[1].relogio.dia === 3 && Math.abs(guardou[1].relogio.hora - 21.41) < 0.05 && guardou[1].sistemas.clima && Number.isFinite(guardou[1].sistemas.clima.m), 'a hora e o chão molhado vão no save', guardou[1].relogio);
await pg(() => { window.PulsyGame.resumeSession(); }); await jogo.estado(['aguardando'], 5000);
e = await C('estado'); conferir(e.dia === 3 && Math.abs(e.hora - 21.4) < 0.1 && e.escuro > 0.9, 'retomou de noite, no mesmo minuto', e);
await pg(() => { const k = 'agua-parada.partida.v1', s = JSON.parse(localStorage.getItem(k)); delete s.sistemas.clima; s.relogio = { dia: 2, hora: 17.2 }; localStorage.setItem(k, JSON.stringify(s)); window.PulsyGame.resumeSession(); }); await jogo.estado(['aguardando'], 5000);
e = await C('estado'); conferir(e.dia === 2 && Math.abs(e.hora - 17.2) < 0.1 && e.molhado === 0, 'save antigo, sem clima, continua abrindo', e);

conferir(jogo.erros().length === 0, 'nenhum erro no console', jogo.erros().slice(0, 4));
await jogo.fechar();
terminar('clima');
