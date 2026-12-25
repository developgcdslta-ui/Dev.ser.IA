#!/usr/bin/env node
/**
 * Abre o cartucho do Água Parada num Chrome de verdade (sem janela), nas condições do Console, e
 * joga pelo contrato PulsyGame e pelo toque. Não substitui o teste no aparelho: o WebGL aqui é o
 * SwiftShader (CPU), então qps e temperatura NÃO valem; vale tudo o que quebra: CSP, rede, erro, sessão.
 *
 *     (a partir de modelo-3d/)  node ../jogos/agua-parada/fonte/testes/testar.mjs
 *     node testar.mjs --capturas ./capturas        CHROME=/caminho/do/chrome node testar.mjs
 *
 * Confere: contrato, porta da tela cheia, volta à cabine, reserva (sem tela cheia), CSP, rede, erros,
 * pausa, "Toque para seguir", sessão (Salvar e sair / Continuar), botões de toque, mundo por pedaços,
 * câmera em 1ª/3ª pessoa e o save pelos sistemas. HUD, morte e opções: testar-hud.mjs.
 */
import { abrir, conferir, esperar, terminar, CABINE } from './comum.mjs';

const pg = (pagina, codigo, arg) => pagina.evaluate(codigo, arg);
const T = (pagina, nome, ...a) => pg(pagina, ([n, aa]) => window.__aguaParada.teste[n](...aa), [nome, a]);
const estadoDe = (pagina) => pg(pagina, () => window.__aguaParada.estado());
const textoDaTela = (pagina) => pg(pagina, () => document.getElementById('tela').textContent);
let jogo = null; // o cartucho aberto na seção atual
const esperarEstado = (pagina, quais, ms) => jogo.estado(quais, ms);
const botao = (pagina, b, ms) => jogo.botao(b, ms);
const capturar = (pagina, nome) => jogo.capturar(nome);
const visivelEm = (pagina) => (seletor) => pg(pagina, (s) => getComputedStyle(document.querySelector(s)).display, seletor);
async function limpo() {
  const v = await jogo.violacoes(), e = jogo.erros(), r = jogo.rede();
  conferir(v.length === 0, 'nenhuma violação da CSP do Console', v);
  conferir(r.length === 0, 'nenhuma requisição de rede', r);
  conferir(e.length === 0, 'nenhum erro nem aviso no console do navegador', e);
}

