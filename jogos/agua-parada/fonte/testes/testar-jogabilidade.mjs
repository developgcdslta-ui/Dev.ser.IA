#!/usr/bin/env node
/**
 * Jogabilidade: o dedo, a câmera, o passo e a mira, MEDIDOS quadro a quadro (50, 12, 10 e a câmera de 64).
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-jogabilidade.mjs [--parte 1|2|3] [--cartucho <arquivo>]
 *
 * Partes: 1 olhar, passo, mira e dedos; 2 câmera a pé (porta, escada, quina, árvore); 3 veículo.
 * Os dedos são de verdade (CDP), com a hora de cada toque escolhida aqui: dá para fingir dedo de 60, 120 ou 240 Hz e tela
 * de 60, 30 ou 20 quadros. O relógio do jogo também é daqui (`requestAnimationFrame` guardado): cada quadro é exato, por
 * mais devagar que o computador esteja. O desenho fica desligado: o que se mede é onde a câmera está, não a imagem.
 */
import { abrir, conferir, esperar, terminar, opcao } from './comum.mjs';

const GRAUS = 180 / Math.PI, Q60 = 1000 / 60, Q30 = 1000 / 30, f = (x, n = 2) => Number(x.toFixed(n));
const PARTE = opcao('--parte'), parte = (n) => !PARTE || Number(PARTE) === n;
const RELOGIO = `(function () { var de = window.requestAnimationFrame.bind(window), cb = null, t = 0; window.__manual = false;
  window.requestAnimationFrame = function (fn) { if (window.__manual) { cb = fn; return 1; } return de(fn); };
  window.__tela = function () { return new Promise(function (r) { de(r); }); };
  window.__passo = function (ms) { if (!t) t = performance.now() + 50; t += ms; var fn = cb; cb = null; if (fn) fn(t); };
})();`;

const jogo = await abrir({ prefs: { som: false }, ponte: RELOGIO });
const { pg, pagina } = jogo;
const T = (n, ...a) => pg(([n, a]) => window.__aguaParada.teste[n](...a), [n, a]);
conferir(await jogo.comecar(), 'começa a partida');
await pg(() => { const a = __PULSY_TEST__.afogados; a.ambiente(false); a.limpar(); window.__manual = true; }); await esperar(300);
await pg(() => {
  const P = __PULSY_TEST__, C = P.colisao, b = {}; P.veiculos.semDesenho(true);
  window.predio = (id) => P.predios.lista().find((p) => p.id === id);
  window.mundo = (p, lx, lz) => { const c = Math.cos(p.rumo), s = Math.sin(p.rumo), a = lx - p.hx, e = lz - p.hz; return [p.x + a * c + e * s, p.z - a * s + e * c]; };
  window.ir = (x, z, yaw, pitch, cam) => { const t = __aguaParada.teste; t.teleportar(x, z); P.cenario.terminar(); P.sobrevivencia.definir(100, 100); t.olharPara(yaw, pitch === undefined ? 0.12 : pitch, cam || 3); t.avancar(0.1); };
  window.abrirPortas = (id) => { for (const q of P.predios.portas()) if (q.id.startsWith(id + ':') && !q.aberta) P.predios.usar(q.id); };
  /** A câmera deste quadro, com a folga dos cantos do plano próximo (negativa = a parede aparece por dentro) e o que a separa do corpo. */
  window.olho = () => {
    const c = P.camera(), d = c.d, th = Math.tan(c.fov * Math.PI / 360), tw = th * c.aspecto, y = Math.atan2(-d[0], -d[2]), r = [Math.cos(y), 0, -Math.sin(y)], u = [-(r[2] * d[1]), r[2] * d[0] - r[0] * d[2], r[0] * d[1]];
    c.folga = 9; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const v = [0, 1, 2].map((i) => (d[i] + r[i] * sx * tw + u[i] * sy * th) * c.perto), L = Math.hypot(...v), h = C.raio(...c.p, ...v.map((k) => k / L), 1.2, b); if (h) c.folga = Math.min(c.folga, b.dist - L); }
    const a = [c.corpo[0], c.piso + 1.55, c.corpo[2]], e = [0, 1, 2].map((i) => c.p[i] - a[i]), D = Math.hypot(...e), h = D > 0.2 ? C.raio(...a, ...e.map((k) => k / D), D - 0.02, b) : null; c.tapa = h ? b.tipo : ''; c.longe = D;
    return c;
  };
});

