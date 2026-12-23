#!/usr/bin/env node
/**
 * Vida, fôlego, morte, HUD, telas, preferências e som (52, 72, 70, 80, 60 e 20).
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar-hud.mjs [--capturas <pasta>]
 *
 * O retículo é conferido com uma arma simulada por cima da real (`hud.simularArma`). O som é medido
 * com OfflineAudioContext (nível, duração, estouro): ninguém ouviu nada aqui.
 */
import { abrir, conferir, esperar, terminar } from './comum.mjs';

// Arma simulada por cima da real, para conferir o retículo com números escolhidos (o teste muda window.__arma).
const ARMA_FALSA = `window.__arma = { id: 'pistola', nome: 'Pistola', corpo: false, pente: 9, tamanho: 12, reserva: 24, recarregando: 0, dispersao: 7, mirando: false, sobreAlvo: false, carga: 0 };`;
const PARTIDA = 'agua-parada.partida.v1', PREFS = 'agua-parada.prefs.v1';
let jogo = await abrir({ ponte: ARMA_FALSA });
let pg = jogo.pg;
const T = (nome, ...a) => pg(([n, aa]) => window.__aguaParada.teste[n](...aa), [nome, a]);
const vida = () => pg(() => window.__PULSY_TEST__.sobrevivencia.estado());
const hud = () => pg(() => window.__PULSY_TEST__.hud.estado());
const texto = () => pg(() => document.getElementById('tela').textContent);
const foco = () => pg(() => { const f = document.querySelector('#tela li.foco'); return f ? f.textContent : ''; });
const calmo = () => pg(() => { const a = window.__PULSY_TEST__.afogados; if (a) { a.ambiente(false); a.limpar(); } });
const congelar = () => pg(() => { window.requestAnimationFrame = function () { return 0; }; }); // só `avancar` anda o jogo: contas exatas

conferir(await jogo.comecar(), 'começa a partida');
await calmo();
await congelar(); await esperar(100);
await pg(() => window.__PULSY_TEST__.sobrevivencia.sorte(1));   // sem sangrar por acaso: as contas são exatas

