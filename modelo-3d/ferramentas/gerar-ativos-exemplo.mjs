#!/usr/bin/env node
/**
 * Gera os ativos de EXEMPLO do kit, sem depender de nenhum programa:
 *
 *   ativos/modelos/robo.glb     personagem em peças, com 3 animações (parado, andar, comemorar)
 *   ativos/modelos/cristal.glb  coletável
 *   ativos/texturas/chao.png    detalhe do chão (128×128, repete)
 *   ativos/dados/fase-1.json    posição de cristais, árvores e pedras (dados grandes vão aqui)
 *
 * No seu jogo os modelos vêm do Blender (Arquivo → Exportar → glTF 2.0, formato .glb) e passam pelo
 * gltf-transform (veja docs/07-jogos-3d.md). Este script existe para o kit funcionar sem nada
 * instalado e para mostrar, em pouco código, o que há dentro de um GLB.
 *
 *     npm run ativos-exemplo
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const destino = (...p) => { const f = path.join(KIT, 'ativos', ...p); fs.mkdirSync(path.dirname(f), { recursive: true }); return f; };

// ── GLB mínimo ────────────────────────────────────────────────────────────────────────────────
class Glb {
  constructor() { this.json = { asset: { version: '2.0', generator: 'modelo-3d do Dev.ser.IA' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }], animations: [] }; this.partes = []; this.tamanho = 0; }
  dados(tipada, alvo) {
    const buf = Buffer.from(tipada.buffer, tipada.byteOffset, tipada.byteLength);
    const pad = (4 - (this.tamanho % 4)) % 4;
    if (pad) { this.partes.push(Buffer.alloc(pad)); this.tamanho += pad; }
    const vista = { buffer: 0, byteOffset: this.tamanho, byteLength: buf.length };
    if (alvo) vista.target = alvo;
    this.partes.push(buf); this.tamanho += buf.length;
    this.json.bufferViews.push(vista);
    return this.json.bufferViews.length - 1;
  }
  acessor(tipada, tipo, componente, n, extra = {}, alvo) {
    this.json.accessors.push({ bufferView: this.dados(tipada, alvo), componentType: componente, count: n, type: tipo, ...extra });
    return this.json.accessors.length - 1;
  }
  vec3(arr, comMinMax, alvo = 34962) {
    const f = new Float32Array(arr); const extra = {};
    if (comMinMax) {
      const min = [Infinity, Infinity, Infinity]; const max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < f.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], f[i + k]); max[k] = Math.max(max[k], f[i + k]); }
      extra.min = min; extra.max = max;
    }
    return this.acessor(f, 'VEC3', 5126, f.length / 3, extra, alvo);
  }
  material(nome, rgb, emissivo) {
    const m = { name: nome, pbrMetallicRoughness: { baseColorFactor: [...rgb, 1], metallicFactor: 0, roughnessFactor: 0.8 } };
    if (emissivo) m.emissiveFactor = rgb;
    this.json.materials.push(m); return this.json.materials.length - 1;
  }
  malha(nome, geo, material) {
    this.json.meshes.push({ name: nome, primitives: [{ attributes: { POSITION: geo.pos, NORMAL: geo.nor }, indices: geo.ind, material }] });
    return this.json.meshes.length - 1;
  }
  no(def) { this.json.nodes.push(def); return this.json.nodes.length - 1; }
  animacao(nome, canais) {
    const samplers = []; const channels = [];
    for (const c of canais) {
      const tempos = new Float32Array(c.t);
      const entrada = this.acessor(tempos, 'SCALAR', 5126, tempos.length, { min: [tempos[0]], max: [tempos[tempos.length - 1]] });
      const valores = new Float32Array(c.v.flat());
      const saida = this.acessor(valores, c.caminho === 'rotation' ? 'VEC4' : 'VEC3', 5126, c.t.length);
      samplers.push({ input: entrada, output: saida, interpolation: 'LINEAR' });
      channels.push({ sampler: samplers.length - 1, target: { node: c.no, path: c.caminho } });
    }
    this.json.animations.push({ name: nome, samplers, channels });
  }
  gravar(arquivo) {
    if (!this.json.animations.length) delete this.json.animations;
    const bin = Buffer.concat(this.partes);
    const binPad = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
    this.json.buffers[0].byteLength = bin.length;
    let texto = Buffer.from(JSON.stringify(this.json));
    texto = Buffer.concat([texto, Buffer.alloc((4 - (texto.length % 4)) % 4, 0x20)]);
    const cab = Buffer.alloc(12); cab.writeUInt32LE(0x46546c67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + texto.length + 8 + binPad.length, 8);
    const c1 = Buffer.alloc(8); c1.writeUInt32LE(texto.length, 0); c1.writeUInt32LE(0x4e4f534a, 4);
    const c2 = Buffer.alloc(8); c2.writeUInt32LE(binPad.length, 0); c2.writeUInt32LE(0x004e4942, 4);
    fs.writeFileSync(arquivo, Buffer.concat([cab, c1, texto, c2, binPad]));
    return fs.statSync(arquivo).size;
  }
}

/** Caixa com uma normal por face (24 vértices), centrada na origem, lados de 1. */
function caixa(g) {
  const faces = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, -1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
  const pos = []; const nor = []; const ind = [];
  faces.forEach(([n, u, v], f) => {
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      for (let k = 0; k < 3; k++) pos.push(0.5 * (n[k] + a * u[k] + b * v[k]));
      nor.push(...n);
    }
    // ordem anti-horária vista de fora
    const cruz = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const ok = cruz[0] * n[0] + cruz[1] * n[1] + cruz[2] * n[2] > 0;
    const o = f * 4;
    ind.push(...(ok ? [o, o + 1, o + 2, o, o + 2, o + 3] : [o, o + 2, o + 1, o, o + 3, o + 2]));
  });
  return { pos: g.vec3(pos, true), nor: g.vec3(nor, false), ind: g.acessor(new Uint16Array(ind), 'SCALAR', 5123, ind.length, {}, 34963) };
}

