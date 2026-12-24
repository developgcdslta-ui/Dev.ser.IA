#!/usr/bin/env node
/**
 * História (78): os capítulos 1 a 5 do começo ao fim, mexendo em cada coisa pelo botão de interagir, mais rádio, trancas, saves e quem já jogava antes.
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-historia.mjs [--cartucho <arquivo>] [--parte 1|2|3|4|5] [--fotos <pasta>]
 * Parte 1: abertura e capítulo 1 · parte 2: capítulo 2 · parte 3: capítulo 3, saves e o resto · parte 4: capítulo 4 · parte 5: capítulo 5. Sem --parte, tudo.
 * Entre um lugar e outro o jogador é levado de uma vez (o caminho a pé é dos testes do mapa); perto da coisa, só o botão.
 */
import { mkdirSync } from 'node:fs';
import { abrir, conferir, terminar, esperar } from './comum.mjs';
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i < 0 ? '' : process.argv[i + 1]; }, SO = Number(arg('parte')) || 0, FOTOS = arg('fotos'); if (FOTOS) mkdirSync(FOTOS, { recursive: true });
const jogo = await abrir({ historia: true }), { pg, pagina } = jogo;
const E = () => pg(() => window.__PULSY_TEST__.historia.estado());
const estado = () => pg(() => window.__aguaParada.estado());
const objetivo = () => pg(() => document.getElementById('objetivo-texto').textContent);
const conta = (id) => pg((i) => window.__PULSY_TEST__.inventario.conta(i), id);
const T = (s) => pg((s) => window.__aguaParada.teste.avancar(s), s);
const foto = async (n) => { if (FOTOS) { await pg(() => { document.querySelectorAll('#aviso,#pegos').forEach((e) => { e.style.visibility = 'hidden'; }); }); await pagina.screenshot({ path: `${FOTOS}/${n}.png` }); } };
/** Instala os ajudantes; `ir(id)` põe o jogador de pé perto da coisa, de frente, onde o botão a oferece. */
const preparar = () => pg(() => {
  const W = window.W = window.__PULSY_TEST__, t = window.t = window.__aguaParada.teste, H = window.H = W.historia;
  W.afogados.ambiente(false); W.afogados.limpar(); W.ataque.pausa(1e9);
  window.levar = (x, z) => { W.cenas.por(x + 40, z, 0); t.avancar(0.02); t.teleportar(x, z); t.avancar(0.8); W.cenario.terminar(); t.avancar(0.5); };
  window.ir = (id) => {
    let L = H.lugar(id); if (!L) return 'sem lugar'; levar(L.x, L.z); L = H.lugar(id); if (!L || !L.pronto) return 'não ficou pronta';
    for (const r of [1.1, 0.8, 1.4, 1.7, 2.4, 3]) for (let k = 0; k < 16; k++) {
      const a = L.giro + k * Math.PI / 8 * (k % 2 ? 1 : -1), x = L.x + Math.sin(a) * r, z = L.z + Math.cos(a) * r, rumo = Math.atan2(-(L.x - x), -(L.z - z));
      for (const py of [W.colisao.pisoEm(x, z, L.y - 0.7), W.colisao.pisoEm(x, z, L.y - 0.3), L.y + 0.05, L.y - 0.8, L.y - 1.3]) { if (!W.jogador.porEm(x, py, z, rumo) || py - W.colisao.pisoEm(x, z, py + 0.3) > 0.5) continue; W.cenas.por(x + 9, z, 0); t.avancar(0.02); if (!W.jogador.porEm(x, py, z, rumo)) continue;   /* salto longo não conta como queda */ t.olharPara(rumo, 0.12); t.avancar(0.1); const o = H.oferta(); if (o && o.id === id) return o.rotulo; }
    }
    return 'fora do alcance';
  };
  /** Aperta o botão e espera a mão terminar. */
  window.usar = (seg) => { W.jogador.interagir(); t.avancar(seg || 0.3); };
});
/** Vai até a coisa e mexe nela; devolve o rótulo que o botão mostrou. */
const mexer = async (id, seg) => { const r = await pg(([id, s]) => { const r = ir(id); if (/^(sem|não|fora)/.test(r)) return r; usar(s); return r; }, [id, seg || 0]); return r; };
/** Lê o bilhete e fecha o papel. */
const ler = async (n) => { const id = 'bilhete-' + (n < 10 ? '0' : '') + n, r = await mexer(id); const e = await estado(); if (n === 1 || n === 8 || n === 16) { await esperar(350); await foto(id); } await esperar(560); await jogo.botao('b'); await esperar(120); if (await estado() === 'mochila') { await esperar(500); await jogo.botao('b'); await esperar(120); } return [r, e, await estado()]; };
const passou = (r) => r[0] === 'Ler' && r[1] === 'mochila' && r[2] === 'jogando';
/** Deixa o rádio falar até o fim. */
const ouvir = () => pg(() => { const L = []; let i = 0; for (; i < 60; i++) { const e = H.estado(); if (!e.toca && !e.fila.length) break; if (e.toca && L[L.length - 1] !== e.toca) L.push(e.toca); t.avancar(1); } return L; });
/** Fecha a virada de capítulo. */
const virar = async (n) => { await T(3); const e = await estado(), tx = await pg(() => document.getElementById('virada').textContent); await esperar(300); await jogo.botao('a'); const cedo = await estado(); await esperar(700); await foto('virada-' + n); await jogo.botao('a'); await esperar(150); return { e, cedo, depois: await estado(), tx: tx.slice(0, 60) }; };
const passos = async (ids) => { const f = (await E()).f; return ids.every((i) => f.includes(i)); };
const comecar = async () => { await jogo.entrar(); await esperar(450); await jogo.botao('a'); return jogo.estado(['jogando']); };

