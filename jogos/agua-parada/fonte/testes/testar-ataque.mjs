#!/usr/bin/env node
/**
 * Os Afogados contra a base (62-afogados e 71-ataque): bater em porta e parede, achar passagem, arame, espinho,
 * holofote, escada, a noite de ataque do aviso ao fim, a horda geral e o custo com 40 batendo.
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-ataque.mjs
 *     opções: --cartucho <arquivo>   --capturas <pasta>   --duble   --so porta,noite
 *
 * Sem o 66-base no cartucho (ou com --duble e ele ausente), o teste põe um dublê com o contrato de 50-arquitetura §4.3.1.
 */
import { abrir, conferir, opcao, terminar } from './comum.mjs';

const so = opcao('--so') ? opcao('--so').split(',') : null;
const vale = (n) => !so || so.includes(n);
console.log('\n[Ataque à base]');
const jogo = await abrir({ largura: 828, altura: 411, escala: opcao('--capturas') ? 1.75 : 1 });
const { pg, capturar } = jogo;
conferir(await jogo.comecar(), 'começa a partida');
await jogo.telaCheia(true);
await pg(() => { window.requestAnimationFrame = () => 1; });

const modo = await pg(() => {
  const P = window.__PULSY_TEST__, A = P.ataque, col = P.colisao, real = A.modulos();
  const porCapitulo = A.capitulo; A.capitulo = (n) => porCapitulo(n || 2); A.capitulo(2);   // sem a história o jogo vale como o capítulo 6; aqui o padrão é o 2
  const K = window.K = { P, A, af: P.afogados, t: window.__aguaParada.teste, col, feridos: [], real: !!real.Base };
  K.lotes = [[-716, -684, 544, 576], [-384, -336, 314, 346], [360, 400, 20, 60], [576, 624, 676, 724]].map((r, i) => ({ i, x0: r[0], x1: r[1], z0: r[2], z1: r[3], y: 0 }));
  const VIDA = { 'parede-de-madeira': 250, 'parede-de-tijolo': 900, 'porta-de-madeira': 180, 'vao-de-madeira': 220, 'fundacao-de-madeira': 300, 'cerca-farpada': 220, 'cerca-de-arame': 200, 'armadilha-de-espinhos': 12, 'escada-de-madeira': 200, 'escada-de-mao': 100, 'piso-de-madeira': 200, cama: 100, bau: 150 };
  // ── dublê de Base: grade de 2 m, aresta giro 0 = ao longo de X em z = cz·2, giro 1 = ao longo de Z em x = cx·2 ──
  const D = { lotes: K.lotes, lista: K.lotes.map(() => []), ouvintes: [], n: 0 };
  const caixa = (p, x, z, hx, hz, y, h, so) => { p.formas.push(col.inserirCaixa({ x, z, lx: hx, lz: hz, y, altura: h, rumo: 0, tipo: 'peca' })); if (!so) p.barra.push([x - hx, x + hx, z - hz, z + hz]); };
  D.pecas = (l) => D.lista[l];
  D.loteEm = (x, z) => D.lotes.findIndex((L) => x >= L.x0 && x <= L.x1 && z >= L.z0 && z <= L.z1);
  D.aoMudar = (f) => D.ouvintes.push(f);
  D.avisar = (p, que) => D.ouvintes.forEach((f) => f(p.lote, p, que));
  D.coberto = () => false;
  D.por = (id, l, cx, cz, andar = 0, giro = 0) => {
    const L = D.lotes[l], y = K.chao(l) + andar * 3 + (andar ? 0 : 0), p = { n: ++D.n, id, lote: l, cx, cz, andar, giro, y, rumo: giro * Math.PI / 2, vida: VIDA[id], dados: {}, formas: [], barra: [] };
    const x0 = L.x0 + cx * 2, z0 = L.z0 + cz * 2, ao = (a, b, h, dy = 0, solto) => (giro & 1 ? caixa(p, x0, z0 + (a + b) / 2, 0.08, (b - a) / 2, y + dy, h, solto) : caixa(p, x0 + (a + b) / 2, z0, (b - a) / 2, 0.08, y + dy, h, solto));
    p.x = giro & 1 ? x0 : x0 + 1; p.z = giro & 1 ? z0 + 1 : z0;
    if (/^parede/.test(id)) ao(0, 2, 3); else if (/^cerca/.test(id)) ao(0, 2, id === 'cerca-de-madeira' ? 1.5 : 2);
    else if (/^vao/.test(id)) { ao(0, 0.45, 3); ao(1.55, 2, 3); ao(0.45, 1.55, 0.8, 2.2, true); } else if (/^porta/.test(id)) ao(0.45, 1.55, 2.2);
    else if (/^fundacao/.test(id)) { p.x = x0 + 1; p.z = z0 + 1; caixa(p, x0 + 1, z0 + 1, 1, 1, y, 0.5, true); } else if (/^piso/.test(id)) { p.x = x0 + 1; p.z = z0 + 1; caixa(p, x0 + 1, z0 + 1, 1, 1, y - 0.12, 0.12, true); }
    else if (id === 'escada-de-madeira') { p.x = x0 + 1; p.z = z0 + 2; p.formas.push(col.inserirCaixa({ x: x0 + 1, z: z0 + 2, lx: 1, lz: 2, y, altura: 3, sobe: 3, rumo: 0, tipo: 'peca' })); } else { p.x = x0 + 1; p.z = z0 + 1; if (id === 'bau') caixa(p, x0 + 1, z0 + 1, 0.5, 0.4, y, 0.8); }
    D.lista[l].push(p); D.avisar(p, 'por'); return p;
  };
  D.tirar = (p, motivo) => { const l = D.lista[p.lote], i = l.indexOf(p); if (i < 0) return; l.splice(i, 1); p.formas.forEach((f) => col.remover(f)); D.avisar(p, 'tirar', motivo); };
  D.ferir = (p, d, x, z, quem) => { p.vida -= d; K.feridos.push([p.id, d, quem, K.relogio, p.n]); D.avisar(p, 'ferir'); if (p.vida <= 0) { p.vida = 0; D.tirar(p, 'destruida'); } return p.vida; };
  D.barrando = (x, z, ux, uz, dist) => { // o corpo é um círculo: a caixa cresce 0,3
    const l = D.lotes.findIndex((L) => x > L.x0 - 3 && x < L.x1 + 3 && z > L.z0 - 3 && z < L.z1 + 3); if (l < 0) return null;
    let melhor = null, menor = dist;
    for (const p of D.lista[l]) for (const b of p.barra) {
      let a = 0, c = dist; const e = [[x, ux, b[0] - 0.3, b[1] + 0.3], [z, uz, b[2] - 0.3, b[3] + 0.3]]; let ok = true;
      for (const [o, d, m, M] of e) { if (Math.abs(d) < 1e-6) { if (o < m || o > M) ok = false; continue; } let t0 = (m - o) / d, t1 = (M - o) / d; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); c = Math.min(c, t1); }
      if (ok && a <= c && a < menor) { menor = a; melhor = p; }
    }
    return melhor;
  };
  K.chao = (l) => K.t.mundo((K.lotes[l].x0 + K.lotes[l].x1) / 2, (K.lotes[l].z0 + K.lotes[l].z1) / 2).altura;
  if (!K.real) { K.B = window.Base = D; window.Estruturas = { fachos: [], acordou: [], acordar(m) { this.acordou.push(m); } }; } else {
    K.B = real.Base; const f = K.B.ferir; if (Object.isFrozen(K.B)) K.surdo = true; else K.B.ferir = function (p, d, x, z, quem) { K.feridos.push([p.id, d, quem, K.relogio, p.n]); return f.apply(K.B, arguments); };
  }
  K.E = K.real ? real.Estruturas : window.Estruturas;
  K.relogio = 0;
  // o jogo inteiro; `avancar` desenha uma vez por chamada, então trecho longo vai de segundo em segundo
  K.andar = (s, fim) => { const q = s > 2.5 ? 1 : 0.1, n = Math.ceil(s / q); for (let i = 0; i < n; i++) { K.t.avancar(q); K.relogio += q; if (fim && fim()) return (i + 1) * q; } return -1; };
  // rápido: só os sistemas que importam ao combate, sem desenhar
  K.correr = (s, fim) => { const n = Math.round(s * 30); for (let i = 0; i < n; i++) { K.af.passo(1 / 30); K.relogio += 1 / 30; if (fim && fim()) return (i + 1) / 30; } return -1; };
  K.limpar = (x, z) => { K.af.ambiente(false); K.af.limpar(); K.feridos.length = 0; for (let l = 0; l < 4; l++) for (const p of (K.B.pecas(l) || []).slice()) K.B.tirar(p, 'desmontada'); if (K.E && K.E.fachos && !K.real) K.E.fachos.length = 0; P.sobrevivencia.definir(100, 100); K.t.teleportar(x, z); K.t.olharPara(0, 0.05, 1); K.andar(0.1); };
  K.por = (id, cx, cz, giro = 0, andar = 0) => K.B.por(id, 0, cx, cz, andar, giro, true);
  /** Sala fechada de n × n células com o canto em (cx, cz); a parede do sul (z maior) tem o vão na célula do meio. */
  K.sala = (cx, cz, n, parede, porta) => {
    for (let i = 0; i < n; i++) { K.por(parede, cx + i, cz, 0); K.por(parede, cx, cz + i, 1); K.por(parede, cx + n, cz + i, 1); if (!(porta && i === (n >> 1))) K.por(parede, cx + i, cz + n, 0); }
    if (porta) K.por('vao-de-madeira', cx + (n >> 1), cz + n, 0);
    return porta === 'fechada' ? K.por('porta-de-madeira', cx + (n >> 1), cz + n, 0) : null;
  };
  K.v = (i) => K.af.lista().find((e) => e.id === i) || { estado: 'livre', vida: -1 };
  K.dentro = (e, cx, cz, n, m = 0.05) => e.x > -716 + cx * 2 + m && e.x < -716 + (cx + n) * 2 - m && e.z > 544 + cz * 2 + m && e.z < 544 + (cz + n) * 2 - m;
  P.clima.fixar(12, 0);
  return { real: K.real, surdo: !!K.surdo };
});
if (!opcao('--capturas')) await pg(() => window.__aguaParada.teste.qualidade('baixa'));   // o desenho não importa aqui
console.log(modo.real ? '    com o 66-base de verdade' : '    com dublês de Base e Estruturas');