/** Cristal: bipirâmide de 6 lados, faces chapadas. */
function cristal(g) {
  const pos = []; const nor = []; const ind = [];
  const topo = [0, 0.55, 0]; const base = [0, -0.55, 0];
  const anel = Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3) * 0.28, 0.05, Math.sin(i * Math.PI / 3) * 0.28]);
  const tri = (a, b, c) => {
    const u = a.map((x, k) => b[k] - x); const v = a.map((x, k) => c[k] - x);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n); n = n.map((x) => x / l);
    const o = pos.length / 3; pos.push(...a, ...b, ...c); nor.push(...n, ...n, ...n); ind.push(o, o + 1, o + 2);
  };
  for (let i = 0; i < 6; i++) { const a = anel[i]; const b = anel[(i + 1) % 6]; tri(topo, b, a); tri(base, a, b); }
  return { pos: g.vec3(pos, true), nor: g.vec3(nor, false), ind: g.acessor(new Uint16Array(ind), 'SCALAR', 5123, ind.length, {}, 34963) };
}

const qx = (graus) => { const r = graus * Math.PI / 360; return [Math.sin(r), 0, 0, Math.cos(r)]; };
const qz = (graus) => { const r = graus * Math.PI / 360; return [0, 0, Math.sin(r), Math.cos(r)]; };
const qxz = (gx, gz) => { // rotação em X e depois Z (pequenos ângulos: suficiente para o exemplo)
  const a = qx(gx); const b = qz(gz);
  return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
};

