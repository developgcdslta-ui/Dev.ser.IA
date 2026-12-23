/**
 * Uma Base de mentira, só com o que Estruturas usa do contrato (plano 50 §4.3.1): lotes, pecas, loteEm, coberto, aoMudar.
 * Grade, giro e meio da peça como na 66-base: rumo = giro · 90°, a frente é +Z, peça de duas células avança uma célula.
 * Roda DENTRO da página: `await jogo.pg(DUBLE)` e depois `window.__base.por(...)`.
 */
export const DUBLE = () => {
  const LOTES = [['lote-sitio', -716, -684, 544, 576], ['lote-campo', -384, -336, 314, 346]], DUAS = { cama: 1, 'bancada-mecanica': 1, 'escada-de-madeira': 1 };
  const FX = [0, 1, 0, -1], FZ = [1, 0, -1, 0], altura = (x, z) => window.__aguaParada.teste.mundo(x, z).altura;
  const ouvintes = [], P = LOTES.map(() => []); let serie = 0;
  const B = {
    lotes: LOTES.map((l, i) => ({ i, id: l[0], x0: l[1], x1: l[2], z0: l[3], z1: l[4], y: altura((l[1] + l[2]) / 2, (l[3] + l[4]) / 2) })),
    pecas: (l) => P[l], loteEm: (x, z) => B.lotes.findIndex((l) => x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1), aoMudar: (fn) => ouvintes.push(fn), refeitas: [], redesenhar: (p) => B.refeitas.push(p.n),
    coberto: (x, y, z) => { const l = B.loteEm(x, z); return l >= 0 && P[l].some((p) => /^(telhado|piso)/.test(p.id) && p.y > y && Math.abs(p.x - x) <= 1 && Math.abs(p.z - z) <= 1); },
    por: (id, lote, cx, cz, andar = 0, giro = 0, dados = {}, h = 0) => {
      const L = B.lotes[lote], x = L.x0 + cx * 2 + 1, z = L.z0 + cz * 2 + 1, d = DUAS[id] ? 1 : 0;
      const p = { n: ++serie, id, lote, cx, cz, andar, giro, x: x + FX[giro] * d, y: L.y + h + andar * 3, z: z + FZ[giro] * d, rumo: giro * Math.PI / 2, vida: 100, dados };
      P[lote].push(p); ouvintes.forEach((f) => f(lote, p, 'por')); return p;
    },
    tirar: (p) => { const L = P[p.lote], i = L.indexOf(p); if (i >= 0) { L.splice(i, 1); ouvintes.forEach((f) => f(p.lote, p, 'tirar')); } },
    limpar: () => P.forEach((L) => L.slice().forEach(B.tirar)),
    telhado: (lote, cx0, cx1, cz0, cz1, h = 0) => { for (let x = cx0; x <= cx1; x++) for (let z = cz0; z <= cz1; z++) B.por('telhado-de-madeira', lote, x, z, 1, 0, {}, h); },
    /** Desenha as peças com a vitrine de 57 (no jogo quem desenha é a 66). `avulsas`: arestas [id, variacao, cx, cz, giro, y, folha?, angulo?]. */
    desenhar: (nivel = 0, avulsas = []) => {
      const q = (p, v, extra) => { const L = B.lotes[p.lote], g = p.giro, x = L.x0 + p.cx * 2, z = L.z0 + p.cz * 2; return [p.id, v, nivel, x + (g === 2 || g === 3 ? (g === 2 ? 2 : 2) : 0) * (g === 3 ? 1 : 1), p.y, z + (g === 2 || g === 1 ? 2 : 0), (4 - g) % 4, ...(extra || [])]; };
      return window.__PULSY_TEST__.malhasBase.mostrar(P.flat().map((p) => q(p, window.__variacao ? window.__variacao(p) : (p.cx + p.cz) % 3)).concat(avulsas.map((a) => q({ id: a[0], lote: 0, cx: a[2], cz: a[3], giro: a[4], y: B.lotes[0].y + a[5] }, a[1], a.slice(6)))));
    },
  };
  window.__base = B; return window.__PULSY_TEST__.estruturas.usarBase(B);
};
