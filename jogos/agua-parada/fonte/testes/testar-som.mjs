#!/usr/bin/env node
/**
 * O som (20 e 21): mesa, sons assados, espaço, vale, música, pausa e custo.
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-som.mjs [--parte 1..6] [--tabela]
 *
 * Tudo é MEDIDO (OfflineAudioContext e espiões nos nós): ninguém ouviu nada aqui. "Celular" é a medida
 * acima de 400 Hz, que é o que o alto-falante do aparelho consegue tocar. LUFS: janela de 400 ms (BS.1770).
 */
import { abrir, conferir, esperar, terminar } from './comum.mjs';

const PARTE = process.argv.indexOf('--parte'), parte = (n) => PARTE < 0 || Number(process.argv[PARTE + 1]) === n;   // 1 nível · 2 mesa e jogo · 3 sem áudio · 4 armas e itens · 5 lugares · 6 viola
let erros = [], viol = [], nomes = [], por = {}, forno = null;

let jogo = null, pg = null;

// ── ferramentas dentro da página ────────────────────────────────────────────────────────────
const ferramentas = () => {
  const S = window.__PULSY_TEST__.som;
  const M = window.__medir = {};
  function biquad(x, b, a) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
  function passaAlta(x, f, Q, sr) { const w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * Q), c = Math.cos(w), a0 = 1 + al; return biquad(x, [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0], [-2 * c / a0, (1 - al) / a0]); }
  M.cel = (x) => passaAlta(passaAlta(x, 400, 0.5412, 48000), 400, 1.3066, 48000);
  M.lufs = (canais, jan = 0.4) => {
    let soma = null;
    for (const x of canais) {
      const y = biquad(biquad(x, [1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, 0.73248077421585]), [1, -2, 1], [-1.99004745483398, 0.99007225036621]);
      if (!soma) soma = new Float64Array(y.length); for (let i = 0; i < y.length; i++) soma[i] += y[i] * y[i];
    }
    const n = Math.min(soma.length, Math.floor(jan * 48000)); let s = 0, m = 0;
    for (let i = 0; i < soma.length; i++) { s += soma[i]; if (i >= n) s -= soma[i - n]; if (s > m) m = s; }
    return -0.691 + 10 * Math.log10(m / (jan * 48000) + 1e-12);
  };
  M.canais = (b) => [b.getChannelData(0), b.getChannelData(1)];
  M.pico = (cs) => { let p = 0; for (const d of cs) for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (!(a >= 0)) return NaN; if (a > p) p = a; } return p; };
  M.cena = (seg, fn) => { const c = new OfflineAudioContext(2, 48000 * seg, 48000), m = S.montar(c); m.mestre.gain.value = 0.8; fn(c, m); return c.startRendering().then(M.canais); };
  // espião: quantos nós nascem e com que valores
  const E = window.__espiao = { nos: 0, buffers: [], filtros: [], paineis: [] }, P = BaseAudioContext.prototype;
  for (const n of ['createGain', 'createOscillator', 'createBiquadFilter', 'createBufferSource', 'createStereoPanner', 'createWaveShaper']) {
    const f = P[n]; P[n] = function () { const o = f.apply(this, arguments); if (!(this instanceof OfflineAudioContext)) { E.nos++; if (n === 'createBufferSource') E.buffers.push(o); if (n === 'createBiquadFilter') E.filtros.push(o); if (n === 'createStereoPanner') E.paineis.push(o); } return o; };
  }
  E.zerar = () => { E.nos = 0; E.buffers.length = E.filtros.length = E.paineis.length = 0; };
};
/** Abre, começa a partida e espera o forno acabar. */
async function comSom(janela) {
  jogo = await abrir(Object.assign({ escala: 1 }, janela)); pg = jogo.pg;
  await pg(ferramentas);
  await pg(() => { const a = window.__PULSY_TEST__.afogados; if (a) { a.ambiente(false); a.limpar(); } });
  conferir(await jogo.comecar(), 'começa a partida (os sons assam enquanto o vale carrega)');
  await pg(() => { const a = window.__PULSY_TEST__.afogados; if (a) { a.ambiente(false); a.limpar(); } const f = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; window.__voltaQuadro = () => { window.requestAnimationFrame = f; }; });   // sem desenhar, o forno acaba antes
  for (let i = 0; i < 1200; i++) { forno = await pg(() => window.__PULSY_TEST__.som.forno()); if (!forno.faltam) break; await esperar(100); }
  nomes = await pg(() => window.__PULSY_TEST__.som.nomes());
}
/** Nível de um som: média das variantes. */
const medirNivel = (n) => pg(async (nome) => {
  const S = window.__PULSY_TEST__.som, M = window.__medir, k = S.assados[nome].length, r = { nome, pico: 0, lufs: 0, cel: 0 };
  for (let v = 0; v < k; v++) { const x = await M.cena(S.LISTA[nome][3] + 0.3, (c, m) => S.soar(m, nome, 1, 0, 20000, 0.02, 1, null)); r.pico = Math.max(r.pico, M.pico(x)); r.lufs += M.lufs(x) / k; r.cel += M.lufs(x.map(M.cel)) / k; }
  return r;
}, n);
async function fecharSemErro() { erros = jogo.erros(); viol = await jogo.violacoes(); conferir(!erros.length && !viol.length, 'nenhum erro no console nem violação da CSP', { erros, viol }); await jogo.fechar(); }