// Sala de 3 × 3 células no meio do lote do sítio: canto na célula (6, 5) → x −704..−698, z 554..560. O jogador fica no meio.
const SALA = [6, 5, 3], CX = -701, CZ = 557;

if (vale('porta')) {
  console.log('\n[Porta]');
  const um = await pg(([s, x, z]) => {
    K.limpar(x, z); const porta = K.sala(...s, 'parede-de-tijolo', 'fechada'); const i = K.af.por('andarilho', x, z + 5.5, Math.PI, 'perseguindo');
    let t0 = -1; const t = K.correr(60, () => { if (t0 < 0 && K.feridos.length) t0 = K.relogio; return !(porta.vida > 0); });
    const fim = K.relogio - t0 + 0.4, so = K.feridos.every((f) => f[0] === 'porta-de-madeira'), golpes = K.feridos.length; const entrou = K.correr(12, () => K.v(i).estado === 'atacando' && K.dentro(K.v(i), ...s));
    return { t, fim, so, golpes, entrou, e: K.v(i) };
  }, [SALA, CX, CZ]);
  conferir(um.t > 0 && um.fim > 22 && um.fim < 28 && um.so, `um andarilho derruba a porta de madeira em ${um.fim.toFixed(1)} s, com ${um.golpes} golpes`, um);
  conferir(um.entrou > 0, 'com a porta no chão ele entra e ataca o jogador', um);
  const seis = await pg(([s, x, z]) => {
    const r = [];
    for (let v = 0; v < 3; v++) {
      K.limpar(x, z); const porta = K.sala(...s, 'parede-de-tijolo', 'fechada'); for (let k = 0; k < 6; k++) K.af.por('andarilho', x - 1.8 + (k % 3) * 1.8, z + 5 + k * 0.7 + v * 0.3, Math.PI, 'perseguindo', k);
      let t0 = -1; K.correr(40, () => { if (t0 < 0 && K.feridos.length) t0 = K.relogio; return !(porta.vida > 0); }); r.push(K.relogio - t0 + 0.4);
    }
    return r;
  }, [SALA, CX, CZ]);
  conferir(seis.every((t) => t > 3.3 && t < 7), `seis juntos: ${seis.map((t) => t.toFixed(1)).join(', ')} s`, seis);
  const fotos = await pg(([s, x, z]) => { K.limpar(x, z); K.sala(...s, 'parede-de-tijolo', 'fechada'); for (let k = 0; k < 6; k++) K.af.por('andarilho', x - 1.8 + (k % 3) * 1.8, z + 5.2 + (k > 2 ? 1.1 : 0), Math.PI, 'perseguindo', k); K.correr(2.7); K.t.teleportar(x + 5.5, z + 6); K.t.olharPara(1.05, 0.1, 1); K.af.lista().forEach((e) => K.af.mirar(e.id, x, z)); if (K.real && K.P.base && K.P.base.desenhar) K.P.base.desenhar(); K.t.avancar(0.1); return K.af.lista().map((e) => e.estado); }, [SALA, CX, CZ]);
  await capturar('ataque-porta.png'); if (!fotos.length) console.log(fotos);
  const danos = await pg(([s, x, z]) => { const r = {}; for (const tipo of ['andarilho', 'corredor', 'inchado', 'blindado']) { K.limpar(x, z); K.sala(...s, 'parede-de-tijolo', 'fechada'); K.af.por(tipo, x, z + 4.6, Math.PI, 'perseguindo'); K.correr(6, () => K.feridos.length >= 1); r[tipo] = K.feridos[0] && K.feridos[0][1]; } return r; }, [SALA, CX, CZ]);
  conferir(danos.andarilho === 10 && danos.corredor === 8 && danos.inchado === 36 && danos.blindado === 24, 'dano por golpe: o do tipo, inchado ×2, blindado ×1,5', danos);
}