conferir(await comecar(), 'a partida começa'); await jogo.telaCheia(true); await preparar();
await pg(async () => { for (let i = 0; i < 100 && !H.dados(); i++) await new Promise((r) => setTimeout(r, 50)); });

// trancas: a porta só existe com o prédio acordado
await pg(() => { const L = {}; W.predios.lista().forEach((p) => { L[p.id] = [p.x, p.z]; }); window.CENTRO = {}; for (const k in H.portas()) CENTRO[k] = L[H.portas()[k].split(':')[0]];  });
const trancada = (k) => pg((k) => { const id = H.portas()[k], c = CENTRO[k], q = () => W.predios.portas().find((x) => x.id === id); if (!id) return 'sem id'; levar(c[0], c[1]); levar(c[0], c[1]); if (!q()) return 'sem porta'; const r = W.predios.usar(id); return r === false && !q().aberta ? 'trancada' : 'abriu'; }, k);

if (SO < 2) {
  console.log('\n[Capítulo 1 · O Comboio]');
  let r = await pg(() => ({ ab: document.getElementById('abertura').textContent, on: document.getElementById('abertura').className, armas: W.armas.estado() }));
  conferir(/Capítulo 1/.test(r.ab) && /on/.test(r.on), 'o nome do capítulo abre a partida', r.ab); conferir(await conta('pistola') === 0 && await conta('pe-de-cabra') === 0 && await conta('municao-9mm') === 0, 'começa de mãos vazias');
  const cortados = await pg(() => { const s = document.getElementById('objetivo-texto'), antes = s.textContent, L = []; H.dados().capitulos.forEach((c) => c.passos.forEach((o) => { s.textContent = o.txt + ' · 1,2 km'; if (s.scrollWidth > s.clientWidth + 1) L.push(o.txt); })); s.textContent = antes; return L; });
  await T(1); conferir(!cortados.length, 'nenhum objetivo corta no HUD, mesmo com a distância', cortados); conferir(/caminhão|frente/i.test(await objetivo()), 'o HUD mostra o primeiro objetivo', await objetivo());
  r = await ler(1); conferir(passou(r), 'bilhete 1: Ler, papel na tela com o jogo parado, B fecha', r);
  const m = await mexer('maleta-comboio'); await T(0.3); conferir(m === 'Abrir' && !(await E()).f.includes('x-maleta-comboio'), 'a maleta pede o pé de cabra', m);
  r = [await mexer('mala-comboio', 2), await mexer('porta-luvas', 2), await mexer('maleta-comboio', 2.4)];
  conferir(await conta('radio-de-pilha') === 1 && await conta('pe-de-cabra') === 1 && await conta('atadura') >= 2 && await conta('pano') >= 2, 'mala, porta-luvas e maleta dão pano, pé de cabra, rádio e ataduras', r);
  conferir(await passos(['c1-o2']), 'abrir a maleta fecha o segundo objetivo', await E());
  r = await ouvir(); conferir(r[0] === 'radio-01' && r[1] === 'radio-02', 'a Marta chama no rádio, uma transmissão por vez', r);
  await pg(() => { const I = W.inventario; const e = I.estado ? I.estado() : null; I.usar('agua-limpa'); t.avancar(6); }); conferir(await passos(['c1-o3']), 'beber fecha o objetivo da água', await E());
  r = await ler(2); conferir(passou(r), 'bilhete 2', r);
  r = await pg(() => { const L = H.lugar('sedan-alarme'); levar(L.x + 6, L.z + 6); t.avancar(1); const a = H.estado().alarme; W.jogador.porEm(L.x + 1.7, L.y + 0.05, L.z, 0); t.avancar(0.5); return { a, b: H.estado().alarme }; });
  conferir(r.a === 0 && r.b > 13, 'encostar no sedã dispara o alarme', r); await T(17); conferir((await E()).alarme <= 0, 'e ele para sozinho');
  r = await pg(() => { H.calar(); const L = H.lugar('bando-vala'); t.teleportar(L.x - 40, L.z); t.avancar(1.5); return { b: H.bandos(), n: W.afogados.lista().length }; }); conferir(r.b.find((b) => b[0] === 'bando-vala')[1], 'os três da valeta estão no lugar', r);
  await pg(() => { W.afogados.limpar(); levar(-700, 545); t.avancar(1); }); conferir(await passos(['c1-o4']), 'chegar ao sítio fecha o quarto objetivo', await E());
  for (const n of [3, 4, 5]) { r = await ler(n); conferir(passou(r), 'bilhete ' + n, r); }
  r = await mexer('cama-sitio', 1); conferir(r === 'Dormir', 'a cama do sítio oferece Dormir', r); await foto('cama-sitio');
  await pg(() => { for (let i = 0; i < 60 && !H.estado().f.includes('f-dormiu'); i++) t.avancar(1); }); conferir(await passos(['f-dormiu', 'c1-o5']), 'dormir uma noite fecha o capítulo', await E());
  r = await virar(1); conferir(r.e === 'mochila' && r.cedo === 'mochila' && r.depois === 'jogando' && /Capítulo 1/.test(r.tx), 'o cartão do fim para o jogo, ignora o toque apressado e volta', r); conferir((await E()).c === 2, 'começa o capítulo 2');
}

