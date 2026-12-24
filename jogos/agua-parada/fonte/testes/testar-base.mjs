#!/usr/bin/env node
/**
 * O modo construção (66-base.js): levantar uma cabana só com o dedo, usar porta e escada, gravar e voltar igual.
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-base.mjs [--capturas <pasta>] [--cartucho <arquivo>]
 *
 * Tudo o que o jogador faria passa por toque de verdade (CDP): entrar, escolher a peça, girar, colocar, abrir a porta, andar,
 * subir a escada. O olhar é posto na mão (`olharPara`), para cada toque cair na célula que o teste quer.
 */
import { abrir, conferir, esperar, terminar } from './comum.mjs';

const PARTIDA = 'agua-parada.partida.v1', LOTE = 0, CX = 6, CZ = 6;          // a cabana ocupa as células 6 e 7
const jogo = await abrir({ prefs: { som: false } });
const { pg, pagina } = jogo;
const T = (nome, ...a) => pg(([n, aa]) => window.__aguaParada.teste[n](...aa), [nome, a]);
const de = (mod, nome, ...a) => pg(([m, n, aa]) => window.__PULSY_TEST__[m][n](...aa), [mod, nome, a]);
const vida = () => de('sobrevivencia', 'estado');
const andar = (s) => T('avancar', s);
const estado = () => de('base', 'estado');
/** As peças do terreno como texto: tudo o que tem de voltar igual depois de gravar. */
const pecas = () => pg((l) => window.__PULSY_TEST__.base.pecas(l).map((p) => [p.n, p.id, p.cx, p.cz, p.andar, p.giro, p.x, p.y, p.z, p.vida, JSON.stringify(p.dados)].join(' ')), LOTE);
const quantasPecas = async () => (await pecas()).length;

// ── dedo de verdade ──────────────────────────────────────────────────────────────────────
const cdp = await pagina.context().newCDPSession(pagina);
const dedo = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
const centro = (sel) => pg((s) => { const e = [...document.querySelectorAll(s)].find((x) => !x.hidden && x.getBoundingClientRect().width > 0 && getComputedStyle(x).visibility !== 'hidden'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, txt: e.textContent.trim(), rot: e.getAttribute('aria-label') }; }, sel);
async function tocar(sel) {
  const c = await centro(sel); if (!c) return false;
  await dedo('touchStart', c.x, c.y); await andar(0.07); await dedo('touchEnd'); await andar(0.07);
  return true;
}
const X = '#toque [data-acao="interagir"]';
async function caminhar(s, dx = 0, dy = -70) { // o dedo na metade esquerda, empurrando o manche
  await dedo('touchStart', 150, 270); await dedo('touchMove', 150 + dx, 270 + dy); await esperar(60); await andar(s); await dedo('touchEnd'); await andar(0.1);
  return T('posicao');
}
/** Entra na escada pelo lado e sobe até o andar de cima; carregado de tábua anda-se devagar, então conta a altura, não o tempo. */
async function subirEscada() {
  const x0 = px(CX), z0 = pz(CZ); await ir(x0 + 1.2, z0 + 3.5, -Math.PI / 2, 0.1); let p = await caminhar(0.6);
  await T('olharPara', 0, 0.1, 1); for (let i = 0; i < 40 && p[1] < NIVEL + 3.05; i++) p = await caminhar(0.1);       // sem parede em cima, um passo a mais é a queda do outro lado
  return p;
}
async function paraOPiso() { await T('olharPara', Math.PI / 2, 0.1, 1); let p = await T('posicao'); for (let i = 0; i < 30 && p[0] > px(CX) + 1.6; i++) p = await caminhar(0.1); return p; }
async function ir(x, z, yaw = 0, pitch = 0.1, cam = 1) { await pg(([a, b, c, d, e]) => { const t = window.__aguaParada.teste; t.teleportar(a, b); t.olharPara(c, d, e); t.avancar(0.35); }, [x, z, yaw, pitch, cam]); }
async function entrarNaObra() { if ((await estado()).ligado) return true; await tocar(X); return (await estado()).ligado; }

conferir(await jogo.comecar(), 'começa a partida');
await pg(() => { const a = window.__PULSY_TEST__.afogados; a.ambiente(false); a.limpar(); if (window.__PULSY_TEST__.bichos && window.__PULSY_TEST__.bichos.ambiente) window.__PULSY_TEST__.bichos.ambiente(false); });
await pg(() => { window.requestAnimationFrame = function () { return 0; }; }); await esperar(100);   // só `avancar` anda o jogo
await T('qualidade', 'media');
const programas = async () => (await pg(() => window.__aguaParada.info())).programas, prog0 = await programas();
const Q = (await de('base', 'lotes'))[LOTE], NIVEL = Q.y;
// o monte de material do terreno (69-recursos) pagaria a obra antes da mochila: aqui ele começa vazio
await de('base', 'semMonte', LOTE);
const px = (cx) => Q.x0 + cx * 2, pz = (cz) => Q.z0 + cz * 2;                 // canto da célula no mundo
const MEIO = [px(CX + 1), pz(CZ + 1)];