if (vale('caminho')) {
  console.log('\n[Caminho]');
  const aberta = await pg(([s, x, z]) => { // a parede da frente é cega; a porta, aberta, está 3 m para o lado
    const r = []; for (const lado of [-2.4, -2.1, -1.8, -1.6, -1.2, 1.3, 1.7, 2.2, 0.2]) { K.limpar(x, z); K.sala(...s, 'parede-de-madeira', 'aberta'); const i = K.af.por('andarilho', x + lado, z + 5.6, Math.PI, 'perseguindo'); r.push([K.correr(22, () => K.dentro(K.v(i), ...s, 0.3)), K.feridos.length]); } return r;
  }, [SALA, CX, CZ]);
  conferir(aberta.every((r) => r[0] > 0 && r[1] === 0), `com a porta aberta a poucos metros, dão a volta e entram sem bater (${aberta.map((r) => r[0].toFixed(0)).join(', ')} s)`, aberta);
  const fraca = await pg(([s, x, z]) => { K.limpar(x, z); const porta = K.sala(...s, 'parede-de-madeira', 'fechada'); K.af.por('andarilho', x - 2.1, z + 4.4, Math.PI, 'perseguindo'); K.correr(12); const c = {}; K.feridos.forEach((f) => { c[f[0]] = (c[f[0]] || 0) + 1; }); return c; }, [SALA, CX, CZ]);
  conferir(fraca['porta-de-madeira'] > 3 && !fraca['parede-de-madeira'], 'entre a parede (250) e a porta (180), batem na de menos vida', fraca);
  const fechado = await pg(([s, x, z]) => {
    K.limpar(x, z); K.sala(...s, 'parede-de-tijolo', ''); const T = ['andarilho', 'corredor', 'inchado', 'blindado', 'andarilho', 'corredor'];
    for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; K.af.por(T[k % 6], x + Math.sin(a) * (6 + k % 3), z + Math.cos(a) * (6 + k % 3), a + Math.PI, 'perseguindo', k); }
    let furou = 0, muda = 0; const pisos = K.B.pecas(0).length; const dura = K.correr(30, () => { for (const e of K.af.lista()) if (K.dentro(e, ...s)) furou++; return K.B.pecas(0).length < pisos; });
    return { dura, furou, danos: K.af.danos(), batidas: K.af.batidas(), pecas: K.B.pecas(0).length, pisos, estados: K.af.lista().map((e) => e.estado).join(' ') };
  }, [SALA, CX, CZ]);
  conferir(fechado.furou === 0 && fechado.batidas > 60, `24 de todos os tipos em volta de uma sala de tijolo: ninguém atravessa até a primeira parede cair (${fechado.dura.toFixed(0)} s, ${fechado.batidas} golpes)`, fechado);
  const alto = await pg(([x, z]) => {
    const r = {}; K.limpar(x, z); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) K.por('fundacao-de-madeira', 6 + a, 5 + b); K.t.teleportar(x, z); K.andar(0.4); r.y = K.t.posicao()[1] - K.chao(0);
    let i = K.af.por('andarilho', x, z + 7, Math.PI, 'perseguindo'); r.fundacao = K.correr(15, () => K.v(i).y > K.chao(0) + 0.4);
    return r;
  }, [CX, CZ]);
  conferir(alto.fundacao > 0, `sobe na fundação de 0,5 m (${alto.fundacao.toFixed(1)} s)`, alto);
  const escada = await pg(([x, z]) => {
    const r = {}, monta = (qual) => { K.limpar(x, z); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { if (a === 0 && b < 2) continue; K.B.por('piso-de-madeira', 0, 6 + a, 5 + b, 1, 0, true); } for (let b = 0; b < 3; b++) K.por('parede-de-tijolo', 9, 5 + b, 1); if (qual) K.por(qual, 6, 5, 0); };
    for (const q of ['escada-de-madeira', 'escada-de-mao']) {
      monta(q); K.t.teleportar(x + 1, z + 1); let n = 0; while (K.t.posicao()[1] < K.chao(0) + 2.8 && n++ < 3) K.P.jogador ? K.P.jogador.por && K.P.jogador.por(x + 1, K.chao(0) + 3.05, z + 1) : 0;
      r[q + '-y'] = K.t.posicao()[1] - K.chao(0); const i = K.af.por('andarilho', x - 2, z - 7, 0, 'perseguindo'); r[q] = K.correr(30, () => K.v(i).y > K.chao(0) + 2.6); r[q + '-fim'] = K.v(i).y - K.chao(0);
    }
    return r;
  }, [CX, CZ]);
  conferir(escada['escada-de-madeira-y'] < 2.8 || (escada['escada-de-madeira'] > 0 && escada['escada-de-mao'] < 0), 'sobem a escada de madeira atrás do jogador; a de mão, não', escada);
  const visao = await pg(([x, z]) => {
    const ve = (id) => { K.limpar(x, z); if (id) for (let k = -4; k < 5; k++) K.por(id, 7 + k, 8, 0); const i = K.af.por('andarilho', x, z + 8, Math.PI, 'parado'); K.correr(1.2); return K.v(i).estado !== 'parado'; };
    return { nada: ve(''), parede: ve('parede-de-madeira'), arame: ve('cerca-de-arame') };
  }, [CX, CZ]);
  conferir(visao.nada && !visao.parede && (visao.arame || !modo.real), modo.real ? 'a parede tapa a visão; o alambrado, não' : 'a parede tapa a visão', visao);
}

