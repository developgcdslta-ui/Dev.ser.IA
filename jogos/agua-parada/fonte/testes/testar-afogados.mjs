#!/usr/bin/env node
/**
 * Teste dos Afogados (62-afogados.js): abre o cartucho num Chrome sem janela, nas condições do
 * Console (ponte simulada, rede barrada), começa a partida e confere surgimento, perseguição,
 * ataque, barulho, queda e o teto de desenho com 40 ativos.
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-afogados.mjs
 *     opções: --cartucho <arquivo>   --capturas <pasta>
 */
import { abrir, conferir, terminar } from './comum.mjs';

console.log('\n[Afogados]');
const jogo = await abrir({ largura: 828, altura: 411 });
const { pg, capturar } = jogo;
conferir(await jogo.comecar(), 'começa a partida');
await jogo.telaCheia(true);
conferir(await pg(() => !!(window.__PULSY_TEST__.afogados) && window.__aguaParada.teste.sistemas().includes('afogados')), 'sistema "afogados" registrado, com gancho de teste');
await pg(() => { window.requestAnimationFrame = () => 1; });

// Tudo daqui em diante roda com o laço na mão (teste.avancar), sem o surgimento de ambiente.
await pg(() => { const a = window.__PULSY_TEST__.afogados; a.ambiente(false); a.limpar(); window.__danos = 0; window.__mortos = 0; });

// 1. surgem a 10–25 m, de pé no chão
const surg = await pg(() => {
  const a = window.__PULSY_TEST__.afogados, t = window.__aguaParada.teste, p = t.posicao(), o = t.olhar();
  // à frente da câmera (a câmera olha para yaw; o corpo, para rumo)
  const fx = Math.sin(o.rumo), fz = Math.cos(o.rumo);
  let n = 0;
  for (let k = 0; k < 4; k++) n += a.surgir('andarilho', 2, p[0] + fx * (12 + k * 3) + fz * (k - 1.5) * 3, p[2] + fz * (12 + k * 3) - fx * (k - 1.5) * 3);
  t.avancar(0.1);
  const l = a.lista();
  return { n, lote: a.lote(), dist: l.map((e) => Math.hypot(e.x - p[0], e.z - p[2])), chao: l.every((e) => { const d = e.y - t.mundo(e.x, e.z).altura; return d > -0.01 && d < 0.056; }), info: window.__aguaParada.info() };
});
conferir(surg.n === 8 && surg.dist.every((d) => d >= 8 && d <= 27), 'surgem 8 Afogados entre 10 e 25 m do jogador', surg.dist.map((d) => +d.toFixed(1)));
conferir(surg.lote.partes === 10 && surg.lote.capacidade === 40 && surg.lote.visivel && surg.lote.ativos === 8 && surg.chao, `lote de 40 com ${surg.lote.partes} partes desenhadas, pés no chão`, surg.lote);
await capturar('afogados-surgidos.png');

// 2. jogador parado: eles chegam e o dano dispara
const chegada = await pg(() => {
  const a = window.__PULSY_TEST__.afogados, t = window.__aguaParada.teste, p = t.posicao();
  // o evento é observado pelo gancho de barulho? não: conta pelo estado "atacando" e pela distância
  let atacou = false, perto = 1e9, estados = {};
  a.barulho(p[0], p[2], 60); // chama os que nasceram de costas
  for (let k = 0; k < 40 && !atacou; k++) {
    t.avancar(0.5);
    const l = a.lista();
    for (const e of l) { perto = Math.min(perto, Math.hypot(e.x - p[0], e.z - p[2])); if (e.estado === 'atacando') atacou = true; }
  }
  t.avancar(1.0);
  for (const e of a.lista()) estados[e.estado] = (estados[e.estado] || 0) + 1;
  return { atacou, perto, estados, danos: window.__PULSY_TEST__.afogados.danos ? window.__PULSY_TEST__.afogados.danos() : -1 };
});
conferir(chegada.atacou && chegada.perto < 1.6, 'com o jogador parado, eles chegam e atacam', chegada);
conferir(chegada.danos > 0, `o evento dano-jogador dispara (${chegada.danos} golpes)`, chegada);
await capturar('afogados-atacando.png');

