#!/usr/bin/env node
/**
 * As formas e os letreiros das cidades (77-malhas-urbanas.js, 51-letreiros.js e o que 45-cenario.js põe com eles).
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-urbano.mjs [--cartucho <arquivo>]
 * Põe os objetos de prova num campo vazio do mapa, antes de o jogo ler o mapa, e anda neles com a colisão do jogo.
 */
import { abrir, conferir, terminar } from './comum.mjs';
const jogo = await abrir(), { pg } = jogo;
await jogo.comecar(); await jogo.telaCheia(true);
await pg(() => { const W = window.W = window.__PULSY_TEST__; window.t = window.__aguaParada.teste; W.afogados.ambiente(false); W.afogados.limpar(); W.ataque.pausa(1e9); W.clima.fixar(15, 0); t.qualidade('media'); });

// ── formas ──
let r = await pg(() => W.urbanas.formas());
const ids = new Set(r.map((q) => q.id)), PEDIDOS = 'poste-concreto semaforo placa-esquina placa-pare banca-jornal chafariz floreira banco-concreto lixo-ensacado cacamba entulho carrinho-mercado mesa-bar barraca-feira grade-isolamento sacos-areia barricada gerador-morto torre-luz tenda-triagem onibus ambulancia viatura caminhao-pipa van empilhadeira carro-queimado conteiner palete pilha-paletes tambores tubos bobina sacos-cimento pilha-tijolos silo chamine esteira tanque-eta caixa-elevada sucata-prensada pilha-carros guindaste-ima portao-correr cabine-forca placa-cidade placa-distrito poste-tela muro-alto'.split(' ');
conferir(PEDIDOS.every((i) => ids.has(i)), `${ids.size} formas urbanas registradas, com ${r.length} variações`, PEDIDOS.filter((i) => !ids.has(i)));
const TRIS = { onibus: 1400, 'caminhao-pipa': 2400 /* quatro no mapa, refeito na 0.21.0 */, helicoptero: 1600, 'torre-vigia': 1200, 'torre-radio': 3500, turbina: 1100, 'ponte-caida': 1000, van: 2200, ambulancia: 2200, viatura: 2200 /* os carros de perto vêm de 55 */ }, pesado = r.filter((q) => q.tris > (TRIS[q.id] || 900)), semLeve = r.filter((q) => q.leve * 2 > q.tris && q.tris > 100);
conferir(!pesado.length && !semLeve.length, 'nenhuma passa de 900 triângulos (ônibus, 1.400; pipa, 2.400; torre de vigia, 1.200; helicóptero, que é um só, 1.600; turbina, 1.100; a torre de rádio de 40 m, também única, 3.500; van, ambulância e viatura, 2.200) e a de longe tem menos da metade (fora as de até 100)', { pesado, semLeve });
conferir(r.every((q) => q.ok), 'todas as posições, normais e cores são números', r.filter((q) => !q.ok).map((q) => q.id));
// peça solta no chão, porta aberta e cano de obra podem sumir de longe; o corpo e a altura, não
const largo = r.filter((q) => Math.abs(q.cx[1] - q.lx[1]) > (q.id === 'ponte-caida' ? 1.2 : 0.55) /* a ferragem da beira some de longe */ || q.lx[0] > q.cx[0] + 0.1 || q.lx[2] > q.cx[2] + 0.1 || q.lx[0] < q.cx[0] * 0.38);
conferir(!largo.length, 'a versão de longe tem a mesma altura (55 cm) e não é maior que a de perto', largo.map((q) => [q.id, q.v, q.cx, q.lx]));

// ── onde o corpo passa ──
r = await pg(() => {
  const C = W.colisao, o = {}; let X = 0, Z = 0, melhor = 9; // o lugar vazio e plano mais perto de (−300, 300)
  for (let x = -600; x <= 600; x += 25) for (let z = -600; z <= 600; z += 25) { let a = 1e9, b = -1e9, ok = true; for (let i = -10; i <= 10 && ok; i += 4) for (let j = -10; j <= 10; j += 4) { const h = W.urbanas.chao(x + i, z + j); a = Math.min(a, h); b = Math.max(b, h); if (!C.livre(x + i, z + j, 2)) ok = false; } if (ok && b - a < melhor) { melhor = b - a; X = x; Z = z; } }
  o.campo = [X, Z, +melhor.toFixed(2)];
  const anda = (id, v, x0, z0, dx, dz, n, y0) => { W.urbanas.por(id, v, X, Z, 0); const base = W.urbanas.chao(X, Z), k = { x: X + x0, y: base + (y0 || 0), z: Z + z0, raio: 0.32, altura: 1.75 }; let alto = 0; for (let i = 0; i < n; i++) { C.mover(k, dx, dz); k.y = C.pisoEm(k.x, k.z, k.y + 0.45); alto = Math.max(alto, k.y - base); } W.urbanas.tirar(); return { x: +(k.x - X).toFixed(2), z: +(k.z - Z).toFixed(2), y: +(k.y - base).toFixed(2), alto: +alto.toFixed(2) }; };
  o.livreSem = (W.urbanas.tirar(), C.livre(X, Z, 1));
  o.aberto = anda('conteiner', 3, 0, 4.6, 0, -0.1, 70); o.fechado = anda('conteiner', 0, 0, 4.6, 0, -0.1, 70);
  o.esteira = anda('esteira', 0, 0, 6.6, 0, -0.1, 130, 1.5); o.tanque = anda('tanque-eta', 0, 0.0, 6.9, 0, -0.1, 55); o.muroDoTanque = anda('tanque-eta', 0, 5.5, 0, -0.1, 0, 40);
  o.portao = anda('portao-correr', 0, -1.5, 2, 0, -0.1, 40); o.portaoFechado = anda('portao-correr', 0, 1.5, 2, 0, -0.1, 40); o.onibus = anda('onibus', 0, 3, 0, -0.1, 0, 40); o.silo = anda('silo', 0, 0.9, 4, 0, -0.1, 25);
  return o;
});
conferir(r.aberto.z < 0 && r.fechado.z > 3, 'no contêiner aberto se entra; no fechado, não', [r.aberto, r.fechado]);
conferir(r.esteira.alto > 4.5, 'a esteira é uma rampa: sobe-se até perto da calha', r.esteira);
conferir(r.tanque.alto > 1.6 && r.muroDoTanque.x > 4, 'a escada leva à passarela do tanque e a parede dele segura', [r.tanque, r.muroDoTanque]);
conferir(r.portao.z < -1 && r.portaoFechado.z > 0, 'o portão de correr deixa passar só pela metade aberta', [r.portao, r.portaoFechado]);
conferir(r.onibus.x > 1.2, 'o ônibus é sólido', r.onibus);

