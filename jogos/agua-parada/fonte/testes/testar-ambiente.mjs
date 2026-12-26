#!/usr/bin/env node
/**
 * Ambiente: luz, névoa, céu, chão, vegetação, água, ar e sombra pintada.
 *
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-ambiente.mjs [--capturas <pasta>]
 */
import { abrir, conferir, terminar } from './comum.mjs';

const jogo = await abrir({ largura: 828, altura: 411 });
const T = (nome, ...a) => jogo.pg(([n, args]) => window.__aguaParada.teste[n](...args), [nome, a]);
const veg = () => jogo.pg(() => window.__PULSY_TEST__.vegetacao.diagnostico());
const amb = () => jogo.pg(() => window.__PULSY_TEST__.ambiente());
conferir(await jogo.comecar(), 'a partida começa');
await jogo.telaCheia(true);
await jogo.pg(() => { const a = window.__PULSY_TEST__.afogados; if (a) { a.ambiente(false); a.limpar(); } });

console.log('\n— Luz e névoa');
const l = await amb();
conferir(Math.abs(Math.hypot(...l.sol) - 1) < 1e-3 && l.sol[0] < 0 && l.sol[2] > 0, 'Palco.direcaoSol é unitário e aponta para sudoeste', l.sol);
conferir(l.elevacao > 24 && l.elevacao < 32, `sol baixo (${l.elevacao}° do horizonte)`, l.elevacao);
conferir(l.antialias === true && l.sombraReal === false, 'contexto com suavização na qualidade automática e sombra em tempo real desligada', l);
conferir(l.materiaisSemNevoa.length === 0, 'todo material iluminado da cena recebe a névoa com direção', l.materiaisSemNevoa);

console.log('\n— Vegetação');
await T('teleportar', -700, 575);
let v = await veg();
conferir(v.tufos > 1500 && v.faltam === 0, `o capim em volta nasce pronto depois do teleporte (${v.tufos} tufos)`, v);
conferir(v.ocupados === 0 && v.arbOcupados === 0, 'nada nasce onde há estrada ou construção', v);
// Um lugar ocupado de mentira: metade do mundo a leste do jogador. Nada pode nascer ali.
const falso = await jogo.pg(() => window.__PULSY_TEST__.ambienteOcupar(-700));
conferir(falso.tufos > 500 && falso.leste === 0 && falso.arvoresLeste === 0 && falso.arbustosLeste === 0, 'com o leste marcado como ocupado, capim, arbusto, árvore e pedra só nascem a oeste', falso);
await jogo.pg(() => window.__PULSY_TEST__.ambienteOcupar(null));

console.log('\n— Tetos por qualidade (só o ambiente, pior giro em 5 lugares)');
const LUGARES = [[-760, 700], [-640, 520], [-380, -520], [300, 120], [560, 640]];
const TETO = { alta: [28, 45000, 4200], media: [27, 28000, 2000], baixa: [25, 19000, 700] }; // dois dos lugares ficam nas cidades, que têm calçada; o jogo inteiro lá está em testar-cidade; o terceiro é a torre de rádio, com o jogo inteiro em testar-serra (28 desde a 0.11.0)
for (const q of ['alta', 'media', 'baixa']) {
  let d = 0, t = 0, n = 0;
  await T('qualidade', q);
  for (const [x, z] of LUGARES) {
    await T('teleportar', x, z); await T('avancar', 1);      // assentado: logo após o teleporte há um pico que some em meio segundo
    const r = await jogo.pg(() => window.__PULSY_TEST__.ambienteGiro());
    d = Math.max(d, r.desenhos); t = Math.max(t, r.triangulos); n = Math.max(n, r.tufos);
  }
  conferir(d <= TETO[q][0] && t <= TETO[q][1] && n <= TETO[q][2] && n > 50, `${q}: ${d} chamadas, ${t} triângulos, ${n} tufos (teto ${TETO[q].join(' / ')})`, { d, t, n });
}