// 3. barulho longe faz um parado investigar
const barulho = await pg(() => {
  const a = window.__PULSY_TEST__.afogados, t = window.__aguaParada.teste, p = t.posicao(), o = t.olhar();
  a.limpar();
  // 40 m atrás do jogador: longe da visão (24 m)
  const x = p[0] - Math.sin(o.rumo) * 40, z = p[2] - Math.cos(o.rumo) * 40;
  let id = -1, antes = null;
  for (let k = 0; k < 12 && id < 0; k++) { a.limpar(); a.surgir('andarilho', 1, x, z); antes = a.lista()[0]; if (antes.estado === 'parado') id = antes.id; }
  const bx = antes.x - Math.sin(o.rumo) * 20, bz = antes.z - Math.cos(o.rumo) * 20;
  a.barulho(bx, bz, 8);   // fraco demais para chegar: não reage
  const surdo = a.lista()[0].estado;
  a.barulho(bx, bz, 40);
  const ouviu = a.lista()[0].estado;
  t.avancar(6);
  const depois = a.lista()[0];
  return { antes: antes.estado, surdo, ouviu, d0: Math.hypot(antes.x - bx, antes.z - bz), d1: Math.hypot(depois.x - bx, depois.z - bz), estado: depois.estado };
});
conferir(barulho.antes === 'parado' && barulho.surdo === 'parado' && barulho.ouviu === 'investigando' && barulho.d1 < barulho.d0 - 4, 'um barulho longe faz o Afogado parado ir investigar (e fora do raio não ouve)', barulho);

// 4. ferirEm até zerar: caído, afogado-morto, some
const queda = await pg(() => {
  const a = window.__PULSY_TEST__.afogados, t = window.__aguaParada.teste;
  const e = a.lista()[0];
  a.ferir(e.id, 25, 0, 1);
  const vivo = a.lista()[0];
  a.ferir(e.id, 25, 0, 1); a.ferir(e.id, 25, 0, 1);
  const caido = a.lista()[0];
  t.avancar(1);
  const aindaLa = a.lista().length;
  t.avancar(8); a.lista(); t.avancar(6);
  return { vida1: vivo.vida, estado: caido.estado, vida: caido.vida, aindaLa, depois: a.lista().length, mortos: a.mortos ? a.mortos() : -1 };
});
conferir(queda.vida1 === 35 && queda.estado === 'caido' && queda.vida === 0 && queda.aindaLa === 1 && queda.depois === 0, 'ferirEm tira vida; ao zerar cai e some depois de alguns segundos', queda);
conferir(queda.mortos === 1, 'o evento afogado-morto dispara uma vez', queda);