// ── cercas, no mapa de verdade ──
r = await pg(() => {
  const L = W.cenario.urbanas(), tela = L.filter((q) => q.tipo === 'tela' && !L.some((p) => p !== q && Math.abs(p.x - q.x) + Math.abs(p.z - q.z) < 0.1))[2], muro = L.filter((q) => q.tipo === 'muro-alto'), o = { n: L.length };
  const prova = (q) => { const mx = (q.x + q.x2) / 2, mz = (q.z + q.z2) / 2, dx = q.x2 - q.x, dz = q.z2 - q.z, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l; t.teleportar(mx + nx * 4, mz + nz * 4); t.avancar(1); W.cenario.terminar(); t.avancar(0.2);
    const y = W.urbanas.chao(mx + nx * 1.5, mz + nz * 1.5), k = { x: mx + nx * 1.5, y, z: mz + nz * 1.5, raio: 0.32, altura: 1.75 }; for (let i = 0; i < 40; i++) W.colisao.mover(k, -nx * 0.08, -nz * 0.08);
    const h = W.colisao.raio(mx + nx * 1.5, y + 1.3, mz + nz * 1.5, -nx, 0, -nz, 3, {}); return { passou: ((k.x - mx) * nx + (k.z - mz) * nz) < 0, bala: h ? h.tipo : null }; };
  if (tela) o.tela = prova(tela); const m = muro.find((q) => q.t > 0.4); if (m) o.muro = prova(m); return o;
});
conferir(r.n > 20 && r.tela && !r.tela.passou && r.tela.bala !== 'arame', 'o alambrado barra gente e deixa passar a bala', r);
conferir(!r.muro || (!r.muro.passou && r.muro.bala === 'parede'), 'o muro alto barra os dois', r.muro);

// ── veículos que se vasculham: o ponto de busca fica do lado de fora e alcançável ──
r = await pg(() => ({ o: (() => { const o = {}; for (const [id, x, z] of [['ambulancia', 214, -13], ['viatura', 309, 112], ['onibus', 232, 121.4]]) { t.teleportar(x + 6, z + 5); t.avancar(1); W.cenario.terminar(); t.avancar(0.3); const q = W.recipientes.lista().find((c) => c.id.indexOf(':' + id + ':') > 0 && Math.hypot(c.x - x, c.z - z) < 8); let livre = false; if (q) for (let a = 0; a < 48; a++) if (W.colisao.livre(q.x + Math.sin(a * 0.3927) * (1.1 + (a >> 4) * 0.4), q.z + Math.cos(a * 0.3927) * (1.1 + (a >> 4) * 0.4), 0.32)) livre = true; o[id] = q ? livre : null; } return o; })() }));
conferir(r.o.ambulancia && r.o.viatura && r.o.onibus, 'ambulância, viatura e ônibus têm o que vasculhar, com lugar para o pé a menos de 2 m (a mão alcança 2,1)', r.o);

// ── letreiros ──
r = await pg(() => {
  const l = W.letreiros.lista(), O = W.letreiros.onde, U = W.urbanas.usos(), falta = U.filter((u) => u && !O[u] && !O[u + '-0'] && !/^(farmacia|mercado|escola|policia|padaria|borracharia|oficina|posto)$/.test(u));
  const viz = []; const F = l.filter((q) => /-\d$/.test(q.qual) && O[q.qual][3] === 38); for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) if (F[i].qual === F[j].qual && Math.hypot(F[i].x - F[j].x, F[i].z - F[j].z) < 40) viz.push([F[i].qual, Math.round(F[i].x), Math.round(F[i].z)]);
  const K = Object.keys(O), bate = []; for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const a = O[K[i]], b = O[K[j]]; if (a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]) bate.push(K[i] + '×' + K[j]); }
  t.teleportar(300, 120); t.avancar(1); return { n: l.length, falta, viz, bate, total: W.letreiros.total(), chamadas: t.quemDesenha()['letreiros / letreiros'] };
});
conferir(!r.falta.length, 'todo prédio de cidade com tábua tem nome na textura', r.falta);
conferir(!r.bate.length, 'nenhum desenho da textura invade outro', r.bate);
conferir(!r.viz.length, 'duas lojas iguais a menos de 40 m não têm o mesmo nome', r.viz);
conferir(!r.chamadas || (r.chamadas[0] === 1 && r.total[1] < 900), `uma chamada para todo texto e arame: ${r.total[1]} de ${r.total[0]} retângulos no centro`, r);
conferir(!jogo.erros().length, 'sem erro na página', jogo.erros().slice(0, 4));
await jogo.fechar(); terminar('urbano');