// ── dedos e quadros ─────────────────────────────────────────────────────────────────────────
const cdp = await pagina.context().newCDPSession(pagina), dedos = new Map(); let hora = Date.now() / 1000 + 5;
const mandar = (type, L) => cdp.send('Input.dispatchTouchEvent', { type, timestamp: hora, touchPoints: L.map(([id, p]) => ({ id, x: p[0], y: p[1] })) });
const baixar = (id, x, y) => { dedos.set(id, [x, y]); return mandar('touchStart', [...dedos]); };
const mover = (id, x, y) => { dedos.set(id, [x, y]); return mandar('touchMove', [...dedos]); };
const subir = (id) => { const p = dedos.get(id); dedos.delete(id); return mandar('touchEnd', dedos.size ? [[id, p]] : []); };   // só este sobe; os outros ficam
/** `n` quadros de `ms`. `antes`: o tempo dos dedos já foi contado por quem chamou. */
async function quadros(n, ms = Q60, contado) { if (!contado) hora += n * ms / 1000; return pg(async ([n, ms]) => { await __tela(); const r = []; for (let i = 0; i < n; i++) { __passo(ms); r.push(olho()); } if (__aguaParada.estado() !== 'jogando') throw new Error('o jogo parou: ' + __aguaParada.estado()); return r; }, [n, ms]); }
const quadro = async (ms, contado) => (await quadros(1, ms, contado))[0];
const caixa = (s) => pg((s) => { const e = document.querySelector('#toque ' + s), r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, s);
const tocar = async (s) => { const b = await caixa(s); await baixar(9, b.x, b.y); const c = await quadro(); await subir(9); return c; };
const volta = (a) => Math.atan2(Math.sin(a), Math.cos(a)), vel = (c) => Math.hypot(c.vx, c.vz), pente = () => pg(() => __PULSY_TEST__.armas.estado().pente);
const campo = async (cam = 3, yaw = Math.PI) => { await pg(([c, y]) => ir(-760, 730, y, 0.1, c), [cam, yaw]); await quadros(12); };
/** Arrasta o dedo de olhar: `pxs` px/s, um toque a cada `dedo` ms, um quadro a cada `ms`. Devolve graus por quadro. */
async function arrastar({ pxs, dedo = Q60, ms = Q60, total = 240, y = false, sinal = 1, x0 = 480, y0 = 180 }) {
  await baixar(1, x0, y0); const c0 = await quadro(ms), S = [0], n = Math.max(1, Math.round(ms / dedo)); let d = 0, c = c0;
  while (d < total - 0.01) { for (let i = 0; i < n && d < total - 0.01; i++) { hora += ms / n / 1000; d = Math.min(total, d + pxs * ms / n / 1000); await mover(1, x0 + (y ? 0 : sinal * d), y0 + (y ? sinal * d : 0)); } c = await quadro(ms, true); S.push(y ? (c.pitch - c0.pitch) * GRAUS : -(c.yaw - c0.yaw) * GRAUS); }
  await subir(1); const z = (await quadros(15, ms))[14];
  return { S, fim: S[S.length - 1], depois: Math.abs((y ? z.pitch - c.pitch : z.yaw - c.yaw) * GRAUS), fora: Math.abs(volta(c.yaw - Math.atan2(-c.d[0], -c.d[2]))) * GRAUS };
}
/** Anda pelos pontos com o manche, virando a câmera com o outro dedo. */
async function andar(pontos, { correr = false, ms = Q60, gira = true, max = 700 } = {}) {
  const S = []; let k = 0, c = await quadro(ms), x = 0, olha = false; await baixar(1, 150, 290);
  for (let n = 0; n < max && k < pontos.length; n++) {
    const dx = pontos[k][0] - c.corpo[0], dz = pontos[k][1] - c.corpo[2]; if (Math.hypot(dx, dz) < 0.35) { k++; continue; }
    const e = volta(Math.atan2(-dx, -dz) - c.yaw), raio = correr ? 86 : 56; await mover(1, 150 - Math.sin(e) * raio, 290 - Math.cos(e) * raio);
    if (gira && Math.abs(e) > 0.02) { if (!olha || x < 400 || x > 640) { if (olha) await subir(2); x = 520; await baixar(2, x, 180); olha = true; } x += Math.max(-26, Math.min(26, -e * GRAUS * 0.47)); await mover(2, x, 180); }
    c = await quadro(ms); S.push(c);
  }
  await subir(1); if (olha) await subir(2); S.chegou = k >= pontos.length; return S.concat(await quadros(15, ms));
}
const passoDaCamera = (S) => { let m = 0; for (let i = 1; i < S.length; i++) m = Math.max(m, Math.abs(S[i].longe - S[i - 1].longe)); return m; };
const menor = (S, k) => Math.min(...S.map((c) => c[k]));

if (parte(1)) {
  console.log('\n[Olhar]');
  await campo();
  const lento = await arrastar({ pxs: 60, total: 60 }); await campo(); const rapido = await arrastar({ pxs: 1500 });
  conferir(Math.abs(lento.S[1] - 0.236) < 0.02 && lento.depois === 0 && rapido.depois === 0 && lento.fora < 0.001, 'a câmera anda no MESMO quadro do dedo e para com ele: nenhum atraso, nada arrasta depois de soltar', { primeiro: lento.S[1], depois: [lento.depois, rapido.depois], fora: lento.fora });
  conferir(Math.abs(lento.fim / 60 - 0.236) < 0.01 && Math.abs(rapido.fim / 240 - 0.504) < 0.015, `dedo devagar ${f(lento.fim / 60 * 59, 0)}° por cm, depressa ${f(rapido.fim / 240 * 59, 0)}° por cm (59 px por cm no S10+)`, { lento: lento.fim / 60, rapido: rapido.fim / 240 });
  const giros = []; for (const [ms, dedo] of [[Q60, Q60], [Q60, Q60 / 2], [Q60, Q60 / 4], [Q30, Q30 / 4], [50, 50 / 6]]) { await campo(); giros.push((await arrastar({ pxs: 600, ms, dedo })).fim); }
  conferir(Math.max(...giros) / Math.min(...giros) < 1.015, 'o mesmo gesto gira o mesmo tanto a 60, 30 e 20 quadros, com dedo de 60, 120 ou 240 Hz', giros.map((v) => f(v)));
  await campo(); await baixar(1, 560, 180); await quadros(8); const p0 = await quadro(); await mover(1, 569, 180); const p1 = await quadro(); await mover(1, 570, 180); const p2 = await quadro(); await subir(1);
  conferir(Math.abs(p1.yaw - p0.yaw) * GRAUS < 0.7 && Math.abs((p2.yaw - p1.yaw) * GRAUS + 0.236) < 0.02, 'se o aparelho segurar os primeiros pixels do arrasto e entregar 9 de uma vez, a mira não dá pulo (era 2,1°)', [(p1.yaw - p0.yaw) * GRAUS, (p2.yaw - p1.yaw) * GRAUS]);
  const lim = []; for (const cam of [1, 3]) { await campo(cam); for (let i = 0; i < 3; i++) await arrastar({ pxs: 1500, y: true, total: 220 }); lim.push((await quadro()).pitch * GRAUS); for (let i = 0; i < 6; i++) await arrastar({ pxs: 1500, y: true, total: 220, y0: 400 - 5, x0: 560, sinal: -1 }); lim.push((await quadro()).pitch * GRAUS); }
  conferir(Math.abs(lim[0] - 80) < 1 && Math.abs(lim[1] + 80) < 1 && Math.abs(lim[2] - 65) < 1 && Math.abs(lim[3] + 50) < 1, 'a inclinação para em ±80° na 1ª pessoa e em +65°/−50° na 3ª', lim.map((v) => f(v, 1)));

  console.log('\n[Mira]');
  await campo(); await pg(() => { window.__muro = (D) => { const C = __PULSY_TEST__.colisao, p = __aguaParada.teste.posicao(); if (window.__m) C.remover(window.__m); window.__m = D ? C.inserirCaixa({ x: p[0], z: p[2] - D - 0.1, lx: 8, lz: 0.1, y: p[1] - 1, altura: 7, rumo: 0, tipo: 'parede' }) : 0; };
    window.__erroDaMira = () => { const m = __PULSY_TEST__.mira(), c = olho(), b = {}, h = __PULSY_TEST__.colisao.raio(...m.o, ...m.d, 120, b); if (!h) return 99; const v = [b.x - c.p[0], b.y - c.p[1], b.z - c.p[2]], L = Math.hypot(...v), cos = Math.min(1, (v[0] * c.d[0] + v[1] * c.d[1] + v[2] * c.d[2]) / L); return Math.tan(Math.acos(cos)) / Math.tan(c.fov * Math.PI / 360) * 205.5; }; });
  let erro = 0; const campos = [];
  for (const cam of [1, 3]) for (const mira of [0, 1]) {
    await T('olharPara', 0, 0.02, cam); if (mira) { const S = [await tocar('[data-acao="mirar"]')].concat(await quadros(20)); campos.push(S.findIndex((c) => Math.abs(c.fov - 45) < 0.8)); }
    for (const D of [0.8, 1.5, 3, 8, 15]) { await pg((D) => __muro(D), D); await quadros(20); erro = Math.max(erro, await pg(() => __erroDaMira())); }
    await pg(() => __muro(0)); if (mira) { await tocar('[data-acao="mirar"]'); await quadros(15); }
  }
  conferir(erro < 1, `a bala cai sob o retículo de 0,8 a 15 m, em 1ª e 3ª pessoa, mirando ou não (erro ${f(erro, 2)} px)`, erro);
  conferir(campos.every((n) => n > 4 && n <= 10), `a mira fecha em ${campos.map((n) => f((n + 1) * Q60, 0)).join(' e ')} ms (plano: 150)`, campos);

  console.log('\n[Passo]');
  for (const ms of [Q60, Q30]) {
    const nome = f(1000 / ms, 0) + ' qps'; await campo(); await baixar(1, 150, 290); await mover(1, 150, 234); let S = await quadros(40, ms);
    const anda = (S.findIndex((c) => vel(c) > 2.88) + 1) * ms; await mover(1, 150, 346); const V = await quadros(45, ms), r = V[44].rumo, vira = (V.findIndex((c) => Math.abs(volta(c.rumo - r)) < 0.15) + 1) * ms; await subir(1); S = await quadros(30, ms); const para = (S.findIndex((c) => vel(c) < 0.3) + 1) * ms;
    conferir(anda < 260 && para < 260 && vira < 420, `${nome}: anda em ${f(anda, 0)} ms, para em ${f(para, 0)}, meia-volta em ${f(vira, 0)}`, { anda, para, vira });
    await campo(); await baixar(1, 150, 290); await mover(1, 150, 204); S = await quadros(40, ms); const corre = (S.findIndex((c) => c.correndo) + 1) * ms; await mover(1, 150, 250); const ainda = (await quadros(3, ms))[2].correndo; await mover(1, 150, 272); const parou = !(await quadros(3, ms))[2].correndo; await subir(1);
    conferir(corre > 90 && corre < 210 && vel(S[39]) > 5.4 && ainda && parou, `${nome}: passar do anel corre em ${f(corre, 0)} ms, continua com o dedo de volta à metade e para no meio`, { corre, v: vel(S[39]), ainda, parou });
  }
  let torto = 0; for (const a of [0, 45, 90, 135, 180]) { await campo(); await baixar(1, 150, 290); await mover(1, 150 + 56 * Math.sin(a / GRAUS), 290 - 56 * Math.cos(a / GRAUS)); const c = (await quadros(25))[24]; await subir(1); torto = Math.max(torto, Math.abs(volta(Math.atan2(c.vx, c.vz) - c.yaw - Math.PI + a / GRAUS)) * GRAUS); }
  conferir(torto < 1, 'o corpo vai exatamente para onde o manche aponta', torto);

  console.log('\n[Dedos]');
  await campo(1); const at = await caixa('.botao.a'), n0 = await pente(); await baixar(1, 150, 290); await mover(1, 150, 234); await baixar(2, 560, 180); await quadros(5); const a0 = await quadro(); await baixar(3, at.x, at.y);
  for (let i = 1; i <= 8; i++) { await mover(2, 560 + i * 4, 180); await quadro(); } let c = await quadro(); const giro = Math.abs(c.yaw - a0.yaw) * GRAUS, tiros = n0 - await pente();
  conferir(vel(c) > 2.2 && giro > 6 && tiros === 1, 'três dedos: anda, olha e atira ao mesmo tempo', { v: vel(c), giro, tiros });
  await subir(2); const y1 = c.yaw; for (let i = 1; i <= 8; i++) { await mover(3, at.x - i * 14, at.y); c = await quadro(); } const preso = await pg(() => document.querySelector('#toque .botao.a').classList.contains('apertado')); await subir(3); c = await quadro(); const solto = await pg(() => !document.querySelector('#toque .botao.a').classList.contains('apertado')); await subir(1);
  conferir(preso && solto && Math.abs(c.yaw - y1) * GRAUS > 20 && vel(c) > 2.2, 'o dedo que escorrega 110 px para fora do Atirar continua atirando e girando; ao subir solta só ele', { preso, solto, giro: (c.yaw - y1) * GRAUS, v: vel(c) });
  const arr = {}; for (const s of ['[data-acao="mirar"]', '.botao.rec', '[data-acao="agachar"]', '[data-acao="pular"]']) { await campo(); const b = await caixa(s); await baixar(3, b.x, b.y); const g0 = await quadro(); await mover(3, b.x - 6, b.y); const g1 = await quadro(); for (let i = 1; i <= 8; i++) { await mover(3, b.x - 6 - i * 7, b.y); await quadro(); } const g2 = await quadro(); await subir(3); await quadros(3); arr[s] = [f((g1.yaw - g0.yaw) * GRAUS), f((g2.yaw - g0.yaw) * GRAUS)]; }
  conferir(Object.values(arr).every(([a, b]) => a === 0 && b > 6), 'Mirar, Recarregar, Agachar e Pular também giram a câmera quando o dedo sai arrastando; um toque torto não mexe a mira', arr);
  await quadros(130); await campo(); const m0 = await pente(); for (let i = 0; i < 4; i++) { await baixar(3, at.x, at.y); await subir(3); await quadros(10, Q30); } conferir(m0 - await pente() === 4, 'toque mais curto que um quadro não se perde: 4 toques, 4 tiros');
}

if (parte(2)) {
  console.log('\n[Câmera a pé]');
  const rota = async (id, L, op) => { const P = await pg(([id, L]) => { const p = predio(id), P = L.map(([a, b]) => mundo(p, a, b)); ir(P[0][0], P[0][1], Math.atan2(-(P[1][0] - P[0][0]), -(P[1][1] - P[0][1]))); abrirPortas(id); return P; }, [id, L]); await quadros(35); return andar(P.slice(1), op); };
  for (const correr of [false, true]) for (const ms of [Q60, Q30]) {
    const S = (await rota('casa-do-sitio', [[5, -5], [5, 1.2], [5, 4]], { correr, ms })).concat(), S2 = await rota('casa-do-sitio', [[5, 2.5], [5, 0], [5, -5]], { correr, ms });
    const m = Math.max(passoDaCamera(S), passoDaCamera(S2)), lado = Math.min(...S.concat(S2).map((c) => Math.abs((c.p[0] - c.corpo[0]) * Math.cos(c.yaw) - (c.p[2] - c.corpo[2]) * Math.sin(c.yaw)))), tapa = S.concat(S2).filter((c) => /parede|porta/.test(c.tapa)).length;
    conferir(m < (ms > 20 ? 0.32 : 0.2) && !tapa && menor(S.concat(S2), 'folga') > 0.05 && lado > 0.25, `${correr ? 'correndo' : 'andando'} porta adentro e afora, ${f(1000 / ms, 0)} qps: a câmera passa atrás (maior passo ${f(m)} m; era 1,15)`, { m, tapa, lado, folga: menor(S.concat(S2), 'folga') });
  }
  { const S = await rota('casa-8', [[7, 0.9], [7, 7.2], [5, 7.2]], {}); let ay = 0; for (let i = 2; i < S.length; i++) ay = Math.max(ay, Math.abs(S[i].p[1] - 2 * S[i - 1].p[1] + S[i - 2].p[1]));
    conferir(S[S.length - 1].corpo[1] - S[0].corpo[1] > 2.9 && passoDaCamera(S) < 0.5 && ay < 0.07 && menor(S, 'folga') > 0.02, `escada: sobe os 3 m sem soco na câmera (passo ${f(passoDaCamera(S))} m; era 0,91)`, { m: passoDaCamera(S), ay, folga: menor(S, 'folga') }); }
  let salto = 0, folga = 9, onde = ''; for (const [nome, id, p] of [['de costas na parede', 'casa-do-sitio', [8.8, -0.55]], ['canto do quarto', 'casa-do-sitio', [7.9, 1.6]], ['vão da porta', 'casa-do-sitio', [5, 0]], ['rente ao sobrado', 'casa-8', [7, 4.5]], ['no meio da escada', 'casa-8', null]]) for (const pit of [0, 0.5, -0.5]) {
    if (p) await pg(([id, p, pit]) => { const P = mundo(predio(id), ...p); ir(P[0], P[1], 0, pit); abrirPortas(id); }, [id, p, pit]); else { await rota(id, [[7, 0.9], [7, 4.2]]); await T('olharPara', 0, pit); } await quadros(25); const S = []; let x = 420; await baixar(2, x, 170); await quadro(); for (let i = 0; i < 76; i++) { x += 12; if (x > 650) { await subir(2); x = 420; await baixar(2, x, 170); } await mover(2, x, 170); S.push(await quadro()); } await subir(2);
    const m = passoDaCamera(S), g = menor(S, 'folga'); if (m > salto) { salto = m; onde = `${nome} ${pit}`; } folga = Math.min(folga, g);
  }
  conferir(folga > 0.02, `uma volta inteira a 290°/s em 5 cantos apertados, 3 inclinações: a parede nunca aparece por dentro (folga ${f(folga, 3)} m; era −0,16)`, folga);
  conferir(salto < 0.8, `e o maior salto da câmera é ${f(salto)} m (era 2,43)`, { salto, onde });
  await campo(3, 0); const id = await pg(() => { const p = __aguaParada.teste.posicao(); return [__PULSY_TEST__.colisao.inserirCirculo(p[0] + 1.6, p[2] + 1.6, 0.3, p[1] - 1, 9), __PULSY_TEST__.colisao.inserirCirculo(p[0] + 4.6, p[2] + 2, 0.16, p[1] - 1, 8, 'madeira')]; });
  await baixar(1, 150, 290); await mover(1, 206, 290); let S = await quadros(150); await subir(1); conferir(passoDaCamera(S) < 0.25 && Math.abs(S[149].corpo[0] - S[0].corpo[0]) > 7, `de lado, com um tronco e um poste passando entre a câmera e o corpo: ela não é puxada (passo ${f(passoDaCamera(S))} m; era 2,9)`, passoDaCamera(S));
  await pg((L) => L.forEach((i) => __PULSY_TEST__.colisao.remover(i)), id);
  await campo(); await baixar(1, 150, 290); await mover(1, 150, 204); await quadros(40); S = await quadros(200); await subir(1); conferir(passoDaCamera(S) < 0.02, 'correndo em campo aberto a câmera não treme contra o corpo', passoDaCamera(S));
  await campo(); S = [await quadro()]; for (let i = 0; i < 2; i++) { S.push(await tocar('.botao.cam')); S.push(...await quadros(20)); } let m = 0; for (let i = 1; i < S.length; i++) m = Math.max(m, Math.hypot(...[0, 1, 2].map((j) => S[i].p[j] - S[i - 1].p[j])));
  conferir(m < 0.6 && S[20].cam === 1 && S[41].cam === 3, `o botão Câmera leva de uma pessoa à outra em 0,2 s, sem corte (${f(m)} m por quadro; era 3,28)`, m);
  let pior = 9; for (const p of [[8.8, -0.42], [7.9, 1.6]]) { await pg((p) => { const P = mundo(predio('casa-do-sitio'), ...p); ir(P[0], P[1], 0, 0, 1); }, p); for (let k = 0; k < 12; k++) { await T('olharPara', k * Math.PI / 6, 0, 1); await baixar(1, 150, 290); await mover(1, 150, 234); pior = Math.min(pior, menor(await quadros(10), 'folga')); await subir(1); } }
  conferir(pior > 0.15, 'em 1ª pessoa, de nariz na parede, ela também não aparece por dentro', pior);
}

if (parte(3)) {
  console.log('\n[Câmera do veículo]');
  const naEstrada = async (i, cam = 3) => { await pg(([i, cam]) => { const V = __PULSY_TEST__.veiculos; [0, 2, 4, 9].forEach((k) => { if (k !== i) V.levar(k, -300 + k * 8, -300, 0); }); ir(-985, 725, 0); V.levar(i, -985, 719, 1.6, {}); __PULSY_TEST__.sobrevivencia.definir(100, 100); V.sentar(i, cam); }, [i, cam]); await quadros(8); };
  const carro = (n, ms) => { hora += n * (ms || Q60) / 1000; return pg(async ([n, ms]) => { await __tela(); const r = []; for (let i = 0; i < n; i++) { __passo(ms); const c = __PULSY_TEST__.camera(); c.v = __PULSY_TEST__.veiculos.estado(); r.push(c); } return r; }, [n, ms || Q60]); };
  const olhaPara = (c) => Math.atan2(-c.d[0], -c.d[2]), atraso = (c) => Math.abs(volta(c.v.rumo + Math.PI - olhaPara(c))) * GRAUS;
  for (const [i, nome] of [[2, 'sedã'], [4, 'moto']]) {
    await naEstrada(i); const ac = await caixa('[data-acao="acelerar"]'); await baixar(3, ac.x, ac.y); let S = await carro(200), ay = 0; for (let k = 60; k < 200; k++) ay = Math.max(ay, Math.abs((S[k].p[1] - S[k].v.y) - (S[k - 1].p[1] - S[k - 1].v.y)));
    conferir(ay < 0.01 && Math.max(...S.slice(60).map(atraso)) < 1, `${nome}: em linha reta a câmera não treme nem sai do rumo`, { ay, a: Math.max(...S.slice(60).map(atraso)) });
    await baixar(1, 150, 290); await mover(1, 192, 290); S = await carro(60); await subir(1); const S2 = await carro(60); const meio = S.findIndex((c) => Math.abs(c.v.giro) > 0.5 * Math.abs(S[59].v.giro)) * Q60;
    conferir(meio < 260 && Math.max(...S.map(atraso)) < 14 && Math.abs(S2[59].v.giro) < 0.06, `${nome}: o volante responde em ${f(meio, 0)} ms e a câmera segue a curva a menos de 14°`, { meio, a: Math.max(...S.map(atraso)), giro: S2[59].v.giro });
    await baixar(2, 560, 150); const c0 = (await carro(1))[0]; for (let k = 1; k <= 8; k++) { await mover(2, 560 + k * 10, 150); await carro(1); } const c1 = (await carro(1))[0]; await subir(2); await subir(3); S = await carro(200);
    conferir(Math.abs(volta(olhaPara(c1) - olhaPara(c0))) * GRAUS > 15 && atraso(S[199]) < 5, `${nome}: arrastar olha em volta e ela volta sozinha para trás`, { giro: volta(olhaPara(c1) - olhaPara(c0)) * GRAUS, fim: atraso(S[199]) });
    await naEstrada(i); await baixar(3, ac.x, ac.y); await carro(60); await pg(() => __PULSY_TEST__.veiculos.olhar(-1.2, 0)); await carro(20); S = await carro(420); await subir(3); let m = 0; for (let k = 1; k < S.length; k++) m = Math.max(m, (S[k - 1].v.livre - S[k].v.livre) * 6);
    conferir(m < 1.8 && Math.min(...S.map((c) => c.v.livre)) < 0.6, `${nome}: olhando de lado, rente ao caminhão do comboio, a câmera vem chegando (${f(m)} m por quadro; era 4,08)`, m);
  }
}

const erros = jogo.erros().filter((e) => !/ERR_FAILED/.test(e)), viol = await jogo.violacoes();
conferir(!erros.length && !viol.length, 'nenhum erro no console nem violação da CSP', { erros, viol });
await jogo.fechar();
terminar('Jogabilidade');
