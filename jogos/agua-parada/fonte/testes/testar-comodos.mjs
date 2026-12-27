/**
 * Casas por dentro (98-comodos e os materiais de 32-malhas): cortina, tapete, lâmpada e azulejo no lugar, sem guardar coisa
 * nem barrar ninguém; cada móvel com o material certo; a porta de dentro com a luz do cômodo; e o forro que não pisca enquanto
 * um pedaço do mapa nasce.
 *   node testar-comodos.mjs [--cartucho x.html]
 */
import { abrir, conferir, terminar } from './comum.mjs';
const j = await abrir({ prefs: { som: false } }); conferir(await j.comecar(), 'começa a partida');
await j.pg(() => { const W = window.__PULSY_TEST__; W.afogados.ambiente(false); W.afogados.limpar(); window.requestAnimationFrame = () => 0; });

let r = await j.pg(() => {
  const W = window.__PULSY_TEST__, R = { casas: 0, tipos: {}, fora: [], cortinaRuim: [], lampadaRuim: [], semAzulejo: [], repetido: 0 };
  const t = window.__aguaParada.teste; for (const [x, z] of [[-700, 520], [-640, 560], [311, 134], [384, 133]]) { t.teleportar(x, z); t.avancar(0.8); W.cenario.terminar(); t.avancar(0.3); W.cenario.terminar(); }
  W.predios.lista().concat(W.urbanos.lista ? W.urbanos.lista() : []).forEach((p) => {
    const F = W.comodos.feitos[p.id]; if (!F || !F[1].length) return; R.casas++; const visto = {}, M = F[0], L = F[1], nx = p.hx * 2, nz = p.hz * 2;
    L.forEach((m) => {
      R.tipos[m[0]] = (R.tipos[m[0]] || 0) + 1; const k = m.slice(0, 5).join(); if (visto[k]) R.repetido++; visto[k] = 1;
      if (m[1] < 0.09 || m[2] < 0.09 || m[1] > nx - 0.09 || m[2] > nz - 0.09) R.fora.push(p.id + ' ' + m.slice(0, 5));
      if (m[0] === 'cortina' && M.some((q) => q[0] === 'guarda-roupa' && (q[4] || 0) === m[4] && Math.hypot(q[1] - m[1], q[2] - m[2]) < 0.6)) R.cortinaRuim.push(p.id);
      if (m[0] === 'lampada-no-fio' && m[5].y !== 2.86) R.lampadaRuim.push(p.id);
    });
    if (M.some((m) => m[0] === 'fogao') && /^(casa|sobrado|fazenda)/.test(p.arq) && !L.some((m) => m[0] === 'azulejo-da-cozinha')) R.semAzulejo.push(p.id);
  });
  return R;
});
conferir(r.casas >= 8 && ['cortina', 'tapete', 'lampada-no-fio', 'azulejo-da-cozinha', 'cisco'].every((k) => r.tipos[k] > 2), `os cômodos têm cortina, tapete, lâmpada, azulejo e cisco (${r.casas} prédios)`, r.tipos);
conferir(!r.fora.length && !r.repetido, 'nada passa da parede nem se repete no mesmo lugar', [r.fora.slice(0, 4), r.repetido]);
conferir(!r.cortinaRuim.length && !r.lampadaRuim.length && !r.semAzulejo.length, 'cortina longe do guarda-roupa, lâmpada no forro, toda cozinha de casa com azulejo', r);

r = await j.pg(() => { const W = window.__PULSY_TEST__, t = window.__aguaParada.teste, p = W.predios.lista().find((q) => q.id === 'casa-do-sitio'); t.teleportar(p.x, p.z); t.avancar(1.5); W.cenario.terminar(); t.avancar(0.3);
  const rec = W.recipientes.lista().filter((q) => q.predio === p.id).map((q) => q.tipo); return { rec, d: W.construcoes(p.id) }; });
conferir(r.rec.length > 2 && !r.rec.some((t) => /cortina|tapete|lampada|azulejo|cisco/.test(t)), `só os móveis de sempre guardam coisa (${r.rec.length})`, r.rec);

r = await j.pg(() => { // o tipo de superfície vai no comprimento da normal da malha de cada coisa
  const G = window.__PULSY_TEST__.comodos.malha, conta = (id, v) => { const n = G(id, v || 0).attributes.normal.array, H = {}; for (let i = 0; i < n.length; i += 3) { const l = Math.round(Math.hypot(n[i], n[i + 1], n[i + 2]) * 2) / 2; H[l] = (H[l] || 0) + 1; } const t = n.length / 3; for (const k in H) H[k] = +(H[k] / t).toFixed(2); return H; };
  return { mesa: conta('mesa'), sofa: conta('sofa'), geladeira: conta('geladeira'), cortina: conta('cortina'), azulejo: conta('azulejo-da-cozinha'), armario: conta('armario') }; });
