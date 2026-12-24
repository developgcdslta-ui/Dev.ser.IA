#!/usr/bin/env node
/**
 * Teste do combate (56-armas.js, 58-efeitos.js, 50-jogador.js, 12-toque.js): tiro, golpe, recarga, atalhos,
 * barulho, save e o TOQUE com vários dedos de verdade, em tela cheia (828 × 411).
 *
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-combate.mjs
 *     opções: --cartucho <arquivo>   --capturas <pasta>
 */
import { abrir, conferir, esperar, terminar } from './comum.mjs';

const jogo = await abrir({ largura: 828, altura: 411 });
conferir(await jogo.comecar(), 'começa a partida');
await jogo.telaCheia(true);
const { pg } = jogo;
// Daqui em diante o relógio é nosso: sem laço, só `avancar`.
await pg(() => {
  window.requestAnimationFrame = () => 1;
  const af = window.__PULSY_TEST__.afogados, ar = window.__PULSY_TEST__.armas, t = window.__aguaParada.teste, G = window.PulsyGame, J = window.__PULSY_TEST__;
  af.ambiente(false); af.limpar(); J.ajuda('desligado'); ar.semDispersao(true);
  const C = window.C = {
    af, ar, t, G, X: -760, Z: 660,
    botao(b, v) { G.onButton(b, v); },
    toque(b, s = 1 / 30) { G.onButton(b, true); t.avancar(s); G.onButton(b, false); t.avancar(1 / 30); },
    zerar(cam, arma) { G.onAxis(0, 0); af.limpar(); t.teleportar(C.X, C.Z); if (ar.estado().mirando) C.toque('l'); ar.darMunicao('pistola', 60); ar.equipar(arma || 'pistola'); t.olharPara(0, 0.03, cam || 1); t.avancar(1); ar.porPente('pistola', 12); },
    // põe a câmera olhando para o ponto, contando o tranco e o ombro: aproxima em voltas
    mirarEm(p) {
      for (let k = 0; k < 8; k++) {
        const m = J.mira(), o = t.olhar(), c = m.camera, dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2];
        t.olharPara(Math.atan2(-dx, -dz), -Math.atan2(dy, Math.hypot(dx, dz)), o.cam);
      }
    },
    vivo(id) { return af.lista().find((e) => e.id === id && e.vida > 0); },
    // atira na parte pedida até cair; devolve tiros e segundos
    abater(parte, d) {
      const id = af.por('andarilho', C.X, C.Z - d, Math.PI, 'parado'); let n = 0, s = 0;
      while (C.vivo(id) && n < 12) { C.mirarEm(af[parte](id)); const a = ar.estado().pente; C.botao('a', true); t.avancar(1 / 30); C.botao('a', false); s += 1 / 30; if (ar.estado().pente < a) n++; t.avancar(7 / 30); s += 7 / 30; }
      return { n, s, morreu: !C.vivo(id) };
    },
  };
});