// ── o robô ────────────────────────────────────────────────────────────────────────────────────
{
  const g = new Glb();
  const geo = caixa(g);
  // ⚠️ No glTF a cor é LINEAR, não a da tela: o laranja #EE9A38 vira (0,85 0,32 0,04). O Blender
  // converte sozinho na exportação; quem escreve o número à mão precisa converter (sRGB → linear).
  const cor = {
    casco: g.material('casco', [0.85, 0.32, 0.04]), escuro: g.material('juntas', [0.02, 0.025, 0.04]),
    visor: g.material('visor', [0.05, 0.8, 0.7], true), claro: g.material('placa', [0.9, 0.85, 0.7]),
  };
  const malha = {}; for (const [k, m] of Object.entries(cor)) malha[k] = g.malha(`caixa-${k}`, geo, m);
  const peca = (nome, m, t, s) => g.no({ name: nome, mesh: malha[m], translation: t, scale: s });

  const pernaEM = peca('PernaE-malha', 'escuro', [0, -0.33, 0], [0.2, 0.66, 0.24]);
  const pernaDM = peca('PernaD-malha', 'escuro', [0, -0.33, 0], [0.2, 0.66, 0.24]);
  const pePE = peca('PeE', 'casco', [0, -0.66, 0.06], [0.26, 0.12, 0.36]);
  const pePD = peca('PeD', 'casco', [0, -0.66, 0.06], [0.26, 0.12, 0.36]);
  const pernaE = g.no({ name: 'PernaE', translation: [-0.17, 0.72, 0], children: [pernaEM, pePE] });
  const pernaD = g.no({ name: 'PernaD', translation: [0.17, 0.72, 0], children: [pernaDM, pePD] });
  const bracoEM = peca('BracoE-malha', 'casco', [0, -0.3, 0], [0.16, 0.6, 0.18]);
  const bracoDM = peca('BracoD-malha', 'casco', [0, -0.3, 0], [0.16, 0.6, 0.18]);
  const maoE = peca('MaoE', 'escuro', [0, -0.64, 0], [0.18, 0.14, 0.2]);
  const maoD = peca('MaoD', 'escuro', [0, -0.64, 0], [0.18, 0.14, 0.2]);
  const bracoE = g.no({ name: 'BracoE', translation: [-0.45, 1.4, 0], children: [bracoEM, maoE] });
  const bracoD = g.no({ name: 'BracoD', translation: [0.45, 1.4, 0], children: [bracoDM, maoD] });
  const tronco = peca('Tronco-malha', 'casco', [0, 0, 0], [0.72, 0.7, 0.46]);
  const placa = peca('Placa', 'claro', [0, 0.05, 0.235], [0.42, 0.3, 0.02]);
  const visor = peca('Visor', 'visor', [0, 0.02, 0.23], [0.36, 0.12, 0.02]);
  const cabecaM = peca('Cabeca-malha', 'casco', [0, 0, 0], [0.5, 0.4, 0.44]);
  const antena = peca('Antena', 'escuro', [0, 0.28, 0], [0.05, 0.18, 0.05]);
  const cabeca = g.no({ name: 'Cabeca', translation: [0, 0.6, 0], children: [cabecaM, visor, antena] });
  const corpo = g.no({ name: 'Corpo', translation: [0, 1.08, 0], children: [tronco, placa, cabeca] });
  const raiz = g.no({ name: 'Robo', children: [corpo, pernaE, pernaD, bracoE, bracoD] });
  g.json.scenes[0].nodes.push(raiz);

  const T = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
  // parado: respira (o corpo sobe e desce 1 cm) e os braços balançam pouco
  const tp = [0, 0.75, 1.5];
  g.animacao('parado', [
    { no: corpo, caminho: 'translation', t: tp, v: [[0, 1.08, 0], [0, 1.1, 0], [0, 1.08, 0]] },
    { no: bracoE, caminho: 'rotation', t: tp, v: [qz(-4), qz(-7), qz(-4)] },
    { no: bracoD, caminho: 'rotation', t: tp, v: [qz(4), qz(7), qz(4)] },
    { no: cabeca, caminho: 'rotation', t: tp, v: [qx(0), qx(-3), qx(0)] },
  ]);
  // andar: pernas e braços em oposição, ciclo de 0,7 s
  const ta = T(8).map((x) => x * 0.7);
  const onda = (amp, fase = 0) => ta.map((t) => amp * Math.sin((t / 0.7) * Math.PI * 2 + fase));
  g.animacao('andar', [
    { no: pernaE, caminho: 'rotation', t: ta, v: onda(32).map(qx) },
    { no: pernaD, caminho: 'rotation', t: ta, v: onda(32, Math.PI).map(qx) },
    { no: bracoE, caminho: 'rotation', t: ta, v: onda(28, Math.PI).map((a) => qxz(a, -5)) },
    { no: bracoD, caminho: 'rotation', t: ta, v: onda(28).map((a) => qxz(a, 5)) },
    { no: corpo, caminho: 'translation', t: ta, v: ta.map((t) => [0, 1.08 + 0.035 * Math.abs(Math.sin((t / 0.7) * Math.PI * 2)), 0]) },
  ]);
  // comemorar: braços para cima, pulinho
  const tc = [0, 0.25, 0.5, 0.75, 1];
  g.animacao('comemorar', [
    { no: bracoE, caminho: 'rotation', t: tc, v: [qz(-4), qz(-150), qz(-165), qz(-150), qz(-165)] },
    { no: bracoD, caminho: 'rotation', t: tc, v: [qz(4), qz(150), qz(165), qz(150), qz(165)] },
    { no: corpo, caminho: 'translation', t: tc, v: [[0, 1.08, 0], [0, 1.2, 0], [0, 1.08, 0], [0, 1.2, 0], [0, 1.08, 0]] },
  ]);
  console.log(`robo.glb ${g.gravar(destino('modelos', 'robo.glb'))} bytes`);
}

