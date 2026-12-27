#!/usr/bin/env node
/**
 * Teste do mundo construído (44-estradas, 45-cenario, 46-construcoes, 48-colisao): paredes que
 * seguram, portas que abrem, raio que para onde deve, chão nivelado, estrada contínua e nada vazando.
 *
 *     (a partir de modelo-3d/) node ../jogos/agua-parada/fonte/testes/testar-mundo.mjs [--cartucho x] [--capturas pasta]
 */
import { abrir, conferir, terminar } from './comum.mjs';

const jogo = await abrir({});
conferir(await jogo.comecar(), 'começa a partida');
const { pg } = jogo;
await pg(() => {
  const T = window.__PULSY_TEST__, t = window.__aguaParada.teste;
  if (T.afogados) { T.afogados.ambiente(false); T.afogados.limpar(); }
  window.ir = (x, z) => { t.teleportar(x, z); T.cenario.terminar(); t.avancar(0.3); };
  window.predio = (id) => T.predios.lista().find((p) => p.id === id);
  // do espaço do prédio (origem no canto da frente à esquerda) para o mundo
  window.mundo = (p, lx, lz) => { const c = Math.cos(p.rumo), s = Math.sin(p.rumo), a = lx - p.hx, b = lz - p.hz; return [p.x + a * c + b * s, p.z - a * s + b * c]; };
  window.altura = (x, z) => t.mundo(x, z).altura;
});

// ── começo ──────────────────────────────────────────────────────────────────────────────────
{
  const r = await pg(() => {
    const C = window.__PULSY_TEST__.colisao, p = window.__aguaParada.teste.posicao();
    let perto = 0; for (let a = 0; a < 24; a++) for (let d = 0; d <= 2.5; d += 0.5) if (!C.livre(-760 + Math.cos(a) * d, 700 + Math.sin(a) * d, 0.4)) perto++;
    return { p, perto, tipo: window.__PULSY_TEST__.estradas.tipoEm(-760, 700), formas: C.total() };
  });
  conferir(r.perto === 0 && Math.hypot(r.p[0] + 760, r.p[2] - 700) < 0.6, 'o ponto inicial é livre num raio de 2,5 m', r);
  conferir(r.tipo === 'rodovia', 'o jogador começa em cima da rodovia', r.tipo);
}

// ── estradas ────────────────────────────────────────────────────────────────────────────────
{
  const r = await pg(() => {
    const E = window.__PULSY_TEST__.estradas, M = window.__aguaParada.teste.mundo, h = (x, z) => Math.abs(x - 480) < 5 && z <= -144 && z >= -220 ? M(x, z).altura : E.terreno(x, z), t = E.trechos(), CEL = 4; // sem a calçada das cidades: é o que 42-pedacos desenha (no túnel, a pista é a de baixo)
    // altura do terreno DESENHADO: a mesma célula de 4 m e a mesma diagonal de 42-pedacos.js
    const malha = (x, z) => { const i = Math.floor(x / CEL), j = Math.floor(z / CEL), u = x / CEL - i, v = z / CEL - j, a = h(i * CEL, j * CEL), b = h(i * CEL + CEL, j * CEL), c = h(i * CEL, j * CEL + CEL), d = h(i * CEL + CEL, j * CEL + CEL); return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); };
    let fura = 0, n = 0, pior = 0, onde = null, degrau = 0, rampa = 0, torto = 0;
    for (const s of t) {
      const ux = (s.b[0] - s.a[0]) / s.L, uz = (s.b[1] - s.a[1]) / s.L; let ant = null;
      for (let d = 0; d <= s.L; d += 1) {
        const x = s.a[0] + ux * d, z = s.a[1] + uz * d, y = h(x, z);
        if (ant !== null) { degrau = Math.max(degrau, Math.abs(y - ant)); } ant = y;
        if (d % 3 === 0) for (const f of [-0.9, -0.45, 0, 0.45, 0.9]) {
          const px = x - uz * f * s.larg / 2, pz = z + ux * f * s.larg / 2, dif = malha(px, pz) - (h(px, pz) + 0.045); n++;
          if (dif > 0) { fura++; if (dif > pior) { pior = dif; onde = [Math.round(px), Math.round(pz), s.tipo]; } }
        }
        if (d > 20 && d < s.L - 20) torto = Math.max(torto, Math.abs(h(x - uz * s.larg * 0.45, z + ux * s.larg * 0.45) - h(x + uz * s.larg * 0.45, z - ux * s.larg * 0.45)));
      }
    }
    return { trechos: t.length, nos: E.resumo().nos, fura, n, pior, onde, degrau, torto };
  });
  conferir(r.nos === 61 && r.trechos === 66, 'o grafo inteiro do mapa está ligado (61 nós, 66 trechos com pista)', r);
  conferir(r.fura <= r.n * 0.002 && r.pior < 0.08, `o terreno não fura a pista (${r.fura} de ${r.n} pontos, pior ${(r.pior * 100).toFixed(1)} cm)`, r);
  conferir(r.degrau < 0.3, `estrada contínua: maior degrau em 1 m é ${(r.degrau * 100).toFixed(0)} cm (rampa máxima de 25%)`, r);
  conferir(r.torto < 0.35, `sem inclinação lateral fora dos cruzamentos (pior ${(r.torto * 100).toFixed(0)} cm de um lado ao outro)`, r);

  const c = await pg(() => { // costura: vértices nas divisas aparecem iguais nas duas malhas
    const E = window.__PULSY_TEST__.estradas, m = E.malhas(), v = new Map(); let comuns = 0, fora = 0;
    m.forEach((a, k) => { for (let i = 0; i < a.p.length; i += 3) { const id = a.p[i].toFixed(2) + ',' + a.p[i + 2].toFixed(2); if (!v.has(id)) v.set(id, { k: new Set(), y: a.p[i + 1] }); const o = v.get(id); if (!o.k.has(k) && o.k.size) { comuns++; if (Math.abs(o.y - a.p[i + 1]) > 1e-3) fora++; } o.k.add(k); } });
    return { malhas: m.length, comuns, fora };
  });
  conferir(c.malhas >= 4 && c.comuns >= 10 && c.fora === 0, 'as faixas de pedaços vizinhos dividem os mesmos vértices (sem costura)', c);
  const o = await pg(() => { const E = window.__PULSY_TEST__.estradas; return [E.ocupa(-700, 696, 0), E.ocupa(-700, 640, 2), E.tipoEm(-420, 200), E.tipoEm(-660, 520), E.tipoEm(-700, 620)]; });
  conferir(JSON.stringify(o) === '[true,false,"rua","terra",""]', 'Estradas.ocupa e tipoEm respondem certo', o);
}