// 4b. reações, com cada um posto a dedo no mesmo lugar aberto
await pg(() => {
  const af = window.__PULSY_TEST__.afogados, t = window.__aguaParada.teste;
  window.R = { af, t, X: -760, Z: 660, v: (i) => af.lista().find((e) => e.id === i) || { estado: 'livre', vida: -1 },
    zerar() { af.limpar(); t.teleportar(-760, 660); t.olharPara(0, 0, 1); t.avancar(0.5); } };
});
const ataque = await pg(() => {
  R.zerar(); const i = R.af.por('andarilho', R.X, R.Z - 1.0, 0, 'perseguindo'); let k = 0; while (R.v(i).estado !== 'atacando' && k++ < 60) R.t.avancar(1 / 30);
  const d0 = R.af.danos(); let preparo = 0; while (R.af.danos() === d0 && preparo < 2) { R.t.avancar(1 / 30); preparo += 1 / 30; }
  R.zerar(); const j = R.af.por('andarilho', R.X, R.Z - 1.0, 0, 'perseguindo'); k = 0; while (R.v(j).estado !== 'atacando' && k++ < 60) R.t.avancar(1 / 30);
  const d1 = R.af.danos(); R.t.avancar(0.15); R.t.teleportar(R.X, R.Z + 1.5); R.t.avancar(0.5); return { preparo, esquivou: R.af.danos() === d1 };
});
conferir(ataque.preparo >= 0.33 && ataque.preparo <= 0.5 && ataque.esquivou, 'o golpe tem 0,4 s de preparo à vista, e quem recua não leva', ataque);
const reage = await pg(() => {
  R.zerar(); let i = R.af.por('andarilho', R.X, R.Z - 6, 0, 'perseguindo'); R.t.avancar(0.3); const z0 = R.v(i).z; R.t.avancar(0.3); const livre = R.v(i).z - z0;
  const z1 = R.v(i).z; R.af.ferir(i, 28, 0, -1, 'tronco'); const tonto = R.v(i).tonto; R.t.avancar(0.3); const freou = R.v(i).z - z1;
  R.af.ferir(i, 5, 0, -1, 'pernas', true); const caiu = R.v(i).estado; R.t.avancar(3.6); const levantou = R.v(i).estado;
  R.zerar(); i = R.af.por('andarilho', R.X, R.Z - 6, 0, 'perseguindo'); R.af.ferir(i, 99, 0, -1, 'tronco'); R.t.avancar(1); const costas = R.af.cabeca(i)[2] - R.v(i).z, b1 = R.v(i).brucos;
  R.zerar(); i = R.af.por('andarilho', R.X, R.Z - 6, 0, 'perseguindo'); R.af.ferir(i, 99, 1, 0, 'tronco'); R.t.avancar(1); const lado = R.af.cabeca(i)[0] - R.v(i).x;
  return { livre, tonto, freou, caiu, levantou, costas, b1, lado };
});
conferir(reage.livre > 0.15 && reage.tonto && reage.freou < 0, 'tiro empurra e trava quem vinha andando', reage);
conferir(reage.caiu === 'caido' && (reage.levantou === 'perseguindo' || reage.levantou === 'atacando'), 'derrubado, levanta e volta a perseguir', reage);
conferir(reage.costas < -0.8 && !reage.b1 && reage.lado > 0.8, 'o corpo cai na direção do impacto (para trás e de lado)', reage);
const cadeia = await pg(() => {
  R.zerar(); const a = R.af.por('andarilho', R.X, R.Z - 10, 0, 'parado'), b = R.af.por('andarilho', R.X + 6, R.Z - 18, Math.PI, 'parado'), c = R.af.por('andarilho', R.X + 20, R.Z - 40, Math.PI, 'parado');
  let k = 0; while (R.v(a).estado !== 'perseguindo' && k++ < 60) R.t.avancar(1 / 30); const b0 = R.v(b).estado; R.t.avancar(1.5); return { a: R.v(a).estado, b0, b: R.v(b).estado, c: R.v(c).estado };
});
conferir(cadeia.a === 'perseguindo' && cadeia.b0 === 'parado' && cadeia.b !== 'parado' && cadeia.c === 'parado', 'quem vê chama os vizinhos, com atraso; quem está longe não ouve', cadeia);
const vistas = await pg(() => { R.zerar(); let m = 0; for (let k = 0; k < 30; k++) R.af.por('andarilho', R.X - 8 + (k % 10) * 1.6, R.Z - 14 - Math.floor(k / 10) * 2, 0, 'parado'); for (let k = 0; k < 45; k++) { R.t.avancar(1 / 30); m = Math.max(m, R.af.vistasPorQuadro()); } return { m, viram: R.af.lista().filter((e) => e.estado === 'perseguindo').length }; });
conferir(vistas.m > 0 && vistas.m <= 6 && vistas.viram === 30, 'linha de visão: no máximo 6 consultas por quadro, e todos acabam vendo', vistas);
const separa = await pg(() => { R.zerar(); for (let k = 0; k < 8; k++) R.af.por('andarilho', R.X, R.Z - 8 - k * 0.1, 0, 'perseguindo'); R.t.avancar(6); const l = R.af.lista(); let m = 9; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) m = Math.min(m, Math.hypot(l[i].x - l[j].x, l[i].z - l[j].z)); return m; });
conferir(separa > 0.45, `8 em cima do jogador não se empilham (menor distância ${separa.toFixed(2)} m)`, separa);
await capturar('afogados-cercado.png');
const tipos = await pg(() => {
  const r = {};
  R.zerar(); let i = R.af.por('blindado', R.X, R.Z - 10, 0, 'parado'), v = R.v(i).vida; R.af.ferir(i, 50, 0, -1, 'cabeca'); r.capacete = v - R.v(i).vida; R.af.ferir(i, 50, 0, -1, 'tronco'); r.colete = v - R.v(i).vida;
  R.zerar(); i = R.af.por('inchado', R.X, R.Z - 3, 0, 'parado'); R.af.ferir(i, 999, 0, 0.2, 'tronco'); r.manchas = window.__PULSY_TEST__.efeitos().manchas;
  R.zerar(); i = R.af.por('corredor', R.X, R.Z - 22, 0, 'perseguindo'); R.t.avancar(1); r.corredor = R.v(i).z - (R.Z - 22);
  R.zerar(); i = R.af.por('sirene', R.X, R.Z - 14, 0, 'perseguindo'); const j = R.af.por('andarilho', R.X + 10, R.Z - 50, Math.PI, 'parado'); R.t.avancar(3); r.chamado = R.v(j).estado; return r;
});
conferir(tipos.capacete === 0 && Math.abs(tipos.colete - 27) < 0.01 && tipos.manchas >= 1 && tipos.corredor > 3 && tipos.chamado === 'investigando', 'especiais: capacete e colete do blindado, poça do inchado, corredor rápido, grito da sirene', tipos);