// ── o cristal ─────────────────────────────────────────────────────────────────────────────────
{
  const g = new Glb();
  const m = g.material('cristal', [0.1, 0.6, 1.0], true);
  const malha = g.malha('cristal', cristal(g), m);
  g.json.scenes[0].nodes.push(g.no({ name: 'Cristal', mesh: malha }));
  console.log(`cristal.glb ${g.gravar(destino('modelos', 'cristal.glb'))} bytes`);
}

// ── a textura do chão (PNG em escala de cinza clara, para multiplicar a cor do terreno) ───────
{
  const N = 128;
  let s = 1234567;
  const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
  const grade = Array.from({ length: 17 * 17 }, rnd);
  const ruido = (x, y, f) => { // ruído de valor que repete nas bordas
    const gx = (x / N) * f; const gy = (y / N) * f; const x0 = Math.floor(gx); const y0 = Math.floor(gy);
    const tx = gx - x0; const ty = gy - y0; const v = (i, j) => grade[((j % f) * 17 + (i % f)) % grade.length];
    const sx = tx * tx * (3 - 2 * tx); const sy = ty * ty * (3 - 2 * ty);
    return (v(x0, y0) * (1 - sx) + v(x0 + 1, y0) * sx) * (1 - sy) + (v(x0, y0 + 1) * (1 - sx) + v(x0 + 1, y0 + 1) * sx) * sy;
  };
  const linhas = [];
  for (let y = 0; y < N; y++) {
    const l = Buffer.alloc(1 + N * 3); // filtro 0 + RGB
    for (let x = 0; x < N; x++) {
      const v = 0.55 * ruido(x, y, 4) + 0.3 * ruido(x, y, 8) + 0.15 * ruido(x, y, 16);
      const c = Math.round(176 + v * 79);
      l[1 + x * 3] = c; l[2 + x * 3] = c; l[3 + x * 3] = Math.round(c * 0.96);
    }
    linhas.push(l);
  }
  const crcTab = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTab[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const bloco = (tipo, dados) => { const t = Buffer.from(tipo); const len = Buffer.alloc(4); len.writeUInt32BE(dados.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc(Buffer.concat([t, dados]))); return Buffer.concat([len, t, dados, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(N, 0); ihdr.writeUInt32BE(N, 4); ihdr[8] = 8; ihdr[9] = 2;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', ihdr), bloco('IDAT', zlib.deflateSync(Buffer.concat(linhas), { level: 9 })), bloco('IEND', Buffer.alloc(0))]);
  fs.writeFileSync(destino('texturas', 'chao.png'), png);
  console.log(`chao.png ${png.length} bytes`);
}

// ── os dados da fase ──────────────────────────────────────────────────────────────────────────
{
  let s = 20261210;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const r2 = (x) => Math.round(x * 100) / 100;
  const fora = (x, z, raio) => Math.hypot(x, z) > raio;
  const arvores = []; const pedras = []; const cristais = [];
  while (arvores.length < 220) { const x = (rnd() - 0.5) * 150; const z = (rnd() - 0.5) * 150; if (fora(x, z, 9)) arvores.push([r2(x), r2(z), r2(0.8 + rnd() * 0.7), r2(rnd() * 6.28)]); }
  while (pedras.length < 90) { const x = (rnd() - 0.5) * 140; const z = (rnd() - 0.5) * 140; if (fora(x, z, 6)) pedras.push([r2(x), r2(z), r2(0.4 + rnd() * 1.1), r2(rnd() * 6.28)]); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + rnd() * 0.4; const d = 12 + rnd() * 48; cristais.push([r2(Math.cos(a) * d), r2(Math.sin(a) * d)]); }
  const fase = {
    versao: 1, nome: 'Vale dos Cristais', tamanho: 160, semente: 7,
    textos: { 'pt-BR': { objetivo: 'Recolha os 12 cristais do vale' }, en: { objetivo: 'Collect the 12 crystals in the valley' }, es: { objetivo: 'Recoge los 12 cristales del valle' } },
    cristais, arvores, pedras,
  };
  const texto = JSON.stringify(fase, null, 1);
  fs.writeFileSync(destino('dados', 'fase-1.json'), texto + '\n');
  console.log(`fase-1.json ${Buffer.byteLength(texto)} bytes`);
}