// ── prédios assentados ──────────────────────────────────────────────────────────────────────
{
  const r = await pg(() => {
    const T = window.__PULSY_TEST__, h = T.estradas.terreno, l = T.predios.lista(); let pior = -9, quem = '', estrada = 0;
    // o chão DESENHADO (células de 4 m) nunca passa do piso, e nenhum prédio pisa na estrada
    const malha = (x, z) => { const i = Math.floor(x / 4), j = Math.floor(z / 4), u = x / 4 - i, v = z / 4 - j, a = h(i * 4, j * 4), b = h(i * 4 + 4, j * 4), c = h(i * 4, j * 4 + 4), d = h(i * 4 + 4, j * 4 + 4); return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); };
    for (const p of l) for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const [x, z] = window.mundo(p, (p.hx - 0.1) * i / 4, (p.hz - 0.1) * j / 4), d = malha(x, z) - p.piso; if (d > pior) { pior = d; quem = p.id; } if (T.estradas.ocupa(x, z, 0)) estrada++; }
    return { n: l.length, pior, quem, estrada };
  });
  conferir(r.n >= 190 && r.pior < 0.07 && r.estrada === 0, `o chão não entra em nenhum dos ${r.n} prédios`, r);
  conferir(r.estrada === 0, 'nenhum prédio pisa em estrada', r);
}