if (parte(1)) {

// ── o forno ─────────────────────────────────────────────────────────────────────────────────
console.log('\n[Assados]');
await comSom({ largura: 320, altura: 180 });
console.log(`    ${forno.prontos} sons, ${(forno.bytes / 1e6).toFixed(1)} MB, maior trecho na linha principal ${forno.maiorTrecho.toFixed(1)} ms (${forno.maiorDe})`);
conferir(!forno.faltam && !forno.falhas && forno.prontos === nomes.length, 'todos assaram, sem falha', forno);
// varia 0,2 MB entre rodadas (o fim de cada som é aparado); foi de 17,5 para 24,5 com os 65 sons da 0.17.0
conferir(forno.bytes < 24.5e6, 'a memória dos buffers fica abaixo de 24,5 MB', forno.bytes);
const PEDIDOS = ['tiro-pistola', 'tiro-escopeta', 'tiro-fuzil', 'tiro-pistola-casa', 'tiro-escopeta-casa', 'tiro-fuzil-casa', 'explosao', 'golpe-ar', 'golpe-carne', 'golpe-metal', 'golpe-madeira', 'golpe-terra', 'impacto-terra', 'impacto-madeira', 'impacto-metal', 'acerto', 'acerto-cabeca', 'pente-sai', 'pente-entra', 'ferrolho', 'cartucho', 'vazio', 'trocar-arma', 'recarregar',
  'passo-asfalto', 'passo-terra', 'passo-capim', 'passo-madeira', 'passo-agua', 'afogado-gemido', 'afogado-alerta', 'afogado-ataque', 'afogado-ferido', 'afogado-passo', 'afogado-queda', 'sirene-grito', 'porta-abre', 'porta-fecha', 'respiracao', 'coracao', 'dano', 'morte',
  'mochila-abre', 'mochila-fecha', 'mochila-cheia', 'pegar', 'largar', 'vasculhar', 'comer', 'beber', 'curativo', 'cancelar', 'menu', 'confirmar', 'pulo', 'pouso'];
conferir(PEDIDOS.every((n) => nomes.includes(n)), `os ${PEDIDOS.length} sons pedidos existem (${nomes.length} no total)`, PEDIDOS.filter((n) => !nomes.includes(n)));
const pontas = await pg(() => {
  const S = window.__PULSY_TEST__.som, ruins = [], iguais = [];
  for (const n in S.assados) {
    const bs = S.assados[n];
    bs.forEach((b, k) => { const d = b.getChannelData(0), p = window.__medir.pico([d]), u = d.length - 1; if (Math.abs(d[0]) > p * 0.01 || Math.abs(d[u]) > p * 0.002 || b.numberOfChannels !== 1 || b.sampleRate !== (S.LISTA[n][5] || 24000)) ruins.push([n, k, d[0] / p, d[u] / p]); });
    for (let k = 1; k < bs.length; k++) { const a = bs[k - 1].getChannelData(0), b = bs[k].getChannelData(0); let e = 0, t = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) { e += (a[i] - b[i]) ** 2; t += a[i] ** 2; } if (e < t * 0.05) iguais.push([n, e / t]); }
  }
  return { ruins, iguais };
});
conferir(!pontas.ruins.length, 'mono, na taxa da ficha, começo e fim em zero: nenhum clique nas pontas', pontas.ruins);
conferir(!pontas.iguais.length, 'as variantes de cada som são diferentes entre si', pontas.iguais);
await pg(() => window.__PULSY_TEST__.som.pedirLaco('laco-grilos'));
for (let i = 0; i < 100 && (await pg(() => window.__PULSY_TEST__.som.forno().faltam)); i++) await esperar(50);
const emendas = await pg(() => { const S = window.__PULSY_TEST__.som, r = {}; for (const n in S.lacos) { const d = S.lacos[n].b.getChannelData(0), v = []; for (let i = 1; i < d.length; i += 7) v.push(Math.abs(d[i] - d[i - 1])); v.sort((a, b) => a - b); r[n] = [Math.abs(d[0] - d[d.length - 1]), v[Math.floor(v.length * 0.999)], +(d.length / S.lacos[n].b.sampleRate).toFixed(1)]; } return r; });
conferir(Object.keys(emendas).length === 5 && Object.values(emendas).every((e) => e[0] <= e[1] * 1.5 + 1e-4), 'laços compridos sem salto na emenda', emendas);

// ── nível de cada um ────────────────────────────────────────────────────────────────────────
console.log('\n[Nível]');
const medidas = [];
for (const n of nomes) medidas.push(await medirNivel(n));
por = Object.fromEntries(medidas.map((m) => [m.nome, m]));
if (process.argv.includes('--tabela')) console.log(medidas.map((m) => `    ${m.nome.padEnd(20)} pico ${m.pico.toFixed(2)}  ${m.lufs.toFixed(1)} LUFS  celular ${m.cel.toFixed(1)}`).join('\n'));
conferir(medidas.every((m) => m.pico > 0.01 && m.pico < 0.98), 'todo nome toca, sem NaN e sem saturar', medidas.filter((m) => !(m.pico > 0.01 && m.pico < 0.98)));
const NO_CANO = await pg(() => { const L = window.__PULSY_TEST__.som.LISTA; return Object.keys(L).filter((n) => L[n][4] === 'tiros'); });
const TIROS = medidas.filter((m) => /^tiro-/.test(m.nome)), RESTO = medidas.filter((m) => !NO_CANO.includes(m.nome));
const topo = (l, k) => l.reduce((a, b) => (b[k] > a[k] ? b : a)), base = (l, k) => l.reduce((a, b) => (b[k] < a[k] ? b : a));
// Os sons são sorteados: a medida varia perto de 1 dB de uma rodada para outra, e os limites têm essa folga.
const morte = por.morte; // é o fim da partida: não disputa com tiro. O trovão é o céu inteiro: só não pode passar do tiro
const semMorte = RESTO.filter((m) => m !== morte && !/^trovao/.test(m.nome)), f1 = base(TIROS, 'cel'), r1 = topo(semMorte, 'cel'), f2 = base(TIROS, 'lufs'), r2 = topo(semMorte, 'lufs');
conferir(f1.cel - r1.cel > 3 && f1.cel - morte.cel > 2, `no celular, o tiro mais fraco (${f1.nome} ${f1.cel.toFixed(1)}) passa o resto (${r1.nome} ${r1.cel.toFixed(1)})`, morte);
conferir(f2.lufs - r2.lufs > 4, `na escala inteira também (${f2.lufs.toFixed(1)} contra ${r2.nome} ${r2.lufs.toFixed(1)})`);
conferir(medidas.filter((m) => m.nome !== 'nota').every((m) => m.lufs - m.cel < 8), 'nenhum som mora só no grave que o celular não toca', medidas.filter((m) => m.lufs - m.cel >= 8).map((m) => [m.nome, m.lufs - m.cel]));
conferir(por['golpe-carne'].cel > por['passo-asfalto'].cel + 5 && por['afogado-ataque'].cel > por['afogado-gemido'].cel && por.menu.cel > -36 && por.menu.cel < por.confirmar.cel, 'o golpe passa do passo, o ataque do gemido, e o menu é discreto', ['golpe-carne', 'passo-asfalto', 'afogado-ataque', 'afogado-gemido', 'menu', 'confirmar'].map((n) => [n, +por[n].cel.toFixed(1)]));
// Um trovão só varia quase 2 dB de um sorteio para outro, e o sorteio é feito uma vez por carga: no limite, o jogo é reaberto e vale a média de três.
const trovoes = [por.trovao.cel], tiros = [f1.cel], media = (l) => l.reduce((a, b) => a + b) / l.length;
if (tiros[0] <= trovoes[0] - 0.5) for (let i = 0; i < 2; i++) { await fecharSemErro(); await comSom({ largura: 320, altura: 180 }); trovoes.push((await medirNivel('trovao')).cel); tiros.push((await medirNivel(f1.nome)).cel); }
conferir(media(tiros) > media(trovoes) - 1, `o trovão não passa do tiro mais fraco (${media(trovoes).toFixed(1)} contra ${media(tiros).toFixed(1)})`, { trovoes, tiros });