// ── entrar e sair ────────────────────────────────────────────────────────────────────────
console.log('\n[Entrar no modo construção]');
await de('inventario', 'esvaziar');
await ir(MEIO[0], pz(CZ + 2) + 2.2);
{
  const b = await centro(X);
  conferir(!b || !/construir/i.test(b.txt), 'sem martelo não se oferece construir', b);
  await de('inventario', 'dar', 'martelo', 1); await andar(0.2);
  const c = await centro(X);
  conferir(!!c && /construir/i.test(c.txt), 'com o martelo na mochila, dentro do terreno, aparece "Construir"', c);
  await pg(() => { const A = window.__PULSY_TEST__.afogados, p = window.__aguaParada.teste.posicao(); A.por('andarilho', p[0], p[2] + 5, 0, 'perseguindo'); }); await andar(0.3);
  const luta = await centro(X); conferir(!luta || !/construir/i.test(luta.txt), 'com Afogado em cima, a céu aberto, o botão some', luta);
  await pg(() => window.__PULSY_TEST__.afogados.limpar()); await andar(0.3); const calmo = await centro(X); conferir(!!calmo && /construir/i.test(calmo.txt), 'e volta quando o perigo passa', calmo);
  await ir(px(-12), pz(CZ)); const d = await centro(X);
  conferir(!d || !/construir/i.test(d.txt), 'fora do terreno, não', d);
  await ir(MEIO[0], pz(CZ + 2) + 2.2); await tocar(X);
  conferir((await estado()).ligado, 'o toque entra no modo');
  const B = await pg(() => [...document.querySelectorAll('#toque .botao')].filter((e) => { const r = e.getBoundingClientRect(); return !e.hidden && r.width > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none'; }).map((e) => { const r = e.getBoundingClientRect(); return { a: e.getAttribute('data-acao') || e.getAttribute('data-pulsy-button'), l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), f: parseFloat(getComputedStyle(e.querySelector('span') || e).fontSize) }; }));
  const nomes = B.map((b2) => b2.a), pequenos = B.filter((b2) => b2.r - b2.l < 44 || b2.b - b2.t < 44), fora = B.filter((b2) => b2.l < 0 || b2.t < 0 || b2.r > 828 || b2.b > 411), sobre = [];
  B.forEach((p, i) => B.slice(i + 1).forEach((q) => { if (p.l < q.r && q.l < p.r && p.t < q.b && q.t < p.b) sobre.push(p.a + '/' + q.a); }));
  conferir(['colocar', 'girar', 'ferramenta', 'peca-anterior', 'catalogo', 'peca-proxima', 'sair-obra'].every((n) => nomes.includes(n)) && !nomes.some((n) => /^(a|mirar|recarregar|pular|agachar|atalho-\d)$/.test(n)), 'na tela só os botões da obra: nada de atirar, mirar, pular ou agachar', nomes);
  conferir(!pequenos.length && !fora.length && !sobre.length, 'todos com 44 px ou mais, dentro da tela e sem se cobrir', { pequenos, fora, sobre });
  const lado = B.find((b2) => b2.a === 'colocar'); conferir(lado && lado.r - lado.l >= 76, 'Colocar tem 76 px', lado);
  const p0 = await T('posicao'); await jogo.botao('a', 30); await andar(0.3); await jogo.botao('b', 30); await andar(0.2);
  conferir(!(await estado()).ligado, 'o Ⓑ do controle sai', p0); await tocar(X);
  await tocar('#toque .ob-sair-obra'); conferir(!(await estado()).ligado && !(await pg(() => document.body.classList.contains('em-obra'))), 'o botão Sair volta ao jogo');
}

// ── catálogo ─────────────────────────────────────────────────────────────────────────────
console.log('\n[Catálogo]');
await entrarNaObra();
{
  await tocar('#toque .ob-catalogo');
  const abas = await pg(() => document.querySelectorAll('.ob-abas button').length), vistos = new Set(), cortes = [];
  for (let i = 0; i < abas; i++) {
    const a = await pg((k) => { const r = document.querySelectorAll('.ob-abas button')[k].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, i);
    await dedo('touchStart', a[0], a[1]); await dedo('touchEnd'); await andar(0.05);
    const c = await pg(() => { const g = document.querySelector('.ob-cat').getBoundingClientRect(); return [...document.querySelectorAll('.ob-carta')].map((e) => { const r = e.getBoundingClientRect(), t = e.querySelector('b').getBoundingClientRect(), u = e.querySelector('.c').getBoundingClientRect(); return { id: e.getAttribute('data-peca'), sem: e.classList.contains('sem'), w: r.width, h: r.height, f: parseFloat(getComputedStyle(e.querySelector('b')).fontSize), fora: r.right > g.right || r.bottom > g.bottom + 1 || t.top < r.top || u.bottom > r.bottom + 1 }; }); });
    c.forEach((e) => { vistos.add(e.id); if (e.fora || e.w < 44 || e.h < 44 || e.f < 12) cortes.push(e); });
  }
  const todas = await pg(() => window.__PULSY_TEST__.base.nomes());
  conferir(abas === 5 && todas.every((id) => vistos.has(id)), `os ${abas} grupos mostram as ${todas.length} peças`, todas.filter((id) => !vistos.has(id)));
  conferir(!cortes.length, 'cartas com 44 px ou mais, letra de 12 px ou mais e nada cortado', cortes.slice(0, 4));
  await jogo.capturar('catalogo.png'); await tocar('.ob-x'); conferir(!(await estado()).catalogo, 'o X fecha');
}
async function escolher(id) { // pelo catálogo, com o dedo
  if ((await estado()).peca === id) return true;
  await tocar('#toque .ob-catalogo');
  for (let i = 0; i < 5; i++) {
    if (await centro(`.ob-carta[data-peca="${id}"]`)) break;
    const a = await pg((k) => { const r = document.querySelectorAll('.ob-abas button')[k].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, i);
    await dedo('touchStart', a[0], a[1]); await dedo('touchEnd'); await andar(0.04);
  }
  await tocar(`.ob-carta[data-peca="${id}"]`);
  return (await estado()).peca === id;
}
/** Vira o rosto para o ponto (x, y, z), da altura dos olhos. */
async function mirar(x, y, z) {
  const p = await T('posicao'), dx = x - p[0], dz = z - p[2], olho = p[1] + 1.62;
  await T('olharPara', Math.atan2(-dx, -dz), Math.atan2(olho - y, Math.hypot(dx, dz)), 1); await andar(0.1);
  return estado();
}
/** Põe a peça escolhida no lugar mirado, com o dedo no Colocar, e diz se ficou a peça certa na célula certa. */
async function colocar(id, onde, quer) {
  if (!(await escolher(id))) return conferir(false, 'escolhe ' + id);
  let e = await mirar(...onde);
  for (let i = 0; i < 4 && quer && quer.giro !== undefined && e.alvo[3] !== quer.giro; i++) { await tocar('#toque .ob-girar'); await andar(0.05); e = await estado(); }
  const antes = await quantasPecas(); if (e.motivo) return { e, ok: false };
  await tocar('#toque .ob-colocar'); await andar(1.05);
  const L = await pecas(), u = L[L.length - 1] || '';
  return { e, u, ok: L.length === antes + 1 && u.split(' ')[1] === id };
}

// ── a cabana ─────────────────────────────────────────────────────────────────────────────
console.log('\n[Uma cabana com o dedo]');
const ruins = [];
{
  const s = await estado(); conferir(await escolher('fundacao-de-madeira'), 'o dedo escolhe no catálogo', s.peca);
  const e = await mirar(px(CX) + 1, NIVEL, pz(CZ + 1) + 1);
  conferir(e.motivo === 'material' && /falta material/i.test(await pg(() => document.querySelector('.ob-por').textContent)), 'sem material: o fantasma fica vermelho e diz por quê', e);
  await tocar('#toque .ob-colocar'); await andar(1.1); conferir((await quantasPecas()) === 0, 'e tocar em Colocar não põe nada');
  await pg(() => { const I = window.__PULSY_TEST__.inventario; I.dar('mochila-militar', 1); I.vestir('mochila-militar'); [['madeira', 30], ['prego', 170], ['sucata', 6], ['vidro', 1], ['chapa-de-metal', 6], ['parafuso', 16]].forEach((x) => I.dar(x[0], x[1])); }); await andar(0.3);
  { // o dedo treme na divisa de duas células: o fantasma não pisca
    const q = await T('posicao'), c = Math.atan2(-(px(CX + 1) - q[0]), -(pz(CZ + 1) + 1 - q[2])), v = await pg(([c2]) => { const t = window.__aguaParada.teste, L = []; for (let i = 0; i < 40; i++) { t.olharPara(c2 + (i % 2 ? 1 : -1) * 0.018, 0.4 + (i % 3) * 0.006, 1); t.avancar(1 / 30); L.push(window.__PULSY_TEST__.base.estado().alvo.join()); } return L.filter((x, i) => i && x !== L[i - 1]).length; }, [c]);
    conferir(v <= 1, 'com o dedo tremendo na divisa de duas células o fantasma não pisca', v);
  }
  const t0 = await de('base', 'conta', 'madeira'), p0 = await de('base', 'conta', 'prego');
  for (const [x, z] of [[0, 1], [1, 1], [0, 0], [1, 0]]) { const r = await colocar('fundacao-de-madeira', [px(CX + x) + 1, NIVEL, pz(CZ + z) + 1]); if (!r.ok) ruins.push(['fundacao', x, z, r]); }
  conferir((await quantasPecas()) === 4 && (await de('base', 'conta', 'madeira')) === t0 - 16 && (await de('base', 'conta', 'prego')) === p0 - 32, 'quatro fundações, cada uma pelo seu preço', { ruins, n: await quantasPecas(), t: [t0, await de('base', 'conta', 'madeira')] });
}
{
  // de dentro: em pé na coluna de lá, com as duas da escada livres à direita
  await ir(px(CX) + 1, pz(CZ + 1), 0); const alto = await T('posicao');
  conferir(Math.abs(alto[1] - NIVEL - 0.5) < 0.1, 'em cima da fundação, a 50 cm do chão', alto);
  await de('inventario', 'dar', 'madeira', 40); await entrarNaObra(); const Y = NIVEL + 0.5, x0 = px(CX), z0 = pz(CZ), x1 = x0 + 4, z1 = z0 + 4;
  const P = [['vao-de-madeira', x0 + 1, z1], ['parede-de-madeira', x0 + 3, z1], ['parede-de-madeira', x0, z0 + 3], ['janela-de-madeira', x0, z0 + 1], ['parede-de-metal', x0 + 1, z0], ['parede-de-madeira', x0 + 3, z0], ['parede-de-madeira', x1, z0 + 1], ['parede-de-madeira', x1, z0 + 3]];
  for (const [id, x, z] of P) { const r = await colocar(id, [x, Y, z]); const m = r.u ? r.u.split(' ') : []; if (!r.ok || Math.hypot(m[6] - x, m[8] - z) > 0.02) ruins.push([id, x - x0, z - z0, r]); }
  conferir(!ruins.length && (await quantasPecas()) === 12, 'as oito paredes, cada uma na aresta mirada', ruins);
  await de('inventario', 'dar', 'madeira', 30);
  { // a face de fora (frente, +Z) sai para o lado sem piso, mesmo erguida de dentro; Girar troca a direção e, na segunda volta, o avesso
    const giros = (await pecas()).slice(4).map((l) => l.split(' ')).map((m) => [Number(m[2]) - CX, Number(m[3]) - CZ, Number(m[5])].join());
    conferir(giros.every((g) => { const [a, b, q] = g.split(',').map(Number); return a < 0 || a > 1 || b < 0 || b > 1 ? [a < 0 && q === 3, a > 1 && q === 1, b < 0 && q === 2, b > 1 && q === 0].some(Boolean) : false; }), 'erguidas de dentro, as tábuas de fora ficam para fora', giros);
    await escolher('parede-de-madeira'); await mirar(x1 + 0.2, Y, z0 + 3); const g = [(await estado()).alvo[3]]; for (let i = 0; i < 4; i++) { await tocar('#toque .ob-girar'); await andar(0.05); g.push((await estado()).alvo[3]); }
    conferir(g[1] % 2 !== g[0] % 2 && g[2] === (g[0] + 2) % 4 && g[4] === g[0], 'Girar vira a parede e, no segundo toque, põe do avesso', g);
  }
  const r = await colocar('porta-de-madeira', [x0 + 1, Y + 1, z1]); conferir(r.ok, 'a porta entra no vão', r);
  const s = await colocar('escada-de-madeira', [x0 + 2.6, Y, z0 + 3], { giro: 2 }); conferir(s.ok, 'a escada, de duas células, girada pelo botão', s);
  for (const z of [3, 1]) { const q = await colocar('piso-de-madeira', [x0 + 1, Y + 3, z0 + z + (z === 3 ? 0.4 : -0.4)]); if (!q.ok) ruins.push(['piso', z, q]); }
  conferir(!ruins.length && (await quantasPecas()) === 16, 'e o andar de cima, olhando para o teto', ruins);
  await jogo.capturar('dentro.png');
}

// ── regras ───────────────────────────────────────────────────────────────────────────────
console.log('\n[Regras]');
{
  const imp = (...a) => de('base', 'impedimento', ...a);
  const m = {
    ocupada: await imp('fundacao-de-madeira', LOTE, CX, CZ, 0, 0), fora: await imp('fundacao-de-madeira', LOTE, -1, 3, 0, 0), apoio: await imp('piso-de-madeira', LOTE, CX + 4, CZ, 1, 0),
    vao: await imp('porta-de-madeira', LOTE, CX + 1, CZ + 1, 0, 2), altura: await imp('parede-de-madeira', LOTE, CX, CZ, 3, 0), troca: await imp('parede-de-metal', LOTE, CX, CZ + 1, 0, 1),
  };
  conferir(m.ocupada === 'ocupada' && m.fora === 'fora' && m.apoio === 'apoio' && m.vao === 'vao' && m.altura === 'altura' && m.troca === '', 'ocupada, fora do terreno, sem apoio, sem vão e alta demais são recusadas; melhorar a parede, não', m);
  await ir(px(CX) + 1, pz(CZ + 1) + 0.9); const j = await pg(([l]) => { const B = window.__PULSY_TEST__.base, p = window.__aguaParada.teste.posicao(); const L = B.lotes()[l]; return B.impedimento('bau', l, Math.floor((p[0] - L.x0) / 2), Math.floor((p[2] - L.z0) / 2), 0, 0); }, [LOTE]);
  conferir(j === 'jogador', 'nada se põe em cima de quem joga', j);
  await de('afogados', 'por', 'andarilho', px(CX + 5) + 1, pz(CZ) + 1, 0); const a = await imp('bau', LOTE, CX + 5, CZ, 0, 0), a2 = await imp('fundacao-de-madeira', LOTE, CX + 5, CZ, 0, 0); await de('afogados', 'limpar');
  conferir(a === 'afogado' && a2 === 'afogado', 'nem em cima de um Afogado', [a, a2]);
}

// ── viver nela ───────────────────────────────────────────────────────────────────────────
console.log('\n[Porta, paredes e escada]');
{
  await tocar('#toque .ob-sair-obra');
  const x0 = px(CX), z0 = pz(CZ), dentroDela = (p) => p[0] > x0 && p[0] < x0 + 4 && p[2] > z0 && p[2] < z0 + 4, furou = [];
  for (let i = 0; i < 12; i++) { await ir(x0 + 0.9, z0 + 2, i * Math.PI / 6); const p = await caminhar(1.6); if (!dentroDela(p)) furou.push([i * 30, p]); }
  conferir(!furou.length, 'de porta fechada, andando para os 12 lados, não se sai', furou);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; await ir(x0 + 2 + Math.sin(a) * 5, z0 + 2 + Math.cos(a) * 5, a); const p = await caminhar(1.6); if (dentroDela(p)) furou.push(['de fora', i * 30, p]); }
  conferir(!furou.length, 'nem se entra', furou);
  await ir(x0 + 1, z0 + 2.6, Math.PI, 0.1); const b = await centro(X); await tocar(X); await andar(0.6);
  conferir(b && /abrir/i.test(b.txt), 'diante da porta o botão é "Abrir"', b);
  const v0 = (await vida()).vida; let p = await caminhar(1.3); conferir(p[2] > z0 + 4.2 && Math.abs(p[1] - NIVEL) < 0.12, 'aberta, passa-se por ela e desce-se da fundação', p);
  const sv = await vida(); conferir(!sv.est.fratura && sv.vida > v0 - 1, 'sem se machucar no degrau', [v0, sv]);
  await jogo.capturar('porta.png'); await ir(x0 + 1, z0 + 5.2, 0); const f = await centro(X); p = await caminhar(1.3); conferir(f && /fechar/i.test(f.txt) && dentroDela(p) && Math.abs(p[1] - NIVEL - 0.5) < 0.12, 'e volta-se para dentro, com a porta oferecendo "Fechar"', { f, p });
  p = await subirEscada();
  conferir(p[1] > NIVEL + 2.9 && p[0] > x0 + 2, 'a escada leva ao andar de cima', p); await jogo.capturar('escada.png');
  p = await paraOPiso(); conferir(Math.abs(p[1] - NIVEL - 3.5) < 0.12 && p[0] < x0 + 2, 'e dali se pisa no piso', p);
  const c = await pg(([x, y, z]) => { const B = window.__PULSY_TEST__.base; return [B.coberto(x + 1, y + 1, z + 1), B.coberto(x + 3, y + 1, z + 1), B.terra(x + 1, z + 1), B.terra(x - 3, z - 3), B.terra(x - 60, z)]; }, [x0, NIVEL, z0]);
  conferir(c[0] && !c[1] && c[2] === 2 && c[3] === 1 && c[4] === 0, 'embaixo do piso é abrigo; no poço da escada, não; e o capim sabe onde plantar', c);
  const ti = await pg(([x, y, z]) => { const B = window.__PULSY_TEST__.base; return [B.tiro(x + 1, y + 2, z + 1, -1, 0), B.tiro(x + 1, y + 2, z + 3, -1, 0), B.dentro(x + 1, y + 1, z + 1)]; }, [x0, NIVEL, z0]);
  conferir(ti[0] > 5 && ti[1] < 1.1 && ti[2], 'atira-se pela janela, não pela parede; e a chuva não entra', ti);
  const ba = await pg(([x, y, z]) => { const B = window.__PULSY_TEST__.base, p = B.barrando(x + 3, z + 6, 0, -1, 4, y), q = B.barrando(x + 1, z + 5.4, 0, -1, 2, y + 0.5); return [p && p.id, q && q.id]; }, [x0, NIVEL, z0]);
  conferir(ba[0] === 'parede-de-madeira' || ba[0] === 'fundacao-de-madeira', '`barrando` acha a peça que está no caminho', ba);
}

// ── o resto da casa, dano, conserto e desmonte ───────────────────────────────────────────
console.log('\n[Telhado, conserto e desmonte]');
{
  await pg(([l, cx, cz]) => { const B = window.__PULSY_TEST__.base; for (let i = 0; i < 2; i++) { B.por('parede-de-madeira', l, cx + i, cz, 1, 0); B.por('parede-de-madeira', l, cx + i, cz + 1, 1, 2); B.por('parede-de-madeira', l, cx, cz + i, 1, 1); B.por('parede-de-madeira', l, cx + 1, cz + i, 1, 3); } [[0, 0, 0], [1, 0, 0], [1, 1, 2]].forEach((t) => B.por('telhado-de-madeira', l, cx + t[0], cz + t[1], 2, t[2])); }, [LOTE, CX, CZ]);
  const x0 = px(CX), z0 = pz(CZ);
  await pg(([x, z]) => { const t = window.__aguaParada.teste; t.teleportar(x, z); }, [x0 + 1, z0 + 1]); let p = await T('posicao');
  if (p[1] < NIVEL + 3) { await subirEscada(); p = await paraOPiso(); }
  await de('inventario', 'dar', 'madeira', 12); await entrarNaObra(); const r = await colocar('telhado-de-madeira', [x0 + 0.9, NIVEL + 6.6, z0 + 3]); conferir(r.ok && r.e.alvo[3] === 2, 'de dentro, o último telhado entra com o beiral para a parede de fora', { r, p });
  const cheio = await quantasPecas(); conferir(cheio === 28, 'a cabana de dois andares fica com 28 peças', cheio);
  // conserto
  const alvo = await pg((l) => { const p2 = window.__PULSY_TEST__.base.pecas(l).find((q) => q.andar === 1 && q.id === 'parede-de-madeira' && q.giro === 1); window.__PULSY_TEST__.base.ferir(p2, 90, p2.x, p2.z, 'teste'); return [p2.x, p2.y, p2.z, p2.vida, p2.n]; }, LOTE);
  await tocar('#toque .ob-ferramenta'); let e = await mirar(alvo[0], alvo[1] + 1.2, alvo[2]); const t0 = await de('base', 'conta', 'madeira');
  conferir(e.ferr === 'consertar' && e.foco > 0, 'Ferramenta passa a consertar e o retículo escolhe a peça', e);
  await tocar('#toque .ob-colocar'); await andar(1.05); const v = await pg(([l, n]) => window.__PULSY_TEST__.base.pecas(l).find((q) => q.n === n), [LOTE, e.foco]);
  conferir(v && v.vida === alvo[3] + 90 && (await de('base', 'conta', 'madeira')) === t0 - 1, 'consertar gasta uma tábua e a peça volta inteira', [v && v.vida, alvo, t0]);
  // desmonte com confirmação
  await tocar('#toque .ob-ferramenta'); await mirar(alvo[0], alvo[1] + 1.2, alvo[2]); await tocar('#toque .ob-colocar'); await andar(0.2); e = await estado();
  conferir(e.marcada > 0 && (await quantasPecas()) === cheio && /de novo/i.test(await pg(() => document.querySelector('.ob-por').textContent)), 'desmontar pede um segundo toque', e); await jogo.capturar('desmontar.png');
  await andar(2.1); await tocar('#toque .ob-colocar'); await andar(1.6); conferir((await quantasPecas()) === cheio, 'que vale só por 2 s');
  await tocar('#toque .ob-colocar'); await andar(1.7); const t1 = await de('base', 'conta', 'madeira');
  conferir((await quantasPecas()) === cheio - 1 && t1 === t0 - 1 + 2, 'confirmado, a peça sai e volta metade do material', [await quantasPecas(), t0, t1]);
  await pg(([l, cx, cz]) => { window.__PULSY_TEST__.base.por('parede-de-madeira', l, cx, cz + (window.__PULSY_TEST__.base.pecas(l).some((q) => q.andar === 1 && q.giro === 1 && q.cz === cz) ? 1 : 0), 1, 1); }, [LOTE, CX, CZ]);
  await tocar('#toque .ob-sair-obra');
}

// ── escada de mão e portão ───────────────────────────────────────────────────────────────
console.log('\n[Escada de mão e portão]');
{
  const a = 11, b = 11, x = px(a), z = pz(b);
  const postas = await pg(([l, a2, b2]) => { const B = window.__PULSY_TEST__.base, L = []; for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) L.push(B.por('fundacao-de-concreto', l, a2 + i, b2 + k, 0, 0)); L.push(B.por('portao-de-garagem', l, a2, b2 + 1, 0, 0) || 1); L.push(B.por('parede-de-tijolo', l, a2, b2, 0, 0), B.por('escada-de-mao', l, a2, b2, 0, 0), B.por('piso-de-metal', l, a2, b2 - 1, 1, 0)); return L.map((p) => (p ? p.id || p : null)); }, [LOTE, a, b]);
  await ir(x + 1, z + 1.1, 0); let c = await centro(X); await tocar(X); await andar(3); let p = await T('posicao');
  conferir(c && /subir/i.test(c.txt) && p[1] > NIVEL + 3.3 && p[2] < z, 'diante da escada de mão, "Subir" leva ao piso de cima', { postas, c, p });
  await T('olharPara', Math.PI, 0.3, 1); await andar(0.3); c = await centro(X); await tocar(X); await andar(3); p = await T('posicao');
  conferir(c && /descer/i.test(c.txt) && p[1] < NIVEL + 0.7, 'e "Descer" traz de volta', { c, p });
  await ir(x + 2, z + 0.9, Math.PI); p = await caminhar(1.2); const fechado = p[2]; c = await centro(X); await tocar(X); await andar(1.4); p = await caminhar(1.4);
  conferir(c && /abrir/i.test(c.txt) && fechado < z + 2 && p[2] > z + 2.3, 'o portão fechado barra; aberto, passa-se por baixo', { c, fechado, p });
  await T('olharPara', 0.2, 0.05, 3); await andar(0.3); await jogo.capturar('portao.png');
  await pg(([l, a2]) => { const B = window.__PULSY_TEST__.base; B.pecas(l).filter((q) => q.cx >= a2).slice().forEach((q) => B.tirar(q, 'troca')); }, [LOTE, a]); await andar(0.3);
}

// ── capim ────────────────────────────────────────────────────────────────────────────────
console.log('\n[Capim]');
{
  const tem = await pg(() => !!(window.__PULSY_TEST__.vegetacao && window.__PULSY_TEST__.vegetacao.em));
  if (tem) {
    const x = px(CX + 6), z = pz(CZ + 1), conta = () => pg(([a, b]) => window.__PULSY_TEST__.vegetacao.em(a, a + 4, b, b + 4), [x, z]);
    await ir(x - 2, z + 1, -Math.PI / 2); await andar(1.5); const antes = await conta();
    await pg(([l, a, b]) => { for (let i = 0; i < 4; i++) window.__PULSY_TEST__.base.por('fundacao-de-madeira', l, a + (i % 2), b + (i >> 1), 0, 0); }, [LOTE, CX + 6, CZ + 1]); await andar(1.5); const com = await conta();
    await pg(([l, a]) => { const B = window.__PULSY_TEST__.base; B.pecas(l).filter((p) => p.cx >= a).slice().forEach((p) => B.tirar(p, 'desmontada')); }, [LOTE, CX + 6]); await andar(1.5); const depois = await conta();
    conferir(antes > 0 && com === 0 && depois === antes, 'o capim some de baixo da peça e volta quando ela sai', { antes, com, depois });
  }
}

// ── gravar e voltar ──────────────────────────────────────────────────────────────────────
console.log('\n[Gravar e voltar]');
{
  const antes = await pecas(), s = await pg((k) => { const r = window.PulsyGame.saveSession(); return { r, b: JSON.parse(localStorage.getItem(k)).sistemas.base }; }, PARTIDA);
  conferir(s.r.exact === true && !!s.b, 'grava', s.r);
  await pagina.reload({ waitUntil: 'load' }); await jogo.estado(['porta', 'titulo', 'aguardando']);
  await pg(() => window.PulsyGame.resumeSession()); await jogo.telaCheia(true); await esperar(300); await jogo.estado(['aguardando', 'porta'], 8000);
  if ((await pg(() => window.__aguaParada.estado())) === 'porta') { await pagina.mouse.click(200, 200); await jogo.estado(['aguardando', 'titulo'], 8000); }
  await esperar(450); await jogo.botao('a'); await jogo.estado(['jogando'], 8000);
  await pg(() => { const a = window.__PULSY_TEST__.afogados; a.ambiente(false); a.limpar(); window.requestAnimationFrame = function () { return 0; }; }); await esperar(100); await andar(0.5);
  const depois = await pecas(); conferir(antes.length === 28 && depois.join('\n') === antes.join('\n'), 'fechar e abrir o jogo devolve as 28 peças, iguais', { a: antes.filter((x, i) => x !== depois[i]).slice(0, 3), d: depois.filter((x, i) => x !== antes[i]).slice(0, 3) });
  const x0 = px(CX), z0 = pz(CZ); await ir(x0 + 3, z0 + 6.5, 0); const p = await caminhar(1.6); conferir(p[2] > z0 + 4, 'e as paredes barram como antes', p);
  await T('olharPara', 0.5, 0, 3); await andar(1); await jogo.capturar('cabana.png');
}

// ── 400 peças ────────────────────────────────────────────────────────────────────────────
console.log('\n[Base cheia]');
{
  await ir(px(9), pz(14) + 1, 0.4, 0.1, 3); await T('qualidade', 'media');       // na rua entre as casas: o pior lugar
  const semBase = {}; for (const q of ['alta', 'media', 'baixa']) { await T('qualidade', q); await andar(0.3); semBase[q] = await T('varrer', q); }
  const n = await de('base', 'encher', LOTE, 400); await de('base', 'desenhar'); await andar(1.5);
  conferir(n === 400, 'cabem 400 peças', n); conferir((await de('base', 'impedimento', 'fundacao-de-madeira', LOTE, 0, 0, 0, 0)) === 'limite', 'e nem uma a mais');
  const teto = { alta: 12000, media: 8000, baixa: 5000 };
  for (const q of ['alta', 'media', 'baixa']) {
    await T('qualidade', q); await andar(0.4); const e = await estado(), v = await T('varrer', q), quem = await T('quemDesenha');
    const meus = Object.keys(quem).filter((k) => /^base/.test(k)).reduce((s, k) => s + quem[k][0], 0);
    conferir(e.triangulos <= teto[q] && e.triangulos > 1000 && meus <= 3, `${q}: ${e.triangulos} triângulos da base em ${meus} chamada(s); o quadro foi de ${semBase[q].desenhos}/${semBase[q].triangulos} para ${v.desenhos}/${v.triangulos}`, { e, quem });
  }
  await T('qualidade', 'media'); await andar(0.5); await jogo.capturar('base-400.png');
  const t = await pg((l) => {
    const B = window.__PULSY_TEST__.base, J = window.__aguaParada.teste, tp = [], tq = []; B.estado();
    for (let i = 0; i < 12; i++) { const p = B.pecas(l)[B.pecas(l).length - 1], c = [p.id, l, p.cx, p.cz, p.andar, p.giro]; let a = performance.now(); B.tirar(p); tq.push(performance.now() - a); J.avancar(0.1); a = performance.now(); if (!B.por(...c)) tp.push(999); tp.push(performance.now() - a); J.avancar(0.1); }
    J.avancar(1); const med = (L) => L.sort((x, y) => x - y)[L.length >> 1]; return { por: +med(tp).toFixed(1), porPior: +Math.max(...tp).toFixed(1), tirar: +med(tq).toFixed(1), passo: +B.estado().pior.toFixed(1), n: B.pecas(l).length };
  }, LOTE);
  conferir(t.n === 400 && t.por < 8 && t.passo < 30, `com 400 peças, pôr custa ${t.por} ms (pior ${t.porPior}), tirar ${t.tirar} ms e o pior passo de desenho ${t.passo} ms`, t);
  const s = await pg(([k, l]) => { const a = window.__PULSY_TEST__.base.pecas(l).map((p) => [p.n, p.id, p.cx, p.cz, p.andar, p.giro, p.y, p.vida].join()).join('|'); window.PulsyGame.saveSession(); const b = JSON.stringify(JSON.parse(localStorage.getItem(k)).sistemas.base).length; window.PulsyGame.resumeSession(); return { a, b, d: window.__PULSY_TEST__.base.pecas(l).map((p) => [p.n, p.id, p.cx, p.cz, p.andar, p.giro, p.y, p.vida].join()).join('|') }; }, [PARTIDA, LOTE]);
  conferir(s.b <= 4096 && s.a === s.d, `400 peças gravam em ${s.b} letras e voltam iguais`, s.b);
  // o apoio some: tudo o que estava em cima cai, e o jogo não engasga
  await jogo.estado(['aguardando'], 4000); await jogo.botao('a'); await jogo.estado(['jogando'], 4000);
  const c = await pg((l) => { const B = window.__PULSY_TEST__.base; const q = B.pecas(l).filter((p) => p.andar === 0 && /fundacao/.test(p.id)), a0 = performance.now(); q.forEach((p) => B.tirar(p, 'destruida')); return { n: B.pecas(l).length, ms: performance.now() - a0, f: q.length }; }, LOTE);
  await andar(1); conferir(c.n === 0, `sem fundação nenhuma peça fica no ar (${c.f} fundações em ${c.ms.toFixed(0)} ms)`, c);
}

// ── saves estranhos e partida nova ───────────────────────────────────────────────────────
console.log('\n[Saves estranhos]');
{
  await pg(([l]) => { const B = window.__PULSY_TEST__.base; B.por('fundacao-de-madeira', l, 3, 3, 0, 0); B.por('fundacao-de-concreto', l, 5, 3, 0, 0); B.por('parede-de-madeira', l, 3, 3, 0, 0); B.por('parede-de-madeira', l, 5, 3, 0, 0); }, [LOTE]);
  const r = await pg(([k, l]) => { window.PulsyGame.saveSession(); const s = JSON.parse(localStorage.getItem(k)); s.sistemas.base.t = s.sistemas.base.t.map((x) => (x === 'fundacao-de-concreto' ? 'peca-que-nao-existe' : x)); localStorage.setItem(k, JSON.stringify(s)); const ok = window.PulsyGame.resumeSession(); return { ok, L: window.__PULSY_TEST__.base.pecas(l).map((p) => p.id + p.cx) }; }, [PARTIDA, LOTE]);
  conferir(r.ok && r.L.join() === 'fundacao-de-madeira3,parede-de-madeira3', 'peça desconhecida é pulada, com o que se apoiava nela; o resto fica', r);
  const x = await pg(([k, l]) => { const s = JSON.parse(localStorage.getItem(k)); s.sistemas.base = { v: 1, s: 'x', t: ['fundacao-de-madeira', 7], l: { [window.__PULSY_TEST__.base.lotes()[l].id]: { p: 'zz!!@@', d: [[99, {}], null] }, outro: 5 } }; localStorage.setItem(k, JSON.stringify(s)); const ok = window.PulsyGame.resumeSession(); return { ok, n: window.__PULSY_TEST__.base.pecas(l).length }; }, [PARTIDA, LOTE]);
  conferir(x.ok && x.n === 0, 'e um save torto não quebra nada', x);
  await jogo.estado(['aguardando'], 4000); await jogo.botao('a'); await jogo.estado(['jogando'], 4000); await de('base', 'por', 'fundacao-de-madeira', LOTE, 3, 3, 0, 0);
  await pg(() => window.PulsyGame.newSession()); await jogo.estado(['titulo'], 4000); await esperar(450); await jogo.botao('a'); await jogo.estado(['jogando'], 4000);
  conferir((await quantasPecas()) === 0, 'partida nova começa sem nada construído');
}
{ const p = await programas(); conferir(p === prog0, 'construir não compila programa de vídeo no meio do jogo', [prog0, p]); }
conferir(!jogo.erros().length, 'sem erros no console', jogo.erros().slice(0, 5));
conferir(!(await jogo.violacoes()).length, 'nada bloqueado pela segurança do Console', await jogo.violacoes());
await jogo.fechar(); terminar('base');
