#!/usr/bin/env node
/**
 * As cenas da história no mundo (79-malhas-historia.js e ativos/dados/cenas.json).
 *
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-cenas.mjs [--cartucho <arquivo>] [--parte 1|2|3|4]
 *     partes: 1 = lugares, apoio, alcance, portão, bandos e contrato; 2, 3 e 4 = custo de cada cena na alta, na média e na baixa.
 *     (--q alta|media|baixa e --so garagem,usina,… medem só um pedaço)
 *
 * Alcance: uma enchente pela mesma colisão de quem joga (raio 0,4 m, degrau e rampa de verdade) parte de um lugar por
 * onde o jogador chega e tem de pisar a menos de 1,4 m da coisa, com ela à vista. Porta comum se abre; porta presa, não.
 */
import { readFileSync } from 'node:fs';
import { abrir, conferir, opcao, terminar } from './comum.mjs';

const parte = Number(opcao('--parte') || 0), ler = (n) => JSON.parse(readFileSync(new URL(`../ativos/dados/${n}.json`, import.meta.url), 'utf8'));
const cenas = ler('cenas'), mapa = ler('mapa'), ids = Object.keys(cenas.coisas);
const jogo = await abrir({ prefs: { som: false } }), { pg } = jogo;
conferir(await jogo.comecar(), 'começa a partida');
await pg(() => { const W = window.W = window.__PULSY_TEST__; window.t = window.__aguaParada.teste; W.afogados.ambiente(false); W.afogados.limpar(); W.ataque.pausa(1e9); W.clima.fixar(15, 0); window.requestAnimationFrame = () => 0;
  window.pular = (x, z, y) => { W.cenas.por(x + 9, z, 0); t.avancar(0.02); W.cenas.por(x, z, 0, y); }; // salto longo não conta como queda
  window.irA = (x, z, y) => { W.sobrevivencia.sarar(); W.sobrevivencia.curar(100); W.sobrevivencia.barras(100, 100); t.teleportar(x, z); t.avancar(0.8); W.cenario.terminar(); t.avancar(0.4); if (y !== undefined) pular(x, z, y); t.avancar(0.5); W.cenario.terminar(); t.avancar(0.2); W.cenas.ja(); }; });