// ── a casa do sítio: paredes, porta, piso, raio ─────────────────────────────────────────────
await pg(() => window.ir(-700, 540));
{
  const r = await pg(() => {
    const C = window.__PULSY_TEST__.colisao, p = window.predio('casa-do-sitio'), y = p.y, dt = 1 / 30, V = 7.4, vazou = [];
    // corre contra a casa de 72 direções e contra cada parede por dentro, 3 s cada, sem passar por porta:
    // as portas estão fechadas nesta conferência
    const fechadas = window.__PULSY_TEST__.predios.portas().filter((q) => q.id.startsWith('casa-do-sitio:'));
    for (const q of fechadas) if (q.aberta) window.__PULSY_TEST__.predios.usar(q.id);
    const dentro = (x, z) => { const c = Math.cos(p.rumo), s = Math.sin(p.rumo), ex = x - p.x, ez = z - p.z; return Math.abs(ex * c - ez * s) < p.hx - 0.05 && Math.abs(ex * s + ez * c) < p.hz - 0.05; };
    for (let a = 0; a < 72; a++) {
      const g = a * Math.PI / 36, k = { x: p.x + Math.cos(g) * 9, y: y - 0.1, z: p.z + Math.sin(g) * 9, raio: 0.4, altura: 1.8 };
      const alvo = [p.x + Math.cos(g * 3) * 3, p.z + Math.sin(g * 5) * 2.5];
      for (let i = 0; i < 90; i++) { const dx = alvo[0] - k.x, dz = alvo[1] - k.z, d = Math.hypot(dx, dz) || 1; C.mover(k, dx / d * V * dt, dz / d * V * dt); k.y = C.pisoEm(k.x, k.z, k.y + 1); if (dentro(k.x, k.z)) { vazou.push(['entrou', a]); break; } }
    }
    for (let a = 0; a < 72; a++) {
      const g = a * Math.PI / 36, [x, z] = window.mundo(p, 3.2, 1.6), k = { x, y, z, raio: 0.4, altura: 1.8 };
      for (let i = 0; i < 60; i++) { C.mover(k, Math.cos(g) * V * dt, Math.sin(g) * V * dt); if (!dentro(k.x, k.z)) { vazou.push(['saiu', a]); break; } }
    }
    return { vazou, fechadas: fechadas.length };
  });
  conferir(r.vazou.length === 0 && r.fechadas === 4, 'correndo a 7,4 m/s de 144 direções, ninguém atravessa parede nem porta fechada', r);

  const s = await pg(() => { // deslizar pela parede da frente inteira, emenda por emenda
    const C = window.__PULSY_TEST__.colisao, p = window.predio('casa-do-sitio'), k = { x: 0, y: p.y, z: 0, raio: 0.4, altura: 1.8 };
    const [x0, z0] = window.mundo(p, -0.6, 0.2), [x1, z1] = window.mundo(p, -0.6, 8.2); k.x = x0; k.z = z0; // parede lateral esquerda, de ponta a ponta
    const ux = (x1 - x0) / 8, uz = (z1 - z0) / 8, [w0, w1] = window.mundo(p, 0.4, 0.2), nx = w0 - x0, nz = w1 - z0; let t = 0;
    while (t < 200 && Math.hypot(k.x - x0, k.z - z0) < 7.5) { C.mover(k, (ux + nx) * 0.7 * 7.4 / 30, (uz + nz) * 0.7 * 7.4 / 30); t++; }
    return { passos: t, ideal: Math.ceil(7.5 / (0.7 * 7.4 / 30)) };
  });
  conferir(s.passos <= s.ideal * 1.1, 'desliza pela parede sem prender nas emendas', s);

  const q = await pg(() => {
    const T = window.__PULSY_TEST__, C = T.colisao, p = window.predio('casa-do-sitio'), res = {}, alvo = {}, passo = (fora) => {
      const [x, z] = window.mundo(p, 5.0 + fora, -3), [x2, z2] = window.mundo(p, 5.0 + fora, 2), k = { x, y: C.pisoEm(x, z, p.y + 1), z, raio: 0.4, altura: 1.8 }, d = Math.hypot(x2 - x, z2 - z);
      for (let i = 0; i < 40; i++) { C.mover(k, (x2 - x) / d * 4.2 / 30, (z2 - z) / d * 4.2 / 30); k.y = C.pisoEm(k.x, k.z, k.y + 1); }
      return { andou: Math.hypot(k.x - x, k.z - z), y: k.y - p.y };
    };
    const raio = (lx, ly, lz, lx2, ly2, lz2) => { const [x, z] = window.mundo(p, lx, lz), [x2, z2] = window.mundo(p, lx2, lz2), dx = x2 - x, dy = ly2 - ly, dz = z2 - z, d = Math.hypot(dx, dy, dz); return C.raio(x, p.y + ly, z, dx / d, dy / d, dz / d, 30, {}); };
    res.fechada = passo(0); res.raioFechada = raio(5, 1.4, -3, 5, 1.4, 6);
    res.usou = T.predios.usar('casa-do-sitio:0');
    res.aberta = passo(0); res.torta = [passo(-0.12), passo(0.12)]; res.raioAberta = raio(5, 1.4, -3, 5, 1.4, 6);
    res.parede = raio(7, 1.4, -3, 7, 1.4, 6);          // aresta cega da frente
    res.janela = raio(3, 1.5, -3, 3, 1.5, 6);          // passa pelo vão e acerta algo lá dentro
    res.peitoril = raio(3, 0.6, -3, 3, 0.6, 6);
    res.telhado = raio(5, 30, 4, 5, 0, 4); res.chao = raio(5, 1.5, -7, 5, 0.2, -12); res.ceu = raio(5, 2, -3, 5, 30, -20);
    return res;
  });
  const vao = (r) => r.andou > 4.4;
  conferir(!vao(q.fechada) && q.fechada.andou < 2.8 && q.raioFechada && q.raioFechada.tipo === 'porta', 'porta fechada segura gente e bala', { f: q.fechada, r: q.raioFechada });
  conferir(q.usou === true && vao(q.aberta) && q.torta.every(vao), 'porta aberta dá passagem, mesmo 12 cm fora do centro', q);
  conferir(Math.abs(q.aberta.y) < 0.001, 'o piso da casa sustenta (10 cm acima do chão)', q.aberta);
  conferir(!q.raioAberta || q.raioAberta.dist > 3.5, 'o raio passa pela porta aberta', q.raioAberta);
  conferir(q.parede && q.parede.tipo === 'parede' && Math.abs(q.parede.dist - 2.9) < 0.01, 'o raio para na face da parede', q.parede);
  conferir((!q.janela || q.janela.dist > 3.5) && q.peitoril && q.peitoril.tipo === 'parede', 'o raio passa pela janela e para no peitoril', { j: q.janela, p: q.peitoril });
  conferir(q.telhado && q.telhado.tipo === 'telhado' && q.chao && q.chao.tipo === 'terreno' && q.ceu === null, 'telhado, terreno e céu', { t: q.telhado, c: q.chao, s: q.ceu });
}