// ── 1. dentro do Console: a porta e o jogo em tela cheia (S10: 828×411, dpr 1,75) ─────────────
{
  console.log('\n[Console · porta na cabine e jogo em tela cheia 828×411]');
  jogo = await abrir();
  const pagina = jogo.pagina, visivel = visivelEm(pagina);

  const contrato = await pg(pagina, () => {
    const g = window.PulsyGame || {};
    return ['onButton', 'onAxis', 'onAxisRight', 'onPause', 'onScreen', 'saveSession', 'resumeSession', 'newSession'].filter((m) => typeof g[m] !== 'function');
  });
  conferir(contrato.length === 0, 'window.PulsyGame com o contrato completo', contrato);
  conferir(await pg(pagina, () => { const d = window.PulsyGame.getWeaponControls(); return d.enabled === false && Array.isArray(d.unlocked) && window.PulsyGame.selectWeapon('pistol') === false; }), 'o deck de armas nativo fica desligado');

  const estado = await esperarEstado(pagina, ['porta', 'titulo', 'erro']);
  conferir(estado === 'porta' && /Toque para jogar/.test(await textoDaTela(pagina)), 'na cabine a primeira tela é a porta "Toque para jogar"', estado);
  conferir(await pg(pagina, () => window.__aguaParada.info().pedacos >= 25 && window.__PULSY_TEST__.pedacos && getComputedStyle(document.getElementById('carregando')).display === 'none'), 'e a porta só aparece com o vale já carregado');
  await capturar(pagina, 'porta-cabine.png');
  for (const b of ['a', 'start', 'b', 'down', 'select']) await botao(pagina, b, 60);
  conferir(await estadoDe(pagina) === 'porta' && !(await pg(pagina, () => window.__ultimoPedidoDeTela)), 'botão do Console não passa da porta nem pede a tela cheia');
  conferir(/^lembrar-/.test(await pg(pagina, () => document.querySelector('.toque-aqui').style.animationName)), 'e faz a porta lembrar que é para tocar');
  await pagina.mouse.click(60, 330);
  conferir((await pg(pagina, () => window.__ultimoPedidoDeTela)) === 'full' && await estadoDe(pagina) === 'porta', 'tocar em qualquer lugar pede a tela cheia e espera o Console responder');
  await jogo.telaCheia(true);
  const t0 = Date.now();
  conferir(await esperarEstado(pagina, ['titulo', 'erro']) === 'titulo', `onScreen("full") abre o título (${Date.now() - t0} ms no SwiftShader)`);
  const temTeste = await pg(pagina, () => !!(window.__aguaParada && window.__aguaParada.teste));
  conferir(temTeste, 'diagnóstico window.__aguaParada com os ganchos de teste');

  if (temTeste) {
    await esperar(400); // a trava do título
    conferir(/Água Parada/.test(await pg(pagina, () => document.title)) && /ÁGUA PARADA/.test(await textoDaTela(pagina)), 'título "Água Parada"');
    const amostra = await T(pagina, 'amostrar');
    conferir(amostra && amostra.coresDistintas >= 12, 'o 3D desenha (cores variadas na tela)', amostra);
    await capturar(pagina, 'titulo.png');
    const sistemas = await T(pagina, 'sistemas');
    conferir(['mundo', 'pedacos', 'jogador', 'sobrevivencia', 'hud'].every((n) => sistemas.includes(n)) && sistemas.indexOf('mundo') < sistemas.indexOf('jogador'), 'sistemas registrados na ordem dos arquivos', sistemas);

    await botao(pagina, 'down');
    conferir(await estadoDe(pagina) === 'titulo', 'direção não começa partida');
    await botao(pagina, 'up');
    await pagina.click('#tela li[data-i="0"]');
    conferir(await esperarEstado(pagina, ['jogando'], 6000) === 'jogando', 'tocar em "Novo jogo" começa a partida');
    // o jogo é medido sem visita: Afogado que morde no meio da conta de passos estraga a conferência
    await pg(pagina, () => { const a = window.__PULSY_TEST__.afogados; if (a) { a.ambiente(false); a.limpar(); } });

    // mundo: começo na Rodovia, função determinística, regiões do glossário
    const inicio = await T(pagina, 'posicao');
    conferir(Math.abs(inicio[0] + 760) < 2 && Math.abs(inicio[2] - 700) < 2, 'o jogador começa em (-760, 700)', inicio);
    await esperar(700);
    const hud = await pg(pagina, () => ({ regiao: document.getElementById('regiao').textContent, visivel: document.getElementById('regiao-placa').className, relogio: document.getElementById('relogio-texto').textContent, medidor: getComputedStyle(document.getElementById('medidor')).display }));
    conferir(/Rodovia/.test(hud.regiao) && hud.visivel === 'visivel' && /^Dia 1 +16:3\d$/.test(hud.relogio) && hud.medidor === 'none', 'o HUD mostra o nome da região ao entrar e o relógio; as coordenadas ficam só no medidor', hud);
    const zonas = await pg(pagina, () => [[-700, 620], [-420, 260], [300, 120], [560, 640], [620, -420], [-300, -700], [0, 900]].map((p) => window.__aguaParada.teste.mundo(p[0], p[1]).zona));
    conferir(JSON.stringify(zonas) === '[1,2,3,4,5,6,0]', 'Mundo.zona segue os centros do glossário', zonas);
    const relevo = await pg(pagina, () => { const m = window.__aguaParada.teste.mundo; return { serra: m(-300, -900).altura, rodovia: m(-700, 620).altura, de_novo: m(-300, -900).altura }; });
    conferir(relevo.serra > relevo.rodovia + 20 && relevo.serra === relevo.de_novo, 'a serra ao norte é mais alta e a altura é determinística', relevo);
    const ped0 = await T(pagina, 'pedacos');
    conferir(ped0.total === 25 && ped0.pendentes === 0 && ped0.formas > 20, 'começa com 5×5 pedaços e as árvores/pedras na colisão', ped0);

    // o corpo do jogador é o boneco de Malhas: 10 partes instanciadas, de pé e na escala certa
    const boneco = await pg(pagina, () => window.__PULSY_TEST__.jogador());
    conferir(boneco.partes === 10 && boneco.capacidade === 1 && boneco.instanciadas && boneco.material && boneco.geometrias && boneco.visivel && Math.abs(boneco.base) < 0.06 && boneco.topo > 1.7 && boneco.topo < 1.95,
      'o jogador é o boneco de Malhas com 10 partes, de pé, com ~1,8 m', boneco);

    // andar pelo analógico e o mundo gerar pedaços
    await pg(pagina, () => window.PulsyGame.onAxis(0, -1));
    let andou = inicio; // espera pelo efeito, não pelo relógio: com a GPU por software o quadro pode levar 200 ms
    for (let i = 0; i < 25 && Math.hypot(andou[0] - inicio[0], andou[2] - inicio[2]) <= 0.8; i++) { await esperar(200); andou = await T(pagina, 'posicao'); }
    conferir(Math.hypot(andou[0] - inicio[0], andou[2] - inicio[2]) > 0.8, 'o analógico anda com o personagem', { inicio, andou });
    await T(pagina, 'avancar', 22); // ~90 m andando: cruza a borda de um pedaço
    await pg(pagina, () => window.PulsyGame.onAxis(0, 0));
    const longe = await T(pagina, 'posicao');
    const ped1 = await T(pagina, 'pedacos');
    conferir(Math.hypot(longe[0] - inicio[0], longe[2] - inicio[2]) > 50, 'andou dezenas de metros', longe);
    conferir(ped1.gerados > ped0.gerados && ped1.descartados > 0 && ped1.total <= 25, 'o mundo gera e descarta pedaços ao andar', { ped0, ped1 });
    await capturar(pagina, 'jogando.png');
    const g0 = (await pg(pagina, () => window.__aguaParada.info())).geometrias;
    await T(pagina, 'teleportar', 300, 120);
    await T(pagina, 'teleportar', -760, 700);
    const g1 = (await pg(pagina, () => window.__aguaParada.info())).geometrias;
    conferir(g1 <= g0 + 1, 'descartar pedaço libera a geometria (dispose)', { g0, g1 });

    // orçamento de desenho no pior giro, em 3ª pessoa, na qualidade alta (a que desenha mais longe)
    const pior = {};
    for (const lugar of [[-760, 700], [-300, -700], [0, 0]]) {
      await T(pagina, 'teleportar', lugar[0], lugar[1]);
      const v = await T(pagina, 'varrer', 'alta');
      pior.desenhos = Math.max(pior.desenhos || 0, v.desenhos); pior.triangulos = Math.max(pior.triangulos || 0, v.triangulos);
    }
    // a casa do sítio nasce e some com o pedaço dela
    const semCasa = await pg(pagina, () => window.__PULSY_TEST__.construcoes()); // em (0, 0) o pedaço do sítio já foi descartado
    await T(pagina, 'teleportar', -699, 573); // de frente para a porta, olhando para o norte
    await esperar(250);
    const casa = await pg(pagina, () => window.__PULSY_TEST__.construcoes());
    conferir(semCasa.ativas === 0 && casa.ativas === 1 && casa.noPedaco && casa.triangulos > 300 && casa.triangulos < 11000 && Math.abs(casa.y - casa.chao - 0.1) < 0.01,
      'a casa do sítio é uma malha fundida, assentada no chão, criada e descartada com o pedaço', { semCasa, casa });
    await capturar(pagina, 'casa-sitio.png');
    await T(pagina, 'teleportar', -760, 700);
    conferir(pior.desenhos <= 48 && pior.triangulos <= 55000, `orçamento: pior giro com ${pior.desenhos} chamadas e ${pior.triangulos} triângulos (teto da média: 48 e 55 mil)`, pior);

    // correr (B segurado) é mais rápido que andar; B nunca pausa
    const p1 = await T(pagina, 'posicao');
    await pg(pagina, () => window.PulsyGame.onAxis(0, -1));
    await T(pagina, 'avancar', 2);
    const p2 = await T(pagina, 'posicao');
    await pg(pagina, () => window.PulsyGame.onButton('b', true));
    await T(pagina, 'avancar', 2);
    const p3 = await T(pagina, 'posicao');
    await pg(pagina, () => { window.PulsyGame.onButton('b', false); window.PulsyGame.onAxis(0, 0); });
    const dAndar = Math.hypot(p2[0] - p1[0], p2[2] - p1[2]); const dCorrer = Math.hypot(p3[0] - p2[0], p3[2] - p2[2]);
    conferir(dCorrer > dAndar * 1.3 && await estadoDe(pagina) === 'jogando', 'Ⓑ segurado corre e não pausa', { dAndar, dCorrer });
    await T(pagina, 'avancar', 1);
    const chao = (await T(pagina, 'posicao'))[1];
    // toque curto contra segurar no mesmo botão: Ⓨ curto pula (ao soltar), Ⓨ segurado troca a câmera
    const camAntes = (await T(pagina, 'olhar')).cam;
    await pg(pagina, () => window.PulsyGame.onButton('y', true));
    await T(pagina, 'avancar', 0.1);
    const antesDeSoltar = (await T(pagina, 'posicao'))[1];
    await pg(pagina, () => window.PulsyGame.onButton('y', false));
    await T(pagina, 'avancar', 0.25);
    const curto = { y: (await T(pagina, 'posicao'))[1], cam: (await T(pagina, 'olhar')).cam };
    conferir(curto.y > chao + 0.4 && Math.abs(antesDeSoltar - chao) < 0.05 && curto.cam === camAntes, 'Ⓨ curto pula ao soltar e não troca a câmera', { chao, antesDeSoltar, curto });
    await T(pagina, 'avancar', 1.5);
    const chao2 = (await T(pagina, 'posicao'))[1];
    await pg(pagina, () => window.PulsyGame.onButton('y', true));
    await T(pagina, 'avancar', 0.4);
    const aos400 = (await T(pagina, 'olhar')).cam;
    await T(pagina, 'avancar', 0.2);
    const aos600 = (await T(pagina, 'olhar')).cam;
    await pg(pagina, () => window.PulsyGame.onButton('y', false));
    await T(pagina, 'avancar', 0.25);
    const longo = { y: (await T(pagina, 'posicao'))[1], cam: (await T(pagina, 'olhar')).cam };
    conferir(aos400 === camAntes && aos600 !== camAntes && Math.abs(longo.y - chao2) < 0.05, 'Ⓨ segurado 500 ms troca a câmera e não pula (toque e segurar dão ações diferentes)', { camAntes, aos400, aos600, chao2, longo });
    await pg(pagina, () => window.PulsyGame.onButton('y', true));
    await T(pagina, 'avancar', 0.6);
    await pg(pagina, () => window.PulsyGame.onButton('y', false));
    // Ⓑ curto agacha (anda mais devagar) e não corre; Ⓐ atira e não pula
    await pg(pagina, () => window.PulsyGame.onButton('a', true));
    await T(pagina, 'avancar', 0.25);
    await pg(pagina, () => window.PulsyGame.onButton('a', false));
    conferir(Math.abs((await T(pagina, 'posicao'))[1] - chao2) < 0.05, 'Ⓐ (atirar) não pula mais');
    await pg(pagina, () => window.PulsyGame.onButton('b', true));
    await T(pagina, 'avancar', 0.1);
    await pg(pagina, () => window.PulsyGame.onButton('b', false));
    const ag0 = await T(pagina, 'posicao');
    await pg(pagina, () => window.PulsyGame.onAxis(0, -1));
    await T(pagina, 'avancar', 2);
    const ag1 = await T(pagina, 'posicao');
    await pg(pagina, () => window.PulsyGame.onAxis(0, 0));
    const dAgachado = Math.hypot(ag1[0] - ag0[0], ag1[2] - ag0[2]);
    conferir(dAgachado < dAndar * 0.8 && dAgachado > 0.5, 'Ⓑ curto agacha (anda mais devagar que em pé)', { dAndar, dAgachado });
    await pg(pagina, () => window.PulsyGame.onButton('b', true));
    await T(pagina, 'avancar', 0.1);
    await pg(pagina, () => window.PulsyGame.onButton('b', false));
    await T(pagina, 'avancar', 0.5);

    // câmera: Y alterna 1ª e 3ª pessoa; em 1ª o corpo não aparece
    const c0 = await T(pagina, 'olhar');
    await pg(pagina, () => window.PulsyGame.onButton('y', true));
    await T(pagina, 'avancar', 0.6);
    await pg(pagina, () => window.PulsyGame.onButton('y', false));
    const c1 = await T(pagina, 'olhar');
    conferir(c0.cam === 3 && c1.cam === 1 && c1.corpoVisivel === false, 'Ⓨ segurado troca para a 1ª pessoa e esconde o corpo', { c0, c1 });
    await capturar(pagina, 'primeira-pessoa.png');
    await pg(pagina, () => window.PulsyGame.onAxisRight(1, 0.6));
    await T(pagina, 'avancar', 0.5);
    await pg(pagina, () => window.PulsyGame.onAxisRight(0, 0));
    const c2 = await T(pagina, 'olhar');
    conferir(Math.abs(c2.yaw - c1.yaw) > 0.5 && c2.pitch > c1.pitch + 0.2, 'o analógico direito olha (yaw e pitch)', { c1, c2 });
    await pg(pagina, () => window.PulsyGame.onButton('y', true));
    await T(pagina, 'avancar', 0.6);
    await pg(pagina, () => window.PulsyGame.onButton('y', false));
    conferir((await T(pagina, 'olhar')).cam === 3, 'Ⓨ segurado volta para a 3ª pessoa');

    await botao(pagina, 'start');
    conferir(await esperarEstado(pagina, ['pausa'], 2000) === 'pausa', '+ pausa');
    const pausaTxt = await pg(pagina, () => document.getElementById('tela').textContent);
    conferir(['Continuar', 'Opções', 'Como jogar', 'Recomeçar', 'Menu', 'Rodovia', 'Dia 1'].every((x) => pausaTxt.includes(x)) && !/[Ⓐ-Ⓩ]|tela cheia/i.test(pausaTxt), 'a pausa tem os itens, o dia e a região, e não fala dos botões do Console', pausaTxt);
    await capturar(pagina, 'pausa.png');
    const cabe = await pg(pagina, () => { const c = document.querySelector('#tela .caixa'); return { rola: c.scrollHeight - c.clientHeight, alto: c.getBoundingClientRect().bottom, tela: innerHeight }; });
    conferir(cabe.rola <= 1 && cabe.alto <= cabe.tela, 'a pausa cabe inteira na tela', cabe);
    await botao(pagina, 'down');
    conferir(await pg(pagina, () => document.querySelector('#tela li.foco').getAttribute('data-i')) === '1', '↓ navega na pausa');
    await botao(pagina, 'b');
    conferir(await esperarEstado(pagina, ['jogando'], 2000) === 'jogando', 'Ⓑ fecha a pausa (B nunca pausa)');
    await botao(pagina, 'b', 300);
    conferir(await estadoDe(pagina) === 'jogando', 'Ⓑ segurado no jogo não pausa');
    await botao(pagina, 'start');
    await esperarEstado(pagina, ['pausa'], 2000);
    await botao(pagina, 'start');
    conferir(await esperarEstado(pagina, ['jogando'], 2000) === 'jogando', '+ fecha a pausa');

    await pg(pagina, () => window.PulsyGame.onPause(true));
    conferir(await estadoDe(pagina) === 'aguardando', 'onPause(true) congela o jogo');
    await pg(pagina, () => window.PulsyGame.onPause(false));
    await esperar(300);
    conferir(await estadoDe(pagina) === 'aguardando', 'onPause(false) volta PAUSADO ("Toque para seguir")');
    conferir(/^Toque para seguir$/.test(await pg(pagina, () => { const e = document.getElementById('seguir'); return getComputedStyle(e).display !== 'none' ? e.textContent : ''; })), '"Toque para seguir" aparece');
    await capturar(pagina, 'seguir.png');
    await botao(pagina, 'b');
    conferir(await estadoDe(pagina) === 'aguardando', 'o B não retoma');
    await botao(pagina, 'a');
    conferir(await esperarEstado(pagina, ['jogando'], 2000) === 'jogando', 'o A de um controle físico segue');
    await pg(pagina, () => { window.PulsyGame.onPause(true); window.PulsyGame.onPause(false); });
    await esperarEstado(pagina, ['aguardando'], 2000);
    await pagina.mouse.click(420, 300);
    conferir(await esperarEstado(pagina, ['jogando'], 2000) === 'jogando', 'um toque na tela segue');

    // os botões de toque: o Console esconde os do cartucho com !important; o jogo tem de vencer
    conferir(await visivel('#toque') === 'block', 'os botões de toque do jogo aparecem, mesmo com o Console mandando esconder');
    const alvos = await pg(pagina, () => [...document.querySelectorAll('#toque .botao')].map((b) => { const r = b.getBoundingClientRect(); return { b: b.getAttribute('data-pulsy-button'), acao: b.getAttribute('data-acao'), x1: r.left, y1: r.top, x2: r.right, y2: r.bottom, fonte: parseFloat(getComputedStyle(b).fontSize), visivel: r.width > 0 }; }));
    const aVista = alvos.filter((a) => a.visivel);
    conferir(aVista.length >= 8 && aVista.every((a) => Math.min(a.x2 - a.x1, a.y2 - a.y1) >= 44 && a.fonte >= 12) && ['a', 'b', 'y', 'l', 'start', 'select'].every((b) => aVista.some((a) => a.b === b)) && ['pular', 'agachar', 'mirar', 'recarregar', 'camera', 'mochila'].every((n) => aVista.some((a) => a.acao === n)),
      'botões de toque a pé (atirar, mirar, recarregar, agachar, pular, câmera, mochila, pausa) com 44 px ou mais e texto de 12 px', aVista);
    const colisoes = [];
    for (let i = 0; i < aVista.length; i++) for (let j = i + 1; j < aVista.length; j++) { const p = aVista[i], q = aVista[j]; if (p.x1 < q.x2 + 8 && q.x1 < p.x2 + 8 && p.y1 < q.y2 + 8 && q.y1 < p.y2 + 8) colisoes.push([p.acao || p.b, q.acao || q.b]); }
    conferir(colisoes.length === 0 && aVista.every((a) => a.x1 >= 0 && a.y1 >= 0 && a.x2 <= 828 && a.y2 <= 411), 'em 828 × 411 os botões de toque não se sobrepõem (8 px de folga) e cabem na tela', colisoes);
    conferir(alvos.some((a) => a.acao === 'interagir' && a.b === 'x' && !a.visivel), 'a ação contextual (Ⓧ) existe e fica escondida sem alvo');
    await capturar(pagina, 'jogando-tela-cheia.png');
    const o0 = await T(pagina, 'olhar');
    await pagina.mouse.move(600, 200); await pagina.mouse.down(); await pagina.mouse.move(680, 240, { steps: 4 }); await pagina.mouse.move(720, 250, { steps: 2 }); await pagina.mouse.up();
    await T(pagina, 'avancar', 0.1);
    const o1 = await T(pagina, 'olhar');
    conferir(Math.abs(o1.yaw - o0.yaw) > 0.3 && Math.abs(o1.pitch - o0.pitch) > 0.1, 'tela cheia: arrastar na metade direita olha (yaw e pitch)', { o0, o1 });
    // dedos de verdade são ponteiros 'touch': manche flutuante na metade esquerda, olhar na direita
    const dedo = (tipo, id, x, y) => pg(pagina, ([tp, i, cx, cy]) => document.getElementById('toque').dispatchEvent(new PointerEvent(tp, { pointerId: i, pointerType: 'touch', clientX: cx, clientY: cy, bubbles: true, cancelable: true })), [tipo, id, x, y]);
    if (await pg(pagina, () => window.__PULSY_TEST__.jogador().agachado)) { await botao(pagina, 'b', 120); await T(pagina, 'avancar', 0.2); }
    const d0 = { pos: await T(pagina, 'posicao'), olhar: await T(pagina, 'olhar') };
    await dedo('pointerdown', 11, 160, 260); await dedo('pointermove', 11, 160, 200);
    const mancheVisivel = await visivel('#manche');
    await dedo('pointerdown', 12, 600, 200); await dedo('pointermove', 12, 660, 170);
    await T(pagina, 'avancar', 1);
    await dedo('pointerup', 11, 160, 200); await dedo('pointerup', 12, 660, 170);
    const d1 = { pos: await T(pagina, 'posicao'), olhar: await T(pagina, 'olhar') };
    conferir(mancheVisivel === 'block' && Math.hypot(d1.pos[0] - d0.pos[0], d1.pos[2] - d0.pos[2]) > 2 && await visivel('#manche') === 'none', 'tela cheia: o manche flutuante (dedo na metade esquerda) anda', { mancheVisivel, d0, d1 });
    conferir(Math.abs(d1.olhar.yaw - d0.olhar.yaw) > 0.25 && d1.olhar.pitch < d0.olhar.pitch - 0.1, 'tela cheia: o segundo dedo, na direita, olha ao mesmo tempo', { d0: d0.olhar, d1: d1.olhar });
    await T(pagina, 'avancar', 0.5);
    const d2 = await T(pagina, 'posicao');
    await T(pagina, 'avancar', 0.5);
    const d3 = await T(pagina, 'posicao');
    conferir(Math.hypot(d3[0] - d2[0], d3[2] - d2[2]) < 0.05, 'soltar o manche para o personagem', { d2, d3 });
    await pagina.click('#toque .botao.cam');
    await T(pagina, 'avancar', 0.1);
    conferir((await T(pagina, 'olhar')).cam === 1, 'tela cheia: o botão de câmera troca para a 1ª pessoa');
    await pagina.click('#toque .botao.cam');
    await T(pagina, 'avancar', 0.1);
    conferir((await T(pagina, 'olhar')).cam === 3, 'tela cheia: e volta para a 3ª');
    const tq0 = (await T(pagina, 'posicao'))[1];
    await pagina.click('#toque .botao.y');
    await T(pagina, 'avancar', 0.25);
    conferir((await T(pagina, 'posicao'))[1] > tq0 + 0.4, 'tela cheia: o botão Pular pula na hora');
    await T(pagina, 'avancar', 1.5);
    await pagina.click('#toque .botao.mais');
    conferir(await esperarEstado(pagina, ['pausa'], 2000) === 'pausa', 'tela cheia: o + de toque pausa');
    conferir(!/tela cheia/i.test(await textoDaTela(pagina)), 'a pausa não oferece sair da tela cheia (o Voltar do Android faz isso)');
    await pagina.click('#tela li[data-i="0"]');
    conferir(await esperarEstado(pagina, ['jogando'], 2000) === 'jogando', '"Continuar" tocado fecha a pausa');

    // voltar à cabine no meio do jogo: grava, para, mostra a porta; de volta, espera um toque
    await pg(pagina, () => localStorage.removeItem('agua-parada.partida.v1'));
    await jogo.telaCheia(false);
    const cabine = { estado: await estadoDe(pagina), texto: await textoDaTela(pagina), gravou: await pg(pagina, () => !!localStorage.getItem('agua-parada.partida.v1')), cabe: await pg(pagina, () => { const r = document.querySelector('.toque-aqui').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }) };
    conferir(cabine.estado === 'porta' && /Toque para voltar ao jogo/.test(cabine.texto) && cabine.gravou && cabine.cabe, 'voltar à cabine grava, para o jogo e mostra "Toque para voltar ao jogo"', cabine);
    await capturar(pagina, 'porta-volta-cabine.png');
    await botao(pagina, 'a');
    conferir(await estadoDe(pagina) === 'porta', 'o A do Console não retoma na cabine');
    await pagina.mouse.click(200, 200);
    await jogo.telaCheia(true);
    conferir(await esperarEstado(pagina, ['aguardando'], 3000) === 'aguardando' && await visivel('#seguir') !== 'none', 'de volta à tela cheia fica em "Toque para seguir"');
    await pagina.mouse.click(420, 300);
    conferir(await esperarEstado(pagina, ['jogando'], 2000) === 'jogando', 'e um toque segue');

    // − liga e desliga o som e nunca começa nem pausa
    await botao(pagina, 'select');
    conferir(await estadoDe(pagina) === 'jogando', '− alterna o som sem pausar');
    await botao(pagina, 'select');

    // save pelos sistemas: posição, rumo e câmera
    await T(pagina, 'teleportar', -415, 255);
    await pg(pagina, () => window.PulsyGame.onButton('y', true));
    await T(pagina, 'avancar', 0.6);
    await pg(pagina, () => window.PulsyGame.onButton('y', false));
    const antesSalvar = { pos: await T(pagina, 'posicao'), olhar: await T(pagina, 'olhar') };
    const info = await pg(pagina, () => window.__aguaParada.info());
    const sessao = await pg(pagina, () => window.PulsyGame.saveSession());
    conferir(sessao && sessao.exact === true && /^Dia 1 · Vila do Entroncamento$/.test(sessao.summary), 'saveSession devolve ponto exato e resumo "Dia 1 · região"', sessao);
    const chaves = await pg(pagina, () => Object.keys(localStorage));
    conferir(chaves.includes('agua-parada.partida.v1') && chaves.includes('agua-parada.prefs.v1'), 'partida e preferências em chaves separadas', chaves);
    const salvo = await pg(pagina, () => { const s = localStorage.getItem('agua-parada.partida.v1'); return { bytes: s.length, d: JSON.parse(s) }; });
    conferir(salvo.d.versao === 1 && salvo.d.semente === 20261211 && salvo.d.sistemas && salvo.d.sistemas.jogador && Math.abs(salvo.d.sistemas.jogador.p[0] + 415) < 1 && salvo.d.sistemas.jogador.cam === 1 && salvo.bytes < 60000,
      'o save guarda a posição, o rumo e a câmera pelos sistemas', salvo);

    // "Salvar e sair" → reabrir → "Continuar": o Console chama resumeSession na cabine, logo depois de carregar.
    await pagina.setViewportSize(CABINE);
    await pagina.reload({ waitUntil: 'load' });
    conferir(await pg(pagina, () => window.PulsyGame.resumeSession()) === true, 'resumeSession() aceita na cabine, mesmo antes de terminar de carregar');
    await esperarEstado(pagina, ['porta', 'erro']);
    conferir(await estadoDe(pagina) === 'porta' && /Toque para voltar ao jogo/.test(await textoDaTela(pagina)), 'e o pedido espera na porta', await textoDaTela(pagina));
    conferir(await jogo.entrar(['aguardando']) === 'aguardando', 'Continuar volta pausado com "Toque para seguir"');
    const depois = { pos: await T(pagina, 'posicao'), olhar: await T(pagina, 'olhar') };
    conferir(Math.hypot(depois.pos[0] - antesSalvar.pos[0], depois.pos[2] - antesSalvar.pos[2]) < 0.05 && depois.olhar.cam === 1
      && Math.abs(depois.olhar.yaw - antesSalvar.olhar.yaw) < 0.02 && Math.abs(depois.olhar.rumo - antesSalvar.olhar.rumo) < 0.02,
    'retomou no mesmo ponto, com o mesmo rumo e a mesma câmera', { antesSalvar, depois });
    conferir((await T(pagina, 'pedacos')).total === 25, 'o mundo em volta do ponto salvo já está gerado');
    await capturar(pagina, 'retomada.png');
    await pagina.mouse.click(420, 300);
    conferir(await esperarEstado(pagina, ['jogando'], 2000) === 'jogando', 'um toque segue depois de retomar');

    // save corrompido é recusado; newSession apaga a partida e mantém as preferências
    await pg(pagina, () => window.PulsyGame.saveSession());
    await pg(pagina, () => localStorage.setItem('agua-parada.partida.v1', '{"versao":1,"sistemas":{"jogador":{"p":["x"]}}}'));
    conferir(await pg(pagina, () => window.PulsyGame.resumeSession()) === false, 'resumeSession() recusa save corrompido');
    await pg(pagina, () => window.PulsyGame.newSession());
    const depoisNovo = await pg(pagina, () => Object.keys(localStorage));
    conferir(depoisNovo.some((k) => /prefs/.test(k)) && !depoisNovo.some((k) => /partida/.test(k)) && await estadoDe(pagina) === 'titulo', 'newSession() apaga a partida e mantém as preferências', depoisNovo);
    // newSession() na cabine: o pedido também espera a porta
    await pagina.setViewportSize(CABINE);
    await pagina.reload({ waitUntil: 'load' });
    await pg(pagina, () => window.PulsyGame.newSession());
    conferir(await jogo.entrar() === 'titulo' && !/Continuar/.test(await textoDaTela(pagina)), 'newSession() na cabine leva ao título sem partida');

    console.log(`  · desenho: ${info.desenhos} chamadas, ${info.triangulos} triângulos, ${info.pedacos} pedaços, qualidade ${info.qualidade}, pr ${info.pr}`);
  }
  await limpo();
  await jogo.fechar();
}