console.log('\n— Água e ar');
await T('qualidade', 'media');
const agua = await jogo.pg(() => {
  const W = window.__PULSY_TEST__, A = W.agua, t = window.__aguaParada.teste, r = { sobe: 0, secos: 0, fundo: 0, raso: 9, paredao: 0, naPista: 0, lagosSecos: 0 };
  const R = A.rio(), h = (x, z) => t.mundo(x, z).altura; r.pontos = R.length; r.lagos = A.lagos().length;
  for (let i = 0; i < R.length; i++) {
    const [x, z, w, y] = R[i]; if (i && y > R[i - 1][3] + 1e-6) r.sobe++;
    if (Math.abs(z) > 1000 || W.estradas.ocupa(x, z, 18)) continue;
    const f = A.fundo(x, z), n = A.nivel(x, z); if (n === null || Math.abs(n - f - h(x, z)) > 0.02) r.secos++;
    r.fundo = Math.max(r.fundo, f); r.raso = Math.min(r.raso, f);
  }
  for (const l of A.lagos()) if (!(A.fundo(l.x, l.z) > 0.8)) r.lagosSecos++;
  // nas pistas principais não há rio: a estrada passa em aterro (só poça, de uns 5 cm)
  for (const e of W.estradas.trechos()) for (let k = 0; k <= e.L; k += 6) { const u = k / e.L, x = e.a[0] + (e.b[0] - e.a[0]) * u, z = e.a[1] + (e.b[1] - e.a[1]) * u; if (W.estradas.ocupa(x, z, 0) && A.fundo(x, z) > 0.06) r.naPista++; }
  r.seco = [A.nivel(-700, 560), A.fundo(-700, 560)]; r.poca = [A.nivel(-758.6, 697.6) - h(-758.6, 697.6), A.fundo(-758.6, 697.6)];
  t.teleportar(-752, 612); t.olharPara(0, 0.1, 1); r.malha = A.malha(); r.ar = W.ar();
  t.qualidade('baixa'); t.olharPara(0, 0.1, 1); r.arNaBaixa = W.ar().visivel; r.malhaBaixa = A.malha().desenha;
  return r;
});
conferir(agua.pontos > 100 && agua.sobe === 0 && agua.secos === 0, `o rio do mapa só desce e tem água em todo o curso (${agua.pontos} pontos)`, agua);
conferir(agua.lagos === 8 && agua.lagosSecos === 0, 'represa e açudes cheios', agua);
conferir(agua.fundo < 1.2 && agua.raso > 0.25, `dá para atravessar a pé: fundo entre ${agua.raso.toFixed(2)} e ${agua.fundo.toFixed(2)} m`, agua);
conferir(agua.naPista === 0, 'nenhuma estrada fica debaixo do rio', agua.naPista);
conferir(agua.seco[0] === null && agua.seco[1] === 0 && agua.poca[1] > 0 && agua.poca[1] < 0.1 && agua.poca[0] >= 0, 'Agua.nivel e Agua.fundo: seco no pasto, dedo d’água na poça do comboio', { seco: agua.seco, poca: agua.poca });
conferir(agua.malha.corpos > 60 && !agua.malha.cheia && agua.ar.visivel && agua.ar.neblinas > 3, `malha da água com ${agua.malha.triangulos} triângulos, neblina baixa em ${agua.ar.neblinas} lugares`, agua);
conferir(!agua.arNaBaixa && agua.malhaBaixa <= agua.malha.triangulos, 'na qualidade baixa o ar some e há menos poças', agua);
await T('teleportar', -60, 300);
v = await veg();
conferir(v.ocupados === 0 && v.arbOcupados === 0, 'nada nasce dentro do rio', v);

console.log('\n— Detalhe das árvores');
await T('qualidade', 'alta');
const det = await jogo.pg(() => {
  const t = window.__aguaParada.teste, W = window.__PULSY_TEST__, r = { perto: 0, longe: 0, erradas: 0, trocas: 0 };
  t.teleportar(-640, 520);
  const conta = () => { for (const a of W.niveis()) { if (a.nivel === 0) r.perto++; else r.longe++; if ((a.nivel === 0 && a.dist > 35 * 1.1 + 0.1) || (a.nivel === 1 && a.dist < 35 * 0.95 - 0.1)) r.erradas++; } };
  for (let i = 0; i < 12; i++) { t.olharPara(i * Math.PI / 6, 0.1, 1); conta(); }
  return r;
});
conferir(det.longe > 0 && det.erradas === 0, `árvore cheia até ~35 m e a de longe adiante (${det.perto} perto, ${det.longe} longe no giro)`, det);

console.log('\n— Sombra em tempo real (opcional)');
const real = await jogo.pg(() => {
  const t = window.__aguaParada.teste, W = window.__PULSY_TEST__, r = {}, olhar = () => { t.olharPara(0.15, 0.1, 3); return window.__aguaParada.info(); };
  t.teleportar(-697, 575);
  t.qualidade('media'); r.naMedia = W.sombraReal(true);
  t.qualidade('alta'); r.naAlta = W.ambiente().sombraReal; const com = olhar();
  r.desligou = W.sombraReal(false) === false; const sem = olhar();
  return Object.assign(r, { com: [com.desenhos, com.triangulos, com.texturas], sem: [sem.desenhos, sem.triangulos, sem.texturas] });
});
conferir(real.naMedia === false && real.naAlta === true && real.desligou, 'a escolha do jogador só vale na qualidade alta', real);
conferir(real.com[0] > real.sem[0] && real.com[2] > real.sem[2], `ligada custa ${real.com[0] - real.sem[0]} chamadas e ${real.com[1] - real.sem[1]} triângulos; desligada, devolve a memória`, real);