if (!SO || SO === 2) {
  console.log('\n[Capítulo 2 · Entroncamento]');
  await pg(() => { H.capitulo(2); ['c1-o1', 'c1-o2', 'c1-o3', 'c1-o4', 'c1-o5', 'f-radio-pego', 'f-dormiu', 'f-bebeu'].forEach(H.por); const I = W.inventario; I.esvaziar(); ['pe-de-cabra', 'radio-de-pilha'].forEach((k) => I.dar(k, 1)); I.dar('garrafa-vazia', 3); W.sobrevivencia.barras(90, 60); H.calar(); W.clima.fixar(9, 0); W.clima.fixar(null); });
  let r = await pg(() => { levar(-420, 262); t.avancar(1); return H.estado(); }); conferir(r.f.includes('c2-o1'), 'chegar à praça da Vila', r.passo);
  r = []; for (const k of ['igreja-da-vila', 'igreja-lateral', 'mercadinho-frente', 'mercadinho-frente-2']) r.push(await trancada(k)); conferir(r.every((x) => x === 'trancada'), 'igreja e frente do mercadinho estão trancadas', r);
  for (const n of [6, 7]) { r = await ler(n); conferir(passou(r), 'bilhete ' + n, r); }
  r = await mexer('chave-da-igreja'); conferir(r === 'Pegar' && await conta('chave-da-igreja') === 1 && await passos(['c2-o2']), 'a chave da igreja está no mercadinho', r);
  r = await pg(() => { const id = H.portas()['igreja-da-vila'], c = CENTRO['igreja-da-vila']; levar(c[0], c[1]); levar(c[0], c[1]); return W.predios.usar(id); }); conferir(r !== false, 'com a chave, a igreja abre', r);
  for (const n of [8, 9]) { r = await ler(n); conferir(passou(r), 'bilhete ' + n, r); }
  const a0 = await conta('agua-limpa'); r = await mexer('registro-caixa', 2.8); conferir(r === 'Encher' && await conta('agua-limpa') === a0 + 3 && await passos(['c2-o3']), 'a caixa d\'água enche as garrafas', [r, await conta('agua-limpa')]); await foto('registro-caixa');
  r = await ler(10); conferir(passou(r), 'bilhete 10', r); r = await mexer('caixa-suprimentos', 2.4); conferir(r === 'Abrir' && await conta('martelo') === 1 && await conta('prego') === 30 && await passos(['c2-o4']), 'o caixote da base dá martelo, pregos e madeira', [r, await conta('prego')]);
  r = await pg(() => { t.avancar(1); return W.clima.estado(); }); await ouvir(); conferir(await passos(['radio-05']), 'a Marta avisa da chuva', r);
  r = await pg(() => { t.teleportar(-700, 524); const L = []; let choveu = false; for (let i = 0; i < 420; i++) { t.avancar(1); W.sobrevivencia.barras(90, 90); const c = W.clima.estado(); if (c.chuva > 0.3) choveu = true; if (H.estado().f.includes('f-primeira-chuva')) return { i, choveu }; } return { choveu, c: W.clima.estado(), e: H.estado() }; });
  conferir(r.choveu && r.i < 400, 'a primeira chuva vem na hora marcada e passa', r); await T(1); await ouvir(); conferir(await passos(['c2-o5', 'radio-06']), 'passada a chuva, o objetivo fecha e o rádio fala da ponte', await E());
  r = await mexer('portao-ponte'); conferir(r === 'Abrir' && !(await E()).f.includes('f-ponte-aberta'), 'o portão da ponte está trancado', r); await foto('ponte-fechada');
  r = await ler(11); conferir(passou(r), 'bilhete 11', r); r = await mexer('chave-da-ponte'); conferir(r === 'Pegar' && await conta('chave-da-ponte') === 1 && await conta('pistola') === 1 && await conta('municao-9mm') >= 12 && await passos(['c2-o6']), 'o posto policial dá a chave da ponte e a pistola', r);
  r = await mexer('portao-ponte', 5); conferir(await passos(['f-ponte-aberta']) && !(await E()).f.includes('c2-o7'), 'a chave abre o portão', [r, await E(), await pg(() => t.posicao())]); await foto('ponte-aberta');
  await pg(() => { levar(20, 200); t.avancar(1); }); conferir(await passos(['c2-o7']), 'atravessar a ponte fecha o capítulo', await E()); r = await virar(2); conferir(r.depois === 'jogando' && (await E()).c === 3, 'começa o capítulo 3', r);
}

