#!/usr/bin/env node
/**
 * O Morro do Mirante e o túnel (87-tunel.js): relevo, galeria, portão, escuro e custo.
 *
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-tunel.mjs [--cartucho <arquivo>] [--parte 1|2] [--capturas <pasta>]
 *     partes: 1 = relevo, colisão, portão, travessia, escuro e chuva; 2 = custo no pior giro, nas três qualidades.
 */
import { readFileSync } from 'node:fs';
import { abrir, conferir, opcao, terminar } from './comum.mjs';
import { instalarPiloto } from './piloto-veiculo.mjs';

const parte = Number(opcao('--parte') || 0), mapa = JSON.parse(readFileSync(new URL('../ativos/dados/mapa.json', import.meta.url), 'utf8'));
const jogo = await abrir({ prefs: { som: false }, largura: 828, altura: 411 }), { pg } = jogo;
conferir(await jogo.comecar(), 'começa a partida');
await instalarPiloto(jogo);
await pg(() => {
  const W = window.W = window.__PULSY_TEST__, t = window.t = window.__aguaParada.teste; W.afogados.ambiente(false); W.afogados.limpar(); W.ataque.pausa(1e9); W.clima.fixar(15, 0); window.requestAnimationFrame = () => 0;
  window.bem = () => { W.sobrevivencia.sarar(); W.sobrevivencia.curar(100); W.sobrevivencia.barras(100, 100); };
  window.irA = (x, z, y) => { bem(); t.teleportar(x, z); t.avancar(0.8); W.cenario.terminar(); t.avancar(0.3); if (y !== undefined) W.cenas.por(x, z, 0, y); W.cenas.ja(); };
  /** Um corpo que vai de z0 a z1 em linha reta, com a colisão de quem joga: [x, z, y, maior degrau]. */
  window.anda = (x, z0, z1, raio, alto) => { const c = { x, z: z0, y: W.colisao.pisoEm(x, z0, alto === undefined ? 60 : alto), raio, altura: 1.6 }; let ant = c.y, pior = 0; const d = z1 < z0 ? -0.1 : 0.1;
    for (let i = 0; i < Math.abs(z1 - z0) * 10; i++) { W.colisao.mover(c, 0, d); c.y = W.colisao.pisoEm(c.x, c.z, c.y + 0.42); pior = Math.max(pior, Math.abs(c.y - ant)); ant = c.y; } return [c.x, c.z, c.y, pior]; };
});