// 4b. noite e chuva (30-sistemas.md, §4.4), com um clima de mentira
const clima = await pg(() => {
  const r = { fator: {} }, C = { dia: { noite: false, chuva: 0, estado: 'limpo', lanterna: 0 }, noite: { noite: true, chuva: 0, estado: 'limpo', lanterna: 0 }, lanterna: { noite: true, chuva: 0, estado: 'limpo', lanterna: 1 },
    chuva: { noite: false, chuva: 0.6, estado: 'chuva', lanterna: 0 }, tempestade: { noite: false, chuva: 1, estado: 'tempestade', lanterna: 0 }, noiteDeChuva: { noite: true, chuva: 0.6, estado: 'chuva', lanterna: 0 } };
  const ve = (d) => { R.zerar(); const i = R.af.por('andarilho', R.X, R.Z - d, 0, 'parado'); R.t.avancar(0.8); return R.v(i).estado === 'perseguindo'; };
  const ouve = (d) => { R.zerar(); const i = R.af.por('andarilho', R.X, R.Z - 30, Math.PI, 'parado'); R.af.barulho(R.X, R.Z - 30 + d, 40); R.t.avancar(0.1); return R.v(i).estado === 'investigando'; };
  for (const k of Object.keys(C)) {
    const f = R.af.clima(C[k]); let v = 0, o = 0;
    for (let d = 4; d <= 26; d += 1) if (ve(d)) v = d;
    for (let d = 10; d <= 42; d += 2) if (ouve(d)) o = d;
    R.zerar(); const i = R.af.por('andarilho', R.X, R.Z - 24, 0, 'perseguindo'); R.t.avancar(1); const z = R.v(i).z; R.t.avancar(4); r[k] = { ve: v, ouve: o, vel: +((R.v(i).z - z) / 4).toFixed(2), alvos: f.alvos };
  }
  R.af.clima(null); R.zerar(); return r;
});
const cl = (a, b, x) => Math.abs(a / b - x) < 0.06;
conferir(clima.dia.ve >= 22 && clima.noite.ve >= 11 && clima.noite.ve <= 12 && clima.lanterna.ve >= 17 && clima.lanterna.ve <= 18 && clima.chuva.ve === 14 && clima.tempestade.ve <= 12 && clima.noiteDeChuva.ve === 7, `vê a ${clima.dia.ve} m de dia, ${clima.noite.ve} de noite (${clima.lanterna.ve} com lanterna), ${clima.chuva.ve} na chuva, ${clima.tempestade.ve} na tempestade, ${clima.noiteDeChuva.ve} em noite de chuva`, clima);
conferir(cl(clima.noite.vel, clima.dia.vel, 1.15) && cl(clima.chuva.vel, clima.dia.vel, 1.1) && cl(clima.noiteDeChuva.vel, clima.dia.vel, 1.25), `persegue a ${clima.dia.vel} m/s; de noite ${clima.noite.vel}, na chuva ${clima.chuva.vel}, em noite de chuva ${clima.noiteDeChuva.vel}`, clima);
conferir(clima.dia.ouve === 40 && clima.chuva.ouve === 28 && clima.tempestade.ouve === 20, `um barulho de 40 m chega a ${clima.chuva.ouve} m na chuva e a ${clima.tempestade.ouve} m na tempestade`, clima);
conferir(clima.dia.alvos.every((n, k) => clima.noite.alvos[k] > n && clima.chuva.alvos[k] > clima.noite.alvos[k] && clima.noiteDeChuva.alvos[k] >= clima.chuva.alvos[k] && clima.noiteDeChuva.alvos[k] <= 40), `mais Afogados de noite e na chuva, até 40 (vila: ${clima.dia.alvos[2]}, ${clima.noite.alvos[2]}, ${clima.chuva.alvos[2]}, ${clima.noiteDeChuva.alvos[2]})`, clima);