// ── vida e dano ─────────────────────────────────────────────────────────────────────────────
console.log('\n[Vida e fôlego]');
{
  await T('olharPara', 0, 0.1, 3);
  await T('avancar', 1);
  const r = await pg(() => {
    const S = window.__PULSY_TEST__.sobrevivencia, H = window.__PULSY_TEST__.hud, t = window.__aguaParada.teste, p = t.posicao();
    H.emitir('dano-jogador', 10, p[0] + 4, p[2], 'andarilho'); S.ferir(10, 'andarilho');   // como o Afogado faz: evento e ferir
    S.ferir(10, 'andarilho');                                                             // outro golpe no mesmo quadro
    const v = S.estado().vida; t.avancar(0.1);
    return { v, h: H.estado(), barra: document.querySelector('#barra-vida i').style.transform, arcos: [...document.querySelectorAll('#danos svg')].filter((s) => s.style.display === 'block').map((s) => s.style.transform), golpe: getComputedStyle(document.getElementById('golpe')).animationName };
  });
  conferir(r.v === 90, 'o golpe tira 10 uma vez só (evento + ferir não contam em dobro; o segundo golpe do quadro não vale)', r.v);
  conferir(r.barra === 'scaleX(0.9)' || r.barra === 'scaleX(0.91)', 'a barra de vida acompanha', r.barra);
  conferir(r.h.danos.filter((d) => d === 90).length === 1 && r.arcos.length === 1 && r.arcos[0] === 'rotate(90deg)' && /^golpe-/.test(r.golpe), 'o arco aponta para a direita (leste, olhando para o norte) e a borda pisca', r);
  await T('olharPara', Math.PI / 2, 0.1, 3); await T('avancar', 0.04);
  const g = await pg(() => [...document.querySelectorAll('#danos svg')].filter((s) => s.style.display === 'block').map((s) => s.style.transform));
  conferir(/rotate\(-?180deg\)/.test(g[0] || ''), 'e gira com a câmera: virado para o oeste, o golpe veio de trás', g);
  await T('avancar', 1.2);
  conferir((await hud()).danos.every((d) => d === null), 'o arco some em menos de 1 s');
  await pg(() => window.__PULSY_TEST__.sobrevivencia.definir(20)); await T('avancar', 0.3);
  const mal = await pg(() => ({ c: document.getElementById('barra-vida').className, n: document.querySelector('#barra-vida b').textContent, v: document.getElementById('vinheta').className, a: document.getElementById('aviso').textContent }));
  conferir(/critica/.test(mal.c) && /^2[01]$/.test(mal.n) && mal.v === 'visivel' && /saia daí/.test(mal.a), 'vida baixa: número, barra crítica, vinheta e aviso', mal);
  const cura = await pg(() => { const S = window.__PULSY_TEST__.sobrevivencia, r = []; for (const [f, s] of [[40, 80], [60, 60], [90, 90]]) { S.definir(20); S.barras(f, s); S.passar(60, false, false); r.push(Math.round((S.estado().vida - 20) * 10) / 10); } S.definir(24); return r; });
  conferir(cura[0] === 0 && cura[1] === 1 && cura[2] === 3, 'a vida só volta com fome e sede acima da metade: 1 por minuto, 3 bem alimentado', cura);
  await T('avancar', 14);

  await pg(() => { window.__PULSY_TEST__.sobrevivencia.definir(100, 100); window.PulsyGame.onAxis(0, -1); window.PulsyGame.onButton('b', true); });
  await T('avancar', 3);
  const f1 = await vida();
  await T('avancar', 9);
  const f2 = await vida();
  await pg(() => { window.PulsyGame.onButton('b', false); window.PulsyGame.onAxis(0, 0); });
  conferir(f1.folego < 80 && f1.folego > 60 && f1.correndo, 'correr gasta ~10 de fôlego por segundo', f1);
  conferir(f2.cansado || f2.folego < 25, 'sem fôlego fica cansado (podeCorrer = false)', f2);
  await pg(() => window.__PULSY_TEST__.sobrevivencia.definir(100, 0));
  const g0 = await pg(() => window.__PULSY_TEST__.sobrevivencia.gastar(8));
  await T('avancar', 4);
  const f3 = await vida();
  conferir(g0 === false && f3.folego > 25 && !f3.cansado, 'fôlego zerado recusa o gasto; parado, volta', { g0, f3 });
  const g1 = await pg(() => { const S = window.__PULSY_TEST__.sobrevivencia; S.definir(100, 50); const ok = S.gastar(8); return { ok, f: S.estado().folego }; });
  conferir(g1.ok === true && g1.f === 42, 'gastarFolego(8) paga o pulo', g1);
}