if (parte < 2) {
  const pede = ['radio-de-pilha', 'chave-da-igreja', 'chave-da-ponte', 'cracha-cmc', 'chave-do-sedan', 'maleta-comboio', 'porta-luvas', 'mala-comboio', 'caixa-suprimentos', 'registro-caixa', 'volante-1', 'volante-2', 'guiche-rodoviaria', 'portao-ponte', 'cama-sitio', 'sedan-alarme', 'cela-posto', 'chafariz', 'bando-vala', 'bando-cela', 'bando-isolamento', 'bando-corredor', 'bando-chafariz',
    'caixa-vermelha', 'ferramentas-do-tiao', 'bancada-do-tiao', 'peca-bateria', 'peca-pneu', 'macarico', 'bando-tanque', 'caldeira', 'radio-do-tiao', 'bando-tiao', 'cilindro-de-gas', 'armario-lab', 'bilhete-33'];
  for (let i = 1; i <= 24; i++) pede.push('bilhete-' + String(i).padStart(2, '0'));
  conferir(!pede.filter((k) => !cenas.coisas[k]).length, `as ${pede.length} coisas da história têm lugar`, pede.filter((k) => !cenas.coisas[k]));

  // ── por onde se chega a cada coisa que fica ao ar livre ──
  const DE = { igrejaVila: [-460, 306], ligacao: [357, 432], avenida: [482, -10], pasto: [-390, -178], comboio: [-752, 694], tombado: [-766, 694], fila: [-718, 694], sitio: [-700, 531], ponte: [-90, 208], campo: [-360, 303], chafariz: [255, 163], caixa: [-560, 142], onibus: [138, 155], sucata: [757, 832], tunel: [479.5, -122], quarentena: [479, -234], entrada: [512, -262], hospital: [607, -386], comando: [660, -422], triagem: [612, -566], heliponto: [750, -364], paiol: [804, -538], serra: [-340, -368], vila: [-520, -566], patio: [-606, -628], mina: [-619, -690, 5], forca: [-116, -828], crista: [-80, -880, 52.05], captacao: [-262, -878] };
  const deOnde = (id, L) => cenas.coisas[id].p ? null : Object.values(DE).reduce((a, b) => Math.hypot(a[0] - L.x, a[1] - L.z) < Math.hypot(b[0] - L.x, b[1] - L.z) ? a : b);
  const SEM_ALCANCE = { 'cela-posto': 1, 'bando-cela': 1, 'bando-tanque': 1 }, NO_MEIO = { chafariz: 3, 'bando-chafariz': 3, 'sedan-alarme': 2, 'barreira-quarentena': 8.6 }, medidas = [], soltos = [], longe = [], semMalha = [];
  await pg(() => { W.cenas.estado('gaveta-do-renan', 1); W.cenas.sumir('bilhete-28', false); W.cenas.sumir('cartao-da-quarentena', false); }); // o bilhete e o cartão só aparecem com ela aberta
  for (const id of ids) {
    const L = await pg((id) => W.cenas.lugar(id), id), r = await pg(conferirCoisa, { id, de: deOnde(id, L), predio: cenas.coisas[id].p || '', forma: cenas.coisas[id].f || '' });
    medidas.push([id, r]);
    if (!r.pronto) semMalha.push([id, 'não ficou pronta']); else if (cenas.coisas[id].f && !r.na) semMalha.push([id, 'não entrou na malha']);
    if (/^(papel|livro|cracha|chave(?!-da-bomba))/.test(cenas.coisas[id].f || '') && id !== 'bilhete-28' /* no fundo da gaveta, que a mira só conhece fechada */ && !/^(bilhete-30|chave-do-paiol)$/.test(id) /* no quadro da Galeria 9, que é da malha da represa: a mira não a conhece; ficam a 2 cm dele */ && !(r.apoio <= 0.065)) soltos.push([id, r.apoio]);
    if (SEM_ALCANCE[id] ? r.perto < 1.4 : !(r.perto <= (NO_MEIO[id] || 1.4))) longe.push([id, r.perto, r.semVer, r.passos]); if (r.estado !== 'jogando') semMalha.push([id, r.estado]);
  }
  conferir(!semMalha.length, 'toda coisa fica pronta e se desenha para quem está perto', semMalha);
  conferir(!soltos.length, 'papel, livro, crachá e chave encostam em alguma coisa (até 6 cm)', soltos);
  conferir(!longe.length, 'pisa-se a menos de 1,4 m de tudo, com a coisa à vista (na cela e no tanque não se entra andando)', longe);
  if (longe.length || soltos.length) console.log(medidas.map(([id, r]) => `    ${id} apoio ${r.apoio} perto ${r.perto} passos ${r.passos}`).join('\n'));

  // ── portas que a história tranca ──
  let r = await pg((P) => { const f = {}; for (const k in P) { const p = W.predios.lista().find((q) => q.id === P[k].split(':')[0]); irA(p.x, p.z); f[k] = W.predios.portas().filter((q) => q.id === P[k]).length; } return f; }, cenas.portas);
  conferir(Object.values(r).every((n) => n === 1), 'as portas da história existem', r);
  r = await pg((P) => { const f = [];
    // com as portas da história fechadas não se entra pela frente; o mercadinho tem de abrir pelos fundos
    for (const [pr, fecha] of [['igreja-da-vila', ['igreja-da-vila']], ['mercadinho-da-vila', ['mercadinho-frente']]]) { const p = W.predios.lista().find((q) => q.id === pr); irA(p.x, p.z);
      W.predios.portas().forEach((q) => { if (q.id.indexOf(pr + ':') !== 0) return; const tranca = fecha.some((k) => P[k] === q.id); if (q.aberta === tranca) W.predios.usar(q.id); }); t.avancar(0.6);
      const v = encher(p.x, p.z, 15, null, p), c = Math.cos(p.rumo), s = Math.sin(p.rumo), dentro = v.filter(([x, y, z]) => { const a = x - p.x, b = z - p.z, A = pr === 'igreja-da-vila' ? [0, 1.4] : [0, 0]; return Math.abs(a * c - b * s - A[0]) < p.hx - 1.5 && Math.abs(a * s + b * c - A[1]) < p.hz - (pr === 'igreja-da-vila' ? 2.9 : 1.5); }).length;
      f.push([pr, dentro]); }
    return f; }, cenas.portas).catch((e) => String(e));
  conferir(r[0] && r[0][1] === 0, 'trancada a porta da frente, não se entra na igreja', r);
  conferir(r[1] && r[1][1] > 40, 'trancada a frente, entra-se no mercadinho pelos fundos', r);

  // ── o portão da Ponte Velha ──
  r = await pg(() => { const L = W.cenas.lugar('portao-ponte'), ux = Math.sin(L.giro), uz = Math.cos(L.giro), R = {}; irA(L.x - ux * 6, L.z - uz * 6);
    const cruza = (raio, w0, w1) => { let n = 0; for (let w = w0; w <= w1 + 1e-6; w += 0.2) { const c = { x: L.x - ux * 3 - uz * w, z: L.z - uz * 3 + ux * w, y: 0, raio, altura: 1.6 }; c.y = W.colisao.pisoEm(c.x, c.z, L.y + 2); for (let i = 0; i < 80; i++) { W.colisao.mover(c, ux * 0.09, uz * 0.09); c.y = W.colisao.pisoEm(c.x, c.z, c.y + 0.42); } if ((c.x - L.x) * ux + (c.z - L.z) * uz > 1) n++; } return n; };
    W.cenas.estado('portao-ponte', 0); R.fechado = cruza(0.4, -5, 5); R.carro = cruza(0.42, -5, 5); R.fino = cruza(0.2, -5, 5);
    W.cenas.estado('portao-ponte', 0.5); R.meio = cruza(0.4, -5, 5); W.cenas.estado('portao-ponte', 1); R.aberto = cruza(0.4, -2, 2); R.seda = cruza(1.0, -1.4, 1.4); W.cenas.estado('portao-ponte', 0); R.deNovo = cruza(0.4, -5, 5); return R; });
  conferir(!r.fechado && !r.carro && !r.fino && !r.deNovo, 'portão fechado barra gente e carro, de mureta a mureta', r);
  conferir(r.aberto >= 20 && r.seda >= 14, 'portão aberto deixa passar gente e o sedã (2 m de largura)', r);

  // ── bandos ──
  r = await pg((G) => { const f = []; for (const k in G) { const L = W.cenas.lugar(k); irA(L.x, L.z, L.y); if (W.predios.portas) W.predios.portas().forEach(() => {});
    const solto = /-(igreja|ligacao|avenida|tunel|pasto|entrada|hospital|comando|triagem|heliponto|paiol|vila|patio|forca|captacao)$/.test(k); // ao ar livre, no terreno inclinado: cada um pisa no seu chão
    G[k].forEach((g, i) => { const y = solto ? W.colisao.pisoEm(g[1], g[2], t.mundo(g[1], g[2]).altura + 0.4) : L.y + (g[4] || 0); if (!W.colisao.livre(g[1], g[2], 0.32, y + 0.05)) f.push([k, i, 'preso']); if (solto) { if (y - t.mundo(g[1], g[2]).altura > 0.3) f.push([k, i, 'em cima de algo']); return; } const P = W.colisao.pisoEm(g[1], g[2], L.y + 0.6); if (Math.abs(P - L.y) > 0.45) f.push([k, i, 'piso', +(P - L.y).toFixed(2)]); }); } return f; }, cenas.gente);
  conferir(!r.length, 'ninguém dos bandos nasce preso nem fora do piso', r);
  conferir(cenas.gente['bando-vala'].length === 3 && cenas.gente['bando-cela'].length === 1 && cenas.gente['bando-isolamento'].length === 2 && cenas.gente['bando-corredor'].length >= 4 && cenas.gente['bando-chafariz'].length === 10, 'cada bando tem a conta certa');
  r = await pg((G) => G['bando-chafariz'].map((g) => { const a = Math.atan2(262 - g[1], 157 - g[2]) - g[3]; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); }), cenas.gente);
  conferir(Math.max(...r) < 0.05, 'os dez da praça olham para a água');

  r = await pg((G) => G['bando-tanque'].map((g) => { const a = Math.atan2(680 - g[1], 588 - g[2]) - g[3]; return [g[0], Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), W.colisao.pisoEm(g[1], g[2], W.cenas.lugar('bando-tanque').y + 1)]; }), cenas.gente);
  conferir(r.length === 11 && r.filter((g) => g[0] === 'inchado').length === 3 && Math.max(...r.map((g) => g[1])) < 0.05 && cenas.gente['bando-tiao'].length === 1, 'onze no tanque, três inchados, virados para o meio; e um só no ferro-velho', r);

  // ── usina: a passarela, a queda e a porta dos fundos ── (quem anda é o jogador de verdade, pelo controle)
  r = await pg(() => { const G = window.PulsyGame, L = W.cenas.lugar('bando-tanque'), R = {}, anda = (s, x, y, cada) => { for (let i = 0; i < s * 20; i++) { G.onAxis(x, y); t.avancar(0.05); if (cada && cada(t.posicao())) break; } G.onAxis(0, 0); t.avancar(0.1); };
    irA(668, 588, L.y); W.afogados.limpar(); const leste = -Math.PI / 2; const vai = (x, z, y, yaw) => { pular(x, z, y); t.avancar(0.1); t.olharPara(yaw, 0, 3); };
    vai(668.5, 588, L.y, leste); let alto = 0; anda(12, 0, -1, (p) => { alto = Math.max(alto, p[1] - L.y); return p[0] > 691.5; }); R.ida = [t.posicao()[0], alto, t.posicao()[1] - L.y];
    vai(691.5, 588, L.y, -leste); alto = 0; anda(12, 0, -1, (p) => { alto = Math.max(alto, p[1] - L.y); return p[0] < 668.5; }); R.volta = [t.posicao()[0], alto, t.posicao()[1] - L.y];
    // encostado no guarda-corpo, na diagonal, não se cai
    R.cai = []; for (const lado of [-1, 1]) { vai(675, 588, L.y + 2.15, leste); let min = 9; anda(3.2, lado, -0.6, (p) => { min = Math.min(min, p[1] - L.y); return p[0] > 684; }); R.cai.push(+min.toFixed(2)); }
    // pulando, passa-se por cima e cai-se no tanque; e do tanque se sai pulando a borda
    vai(680, 588, L.y + 2.15, 0); G.onAxis(0, -1); t.avancar(0.1); G.onButton('y', true); t.avancar(0.1); G.onButton('y', false); anda(1.6, 0, -1); R.pulou = [t.posicao()[1] - L.y, t.posicao()[2]];
    vai(676, 584, L.y + 0.05, -leste); anda(1.5, 0, -1); R.borda = t.posicao()[0]; for (let i = 0; i < 4 && t.posicao()[0] > 673.5; i++) { G.onButton('y', true); G.onAxis(0, -1); t.avancar(0.1); G.onButton('y', false); anda(1.4, 0, -1); } R.saiu = t.posicao()[0]; return R; });
  conferir(r.ida[0] > 691 && r.volta[0] < 669 && r.ida[1] > 2 && r.volta[1] > 2 && Math.abs(r.ida[2]) < 0.2 && Math.abs(r.volta[2]) < 0.2, 'a passarela se atravessa a pé, de ponta a ponta, nos dois sentidos', r);
  conferir(Math.min(...r.cai) > 1.9, 'encostar no guarda-corpo não derruba ninguém', r.cai);
  conferir(r.pulou[0] < 0.3, 'pulando o guarda-corpo cai-se no tanque', r.pulou); conferir(r.borda > 674 && r.saiu < 673.9, 'e do tanque se sai pulando a borda', [r.borda, r.saiu]);
  r = await pg((P) => { const p = W.predios.lista().find((q) => q.id === 'usina-leste'); irA(680, 588); const conta = (abre) => { W.predios.portas().forEach((q) => { if (/^usina/.test(q.id) && q.aberta === (q.id === P['usina-fundos'] || !abre)) W.predios.usar(q.id); }); t.avancar(0.6); const v = encher(680, 588, 40, [660, 600]); return [v.filter(([x, y, z]) => x > 692 && x < 709 && z > 581 && z < 595).length, v.filter(([x, y, z]) => x > 652 && x < 672 && z > 581 && z < 595).length, v.filter(([x, y]) => x > 676 && x < 684 && y > W.cenas.lugar('bando-tanque').y + 1.9).length]; }; return conta(true); }, cenas.portas);
  conferir(r[0] > 100 && r[1] > 100 && r[2] > 20, 'com os fundos do leste trancados, chega-se ao maçarico pela frente e pela passarela', r);

  // ── ferro-velho: a picape chega a menos de 6 m do suporte ──
  r = await pg(() => { const L = W.cenas.lugar('cilindro-de-gas'); irA(L.x, L.z - 3); const C = W.colisao, F = 0.5, vistos = new Set(), fila = [], c = { x: 0, y: 0, z: 0, raio: 1.15, altura: 1.6 }; const entra = (x, z) => { const k = Math.round(x / F) + ',' + Math.round(z / F); if (!vistos.has(k)) { vistos.add(k); fila.push([x, z]); } }; entra(764, 806); let d = 99;
    for (let i = 0; i < fila.length && i < 60000; i++) { const [x, z] = fila[i]; d = Math.min(d, Math.hypot(x - L.x, z - L.z)); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx * F, Z = z + dz * F; if (X < 740 || X > 806 || Z < 800 || Z > 860) continue; if (C.livre(X, Z, 1.15, t.mundo(X, Z).altura + 0.3)) entra(X, Z); } } return [+d.toFixed(2), vistos.size]; });
  conferir(r[0] < 6, `a picape (2,3 m de largura) chega a ${r[0]} m de onde fica o cilindro`, r);

  // ── contrato e custo de chamar a cada quadro ──
  r = await pg(() => { const L = W.cenas.lugar('maleta-comboio'), R = {}; irA(L.x, L.z - 2); R.mesmo = W.cenas.mesmo('maleta-comboio'); R.nada = W.cenas.lugar('nao-existe');
    const na = (id) => W.cenas.lista().find((c) => c.id === id).na; R.antes = na('maleta-comboio'); W.cenas.sumir('maleta-comboio', true); t.avancar(1); R.sumiu = na('maleta-comboio'); W.cenas.sumir('maleta-comboio', false); t.avancar(1); R.voltou = na('maleta-comboio');
    const q0 = t.quemDesenha(), u = W.cenas.uso(); R.chamadas = (q0['historia / malhas-historia'] || [0])[0]; R.tri = u.triangulos; const n0 = u.refeitas; t.avancar(3); R.refez = W.cenas.uso().refeitas - n0;
    const t0 = performance.now(); for (let i = 0; i < 20000; i++) W.cenas.estado('maleta-comboio', (i % 100) / 100); R.us = (performance.now() - t0) / 20; W.cenas.estado('maleta-comboio', 0); W.cenas.destacar('maleta-comboio'); t.avancar(0.5); W.cenas.destacar(''); return R; });
  conferir(r.mesmo && r.nada === null && r.antes && !r.sumiu && r.voltou, 'lugar, sumir e destacar seguem o contrato', r);
  conferir(r.chamadas === 1 && r.refez === 0, `uma chamada de desenho só (${r.tri} triângulos), e parada não se refaz`, r);
  conferir(r.us < 20, `estado custa ${r.us.toFixed(2)} µs por chamada`, r.us);
  r = await pg((m) => { const p = []; W.cenas.zerarPior(); let ant = null; for (const [x0, z0, x1, z1] of m) { t.teleportar(x0, z0); t.avancar(1.5); W.cenario.terminar(); for (let i = 0; i <= 40; i++) { W.cenas.por(x0 + (x1 - x0) * i / 40, z0 + (z1 - z0) * i / 40, 0); t.avancar(0.1); } } return W.cenas.uso(); }, [[-800, 700, -690, 698], [-110, 212, -30, 192], [230, 180, 290, 150]]);
  conferir(r.pior < 8, `passar correndo pelas cenas: o quadro mais caro da malha custou ${r.pior.toFixed(1)} ms (${r.refeitas} refeitas)`, r);

  // ── não atrapalha o que já havia ──
  const [x0, x1, z0, z1] = [-384, -336, 314, 346], lote = mapa.objetos.filter((o) => o[1] > x0 && o[1] < x1 && o[2] > z0 && o[2] < z1).map((o) => o[0]);
  conferir(lote.every((k) => k === 'h-de-cal' || k === 'biruta') && ids.every((k) => { const e = cenas.coisas[k].e; return !e || !(e[0] > x0 && e[0] < x1 && e[2] > z0 && e[2] < z1); }), 'no lote do campo só há o H no chão: constrói-se à vontade', lote);
}