// 5. teto: 40 ativos, chamadas de desenho dentro do orçamento
const cheio = await pg(() => {
  const a = window.__PULSY_TEST__.afogados, t = window.__aguaParada.teste, p = t.posicao(), o = t.olhar();
  a.limpar();
  const fx = Math.sin(o.rumo), fz = Math.cos(o.rumo);
  let n = 0;
  for (let k = 0; k < 9; k++) n += a.surgir('andarilho', 5, p[0] + fx * (10 + (k % 3) * 5) + fz * (Math.floor(k / 3) - 1) * 6, p[2] + fz * (10 + (k % 3) * 5) - fx * (Math.floor(k / 3) - 1) * 6);
  t.avancar(1.5);
  const v = t.varrer();
  return { pedidos: n, ativos: a.lista().length, perto: a.perto(p[0], p[2], 60), varrer: v, info: window.__aguaParada.info() };
});
conferir(cheio.pedidos === 40 && cheio.ativos === 40 && cheio.perto === 40, 'o teto é 40: pedir 45 surge 40', { pedidos: cheio.pedidos, ativos: cheio.ativos, perto: cheio.perto });
const corte = await pg(() => {
  const a = window.__PULSY_TEST__.afogados, t = window.__aguaParada.teste, r = {};
  R.zerar(); const semNinguem = window.__aguaParada.info().triangulos;
  for (let k = 0; k < 6; k++) a.por('andarilho', R.X - 3 + k, R.Z - 10, 0, 'parado');
  for (let k = 0; k < 6; k++) a.por('andarilho', R.X - 3 + k, R.Z + 12, 0, 'parado');
  t.avancar(1 / 30); t.olharPara(0, 0, 1); r.frente = a.lote().desenhados; r.tri = window.__aguaParada.info().triangulos - semNinguem;
  t.olharPara(Math.PI, 0, 1); r.tras = a.lote().desenhados; t.olharPara(Math.PI / 2, 0.3, 1); r.lado = a.lote().desenhados; r.ativos = a.lote().ativos; return r;
});
conferir(corte.ativos === 12 && corte.frente === 6 && corte.tras === 6 && corte.lado < 4, 'só vai à placa quem está na vista: 12 no mundo, 6 desenhados de cada lado', corte);
conferir(cheio.varrer.desenhos <= 50, `com 40 ativos: ${cheio.varrer.desenhos} chamadas de desenho e ${cheio.varrer.triangulos} triângulos no pior giro (teto 50)`, cheio.varrer);
await capturar('afogados-40.png');

const roupas = await pg(() => { const W = window.__PULSY_TEST__, L = W.feitios('andarilho', 40), todos = ['andarilho', 'corredor', 'inchado', 'sirene', 'blindado'].map((q) => W.feitios(q, 12)).reduce((a, b) => a.concat(b), []); const conta = {}; L.forEach((f) => { conta[f.estampa] = (conta[f.estampa] || 0) + 1; }); return { conta, iguais: L.slice(0, 10).filter((f, i) => i && f.estampa === L[i - 1].estampa && f.nomeCabeca === L[i - 1].nomeCabeca).length, folga: [Math.min(...todos.map((f) => f.folga)), Math.max(...todos.map((f) => f.folga))], inteiras: todos.every((f) => Number.isInteger(f.estampa) && f.estampa >= 0 && f.estampa < 9) }; });
conferir(Object.keys(roupas.conta).length >= 5 && Math.max(...Object.values(roupas.conta)) <= 20 && !roupas.iguais, 'a roupa varia: cinco estampas entre os andarilhos, e dois seguidos não saem iguais', roupas);
conferir(roupas.inteiras && roupas.folga[0] > 0.2 && roupas.folga[1] < 1, 'toda roupa tem folga, e ela nunca passa para o número da estampa', roupas);

const fim = jogo.erros();
conferir(fim.length === 0, 'nenhum erro nem aviso no console', fim.slice(0, 5));
conferir((await jogo.violacoes()).length === 0, 'nenhuma violação de CSP');
await jogo.fechar();
terminar('Afogados');