// ── HUD: retículo, barulho, bússola, avisos ─────────────────────────────────────────────────
console.log('\n[HUD]');
{
  await pg(() => window.__PULSY_TEST__.sobrevivencia.definir(100, 100));
  {
    await pg(() => window.__PULSY_TEST__.hud.simularArma(window.__arma));
    const abre = async (graus) => { await pg((g) => { window.__arma.dispersao = g; }, graus); await T('avancar', 0.6); return (await pg(() => window.__PULSY_TEST__.hud.arma())).abre; };
    const fechado = await abre(1.2), aberto = await abre(10);
    conferir(aberto > fechado + 15 && fechado >= 4, 'o retículo abre com a dispersão', { fechado, aberto });
    await pg(() => { window.__arma.sobreAlvo = true; window.__arma.recarregando = 0.5; }); await T('avancar', 0.3);
    const m = await pg(() => ({ m: document.getElementById('mira').className, anel: document.querySelector('.botao.rec .anel circle').style.strokeDashoffset }));
    conferir(/sobre/.test(m.m) && Number(m.anel) > 60 && Number(m.anel) < 90, 'sobre um alvo o retículo engrossa; o anel do Recarregar enche', m);
    await pg(() => { Object.assign(window.__arma, { sobreAlvo: false, recarregando: 0, pente: 0 }); }); await T('avancar', 0.1);
    conferir(/Recarregue/.test((await hud()).aviso) || (await hud()).fila > 0, 'pente vazio avisa "Recarregue"', await hud());
    await pg(() => { Object.assign(window.__arma, { pente: 9, corpo: true }); }); await T('avancar', 0.3);
    conferir(await pg(() => getComputedStyle(document.querySelector('#mira .traco')).display) === 'none', 'corpo a corpo: só o ponto');
    await pg(() => window.__PULSY_TEST__.hud.simularArma(null));
  }
  const b = await pg(() => { const H = window.__PULSY_TEST__.hud, t = window.__aguaParada.teste, p = t.posicao(), n = () => document.querySelectorAll('#barulho .on').length; const r = [];
    H.emitir('barulho', p[0] + 40, p[2], 90, 'longe'); t.avancar(0.04); r.push(n());
    H.emitir('barulho', p[0], p[2], 7, 'passo'); t.avancar(0.04); r.push(n());
    H.emitir('barulho', p[0], p[2], 90, 'tiro'); t.avancar(0.04); r.push(n()); t.avancar(3); r.push(n()); return r; });
  conferir(JSON.stringify(b) === '[0,1,5,0]', 'o medidor de barulho só conta o do jogador, sobe até 5 degraus e desce', b);
  await T('avancar', 9);
  const rumo = [];
  for (const y of [0, -Math.PI / 2, Math.PI]) { await T('olharPara', y, 0.1, 3); await T('avancar', 0.3); rumo.push(await pg(() => { const c = document.getElementById('bussola').getBoundingClientRect(), m = c.left + c.width / 2; let melhor = null, d = 1e9; for (const s of document.querySelectorAll('#fita span')) { if (!s.textContent) continue; const r = s.getBoundingClientRect(), k = Math.abs(r.left + r.width / 2 - m); if (k < d) { d = k; melhor = s.textContent; } } return melhor; })); }
  conferir(rumo.join() === 'N,L,S', 'a bússola aponta N, L e S', rumo);
  await T('olharPara', 0, 0.1, 3);
  const obj = await pg(() => { const t = window.__aguaParada.teste; window.__PULSY_TEST__.hud.objetivo('Ache a chave', t.posicao()[0], t.posicao()[2] - 100); t.avancar(0.3); const m = document.getElementById('marca-objetivo'), r = m.getBoundingClientRect(), c = document.getElementById('bussola').getBoundingClientRect(); return { t: document.getElementById('objetivo-texto').textContent, v: document.getElementById('objetivo').className, meio: Math.abs(r.left + r.width / 2 - c.left - c.width / 2) }; });
  conferir(/^Ache a chave · 100 m$/.test(obj.t) && obj.v === 'visivel' && obj.meio < 3, 'o objetivo aparece com a distância e a marca no norte da bússola', obj);
  const fila = await pg(() => { const H = window.__PULSY_TEST__.hud, t = window.__aguaParada.teste, r = []; H.aviso('um', 1); H.aviso('dois', 1); H.aviso('dois', 1); t.avancar(0.1); r.push(H.estado().aviso); t.avancar(1.1); r.push(H.estado().aviso); t.avancar(1.2); r.push(H.estado().aviso); return r; });
  conferir(fila.join() === 'um,dois,', 'avisos saem um por vez, sem repetir', fila);
  const mexe = await pg(() => { let n = 0; const o = new MutationObserver((l) => { n += l.length; }); o.observe(document.getElementById('hud'), { subtree: true, childList: true, characterData: true, attributes: true }); const t = window.__aguaParada.teste; t.avancar(3); return new Promise((r) => setTimeout(() => { t.avancar(3); setTimeout(() => { o.disconnect(); r(n); }, 0); }, 0)); });
  conferir(mexe < 40, `parado por 6 s (180 quadros) o HUD quase não toca na página (${mexe} mudanças)`, mexe);
}

