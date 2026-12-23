#!/usr/bin/env node
/**
 * Fotos das peças da base (57-malhas-base), na luz do jogo: a galeria e uma cabana montada.
 *
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/fotos-base.mjs --capturas <pasta>
 *     opções: --cartucho <arquivo>  --qualidade media  --nivel 0|1|2  --so paredes,chao,defesa,funcional,cabana,dentro  --hora 16.5
 */
import { abrir, opcao } from './comum.mjs';
const so = opcao('--so') ? opcao('--so').split(',') : null, nivel = Number(opcao('--nivel') || 0), hora = Number(opcao('--hora') || 16.5);
const jogo = await abrir({ largura: 828, altura: 411, escala: 1.75 });
const { pg } = jogo;
await jogo.comecar(); await jogo.telaCheia(true);
await jogo.pagina.addStyleTag({ content: '#hud,#toque,[data-pulsy-touch-controls],#regiao-placa,#aviso,#vazio{visibility:hidden !important}' });
await pg(([q, h]) => { const t = window.__aguaParada.teste, W = window.__PULSY_TEST__; W.afogados.ambiente(false); W.afogados.limpar(); t.qualidade(q); W.clima.fixar(h, 0); t.teleportar(-700, 582); t.desligar('jogador'); t.desligar('vegetacao'); t.desligar('capim'); t.desligar('arma'); t.desligar('mao-'); }, [opcao('--qualidade') || 'media', hora]);
const X = -714, Z = 560;
const GRUPOS = {
  paredes: [['parede-de-madeira', 0], ['parede-de-madeira', 1], ['parede-de-madeira', 2], ['parede-de-metal', 0], ['parede-de-metal', 1], ['parede-de-tijolo', 0], ['parede-de-tijolo', 1], ['meia-parede-de-madeira', 0]],
  aberturas: [['janela-de-madeira', 0], ['janela-de-metal', 0], ['vao-de-madeira', 0], ['vao-de-madeira', 0, 'porta-de-madeira'], ['vao-de-metal', 0, 'porta-de-metal'], ['portao-de-garagem', 0]],
  chao: [['fundacao-de-madeira', 0], ['fundacao-de-concreto', 0], ['piso-de-madeira', 0], ['piso-de-metal', 0], ['rampa-de-madeira', 0]],
  telhados: [['telhado-de-madeira', 0], ['telhado-de-madeira', 1], ['telhado-de-metal', 0], ['telhado-de-metal', 1], ['piso-de-metal', 1], ['fundacao-de-madeira', 1]],
  defesa: [['escada-de-madeira', 0], ['escada-de-mao', 0], ['cerca-de-madeira', 0], ['cerca-de-arame', 0], ['cerca-farpada', 0], ['barricada', 0], ['armadilha-de-espinhos', 0], ['armadilha-de-espinhos', 9]],
  funcional: [['bau', 0], ['cama', 0], ['fogueira', 0], ['bancada', 0], ['bancada-mecanica', 0]],
  mecanica: [['bancada-mecanica', 0], ['bancada', 0]],
  aparelhos: [['coletor-de-chuva', 0], ['purificador', 0], ['gerador', 0], ['holofote', 0]],
};
function cabana(n) {
  const L = [], p = (id, x, y, z, g = 0, v = 0) => L.push([id, v, n, x, y, z, g]);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { p(k + i < 2 ? 'fundacao-de-madeira' : 'fundacao-de-madeira', i * 2, 0, k * 2, 0, i + k); }
  for (let i = 0; i < 3; i++) { p('telhado-de-madeira', i * 2, 3.5, 0, 0, i); L.push(['telhado-de-madeira', i, n, i * 2 + 2, 3.5, 4, 2]); }
  // frente (+Z)
  p('janela-de-madeira', 0, 0.5, 4); p('vao-de-madeira', 2, 0.5, 4); L.push(['porta-de-madeira', 0, n, 2, 0.5, 4, 0, 'folha', -1.1]); p('parede-de-madeira', 4, 0.5, 4, 0, 1);
  L.push(['parede-de-madeira', 0, n, 2, 0.5, 0, 2]); L.push(['janela-de-madeira', 1, n, 4, 0.5, 0, 2]); L.push(['parede-de-madeira', 2, n, 6, 0.5, 0, 2]);
  L.push(['parede-de-madeira', 1, n, 0, 0.5, 2, 1], ['parede-de-madeira', 2, n, 0, 0.5, 0, 1]);
  L.push(['parede-de-metal', 0, n, 6, 0.5, 2, 3], ['janela-de-madeira', 0, n, 6, 0.5, 4, 3]);
  p('rampa-de-madeira', 4, 0, 6, 2); p('bau', 4, 0.5, 0); p('cama', 0, 0.5, 0);
  p('coletor-de-chuva', 7, 0, 1); p('fogueira', -3, 0, 5); p('bancada', 7, 0, 3.4);
  for (let i = 0; i < 4; i++) p('cerca-de-madeira', -6 + i * 2, 0, 9, 0, i); for (let i = 0; i < 3; i++) p(i ? 'cerca-farpada' : 'cerca-de-arame', 4 + i * 2, 0, 9, 0, i);
  p('holofote', -5, 0, 6.6); p('barricada', 0, 0.5, 4.0); p('gerador', -3, 0, 1);
  L.forEach((q) => { q[3] += X + 14; q[5] += Z; }); return L;
}
async function foto(nome, L, cam) {
  const tri = await pg(([l, c]) => { const t = window.__aguaParada.teste, W = window.__PULSY_TEST__, y = t.mundo(c.x0, c.z0).altura; l.forEach((p) => { p[4] += y; }); const n = W.malhasBase.mostrar(l); window.__olhar = () => W.estruturas ? 0 : 0; t.teleportar(c.x, c.z); t.olharPara(c.yaw, c.pitch, 1); t.avancar(0.3); t.olharPara(c.yaw, c.pitch, 1); return n; }, [L, cam]);
  await new Promise((r) => setTimeout(r, 250)); await pg((c) => window.__aguaParada.teste.olharPara(c.yaw, c.pitch, 1), cam);
  await jogo.capturar(`${nome}.png`); console.log(`  ${nome.padEnd(22)} ${tri} triângulos`);
}
for (const nome of Object.keys(GRUPOS)) for (const lado of nome === 'paredes' || nome === 'aberturas' ? ['', '-dentro'] : ['']) {
  if (so && !so.includes(nome)) continue;
  const L = []; let x = 0;
  for (const g of GRUPOS[nome]) { const larg = g[0] === 'portao-de-garagem' ? 4 : 2; if (nome === 'chao' || nome === 'telhados') L.push([g[0], g[1], nivel, X + x + 2, nome === 'telhados' ? -0.1 : 0, Z + 3, 2]); else if (lado) L.push([g[0], g[1], nivel, X + x + larg, 0, Z, 2]); else L.push([g[0], g[1], nivel, X + x, 0, Z, 0]); if (g[2]) L.push([g[2], 0, nivel, X + x + (lado ? 2 : 0), 0, Z, lado ? 2 : 0, 'folha', g[1] ? 0 : -0.5]); if (g[0] === 'bancada-mecanica') L[L.length - 1] = [g[0], g[1], nivel, X + x + 3.2, 0, Z + 1, 1]; x += larg + (g[0] === 'escada-de-madeira' ? 0.2 : 0) + (nome === 'funcional' || nome === 'aparelhos' || nome === 'mecanica' ? 0.4 : 0.35); }
  const m = x / 2, d = Math.max(4.2, x * 0.47); await foto(nome + lado, L, { x0: X + m, z0: Z, x: X + m, z: Z + d + (nome === 'funcional' ? 3 : nome === 'mecanica' ? 0 : 1), yaw: 0, pitch: nome === 'chao' || nome === 'telhados' || nome === 'funcional' || nome === 'mecanica' ? 0.18 : 0.02 });
}
console.log('  triângulos (variação 0, níveis 0/1/2):');
for (const id of await pg(() => window.__PULSY_TEST__.malhasBase.ids())) console.log('   ', id.padEnd(24), (await pg((i) => [0, 1, 2].map((n) => window.__PULSY_TEST__.malhasBase.tri(i, 0, n)), id)).join(' / '));
const C = { x0: X + 17, z0: Z + 2 };
if (!so || so.includes('cabana')) for (const n of [0, 1, 2]) await foto(`cabana-${n}`, cabana(n), { ...C, x: X + 9.5, z: Z + 14, yaw: -0.52, pitch: 0.0 });
if (!so || so.includes('perto')) await foto('cabana-perto', cabana(nivel), { ...C, x: X + 14, z: Z + 8.6, yaw: -0.6, pitch: -0.02 });
if (!so || so.includes('dentro')) await foto('cabana-dentro', cabana(nivel).map((p) => p), { ...C, x: X + 19.3, z: Z + 3.4, yaw: 0.9, pitch: 0.12 });
console.log('  erros:', jogo.erros().slice(0, 4));
await jogo.fechar();