// ── porta pelo botão, barulho, partida guardada ─────────────────────────────────────────────
{
  const p = await pg(() => { const p = window.predio('casa-do-sitio'), [x, z] = window.mundo(p, 5, -1.2); window.ir(x, z); const q = window.__PULSY_TEST__.predios.portas().find((o) => o.id === 'casa-do-sitio:0'); return { aberta: q.aberta, perto: window.__PULSY_TEST__.predios.perto(x, p.y, z, 1.9), nada: window.__PULSY_TEST__.predios.perto(x, p.y, z - 0, 0.3) }; });
  conferir(p.perto === 'casa-do-sitio:0' && p.nada === null, 'Construcoes.portaPerto acha a porta da frente', p);
  await jogo.botao('x', 60); await pg(() => window.__aguaParada.teste.avancar(0.1));
  const d = await pg(() => window.__PULSY_TEST__.predios.portas().find((o) => o.id === 'casa-do-sitio:0').aberta);
  conferir(d === !p.aberta, 'Ⓧ perto da porta abre e fecha', { antes: p.aberta, depois: d });
  const v = await pg(() => {
    const P = window.__PULSY_TEST__.predios, antes = JSON.stringify(P.trocadas());
    window.PulsyGame.saveSession(); P.usar('casa-do-sitio:1'); const mexida = JSON.stringify(P.trocadas()); window.PulsyGame.resumeSession();
    return { antes, mexida, depois: JSON.stringify(P.trocadas()), porta: P.portas().filter((o) => o.id.startsWith('casa-do-sitio:')).length };
  });
  conferir(v.antes !== v.mexida && v.depois === v.antes, 'o estado das portas vai e volta com a partida', v);
  await jogo.estado(['jogando', 'pausado'], 3000); await jogo.botao('a'); await jogo.estado(['jogando'], 4000);
}

// ── escada do sobrado, prédio girado, dentro ────────────────────────────────────────────────
{
  const r = await pg(() => {
    const T = window.__PULSY_TEST__, C = T.colisao, s = T.predios.lista().find((p) => p.arq === 'sobrado'); window.ir(s.x, s.z - 9);
    const p = window.predio(s.id), [x, z] = window.mundo(p, 7, 1.4), [x2, z2] = window.mundo(p, 7, 7), k = { x, y: p.y, z, raio: 0.4, altura: 1.8 }, d = Math.hypot(x2 - x, z2 - z); let salto = 0;
    for (let i = 0; i < 60; i++) { C.mover(k, (x2 - x) / d * 4.2 / 30, (z2 - z) / d * 4.2 / 30); const y = C.pisoEm(k.x, k.z, k.y + 1); salto = Math.max(salto, Math.abs(y - k.y)); k.y = y; }
    return { sobe: k.y - p.y, salto, dentro: [T.predios.dentro(p.x, p.y + 1, p.z), T.predios.dentro(p.x, p.y + 4, p.z), T.predios.dentro(p.x, p.y + 30, p.z), T.predios.dentro(p.x + 12, p.y + 1, p.z)] };
  });
  conferir(Math.abs(r.sobe - 3) < 0.01 && r.salto < 0.2, 'sobe a escada até o andar de cima, sem saltos', r);
  conferir(JSON.stringify(r.dentro) === '[true,true,false,false]', 'Construcoes.dentro', r.dentro);
  const g = await pg(() => {
    const C = window.__PULSY_TEST__.colisao; let p = window.predio('posto-do-trevo'); window.ir(p.x + 14, p.z); p = window.predio('posto-do-trevo'); const vazou = [];
    // a loja do posto, girada 12°: contra as paredes cegas dos lados e do fundo
    for (const [a, b, c, d] of [[1, 15, 8, 15], [15, 13, 8, 13], [6, 20.5, 6, 14], [1, 12, 6, 13]]) { const [x, z] = window.mundo(p, a, b), [x2, z2] = window.mundo(p, c, d), k = { x, y: C.pisoEm(x, z, p.y + 1), z, raio: 0.4, altura: 1.8 }; for (let i = 0; i < 60; i++) { const dx = x2 - k.x, dz = z2 - k.z, l = Math.hypot(dx, dz) || 1; C.mover(k, dx / l * 7.4 / 30, dz / l * 7.4 / 30); } if (Math.hypot(k.x - x2, k.z - z2) < 1) vazou.push([a, b]); }
    const [x, z] = window.mundo(p, 8, 4), t = C.raio(x, p.y + 1, z, 0, 1, 0, 20, {}); return { vazou, t, piso: C.pisoEm(x, z, p.y + 1) - p.y, altura: window.__PULSY_TEST__.predios.dentro(x, p.y + 1, z) };
  });
  conferir(g.vazou.length === 0 && g.t && g.t.tipo === 'laje' && Math.abs(g.piso + 0.05) < 0.02 && g.altura, 'o posto girado segura do mesmo jeito e a cobertura fica no lugar', g);
}