if (parte !== 2) {
  console.log('\nO morro');
  let r = await pg(() => { const f = [], dentro = [], M = (x, z) => t.mundo(x, z).altura, A = []; let i = 0;
    const P = []; for (let z = -1000; z < 1000; z += 23) for (let x = -1000; x < 1000; x += 19) P.push([x, z]); for (let x = -120; x < 1000; x += 3.7) for (const z of [-139.9, -138, -224.1, -226, -230]) P.push([x, z]);
    for (const [x, z] of P) A.push(M(x, z)); W.tunel.semMorro(true); for (const [x, z] of P) { const d = A[i++] - M(x, z); if (d < -1e-6) f.push([x, z, d]); if (Math.abs(d) > 1e-6) dentro.push([x, z, d]); } W.tunel.semMorro(false);
    return { fora: dentro.filter(([x, z]) => x <= -80 || z >= -140 || z <= -224), baixa: f.length, n: P.length, dentro: dentro.length }; });
  conferir(!r.fora.length && !r.baixa, `fora da faixa do morro nenhuma altura mudou (${r.n} pontos)`, r.fora.slice(0, 4));
  r = await pg(() => { const alto = [], salto = []; for (let x = 20; x < 1000; x += 8) { let m = 0; const h = []; for (let z = -222; z < -142; z += 4) { const a = W.tunel.topo(x, z); W.tunel.semMorro(true); m = Math.max(m, a - W.tunel.topo(x, z)); W.tunel.semMorro(false); } alto.push(m); }
    for (let x = -120; x < 1000; x += 5.3) for (const z of [-140, -224]) { const d = Math.abs(W.tunel.topo(x, z - 0.05) - W.tunel.topo(x, z + 0.05)); if (d > 0.15) salto.push([x, z, d]); }
    let l = 0; W.tunel.semMorro(true); const b = t.mundo(480, -180).altura; W.tunel.semMorro(false); return { min: Math.min(...alto), max: Math.max(...alto), salto, noEixo: W.tunel.topo(480, -180) - b }; });
  conferir(r.min > 12 && r.max > 20 && r.max < 27 && r.noEixo > 16, `a crista tem de ${r.min.toFixed(1)} a ${r.max.toFixed(1)} m, e ${r.noEixo.toFixed(1)} m em cima do túnel`, r);
  conferir(!r.salto.length, 'o pé do morro emenda no vale sem degrau', r.salto.slice(0, 4));
  const naFaixa = (x, z) => x > -78 && z < -140.5 && z > -223.5, meu = (x) => Math.abs(x - 480) < 45;
  const pisa = [].concat(mapa.predios.filter((p) => naFaixa(p[2], p[3])), mapa.cascas.filter((p) => naFaixa(p[0], p[1])), mapa.casas.filter((p) => naFaixa(p[1], p[2])), mapa.lotes.filter((l) => l.ret[1] > -78 && l.ret[2] < -141 && l.ret[3] > -223), mapa.objetos.filter((o) => naFaixa(o[1], o[2]) && o[0] !== 'rochedo' && !meu(o[1])));
  conferir(!pisa.length, 'nenhum prédio, lote ou objeto da cidade ficou debaixo do morro', pisa.slice(0, 5));

  console.log('\nO portão');
  r = await pg(() => { irA(480, -137); const R = {}, passa = (raio) => { let n = 0; for (let x = 476.4; x <= 483.6; x += 0.4) if (anda(x, -140, -152, raio)[1] < -147) n++; return n; };
    for (const v of [0, 0.5, 0.9, 0.97]) { W.cenas.estado('portao-tunel', v); R['f' + v] = passa(0.4) + passa(1) + passa(0.2); }
    W.cenas.estado('portao-tunel', 1); R.gente = passa(0.4); R.carro = passa(1); W.cenas.estado('portao-tunel', 0); R.deNovo = passa(0.4);
    const L = W.cenas.lugar('portao-tunel'), p0 = W.cenas.ponta(); R.lugar = [L.x, L.z, L.giro]; R.livre = 0; for (let a = -0.9; a <= 0.9; a += 0.3) if (W.colisao.livre(L.x + a, L.z + 1.2, 0.35)) R.livre++;
    const tiro = {}; W.colisao.raio(480.5, L.y + 1.5, -140, 0, 0, -1, 30, tiro); R.bala = tiro.z; W.cenas.estado('portao-tunel', 0.45); const p1 = W.cenas.ponta(); R.ponta = [p0, p1];
    W.cenas.estado('portao-tunel', 0.45); t.avancar(3); R.fria = W.cenas.ponta()[3]; const n0 = W.cenas.uso().refeitas, a0 = performance.now(); for (let i = 0; i < 20000; i++) W.cenas.estado('portao-tunel', i / 23000); R.us = (performance.now() - a0) / 20; R.refez = W.cenas.uso().refeitas - n0; W.cenas.estado('portao-tunel', 0); return R; });
  conferir(!r.f0 && !r['f0.5'] && !r['f0.9'] && !r['f0.97'] && !r.deNovo, 'até 0,97 ninguém passa: gente, veículo ou corpo fino', r);
  conferir(r.gente >= 16 && r.carro >= 12, 'aberto, passam gente e carro', r);
  conferir(r.livre >= 6 && Math.abs(r.lugar[2] - Math.PI) < 0.01, 'quem corta tem chão livre do lado sul, a pouco mais de 1 m', r);
  conferir(r.ponta[1][3] === 1 && r.fria < 0.02 && Math.abs(r.ponta[1][0] - 480) < 0.8, 'a brasa acende com o corte andando e apaga parada', [r.ponta, r.fria]);
  conferir(Math.abs(r.bala + 144.9) < 0.4, 'a bala para na folha', r.bala);
  conferir(r.us < 20 && r.refez === 0, `estado custa ${r.us.toFixed(2)} µs e não refaz a malha`, r.us);
  r = await pg(() => { const R = []; for (const v of [0, 1]) { W.cenas.estado('portao-tunel', v); irA(480, -165); W.cenas.estado('portao-tunel', v); W.afogados.limpar(); for (let i = 0; i < 5; i++) W.afogados.surgir('andarilho', 1, 477 + i * 1.5, -136); for (let i = 0; i < 45; i++) { bem(); W.afogados.barulho && W.afogados.barulho(480, -160, 90); t.avancar(1); if (i % 5 === 0) W.cenas.por(480, -165, 0); } R.push(W.afogados.lista().filter((z) => z.vida > 0 && z.z < -146.5).length); W.afogados.limpar(); } return R; });
  conferir(r[0] === 0 && r[1] >= 3, 'Afogado não passa pelo portão fechado, e passa pelo aberto', r);

  console.log('\nA travessia');
  r = await pg(() => { irA(480, -180); W.cenas.estado('portao-tunel', 1); return { ida: [477.4, 479, 480, 481].map((x) => anda(x, -141, -238, 0.4)), carro: [478.5, 479.5, 480].map((x) => anda(x, -141, -238, 1)), volta: [477.4, 480].map((x) => anda(x, -238, -134, 0.4)), parede: [4.6, -4.6].map((d) => { const c = { x: 480, z: -175, y: t.mundo(480, -175).altura, raio: 0.4, altura: 1.6 }; for (let i = 0; i < 80; i++) W.colisao.mover(c, d / 40, 0); return c.x - 480; }) }; });
  conferir(r.ida.every((q) => q[1] < -237 && q[3] < 0.1) && r.volta.every((q) => q[1] > -135), 'a pé, de ponta a ponta, sem degrau', r);
  conferir(r.carro.every((q) => q[1] < -236), 'há vão de 2 m do portão à barreira', r.carro);
  conferir(r.parede.every((d) => Math.abs(d) > 3.9 && Math.abs(d) < 4.3), 'a parede da galeria segura', r.parede);
  const PICAPE = 9;
  r = await pg((P) => { const V = W.veiculos; irA(480, -112); W.cenas.estado('portao-tunel', 1); V.levar(P, 479, -108, Math.PI); V.definir(P, { comb: 30, vida: 200, falta: [] }); V.sentar(P); t.avancar(0.5); let dentro = 0; const s = window.__piloto([[479, -128, 9], [479.4, -146, 8], [479.6, -180, 11], [479.6, -218, 11], [479.6, -232, 7]], { max: 60, folga: 0.9, cada: (e) => { dentro = Math.max(dentro, W.tunel.dentro(e.x, e.z)); } }); const e = V.estado(); V.sair && V.sair(); t.avancar(1.5); return { fim: s.fim, tempo: s.tempo, batidas: s.batidas, z: e && e.z, dentro }; }, PICAPE);
  conferir(r.fim === 'chegou' && r.batidas <= 1 && r.dentro > 0.9, `a picape atravessa da fila de carros à saída norte em ${r.tempo && r.tempo.toFixed(0)} s`, r);
  r = await pg((P) => { const V = W.veiculos, R = []; for (const [i, x] of [[P, 545], [4, 60], [0, 505], [2, 545]]) { irA(x, -122); V.levar(i, x, -128, Math.PI); V.definir(i, { comb: 30, vida: 200, falta: [] }); V.sentar(i); t.avancar(0.3); let z = 0; window.__piloto([[x, -226, 25]], { max: 10, folga: 0.3, cada: (e) => { z = Math.min(z, e.z); } }); R.push(+z.toFixed(1)); V.sair && V.sair(); t.avancar(1.2); } return R; }, PICAPE);
  conferir(r.every((z) => z > -150), 'picape, moto, bicicleta e sedã não sobem o morro', r);

  console.log('\nPor cima');
  r = await pg(() => { irA(478, -186, 30); const R = { sobe: [-80, 10, 90, 200, 640, 900].map((x) => { irA(x, -170, 30); return [x, ...anda(x, -150, -236, 0.4)]; }) }; irA(478, -186, 30); Object.assign(R, { tampa: [474, 477, 480, 483].map((x) => anda(x, -152, -165, 0.4)), crista: [476, 480, 485].map((x) => anda(x, -170, -215, 0.4)), norte: [476, 480, 486.5].map((x) => anda(x, -188, -215, 0.4)) }); let pior = 0, onde = null;
    for (let z = -214; z < -150; z += 0.9) for (let x = 466; x < 494; x += 1.1) { if (Math.abs(x - 480) < 7 && z > -178 && z < -167) continue; const m = W.tunel.topo(x, z), d = Math.abs(m - W.colisao.pisoEm(x, z, m + 0.42)); if (d > pior && W.colisao.livre(x, z, 0.1, m)) { pior = d; onde = [x, z]; } } R.pior = pior; R.onde = onde;
    W.cenas.por(480, -186, 0, W.tunel.topo(480, -186)); t.avancar(1); R.eu = W.jogador && t.mundo(480, -186).altura; R.dentro = W.clima.estado().dentro; return R; });
  conferir(r.sobe.every((q) => q[2] > -192 && q[2] < -176) && r.crista.every((q) => q[1] > -192), 'a cerca da crista barra quem tenta contornar o túnel a pé, em toda a extensão', [r.sobe, r.crista]);
  conferir(r.tampa.every((q) => q[1] < -164 && q[3] < 0.2) && r.norte.every((q) => q[1] < -214 && q[3] < 0.2), 'em cima da galeria se anda como no resto do morro', [r.tampa, r.norte]);
  conferir(r.pior < 0.03, `o pé pisa onde a malha desenha (diferença de até ${(r.pior * 100).toFixed(1)} cm)`, r);
  conferir(r.dentro < 0.05, 'e lá em cima não se está coberto');

  console.log('\nO escuro');
  r = await pg(() => { const R = {}; W.cenas.estado('portao-tunel', 1); irA(480, -182); R.meio = W.tunel.dentro(480, -182); R.boca = W.tunel.dentro(480, -144.5); R.saida = W.tunel.dentro(480, -219.5); R.fora = [W.tunel.dentro(480, -130), W.tunel.dentro(500, -182), W.tunel.dentro(480, -230)]; let ant = 0, sobe = true; for (let z = -146; z > -170; z -= 2) { const d = W.tunel.dentro(480, z); if (d < ant) sobe = false; ant = d; } R.sobe = sobe;
    W.clima.lanterna(true); t.avancar(1); R.lanterna = W.clima.estado().lanterna; R.hora = W.clima.estado().escuro; W.cenas.por(480, -128, 0); t.avancar(2); R.apaga = W.clima.estado().lanterna; W.cenas.estado('portao-tunel', 0); t.avancar(0.1); R.fechado = W.tunel.dentro(480, -147); W.cenas.estado('portao-tunel', 1); t.avancar(0.1); R.aberto = W.tunel.dentro(480, -147);
    W.clima.fixar(15, 0.9); W.cenas.por(480, -175, 0); t.avancar(1.5); const e = W.clima.estado(); R.exposto = e.exposto; R.coberto = W.tunel.coberto(480, t.mundo(480, -175).altura + 1, -175); W.cenas.por(480, -125, 0); t.avancar(1.5); R.naRua = W.clima.estado().exposto; W.clima.fixar(15, 0); return R; });
  conferir(r.meio > 0.9 && r.boca < 0.15 && r.saida < 0.15 && r.fora.every((d) => d === 0) && r.sobe, 'escuro no meio, claro nas bocas, nada fora', r);
  conferir(r.hora < 0.1 && r.lanterna > 0.95 && r.apaga < 0.05, 'de dia, a lanterna acende lá dentro e apaga na rua', r);
  conferir(r.fechado > 0.85 && r.aberto < 0.3, 'com o portão fechado a boca sul não clareia', r);
  conferir(r.coberto && !r.exposto && r.naRua, 'chove na rua e não chove na galeria', r);
  r = await pg(() => { irA(480, -190); const f = []; for (let k = 0; k < 24; k++) { t.olharPara(k * Math.PI / 12, -0.5 + (k % 4) * 0.3, 3); t.avancar(0.5); const c = W.camera ? W.camera() : null, p = c && (c.camera || c.pos || c); if (p && (Math.abs(p[0] - 480) > 4.5 || p[1] > t.mundo(480, p[2]).altura + 5.6)) f.push(p); } return f; }).catch((e) => String(e));
  conferir(Array.isArray(r) && !r.length, 'a câmera não atravessa a abóbada', r);
  const partes = await pg(() => W.tunel.partes()), soma = partes.forro + partes.miolo + partes.sul + partes.norte;
  conferir(soma <= 3000, `galeria com os dois portais: ${soma} triângulos (mais ${partes.mirante} do mirante)`, partes);
}

