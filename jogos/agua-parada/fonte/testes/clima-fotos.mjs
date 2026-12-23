#!/usr/bin/env node
/**
 * Fotos do clima: os mesmos lugares em várias horas e com chuva.
 *
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/clima-fotos.mjs --capturas <pasta>
 *     opções: --qualidade media|alta|baixa   --lugares comboio,sitio   --horas 0,5.5,18.25   --chuva 0|0.6|1   --hud 1   --lanterna 1   --raio 1
 */
import { abrir, opcao } from './comum.mjs';
const LUGARES = {
  comboio: { x: -760, z: 700, yaw: -Math.PI / 2 + 0.2, pitch: 0.12, cam: 3 },
  sitio: { x: -693, z: 543, yaw: 0.15, pitch: 0.1, cam: 3 },
  vila: { x: -468, z: 262, yaw: -Math.PI / 2 - 0.1, pitch: 0.06, cam: 3 },
  casa: { x: -698.5, z: 520.5, yaw: 2.6, pitch: 0.05, cam: 1 },
  rio: { rio: 1, pitch: 0.07, cam: 3 },
  acude: { x: -752, z: 606, yaw: 0.2, pitch: 0.12, cam: 3 },
  poca: { x: -693, z: 545.5, yaw: 0, pitch: 0.55, cam: 1 },
  asfalto: { x: -742, z: 699, yaw: -Math.PI / 2, pitch: 0.2, cam: 1 },
  fogueira: { x: -752, z: 708, yaw: -2.6, pitch: 0.12, cam: 3 },
  quintal: { x: -697, z: 532, yaw: -0.1, pitch: 0.02, cam: 3 },
  poente: { x: -640, z: 520, yaw: 2.4, pitch: -0.08, cam: 3 },
  afogados: { x: -760, z: 660, yaw: 0, pitch: 0.06, cam: 1, afogados: 5 },
};
const lugares = (opcao('--lugares') || 'comboio,sitio,vila,casa,rio').split(','), horas = (opcao('--horas') || '5.5,7,12,16.5,18.25,19.5,0').split(',').map(Number), chuva = Number(opcao('--chuva') || 0);
const jogo = await abrir({ largura: 828, altura: 411, escala: Number(opcao('--escala') || 1.25) });
await jogo.comecar(); await jogo.telaCheia(true);
await jogo.pg((n) => window.__aguaParada.teste.qualidade(n), opcao('--qualidade') || 'media');
if (!opcao('--hud')) await jogo.pagina.addStyleTag({ content: '#hud,#toque,[data-pulsy-touch-controls],#regiao-placa,#aviso{visibility:hidden !important}' });
if (opcao('--raio')) await jogo.pg(() => { window.__raio = true; });
for (const l of lugares) for (const h of horas) {
  const p = LUGARES[l];
  const r = await jogo.pg(([a, hora, c, lan]) => {
    const t = window.__aguaParada.teste, W = window.__PULSY_TEST__, af = W.afogados;
    if (af) { af.ambiente(false); af.limpar(); }
    if (a.rio) { // na margem, olhando rio acima, longe de estrada
      const R = W.agua.rio(), i = R.findIndex((p, k) => k > 3 && Math.abs(p[1] - 330) < 6), q = R[i], n = R[i - 4], L = Math.hypot(n[0] - q[0], n[1] - q[1]);
      a.x = q[0] - (n[1] - q[1]) / L * (q[2] + 1.5); a.z = q[1] + (n[0] - q[0]) / L * (q[2] + 1.5); a.yaw = Math.atan2(-(n[0] - a.x), -(n[1] - a.z)); a.yaw += 0.55; a.rio = 0;
    }
    window.__ponto = a; W.clima.fixar(hora, c); t.teleportar(a.x, a.z); t.olharPara(a.yaw, a.pitch, a.cam);
    if (a.afogados && af) for (let i = 0; i < a.afogados; i++) af.surgir('andarilho', 1, a.x + (i - a.afogados / 2) * 2.6, a.z - 15);
    t.avancar(0.7); W.clima.lanterna(lan); t.olharPara(a.yaw, a.pitch, a.cam);
    const i = window.__aguaParada.info(); return [i.desenhos, i.triangulos, i.programas];
  }, [p, h, chuva, !!opcao('--lanterna')]);
  await new Promise((f) => setTimeout(f, 500));
  await jogo.pg(([, lan]) => { const a = window.__ponto; window.__PULSY_TEST__.clima.lanterna(lan); if (window.__raio) { window.__PULSY_TEST__.clima.raio(500, 1); } window.__aguaParada.teste.olharPara(a.yaw, a.pitch, a.cam); }, [p, !!opcao('--lanterna')]);
  const nome = `${l}-${String(h).replace('.', 'h')}${chuva ? '-chuva' : ''}${opcao('--lanterna') ? '-lanterna' : ''}${opcao('--raio') ? '-raio' : ''}.png`;
  await jogo.capturar(nome); console.log(`  ${nome.padEnd(28)} ${r.join(' / ')}`);
}
console.log('  trocas que faltaram:', await jogo.pg(() => window.__PULSY_TEST__.clima.faltou()));
console.log('  erros:', jogo.erros().slice(0, 4));
await jogo.fechar();