// ── a casa de longe é a mesma casa ──────────────────────────────────────────────────────────
{
  const r = await pg(() => {
    const T = window.__PULSY_TEST__, saida = {}, V = (b) => [b.min, b.max];
    // Raios horizontais e inclinados contra os triângulos das duas versões: onde a de perto é maciça, a
    // de longe não pode deixar passar (canto aberto, empena sem encosto) nem sobrar para fora.
    for (const [id, x, z] of [['casa-do-sitio', -700, 541], ['casa-9', -552, 262], ['farmacia-da-vila', -390, 252], ['igreja-da-vila', -470, 284]]) {
      window.ir(x, z); saida[id] = T.construcoes(id, true).versoes;
    }
    return saida;
  });
  // 1 quadro = 13 cm: uma fresta de verdade corre a parede inteira e soma dezenas (a versão antiga dava 48);
  // um ou dois pontos soltos são arredondamento na emenda de dois triângulos.
  const ruins = Object.keys(r).filter((k) => r[k].caixa > 0.35 || r[k].frestas > 2 || r[k].silhueta < 0.96);
  conferir(ruins.length === 0, 'a casa de longe não tem fresta e tem a mesma caixa e a mesma silhueta da de perto', r);
}

// ── recipientes ─────────────────────────────────────────────────────────────────────────────
{
  const lista = () => pg(() => { const T = window.__PULSY_TEST__, v = {}; for (const [x, z] of [[-745, 704], [-700, 540], [-559, 672], [-570, 260], [-450, 252], [-390, 250], [-470, 290], [-434, 176], [-260, 238], [-860, 580]]) { window.ir(x, z); for (const q of T.recipientes.lista()) v[q.id] = [q.tipo, q.predio, q.zona, q.categoria, +q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2)]; } return v; });
  const a = await lista(); await pg(() => { window.ir(500, 0); window.ir(-900, -700); }); const b = await lista();
  conferir(JSON.stringify(a) === JSON.stringify(b) && Object.keys(a).length > 100, `os ${Object.keys(a).length} recipientes têm o mesmo id e lugar em duas gerações`, Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).slice(0, 5));
  const tipos = ['armario', 'geladeira', 'estante', 'fogao', 'comoda', 'caixote', 'mala', 'porta-malas', 'balcao', 'gaveta', 'corpo'];
  conferir(Object.keys(a).every((k) => tipos.includes(a[k][0]) && /^saque-/.test(a[k][3])), 'tipo e categoria de saque são os do contrato', Object.keys(a).filter((k) => !tipos.includes(a[k][0]) || !/^saque-/.test(a[k][3])));
  const conta = {}; for (const k in a) if (a[k][1]) conta[a[k][1]] = (conta[a[k][1]] || 0) + 1;
  const minimo = { 'casa-do-sitio': 4, 'casa-9': 4, 'casa-8': 6, 'casa-2': 6, 'mercadinho-da-vila': 12, 'farmacia-da-vila': 6, 'posto-policial': 6, 'posto-do-trevo': 4, 'oficina-do-entroncamento': 5, 'celeiro-velho': 12, 'igreja-da-vila': 3 };
  conferir(Object.keys(minimo).every((k) => conta[k] >= minimo[k]), 'cada prédio tem pelo menos os recipientes de 20-mapa.md §6', conta);

  // anda de verdade: da porta, em grade de 25 cm, com o corpo do jogador; cada um tem de ser achado de algum ponto pisado
  const p = await pg(() => {
    const T = window.__PULSY_TEST__, C = T.colisao, falta = [], alvo = T.predios.lista();
    for (const id of ['casa-do-sitio', 'casa-9', 'casa-7', 'casa-0', 'casa-1', 'casa-3', 'casa-4', 'casa-8', 'casa-14', 'casa-2', 'casa-11', 'mercadinho-da-vila', 'farmacia-da-vila', 'posto-policial', 'posto-do-trevo', 'borracharia-do-trevo', 'celeiro-velho', 'igreja-da-vila']) {
      const p0 = alvo.find((q) => q.id === id); window.ir(p0.x + 1, p0.z + 1); const p = window.predio(id);
      for (const q of T.predios.portas()) if (q.id.startsWith(id + ':') && !q.aberta) T.predios.usar(q.id);
      const meus = T.recipientes.lista().filter((q) => q.predio === id), achados = new Set(), P = 0.25, visto = new Set(), fila = [], R = Math.ceil((Math.max(p.hx, p.hz) + (id.startsWith('casa-') ? 10 : 2.5)) / P);
      const por = (i, j, y) => { const k = i + ',' + j + ',' + Math.round(y); if (visto.has(k) || Math.abs(i) > R || Math.abs(j) > R) return; visto.add(k); fila.push([i, j, y]); };
      // sai de fora, dos quatro lados
      for (let s = -R; s <= R; s += 4) for (const [i, j] of [[s, -R], [s, R], [-R, s], [R, s]]) { const x = p.x + i * P, z = p.z + j * P, y = C.pisoEm(x, z, window.altura(x, z) + 1); if (C.livre(x, z, 0.3)) por(i, j, y); }
      while (fila.length) {
        const [i, j, y] = fila.pop(), x = p.x + i * P, z = p.z + j * P;
        if ((i + j) % 2 === 0) for (let a = 0; a < 8; a++) { const q = T.recipientes.perto(x, y, z, Math.cos(a * Math.PI / 4), Math.sin(a * Math.PI / 4), 1.1); if (q) achados.add(q); }
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = { x, y, z, raio: 0.35, altura: 1.75 }; C.mover(k, di * P, dj * P); if (Math.abs(k.x - x - di * P) + Math.abs(k.z - z - dj * P) < 0.02) por(i + di, j + dj, C.pisoEm(k.x, k.z, y + 0.45)); }
      }
      for (const q of meus) if (!achados.has(q.id)) falta.push([q.id, +(q.x - p.x).toFixed(1), +(q.z - p.z).toFixed(1), p.rumo]);
    }
    return falta;
  });
  conferir(p.length === 0, 'todo recipiente de 18 prédios é alcançado andando desde a rua', p);

  const m = await pg(() => {
    const T = window.__PULSY_TEST__; window.ir(-700, 540); const id = T.recipientes.lista().find((q) => q.predio === 'casa-do-sitio' && q.tipo === 'armario').id, antes = T.cenario.resumo();
    T.recipientes.marcar(id, true); for (let i = 0; i < 6; i++) window.__aguaParada.teste.avancar(0.05); const meio = T.recipientes.aberto(id), depois = T.cenario.resumo(); window.ir(500, 0); window.ir(-700, 540); const volta = T.recipientes.aberto(id); T.recipientes.marcar(id, false);
    return { id, meio, volta, desmarca: T.recipientes.aberto(id), malhas: [antes.malhas, depois.malhas], ms: T.cenario.tempos()[3] };
  });
  conferir(m.meio === true && m.volta === true && m.desmarca === false && m.malhas[0] === m.malhas[1] && m.ms < 8, `marcar vasculhado troca o móvel sem refazer o pedaço (${m.ms.toFixed(1)} ms) e continua marcado na volta`, m);
}