await fecharSemErro();
}

if (parte(2)) {
if (!por['afogado-gemido']) { await comSom(); por['afogado-gemido'] = await medirNivel('afogado-gemido'); } else await comSom();
await pg(() => window.__voltaQuadro());
// ── mesa ────────────────────────────────────────────────────────────────────────────────────
console.log('\n[Mesa]');
const mesa = await pg(async () => {
  const S = window.__PULSY_TEST__.som, M = window.__medir, r = {};
  const vinte = ['tiro-escopeta', 'tiro-fuzil', 'tiro-pistola', 'explosao', 'afogado-ataque', 'afogado-alerta', 'afogado-gemido', 'dano', 'golpe-metal', 'golpe-carne', 'afogado-queda', 'sirene-grito', 'morte', 'golpe-madeira', 'acerto-cabeca', 'porta-fecha', 'impacto-metal', 'recarregar', 'passo-asfalto', 'confirmar'];
  const x = await M.cena(3, (c, m) => { m.mestre.gain.value = 1; vinte.forEach((n, i) => S.soar(m, n, 1.2, i % 3 - 1, 20000, 0.1, 1, null)); });
  r.vinte = M.pico(x);
  // a cama cede ao tiro
  const g = []; await M.cena(2, (c, m) => { S.ceder(m, 0.5); for (const t of [0.45, 0.515, 0.8, 1]) c.suspend(t).then(() => { g.push(+m.cama.gain.value.toFixed(3)); c.resume(); }); }); r.cama = g;
  // disparo sozinho e no meio de uma luta: o quanto ele sai de cima do que já tocava
  const luta = (c, m) => { const A = S.montarAmbiente(m); for (let t = 0.1; t < 3.9; t += 0.1) c.suspend(t).then(() => { S.andarAmbiente(A, c.currentTime + 0.03, 0.45, 1, 0, false); c.resume(); }); ['afogado-gemido', 'afogado-alerta', 'afogado-ataque', 'golpe-carne'].forEach((n, i) => { for (let t = 0.6 + i * 0.13; t < 3.6; t += 0.7) S.soar(m, n, 0.7, 0, 20000, t, 1, null); }); };
  const corte = (cs, a, b) => cs.map((d) => M.cel(d).subarray(a * 48000, b * 48000));
  const so = await M.cena(4, (c, m) => S.soar(m, 'tiro-pistola', 1, 0, 20000, 3, 1, null)), sem = await M.cena(4, luta), com = await M.cena(4, (c, m) => { luta(c, m); S.soar(m, 'tiro-pistola', 1, 0, 20000, 3, 1, null); S.ceder(m, 3); });
  r.so = M.lufs(corte(so, 3, 3.1), 0.1); r.sem = M.lufs(corte(sem, 1, 2.9), 0.1); r.com = M.lufs(corte(com, 3, 3.1), 0.1); r.picoLuta = M.pico(com);
  return r;
});
conferir(mesa.vinte < 0.98, '20 sons fortes juntos, no volume 10, não estouram', mesa.vinte);
conferir(mesa.cama[0] === 1 && mesa.cama[1] < 0.42 && mesa.cama[2] > 0.85 && mesa.cama[3] > 0.97, 'o vale e a música cedem ao tiro em ~10 ms e voltam em ~300', mesa.cama);
conferir(mesa.com > mesa.so - 1.5 && mesa.com - mesa.sem > 5, 'na luta o tiro não perde força e fica 5 dB ou mais acima do resto, no celular', mesa);

const amb = await pg(async () => {
  const S = window.__PULSY_TEST__.som, M = window.__medir, r = {};
  for (const [n, ap, no, de] of [['dia', 0, 0, false], ['noite', 0, 1, false], ['dentro', 0, 0, true], ['perseguicao', 1, 0, false]]) {
    const x = await M.cena(14, (c, m) => { const A = S.montarAmbiente(m); A.proxViola = 99; /* a viola não é o vale: tem medida própria na parte 6 */ for (let t = 0.1; t < 13.8; t += 0.1) c.suspend(t).then(() => { S.andarAmbiente(A, c.currentTime + 0.03, 0.45, ap, no, de); c.resume(); }); });
    r[n] = [M.lufs(x, 10), M.lufs(x.map(M.cel), 10), M.pico(x)];
  }
  // entrar em casa: quanto cai em 0,3 s
  const e = await M.cena(6, (c, m) => { const A = S.montarAmbiente(m); A.proxVento = 99; A.proxBicho = A.proxRangido = A.proxNota = 99; A.rajada = 0.6; A.dentro = true; for (let t = 0.1; t < 5.8; t += 0.1) c.suspend(t).then(() => { S.andarAmbiente(A, c.currentTime, 0.45, 0, 0, t > 4); A.proxVento = 99; c.resume(); }); });
  const f = (a, b) => M.lufs(e.map((d) => M.cel(d).subarray(a * 48000, b * 48000)), 0.2); r.antes = f(3.5, 3.9); r.depois = f(4.5, 4.9);
  // a batida cai sempre no intervalo certo, mesmo com o relógio do navegador tremendo
  const horas = [], c = new OfflineAudioContext(2, 48000 * 12, 48000), m = S.montar(c), A = S.montarAmbiente(m); let t = 0;
  while (t < 11) { S.andarAmbiente(A, t, 0.45, 0.9, 0, false); if (A.proxBatida) horas.push(A.proxBatida); t += horas.length === 20 ? 1.3 : 0.05 + Math.random() * 0.3; }
  r.erro = Math.max(...horas.map((h) => { const k = (h - horas[0]) / A.intervalo; return Math.abs(k - Math.round(k)) * A.intervalo; })); r.intervalo = A.intervalo; r.batidas = Math.round((horas[horas.length - 1] - horas[0]) / A.intervalo);
  return r;
});
console.log(`    LUFS (celular): dia ${amb.dia.map((v) => v.toFixed(1))} · noite ${amb.noite.map((v) => v.toFixed(1))} · dentro ${amb.dentro.map((v) => v.toFixed(1))} · perseguição ${amb.perseguicao.map((v) => v.toFixed(1))}`);
// Cigarra e pássaro são sorteados: um dia cheio deles sobe perto de 3 dB.
conferir(amb.dia[1] > -48 && amb.dia[1] < -30 && amb.dentro[1] < amb.dia[1] - 3 && amb.dia[2] < 0.35, 'o vale se ouve no celular, baixo, e mais baixo dentro de casa', amb);
conferir(amb.perseguicao[1] > amb.dia[1] && amb.perseguicao[1] < por['afogado-gemido'].cel - 4, 'a perseguição cresce sobre o vale e não passa por cima do gemido', [amb.perseguicao, por['afogado-gemido'].cel]);
conferir(amb.antes - amb.depois > 6, 'entrar em casa abafa o vento em menos de meio segundo', [amb.antes, amb.depois]);
conferir(amb.erro < 1e-6 && amb.batidas > 30, `a batida tem intervalo exato (${amb.batidas} passos de ${amb.intervalo} s com o relógio tremendo e um engasgo de 1,3 s)`, amb.erro);

// ── tocar no jogo: espaço, vozes, custo ─────────────────────────────────────────────────────
console.log('\n[No jogo]');
await pg(() => { window.requestAnimationFrame = function () { return 0; }; window.__PULSY_TEST__.sobrevivencia.definir(100); window.__PULSY_TEST__.som.forcar({ dentro: false }); });
await esperar(1200);
const perto = await pg(() => { const s = window.__PULSY_TEST__.som, p = window.__aguaParada.teste.posicao(); return { ctx: s.estado().ctx, perto: s.tocar('afogado-gemido', 1, p[0] + 3, p[2]), repetido: s.tocar('afogado-gemido', 1, p[0] + 3, p[2]), longe: s.tocar('afogado-alerta', 1, p[0] + 400, p[2]), nada: s.tocar('nao-existe', 1) }; });
conferir(perto.ctx === 'running' && perto.perto === true && perto.repetido === false && perto.longe === false && perto.nada === false, 'perto toca; repetido no mesmo instante, longe demais e nome errado não', perto);
await esperar(300);
const espaco = await pg(async () => {
  const s = window.__PULSY_TEST__.som, E = window.__espiao, p = window.__aguaParada.teste.posicao(), r = {}, dorme = (ms) => new Promise((f) => setTimeout(f, ms));
  E.zerar(); s.tocar('tiro-fuzil', 1); r.nosTiro = E.nos; await dorme(60);
  E.zerar(); s.tocar('golpe-carne', 1, p[0] + 2, p[2]); r.nosLugar = E.nos; r.lado = E.paineis.length; await dorme(60);
  E.zerar(); s.tocar('afogado-gemido', 1, p[0] + 4, p[2], { atras: true }); r.atras = E.filtros.map((f) => f.frequency.value); await dorme(60);
  s.forcar({ dentro: true }); E.zerar(); s.tocar('golpe-metal', 1, p[0] + 4, p[2]); r.parede = E.filtros.map((f) => f.frequency.value); await dorme(60);
  E.zerar(); s.tocar('tiro-pistola', 1); r.casa = s.assados['tiro-pistola-casa'].includes(E.buffers[0].buffer); s.forcar({ dentro: false }); await dorme(60);
  const seq = []; for (let i = 0; i < 9; i++) { E.zerar(); s.tocar('pegar', 0.01); if (E.buffers[0]) seq.push([s.assados.pegar.indexOf(E.buffers[0].buffer), E.buffers[0].playbackRate.value]); await dorme(80); } r.seq = seq;
  return r;
});
conferir(espaco.nosTiro <= 3 && espaco.nosLugar <= 4 && espaco.lado === 1, `poucos nós por som: tiro ${espaco.nosTiro}, golpe com lugar ${espaco.nosLugar}`, espaco);
conferir(espaco.atras.length === 1 && espaco.atras[0] <= 900 && espaco.parede.length === 1 && espaco.parede[0] <= 900, 'atrás de parede (avisado, ou um dentro e outro fora) o som perde o agudo', espaco);
conferir(espaco.casa, 'dentro de casa o tiro é outro, com a sala em volta');
conferir(espaco.seq.length > 6 && espaco.seq.every((v, i) => v[0] >= 0 && (!i || v[0] !== espaco.seq[i - 1][0]) && v[1] > 0.93 && v[1] < 1.07) && new Set(espaco.seq.map((v) => v[1])).size > 5, 'nunca a mesma variante duas vezes seguidas, e o tom varia', espaco.seq);
const passos = await pg(async () => { const s = window.__PULSY_TEST__.som, E = window.__espiao, r = {}; for (const c of ['asfalto', 'terra', 'capim', 'madeira', 'agua']) { E.zerar(); s.api.passo(c, 1); r[c] = !!E.buffers[0] && s.assados['passo-' + c].includes(E.buffers[0].buffer); await new Promise((f) => setTimeout(f, 60)); } E.zerar(); s.api.passo(); r.semDizer = E.buffers.length === 1; r.chao = s.chaoEm(-760, 700); return r; });
conferir(passos.asfalto && passos.terra && passos.capim && passos.madeira && passos.agua && passos.semDizer, 'o passo muda com o chão, e sem dizer o chão ele se vira', passos);
const antigos = await pg(async () => { const s = window.__PULSY_TEST__.som, r = []; await new Promise((f) => setTimeout(f, 400)); for (const n of ['passo', 'passo-duro', 'porta', 'coletar', 'recarregar']) { await new Promise((f) => setTimeout(f, 60)); if (!s.tocar(n, 0.3)) r.push(n); } for (const m of ['menu', 'confirmar', 'cancelar', 'pulo', 'pouso', 'coletar', 'passo']) s.api[m](); s.api.porta(true, 0, 0); return r; });
conferir(!antigos.length, 'os nomes antigos continuam tocando', antigos);
let maxV = 0;
for (let i = 0; i < 5; i++) { maxV = Math.max(maxV, await pg(() => { const s = window.__PULSY_TEST__.som; for (const n of s.nomes()) s.tocar(n, 0.05); return s.vozes(); })); await esperar(70); }
conferir(maxV > 10 && maxV <= 20, 'há um teto de vozes ao mesmo tempo', maxV);
const briga = await pg(async () => {
  const s = window.__PULSY_TEST__.som, dorme = (ms) => new Promise((f) => setTimeout(f, ms)), vivas = () => s.listaVozes().filter((v) => v.viva);
  await dorme(3300);
  const cheios = ['afogado-gemido', 'vasculhar', 'comer', 'beber', 'recarregar', 'respiracao', 'curativo', 'nota', 'chapa', 'cigarra', 'passaro', 'coruja', 'ranger'];
  for (let i = 0; i < 12 && vivas().length < 20; i++) { for (const n of cheios) s.tocar(n, 0.02); if (vivas().length < 20) await dorme(50); }
  // tudo no mesmo instante: com espera no meio, os sons acabam sozinhos e o passo entra numa vaga livre, que não é roubo
  const cheio = vivas().length, tiro = s.tocar('tiro-fuzil', 0.05), ataque = s.tocar('afogado-ataque', 0.05), lotado = vivas().length;
  const passo = ['asfalto', 'terra', 'capim', 'madeira', 'agua'].filter((n) => s.tocar('passo-' + n, 0.02));
  const v = vivas().map((x) => x.nome);
  return { cheio, tiro, ataque, lotado, passo, vivos: v.includes('tiro-fuzil') && v.includes('afogado-ataque') };
});
conferir(briga.cheio === 20 && briga.tiro && briga.ataque && briga.vivos && briga.lotado === 20 && !briga.passo.length, 'com as vozes cheias o tiro e o ataque entram, e o passo não tira ninguém', briga);

// ── eventos, pausa e volta ──────────────────────────────────────────────────────────────────
console.log('\n[Pausa e avisos]');
await esperar(1500);
const avisos = await pg(async () => { const s = window.__PULSY_TEST__.som, E = window.__espiao, em = window.__PULSY_TEST__.hud.emitir, r = {}, dorme = (ms) => new Promise((f) => setTimeout(f, ms)); const viu = (n) => E.buffers.some((b) => s.assados[n].includes(b.buffer)); E.zerar(); em('acerto', 0, 0, 10, 'tronco'); r.acerto = viu('acerto'); await dorme(60); E.zerar(); em('acerto', 0, 0, 10, 'cabeca'); r.cabeca = viu('acerto-cabeca'); await dorme(60); E.zerar(); em('tempo', 23, 1, 0, 'noite'); r.noite = s.estado().noite; em('tempo', 12, 1, 0, 'dia'); r.dia = s.estado().noite; return r; });
conferir(avisos.acerto && avisos.cabeca && avisos.noite === 1 && avisos.dia === 0, 'acertar avisa quem atirou, a cabeça soa diferente, e a noite tem hora', avisos);
const semMundo = await pg(async () => { const s = window.__PULSY_TEST__.som, r = {}, dorme = (ms) => new Promise((f) => setTimeout(f, ms)); s.api.mundo(0); await dorme(300); r.ctx = s.estado().ctx; r.ganho = s.mesa().mundo.gain.value; r.menu = s.tocar('menu', 1); r.pegar = s.tocar('pegar', 1); r.gemido = s.tocar('afogado-gemido', 1); r.relogio = s.estado().relogio; s.api.mundo(0.35); await dorme(400); r.meio = s.mesa().mundo.gain.value; s.api.mundo(1); await dorme(500); r.volta = s.mesa().mundo.gain.value; r.gemido2 = s.tocar('afogado-gemido', 0.1); return r; });
conferir(semMundo.ctx === 'running' && semMundo.ganho < 0.01 && semMundo.menu && semMundo.pegar && !semMundo.gemido && !semMundo.relogio, 'mundo(0): o vale cala, o menu e a mochila continuam soando', semMundo);
conferir(Math.abs(semMundo.meio - 0.35) < 0.03 && semMundo.volta > 0.97 && semMundo.gemido2, 'mundo(0,35) para a mochila, e volta inteiro', semMundo);
const est = () => pg(() => window.__PULSY_TEST__.som.estado());
await pg(() => window.PulsyGame.onPause(true)); await esperar(300);
const parado = await est();
conferir(parado.ctx === 'suspended' && !parado.relogio, 'a pausa do Console suspende o áudio', parado);
await pg(() => window.PulsyGame.onPause(false)); await esperar(250);
const quieto = await est();
conferir(quieto.ctx === 'suspended' || quieto.mundo === 0, 'e o vale só volta quando o jogador segue', quieto);
await jogo.pagina.mouse.click(420, 300); await esperar(500);
const seguiu = await est();
conferir(seguiu.ctx === 'running' && seguiu.mundo === 1 && seguiu.relogio, 'seguindo, volta', seguiu);
await jogo.botao('select'); await esperar(300);
const mudo = await est();
await jogo.botao('select'); await esperar(400);
conferir(!mudo.ligado && mudo.ctx === 'suspended' && (await est()).ctx === 'running', '− desliga e liga o som');
const tenso = await pg(() => { const a = window.__PULSY_TEST__.afogados, t = window.__aguaParada.teste, p = t.posicao(); a.surgir('andarilho', 3, p[0], p[2] - 8); t.avancar(1.5); const v = window.__PULSY_TEST__.som.estado().alvo; a.limpar(); return v; });
conferir(tenso > 0.4, 'Afogado por perto aperta a música', tenso);
const cansou = await pg(() => { const E = window.__espiao, s = window.__PULSY_TEST__.som, S = window.__PULSY_TEST__.sobrevivencia; E.zerar(); S.definir(100, 2); window.__aguaParada.teste.avancar(1.2); return E.buffers.some((b) => s.assados.respiracao.includes(b.buffer)); });
conferir(cansou, 'sem fôlego, o jogador ofega');
await fecharSemErro();
}