if (parte !== 1) { // 2 alta, 3 média, 4 baixa
  const TETO = { alta: [60, 80000], media: [48, 55000], baixa: [36, 38000] }, LUGAR = { comboio: [-752, 695], sítio: [-700, 530], vila: [-462, 262], mercadinho: [-448, 236], igreja: [-473, 300], posto: [-520, 243], campo: [-360, 304], ponte: [-86, 207], hospital: [221, -24], corredor: [420, 132, 6.3], cmc: [416, 133, 9.3], eta: [70, 336], rodoviária: [122, 160], chafariz: [262, 166], garagem: [565, 803], armazém: [484, 600], usina: [660, 590], passarela: [674, 588, 2.9], caldeira: [697, 588], sucata: [770, 828], barraco: [772, 848], laboratório: [752.5, 701], 'posto-militar': [503, -276], 'hospital-de-lona': [588, -380], tendas: [676, -327], comando: [660, -428], 'mesa-do-plano': [660, -440, 11.4], heliponto: [762, -372], triagem: [608, -558], paiol: [822, -540], serra: [-340, -368] }, estouro = [], soQ = opcao('--q'), soL = opcao('--so');
  for (const q in TETO) { const l = []; if (soQ ? soQ !== q : parte && q !== ['alta', 'media', 'baixa'][parte - 2]) continue;
    for (const n in LUGAR) { if (soL && !soL.split(',').includes(n)) continue; const v = await pg(([x, z, y, q]) => { t.qualidade(q); irA(x, z, y === null ? undefined : y); t.avancar(0.6); let c = 0, m = 0, h = 0; for (let i = 0; i < 8; i++) { t.olharPara(i * Math.PI / 4, 0.05, 3); t.avancar(0.15); const d = t.quemDesenha(); let a = 0, b = 0; for (const k in d) { a += d[k][0]; b += d[k][1]; } c = Math.max(c, a); m = Math.max(m, b); h = Math.max(h, (d['historia / malhas-historia'] || [0, 0])[1]); } return [c, m, h]; }, [LUGAR[n][0], LUGAR[n][1], LUGAR[n][2] || null, q]);
      l.push(`${n} ${v[0]}/${(v[1] / 1000).toFixed(1)} (${v[2]})`); if (v[0] > TETO[q][0] || v[1] > TETO[q][1]) estouro.push([q, n, ...v]); }
    console.log(`  · ${q} (chamadas/mil triângulos, e triângulos da malha da história): ${l.join(' · ')}`); }
  conferir(!estouro.length, 'as cenas cabem no teto de chamadas e triângulos nas três qualidades', estouro);
}
conferir(!jogo.erros().length, 'nenhum erro no console', jogo.erros().slice(0, 3));
await jogo.fechar();
terminar('Cenas');