// ── letreiros ───────────────────────────────────────────────────────────────────────────────
{
  const r = await pg(async () => {
    const T = window.__PULSY_TEST__, C = T.colisao, l = T.letreiros.lista(), O = T.letreiros.onde, im = new Image(); im.src = T.letreiros.textura(); await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const fraco = [], tapado = [];
    for (const k in O) { // contraste entre os 10% mais claros e os 10% mais escuros de cada desenho
      if (k.startsWith('xis')) continue; const q = O[k], d = g.getImageData(q[0] + 12, q[1] + 12, q[2] - 24, q[3] - 24).data, v = []; for (let i = 0; i < d.length; i += 4) v.push(0.2126 * (d[i] / 255) ** 2.2 + 0.7152 * (d[i + 1] / 255) ** 2.2 + 0.0722 * (d[i + 2] / 255) ** 2.2);
      v.sort((x, y) => x - y); const e = v[v.length * 0.06 | 0], cl = v[v.length * 0.94 | 0]; if ((cl + 0.05) / (e + 0.05) < 3) fraco.push([k, +((cl + 0.05) / (e + 0.05)).toFixed(2)]);
    }
    for (const s of l.filter((q) => ['mercado', 'farmacia', 'policia', 'escola', 'padaria', 'borracharia', 'oficina', 'posto', 'vila'].includes(q.qual))) { window.ir(s.x + s.nx * 8, s.z + s.nz * 8); const h = C.raio(s.x + s.nx * 0.2, s.y, s.z + s.nz * 0.2, s.nx, 0, s.nz, 5, {}); if (h && h.tipo !== 'terreno') tapado.push([s.qual, h.tipo, +h.dist.toFixed(1)]); }
    return { n: l.length, nomes: [...new Set(l.map((q) => q.qual))].length, fraco, tapado, baixos: l.filter((q) => q.y - q.h / 2 < window.altura(q.x, q.z) + 0.3).map((q) => q.qual) };
  });
  const faltam = await jogo.pg(() => { const l = window.__PULSY_TEST__.letreiros.lista(); return ['supermercado', 'hospital', 'rodoviaria', 'bombeiros'].filter((q) => !l.some((s) => s.qual === q)); }).catch((e) => [String(e)]);
  conferir(!faltam.length, 'supermercado, hospital, rodoviária e bombeiros têm o nome na fachada' + (faltam.length ? ': faltam ' + faltam.join(', ') : ''));
  conferir(r.n > 40 && r.nomes >= 18 && !r.fraco.length && !r.tapado.length && !r.baixos.length, `${r.n} letreiros e avisos legíveis: contraste de 3 ou mais e nada na frente`, r);
}