if (vale('defesa')) {
  console.log('\n[Defesas]');
  const arame = await pg(([x, z]) => {
    K.limpar(x, z); for (let k = -5; k < 6; k++) K.por('cerca-farpada', 7 + k, 8, 0); const i = K.af.por('andarilho', x, z + 4.4, Math.PI, 'perseguindo'); K.correr(8, () => K.af.peca(i).arame > 0); const v0 = K.v(i).vida; K.correr(4); const v1 = K.v(i).vida; const morreu = K.correr(12, () => K.v(i).estado === 'caido');
    // o jogador encostado
    K.limpar(x, z); for (let k = -5; k < 6; k++) K.por('cerca-farpada', 7 + k, 8, 0); K.t.teleportar(x, z + 2.6); K.andar(0.1); K.P.sobrevivencia.definir(100, 100); const a = K.P.sobrevivencia.estado().vida, lento = K.af.lentoJogador(); K.correr(4); const b = K.P.sobrevivencia.estado().vida; K.t.teleportar(x, z); K.andar(0.1); return { porSeg: (v0 - v1) / 4, morreu, jogador: (a - b) / 4, lento, solto: K.af.lentoJogador() };
  }, [CX, CZ]);
  conferir(Math.abs(arame.porSeg - 5) < 0.4 && arame.morreu > 0, `no arame farpado o Afogado perde ${arame.porSeg.toFixed(1)} por segundo, até cair`, arame);
  conferir(Math.abs(arame.jogador - 5) < 0.8 && arame.lento === 0.5 && arame.solto === 1, `e o jogador ${arame.jogador.toFixed(1)}, com meio passo`, arame);
  const espinho = await pg(([x, z]) => {
    const r = {}; K.limpar(x, z); let p = K.por('armadilha-de-espinhos', 7, 8, 0); let i = K.af.por('blindado', x, z + 7.5, Math.PI, 'perseguindo'); const v0 = K.v(i).vida; K.correr(8, () => K.v(i).vida < v0); r.dano = v0 - K.v(i).vida; r.lento = K.af.peca(i).lento; const z0 = K.v(i).z; K.correr(1.5); r.uma = v0 - K.v(i).vida; r.usos = p.dados.usos;
    K.limpar(x, z); p = K.por('armadilha-de-espinhos', 7, 8, 0); for (let k = 0; k < 13; k++) { K.af.limpar(); i = K.af.por('blindado', x, z + 5.2, Math.PI, 'perseguindo'); K.correr(2.4); if (k === 12) r.gasta = K.v(i).vida; } r.fim = p.dados.usos;
    K.limpar(x, z); p = K.por('armadilha-de-espinhos', 7, 8, 0); K.andar(0.1); K.P.sobrevivencia.definir(100, 100); K.t.teleportar(x, z + 4); K.andar(0.2); r.jogador = 100 - K.P.sobrevivencia.estado().vida; r.usosJ = p.dados.usos; return r;
  }, [CX, CZ]);
  conferir(espinho.dano === 40 && espinho.uma === 40 && espinho.lento > 2.5 && espinho.usos === 11, 'espinho: 40 por entrada, 3 s de passo curto, um acionamento a menos', espinho);
  conferir(espinho.fim === 0 && espinho.gasta === 150, 'depois de 12 acionamentos não fura mais', espinho);
  conferir(Math.abs(espinho.jogador - 10) < 0.6 && espinho.usosJ === 11, `o jogador perde ${espinho.jogador.toFixed(1)}`, espinho);
  const luz = await pg(([x, z, real]) => {
    if (real && !(K.E && K.E.fachos && !Object.isFrozen(K.E.fachos))) return null; const mede = (c) => { K.limpar(x, z); if (c) { if (real) { K.guarda = Object.getOwnPropertyDescriptor(K.E, 'fachos'); Object.defineProperty(K.E, 'fachos', { configurable: true, value: [{ x, y: K.chao(0) + 2.5, z, rumo: 0, alcance: 30 }] }); } else K.E.fachos.push({ x, y: K.chao(0) + 2.5, z, rumo: 0, alcance: 30 }); } const i = K.af.por('andarilho', x, z + 16, Math.PI, 'perseguindo'); K.correr(1); const a = K.v(i).z; K.correr(3); const v = (a - K.v(i).z) / 3, claro = K.af.peca(i).claro; K.af.limpar(); const j = K.af.por('andarilho', x, z + 16, Math.PI, 'parado'); K.correr(0.8); const viu = K.v(j).estado; if (real && c && K.guarda) Object.defineProperty(K.E, 'fachos', K.guarda); return { v, claro, viu }; };
    K.P.clima.fixar(23, 0); K.andar(0.3); const r = { sem: mede(false), com: mede(true) }; K.P.clima.fixar(12, 0); K.andar(0.3); return r;
  }, [CX, CZ, modo.real]).catch((e) => ({ erro: String(e) }));
  if (luz) conferir(luz.com && Math.abs(luz.com.v / luz.sem.v - 0.8) < 0.05 && luz.com.claro === 1 && luz.sem.claro === 0, `no facho do holofote andam a ${luz.com ? (luz.com.v / luz.sem.v * 100).toFixed(0) : '?'}% da velocidade`, luz);
}

