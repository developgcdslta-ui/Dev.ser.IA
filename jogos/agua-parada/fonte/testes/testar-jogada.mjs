#!/usr/bin/env node
// Uma jogada de ponta a ponta no jogo junto: abrir porta pelo botão, morrer, acordar e salvar.
import { abrir, conferir, terminar, esperar } from './comum.mjs';
const j = await abrir({ largura: 828, altura: 411 }); await j.comecar();
const pg = j.pg, T = (n, ...a) => pg(([x, y]) => window.__aguaParada.teste[x](...y), [n, a]);
await pg(() => { const a = window.__PULSY_TEST__.afogados; a.ambiente(false); a.limpar(); });
// Nada compila no meio do jogo: o primeiro tiro e o primeiro Afogado custavam 158 e 139 ms num PC.
const programas = () => pg(() => window.__aguaParada.info().programas), prog0 = await programas();
await T('olharPara', 0, 0.1, 1); await pg(() => window.PulsyGame.onButton('a', true)); await T('avancar', 0.1); await pg(() => window.PulsyGame.onButton('a', false)); await T('olharPara', 0, 0.1, 1);
await pg(() => { const q = window.__aguaParada.teste.posicao(); window.__PULSY_TEST__.afogados.por('andarilho', q[0], q[2] - 5, 0); }); await T('avancar', 0.1); await T('olharPara', 0, 0.1, 3);
const prog1 = await programas(); conferir(prog0 > 5 && prog1 === prog0, 'o primeiro tiro e o primeiro Afogado não compilam programa de vídeo', { prog0, prog1 });
await pg(() => window.__PULSY_TEST__.afogados.limpar());
await T('teleportar', -697, 540); await T('avancar', 0.5); await pg(() => window.__PULSY_TEST__.cenario.terminar()); // a casa nasce aos poucos, na folga do quadro
const ps = await pg(() => window.__PULSY_TEST__.predios.portas());

const p = ps[0];
await pg(([x, z]) => { const t = window.__aguaParada.teste; t.teleportar(x, z + 1.2); t.olharPara(0, 0.1, 1); t.avancar(0.3); }, [p.x, p.z]);
const b = await pg(() => { const e = document.querySelector('[data-acao="interagir"]'), r = e.getBoundingClientRect(); return { oculto: e.hidden, txt: e.textContent, x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
conferir(!b.oculto, 'perto da porta aparece o botão', b);
const estadoPorta = (id) => pg((i) => window.__PULSY_TEST__.predios.portas().find((q) => q.id === i), id);
const a0 = await estadoPorta(p.id);
await j.pagina.mouse.click(b.x, b.y); await T('avancar', 0.6);
const a1 = await estadoPorta(p.id);
conferir(a0.aberta !== a1.aberta, 'o toque abre ou fecha a porta, uma vez só', { a0, a1 });

// ── o saque nos móveis de verdade da casa do sítio ──
const moveis = (await pg(() => window.__PULSY_TEST__.recipientes.lista())).filter((r) => r.predio === 'casa-do-sitio');
const botaoX = () => pg(() => { const e = document.querySelector('[data-acao="interagir"]'), r = e.getBoundingClientRect(); return { txt: e.hidden ? '' : e.textContent.trim(), x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
// Fica de frente para o móvel, num lugar em que o corpo cabe.
const diante = async (r, quer = /vasculhar/i) => {
  for (const d of [0.9, 1.2, 0.7]) for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, x = r.x + Math.sin(a) * d, z = r.z + Math.cos(a) * d;
    await pg(([x, z, a]) => { const t = window.__aguaParada.teste; t.teleportar(x, z); t.olharPara(a, -0.2, 1); t.avancar(0.25); }, [x, z, a]);
    const b = await botaoX(); if (quer.test(b.txt)) return b;
  }
  return null;
};
const antes = await pg(() => window.__PULSY_TEST__.saque.estado().abertos), semBotao = [], tipos = [];
for (const r of moveis) {
  const b = await diante(r); if (!b || !/vasculhar/i.test(b.txt)) { semBotao.push([r.id, b && b.txt]); continue; }
  await j.pagina.mouse.click(b.x, b.y); await T('avancar', 3.6); await esperar(250);
  if (await pg(() => window.__aguaParada.estado()) !== 'mochila') { semBotao.push([r.id, 'não abriu']); continue; }
  if (!tipos.length) await j.capturar('saque-casa.png');
  tipos.push(r.tipo);
  const tudo = await pg(() => { const q = document.querySelector('.m-tudo').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
  await esperar(450); await j.pagina.mouse.click(tudo[0], tudo[1]); await esperar(150);
  if (await pg(() => window.__aguaParada.estado()) === 'mochila') { await j.botao('b'); await esperar(150); }
}
conferir(moveis.length >= 3 && !semBotao.length, `os ${moveis.length} móveis da casa do sítio se vasculham pelo botão (${tipos.join(', ')})`, semBotao);
const tem = await pg(() => ['agua-limpa', 'atadura', 'mochila-escolar'].map((i) => window.__PULSY_TEST__.inventario.conta(i)));
conferir(tem.every((n) => n > 0), 'e a casa rendeu água, atadura e mochila', tem);
await pg(() => { window.PulsyGame.saveSession(); window.PulsyGame.resumeSession(); }); await esperar(600); await j.botao('a'); await esperar(500);
const depois = await pg(() => window.__PULSY_TEST__.saque.estado().abertos), volta = moveis[0] ? await diante(moveis[0], /vazio|abrir/i) : null, denovo = moveis[0] ? await diante(moveis[0]) : 1;
conferir(depois === antes + tipos.length && volta && !denovo, 'ao recarregar, o que já foi vasculhado continua vasculhado', { antes, depois, volta });
await pg(() => window.__PULSY_TEST__.sobrevivencia.definir(5, 100));
await pg(() => { for (let i = 0; i < 3; i++) { window.__PULSY_TEST__.sobrevivencia.ferir(50, 'andarilho'); window.__aguaParada.teste.avancar(1); } });
await esperar(1500); conferir(await j.pg(() => window.__aguaParada.estado()) === 'morte' || /morte|fim/.test(await j.pg(() => window.__aguaParada.estado())), 'morre', await j.pg(() => window.__aguaParada.estado()));
await j.botao('a'); await esperar(1500);
const pos = await T('posicao'); conferir(Math.hypot(pos[0] + 760, pos[2] - 700) < 8, 'acorda junto ao comboio', pos);
conferir(await j.pg(() => window.__aguaParada.estado()) === 'aguardando', 'volta pausado', await j.pg(() => window.__aguaParada.estado()));
await j.botao('a'); await esperar(500); conferir(await j.pg(() => window.__aguaParada.estado()) === 'jogando', 'e segue', await j.pg(() => window.__aguaParada.estado()));
const s = await pg(() => { const r = window.PulsyGame.saveSession(); let n = 0; for (let i = 0; i < localStorage.length; i++) n += localStorage.getItem(localStorage.key(i)).length; return { r, n }; });
conferir(s.r.exact === true && s.n < 60000, 'o save é exato e pequeno', s); conferir(j.erros.length === 0, 'sem erros', j.erros);
await j.fechar(); terminar('jogada');