// ── caminhão, muitas formas, vazamento, custo ───────────────────────────────────────────────
{
  const r = await pg(() => {
    const C = window.__PULSY_TEST__.colisao, ids = []; let pior = 0, n = 0; window.ir(-760, 700);
    const k = { x: -742, y: window.altura(-742, 696), z: 696, raio: 0.4, altura: 1.8 }; for (let i = 0; i < 60; i++) C.mover(k, -0.1, 0.2); // vai contra o comboio
    const caminhao = C.raio(-742, k.y + 1.2, 692, -0.5, 0, 0.8660254, 40, {});
    for (let i = 0; i < 4000; i++) ids.push(i % 2 ? C.inserirCaixa({ x: -900 + (i * 37 % 300), z: 500 + (i * 53 % 300), lx: 1, lz: 0.2, y: 0, altura: 3, rumo: i }) : C.inserirCirculo(-900 + (i * 41 % 300), 500 + (i * 59 % 300), 0.3, 0, 5));
    const s = {}, t0 = performance.now(); for (let i = 0; i < 2000; i++) { const a = i * 0.37; if (C.raio(-750, 3, 650, Math.cos(a), 0.01, Math.sin(a), 100, s)) n++; } const tr = (performance.now() - t0) / 2000;
    const t1 = performance.now(); for (let i = 0; i < 20000; i++) { k.x = -900 + i % 300; k.z = 500 + (i * 7) % 300; C.mover(k, 0.2, 0.1); } const tm = (performance.now() - t1) / 20000;
    ids.forEach((i) => C.remover(i)); return { caminhao, raioMs: tr, moverMs: tm, n };
  });
  conferir(r.caminhao && r.caminhao.tipo === 'veiculo', 'o caminhão do comboio para a bala', r.caminhao);
  conferir(r.raioMs < 0.5 && r.moverMs < 0.05, `com 4000 formas a mais: raio de 100 m em ${(r.raioMs * 1000).toFixed(0)} µs, mover em ${(r.moverMs * 1000).toFixed(1)} µs`, r);

  const v = await pg(() => {
    const T = window.__PULSY_TEST__, foto = () => { const i = window.__aguaParada.info(); return [T.colisao.total(), T.colisao.celulas(), i.geometrias, i.texturas, T.predios.portas().length, T.cenario.resumo().obras]; };
    const volta = () => { window.ir(-450, 250); window.ir(300, 120); window.ir(-760, 700); window.__aguaParada.teste.olharPara(0, 0.1, 3); };
    volta(); volta(); const a = foto(); volta(); volta(); volta(); return { a, b: foto() };
  });
  conferir(JSON.stringify(v.a) === JSON.stringify(v.b), 'sair e voltar não vaza forma, geometria, textura nem porta', v);

  const so = await pg(() => {
    window.ir(-700, 540); window.__aguaParada.teste.avancar(3);
    const T = window.__PULSY_TEST__, casa = T.predios.lista().find((p) => p.id === 'casa-do-sitio'); let maior = 0, longe = 1;
    for (let a = 0; a < 6.28; a += 0.2) { const s = T.cenario.sombra(casa.x + Math.cos(a) * (casa.hx + 2.2), casa.z + Math.sin(a) * (casa.hz + 2.2)); maior = Math.max(maior, s); longe = Math.min(longe, s); }
    return { maior, longe };
  });
  conferir(so.maior === null || (so.maior > 0.8 && so.longe < 0.2), 'a casa faz sombra no chão de um lado só', so);

  const c = await pg(() => {
    const T = window.__PULSY_TEST__, saida = {};
    for (const [n, x, z] of [['começo', -760, 700], ['sítio', -697, 540], ['posto', -575, 662], ['vila', -450, 252], ['vila oeste', -575, 260], ['dentro do sobrado', -570, 273]]) { for (const q of ['alta', 'media', 'baixa']) { const t = window.__aguaParada.teste; t.qualidade(q); window.ir(x, z); const g = t.varrer(q); T.cenario.mostrar(false); const v = t.varrer(q); T.cenario.mostrar(true); saida[n + ' (' + q + ')'] = { desenhos: g.desenhos, triangulos: g.triangulos, d: g.desenhos - v.desenhos, t: g.triangulos - v.triangulos }; } }
    window.__aguaParada.teste.qualidade('alta');
    return saida;
  });
  for (const n in c) console.log(`  · ${n}: pior giro ${c[n].desenhos} chamadas, ${c[n].triangulos} triângulos; destes, deste conjunto: ${c[n].d} e ${c[n].t}`);
  // vale o jogo inteiro contra os tetos de plano/45-direcao-visual.md
  const teto = { alta: [60, 80000], media: [48, 55000], baixa: [36, 38000] };
  const passou = Object.keys(c).filter((n) => { const q = teto[n.match(/\((\w+)\)$/)[1]]; return c[n].desenhos > q[0] || c[n].triangulos > q[1]; });
  conferir(passou.length === 0, 'o jogo inteiro cabe nos tetos de cada qualidade, no pior giro de seis lugares', passou);
}