console.log('\n— Andar 600 m');
await T('qualidade', 'media');
await T('teleportar', -760, 300);
await T('avancar', 0.2);
const m0 = await jogo.pg(() => window.__aguaParada.info());
const caminhada = await jogo.pg(() => {
  // passo a passo, sem preparar: exercita a geração fatiada, como quem anda
  const t = window.__aguaParada.teste; let maior = 0;
  for (let i = 1; i <= 300; i++) { window.__PULSY_TEST__.ambienteAndar(-760 + i * 2, 300); const a = performance.now(); t.avancar(1 / 30); maior = Math.max(maior, performance.now() - a); }
  t.avancar(4);
  return { maior: Math.round(maior), pos: t.posicao(), ped: t.pedacos() };
});
v = await veg();
conferir(Math.abs(caminhada.pos[0] + 160) < 3 && caminhada.ped.pendentes === 0 && v.faltam === 0, 'andou 600 m e o mundo em volta terminou de nascer', { caminhada, v });
// Estradas e prédios mudam de lugar para lugar: só vale comparar o mesmo ponto.
await T('teleportar', -760, 300); await T('avancar', 1);
const m1 = await jogo.pg(() => window.__aguaParada.info());
conferir(m1.geometrias <= m0.geometrias + 2 && m1.texturas <= m0.texturas, `sem crescimento: ${m0.geometrias} → ${m1.geometrias} geometrias, ${m0.texturas} → ${m1.texturas} texturas`, { m0, m1 });
const s = await amb();
conferir(s.sombrasPendentes === 0 && s.pontosEscuros > 200, `a sombra pintada acompanhou (${s.pontosEscuros} pontos escuros)`, s);

console.log('\n— Contexto perdido e devolvido');
await T('teleportar', -640, 520); await T('olharPara', 2.4, -0.05, 3);
const antes = await jogo.pg(() => window.__PULSY_TEST__.ambienteCores());
const contexto = await jogo.pg(() => new Promise((fim) => {
  const c = document.getElementById('jogo'), gl = c.getContext('webgl2'), ext = gl.getExtension('WEBGL_lose_context');
  let perdeu = false;
  c.addEventListener('webglcontextlost', () => { perdeu = true; setTimeout(() => ext.restoreContext(), 80); }, { once: true });
  c.addEventListener('webglcontextrestored', () => setTimeout(() => fim({ perdeu, voltou: !gl.isContextLost() }), 60), { once: true });
  setTimeout(() => fim({ perdeu, voltou: false }), 5000);
  ext.loseContext();
}));
await T('olharPara', 2.4, -0.05, 3);
const depois = await jogo.pg(() => window.__PULSY_TEST__.ambienteCores());
conferir(contexto.perdeu && contexto.voltou, 'o contexto caiu e voltou', contexto);
const dif = antes.map((c, i) => Math.max(...c.map((x, k) => Math.abs(x - depois[i][k]))));
conferir(Math.max(...dif) < 14, 'céu, chão, capim e sombra voltam iguais (diferença média por faixa da tela)', { dif, antes, depois });
await jogo.capturar('contexto-devolvido.png');

const erros = jogo.erros().filter((e) => !/Context (Lost|Restored)/i.test(e));
conferir(erros.length === 0, 'nenhum erro no console', erros.slice(0, 5));
await jogo.fechar();

console.log('\n— Qualidade automática');
const au = await abrir({ largura: 420, altura: 370 }); await au.comecar();
const aq = await au.pg(() => {
  const q = window.__PULSY_TEST__.autoQ, n = (k, ms, at) => { let r = ''; for (let i = 0; i < k; i++) r = q(ms, at); return r; }, o = {}; window.__aguaParada.teste.qualidade('alta');
  o.boa = n(4, 16.7); o.uma = q(18.8); o.volta = q(16.8); o.cai = n(2, 18.8); o.cedo = n(14, 16.7); o.sobe = n(1, 16.7); o.cai2 = n(2, 25); o.ataque = n(60, 16.7, true); o.depois = n(1, 16.7, false); return o;
});
conferir(aq.uma === 'alta' && aq.volta === 'alta' && aq.cai === 'media' && aq.cedo === 'media' && aq.sobe === 'alta' && aq.cai2 === 'media' && aq.ataque === 'media' && aq.depois === 'alta', 'desce com 4 s abaixo de 54 qps, espera mais a cada descida e não sobe durante o ataque', aq);
await au.fechar();

console.log('\n— Qualidade baixa salva');
const leve = await abrir({ largura: 420, altura: 370, prefs: { versao: 1, som: false, qualidade: 'baixa' } });
await leve.comecar();
const lb = await leve.pg(() => window.__PULSY_TEST__.ambiente());
conferir(lb.antialias === false, 'com a qualidade baixa salva, o contexto abre sem suavização', lb.antialias);
conferir(leve.erros().length === 0, 'nenhum erro na qualidade baixa', leve.erros().slice(0, 5));
await leve.fechar();
terminar('ambiente');