/** Dentro da página: monta o lugar, abre as portas, mede o apoio e enche o chão em volta. */
async function conferirCoisa({ id, de, predio, forma }) {
  const L = W.cenas.lugar(id), nx = Math.sin(L.giro), nz = Math.cos(L.giro), P = predio ? W.predios.lista().find((p) => p.id === predio) : null;
  window.encher = window.encher || function (cx, cz, R, de, p) { // pontos pisáveis a partir de `de` (ou da rua em volta do prédio p)
    const C = W.colisao, F = 0.2, vistos = new Map(), fila = [], D = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]], corpo = { x: 0, y: 0, z: 0, raio: 0.4, altura: 1.8 };
    const entra = (x, y, z) => { const k = Math.round(x / F) + ',' + Math.round(z / F) + ',' + Math.round(y / 0.5); if (!vistos.has(k)) { vistos.set(k, [x, y, z]); fila.push([x, y, z]); } };
    const chao = (x, z) => C.pisoEm(x, z, !p && de[2] !== undefined ? de[2] + 0.3 : t.mundo(x, z).altura + 0.7);
    if (p) for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, x = p.x + Math.cos(a) * (Math.hypot(p.hx, p.hz) + 1.6), z = p.z + Math.sin(a) * (Math.hypot(p.hx, p.hz) + 1.6); if (C.livre(x, z, 0.4)) entra(x, chao(x, z), z); } else entra(de[0], chao(de[0], de[1]), de[1]);
    for (let i = 0; i < fila.length && vistos.size < 160000; i++) { const [x, y, z] = fila[i]; for (const [dx, dz] of D) { let cai = false; corpo.x = x; corpo.y = y; corpo.z = z; for (let m = 0; m < 3 && !cai; m++) { C.mover(corpo, dx * 0.1, dz * 0.1); const h = C.pisoEm(corpo.x, corpo.z, corpo.y + 0.42); cai = h < corpo.y - 0.6; corpo.y = h; } if (!cai && Math.abs(corpo.x - cx) < R && Math.abs(corpo.z - cz) < R) entra(corpo.x, corpo.y, corpo.z); } }
    return [...vistos.values()];
  };
  if (P) { const fx = L.x + nx * 0.7, fz = L.z + nz * 0.7; irA(L.x, L.z); pular(fx, fz, W.colisao.pisoEm(fx, fz, L.y + 0.2)); t.avancar(0.5); W.cenario.terminar(); t.avancar(0.2); W.cenas.ja(); } else irA(L.x, L.z, L.y); const Q = W.cenas.lista().find((c) => c.id === id), arred = (v) => Math.round(v * 1000) / 1000;
  let apoio = 9; { const a = W.cenas.mira(L.x + nx * 0.3, L.y, L.z + nz * 0.3, -nx, 0, -nz, 1), b = W.cenas.mira(L.x, L.y + 0.12, L.z, 0, -1, 0, 1), c = W.colisao.raio(L.x + nx * 0.3, L.y, L.z + nz * 0.3, -nx, 0, -nz, 1, {}), deitado = /deitado|livro|cracha|carro/.test(forma);
    if (!deitado && a) apoio = a[0] - 0.3; if (deitado && b) apoio = b[0] - 0.12; if (!deitado && c && c.tipo === 'arame') apoio = Math.min(apoio, c.dist - 0.3); apoio = Math.abs(apoio); }
  if (forma === 'placa-pichada' || forma === 'placa-oficial') apoio = Math.min(apoio, 0.06);
  const chave = predio || de.join(); if (!window.cheio || window.cheio.chave !== chave) { if (P) { W.predios.portas().forEach((q) => { if (q.id.indexOf(P.id + ':') === 0 && !q.aberta) W.predios.usar(q.id); }); t.avancar(0.6); } window.cheio = { chave, v: P ? encher(P.x, P.z, Math.max(P.hx, P.hz) + 5, null, P) : encher(de[0], de[1], 30, de) }; }
  let perto = 99, semVer = 99; const S = {};
  for (const [x, y, z] of window.cheio.v) { const dy = L.y - y; if (dy < -0.5 || dy > 2.3) continue; const d = Math.hypot(x - L.x, z - L.z); if (d >= perto) continue;
    if (d < semVer) semVer = d; if (d > 0.5 && id !== 'cama-sitio' && id !== 'sedan-alarme' && id !== 'portao-tunel') { const ax = L.x + nx * 0.12 - x, ay = L.y + (id === 'cama-sitio' ? 0.75 : 0.12) - y - 1.55, az = L.z + nz * 0.12 - z, l = Math.hypot(ax, ay, az), r = W.colisao.raio(x, y + 1.55, z, ax / l, ay / l, az / l, l, S); if (r && r.dist < l - 0.45 && r.tipo !== 'porta') continue; }
    perto = d; }
  return { pronto: Q.pronto, na: Q.na, apoio: arred(apoio), perto: arred(perto), semVer: arred(semVer), estado: window.__aguaParada.estado(), passos: window.cheio.v.length };
}