if (!SO || SO === 3) {
  console.log('\n[Capítulo 3 · Santa Aurora]');
  await pg(() => { H.capitulo(3); ['f-radio-pego', 'f-primeira-chuva', 'f-ponte-aberta', 'radio-01', 'c2-o4', 'c2-o5', 'radio-05', 'radio-06', 'radio-07'].forEach(H.por); H.calar(); const I = W.inventario; I.esvaziar(); ['pe-de-cabra', 'radio-de-pilha'].forEach((k) => I.dar(k, 1)); W.clima.fixar(10, 0); W.clima.fixar(null); });
  let r = await trancada('escritorio-cmc'); conferir(r === 'trancada', 'o escritório da CMC só abre com o crachá', r);
  for (const n of [12, 13, 18, 19]) { r = await ler(n); conferir(passou(r), 'bilhete ' + n, r); } conferir(await passos(['c3-o1']), 'o mapa das adutoras fecha o primeiro objetivo', await E());
  r = await mexer('cracha-cmc'); conferir(r === 'Pegar' && await conta('cracha-cmc') === 1, 'o crachá está no hospital', r);
  for (const n of [14, 15]) { r = await ler(n); conferir(passou(r), 'bilhete ' + n, r); } r = await ouvir(); conferir(await passos(['c3-o2', 'radio-09']), 'o laudo do hospital faz a Marta falar', r);
  for (const n of [16, 17]) { r = await ler(n); conferir(passou(r), 'bilhete ' + n, r); } r = await ouvir(); conferir(await passos(['c3-o3', 'radio-10']), 'o apartamento do Tião e a voz dele no rádio', r);
  r = await pg(() => { const a = ir('volante-1'); W.jogador.interagir(); t.avancar(6); const meio = document.getElementById('hud').className, e = H.estado().mao; W.jogador.interagir(); t.avancar(0.2); const parou = H.estado().mao; W.jogador.interagir(); t.avancar(9.6); return { a, e, parou, f: H.feita('volante-1') }; });
  conferir(r.a === 'Girar' && r.e === 'volante-1' && !r.parou && r.f, 'o registro leva 15 s, dá para parar e o giro fica guardado', r);
  r = await mexer('volante-2', 15.5); conferir(await passos(['c3-o4', 'f-registro-fechado']), 'os dois registros param a água', r); await foto('registros'); r = await ouvir(); conferir(r.includes('radio-11'), 'o Tião responde', r);
  r = await pg(() => window.__PULSY_TEST__.historia.lugar('chafariz') && (levar(H.lugar('chafariz').x + 9, H.lugar('chafariz').z + 9), t.avancar(7), true)); conferir(r, 'a praça da matriz seca'); await foto('chafariz-seco');
  r = await mexer('guiche-rodoviaria', 2.2); conferir(await conta('chave-do-sedan') === 1, 'a chave do sedã está no guichê', r);
  for (const n of [20]) { r = await ler(n); conferir(passou(r), 'bilhete ' + n, r); }
  // dirigir 100 m pela cidade com um carro
  r = await pg(() => { const V = W.veiculos, i = V.frota().find((v) => /sedan|picape|moto/.test(v.id) && !v.cenario).i, a = H.estado().f.includes('c3-o5'); V.levar(i, 121, 190, 0, { comb: 30, falta: [], motor: true }); V.sentar(i, 3); for (let k = 0; k < 24; k++) { V.definir(i, { x: 121 + k * 6, ax: 121 + k * 6 }); t.avancar(0.45); } const f = H.estado().f.includes('c3-o5'); V.sair(); t.avancar(1); return { a, f }; }); conferir(!r.a && r.f, 'cem metros ao volante pela cidade fecham o último objetivo', r);
  r = await virar(3); conferir(r.depois === 'jogando' && (await E()).c === 4, 'o capítulo 3 fecha e o próximo objetivo aponta para o sul', [r, await objetivo()]);

  console.log('\n[Diário, saves e quem já jogava]');
  await pg(() => { H.calar(); W.afogados.limpar(); }); 
  await pagina.keyboard.press('Tab'); await jogo.estado(['mochila'], 2500); await esperar(300); const bt = await pagina.locator('#mochila .m-diario').boundingBox(); if (bt) await pagina.mouse.click(bt.x + bt.width / 2, bt.y + bt.height / 2); conferir(!!bt && bt.height >= 40, 'o botão Diário está na mochila', bt); await esperar(500); r = { e: await estado(), d: await pg(() => { const d = document.getElementById('diario'); return d ? d.textContent.length : 0; }) }; await foto('diario');
  conferir(r.e === 'mochila' && r.d > 200, 'o diário abre com objetivos, bilhetes e rádio', r); await esperar(600); await jogo.botao('b'); await esperar(200); conferir(await estado() === 'jogando', 'e fecha no B');
  const antes = await E(); await pg(() => { window.PulsyGame.saveSession(); window.PulsyGame.resumeSession(); }); await jogo.estado(['aguardando'], 3000); await jogo.botao('a'); await jogo.estado(['jogando'], 3000); await T(1); const depois = await E();
  conferir(depois.c === antes.c && antes.f.every((k) => depois.f.includes(k)) && antes.b.length === depois.b.length, 'capítulo, fatos e bilhetes voltam do save', { antes: antes.f.length, depois: depois.f.length, c: depois.c });
  r = await pg(() => { window.PulsyGame.saveSession(); const k = 'agua-parada.partida.v1', s = JSON.parse(localStorage.getItem(k)); const kb = JSON.stringify(s.sistemas.historia).length; delete s.sistemas.historia; localStorage.setItem(k, JSON.stringify(s)); return { kb, ok: window.PulsyGame.resumeSession() }; });
  await jogo.estado(['aguardando'], 3000); await jogo.botao('a'); await jogo.estado(['jogando'], 3000); await T(1); const velha = await E(); conferir(r.ok !== false && r.kb < 2200 && velha.c === 2 && velha.f.includes('c1-o5') && await conta('radio-de-pilha') === 1, 'partida de antes da história entra no capítulo 2 com o rádio', { r, velha });
}
if (!SO || SO === 4) {
  console.log('\n[Capítulo 4 · Ferro e Fumaça]');
  await pg(() => { H.capitulo(4); ['f-radio-pego', 'f-dormiu', 'f-bebeu', 'f-primeira-chuva', 'f-ponte-aberta', 'f-registro-fechado', 'radio-01', 'radio-08', 'c2-o5', 'c3-o5'].forEach(H.por); H.calar(); const I = W.inventario; I.esvaziar(); ['pe-de-cabra', 'radio-de-pilha'].forEach((k) => I.dar(k, 1)); W.clima.fixar(10, 0); W.clima.fixar(null);
    window.PIC = () => W.veiculos.frota().find((v) => v.id === 'picape'); window.G = W.carga; });
  const picape = () => pg(() => PIC());
  await pg(() => levar(566, 815)); await T(1); let r = await ouvir(); conferir(r.includes('radio-13'), 'o Tião chama quando se entra no Distrito', r); r = await objetivo(); conferir(/garagem/.test(r), 'o objetivo é a garagem do Tião', r);
  r = await ler(21); conferir(passou(r), 'bilhete 21', r);
  r = await mexer('caixa-vermelha', 1.8); conferir(r === 'Abrir' && await conta('chave-da-picape') === 1 && await passos(['c4-o1']), 'a chave da picape está na caixa vermelha e só lá', [r, await conta('chave-da-picape')]);
  r = await mexer('ferramentas-do-tiao'); conferir(r === 'Pegar' && await conta('chave-inglesa') === 1, 'a chave inglesa está no quadro de ferramentas', r); await foto('garagem');
  r = await mexer('bancada-do-tiao'); await esperar(500); await foto('oficina'); r = [r, await estado(), await pg(() => ({ m: window.Estruturas ? 0 : 0, b: W.estruturas.bancadas() }))]; conferir(r[0] === 'Oficina' && r[1] === 'mochila' && r[2].b['bancada-mecanica'], 'a bancada do Tião abre a fabricação', r); await jogo.botao('b'); await esperar(300);
  if (await estado() === 'mochila') { await esperar(400); await jogo.botao('b'); await esperar(200); }
  for (const [id, item] of [['peca-bateria', 'bateria'], ['peca-pneu', 'pneu']]) { r = await mexer(id); conferir(r === 'Pegar' && await conta(item) === 1, `${item} no armazém da CMC`, r); }
  await T(0.6); r = await objetivo(); conferir(/Conserte a picape/.test(r), 'com as peças, o objetivo vira consertar a picape', r);
  r = await ler(22); conferir(passou(r) && !(await passos(['c4-o2'])), 'bilhete 22 (o objetivo ainda espera a picape)', r);
  r = await pg(() => { let V = PIC(); levar(V.x + 3, V.z); V = PIC(); const antes = V.falta.length, L = [], ch = W.saque && W.saque.sacos ? 0 : 0; for (let v = 0; v < 2; v++) { const s = Math.sin(V.rumo), c = Math.cos(V.rumo); let ok = ''; for (const lz of [3.1, 2.9, 3.4]) for (const lx of [0, 0.5, -0.5]) { if (ok) break; const x = V.x + lx * c + lz * s, z = V.z - lx * s + lz * c, rumo = Math.atan2(-(V.x - x), -(V.z - z)); if (!W.jogador.porEm(x, V.y, z, rumo)) continue; t.avancar(0.1); const o = W.veiculos.contato(); if (o && o.que === 'peca') ok = o.rotulo; } L.push(ok); W.jogador.interagir(); t.avancar(9); } return { antes, L, falta: PIC().falta }; });
  conferir(r.antes === 2 && !r.falta.length, 'bateria e pneu trocados com a chave inglesa', r); r = await ouvir(); conferir(await passos(['c4-o2', 'radio-23']), 'picape pronta: o Tião comenta no rádio', r); r = await objetivo(); conferir(/maçarico/.test(r), 'agora, o maçarico', r);
  r = await trancada('usina-fundos'); conferir(r === 'trancada', 'a porta dos fundos da usina está trancada por dentro', r);
  r = await ler(23); conferir(passou(r), 'bilhete 23', r); r = await pg(() => H.bandos().find((b) => b[0] === 'bando-tanque')); conferir(!!r && r[1], 'há Afogados no tanque de decantação', r); await foto('tanque'); await pg(() => W.afogados.limpar());
  r = await mexer('macarico'); conferir(r === 'Pegar' && await conta('macarico') === 1, 'o maçarico está na usina', r); r = await trancada('usina-fundos'); conferir(r === 'abriu', 'com ele na mão, sai-se pelos fundos', r); r = await ouvir(); conferir(await passos(['c4-o3', 'radio-14']), 'e o Tião fala do gás', r);
  r = await pg(() => { const L = H.lugar('portao-tunel'); levar(L.x, L.z + 6); return ir('portao-tunel'); }); await pg(() => usar(1)); conferir(r === 'Cortar' && !(await E()).mao, 'sem o cilindro por perto não se corta', [r, (await E()).mao]);
  r = await ler(24); conferir(passou(r), 'bilhete 24, o último do Tião', r); r = await ouvir(); conferir(await passos(['f-tiao-calou', 'radio-15']) && !(await passos(['c4-o4'])), 'o rádio dele se cala e a Marta fala', r);
  // o cilindro: pegar, andar devagar e sem arma, pôr na picape, tirar
  r = await pg(() => { const L = H.lugar('cilindro-de-gas'); levar(L.x, L.z); W.afogados.limpar(); t.avancar(0.3); const g = G.estado(); let ok = 0; for (let k = 0; k < 16 && !ok; k++) { const a = k * Math.PI / 8, x = g.x + Math.sin(a) * 1.1, z = g.z + Math.cos(a) * 1.1; if (!W.jogador.porEm(x, g.y, z, Math.atan2(-(g.x - x), -(g.z - z)))) continue; t.avancar(0.2); if (/Carregar/.test(document.querySelector('#toque [data-acao="interagir"]').textContent)) ok = 1; } return { ok, g }; });
  conferir(r.ok && r.g.onde === 'chao', 'o cilindro azul espera no ferro-velho', r); await foto('cilindro');
  await pg(() => { usar(0.6); }); conferir(await passos(['c4-o4', 'x-cilindro-de-gas']) && (await pg(() => G.estado().onde)) === 'bracos', 'nos braços, o objetivo do ferro-velho fecha');
  r = await pg(() => { const p = t.posicao ? t.posicao() : null, a = W.combate ? 0 : 0; return p; }); await foto('nos-bracos');
  await pagina.keyboard.down('w'); r = await pg(() => { const a = Object.assign({}, t.posicao()); t.avancar(2); const b = t.posicao(); return Math.hypot((b.x !== undefined ? b.x : b[0]) - (a.x !== undefined ? a.x : a[0]), (b.z !== undefined ? b.z : b[2]) - (a.z !== undefined ? a.z : a[2])) / 2; }); await pagina.keyboard.up('w'); conferir(r > 0.6 && r < 1.55, 'com 70 kg se anda a 1,5 m/s', r);
  r = await pg(() => { const V = PIC(), L = H.lugar('cilindro-de-gas'); W.veiculos.levar(V.i, L.x + 9, L.z + 3, 0.4, { comb: 30, falta: [], motor: false }); const P = PIC(), s = Math.sin(P.rumo), c = Math.cos(P.rumo), x = P.x - 3.1 * s, z = P.z - 3.1 * c; W.jogador.porEm(x, P.y, z, Math.atan2(-(P.x - x), -(P.z - z))); t.avancar(0.3); const rot = document.querySelector('#toque [data-acao="interagir"]').textContent; usar(0.4); return { rot, onde: G.estado().onde }; });
  conferir(/picape/.test(r.rot) && r.onde === 'picape', 'atrás da picape o botão põe o cilindro na carga', r); await foto('na-picape');
  // o corte, com a picape de ré no portão
  r = await pg(() => { const L = H.lugar('portao-tunel'), V = PIC(); levar(L.x + 3, L.z + 8); W.veiculos.levar(V.i, L.x + 2.4, L.z + 6, 0, { comb: 30, falta: [], motor: false }); t.avancar(0.5); return [ir('portao-tunel'), G.api.longeDe(L.x, L.z), document.getElementById('objetivo-texto').textContent]; });
  conferir(r[0] === 'Cortar' && r[1] < 7 && /Corte o portão/.test(r[2]), 'com o gás na picape ao lado, dá para cortar', r);
  r = await pg(() => { const n = () => W.afogados.lista().filter((z) => z.vida > 0).length, L = []; W.clima.fixar(12, 0); W.jogador.interagir(); t.avancar(8); const mao = H.estado().mao; return { mao, n: n() }; }); conferir(r.mao === 'portao-tunel' && r.n === 0, 'o corte começa', r); await esperar(200); await foto('corte');
  r = await pg(() => { const n = () => W.afogados.lista().filter((z) => z.vida > 0).length, R = {}; t.avancar(8); R.leva1 = n(); R.mao = H.estado().mao; W.afogados.limpar(); t.avancar(18); W.jogador.interagir(); t.avancar(0.1); R.solto = H.estado().mao; t.avancar(6); W.jogador.interagir(); t.avancar(0.5); R.voltou = H.estado().corte; W.jogador.interagir(); t.avancar(12); R.esfriou = H.estado().corte; return R; });
  conferir(r.leva1 >= 5 && r.leva1 <= 9, 'o barulho chama a primeira leva', r); conferir(!r.solto && r.voltou > 33.5 && r.esfriou === 30, 'dá para largar por uns segundos; depois o corte esfria até o terço vencido', r);
  await pg(() => { window.PulsyGame.saveSession(); window.PulsyGame.resumeSession(); }); await jogo.estado(['aguardando'], 3000); await jogo.botao('a'); await jogo.estado(['jogando'], 3000); await preparar(); await T(1); r = await E(); conferir(r.c === 4 && r.corte === 30 && (await pg(() => W.carga.estado().onde)) === 'picape', 'o save guarda o terço cortado e o cilindro na picape', [r.c, r.corte]);
  r = await pg(() => { const a = ir('portao-tunel'); W.afogados.limpar(); W.jogador.interagir(); let mais = 0; for (let k = 0; k < 64; k++) { t.avancar(1); const n = W.afogados.lista().filter((z) => z.vida > 0).length; if (n) { mais += n; W.afogados.limpar(); } } return { a, mais, f: H.estado().f.includes('f-tunel-aberto') }; });
  conferir(r.f && r.mais >= 10, 'no fim dos 90 s, com mais duas levas, o túnel está aberto', r); await T(1); await foto('tunel-aberto');
  r = await virar(4); conferir(r.depois === 'jogando' && (await E()).c === 5, 'o capítulo 4 fecha', [r, await objetivo()]);
  for (const id of ['armario-lab']) { r = await mexer(id, 2); conferir(r === 'Abrir', 'o armário do laboratório', r); } r = await ler(33); conferir(passou(r), 'bilhete 33, no laboratório', r);
  r = await pg(() => { const L = H.lugar('barreira-quarentena'); levar(L.x, L.z + 8); t.avancar(2); return H.estado().f.includes('fim-por-ora'); }); conferir(!r, 'a história não para mais na barreira', r); r = await ouvir(); conferir(r.includes('radio-16'), 'e a gravação do capitão Renan toca', r);
}