// ── tamanhos de tela: nada sobreposto, nada fora, texto de 12 px ou mais ────────────────────
console.log('\n[Tamanhos de tela]');
const medirHud = () => pg(() => {
  const H = window.__PULSY_TEST__.hud, t = window.__aguaParada.teste, p = t.posicao();
  H.aviso('Você está mal: saia daí agora', 9); H.regiao(2); H.objetivo('Siga até a Vila do Entroncamento', p[0] + 500, p[2]); H.emitir('barulho', p[0], p[2], 90, 'tiro');
  const S = window.__PULSY_TEST__.sobrevivencia, I = window.__PULSY_TEST__.inventario;
  S.definir(20, 20); S.barras(20, 20); S.ligar('sangramento'); S.ligar('enjoo'); S.ligar('fratura'); ['atadura', 'silenciador-improvisado', 'kit-de-reparo-de-arma', 'agua-limpa'].forEach((x) => { I.remover(x, I.conta(x)); I.dar(x, 1); }); t.avancar(0.5);
  document.querySelectorAll('#aviso,#objetivo,#regiao-placa,#pegos div').forEach((e) => { e.style.transition = 'none'; });
  const c = [];
  for (const s of ['#barra-vida', '#barra-folego', '#barra-sede', '#barra-fome', '#estados span', '#pegos div', '.t-enfaixar', '#bussola', '#relogio', '#objetivo', '#aviso', '#regiao-placa', '#barulho', '#mira .ponto-mira', '#toque .botao', '#toque .t-atalho', '#toque .t-municao']) for (const e of document.querySelectorAll(s)) {
    const r = e.getBoundingClientRect(); if (r.width > 0 && getComputedStyle(e).display !== 'none') c.push({ n: e.id || e.className, x1: r.left, y1: r.top, x2: r.right, y2: r.bottom });
  }
  const ruins = [], fora = c.filter((a) => a.x1 < 0 || a.y1 < 0 || a.x2 > innerWidth + 0.5 || a.y2 > innerHeight + 0.5).map((a) => a.n);
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) { const a = c[i], b = c[j]; if (a.x1 < b.x2 - 0.5 && b.x1 < a.x2 - 0.5 && a.y1 < b.y2 - 0.5 && b.y1 < a.y2 - 0.5) ruins.push(a.n + ' × ' + b.n); }
  return { ruins, fora };
});
// Texto pequeno, cortado ou fora da tela em qualquer camada visível.
const medirTexto = (raiz) => pg((sel) => {
  const pequenos = [], fora = [], w = document.createTreeWalker(document.querySelector(sel), NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const s = w.currentNode.textContent.trim(), e = w.currentNode.parentElement; if (!s || e.closest('svg') || getComputedStyle(e).visibility === 'hidden' || getComputedStyle(e).display === 'none') continue;
    const r = document.createRange(); r.selectNodeContents(w.currentNode); const c = r.getBoundingClientRect(); if (!c.width) continue;
    if (parseFloat(getComputedStyle(e).fontSize) < 12) pequenos.push(s);
    if (!e.closest('#fita') && (c.left < 0 || c.right > innerWidth + 1 || c.top < 0 || c.bottom > innerHeight + 1)) fora.push(s);
  }
  const caixa = document.querySelector(sel + ' .caixa'), miolo = document.querySelector(sel + ' .miolo');
  return { pequenos, fora, rola: caixa ? Math.max(caixa.scrollHeight - caixa.clientHeight, miolo ? miolo.scrollHeight - miolo.clientHeight : 0) : 0,
    baixos: [...document.querySelectorAll(sel + ' li, ' + sel + ' button')].filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map((b) => b.textContent) };
}, raiz);
const limpoTexto = (m) => !m.pequenos.length && !m.fora.length && m.rola <= 1 && !m.baixos.length;
for (const [l, a] of [[828, 411], [740, 360], [915, 412], [1280, 720]]) {
  await jogo.pagina.setViewportSize({ width: l, height: a }); await esperar(200);
  const h = await medirHud(), t = await medirTexto('#hud');
  conferir(!h.ruins.length && !h.fora.length && !t.pequenos.length && !t.fora.length, `${l}×${a}: HUD e botões sem sobreposição, inteiros e legíveis`, { ...h, ...t });
  await jogo.capturar(`hud-${l}x${a}.png`);
  await jogo.botao('start'); await jogo.estado(['pausa'], 3000);
  const telas = { pausa: await medirTexto('#tela') };
  await jogo.capturar(`pausa-${l}x${a}.png`);
  await jogo.botao('down'); await jogo.botao('a'); telas.controles = await medirTexto('#tela'); await jogo.capturar(`opcoes-${l}x${a}.png`);
  await jogo.botao('r'); telas.imagem = await medirTexto('#tela');
  await jogo.botao('b'); await jogo.botao('down'); await jogo.botao('a');
  for (const n of [1, 2, 3]) { telas['ajuda' + n] = await medirTexto('#tela'); await jogo.botao('right'); }
  await jogo.botao('b'); await jogo.botao('b'); await jogo.estado(['jogando'], 3000);
  const ruins = Object.entries(telas).filter(([, m]) => !limpoTexto(m));
  conferir(!ruins.length, `${l}×${a}: pausa, opções e ajuda cabem sem rolar, com alvos de 44 px`, ruins);
}
await jogo.pagina.setViewportSize({ width: 828, height: 411 }); await esperar(150);
await pg(() => { const S = window.__PULSY_TEST__.sobrevivencia; S.sarar(); S.barras(90, 90); });