// A marca da enchente: a beira torta é do material, e só vale para o que a cheia da Vila tocou (a normal vem um tico mais curta).
{
  const m = await jogo.pg(() => { const W = window.__PULSY_TEST__, t = window.__aguaParada.teste, R = [];
    for (const [x, z] of [[-498, 258], [285, 150]]) { t.teleportar(x, z); t.avancar(2); W.cenario.terminar(); t.avancar(0.1); let sim = 0, nao = 0;
      W.comodos.cena().traverse((o) => { if (!o.isMesh || !o.material || o.material.name !== 'malhas-cenario') return; const N = o.geometry.attributes.normal, P = o.geometry.attributes.position; if (!N || !P || !(N.array instanceof Int8Array)) return;
        for (let i = 0; i < N.count; i += 3) { const px = P.getX(i) + o.matrixWorld.elements[12], pz = P.getZ(i) + o.matrixWorld.elements[14]; if (Math.hypot(px - x, pz - z) > 40) continue; const g = (1 - Math.hypot(N.getX(i), N.getY(i), N.getZ(i))) * 20; if (g > -0.4 && g - Math.floor(g + 0.5) > 0.14) sim++; else nao++; } });
      R.push([sim, nao]); } return R; }).catch((e) => [String(e)]);
  conferir(m.length === 2 && m[0][0] > 500 && m[0][1] < m[0][0] * 0.02 && m[1][0] === 0 && m[1][1] > 500, 'a marca torta da enchente está em tudo o que a cheia tocou na Vila, e em nada da cidade', m);
}

// O piso da praça é liso e a terra tem ondas: onde ela furava o piso, a malha desenhada baixa (na 0.14.0 sobrava uma faixa de uma cor só).
{
  const f = await jogo.pg(() => { const t = window.__aguaParada.teste, E = window.__PULSY_TEST__.estradas; t.teleportar(-700, 560); t.avancar(1); E.furava(); t.teleportar(285, 150); t.avancar(2); return E.furava(); });
  conferir(f > 0.05 && f <= 0.6, `na praça da matriz a terra que furava o piso baixou (até ${f.toFixed(2)} m)`, f);
  // na 0.17.0, 15 cm de terra lisa por 32 m ao longo da guia sul: a célula era dada por coberta e o piso acabava antes da beira
  const tira = await jogo.pg(() => { const E = window.__PULSY_TEST__.estradas; return [[4, 2], [3, 2], [5, 2], [4, 1], [6, 2]].map((q) => E.tiraLisa(q[0], q[1])); });
  // na 0.18.0 cada ponto da pista pagava o sombreador da terra e o do asfalto: no S10+ quente, 43 quadros em vez de 60
  const some = await jogo.pg(() => [[-655, 688], [-770, 703], [285, 150], [482, -60], [-590, 258]].map(([x, z]) => { const t = window.__aguaParada.teste; t.teleportar(x, z); t.avancar(2); return window.__PULSY_TEST__.estradas.terraEscondida(x, z).map((v) => +v.toFixed(2)); }));
  conferir(some.every((q) => q[0] > 1000 && q[2] > 0.85), 'debaixo da pista a terra não é pintada, na rodovia (também na divisa de dois pedaços, ao lado do comboio), na cidade e na Vila', some);
  conferir(some.every((q) => q[1] === 0), 'e onde não há pista ela nunca some', some);
  const morro = await jogo.pg(() => { const t = window.__aguaParada.teste; t.teleportar(480, -130); t.avancar(2); let n = 0; for (let z = -205; z < -160; z += 0.5) for (let x = 476; x < 484; x += 0.5) if (window.__PULSY_TEST__.pedacos.escondida(x, z)) n++; return n; });
  conferir(morro === 0, 'nem no morro, por cima do túnel', morro);
  conferir(tira[0] && tira[0][1] > 200 && tira.every((q) => !q || q[0] < 0.3), 'e nenhuma tira de terra lisa sobra na beira do piso', tira);
}

const e = jogo.erros();
conferir(e.length === 0, 'nenhum erro no console', e.slice(0, 5));
conferir((await jogo.violacoes()).length === 0, 'nenhuma violação da CSP');
await jogo.fechar();
terminar('mundo');