// --parte 1, 2 ou 3 roda só um pedaço: em paralelo, a bateria leva um terço do tempo. Sem isso, roda tudo.
const PARTE = process.argv.indexOf('--parte'), parte = (n) => PARTE < 0 || Number(process.argv[PARTE + 1]) === n;
if (parte(1)) {
console.log('\n[Tiro]');
const comeco = await pg(() => C.ar.estado());
conferir(comeco.id === 'pistola' && comeco.pente === 12 && comeco.reserva === 24 && comeco.atalhos[1] === 'pe-de-cabra', 'começa com pistola (12 + 24 balas) e pé de cabra nos atalhos', comeco);
for (const cam of [1, 3]) {
  const r = await pg((cam) => { C.zerar(cam); const t = C.abater('tronco', 8); C.zerar(cam); const c = C.abater('cabeca', 8); return { t, c }; }, cam);
  conferir(r.t.n === 3 && r.t.morreu, `${cam}ª pessoa: 3 tiros de pistola no tronco abatem o andarilho (60 de vida, 28 de dano)`, r.t);
  conferir(r.c.n === 1 && r.c.morreu, `${cam}ª pessoa: 1 tiro na cabeça abate (×2,5)`, r.c);
}
const longe = await pg(() => { C.zerar(1); const t = C.abater('tronco', 52); return t; });
conferir(longe.n >= 4 && longe.n <= 5, `a 52 m (alcance útil 30) o dano cai: ${longe.n} tiros`, longe);
const mesmo = await pg(() => {
  const r = [];
  for (const cam of [1, 3]) for (const d of [4, 9, 20]) {
    C.zerar(cam); const a = C.af.por('andarilho', C.X, C.Z - d, Math.PI, 'parado'), b = C.af.por('andarilho', C.X + 1.1, C.Z - d - 1, Math.PI, 'parado');
    C.mirarEm(C.af.tronco(b)); C.toque('a'); const l = C.af.lista(); r.push([cam, d, l.find((e) => e.id === a).vida, l.find((e) => e.id === b).vida]);
  }
  return r;
});
conferir(mesmo.every((x) => x[2] === 60 && x[3] === 32), '1ª e 3ª pessoa acertam o mesmo alvo sob o retículo, a 4, 9 e 20 m, e só ele', mesmo);
const cadencia = await pg(() => { C.zerar(1); let tiros = 0; for (let k = 0; k < 60; k++) { const a = C.ar.estado().pente; C.botao('a', k % 2 === 0); C.t.avancar(1 / 30); if (C.ar.estado().pente < a) tiros++; } C.botao('a', false); return tiros; });
conferir(cadencia >= 7 && cadencia <= 9, `cadência: martelando o botão por 2 s saem ${cadencia} tiros (240 por minuto)`, cadencia);
const semi = await pg(() => { C.zerar(1); C.botao('a', true); C.t.avancar(1.5); C.botao('a', false); return 12 - C.ar.estado().pente; });
conferir(semi === 1, 'semiautomática: segurar dá um tiro só', semi);
const recarga = await pg(() => {
  C.zerar(1); C.ar.porPente('pistola', 0); const r0 = C.ar.estado().reserva;
  C.toque('a'); const vazio = C.ar.estado(); C.t.avancar(0.3); const meio = C.ar.estado(); C.t.avancar(1.7); const fim = C.ar.estado();
  C.ar.porPente('pistola', 3); C.ar.recarregar(); C.t.avancar(0.5); const antes = C.ar.estado(); C.ar.equipar('pe-de-cabra'); C.t.avancar(1); C.ar.equipar('pistola'); C.t.avancar(1); const cancelou = C.ar.estado();
  return { r0, vazio: vazio.pente, meio: meio.recarregando, fim: [fim.pente, fim.reserva], antes: antes.recarregando, cancelou: [cancelou.pente, cancelou.recarregando] };
});
conferir(recarga.vazio === 0 && recarga.meio > 0 && recarga.fim[0] === 12 && recarga.fim[1] === recarga.r0 - 12, 'pente vazio não atira e recarrega sozinho em 1,6 s, tirando da reserva', recarga);
conferir(recarga.antes > 0 && recarga.cancelou[0] === 3 && recarga.cancelou[1] === 0, 'trocar de arma cancela a recarga sem gastar bala', recarga);
const tranco = await pg(() => { C.zerar(1); C.toque('a'); const m0 = window.__PULSY_TEST__.mira().coice; C.t.avancar(0.6); return { m0, m1: window.__PULSY_TEST__.mira().coice, pitch: C.t.olhar().pitch }; });
conferir(tranco.m0 > 0.4 && tranco.m1 < 0.05 && Math.abs(tranco.pitch - 0.03) < 0.001, 'o tranco sobe a mira e ela volta sozinha', tranco);
const mira = await pg(() => { C.zerar(1); const f0 = window.__PULSY_TEST__.mira().fov, d0 = C.ar.estado().dispersao; C.toque('l'); C.t.avancar(0.5); const f1 = window.__PULSY_TEST__.mira().fov, d1 = C.ar.estado().dispersao; C.G.onAxis(0, -1); C.t.avancar(1); const v = window.__PULSY_TEST__.mira().vel; C.G.onAxis(0, 0); C.toque('l'); C.t.avancar(0.5); return { f0, f1, d0, d1, v, depois: C.ar.estado().mirando }; });
conferir(Math.abs(mira.f1 / mira.f0 - 0.75) < 0.01 && mira.d0 === 3.5 && Math.abs(mira.d1 - 1.2) < 0.01 && Math.abs(mira.v - 1.6) < 0.1 && !mira.depois, 'mirar fecha o campo (60° → 45°), a dispersão (3,5° → 1,2°) e o passo (1,6 m/s)', mira);
const escopeta = await pg(() => {
  C.zerar(1); C.ar.dar('escopeta'); C.ar.darMunicao('escopeta', 20); C.ar.equipar('escopeta'); C.t.avancar(1);
  const id = C.af.por('andarilho', C.X, C.Z - 5, Math.PI, 'parado'); C.mirarEm(C.af.tronco(id)); C.toque('a'); const l = C.af.lista().find((e) => e.id === id);
  C.t.avancar(0.5); C.ar.porPente('escopeta', 2); C.ar.recarregar(); C.t.avancar(0.7); const p1 = C.ar.estado().pente; C.toque('a'); C.t.avancar(0.1); const p2 = C.ar.estado();
  return { vida: l.vida, estado: l.estado, p1, p2: p2.pente, rec: p2.recarregando };
});
conferir(escopeta.vida === 0 && escopeta.p1 === 3 && escopeta.p2 === 2 && escopeta.rec === 0, 'escopeta: 8 chumbos matam de perto; recarrega um a um e o tiro interrompe', escopeta);
const auto = await pg(() => { C.zerar(1); C.ar.dar('fuzil'); C.ar.darMunicao('fuzil', 60); C.ar.equipar('fuzil'); C.t.avancar(1); C.botao('a', true); C.t.avancar(1); C.botao('a', false); const n = 30 - C.ar.estado().pente; return n; });
conferir(auto >= 8 && auto <= 10, `automática: segurar 1 s dá ${auto} tiros (540 por minuto, passo de 1/30 s)`, auto);
const parede = await pg(() => { // atira no chão: marca, poeira; Afogado atrás do morro não leva
  C.zerar(1); C.t.olharPara(0, 0.6, 1); C.toque('a'); return window.__PULSY_TEST__.efeitos();
});
conferir(parede.manchas >= 1 && parede.particulas > 5 && parede.capsulas >= 1 && parede.chamadas <= 4, 'tiro no chão deixa marca, poeira e cápsula, em até 4 chamadas', parede);

console.log('\n[Golpe]');
const golpe = await pg(() => {
  C.zerar(1, 'pe-de-cabra');
  const f = C.af.por('andarilho', C.X, C.Z - 1.5, 0, 'perseguindo'), lado = C.af.por('andarilho', C.X + 1.5, C.Z + 0.1, 0, 'perseguindo'), tras = C.af.por('andarilho', C.X, C.Z + 1.6, Math.PI, 'perseguindo'), longe = C.af.por('andarilho', C.X, C.Z - 3.2, 0, 'perseguindo');
  C.t.olharPara(0, 0.35, 1); C.botao('a', true); C.t.avancar(0.1); C.botao('a', false); C.t.avancar(0.24);
  const v = (i) => C.af.lista().find((e) => e.id === i);
  return { f: v(f).vida, tonto: v(f).tonto, lado: v(lado).vida, tras: v(tras).vida, longe: v(longe).vida };
});
conferir(golpe.f === 30 && golpe.tonto && golpe.lado === 60 && golpe.tras === 60 && golpe.longe === 60, 'o pé de cabra acerta quem está no arco (30 de dano) e trava o alvo; ao lado, atrás e longe não', golpe);
const pesado = await pg(() => {
  C.zerar(1, 'pe-de-cabra'); C.t.olharPara(0, 0.35, 1);
  const a = C.af.por('andarilho', C.X, C.Z - 1.5, 0, 'perseguindo'); const z0 = C.af.lista()[0].z; C.botao('a', true); C.t.avancar(0.7); const carga = C.ar.estado().carga; C.botao('a', false); C.t.avancar(0.3);
  const l = C.af.lista().find((e) => e.id === a), z1 = l.z;
  C.t.avancar(2); const deitado = C.af.lista().find((e) => e.id === a).estado; C.t.avancar(1.6); const depois = C.af.lista().find((e) => e.id === a).estado;
  C.zerar(1, 'pe-de-cabra'); C.t.olharPara(0, 0.35, 1); const b = C.af.por('andarilho', C.X, C.Z - 1.4, Math.PI, 'parado'); C.toque('a', 0.1); C.t.avancar(0.3); const furtivo = C.af.lista().find((e) => e.id === b).vida;
  return { carga, vida: l.vida, estado: l.estado, empurrou: z0 - z1, deitado, depois, furtivo };
});
conferir(pesado.carga === 1 && Math.abs(pesado.vida - 6) < 0.01 && pesado.estado === 'caido' && pesado.deitado === 'caido' && (pesado.depois === 'perseguindo' || pesado.depois === 'atacando'), 'golpe carregado (0,6 s): ×1,8, derruba, e ele levanta depois', pesado);
conferir(pesado.furtivo === 0, 'pelas costas de quem não viu: ×3', pesado);
const golpe3 = await pg(() => { C.zerar(3, 'pe-de-cabra'); const f = C.af.por('andarilho', C.X, C.Z - 1.5, 0, 'perseguindo'); C.toque('a', 0.1); C.t.avancar(0.3); return C.af.lista().find((e) => e.id === f).vida; });
conferir(golpe3 === 30, 'em 3ª pessoa o golpe acerta igual', golpe3);

console.log('\n[Atalhos, barulho e save]');
const troca = await pg(() => {
  C.zerar(1, 'pistola'); C.toque('r'); C.t.avancar(1); const porBotao = C.ar.estado(); C.ar.equipar('pistola'); C.t.avancar(1); C.ar.equipar('pe-de-cabra'); C.t.avancar(1); const porId = C.ar.estado();
  return { a: [porBotao.id, porBotao.vaga], b: [porId.id, porId.vaga] };
});
conferir(JSON.stringify(troca.a) === JSON.stringify(troca.b) && troca.a[0] === 'pe-de-cabra', 'trocar pelo controle e equipar direto levam ao mesmo estado', troca);
const barulho = await pg(() => {
  C.zerar(1, 'pistola'); const a = C.af.por('andarilho', C.X, C.Z + 45, 0, 'parado'), b = C.af.por('andarilho', C.X, C.Z + 75, 0, 'parado');
  C.t.olharPara(0, -0.5, 1); C.toque('a'); C.t.avancar(0.2); const l = C.af.lista(), e = (i) => l.find((x) => x.id === i).estado; return [e(a), e(b)];
});
conferir(barulho[0] === 'investigando' && barulho[1] === 'parado', 'o tiro da pistola chama quem está a 45 m e não quem está a 75 m (raio de 60)', barulho);
const save = await pg(() => {
  C.zerar(1, 'pistola'); C.toque('a'); C.t.avancar(0.3); C.toque('a'); C.t.avancar(1); const antes = C.ar.estado(); C.G.saveSession();
  const d = JSON.parse(localStorage.getItem('agua-parada.partida.v1')).sistemas.armas; C.ar.equipar('pe-de-cabra'); C.t.avancar(1); C.ar.porPente('pistola', 1);
  const ok = C.G.resumeSession(), depois = C.ar.estado(); return { d, antes: [antes.id, antes.pente, antes.reserva], ok, depois: [depois.id, depois.pente, depois.reserva], estado: window.__aguaParada.estado() };
});
conferir(save.ok && JSON.stringify(save.antes) === JSON.stringify(save.depois) && save.antes[1] === 10, 'o save guarda a arma na mão, o pente e a reserva', save);
await pg(() => { C.G.onButton('a', true); C.G.onButton('a', false); });
await esperar(100);
const antigo = await pg(() => { const k = 'agua-parada.partida.v1', p = JSON.parse(localStorage.getItem(k)); p.sistemas.armas = { v: 99, a: ['x y', 5, 'pistola', null], p: { pistola: 'z', '<b>': 3 }, r: null }; localStorage.setItem(k, JSON.stringify(p)); const ok = C.G.resumeSession(), s = C.ar.estado(); delete p.sistemas.armas; localStorage.setItem(k, JSON.stringify(p)); C.G.resumeSession(); const v = C.ar.estado(); return { ok, s: [s.id, s.pente], v: [v.id, v.pente, v.reserva] }; });
conferir(antigo.ok && antigo.v[0] === 'pistola' && antigo.v[1] === 12 && antigo.v[2] === 24, 'save torto não quebra e save antigo, sem armas, começa com o equipamento do início', antigo);
await pg(() => { C.G.onButton('a', true); C.G.onButton('a', false); });

}
if (parte(2)) {
console.log('\n[Toque, vários dedos]');
const cdp = await jogo.pagina.context().newCDPSession(jogo.pagina);
const dedos = new Map();
const tocar = async (tipo, id, x, y) => {
  if (tipo === 'touchEnd') { // no CDP, o fim leva só os dedos que saem
    const d = dedos.get(id); dedos.delete(id);
    if (d) await cdp.send('Input.dispatchTouchEvent', { type: tipo, touchPoints: [d] });
    return;
  }
  dedos.set(id, { x, y, id });
  await cdp.send('Input.dispatchTouchEvent', { type: tipo, touchPoints: [...dedos.values()] });
  if (tipo === 'touchMove') await esperar(40); // o Chrome junta os movimentos e entrega no quadro seguinte
};
const andar = (s) => pg((s) => C.t.avancar(s), s);
const centro = (sel) => pg((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
const foto = () => pg(() => ({ pos: C.t.posicao(), olhar: C.t.olhar(), arma: C.ar.estado(), vel: window.__PULSY_TEST__.mira().vel }));
await pg(() => C.zerar(1, 'pistola'));
const [ax, ay] = await centro('#toque .botao.a');
const t0 = await foto();
await tocar('touchStart', 1, 150, 290); await tocar('touchMove', 1, 150, 235);   // esquerdo: anda para a frente
await tocar('touchStart', 2, 560, 170);                                          // direito: olha
for (let k = 1; k <= 6; k++) { await tocar('touchMove', 2, 560 + k * 8, 170 + k * 2); await andar(1 / 30); }
await tocar('touchStart', 3, ax, ay); await andar(1 / 30);                       // terceiro: atira
const t1 = await foto();
conferir(t1.vel > 1.5 && Math.abs(t1.olhar.yaw - t0.olhar.yaw) > 0.12 && t1.arma.pente === 11, 'três dedos juntos: anda, olha e atira', { vel: t1.vel, yaw: t1.olhar.yaw - t0.olhar.yaw, pente: t1.arma.pente });
await tocar('touchEnd', 2);
for (let k = 1; k <= 6; k++) { await tocar('touchMove', 3, ax - k * 9, ay - k * 3); await andar(1 / 30); }
const t2 = await foto();
conferir(t2.olhar.yaw - t1.olhar.yaw > 0.12 && t2.olhar.pitch < t1.olhar.pitch - 0.02 && t2.vel > 1.5, 'arrastar o dedo do Atirar gira a mira sem parar de andar', { dy: t2.olhar.yaw - t1.olhar.yaw, dp: t2.olhar.pitch - t1.olhar.pitch });
await tocar('touchEnd', 3);
await tocar('touchMove', 1, 150, 190); await andar(0.5);                         // manche até o fim e dedo parado
const corre = await foto();
await andar(1);
const corre2 = await foto();
conferir(corre2.vel > 5 && await pg(() => document.getElementById('manche').classList.contains('correndo')), `manche empurrado até o fim corre, com o dedo parado (${corre2.vel.toFixed(1)} m/s)`, [corre.vel, corre2.vel]);
const [mx, my] = await centro('#toque .botao.l');
await tocar('touchStart', 4, mx, my); await tocar('touchEnd', 4); await andar(0.4);
const mirou = await foto();
conferir(mirou.arma.mirando && Math.abs(mirou.vel - 1.6) < 0.3 && await pg(() => document.querySelector('#toque .botao.l').classList.contains('aceso')), 'Mirar tira da corrida, responde ao encostar e fica aceso', { mirando: mirou.arma.mirando, vel: mirou.vel });
await tocar('touchEnd', 1); await andar(0.6);
conferir((await foto()).vel < 0.1, 'soltar o manche para');
await tocar('touchStart', 4, mx, my); await tocar('touchEnd', 4); await andar(0.3);
const fino = await pg(() => ({ m: C.ar.estado().mirando }));
await tocar('touchStart', 1, 150, 290); await tocar('touchMove', 1, 150, 286); await andar(0.4);
const morta = await foto();
await tocar('touchMove', 1, 150, 268); await andar(0.6);
const devagar = await foto();
await tocar('touchEnd', 1); await andar(0.5);
conferir(!fino.m && morta.vel < 0.02 && devagar.vel > 0.2 && devagar.vel < 1.4, 'manche: 4 px é zona morta e 22 px anda devagar', { morta: morta.vel, devagar: devagar.vel });
// atalhos e munição
const [bx, by] = await centro('.t-atalho:nth-of-type(2), [data-acao="atalho-2"]');
await tocar('touchStart', 5, bx, by); await andar(1 / 30); await tocar('touchEnd', 5); await andar(0.8);
const at2 = await foto();
const [cx, cy] = await centro('[data-acao="atalho-1"]');
await tocar('touchStart', 5, cx, cy); await andar(1 / 30); await tocar('touchEnd', 5); await andar(0.8);
const at1 = await foto();
conferir(at2.arma.id === 'pe-de-cabra' && at1.arma.id === 'pistola' && await pg(() => document.querySelector('[data-acao="atalho-1"]').classList.contains('na-mao')), 'tocar no atalho equipa direto e a moldura acompanha', [at2.arma.id, at1.arma.id]);
await pg(() => { C.ar.porPente('pistola', 4); C.t.avancar(0.3); });
const [nx, ny] = await centro('.t-municao, #municao');
await tocar('touchStart', 6, nx, ny); await andar(0.2); await tocar('touchEnd', 6);
const rec = await foto();
conferir(rec.arma.recarregando > 0, 'tocar na munição recarrega', rec.arma);
await andar(2);
const caixas = await pg(() => [...document.querySelectorAll('.t-atalho,.t-municao,#toque .botao')].filter((e) => getComputedStyle(e).display !== 'none' && !e.hidden).map((e) => { const r = e.getBoundingClientRect(); return { n: e.className, x1: r.left, y1: r.top, x2: r.right, y2: r.bottom }; }));
const bate = []; caixas.forEach((a, i) => caixas.slice(i + 1).forEach((b) => { if (a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2) bate.push([a.n, b.n]); }));
conferir(caixas.filter((c) => /t-atalho/.test(c.n)).length === 4 && caixas.filter((c) => /t-atalho/.test(c.n)).every((c) => c.x2 - c.x1 >= 44) && bate.length === 0 && caixas.every((c) => c.x1 >= 0 && c.x2 <= 828 && c.y2 <= 411), '4 atalhos de 44 px, sem encostar em nenhum botão', bate);
await jogo.capturar('combate-toque.png');
// ímã e atrito
const ima = await pg(() => {
  window.__PULSY_TEST__.ajuda('leve'); const r = {};
  for (const cam of [1, 3]) {
    C.zerar(cam, 'pistola'); const id = C.af.por('andarilho', C.X, C.Z - 12, Math.PI, 'parado'); C.mirarEm(C.af.tronco(id)); const o = C.t.olhar(); C.t.olharPara(o.yaw + 0.07, o.pitch - 0.02, cam);
    C.toque('l'); C.t.avancar(0.6); C.toque('a'); r[cam] = C.af.lista().find((e) => e.id === id).vida; r['alvo' + cam] = window.__PULSY_TEST__.mira().alvo === id; C.toque('l'); C.t.avancar(0.3);
  }
  window.__PULSY_TEST__.ajuda('desligado'); return r;
});
conferir(ima[1] === 32 && ima[3] === 32 && ima.alvo1 && ima.alvo3, 'ímã leve: ao mirar com o alvo a 4° do centro, a mira encaixa nele e o tiro pega (1ª e 3ª pessoa)', ima);
const atrito = [];
for (const modo of ['desligado', 'leve']) {
  await pg((m) => { C.zerar(1, 'pistola'); window.__PULSY_TEST__.ajuda(m); const id = C.af.por('andarilho', C.X, C.Z - 12, Math.PI, 'parado'); C.mirarEm(C.af.tronco(id)); C.t.avancar(0.2); }, modo);
  await tocar('touchStart', 2, 560, 170); await andar(0.15); const a = (await foto()).olhar.yaw;
  await tocar('touchMove', 2, 566, 170); await andar(1 / 30); atrito.push(Math.abs((await foto()).olhar.yaw - a)); await tocar('touchEnd', 2);
}
conferir(atrito[1] < atrito[0] * 0.95 && atrito[1] > 0, 'atrito: sobre um Afogado o mesmo arrasto gira menos', atrito);
await pg(() => window.__PULSY_TEST__.ajuda('desligado'));
// canhoto, sensibilidade e Y invertido: os campos que a tela de opções grava
const lado = () => pg(() => [...document.querySelectorAll('.t-atalho,.t-municao,#toque .botao')].filter((e) => getComputedStyle(e).display !== 'none' && !e.hidden).map((e) => { const r = e.getBoundingClientRect(); return { n: e.className, x1: r.left, y1: r.top, x2: r.right, y2: r.bottom }; }));
const conta = (l) => { const f = []; l.forEach((a, i) => l.slice(i + 1).forEach((b) => { if (a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2) f.push([a.n, b.n]); })); return f; };
await pg(() => window.__PULSY_TEST__.configurar({ mao: 'esquerda', atirar2: true }));
await andar(0.2);
const L = await lado(), [ex] = await centro('#toque .botao.a');
await pg(() => C.zerar(1, 'pistola'));
await tocar('touchStart', 1, 678, 290); await tocar('touchMove', 1, 678, 235); await andar(0.6);
const canhoto = await foto();
await tocar('touchEnd', 1); await andar(0.4);
await jogo.capturar('combate-canhoto.png');
conferir(ex < 230 && canhoto.vel > 1.5 && conta(L).length === 0 && L.every((c) => c.x1 >= 0 && c.x2 <= 828), 'canhoto: Atirar à esquerda, manche à direita, nada encostado (com o 2º Atirar ligado)', { ex, vel: canhoto.vel, bate: conta(L) });
const giros = [];
for (const p of [{ sens: 3 }, { sens: 5 }, { sens: 8, inverterY: true }]) {
  await pg((p) => { window.__PULSY_TEST__.configurar(p); window.__PULSY_TEST__.ajuda('desligado'); C.zerar(1, 'pistola'); }, p);
  const a = (await foto()).olhar; // num gesto só, com um toque a cada 16 ms: o giro acelera com a rapidez do dedo, e a pressa da máquina mudaria a conta
  await pg(() => { const alvo = document.elementFromPoint(560, 170); const solta = (tipo, x, y, t) => { const e = new PointerEvent(tipo, { pointerId: 77, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true }); Object.defineProperty(e, 'timeStamp', { value: t }); alvo.dispatchEvent(e); }; const t0 = performance.now();
    solta('pointerdown', 560, 170, t0); for (let k = 1; k <= 8; k++) solta('pointermove', 560 + k * 5, 170 + k * 3, t0 + k * 16); window.__soltar = () => solta('pointerup', 600, 194, t0 + 140); });
  await andar(1 / 30); const b = (await foto()).olhar; await pg(() => window.__soltar());
  giros.push([Math.abs(b.yaw - a.yaw), b.pitch - a.pitch]);
}
conferir(giros[0][0] < giros[1][0] * 0.8 && giros[2][0] > giros[1][0] * 1.4 && giros[1][1] > 0 && giros[2][1] < 0, 'sensibilidade e Y invertido das opções valem na hora', giros);
await pg(() => { window.__PULSY_TEST__.configurar({}); window.__PULSY_TEST__.ajuda('desligado'); });

}
if (parte(3)) {
console.log('\n[Arma na mão: mira, peças móveis, recarga e golpe]');
await pg(() => {
  // de posse de cada arma, em 1ª pessoa, cheia e com reserva
  C.cheio = { pistola: 12, revolver: 6, escopeta: 5, submetralhadora: 30, fuzil: 30, 'rifle-de-caca': 5, besta: 1, 'arma-de-cano': 1, 'lanca-granadas': 1, 'lanca-chamas': 100 };
  C.usar = (id, n) => { C.ar.dar(id); if (C.ar.estado().atalhos.indexOf(id) < 0) { C.ar.equipar(C.ar.estado().atalhos.find((x) => x && x !== id)); C.t.avancar(1); C.ar.dar(id); } C.zerar(1, id); C.ar.darMunicao(id, 60); C.ar.porPente(id, n === undefined ? C.cheio[id] : n); C.t.avancar(0.5); return C.ar.estado().id === id; };
});
const pontaria = await pg(() => {
  const r = {};
  for (const id of ['pistola', 'revolver', 'escopeta', 'submetralhadora', 'fuzil', 'besta', 'arma-de-cano']) {
    const ok = C.usar(id); C.toque('l'); C.t.avancar(0.6); const v = C.ar.vista(); r[id] = [ok, v.massa[0], v.massa[1], v.classes, v.chamadas]; C.toque('l'); C.t.avancar(0.4); r[id].push(C.ar.vista().classes);
  }
  return r;
});
conferir(Object.values(pontaria).every((x) => x[0] && Math.abs(x[1]) < 0.012 && Math.abs(x[2]) < 0.012), 'mira de ferro: o topo da massa fica no centro da tela, que é onde o tiro sai', pontaria);
conferir(Object.values(pontaria).every((x) => /mira-ferro/.test(x[3]) && !/mira-ferro/.test(x[5]) && x[4] <= 4), 'mirando, a classe mira-ferro apaga o retículo comum, e sai ao baixar a arma', pontaria);
const naMassa = await pg(() => { C.usar('pistola'); C.toque('l'); C.t.avancar(0.6); const id = C.af.por('andarilho', C.X, C.Z - 14, Math.PI, 'parado'); C.mirarEm(C.af.cabeca(id)); C.toque('a'); const v = C.af.lista().find((e) => e.id === id).vida; C.toque('l'); C.t.avancar(0.4); return v; });
conferir(naMassa === 0, 'com a massa na cabeça a 14 m, o tiro pega na cabeça', naMassa);
const luneta = await pg(() => { C.usar('rifle-de-caca'); const f0 = window.__PULSY_TEST__.mira().fov; C.toque('l'); C.t.avancar(0.7); const v = C.ar.vista(), e = document.getElementById('luneta'), r = { luneta: v.luneta, classes: v.classes, chamadas: v.chamadas, visivel: !!e && getComputedStyle(e).display !== 'none', f0, f1: window.__PULSY_TEST__.mira().fov }; C.toque('l'); C.t.avancar(0.5); r.depois = [C.ar.vista().luneta, getComputedStyle(e).display]; return r; });
conferir(luneta.luneta && luneta.visivel && /mira-luneta/.test(luneta.classes) && luneta.chamadas === 0 && luneta.f1 < luneta.f0 * 0.5 && !luneta.depois[0] && luneta.depois[1] === 'none', 'rifle: a luneta redonda entra com campo menor, sem desenhar a arma, e sai', luneta);
const pecas = await pg(() => {
  const r = {};
  C.usar('pistola', 2); C.botao('a', true); C.t.avancar(1 / 30); const v = C.ar.vista(); r.quadro1 = [v.movel, v.coice]; C.botao('a', false); C.t.avancar(0.3); r.volta = C.ar.vista().movel;
  C.usar('pistola', 1); C.toque('a'); C.t.avancar(0.12); r.seca = C.ar.vista().movel;
  C.usar('escopeta', 5); C.toque('a'); C.t.avancar(0.1); r.bomba0 = C.ar.vista().movel; let m = 0; for (let k = 0; k < 14; k++) { C.t.avancar(1 / 30); m = Math.max(m, C.ar.vista().movel); } r.bomba = m;
  C.usar('rifle-de-caca', 5); C.toque('a'); let a = 0, b = 0; for (let k = 0; k < 32; k++) { C.t.avancar(1 / 30); a = Math.max(a, C.ar.vista().movel); b = Math.max(b, C.ar.vista().abre); } r.ferrolho = [a, b];
  return r;
});
conferir(pecas.quadro1[0] > 0.4 && pecas.quadro1[1] > 0.6 && pecas.volta < 0.02, 'ferrolho recua e a arma levanta no mesmo quadro do clarão, e voltam', pecas);
conferir(pecas.seca > 0.95, 'pistola seca fica com o ferrolho aberto', pecas.seca);
conferir(pecas.bomba0 < 0.05 && pecas.bomba > 0.8 && pecas.ferrolho[0] > 0.8 && pecas.ferrolho[1] > 0.8, 'escopeta e rifle: a bomba e o ferrolho andam depois do tiro, não junto', pecas);
const etapas = await pg(() => {
  const r = {};
  for (const id of ['pistola', 'revolver', 'submetralhadora', 'fuzil', 'rifle-de-caca', 'besta', 'arma-de-cano', 'lanca-granadas']) {
    C.usar(id, 0); C.t.avancar(1 / 30); if (!C.ar.estado().recarregando) C.ar.recarregar();
    let maos = 0, t = 0, entrou = -1, cham = 0;
    while (t < 4.5) { C.t.avancar(1 / 30); t += 1 / 30; const v = C.ar.vista(), e = C.ar.estado(); cham = Math.max(cham, v.chamadas); if (v.penteFora && v.penteVisivel) maos++; if (entrou < 0 && e.pente > 0) entrou = e.recarregando; if (!e.recarregando && e.pente > 0) break; }
    r[id] = { t: +t.toFixed(2), entrou: +entrou.toFixed(2), maos, cham, pente: C.ar.estado().pente };
  }
  return r;
});
conferir(Object.values(etapas).every((x) => x.pente > 0 && x.maos >= 2 && x.entrou > 0.4 && x.entrou < 0.95 && x.cham <= 4), 'recarga de cada arma: a mão traz o pente à vista, a bala entra na etapa do encaixe, até 4 chamadas', etapas);
const tatica = await pg(() => {
  const mede = (n) => { C.usar('fuzil', n); C.ar.recarregar(); let t = 0, m = 0; while (t < 4) { C.t.avancar(1 / 30); t += 1 / 30; m = Math.max(m, t > 1.3 ? C.ar.vista().movel : 0); if (!C.ar.estado().recarregando) break; } return [t, m, C.ar.estado().pente]; };
  const cheia = mede(10), seca = mede(0);
  C.usar('fuzil', 10); C.ar.recarregar(); let t = 0; while (t < 3 && C.ar.estado().pente < 30) { C.t.avancar(1 / 30); t += 1 / 30; } const meio = C.ar.estado().recarregando; C.ar.equipar('pistola'); C.t.avancar(0.8); C.ar.equipar('fuzil'); C.t.avancar(0.8);
  return { cheia, seca, meio, depois: C.ar.estado().pente };
});
conferir(tatica.cheia[0] < tatica.seca[0] && tatica.cheia[1] < 0.1 && tatica.seca[1] > 0.8, 'com bala na agulha a recarga é mais curta e não puxa o ferrolho; seca, puxa', tatica);
conferir(tatica.meio > 0 && tatica.depois === 30, 'cancelar depois do encaixe respeita o que já entrou', tatica);
const casca = await pg(() => {
  const n = () => window.__PULSY_TEST__.efeitos().capsulas, r = {};
  C.usar('revolver', 6); C.t.avancar(9); const a = n(); C.toque('a'); C.t.avancar(0.3); r.tiro = n() - a; C.ar.porPente('revolver', 0); C.t.avancar(0.2); C.ar.recarregar(); C.t.avancar(1.2); r.recarga = n() - a; return r;
});
conferir(casca.tiro === 0 && casca.recarga >= 6, 'revólver: as cápsulas só caem quando o tambor abre', casca);
const golpes = await pg(() => {
  const r = { lados: [], y: 9, cham: 0 }; C.usar('pe-de-cabra');
  for (let k = 0; k < 3; k++) { C.botao('a', true); C.t.avancar(1 / 30); r.lados.push(C.ar.golpe().lado); C.botao('a', false); for (let i = 0; i < 36; i++) { C.t.avancar(1 / 30); r.y = Math.min(r.y, C.ar.golpe().y); r.cham = Math.max(r.cham, C.ar.vista().chamadas); } }
  return r;
});
conferir(golpes.lados[0] !== golpes.lados[1] && golpes.lados[0] === golpes.lados[2] && golpes.y > -0.34 && golpes.cham <= 4, 'corpo a corpo: alterna dois golpes e volta sem sumir da tela', golpes);
const sacar = await pg(() => { C.usar('pistola'); C.ar.equipar('pe-de-cabra'); let t = 0; while (t < 1 && C.ar.estado().id !== 'pe-de-cabra') { C.t.avancar(1 / 30); t += 1 / 30; } let u = t; while (u < 1 && C.ar.vista().p[1] < -0.27) { C.t.avancar(1 / 30); u += 1 / 30; } return [t, u]; });
conferir(sacar[0] > 0.08 && sacar[0] < 0.17 && sacar[1] < 0.42, `trocar: desce em ${Math.round(sacar[0] * 1000)} ms e está na mão em ${Math.round(sacar[1] * 1000)} ms`, sacar);

const atalho = await pg(() => {
  const A = window.__PULSY_TEST__.armas, l = () => A.estado().atalhos.slice(), r = {}; C.t.avancar(0.5); C.usar('pistola', 0); A.recarregar(); C.t.avancar(0.3); r.antes = A.estado().recarregando;
  const v = A.estado().vaga, o = (v + 1) % 4, a0 = l(); r.ok = A.porAtalho(o, 'pistola'); r.trocou = l()[o] === 'pistola' && l()[v] === a0[o]; r.depois = A.estado().recarregando; r.nao = [A.porAtalho(4, 'pistola'), A.porAtalho(0, 'nada'), A.porAtalho(0, 'municao-9mm')]; A.porAtalho(v, 'pistola'); r.volta = JSON.stringify(l()) === JSON.stringify(a0); return r;
});
conferir(atalho.antes > 0 && atalho.ok && atalho.trocou && atalho.depois === 0 && !atalho.nao.some(Boolean) && atalho.volta, 'porAtalho troca as duas de lugar, corta a recarga e recusa o que não vai para a mão', atalho);

}
console.log('\n[Memória e erros]');
const mem = await pg(() => {
  C.zerar(1, 'pistola'); const filhos = () => document.querySelectorAll('*').length;
  const rodada = (n) => { for (let k = 0; k < n; k++) { if (k % 4 === 0) C.af.limpar(); C.ar.porPente('pistola', 12); C.af.por('andarilho', C.X + (k % 5) - 2, C.Z - 6, 0, 'perseguindo'); C.toque('a'); C.t.avancar(0.3); } };
  rodada(15); const g0 = window.__aguaParada.info().geometrias, n0 = filhos(); rodada(40);   // a 1ª rodada enche as reservas
  const e = window.__PULSY_TEST__.efeitos(); return { g0, g1: window.__aguaParada.info().geometrias, n0, n1: filhos(), e };
});
conferir(mem.g1 <= mem.g0 + 4 && mem.n1 === mem.n0 && mem.e.particulas <= mem.e.teto[0] && mem.e.manchas <= mem.e.teto[2] && mem.e.chamadas <= 4, 'depois de 40 tiros nada cresce: geometrias, DOM e reservas de efeitos no teto', mem);
const erros = jogo.erros();
conferir(erros.length === 0, 'nenhum erro nem aviso no console', erros.slice(0, 5));
conferir((await jogo.violacoes()).length === 0, 'nenhuma violação de CSP');
await jogo.fechar();
terminar('Combate');