if (parte(3)) {
// ── sem áudio e sem forno ───────────────────────────────────────────────────────────────────
console.log('\n[Sem áudio]');
jogo = await abrir({ escala: 1, ponte: 'window.__folga = []; const AC0 = window.AudioContext; window.AudioContext = class extends AC0 { constructor(o) { super(o); window.__folga.push(o && o.latencyHint); } };' });
await jogo.comecar(); { const f = await jogo.pg(() => window.__folga); conferir(f.length === 1 && f[0] === 'balanced', 'o áudio pede folga ao aparelho (com a menor possível ele falhava andando no túnel)', f); } await jogo.fechar();
jogo = await abrir({ escala: 1, ponte: 'delete window.AudioContext; delete window.webkitAudioContext; delete window.OfflineAudioContext; delete window.webkitOfflineAudioContext;' });
conferir(await jogo.comecar(), 'sem WebAudio o jogo começa');
const nada = await jogo.pg(() => { const s = window.__PULSY_TEST__.som, r = s.tocar('tiro-pistola', 1); s.api.menu(); s.api.passo('terra', 1); s.api.mundo(0); s.api.mundo(1); s.api.pausar(true); s.api.pausar(false); s.api.volume(5); s.api.submergir(true); s.api.submergir(false); window.__aguaParada.teste.avancar(1); return [r, window.__aguaParada.estado()]; });
conferir(nada[0] === false && nada[1] === 'jogando' && !jogo.erros().length, 'e nada quebra', [nada, jogo.erros()]);
await jogo.fechar();
jogo = await abrir({ escala: 1, ponte: 'delete window.OfflineAudioContext; delete window.webkitOfflineAudioContext;' });
await jogo.comecar(); await esperar(300);
const vivo = await jogo.pg(() => { const s = window.__PULSY_TEST__.som; return { tiro: s.tocar('tiro-pistola', 1), gemido: s.tocar('afogado-gemido', 0.5), menu: s.tocar('menu', 1), prontos: Object.keys(s.assados).length, vozes: s.vozes() }; });
await esperar(500);
conferir(vivo.tiro && vivo.gemido && vivo.menu && vivo.prontos === 0 && vivo.vozes >= 3 && !jogo.erros().length, 'som que ainda não assou toca pelos nós', [vivo, jogo.erros()]);
await jogo.fechar();
}