// ── opções e preferências, só pelo controle e pelo toque ────────────────────────────────────
console.log('\n[Opções]');
{
  await jogo.botao('start'); await jogo.estado(['pausa'], 3000);
  conferir(/Continuar/.test(await foco()), 'a pausa abre com o foco em Continuar');
  await jogo.botao('up'); conferir(/Menu/.test(await foco()), '↑ dá a volta na lista');
  await jogo.botao('a'); conferir(/toque de novo/.test(await foco()) && await jogo.estado(['pausa'], 500) === 'pausa', '"Menu" pede confirmação');
  await jogo.botao('up'); conferir(/Recomeçar/.test(await foco()), 'mudar de item cancela a confirmação');
  await jogo.botao('up'); await jogo.botao('up'); await jogo.botao('a');
  conferir(/Opções/i.test(await texto()) && /^Sensibilidade/.test(await foco()), 'Opções abre em Controles');
  await jogo.botao('right'); await jogo.botao('right');
  await jogo.botao('down'); await jogo.botao('down'); await jogo.botao('a');
  let p = await T('prefs');
  conferir(p.sens === 7 && p.inverterY === true, '→ sobe a sensibilidade e A inverte o Y', p);
  await pg(() => window.PulsyGame.onButton('up', true)); await esperar(1000); await pg(() => window.PulsyGame.onButton('up', false));
  const repetiu = await foco();
  conferir(!/Inverter/.test(repetiu), 'direção segurada repete');
  await jogo.botao('r');
  conferir(/Câmera/.test(await foco()), 'R troca de aba');
  const li = (nome) => pg((n) => [...document.querySelectorAll('#tela li')].findIndex((x) => x.textContent.includes(n)), nome);
  await jogo.pagina.click(`#tela li[data-i="${await li('Qualidade')}"]`);
  const vol = await jogo.pagina.locator(`#tela li[data-i="${await li('Volume')}"]`).boundingBox();
  await jogo.pagina.mouse.click(vol.x + vol.width * 0.62, vol.y + 20);
  await jogo.pagina.click(`#tela li[data-i="${await li('Medidor')}"]`);
  p = await T('prefs');
  conferir(p.qualidade === 'baixa' && p.vol >= 1 && p.vol <= 5 && p.medidor === true, 'pelo toque: qualidade, volume na escala e medidor', p);
    const dif = await li('Dificuldade');
  await jogo.pagina.click(`#tela li[data-i="${dif}"]`);
  const antes = (await vida()).dificuldade;
  await jogo.pagina.click(`#tela li[data-i="${dif}"]`); await esperar(80);
  conferir(antes === 'normal' && (await vida()).dificuldade === 'leve', 'baixar a dificuldade pede dois toques', { antes, depois: (await vida()).dificuldade });
  await jogo.pagina.click(`#tela li[data-i="${dif}"]`); await jogo.pagina.click(`#tela li[data-i="${dif}"]`);
  conferir((await vida()).dificuldade === 'leve', 'e em "leve" não muda mais');
  await jogo.pagina.click('#tela .bt-voltar');
  await jogo.botao('b'); await jogo.estado(['jogando'], 3000);
  const med = await pg(() => { const e = document.getElementById('medidor'); return getComputedStyle(e).display === 'block' ? e.textContent : ''; });
  conferir(/qps/.test(med) && /-?\d+, -?\d+/.test(med), 'o medidor mostra qps e as coordenadas', med);
  const salvas = await pg((k) => JSON.parse(localStorage.getItem(k)), PREFS);
  conferir(salvas.sens === 7 && salvas.inverterY && salvas.qualidade === 'baixa' && salvas.medidor, 'as preferências ficam gravadas', salvas);
  const d = await pg(() => { const S = window.__PULSY_TEST__.sobrevivencia; S.definir(100); window.__aguaParada.teste.avancar(1); S.ferir(10, 'andarilho'); return S.estado().vida; });
  conferir(Math.abs(d - 94) < 0.1, 'em "leve" o dano é 0,6 do normal', d);
}