if (parte !== 1) {
  console.log('\nCusto no pior giro');
  const TETO = { alta: [60, 80000], media: [48, 55000], baixa: [36, 38000] }, LUGAR = { fila: [479, -112], portao: [479, -132], dentro: [480, -165], saida: [480, -214], barreira: [479, -236], mirante: [480, -174, 40], encosta: [440, -132] };
  for (const q in TETO) for (const v of [0, 1]) { const l = [], ruim = [];
    for (const k in LUGAR) { if (!v && k !== 'fila' && k !== 'portao') continue; const g = await pg(([q, p, v]) => { t.qualidade(q); W.cenas.estado('portao-tunel', v); irA(...p); W.cenas.estado('portao-tunel', v); t.avancar(1.2); return t.varrer(null); }, [q, LUGAR[k], v]); l.push(`${k} ${g.desenhos}/${(g.triangulos / 1000).toFixed(1)}`); if (g.desenhos > TETO[q][0] || g.triangulos > TETO[q][1]) ruim.push(k); }
    conferir(!ruim.length, `${q}, portão ${v ? 'aberto' : 'fechado'}: ${l.join(' · ')} mil`, ruim); }
}
conferir(!jogo.erros().length, 'nenhum erro no console', jogo.erros().slice(0, 4));
await jogo.fechar();
terminar('túnel');
