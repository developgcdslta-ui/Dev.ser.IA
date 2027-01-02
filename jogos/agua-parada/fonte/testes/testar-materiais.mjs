#!/usr/bin/env node
/**
 * Materiais de verdade (31, `Materiais`; texturas de fonte/texturas/gerar.py). Nos dois formatos: no pacote as texturas entram antes
 * do título; no cartucho de um HTML só, e quando algo falta, o jogo abre com o desenho por código.
 *
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-materiais.mjs [--pacote ../jogos/agua-parada/pacote]
 */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { abrir, conferir, opcao, terminar } from './comum.mjs';
const PACOTE = !!opcao('--pacote'), AQUI = path.dirname(fileURLToPath(import.meta.url)), TELA = { largura: 420, altura: 240, escala: 1, prefs: { som: false } };
const ler = () => { const m = window.__PULSY_TEST__.materiais; return { ligado: m.ligado, mb: m.mb, ms: m.ms, lado: m.cor ? m.cor.image.width : 0, camadas: m.cor ? m.cor.image.depth : 0, niveis: m.cor ? m.cor.mipmaps.length : 0, direto: !!m.direto, relevo: !!m.relevo }; };
const CASA = [-498, 257.5, -496, 254.2, -494, 250, 60], FACHADA = [420, 170, 420, 170, 426.4, 177.6, 22], ROCHEDO = [505, -137, 505, -137, 503.4, -147, 40]; // onde fica o jogador, a câmera, o alvo e a abertura
/** Uma foto pequena da mesma casa da Vila (ou da mesma fachada da cidade): o tom médio e quanto um ponto difere do vizinho (o detalhe). */
const foto = async (onde) => { const r = await jogo.pg(([x, z, a, b, c, d, f]) => { const t = window.__aguaParada.teste, W = window.__PULSY_TEST__; W.clima.fixar(9.5, 'limpo'); t.teleportar(x, z); t.avancar(1); const y = t.posicao()[1] + 1.7; return W.retrato(a, y, b, c, y - 0.1 + (f < 60 ? 0.9 : 0), d, f).url; }, onde || CASA);
  return jogo.pg((u) => new Promise((ok) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let s = 0, v = 0, n = 0; for (let k = 4; k < d.length; k += 4) { const a = d[k] + d[k + 1] + d[k + 2], b = d[k - 4] + d[k - 3] + d[k - 2]; s += a / 3; v += Math.abs(a - b) / 3; n++; } ok({ tom: s / n, detalhe: v / n }); }; i.src = u; }), r); };
const calmo = () => jogo.pg(() => { window.requestAnimationFrame = () => 0; window.__PULSY_TEST__.afogados.ambiente(false); window.__aguaParada.teste.qualidade('alta'); });

console.log('\n[Como deve ser]');
let jogo = await abrir(TELA);
conferir(await jogo.comecar(), 'a partida começa'); await calmo();
let m = await jogo.pg(ler), normal = await foto(), cidade = await foto(FACHADA), serra = await foto(ROCHEDO);
if (PACOTE) {
  conferir(m.ligado && m.relevo && m.lado === 1024 && m.camadas === 9 && m.niveis === 9, `nove materiais de 1024 com relevo, prontos antes do título (${m.ms.toFixed(0)} ms)`, m);
  conferir(m.mb < 22, `${m.mb.toFixed(1)} MB na placa (teto de 22)`, m);
  const perdido = await jogo.pg(async () => { const gl = document.getElementById('jogo').getContext('webgl2'), e = gl.getExtension('WEBGL_lose_context'); if (!e) return null; e.loseContext(); await new Promise((r) => setTimeout(r, 300)); e.restoreContext(); await new Promise((r) => setTimeout(r, 1500)); return gl.isContextLost(); });
  const volta = await foto(); conferir(perdido === false && Math.abs(volta.tom - normal.tom) < 3 && Math.abs(volta.detalhe - normal.detalhe) < normal.detalhe * 0.15, 'a placa caiu e voltou: a parede é a mesma', { perdido, normal, volta });
} else conferir(!m.ligado && !m.mb, 'sem as texturas, nada é carregado', m);
// O que foi criado antes da queda morreu com ela; quando o lugar sai de cena, o three manda apagar assim mesmo e a placa só avisa.
const serios = jogo.erros().filter((e) => !/delete\w*: object does not belong to this context/.test(e));
conferir(!serios.length && !(await jogo.violacoes()).length, 'nenhum erro no console nem violação da CSP', serios.slice(0, 3)); await jogo.fechar();