if (vale('surge')) {
  console.log('\n[Surgimento]');
  const surge = await pg(() => {
    K.limpar(-700, 520); let dentro = 0, fora = 0, seco = 0; for (let k = 0; k < 400; k++) { const x = -716 + Math.random() * 32, z = 544 + Math.random() * 32; if (K.af.podeSurgir(x, z)) dentro++; }
    for (let k = 0; k < 400; k++) { const a = Math.random() * 6.283, r = 45 + Math.random() * 45; if (K.af.podeSurgir(-700 + Math.sin(a) * r, 520 + Math.cos(a) * r)) fora++; }
    K.af.clima({ noite: true, chuva: 1, estado: 'tempestade', lanterna: 0 }); K.t.teleportar(-700, 520); K.af.ambiente(true); const vistos = new Set(); let ruins = 0; K.correr(40, () => { for (const e of K.af.lista()) if (!vistos.has(e.id)) { vistos.add(e.id); if (K.B.loteEm(e.x, e.z) >= 0) ruins++; } return false; }); K.af.ambiente(false); K.af.clima(null); return { dentro, fora, nasceram: vistos.size, ruins };
  });
  conferir(surge.dentro === 0 && surge.fora > 150 && surge.nasceram > 3 && surge.ruins === 0, `ninguém surge dentro do terreno (${surge.nasceram} nascidos em volta)`, surge);
}

