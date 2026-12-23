#!/usr/bin/env node
/**
 * Fotos padrão do jogo, sempre dos mesmos pontos: servem para comparar o visual antes e depois.
 *
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/fotos.mjs --capturas <pasta>
 *     opções: --cartucho <arquivo>   --qualidade alta|media|baixa   --so estrada,casa
 *
 * Mostra também chamadas de desenho e triângulos de cada foto, e o pior giro de 360° do ponto.
 */
import { abrir, opcao } from './comum.mjs';

// yaw 0 olha para o norte (-Z); positivo gira para a esquerda (oeste). pitch positivo olha para baixo.
const PONTOS = [
  { nome: 'inicio', x: -760, z: 700, yaw: -Math.PI / 2 + 0.2, pitch: 0.12, cam: 3 },
  { nome: 'estrada', x: -742, z: 696, yaw: -Math.PI / 2, pitch: 0.08, cam: 1 },
  { nome: 'casa', x: -693, z: 543, yaw: 0.15, pitch: 0.1, cam: 3 },
  { nome: 'dentro', x: -698.5, z: 520.5, yaw: 2.6, pitch: 0.05, cam: 1 },
  { nome: 'vila', x: -590, z: 260, yaw: -Math.PI / 2, pitch: 0.06, cam: 3 },
  { nome: 'posto', x: -575, z: 662, yaw: 3.6, pitch: 0.04, cam: 1 },
  { nome: 'campo', x: -640, z: 520, yaw: 0.8, pitch: 0.02, cam: 1 },
  { nome: 'contraluz', x: -640, z: 520, yaw: 2.4, pitch: -0.05, cam: 3 },
  { nome: 'serra', x: -380, z: -520, yaw: 0.4, pitch: 0.05, cam: 3 },
  { nome: 'afogados', x: -760, z: 660, yaw: 0, pitch: 0.06, cam: 1, afogados: 8 },
];
const so = opcao('--so') ? opcao('--so').split(',') : null;
const q = opcao('--qualidade') || 'alta';
const jogo = await abrir({ largura: 828, altura: 411 });
await jogo.comecar();
await jogo.telaCheia(true);
await jogo.pg((n) => window.__aguaParada.teste.qualidade(n), q);
for (const p of PONTOS) {
  if (so && !so.includes(p.nome)) continue;
  const r = await jogo.pg((a) => {
    const t = window.__aguaParada.teste, af = window.__PULSY_TEST__.afogados;
    if (af) { af.ambiente(false); af.limpar(); }
    t.teleportar(a.x, a.z); t.olharPara(a.yaw, a.pitch, a.cam);
    if (a.afogados && af) for (let i = 0; i < a.afogados; i++) af.surgir('andarilho', 1, a.x + (i - a.afogados / 2) * 1.7, a.z - 7 - (i % 3) * 3);
    t.avancar(0.4); t.olharPara(a.yaw, a.pitch, a.cam);
    const i = window.__aguaParada.info();
    return { desenhos: i.desenhos, triangulos: i.triangulos, giro: t.varrer(null) };
  }, p);
  await jogo.pg((a) => window.__aguaParada.teste.olharPara(a.yaw, a.pitch, a.cam), p);
  await jogo.capturar(`${p.nome}.png`);
  console.log(`  ${p.nome.padEnd(10)} ${String(r.desenhos).padStart(3)} chamadas ${String(r.triangulos).padStart(6)} tri · pior giro ${r.giro.desenhos} / ${r.giro.triangulos}`);
}
const erros = jogo.erros();
console.log(erros.length ? `  ✗ erros: ${erros.slice(0, 4).join(' | ')}` : '  ✓ nenhum erro no console');
await jogo.fechar();
process.exit(erros.length ? 1 : 0);
