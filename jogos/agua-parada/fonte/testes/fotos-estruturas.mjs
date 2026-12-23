#!/usr/bin/env node
/**
 * Fotos da base viva: noite com fogueira e holofote, coletor na chuva, quarto com cama, na luz do jogo.
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/fotos-estruturas.mjs --capturas <pasta> [--qualidade media] [--so noite,facho,...]
 */
import { abrir, opcao, esperar } from './comum.mjs';
import { DUBLE } from './duble-base.mjs';
const jogo = await abrir(), { pg } = jogo, so = opcao('--so') ? opcao('--so').split(',') : null, q = opcao('--qualidade') || 'media';
await jogo.comecar(); await jogo.telaCheia(true); await pg(DUBLE);
await pg((ql) => {
  const W = window.__PULSY_TEST__, B = window.__base, t = window.__aguaParada.teste; W.afogados.ambiente(false); W.afogados.limpar(); t.qualidade(ql); window.t = t; window.C = W.clima; window.B = B;
  // a cabana: 4 × 3 células sobre fundação, porta ao sul (+Z), quarto a leste
  const X = 5, Z = 5, h = 0.5, A = []; for (let x = 0; x < 4; x++) for (let z = 0; z < 3; z++) B.por('fundacao-de-madeira', 0, X + x, Z + z, 0, 0, {}, 0);
  const par = (id, x, z, g, v = 0) => A.push([id, v, X + x, Z + z, g, h]);
  for (let x = 0; x < 4; x++) { par(x === 1 || x === 2 ? 'janela-de-madeira' : 'parede-de-madeira', x, -1, 0, x % 3); par(x === 1 ? 'vao-de-madeira' : x === 3 ? 'janela-de-madeira' : 'parede-de-madeira', x, 3, 2, x % 3); A[A.length - 2][3] = Z - 1 + 1; }
  A.length = 0; for (let x = 0; x < 4; x++) { par(x === 1 || x === 3 ? 'janela-de-madeira' : 'parede-de-madeira', x, 0, 2, x % 3); A[A.length - 1][3] = Z - 1; par(x === 1 ? 'vao-de-madeira' : x === 3 ? 'janela-de-madeira' : 'parede-de-madeira', x, 3, 0, x % 3); }
  for (let z = 0; z < 3; z++) { A.push(['parede-de-madeira', z, X - 1, Z + z, 3 - 0, h]); A[A.length - 1][4] = 1; A[A.length - 1][2] = X; A.push([z === 1 ? 'janela-de-metal' : 'parede-de-metal', z, X + 4, Z + z, 1, h]); }
  A.push(['porta-de-madeira', 0, X + 1, Z + 3, 0, h, 'folha', -1.2]);
  for (let x = 0; x < 4; x++) for (let z = 0; z < 3; z++) B.por('telhado-de-madeira', 0, X + x, Z + z, 1, 0, {}, h);
  B.por('cama', 0, X + 3, Z, 0, 0, {}, h); B.por('bau', 0, X + 2, Z, 0, 0, { i: [] }, h); B.por('bancada', 0, X, Z, 0, 1, {}, h);
  window.fogo = B.por('fogueira', 0, 4, 10, 0, 0, { l: 5, a: 1, q: 200 }); B.por('holofote', 0, 9, 9, 0, 0); window.motor = B.por('gerador', 0, 10, 7, 0, 0, { g: 6, a: 1, q: 300 }); window.coletor = B.por('coletor-de-chuva', 0, 3, 7, 0, 0, { n: 6 }); B.por('purificador', 0, 2, 7, 0, 0, { s: 3, l: 2 }); B.por('armadilha-de-espinhos', 0, 7, 12); B.por('bancada-mecanica', 0, 11, 4, 0, 0);
  for (let i = 3; i < 13; i++) if (i !== 7) A.push([i % 3 === 0 ? 'cerca-farpada' : 'cerca-de-madeira', i % 2, i, 13, 0, 0]);
  window.__fechar = A; B.desenhar(0, A); window.pt = (cx, cz) => [B.lotes[0].x0 + cx * 2, B.lotes[0].z0 + cz * 2];
}, q);
async function foto(nome, hora, chuva, cx, cz, yaw, pitch, cam, antes) {
  if (so && !so.includes(nome)) return;
  await pg(([h, c, x, z, y, p, k]) => { C.fixar(h, c); const w = pt(x, z); t.teleportar(w[0], w[1]); t.olharPara(y, p, k); t.avancar(3); C.fixar(h, c); t.teleportar(w[0], w[1]); t.olharPara(y, p, k); t.avancar(0.1); t.olharPara(y, p, k); }, [hora, chuva, cx, cz, yaw, pitch, cam]);
  if (antes) await pg(antes); await esperar(350); await jogo.capturar(`${nome}.png`);
  const a = await pg(() => { const m = t.amostrar(), d = t.quemDesenha(); return { m, luz: Object.entries(d).filter(([k]) => /luzes|base-viva/.test(k)), v: C.estado().vagas }; }); console.log(' ', nome, JSON.stringify(a).slice(0, 420));
}
await foto('noite', 23, 0, 6.2, 14.4, 0.12, 0.1, 3);
await foto('fogo-perto', 23, 0, 4.5, 11.6, 0.05, 0.22, 1);
await foto('facho', 23, 0, 12.6, 14.8, 0.62, 0.06, 3);
await foto('facho-de-lado', 23, 0, 13.5, 11, 1.35, 0.05, 1);
await foto('fogo-de-dia', 15, 0, 4.5, 12, 0.05, 0.2, 3);
await foto('chuva', 15, 0.8, 3.3, 9.6, 0.05, 0.25, 1);
await foto('chuva-fora', 15, 0.8, 5.5, 13, 0.1, 0.12, 3);
await foto('aparelhos', 11, 0, 3, 9.2, 0.1, 0.3, 1);
await foto('gerador', 11, 0, 10.7, 9.2, 0.08, 0.35, 1);
await foto('quarto', 8.5, 0, 7.4, 6.9, -0.72, 0.28, 1);
await foto('quarto-noite', 21.5, 0, 7.4, 6.9, -0.72, 0.28, 1);
await foto('quarto-chuva', 15, 0.8, 6.3, 7.4, -0.5, 0.02, 1);
await foto('coletor-de-cima', 15, 0.5, 3.4, 8.55, 0, 0.62, 1);
await foto('dormindo', 21.5, 0, 8.4, 7.4, 0, 0.2, 3, () => { const p = B.pecas(0).find((q) => q.id === 'cama'); t.teleportar(p.x - 1.3, p.z + 0.4); t.olharPara(-1.4, 0.1, 1); window.__PULSY_TEST__.estruturas.usar(); t.avancar(0.3); document.getElementById('sono').style.visibility = 'hidden'; });
await pg(() => { const s = document.getElementById('sono'); if (s) s.style.visibility = ''; });
await foto('dormindo-tela', 21.5, 0, 8.4, 7.4, 0, 0.2, 3, () => { const p = B.pecas(0).find((q) => q.id === 'cama'); window.__PULSY_TEST__.estruturas.acordar('levantou'); t.teleportar(p.x - 1.3, p.z + 0.4); t.olharPara(-1.4, 0.1, 3); C.fixar(null, 0); window.__PULSY_TEST__.estruturas.usar(); t.avancar(7); });
await foto('cartao', 21, 0, 4.5, 11.6, 0.05, 0.22, 3, () => { window.__PULSY_TEST__.estruturas.acordar('levantou'); window.__PULSY_TEST__.inventario.dar('lenha', 3); t.teleportar(fogo.x, fogo.z + 1.5); t.olharPara(0, 0.1, 3); t.avancar(0.2); window.__PULSY_TEST__.estruturas.usar(); });
console.log('  erros:', jogo.erros().slice(0, 5)); await jogo.fechar();