// ── armas, itens, lugares e viola (0.17.0) ──────────────────────────────────────────────────
async function comEscuta() {
await comSom({ largura: 320, altura: 180 });   // aqui só se ouve: janela pequena, desenho barato
await pg(() => {
  const T = window.__PULSY_TEST__, t = window.__aguaParada.teste, G = window.PulsyGame, S = T.som, L = window.__ouviu = [], antes = S.api.tocar;
  t.qualidade('baixa'); T.afogados.ambiente(false); T.afogados.limpar();
  S.api.tocar = function (n, v, x, z, op) { L.push([n, op && op.tom || 1, op && op.corte]); return antes.apply(S.api, arguments); };
  window.__andar = (s) => { for (let i = Math.max(1, Math.round(s * 30)); i > 0; i--) t.avancar(1 / 30); };
  window.__so = () => { ['a', 'b', 'x', 'y', 'l', 'r'].forEach((k) => G.onButton(k, false)); G.onAxis(0, 0); T.afogados.limpar(); T.sobrevivencia.definir(100, 100); L.length = 0; };
});
}
if (parte(4)) {
await comEscuta();
console.log('\n[Armas]');
const TIRO = { pistola: 'tiro-pistola', revolver: 'tiro-revolver', submetralhadora: 'tiro-smg', escopeta: 'tiro-escopeta', 'arma-de-cano': 'tiro-cano', 'rifle-de-caca': 'tiro-rifle', fuzil: 'tiro-fuzil', besta: 'besta-solta', 'lanca-chamas': 'lanca-chamas', 'lanca-granadas': 'lanca-granada' };
const armas = await pg((IDS) => {
  const T = window.__PULSY_TEST__, t = window.__aguaParada.teste, r = {};
  for (const id of IDS) { t.teleportar(-760, 660); T.armas.dar(id); T.armas.darMunicao(id, 90); T.armas.equipar(id); T.armas.porPente(id, 6); t.olharPara(0, 0.02, 1); __andar(1.2); __so(); window.PulsyGame.onButton('a', true); __andar(0.1); window.PulsyGame.onButton('a', false); __andar(1.3); r[id] = __ouviu.map((q) => q[0]); }
  return r;
}, Object.keys(TIRO));
for (const id in TIRO) conferir(armas[id].includes(TIRO[id]) && !Object.values(TIRO).some((n) => n !== TIRO[id] && armas[id].includes(n)), `${id}: ${TIRO[id]}`, armas[id]);
conferir(armas.escopeta.includes('bomba') && armas['rifle-de-caca'].includes('ferrolho-rifle') && !armas.pistola.includes('bomba'), 'a bomba e o ferrolho de mão têm som próprio', [armas.escopeta, armas['rifle-de-caca']]);
const resto = await pg(() => {
  const T = window.__PULSY_TEST__, t = window.__aguaParada.teste, G = window.PulsyGame, r = {};
  T.inventario.esvaziar(); T.armas.dar('pistola'); T.armas.darMunicao('pistola', 40); T.inventario.dar('silenciador-improvisado', 1); T.armas.equipar('pistola'); T.armas.porPente('pistola', 6); __andar(1.2); __so(); G.onButton('a', true); __andar(0.1); G.onButton('a', false); __andar(0.3); r.abafado = __ouviu.map((q) => q[0]);
  T.armas.dar('revolver'); T.armas.darMunicao('revolver', 40); T.armas.equipar('revolver'); T.armas.porPente('revolver', 1); __andar(1.2); __so(); T.armas.recarregar(); __andar(3.2); r.tambor = __ouviu.map((q) => q[0]);
  for (const id of ['facao', 'bastao', 'machado']) { T.armas.dar(id); T.armas.equipar(id); __andar(1.2); __so(); const p = t.posicao(); t.olharPara(0, 0.05, 1); __andar(0.1); T.afogados.por('inchado', p[0], p[2] - 1.2, 0); G.onButton('a', true); __andar(0.1); G.onButton('a', false); __andar(1.1); r[id] = __ouviu.map((q) => [q[0], q[1]]); }
  T.afogados.limpar(); return r;
});
conferir(resto.abafado.includes('abafado') && !resto.abafado.includes('tiro-pistola'), 'com silenciador o tiro é outro, e não o mesmo mais baixo', resto.abafado);
conferir(resto.tambor.includes('tambor-abre') && resto.tambor.includes('tambor-fecha'), 'o tambor do revólver abre e fecha', resto.tambor);
const golpe = (id) => resto[id].map((q) => q[0]);
conferir(golpe('facao').includes('golpe-corte') && golpe('machado').includes('golpe-corte') && golpe('bastao').includes('golpe-carne') && !golpe('bastao').includes('golpe-corte'), 'lâmina corta e bastão bate', resto);

console.log('\n[Itens]');
const itens = await pg(() => {
  const T = window.__PULSY_TEST__, t = window.__aguaParada.teste, r = {}; t.teleportar(-760, 660); T.armas.equipar('pistola'); __andar(1);
  for (const id of T.coisas.ids()) { const g = T.coisas.gesto(id, 'curar'); __so(); T.gesticular(g.nome, g.dura, 1, id); __andar(g.dura + 0.9); r[id] = __ouviu.map((q) => q[0]).filter((n) => !/^passo|trocar/.test(n)); }
  __so(); T.inventario.esvaziar(); T.sobrevivencia.definir(100, 100, 30, 30); T.inventario.dar('agua-limpa', 1); r.usou = T.inventario.usar('agua-limpa'); r.naHora = __ouviu.map((q) => q[0]); __andar(2.8); r.jogando = __ouviu.map((q) => q[0]);
  return r;
});
const vazios = Object.keys(itens).filter((k) => Array.isArray(itens[k]) && k !== 'naHora' && itens[k].length < 2), jeitos = new Set(Object.entries(itens).filter(([k]) => !['usou', 'naHora', 'jogando'].includes(k)).map(([, v]) => v.join()));
conferir(!vazios.length, 'cada um dos 23 itens tem pelo menos dois sons no gesto', vazios.map((k) => [k, itens[k]]));
conferir(jeitos.size >= 12, `os itens soam de ${jeitos.size} jeitos diferentes (eram 3)`, [...jeitos]);
conferir(itens.usou === 'feito' && !itens.naHora.length && itens.jogando.filter((n) => n === 'gole').length === 3 && itens.jogando[0] === 'tampa', 'beber jogando: a tampa, três goles, e nada em dobro', [itens.usou, itens.naHora, itens.jogando]);

await fecharSemErro();
}
if (parte(5)) {
await comEscuta();
console.log('\n[Lugares]');
const LUGAR = { campo: [-760, 660], sala: [-602, 246], galpao: [700, 588], rua: [262, 124], tunel: [480, -180] };
for (const nome in LUGAR) {
  const v = await pg(async ([x, z]) => { const t = window.__aguaParada.teste, S = window.__PULSY_TEST__.som; t.teleportar(x, z); __andar(0.6); for (let i = 0; i < 30 && !(S.mesa().volta ? S.mesa().volta.gain.value > 0.1 : S.onde.lugar === 'campo' && !S.mesa().eco); i++) await new Promise((f) => setTimeout(f, 100)); return { lugar: S.onde.lugar, eco: !!S.mesa().eco, volta: S.mesa().volta ? S.mesa().volta.gain.value : 0, piso: S.chaoEm(x, z) }; }, LUGAR[nome]);
  conferir(v.lugar === nome && v.eco === (nome !== 'campo') && (nome === 'campo') === (v.volta < 0.05), `${nome}: ${nome === 'campo' ? 'sem eco, e o nó desligado' : 'o lugar responde'}`, v);
}
const ecos = await pg(async () => {
  const S = window.__PULSY_TEST__.som, M = window.__medir, r = {};
  for (const l of ['campo', 'sala', 'rua', 'galpao', 'tunel']) {
    const x = await M.cena(3.2, (c, m) => { S.mudarEco(m, l, true); S.soar(m, 'golpe-madeira', 1, 0, 20000, 0.1, 1, null); }), e = (a, b) => M.lufs(x.map((d) => d.subarray(a * 48000, b * 48000)), Math.min(0.1, b - a));
    r[l] = { golpe: e(0.1, 0.25), meio: e(0.45, 0.6), fim: e(1.3, 1.5), pico: M.pico(x) };
  }
  return r;
});
console.log('    ' + Object.entries(ecos).map(([k, v]) => `${k} ${v.golpe.toFixed(0)}/${v.meio.toFixed(0)}/${v.fim.toFixed(0)}`).join(' · ') + ' LUFS no golpe / 0,4 s / 1,3 s depois');
conferir(ecos.campo.meio < -90 && ecos.sala.meio < ecos.galpao.meio - 8 && ecos.tunel.fim > ecos.galpao.fim + 8 && ecos.tunel.fim < ecos.tunel.golpe - 14, 'a sala fecha logo, o galpão demora e o túnel demora mais', ecos);
conferir(Object.values(ecos).every((v) => Math.abs(v.golpe - ecos.campo.golpe) < 3 && v.pico < 0.95), 'o eco não muda a força do som direto em mais de 3 dB', ecos);
const vale = await pg(async () => {
  const S = window.__PULSY_TEST__.som, M = window.__medir, t = window.__aguaParada.teste, r = {};
  const cena = (o) => M.cena(9, (c, m) => { const A = S.montarAmbiente(m); Object.assign(A, o); A.proxNota = A.proxBicho = A.proxViola = 99; for (let k = 0.1; k < 8.8; k += 0.1) c.suspend(k).then(() => { A.rajada = 0.4; A.proxVento = 99; S.andarAmbiente(A, c.currentTime + 0.03, 0.45, 0, 0, false); c.resume(); }); }).then((x) => M.lufs(x.map(M.cel).map((d) => d.subarray(4 * 48000)), 3));
  S.pedirLaco('laco-rio'); for (let i = 0; i < 80 && !(S.lacos['laco-rio'] && S.lacos['laco-rio'].b); i++) await new Promise((f) => setTimeout(f, 100));
  r.longe = await cena({ rio: 0 }); r.perto = await cena({ rio: 1 }); r.tunel = await cena({ lugar: 'tunel' });
  const horas = (l, h) => { const q = {}; for (let i = 0; i < 400; i++) { const n = S.lugares.sortear(l, h); q[n] = 1; } return Object.keys(q); };
  r.manha = horas('campo', 6); r.meioDia = horas('campo', 13); r.noite = horas('campo', 23); r.buraco = horas('tunel', 12);
  const m = window.__PULSY_TEST__.agua, p = m.rio()[2]; t.teleportar(p[0] + p[2] + 3, p[1]); __andar(1); r.margem = S.onde.rio; t.teleportar(-760, 660); __andar(1); r.serra = S.onde.rio;
  return r;
});
conferir(vale.perto > vale.longe + 6 && vale.margem > 0.6 && vale.serra < 0.05, 'o rio cresce quando se chega perto dele', vale);
conferir(vale.manha.includes('sabia') && !vale.meioDia.includes('sabia') && vale.meioDia.includes('cigarra') && vale.noite.includes('bacurau') && !vale.noite.includes('bem-te-vi') && vale.buraco.includes('pingo') && !vale.buraco.includes('passaro'), 'cada bicho tem a sua hora e o seu lugar', vale);
const vozes = await pg(async () => { const T = window.__PULSY_TEST__, t = window.__aguaParada.teste, r = {}; for (const tipo of ['andarilho', 'inchado', 'corredor', 'sirene', 'blindado']) { t.teleportar(-760, 660); __so(); const p = t.posicao(); T.afogados.surgir(tipo, 1, p[0], p[2] - 9); for (let i = 0; i < 160 && !__ouviu.some((q) => /gemido|arfa|canta/.test(q[0])); i++) t.avancar(0.1); r[tipo] = __ouviu.filter((q) => /gemido|arfa|canta|alerta/.test(q[0])); } T.afogados.limpar(); return r; });
conferir(vozes.inchado.some((q) => q[0] === 'inchado-gemido') && vozes.andarilho.some((q) => q[0] === 'afogado-gemido') && vozes.blindado.every((q) => q[2] === 1500), 'cada tipo de Afogado geme com a sua voz', vozes);

await fecharSemErro();
}
if (parte(6)) {
await comEscuta();
console.log('\n[Viola]');
const viola = await pg(async () => {
  const S = window.__PULSY_TEST__.som, M = window.__medir, V = S.viola, r = { fora: [] };
  // afinação: cada corda assada, contra a nota que ela diz ter
  for (const [nome, f] of [['viola-grave', 98], ['viola-media', 196], ['viola-aguda', 392]]) for (const b of S.assados[nome]) {
    const d = b.getChannelData(0), T = b.sampleRate, n = Math.min(Math.round(T * 1.5), d.length - 1600); // 1,5 s: a corda é um par, e em 0,6 s o batimento das duas empurrava o pico (8 falhas falsas em 200)
    let melhor = 0, q0 = 0;
    for (let q = f * 0.97; q < f * 1.03; q += f * 0.0005) { let c = 0, s = 0; for (let i = 0; i < n; i++) { const w = 2 * Math.PI * q * i / T, h = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n); c += d[1600 + i] * h * Math.cos(w); s += d[1600 + i] * h * Math.sin(w); } if (c * c + s * s > melhor) { melhor = c * c + s * s; q0 = q; } }
    r.fora.push([nome, +(1200 * Math.log2(q0 / f)).toFixed(1)]);
  }
  const ouvir = (o, ap) => { const n = { toques: 0 }; return M.cena(16, (c, m) => { const A = S.montarAmbiente(m); Object.assign(A, o); A.proxBicho = A.proxNota = 99; A.proxViola = 0; A.toca = true; A.eraTitulo = o.titulo; A.vento.g.gain.value = 0; for (let k = 0.1; k < 15.8; k += 0.1) c.suspend(k).then(() => { A.rajada = 0; A.proxVento = 99; S.andarAmbiente(A, c.currentTime + 0.03, 0.45, ap(c.currentTime), 0, false); c.resume(); }); }).then((x) => { const y = x.map(M.cel), e = (a, b) => M.lufs(y.map((d) => d.subarray(a * 48000, b * 48000)), 1); return { cedo: e(1, 6), tarde: e(8, 14), pico: M.pico(x) }; }); };
  r.titulo = await ouvir({ titulo: true }, () => 0); r.vale = await ouvir({}, () => 0);
  // a moda do título, com o perigo chegando aos 7 s: só a viola, sem o resto da música de perseguição
  r.modas = Object.keys(V.MODAS).map((k) => V.MODAS[k].notas.length);
  const A = S.ambiente(), antes = A.viola; A.titulo = false; A.toca = true; S.andarAmbiente(A, S.mesa().c.currentTime, 0.1, 0.9, 0, false); r.calou = A.viola !== antes && A.toca === false && A.proxViola > S.mesa().c.currentTime + 15;
  S.api.musica(0); await new Promise((f) => setTimeout(f, 400)); r.zero = S.mesa().volMusica.gain.value; S.api.musica(8); await new Promise((f) => setTimeout(f, 400)); r.oito = S.mesa().volMusica.gain.value;
  return r;
});
console.log('    LUFS no celular: título ' + viola.titulo.cedo.toFixed(1) + ' · vale ' + viola.vale.cedo.toFixed(1));
conferir(viola.fora.every((q) => Math.abs(q[1]) < 6), 'as cordas estão afinadas (menos de 6 centavos fora)', viola.fora);
conferir(viola.titulo.cedo > -36 && viola.titulo.cedo < -20 && viola.titulo.pico < 0.9 && viola.vale.cedo < viola.titulo.cedo - 2, 'no título ela toca de verdade; no vale, ao longe', [viola.titulo, viola.vale]);
conferir(viola.calou, 'quando alguém persegue, a viola cala na hora e não volta logo', viola.calou);
conferir(viola.zero < 0.01 && Math.abs(viola.oito - 1) < 0.02, 'o volume da música é separado', [viola.zero, viola.oito]);
await fecharSemErro();
}
terminar('testar-som');