const parte = (h, ...k) => k.reduce((s, q) => s + (h[q] || 0), 0);
conferir(parte(r.mesa, 9, 9.5) > 0.6 && parte(r.armario, 9, 9.5) > 0.7, 'mesa e armário são de madeira, com veio', [r.mesa, r.armario]);
conferir(parte(r.sofa, 10) > 0.6 && parte(r.cortina, 10) > 0.5 && parte(r.geladeira, 8.5) > 0.4 && parte(r.azulejo, 4.5) > 0.4, 'sofá e cortina de pano, geladeira lisa, azulejo na cozinha', r);

r = await j.pg(() => { // porta de dentro: malha própria, com a luz do cômodo
  const C = window.__PULSY_TEST__.comodos.cena(), d = C.children.find((m) => m.name === 'portas-dentro'); if (!d) return null; let mi = 9, ma = 0; for (let i = 0; i < d.count; i++) { const g = d.instanceColor.array[i * 3 + 1]; mi = Math.min(mi, g); ma = Math.max(ma, g); } const n = d.geometry.attributes.normal.array; let lado = 0; for (let i = 0; i < n.length; i += 3) if (Math.abs(n[i]) + Math.abs(n[i + 2]) > 0.01) lado++; return { n: d.count, mi, ma, lado }; });
conferir(r && r.n > 0 && r.mi > 0.35 && r.ma < 6 && r.lado === 0, 'a porta de dentro tem a luz do cômodo, e não a do sol', r);

r = await j.pg(() => { // andando pela cidade com pedaços nascendo: nenhuma malha com luz fica sem a normal (o three trocaria o sombreador do material inteiro)
  const W = window.__PULSY_TEST__, t = window.__aguaParada.teste, C = W.comodos.cena(), ruim = {}; let novas = 0; const viu = new Set();
  for (const [x, z] of [[311, 134], [384, 133], [214, 40], [-700, 520], [-640, 560]]) { t.teleportar(x, z); for (let q = 0; q < 45; q++) { t.avancar(1 / 30); C.traverseVisible((m) => { if (!m.isMesh || !m.material.isMeshLambertMaterial) return; if (m.name === 'cenario' || m.name === 'interior') { if (!viu.has(m.id)) { viu.add(m.id); novas++; } } if (!m.geometry.attributes.normal && !m.material.flatShading) ruim[m.name || m.type] = (ruim[m.name || m.type] || 0) + 1; }); } }
  return { novas, ruim }; });
conferir(r.novas > 20 && !Object.keys(r.ruim).length, `o forro não pisca enquanto o mapa nasce (${r.novas} malhas vistas)`, r.ruim);
r = await j.pg(() => { // a estrada, o pátio, a mancha de sombra e a terra não atravessam o piso das casas
  const T = window.__PULSY_TEST__, t = window.__aguaParada.teste, PS = T.predios.lista(), feito = {}, ruim = {}; let n = 0; const CENA = T.comodos.cena();
  for (const [x, z] of [[-700, 520], [-640, 560], [-560, 560], [287, 216], [311, 134], [275, 248], [466, 233], [391, 12], [585, 14]]) { t.teleportar(x, z); t.avancar(0.6); T.cenario.terminar(); t.avancar(0.3);
    const V = PS.filter((p) => !feito[p.id] && p.piso !== undefined && !/posto|rodoviaria/.test(p.arq) && Math.hypot(p.x - x, p.z - z) < 90); V.forEach((p) => { feito[p.id] = 1; n++; });
    CENA.traverseVisible((m) => { if (!m.isMesh || m.isInstancedMesh || (m.name !== 'estrada' && m.name !== 'chao')) return; const g = m.geometry, p = g.attributes.position, ix = g.index, fim = Math.min(ix ? ix.count : p.count, g.drawRange.count), e = m.matrixWorld.elements, v = [[], [], []];
      for (let i = 0; i < fim; i += 3) { for (let d = 0; d < 3; d++) { const k = ix ? ix.getX(i + d) : i + d; v[d] = [p.getX(k) + e[12], p.getY(k) + e[13], p.getZ(k) + e[14]]; } const lim = (q, f) => f(v[0][q], v[1][q], v[2][q]), x0 = lim(0, Math.min), x1 = lim(0, Math.max), z0 = lim(2, Math.min), z1 = lim(2, Math.max), ym = lim(1, Math.max), D = (v[1][2] - v[2][2]) * (v[0][0] - v[2][0]) + (v[2][0] - v[1][0]) * (v[0][2] - v[2][2]); if (Math.abs(D) < 1e-7) continue;
        for (const P of V) { if (ym < P.piso || x1 < P.x - 14 || x0 > P.x + 14 || z1 < P.z - 14 || z0 > P.z + 14) continue; const c = Math.cos(P.rumo), s = Math.sin(P.rumo);
          for (let lx = -P.hx + 0.2; lx < P.hx - 0.1; lx += 0.5) for (let lz = -P.hz + 0.2; lz < P.hz - 0.1; lz += 0.5) { const X = P.x + lx * c + lz * s, Z = P.z - lx * s + lz * c; if (X < x0 || X > x1 || Z < z0 || Z > z1) continue; const a = ((v[1][2] - v[2][2]) * (X - v[2][0]) + (v[2][0] - v[1][0]) * (Z - v[2][2])) / D, b = ((v[2][2] - v[0][2]) * (X - v[2][0]) + (v[0][0] - v[2][0]) * (Z - v[2][2])) / D; if (a < 0 || b < 0 || a + b > 1) continue; const y = a * v[0][1] + b * v[1][1] + (1 - a - b) * v[2][1] - P.piso; if (y > 0.004) ruim[P.id] = Math.max(ruim[P.id] || 0, +y.toFixed(3)); } } } }); }
  return { n, ruim }; });