// ── 2. a reserva: o Console não tem ou não abre a tela cheia ─────────────────────────────────
for (const caso of [
  { nome: 'app antigo, sem __pulsyScreen', ponte: 'delete window.__pulsyScreen; window.__pulsyConsole.version = 3;', porta: false },
  { nome: 'o Console não responde ao pedido', ponte: '', porta: true },
]) {
  console.log(`\n[Reserva · ${caso.nome} · 420×370]`);
  jogo = await abrir({ ponte: caso.ponte });
  const pagina = jogo.pagina;
  if (caso.porta) {
    await esperarEstado(pagina, ['porta', 'erro']);
    await esperar(1500);
    await pagina.mouse.click(200, 200);
    await esperar(1500);
    conferir(await estadoDe(pagina) === 'porta', 'espera o Console por 2,5 s');
  }
  conferir(await esperarEstado(pagina, ['titulo', 'erro'], 20000) === 'titulo', 'abre o título na área que tem', await estadoDe(pagina));
  await esperar(400);
  await capturar(pagina, `reserva-titulo-${caso.porta ? 'recusada' : 'antigo'}.png`);
  await pagina.click('#tela li[data-i="0"]');
  conferir(await esperarEstado(pagina, ['jogando'], 6000) === 'jogando', 'dá para começar por toque');
  const r = await pg(pagina, () => {
    const b = [...document.querySelectorAll('#toque .botao')].map((x) => x.getBoundingClientRect()).filter((x) => x.width > 0);
    return { toque: getComputedStyle(document.getElementById('toque')).display, n: b.length, cabem: b.every((x) => x.left >= 0 && x.top >= 0 && x.right <= innerWidth && x.bottom <= innerHeight), menor: Math.min(...b.map((x) => Math.min(x.width, x.height))) };
  });
  conferir(r.toque === 'block' && r.n >= 8 && r.cabem && r.menor >= 40, 'os botões do jogo aparecem dentro do Console, encolhidos e inteiros na tela', r);
  await capturar(pagina, `reserva-jogando-${caso.porta ? 'recusada' : 'antigo'}.png`);
  await pagina.click('#toque .botao.mais');
  conferir(await esperarEstado(pagina, ['pausa'], 2000) === 'pausa', 'e a pausa abre');
  await limpo();
  await jogo.fechar();
}