if (vale('custo')) {
  console.log('\n[Custo]');
  const custo = await pg(([s, x, z]) => {
    const mede = (n) => { let m = 0, soma = 0; const l = []; for (let k = 0; k < n; k++) { const t0 = performance.now(); K.af.passo(1 / 30); const d = performance.now() - t0; l.push(d); soma += d; } l.sort((a, b) => a - b); return { media: soma / n, p95: l[Math.floor(n * 0.95)], max: l[n - 1] }; };
    const quarenta = (raio) => { for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283; K.af.por(k % 5 === 4 ? 'inchado' : 'andarilho', x + Math.sin(a) * (raio + k % 3), z + Math.cos(a) * (raio + k % 3), a + Math.PI, 'perseguindo', k); } };
    const r = {}; K.limpar(x, z); quarenta(9); K.correr(2); mede(60); r.soltos = mede(150);
    K.limpar(x, z); K.sala(...s, 'parede-de-tijolo', ''); quarenta(6); mede(20); r.chegando = mede(100); K.correr(4); const b = K.af.batidas(); r.batendo = mede(300); r.golpes = K.af.batidas() - b; r.ativos = K.af.lista().length; return r;
  }, [SALA, CX, CZ]);
  console.log(`    ${JSON.stringify(custo)}`);
  conferir(custo.golpes > 60 && custo.batendo.media < custo.soltos.media + 1.5, `40 batendo: ${custo.batendo.media.toFixed(2)} ms por quadro (p95 ${custo.batendo.p95.toFixed(2)}); 40 soltos em volta do jogador: ${custo.soltos.media.toFixed(2)} ms`, custo);
}

if (vale('horda')) {
  console.log('\n[Horda]');
  const horda = await pg(() => {
    const r = {}, B = (n, raio, o) => { for (let k = 0; k < n; k++) { const p = K.t.posicao(); K.P.hud.emitir('barulho', p[0], p[2], raio, o); K.andar(0.6); } };
    K.A.zerar(); K.t.relogio(3, 14); K.P.clima.fixar(undefined, 0); K.t.relogio(3, 14);
    K.limpar(-430, 262); K.A.zerar(); K.A.sorte(0.3); B(30, 14, 'passo'); r.passo = K.A.estado().pressao; B(14, 95, 'fuzil'); r.fuzil = K.A.estado().horda; r.pressao = K.A.estado().pressao; r.vila = K.t.mundo(-430, 262).zona;
    K.A.terminar(false); K.andar(1); r.aviso = K.A.estado().horda; r.total = K.A.estado().hordaTotal; r.levas = []; let l = 0; K.andar(75, () => { K.P.sobrevivencia.definir(100, 100); const e = K.A.estado(); if (e.leva !== l) { l = e.leva; r.levas.push([l, +e.hordaT.toFixed(1), K.af.bando(1)]); } return l >= 3; }); r.ativa = K.A.estado().horda; r.vivos = K.af.lista().length;
    K.af.lista().forEach((e) => K.af.ferir(e.id, 9999, 0, 1, 'tronco')); K.andar(0.2); r.fim = K.A.estado().horda; r.pausa = K.A.estado().pausa; B(20, 95, 'fuzil'); r.logo = K.A.estado().horda;
    K.limpar(-760, 660); K.A.zerar(); K.A.sorte(0.3); B(14, 95, 'fuzil'); r.rodovia = K.A.estado().horda;
    K.A.zerar(); K.A.sorte(0.3); K.P.clima.fixar(undefined, 0.6); K.t.relogio(3, 14); r.chuva = K.andar(70, () => K.A.estado().horda === 'aviso'); K.A.zerar(); K.A.sorte(0.8); K.P.clima.fixar(undefined, 0); K.andar(1); K.P.clima.fixar(undefined, 0.6); r.semSorte = K.andar(70, () => !!K.A.estado().horda); K.P.clima.fixar(undefined, 0); K.A.zerar(); return r;
  });
  conferir(horda.passo === 0 && horda.fuzil === 'aviso' && !horda.rodovia, 'barulho demais chama a horda na Vila; passo não conta, e na rodovia não vem', horda);
  conferir(horda.total === 12 && horda.levas.length === 3 && horda.ativa === 'ativa' && horda.fim === '' && horda.pausa > 590 && !horda.logo, '12 no capítulo 2, em 3 levas; acaba com todos no chão e a próxima demora 10 min', horda);
  conferir(horda.chuva > 10 && horda.semSorte < 0, 'a chuva traz uma horda em 60% das vezes', horda);
  const cedo = await pg(() => { const K = window.K; K.A.zerar(); K.A.sorte(0); K.P.clima.fixar(undefined, 0); K.t.relogio(2, 12); K.andar(1); K.P.clima.fixar(undefined, 0.6); const q = K.andar(70, () => K.A.estado().horda !== ''); K.P.clima.fixar(undefined, 0); K.A.zerar(); return q; });
  conferir(cedo < 0, 'nos dois primeiros dias a chuva não traz horda', cedo);
}