if (PACOTE) for (const [nome, ponte] of [
  ['arquivo que não abre', "(function () { var f = window.fetch; window.fetch = function (u) { return /relevo/.test(u) ? Promise.reject(new Error('cortado')) : f.apply(this, arguments); }; })();"],
  ['placa sem ETC2', "(function () { var P = WebGL2RenderingContext.prototype, g = P.getExtension; P.getExtension = function (n) { return /texture_etc/.test(n) ? null : g.call(this, n); }; })();"],
]) {
  console.log(`\n[${nome}]`); jogo = await abrir({ ...TELA, ponte });
  conferir(await jogo.comecar(), 'o jogo abre assim mesmo'); await calmo(); m = await jogo.pg(ler); const f = await foto(), fc = await foto(FACHADA), fr = await foto(ROCHEDO);
  if (/ETC2/.test(nome)) {
    conferir(m.ligado && !m.direto, `descomprime por conta e usa os mesmos materiais (${m.ms.toFixed(0)} ms, ${m.mb.toFixed(0)} MB)`, m);
    conferir(Math.abs(f.tom - normal.tom) < 1.5 && Math.abs(f.detalhe - normal.detalhe) < normal.detalhe * 0.06, 'e a parede sai igual', { f, normal }); conferir(Math.abs(fc.tom - cidade.tom) < 2 && Math.abs(fc.detalhe - cidade.detalhe) < cidade.detalhe * 0.08, 'e a fachada da cidade também', { fc, cidade });
    conferir(Math.abs(fr.tom - serra.tom) < 2 && Math.abs(fr.detalhe - serra.detalhe) < serra.detalhe * 0.08, 'e o rochedo da serra também', { fr, serra });
  } else conferir(!m.ligado && !m.relevo, 'com o desenho por código', m);
  if (!m.ligado) conferir(Math.abs(f.tom - normal.tom) < 14, `o tom da casa é o mesmo nos dois (${f.tom.toFixed(0)} e ${normal.tom.toFixed(0)}), e o detalhe de verdade é maior (${f.detalhe.toFixed(1)} e ${normal.detalhe.toFixed(1)})`, { f, normal });
  if (!m.ligado) conferir(Math.abs(fc.tom - cidade.tom) < 16 && cidade.detalhe > fc.detalhe * 1.15, `a fachada da cidade também: mesmo tom (${fc.tom.toFixed(0)} e ${cidade.tom.toFixed(0)}), mais detalhe (${fc.detalhe.toFixed(1)} e ${cidade.detalhe.toFixed(1)})`, { fc, cidade });
  if (!m.ligado) conferir(Math.abs(fr.tom - serra.tom) < 18 && serra.detalhe > fr.detalhe * 1.15, `e o rochedo da serra: mesmo tom (${fr.tom.toFixed(0)} e ${serra.tom.toFixed(0)}), mais detalhe (${fr.detalhe.toFixed(1)} e ${serra.detalhe.toFixed(1)})`, { fr, serra });
  const e = jogo.erros().filter((x) => !/\[materiais\]/.test(x)); conferir(!e.length, 'sem outro erro no console', e.slice(0, 3)); await jogo.fechar();
}

console.log('\n[O que vai em cada formato]');
const pastas = fs.readdirSync(path.join(AQUI, '../ativos')).filter((n) => /^mat-/.test(n));
conferir(pastas.length === 9 && pastas.every((n) => fs.existsSync(path.join(AQUI, '../ativos', n, '.so-no-pacote')) && fs.existsSync(path.join(AQUI, '../ativos', n, 'cor.tex'))), 'cada material tem a sua pasta, marcada como só do pacote: mexer em um não baixa os outros', pastas);
if (!PACOTE) { const h = fs.readFileSync(path.resolve(opcao('--cartucho') || path.join(AQUI, '../../cartucho.html')), 'utf8'); conferir(!/data-ativo="mat-/.test(h), 'e não entrou no HTML'); }
terminar('Materiais');