if (!SO || SO === 5) {
  console.log('\n[Capítulo 5 · Quarentena]');
  const passou5 = async (k) => (await E()).f.includes(k);
  await pg(() => { H.capitulo(5); ['f-radio-pego', 'f-dormiu', 'f-bebeu', 'f-primeira-chuva', 'f-ponte-aberta', 'f-registro-fechado', 'f-tunel-aberto', 'f-tiao-calou', 'f-picape', 'radio-01', 'radio-08', 'radio-13', 'radio-23', 'c2-o5', 'c3-o5'].forEach(H.por); H.calar(); const I = W.inventario; I.esvaziar(); ['pe-de-cabra', 'radio-de-pilha'].forEach((k) => I.dar(k, 1)); W.clima.fixar(10, 0); W.clima.chuva && 0; W.afogados.limpar(); });
  await pg(() => levar(486, -262)); await T(1); let r = await ouvir(); conferir(r.includes('radio-16'), 'a gravação do capitão recebe quem entra', r); r = await objetivo(); conferir(/posto/.test(r), 'o objetivo é o posto de controle', r);
  r = await pg(() => { const L = {}; H.bandos().forEach((b) => { if (/entrada|hospital|comando|triagem|heliponto|paiol/.test(b[0])) L[b[0]] = b[1]; }); const n = W.afogados.lista().filter((z) => z.vida > 0).length; return { L, n }; }); conferir(r.L['bando-entrada'] && r.n >= 4, 'há Afogados na fila da entrada', r); await foto('entrada'); await pg(() => W.afogados.limpar());
  r = await pg(() => { const p0 = H.estado().toca; levar(515, -262); let k = 0; for (; k < 170 && !H.estado().toca; k++) t.avancar(1); return [p0, k, H.estado().toca]; }); conferir(r[2] === 'radio-16' && r[1] > 100, 'perto de uma corneta, a gravação se repete depois de um tempo', r); await pg(() => H.calar());
  r = await ler(25); conferir(passou(r) && await passou5('c5-o1'), 'bilhete 25, na mesa do posto', r); await foto('posto');
  r = await pg(() => { levar(622, -372); t.avancar(1); return [W.afogados.lista().filter((z) => z.vida > 0).length, H.bandos().find((b) => b[0] === 'bando-hospital')[1]]; }); conferir(r[1] && r[0] >= 5, 'há Afogados na frente do hospital', r); await pg(() => W.afogados.limpar());
  r = await ler(26); conferir(passou(r) && await passou5('c5-o2'), 'bilhete 26, na tenda do laboratório', r); await foto('laboratorio');
  r = await pg(() => { levar(486, -262); W.afogados.limpar(); t.avancar(1); levar(640, -412); t.avancar(1); const L = W.afogados.lista().filter((z) => z.vida > 0); return [L.length, L.filter((z) => z.tipo === 'blindado').length]; }); conferir(r[1] >= 2, 'soldados blindados guardam o comando', r); await pg(() => W.afogados.limpar());
  r = await ler(27); conferir(passou(r), 'bilhete 27, na mesa do plano, no andar de cima', r); await foto('plano'); r = await ouvir(); conferir(r.includes('radio-17'), 'a Marta comenta a Vazante', r);
  r = await pg(() => { const a = [ir('bilhete-28'), ir('cartao-da-quarentena')]; return a; }); conferir(r.every((k) => !/^(Ler|Pegar)/.test(k)), 'com a gaveta fechada não há bilhete nem cartão', r);
  r = await mexer('gaveta-do-renan', 1.8); conferir(r === 'Abrir' && await passou5('x-gaveta-do-renan'), 'a gaveta do capitão abre', r); await T(0.6); await foto('gaveta');
  r = await ler(28); conferir(passou(r) && !(await passou5('c5-o3')), 'bilhete 28, dentro da gaveta', r);
  r = await trancada('paiol'); conferir(r === 'trancada', 'o paiol está trancado sem o cartão', r);
  r = await mexer('portao-serra'); conferir(r === 'Abrir' && !(await passou5('f-portao-aberto')), 'o Portão da Serra também pede o cartão', r); r = await pg(() => { const c = W.colisao; levar(-340, -372); let ok = 0; for (let x = -343; x <= -337; x += 1) if (!W.jogador.porEm(x, H.lugar("portao-serra").y, -380.6, 0)) ok++; return ok; }); conferir(r === 7, 'fechado, ele tapa o vão inteiro', r); await foto('serra-fechada');
  r = await mexer('cartao-da-quarentena'); conferir(r === 'Pegar' && await conta('cartao-da-quarentena') === 1 && await passou5('c5-o3'), 'o cartão está na gaveta e fecha o objetivo', r); r = await objetivo(); conferir(/Portão da Serra/.test(r), 'agora, o Portão da Serra', r);
  r = await trancada('paiol'); conferir(r === 'abriu', 'com o cartão, o paiol abre', r); r = await pg(() => { levar(822, -540); return [W.construcoes ? 0 : 0, W.recipientes.lista().filter((q) => q.predio === 'paiol').map((q) => q.tipo + ':' + q.categoria)]; }); conferir(r[1].length >= 8 && r[1].every((k) => /arsenal/.test(k)), 'dentro há caixas de saque de arsenal', r[1]); await foto('paiol');
  r = await ler(29); conferir(passou(r) && await passou5('c5-o4') && await passou5('f-nilo-achado'), 'bilhete 29, a lista do voo 6', r); await foto('heliponto'); r = await ouvir(); conferir(r.includes('radio-18'), 'a Marta soube do Nilo', r);
  await pg(() => { window.PulsyGame.saveSession(); window.PulsyGame.resumeSession(); }); await jogo.estado(['aguardando'], 3000); await jogo.botao('a'); await jogo.estado(['jogando'], 3000); await preparar(); await T(1); r = await E(); conferir(r.c === 5 && r.passo === 'c5-o5' && r.b.length === 5, 'salvar e voltar guarda o capítulo', r);
  r = await mexer('portao-serra', 2.6); conferir(r === 'Abrir' && await passou5('f-portao-aberto'), 'o cartão abre o Portão da Serra', r); await foto('serra-abrindo'); r = await virar(5); conferir(r.depois === 'jogando' && (await E()).c === 6, 'o capítulo 5 fecha', [r, await objetivo()]);
  await T(5); r = await pg(() => { const c = W.colisao; let ok = 0; for (let x = -343; x <= -337; x += 1) if (W.jogador.porEm(x, H.lugar("portao-serra").y, -380.6, 0)) ok++; return ok; }); conferir(r === 7, 'aberto, o vão fica livre', r); await foto('serra-aberta'); r = await ouvir(); conferir(r.includes('radio-19'), 'a Marta viu a luz verde', r);
  r = await pg(() => { levar(-340, -398); t.avancar(2); return [H.estado().f.includes('fim-por-ora'), document.getElementById('aviso').textContent]; }); conferir(r[0] && /próxima versão/.test(r[1]), 'passado o portão, o jogo diz que a história continua', r);
  // quem parou na 0.9 (capítulo 5, com a marca antiga) segue daqui
  r = await pg(() => { const s = JSON.parse(JSON.stringify(H.estado())); return s.c; }); conferir(r === 6, 'o capítulo 6 espera na serra', r);
}
const erros = jogo.erros(), viol = await jogo.violacoes(), rede = jogo.rede();
conferir(!erros.length && !viol.length && !rede.length, 'sem erro, violação ou rede', { erros, viol, rede });
await jogo.fechar(); terminar('história');