// ── morte e retorno ─────────────────────────────────────────────────────────────────────────
console.log('\n[Morte]');
{
  await T('teleportar', -300, -700);
  await T('relogio', 3, 15);
  await T('avancar', 0.6); // passa a folga entre golpes (0,45 s) do teste anterior
  const r = await pg((k) => {
    window.__PULSY_TEST__.sobrevivencia.ferir(400, 'andarilho', 0, 0); window.__aguaParada.teste.avancar(0.1);
    window.PulsyGame.onButton('a', true); window.PulsyGame.onButton('a', false); window.PulsyGame.onButton('start', true); window.PulsyGame.onButton('start', false);
    return { e: window.__aguaParada.estado(), s: JSON.parse(localStorage.getItem(k)), t: document.getElementById('tela').textContent, som: window.__PULSY_TEST__.som.estado() };
  }, PARTIDA);
  conferir(r.e === 'morte', 'a morte abre a tela e ignora os botões na hora', r.e);
  conferir(/Você afundou/.test(r.t) && /Pego por um andarilho/.test(r.t) && /acorda no dia 4/.test(r.t), 'mostra a causa, os dias e onde acorda', r.t);
  conferir(r.s.relogio.dia === 4 && r.s.relogio.hora === 16.5 && r.s.acordar === true && r.s.sistemas.sobrevivencia.v === 60 && r.s.sistemas.jogador.p[0] === -760, 'o save é gravado no instante da morte, já acordando no dia seguinte', r.s);
  conferir(r.som.submerso === true, 'o som afunda junto', r.som);
  await esperar(250); await jogo.botao('a', 40);
  conferir(await jogo.estado(['morte'], 300) === 'morte', 'antes de 500 ms o A ainda não vale');
  await esperar(2300);
  const m = await medirTexto('#tela');
  conferir(limpoTexto(m), 'a tela da morte cabe, com texto legível', m);
  await jogo.capturar('morte.png');
  await jogo.botao('b'); conferir(await jogo.estado(['morte'], 300) === 'morte', 'o B não faz nada');
  await jogo.pagina.click('#tela li[data-i="0"]');
  conferir(await jogo.estado(['aguardando'], 4000) === 'aguardando', '"Acordar" volta pausado, em "Toque para seguir"');
  const v = await vida(), pos = await T('posicao'), livre = await T('chaoLivre', pos[0], pos[2]);
  conferir(v.vida === 60 && v.folego === 100 && !v.morto && v.nasceu === 4 && (await T('relogio')).dia === 4, 'acorda com vida 60 e fôlego 100, no dia seguinte', v);
  conferir(Math.hypot(pos[0] + 760, pos[2] - 700) < 17 && Math.hypot(livre[0] - pos[0], livre[1] - pos[2]) < 0.01, 'junto ao comboio, em chão livre', { pos, livre });
  conferir((await T('prefs')).diasMax >= 3, 'o recorde de dias fica nas preferências');
  await jogo.capturar('acordou.png');
  // fechar o jogo na tela da morte não desfaz a morte
  await jogo.botao('a'); await jogo.estado(['jogando'], 3000); await T('teleportar', 300, 120);
  await pg(() => { window.__PULSY_TEST__.sobrevivencia.ferir(900, 'queda'); window.__aguaParada.teste.avancar(0.1); });
  const sai = await pg(() => window.PulsyGame.saveSession());
  conferir(sai.exact === false && /^Dia 5 · Rodovia$/.test(sai.summary), 'salvar e sair morto: ponto seguro, no dia seguinte', sai);
  await jogo.pagina.reload({ waitUntil: 'load' });
  await pg(() => window.PulsyGame.resumeSession());
  await jogo.pagina.setViewportSize({ width: 420, height: 370 });
  conferir(await jogo.entrar(['aguardando']) === 'aguardando', 'reabrir e continuar');
  const w = await vida(), q = await T('posicao');
  conferir(w.vida === 60 && w.nasceu === 5 && Math.hypot(q[0] + 760, q[2] - 700) < 17, 'continua acordado junto ao comboio, com vida 60', { w, q });
  // queda: um save com o jogador a 8 m do chão
  const alto = await pg((k) => { window.PulsyGame.saveSession(); const s = JSON.parse(localStorage.getItem(k)); s.sistemas.jogador.p[1] += 8; s.sistemas.sobrevivencia.v = 100; localStorage.setItem(k, JSON.stringify(s)); return window.PulsyGame.resumeSession(); }, PARTIDA);
  await jogo.botao('a'); await jogo.estado(['jogando'], 3000); await calmo(); await T('avancar', 2);
  const cai = await vida();
  conferir(alto && cai.vida < 80 && cai.vida > 40, 'cair de 8 m machuca (8 por metro acima de 3)', cai.vida);
}