if (vale('noite')) {
  console.log('\n[Noite de ataque]');
  const regras = await pg(() => ({ a: K.A.tamanho(2, 80), b: K.A.tamanho(6, 400), c: K.A.tamanho(2, 10), n: K.A.lado(Math.PI), l: K.A.lado(Math.PI / 2), s: K.A.lado(0) }));
  conferir(regras.a === 14 && regras.b === 30 && regras.c === 12 && regras.n === 'do norte' && regras.l === 'do leste' && regras.s === 'do sul', 'tamanho: 14 no capítulo 2 com 80 peças, 30 no 6 com 400', regras);
  const lados = await pg(([s, x, z]) => { K.limpar(x, z); K.sala(...s, 'parede-de-tijolo', ''); const r = {}; K.t.relogio(3, 23); K.P.clima.fixar(undefined, 1); K.t.relogio(3, 23); for (const c of [2, 4, 6]) { K.A.zerar(); K.A.capitulo(c); K.A.comecar(0); K.andar(1); const e = K.A.estado(), g = e.rumos.slice(0, e.lados); r[c] = [e.lados, e.total, Math.min(...g.flatMap((a, i) => g.slice(i + 1).map((b) => { const q = Math.abs(a - b) % 6.283; return Math.min(q, 6.283 - q); })), 9)]; } K.A.capitulo(0); K.A.zerar(); return r; }, [SALA, CX, CZ]);
  conferir(lados[2][0] === 1 && lados[4][0] === 2 && lados[6][0] === 3 && lados[6][1] === 20 && lados[4][2] > 1 && lados[6][2] > 1, 'um lado no capítulo 2, dois no 4, três no 6', lados);
  const quando = await pg(([s, x, z]) => {
    const r = {}, tenta = (seg = 90) => { let q = ''; K.andar(seg, () => (q = K.A.estado().estado)); return q; }, novo = (dia, hora, chuva) => { K.A.zerar(); K.A.sorte(0); K.A.pausa(1e6); K.t.relogio(dia, hora); K.P.clima.fixar(undefined, chuva); K.t.relogio(dia, hora); };
    K.limpar(x, z); K.sala(...s, 'parede-de-tijolo', 'fechada');
    novo(3, 23, 0.6); K.A.sorte(0.7); r.azar = tenta(75); r.sorteada = K.A.estado().noite;      // 0,7 > 50%
    novo(3, 23, 1); K.A.sorte(0.7); r.tempestade = tenta(75); K.A.terminar(false);              // tempestade: certo
    novo(3, 12, 1); r.dia = tenta(20); novo(3, 23, 0); r.seco = tenta(20);
    novo(3, 23, 1); K.t.teleportar(x + 40, z); r.fora = tenta(75); K.t.teleportar(x, z); r.volta = tenta(20); K.A.terminar(false);
    novo(3, 21.9, 1); K.por('piso-de-madeira', 6, 5, 0, 1); K.por('piso-de-madeira', 6, 6, 0, 1); r.cama = !!K.por('cama', 6, 5);   // a Base só aceita cama com telhado em cima
    K.andar(1); r.graca = K.A.estado().graca; r.gracaDeu = tenta(75); K.t.relogio(4, 23); r.depois = tenta(75); K.A.terminar(false); r.uma = tenta(30);
    K.limpar(x, z); K.por('parede-de-madeira', 7, 8); novo(3, 23, 1); r.poucas = tenta(75); return r;
  }, [SALA, CX, CZ]);
  conferir(!quando.azar && quando.sorteada === 3 && quando.tempestade === 'aviso', 'na chuva é sorteio, na tempestade é certo', quando);
  conferir(!quando.dia && !quando.seco && !quando.poucas, 'nunca de dia, no seco, nem com menos de 10 peças', quando);
  conferir(!quando.fora && quando.volta === 'aviso', 'nunca com o jogador fora do terreno; espera ele voltar', quando);
  conferir(quando.cama && quando.graca === 3 && !quando.gracaDeu && quando.depois === 'aviso' && !quando.uma, 'a noite da primeira cama é de graça, e só um por noite', quando);
  const noite = await pg(([s, x, z]) => {
    const r = { fases: [], avisos: [], ondas: [], max: 0, dentroLote: 0 }; K.limpar(x, z); K.sala(...s, 'parede-de-tijolo', 'fechada'); K.A.zerar(); K.A.sorte(0); K.t.relogio(3, 23); K.P.clima.fixar(undefined, 1); K.t.relogio(3, 23);
    K.af.ambiente(true); for (let k = 0; k < 36; k++) K.af.por('andarilho', x + 30 + k % 6 * 3, z + 48 + Math.floor(k / 6) * 3, 0, 'parado'); let antes = '', t0 = 0, onda = 0, nasc = new Set();
    const aviso = () => { const e = document.querySelector('#aviso, .aviso'); return e ? e.textContent : ''; };
    const passo = (alem) => { const e = K.A.estado(); if (e.estado !== antes) { r.fases.push([antes = e.estado, +(K.relogio - t0).toFixed(1)]); t0 = K.relogio; const a = aviso(); if (a) r.avisos.push(a); } if (e.onda !== onda) { onda = e.onda; r.ondas.push([onda, +(K.relogio - t0).toFixed(1), K.af.bando(2)]); } const l = K.af.lista(); r.max = Math.max(r.max, l.length); K.P.sobrevivencia.definir(100, 100); return alem(e); };
    K.andar(75, () => passo((e) => e.estado === 'aviso')); K.andar(2, () => passo(() => false)); r.texto = aviso(); r.acordou = K.E.acordou ? K.E.acordou.slice() : null; r.total = K.A.estado().total; r.rumo = K.A.estado().rumos[0]; r.notas = K.A.notas().map((n) => +n.toFixed(0));
    K.andar(40, () => passo((e) => e.estado === 'ativo')); r.dist = K.af.lista().filter((e) => K.af.peca(e.id).bando === 2).map((e) => Math.hypot(e.x - x, e.z - z)); r.chegou = K.andar(60, () => passo(() => K.feridos.length > 0));
    K.andar(100, () => passo((e) => e.onda === 3)); r.feitos = K.A.estado().feitos; r.batidas = K.feridos.length;
    // derruba todos: acaba
    K.andar(3, () => passo(() => false)); K.af.lista().forEach((e) => { if (K.af.peca(e.id).bando === 2) K.af.ferir(e.id, 9999, 0, 1, 'tronco'); }); K.andar(2, () => passo((e) => !e.estado)); r.fim = K.A.estado().estado; r.semAmbiente = 0; K.af.ambiente(false); return r;
  }, [SALA, CX, CZ]);
  console.log(`    ${JSON.stringify(noite)}`);
  conferir(noite.fases[0] && noite.fases[0][0] === 'aviso' && noite.fases[1] && noite.fases[1][0] === 'ativo' && Math.abs(noite.fases[1][1] - 30) < 1.5 && /Eles vêm d/.test(noite.texto), `avisa 30 s antes: "${noite.texto}"`, noite.fases);
  if (noite.acordou) conferir(noite.acordou.includes('ataque'), 'e acorda quem dorme');
  conferir(noite.ondas.length === 3 && Math.abs(noite.ondas[1][1] - 40) < 1.5 && Math.abs(noite.ondas[2][1] - 80) < 1.5 && noite.feitos === noite.total && noite.dist.every((d) => d > 45 && d < 110), `3 ondas, 40 s entre elas, ${noite.feitos} no total, vindos de longe`, [noite.ondas, noite.feitos, noite.total, noite.dist]);
  conferir(noite.chegou > 0 && noite.batidas > 5, `chegam em ${noite.chegou.toFixed(0)} s e batem na base (${noite.batidas} golpes)`, noite.notas);
  conferir(noite.max <= 40 && noite.fim === '', 'nunca passam de 40, e acaba quando todos caem', [noite.max, noite.fases]);
  const fins = await pg(([s, x, z]) => {
    const r = {}, arma = () => { K.limpar(x, z); K.sala(...s, 'parede-de-tijolo', 'fechada'); K.A.zerar(); K.A.sorte(0); K.t.relogio(3, 23); K.P.clima.fixar(undefined, 1); K.t.relogio(3, 23); K.A.comecar(0); K.andar(33); const e = K.A.estado(); return e.estado === 'ativo' && K.af.bando(2) > 0; };
    r.a = arma(); K.P.clima.fixar(undefined, 0); K.andar(1.2); r.seca = K.A.estado().estado; r.bando = K.af.bando(2); r.embora = K.af.lista().every((e) => K.af.peca(e.id).embora); const d0 = K.af.lista().map((e) => Math.hypot(e.x - x, e.z - z)).reduce((p, q) => p + q, 0); K.andar(45); r.sobram = K.af.lista().filter((e) => Math.hypot(e.x - x, e.z - z) < 40).length;
    r.b = arma(); K.t.relogio(4, 5.99); K.andar(2); r.amanheceu = K.A.estado().estado;
    r.c = arma(); K.t.teleportar(x + 90, z); K.andar(8); r.saiu = K.A.estado().estado;
    r.d = arma(); K.P.sobrevivencia.ferir(9999, 'andarilho', x, z); K.andar(0.2); r.morreu = K.A.estado().estado; return r;
  }, [SALA, CX, CZ]);
  conferir(fins.a && fins.seca === '' && fins.bando === 0 && fins.embora && fins.sobram <= 1, 'a chuva parou: acaba, e os que sobram vão embora', fins);
  conferir(fins.b && fins.amanheceu === '' && fins.c && fins.saiu === '' && fins.d && fins.morreu === '', 'também acaba ao amanhecer, com o jogador longe e na morte dele', fins);
}

if (so && so.includes('depura')) console.log(await pg(new Function('return (' + process.env.DEPURA + ')()')));

const fim = jogo.erros();
conferir(fim.length === 0, 'nenhum erro nem aviso no console', fim.slice(0, 5));
await jogo.fechar();
terminar('testar-ataque');