// ── 3. no navegador comum (sem Console): toque, mouse e teclado ──────────────────────────────
{
  console.log('\n[Navegador · 800×450, sem Console]');
  jogo = await abrir({ largura: 800, altura: 450, escala: 1, console: false });
  const pagina = jogo.pagina;
  const estado = await esperarEstado(pagina, ['titulo', 'porta', 'erro']);
  conferir(estado === 'titulo', 'fora do Console não há porta: abre direto no título', estado);
  if (estado === 'titulo') {
    await esperar(400);
    await pagina.keyboard.press('Space');
    conferir(await esperarEstado(pagina, ['jogando'], 3000) === 'jogando', 'Espaço começa (teclado)');
    const toque = await pg(pagina, () => getComputedStyle(document.getElementById('toque')).display);
    conferir(toque !== 'none', 'controles de toque aparecem fora do Console', toque);
    const a0 = await T(pagina, 'posicao');
    await pagina.keyboard.down('KeyW'); let a1 = a0;
    for (let i = 0; i < 25 && Math.hypot(a1[0] - a0[0], a1[2] - a0[2]) <= 0.5; i++) { await esperar(200); a1 = await T(pagina, 'posicao'); }
    await pagina.keyboard.up('KeyW');
    conferir(Math.hypot(a1[0] - a0[0], a1[2] - a0[2]) > 0.5, 'W anda (teclado)', { a0, a1 });
    await pagina.keyboard.down('KeyV'); await T(pagina, 'avancar', 0.1); await pagina.keyboard.up('KeyV');
    conferir((await T(pagina, 'olhar')).cam === 1, 'V troca a câmera (teclado)');
    const m0 = await T(pagina, 'olhar');
    await pagina.mouse.move(300, 200); await pagina.mouse.down(); await pagina.mouse.move(400, 230, { steps: 4 }); await pagina.mouse.up();
    await T(pagina, 'avancar', 0.1);
    const m1 = await T(pagina, 'olhar');
    conferir(Math.abs(m1.yaw - m0.yaw) > 0.3 && Math.abs(m1.pitch - m0.pitch) > 0.05, 'arrastar o mouse olha', { m0, m1 });
    await capturar(pagina, 'jogando-navegador.png');
    await pagina.keyboard.press('KeyP');
    conferir(await esperarEstado(pagina, ['pausa'], 2000) === 'pausa', 'P pausa (teclado)');
    await pagina.keyboard.press('Escape');
    conferir(await esperarEstado(pagina, ['jogando'], 2000) === 'jogando', 'Esc fecha a pausa');
    await esperar(150);
    await pagina.keyboard.press('Escape');
    conferir(await esperarEstado(pagina, ['pausa'], 2000) === 'pausa', 'Esc pausa no jogo (teclado)');
    await pagina.keyboard.press('Escape');
    conferir(await esperarEstado(pagina, ['jogando'], 2000) === 'jogando', 'Esc fecha a pausa de novo');
    const tecY = (await T(pagina, 'posicao'))[1];
    await pagina.keyboard.down('Space'); await T(pagina, 'avancar', 0.25); await pagina.keyboard.up('Space');
    conferir((await T(pagina, 'posicao'))[1] > tecY + 0.4, 'Espaço pula (teclado)');
  }
  await limpo();
  await jogo.fechar();
}
terminar('testar');