// ── som ─────────────────────────────────────────────────────────────────────────────────────
console.log('\n[Som]');
{
  const nomes = await pg(() => window.__PULSY_TEST__.som.nomes());
  const pedidos = ['tiro-pistola', 'tiro-escopeta', 'tiro-fuzil', 'vazio', 'recarregar', 'golpe-ar', 'golpe-carne', 'golpe-metal', 'impacto-terra', 'impacto-madeira', 'impacto-metal', 'afogado-gemido', 'afogado-alerta', 'afogado-ataque', 'afogado-queda', 'porta', 'dano', 'morte', 'coracao'];
  conferir(pedidos.every((n) => nomes.includes(n)), `os ${pedidos.length} sons pedidos existem (${nomes.length} no total)`, pedidos.filter((n) => !nomes.includes(n)));
  const medidas = [];
  for (const n of nomes) medidas.push(await pg((x) => window.__PULSY_TEST__.som.medir(x, x === 'morte' ? 4 : 2.6), n));
  console.log(medidas.map((m) => `    ${m.nome.padEnd(16)} pico ${m.pico.toFixed(3)}  rms ${m.rms.toFixed(4)}  ${m.dur.toFixed(2)} s`).join('\n'));
  conferir(medidas.every((m) => !m.nan && m.pico > 0.015 && m.pico < 0.95 && m.dur > 0.02), 'todos soam, sem NaN e sem estourar', medidas.filter((m) => m.nan || m.pico <= 0.015 || m.pico >= 0.95));
  conferir(medidas.every((m) => m.dur < 3.4), 'nenhum fica pendurado', medidas.filter((m) => m.dur >= 3.4));
  const de = (n) => medidas.find((m) => m.nome === n).pico;
  conferir(de('tiro-escopeta') > de('golpe-carne') && de('golpe-carne') > de('passo') && de('tiro-pistola') > de('afogado-gemido') && de('menu') > 0.03 && de('menu') < de('confirmar'), 'o tiro é mais forte que o golpe, e o golpe mais que o passo; o menu é discreto mas se ouve');
  const amb = await pg(() => window.__PULSY_TEST__.som.medir('ambiente', 12)), per = await pg(() => window.__PULSY_TEST__.som.medir('perseguicao', 12)), tum = await pg(() => window.__PULSY_TEST__.som.medir('tumulto', 3));
  console.log(`    ambiente rms ${amb.rms} pico ${amb.pico} · perseguição rms ${per.rms} pico ${per.pico} · tumulto pico ${tum.pico}`);
  conferir(!amb.nan && amb.rms > 0.003 && amb.rms < 0.06 && amb.pico < 0.35, 'o ambiente é contínuo e baixo', amb);
  conferir(per.rms > amb.rms * 1.15 && per.pico < 0.6, 'a perseguição cresce sobre o ambiente', { amb, per });
  conferir(!tum.nan && tum.pico < 1, '16 sons fortes juntos não passam de 1', tum);

  await pg(() => window.__PULSY_TEST__.sobrevivencia.definir(100)); await esperar(300);
  const lados = await pg(() => { const s = window.__PULSY_TEST__.som, p = window.__aguaParada.teste.posicao(); return { ctx: s.estado().ctx, perto: s.tocar('afogado-gemido', 1, p[0] + 3, p[2]), repetido: s.tocar('afogado-gemido', 1, p[0] + 3, p[2]), longe: s.tocar('afogado-alerta', 1, p[0] + 400, p[2]), nada: s.tocar('nao-existe', 1) }; });
  conferir(lados.ctx === 'running' && lados.perto === true && lados.repetido === false && lados.longe === false && lados.nada === false, 'com posição: perto toca, repetido no mesmo instante e longe demais não', lados);
  let maxV = 0;
  for (let i = 0; i < 5; i++) { maxV = Math.max(maxV, await pg(() => { const s = window.__PULSY_TEST__.som; for (const n of s.nomes()) s.tocar(n, 0.05); return s.vozes(); })); await esperar(70); }
  conferir(maxV > 8 && maxV <= 18, 'há um teto de vozes ao mesmo tempo', maxV);
  await pg(() => window.PulsyGame.onPause(true)); await esperar(300);
  const parado = await pg(() => window.__PULSY_TEST__.som.estado());
  conferir(parado.ctx === 'suspended' && !parado.relogio, 'a pausa suspende o áudio', parado);
  await pg(() => window.PulsyGame.onPause(false)); await esperar(200);
  conferir((await pg(() => window.__PULSY_TEST__.som.estado())).ctx === 'suspended', 'e ele só volta quando o jogador segue');
  await jogo.pagina.mouse.click(420, 300); await esperar(400);
  conferir((await pg(() => window.__PULSY_TEST__.som.estado())).ctx === 'running', 'seguindo, volta');
  const tenso = await pg(() => { const a = window.__PULSY_TEST__.afogados, t = window.__aguaParada.teste, p = t.posicao(); a.surgir('andarilho', 3, p[0], p[2] - 8); t.avancar(1.5); const v = window.__PULSY_TEST__.som.estado().alvo; a.limpar(); return v; });
  conferir(tenso > 0.4, 'Afogado por perto aperta a música', tenso);
}

const erros = jogo.erros(), viol = await jogo.violacoes();
conferir(!erros.length && !viol.length, 'nenhum erro no console nem violação da CSP', { erros, viol });
await jogo.fechar();

// ── preferências lidas de um save estranho ──────────────────────────────────────────────────
console.log('\n[Preferências estranhas]');
jogo = await abrir({ prefs: { sens: 'x', vol: null, qualidade: 'ultra', camera: 1, mao: 7, dificuldade: 'dura', diasMax: 9, som: false } });
pg = jogo.pg;
await jogo.entrar();
const pr = await T('prefs');
conferir(pr.sens === 5 && pr.vol === 8 && pr.qualidade === 'auto' && pr.camera === 1 && pr.mao === 'direita' && pr.dificuldade === 'dura' && pr.diasMax === 9 && pr.som === false, 'valor inválido vira o padrão; o que é válido fica', pr);
await esperar(450);
await jogo.capturar('titulo.png');
await jogo.fechar();
terminar('testar-hud');