conferir(r.n > 60 && !Object.keys(r.ruim).length, `nem estrada nem terra atravessa o piso das casas (${r.n} prédios)`, r.ruim);
r = await j.pg(() => { // de noite a madeira escura sumia no preto: a tinta da porta sobe quando a luz cai, sem passar do ponto
  const W = window.__PULSY_TEST__, t = window.__aguaParada.teste, p = W.predios.lista().find((q) => q.id === 'casa-1'), R = {}; t.teleportar(p.x, p.z); t.avancar(1); W.cenario.terminar();
  for (const h of [12, 22]) { W.clima.fixar(h, 0); for (let k = 0; k < 5; k++) t.avancar(0.4); const d = W.comodos.cena().children.find((m) => m.name === 'portas-dentro'); let s = 0; for (let i = 0; i < d.count; i++) s += d.instanceColor.array[i * 3 + 1]; R[h] = s / d.count; } W.clima.fixar(12, 0); return R; });
conferir(r[22] > r[12] * 1.5 && r[22] < r[12] * 2.2, 'à noite a porta de dentro não some no preto', r);
r = await j.pg(() => { // a luz pintada não dá degrau na emenda do painel de janela com o liso
  const W = window.__PULSY_TEST__, t = window.__aguaParada.teste, R = { n: 0, pior: 0 };
  for (const id of ['igreja-da-vila', 'casa-1', 'casa-do-sitio']) { const p = W.predios.lista().find((q) => q.id === id), c = Math.cos(p.rumo), s = Math.sin(p.rumo), H = {}; t.teleportar(p.x, p.z); t.avancar(1); W.cenario.terminar(); t.avancar(0.3); W.comodos.cena().updateMatrixWorld(true);
    W.comodos.cena().traverseVisible((m) => { if (!m.isMesh || m.isInstancedMesh || m.name !== 'cenario' || !m.geometry.attributes.color) return; const g = m.geometry, q = g.attributes.position, K = g.attributes.color, e = m.matrixWorld.elements;
      for (let i = 0; i < q.count; i++) { const dx = q.getX(i) + e[12] - p.x, dz = q.getZ(i) + e[14] - p.z, y = q.getY(i) + e[13] - p.piso; if (Math.abs(dx) > 12 || Math.abs(dz) > 12 || y < 0.05 || y > 3) continue; const lx = dx * c - dz * s, lz = dx * s + dz * c, quina = (v) => Math.abs(v / 2 - Math.round(v / 2)) < 0.004; if (!quina(lx + p.hx) && !quina(lz + p.hz)) continue; const k = lx.toFixed(2) + ',' + lz.toFixed(2); (H[k] = H[k] || []).push([y, K.getX(i)]); } });
    for (const k in H) { const L = H[k], um = L.filter((v) => Math.abs(v[0] - 1) < 0.003), em = (y) => L.filter((v) => Math.abs(v[0] - y) < 0.003).map((v) => v[1]); if (!um.length || !em(2.1).length || !em(0.12).length) continue; // beira de janela: as fiadas que o painel liso tem
      // o painel liso dobra em fiadas que dependem da marca da enchente: serve qualquer par (abaixo, acima) que passe reto pelo vértice
      const B = L.filter((v) => v[0] < 0.99), A = L.filter((v) => v[0] > 1.01);
      for (const u of um) { let d = 9; for (const x of B) for (const z of A) d = Math.min(d, Math.abs(u[1] - (x[1] + (z[1] - x[1]) * (1 - x[0]) / (z[0] - x[0])))); R.n++; if (d > R.pior) { R.pior = d; R.onde = [id, k, u[1]]; } } } }
  return R; });
conferir(r.n > 20 && r.pior < 0.03, `a parede não muda de tom na emenda ao lado da janela (${r.n} vértices)`, r);
conferir(!j.erros().length, 'nenhum erro no console', j.erros().slice(0, 3));
await j.fechar(); terminar('Cômodos');
