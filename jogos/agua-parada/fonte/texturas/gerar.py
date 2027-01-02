#!/usr/bin/env python3
"""Texturas de verdade do Água Parada, feitas por conta: nenhuma foto, nada de fora.

    python3 gerar.py SAIDA/ [--so reboco,tijolo] [--ver PASTA] [--lado 1024]

Precisa de numpy, Pillow e etcpak (só para gerar; o jogo não usa). Cada material nasce de uma ALTURA em
metros; dela saem a inclinação (o relevo que a luz vê) e a sombra das covas. Tudo fecha no ladrilho.

Sai uma pasta por material (mexer em um não faz ninguém baixar os outros), que src/31, `Materiais`, junta em camadas:
  SAIDA/mat-NOME/cor.tex     RGBA ETC2: cor (sRGB; cinza 0,5 linear = a cor que a malha já tem) e, no alfa, a altura de 0 a 1
  SAIDA/mat-NOME/relevo.tex  RG11 EAC: a inclinação em U e em V (0,5 = plano)
O que é deitado (terra, mato, asfalto) não tem relevo.tex: U e V são sempre X e Z do mundo e o sol do jogo é parado, então a luz
do relevo já vai pintada na cor (`ensolarar`). Ler relevo no chão custava 6 quadros por segundo no S10+ de carro na tempestade.
Formato .tex: 'PTX1', depois u32: formato do three, lado, camadas, níveis; depois cada nível, com todas as camadas.
"""
import sys, os, struct
import numpy as np
from PIL import Image, ImageDraw

def opcao(n, p=None):
    return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else p
L = int(opcao('--lado', '1024'))
Y, X = np.mgrid[0:L, 0:L].astype(np.float32) / L
_f = np.fft.fftfreq(L, 1 / L)
FX, FY = np.meshgrid(_f[: L // 2 + 1] * 0 + np.arange(L // 2 + 1), _f)

def norma(a):
    a = a - a.mean(); return (a / (a.std() + 1e-9)).astype(np.float32)
def ruido(semente, de, ate, queda=1.0, ex=1.0, ey=1.0):
    """Ruído que fecha no ladrilho, só com as ondas entre `de` e `ate` por ladrilho; ex/ey esticam. Média 0, desvio 1."""
    r = np.random.default_rng(semente)
    f = np.hypot(FX * ex, FY * ey)
    a = np.where((f >= de) & (f <= ate), 1 / np.maximum(f, 1) ** queda, 0)
    return norma(np.fft.irfft2(a * np.exp(2j * np.pi * r.random(f.shape)), (L, L)))
def borrar(a, px, py=None):
    py = px if py is None else py
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi / L) ** 2 * ((FX * px) ** 2 + (FY * py) ** 2)), (L, L)).astype(np.float32)
def torcer(a, dx, dy):
    """Lê `a` deslocado de (dx, dy) pontos, com volta."""
    x = (X * L + dx) % L; y = (Y * L + dy) % L
    x0 = x.astype(int) % L; y0 = y.astype(int) % L; fx = x - np.floor(x); fy = y - np.floor(y); x1 = (x0 + 1) % L; y1 = (y0 + 1) % L
    if a.ndim == 3: fx = fx[..., None]; fy = fy[..., None]
    return (a[y0, x0] * (1 - fx) + a[y0, x1] * fx) * (1 - fy) + (a[y1, x0] * (1 - fx) + a[y1, x1] * fx) * fy
def celulas(semente, n, m=None, u=None, v=None, jogo=0.9):
    """Voronoi que fecha: distância ao 1º e ao 2º ponto (em células) e o número do 1º (0 a 1, sorteado)."""
    m = m or n; r = np.random.default_rng(semente); px = r.random((m, n)); py = r.random((m, n)); num = r.random((m, n))
    u = (X if u is None else u) * n; v = (Y if v is None else v) * m; iu = np.floor(u).astype(int); iv = np.floor(v).astype(int)
    d1 = np.full((L, L), 9, np.float32); d2 = d1.copy(); k = np.zeros((L, L), np.float32)
    for j in range(-2, 3):
        for i in range(-2, 3):
            a, b = (iu + i) % n, (iv + j) % m
            d = np.hypot(iu + i + 0.5 + (px[b, a] - 0.5) * jogo - u, iv + j + 0.5 + (py[b, a] - 0.5) * jogo - v)
            perto = d < d1; d2 = np.where(perto, d1, np.minimum(d2, d)); k = np.where(perto, num[b, a], k); d1 = np.where(perto, d, d1)
    return d1, d2, k
def degrau(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mistura(a, b, t):
    return a * (1 - t[..., None]) + b * t[..., None]
def cor(h):
    c = np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255.0; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def tela(rgb, t): return np.ones((L, L, 1), np.float32) * rgb * np.asarray(t)[..., None]
def cava(h, px):
    """Quanto cada ponto está no fundo (positivo) ou na ponta (negativo), em metros."""
    return borrar(h, px) - h
def relativa(c, media=0.214):
    """A média vira cinza 0,5 de tela (0,214 linear): no jogo, a cor é a da malha vezes isto sobre 0,214."""
    return c * (media / c.mean(axis=(0, 1)))
def trincas(semente, n, larg, torto=0.4, falha=0.3):
    """Fendas finas: as divisas de um voronoi torcido, com trechos que somem. 1 no fundo da fenda."""
    a, b = ((ruido(semente + i * 9, 1, 6, 1.2) * 0.10 + ruido(semente + 4 + i * 9, 8, 90, 1.25) * 0.05) * torto / n for i in (0, 1))   # torto: em células
    d1, d2, _ = celulas(semente + 2, n, None, (X + a) % 1, (Y + b) % 1)
    return (1 - degrau(0, larg, d2 - d1)) * degrau(falha, falha + 0.5, ruido(semente + 3, 1, 7, 1.2))

# ── os materiais: cada um devolve (cor linear, altura em m, metros do ladrilho, quanto o relevo é puxado) ──────────────
def reboco():
    """Massa desempenada à mão: o arco da desempenadeira, areia, bolha de ar e fenda de retração. Cor relativa."""
    m = 2.4; areia = ruido(1, 130, 512, 0.2); massa = ruido(2, 3, 30, 1.5); arco = torcer(ruido(3, 6, 70, 1.15, 1.0, 0.3), ruido(4, 1, 4, 1) * 70, ruido(5, 1, 4, 1) * 70)
    d1, _, k = celulas(6, 40, jogo=1.9); tam = (k * 71) % 1; cova = (1 - degrau(0.3, 1, d1 / (0.05 + 0.2 * tam ** 3))) * (k > 0.8)
    fe = trincas(7, 4, 0.022, 1.6, 0.0)
    h = massa * 0.0019 + arco * 0.00022 + areia * 0.00048 - cova * 0.0035 - fe * 0.004
    t = 1 + massa * 0.05 + arco * 0.012 + areia * 0.05 - np.clip(cava(h, 9) * 90, -0.12, 0.4) - fe * 0.42 - cova * 0.3
    suja = ruido(8, 1, 14, 1.3); c = tela(np.array([1, 1, 1.0]), t) * mistura(np.ones(3), np.array([0.94, 0.9, 0.8]), degrau(0, 1.8, suja))
    return relativa(c), h, m, 1.5
def tijolo():
    """Tijolo maciço assentado, com o que sobrou do chapisco. Cor de verdade (não relativa)."""
    m = 1.76; nx, ny = 8, 24; tx = ruido(11, 4, 60, 1.1) * 0.0007; ty = ruido(12, 4, 60, 1.1) * 0.0006
    v = ((Y + ty) % 1) * ny; fi = np.floor(v).astype(int) % ny; u = ((X + tx) % 1) * nx + 0.5 * (fi % 2); co = np.floor(u).astype(int) % nx
    r = np.random.default_rng(13); S = r.random((ny, nx, 6)); s = S[fi, co]
    fu = (u % 1 - 0.5) * 0.22; fv = (v % 1 - 0.5) * 0.0733 + (s[..., 0] - 0.5) * 0.004 + fu * (s[..., 1] - 0.5) * 0.035
    grao = ruido(14, 90, 512, 0.3); torrao = ruido(15, 12, 90, 1.0)
    d = np.minimum(0.1025 + (s[..., 2] - 0.5) * 0.006 - np.abs(fu), 0.0305 + (s[..., 3] - 0.5) * 0.003 - np.abs(fv)) + torrao * 0.0007 - degrau(1.3, 2.6, ruido(16, 8, 60, 0.9)) * 0.012
    b = degrau(-0.0005, 0.006, d)                                                     # 1 no tijolo, 0 na junta
    junta = ruido(17, 30, 300, 0.7)
    h = b * (0.009 + (s[..., 4] - 0.5) * 0.006) + (1 - b) * junta * 0.0009 + b * (torrao * 0.0008 + grao * 0.0005)
    tons = np.stack([cor(0x8c5540), cor(0x7d4a3a), cor(0x9a6248), cor(0x6b4438), cor(0x935740), cor(0xa37a60)]); ct = tons[(s[..., 5] * 6).astype(int)]
    ct = ct * (0.82 + 0.36 * s[..., 2])[..., None] * (1 + torrao * 0.12 + grao * 0.1)[..., None]
    queima = degrau(0.2, 1.6, ruido(18, 3, 26, 1.1)); ct = mistura(ct, cor(0x4f3028) * (1 + grao * 0.1)[..., None], queima * 0.45)
    cj = tela(cor(0x9a8f7c), 0.82 + junta * 0.1 + grao * 0.08); c = mistura(cj, ct, b)
    casca = degrau(0.5, 1.5, ruido(19, 3, 200, 0.95) + 0.5 * ruido(191, 1, 5, 1) - b * 0.25); h = h + casca * (0.0035 + junta * 0.0006)      # massa que ficou grudada
    c = mistura(c, tela(cor(0xa79a84), 0.9 + junta * 0.1 + grao * 0.07), casca * 0.8)
    return c * (1 - np.clip(cava(h, 7) * 70, -0.15, 0.55))[..., None], h, m, 1.25
def concreto():
    """Cimento desempenado: bolha, mancha, brita que aparece onde gastou. Cor relativa."""
    m = 2.4; fino = ruido(21, 110, 512, 0.25); larga = ruido(22, 2, 20, 1.5); gasto = degrau(0.2, 1.3, ruido(23, 2, 40, 1.1))
    d1, d2, k = celulas(24, 110); brita = np.sqrt(np.clip(1 - (d1 / (0.34 + 0.2 * k)) ** 2, 0, 1)) * (k > 0.3)
    e1, _, q = celulas(25, 52, jogo=1.9); bolha = (1 - degrau(0.3, 1, e1 / (0.05 + 0.2 * ((q * 71) % 1) ** 3))) * (q > 0.75); fe = trincas(26, 3, 0.014, 1.8, 0.2)
    h = larga * 0.0009 + fino * 0.00035 + gasto * (brita * 0.0022 - 0.0016) - bolha * 0.0036 - fe * 0.005
    t = 1 + larga * 0.07 + fino * 0.06 - gasto * 0.1 + gasto * brita * (k - 0.4) * 0.6 - bolha * 0.35 - fe * 0.5 - np.clip(cava(h, 6) * 80, -0.12, 0.4)
    c = tela(np.ones(3), t) * mistura(np.ones(3), np.array([0.95, 0.9, 0.78]), degrau(0.1, 1.6, ruido(27, 1, 16, 1.3)))
    return relativa(c), h, m, 1.4
def madeira():
    """Tábua velha de sol e chuva, veio ao longo de V: lenho mole gasto, fenda comprida e nó. Cor relativa. 0,9 × 1,8 m."""
    m = (0.9, 1.8); r = np.random.default_rng(31); dx = ruido(32, 1, 5, 1.6, 1.0, 1.0) * 0.006; no = np.zeros((L, L), np.float32); centro = no.copy()
    for _ in range(6):
        cx, cy, t = r.random(), r.random(), 0.010 + r.random() * 0.017; a = (X - cx + 0.5) % 1 - 0.5; b = ((Y - cy + 0.5) % 1 - 0.5) * 2; d = np.hypot(a, b * 0.62)
        dx += a * np.exp(-(d / (t * 2.2)) ** 2) * 0.85; centro = np.maximum(centro, 1 - degrau(t * 0.55, t, d)); no += np.exp(-(d / (t * 1.8)) ** 2)
    w = X + dx; base = ruido(33, 3, 200, 0.55)[0]                 # o perfil dos anéis, de um lado ao outro da tábua
    xi = (w % 1) * L; i0 = xi.astype(int) % L; veio = base[i0] * (1 - xi % 1) + base[(i0 + 1) % L] * (xi % 1)
    fibra = borrar(ruido(35, 60, 512, 0.15), 0.6, 26); fibra = norma(fibra)
    fenda = borrar(degrau(2.0, 2.8, norma(borrar(ruido(36, 20, 512, 0.2), 1.0, 60))), 0.6)
    anel = np.sin(np.clip(no, 0, 1.4) * 26) * np.clip(no, 0, 1)
    h = veio * 0.00045 + fibra * 0.0003 - fenda * 0.0042 - centro * 0.0008 + anel * 0.0003
    t = 1 + veio * 0.095 + fibra * 0.075 - fenda * 0.5 - borrar(centro, 3) * 0.24 + anel * 0.07 - np.clip(cava(h, 5) * 130, -0.12, 0.3)
    cinza = degrau(-0.3, 1.5, norma(borrar(ruido(37, 2, 60, 1.0), 2, 90)))
    c = tela(np.ones(3), t); c = c * mistura(np.array([1.05, 0.99, 0.9]), np.array([0.98, 1.0, 1.02]), cinza)
    return relativa(c), h, m, 1.6
def telha():
    """Barro queimado: areia grossa, limo e líquen que o telhado pega. Cor relativa."""
    m = 1.6; grao = ruido(41, 70, 512, 0.35); onda = ruido(42, 3, 30, 1.2, 1, 0.5); d1, _, k = celulas(43, 64); pedra = (1 - degrau(0.08, 0.3, d1)) * (k > 0.8)
    li = degrau(0.9, 1.5, ruido(44, 5, 110, 0.9) + 0.3 * ruido(45, 1, 5, 1)); limo = degrau(0.4, 1.8, ruido(46, 2, 50, 1.0))
    h = onda * 0.0007 + grao * 0.0005 + li * (0.0012 + grao * 0.0005) + pedra * 0.001
    c = tela(np.array([1, 1, 1.0]), 1 + onda * 0.08 + grao * 0.085 - np.clip(cava(h, 6) * 90, -0.12, 0.35))
    c = mistura(c, tela(np.array([0.42, 0.55, 0.5]), 1 + grao * 0.12), limo * 0.55); c = mistura(c, tela(np.array([1.25, 1.85, 1.9]), 1 + grao * 0.1), li * 0.55)
    return relativa(c), h, m, 1.5
def terra():
    """Chão de quintal: terra pisada que secou, torrão, pedrinha e graveto. Cor relativa."""
    m = 2.4; r = np.random.default_rng(51); larga = ruido(52, 2, 16, 1.5); torrao = ruido(53, 16, 130, 0.85); grao = ruido(54, 140, 512, 0.2)
    fe = trincas(55, 9, 0.035, 1.2, 0.5); h = larga * 0.0045 + np.maximum(torrao, -0.6) * 0.0018 + grao * 0.0006 - fe * 0.004; c = tela(np.array([1, 1, 1.0]), 1 + larga * 0.07 + torrao * 0.07 + grao * 0.1 - fe * 0.35)
    for n, corte, alto in ((26, 0.8, 0.011), (58, 0.74, 0.006), (120, 0.66, 0.003)):
        d1, _, k = celulas(56 + n, n, None, (X + torrao * 0.0016) % 1, (Y + larga * 0.002) % 1); raio = 0.2 + 0.26 * ((k * 37) % 1); p = np.sqrt(np.clip(1 - (d1 / raio) ** 2, 0, 1)) * (k > corte); s = degrau(0.02, 0.3, p)
        h = h * (1 - s) + s * (h + p * alto * raio * 2.2); tom = 0.85 + ((k * 91) % 1) * 0.75; c = mistura(c, np.stack([tom, tom * 1.05, tom * 1.16], -1) * (1 + grao * 0.07)[..., None], s * 0.85)
    return relativa(c * (1 - np.clip(cava(h, 9) * 55, -0.18, 0.45))[..., None]), h, m, 1.15
def mato():
    """Capim rasteiro e palha deitada: cada fio tem altura, sombra e tom. Cor relativa."""
    m = 2.4; r = np.random.default_rng(61); h = np.full((L, L), -0.004, np.float32); tom = np.full((L, L), 0.3, np.float32); quente = np.zeros((L, L), np.float32); k = L / 1024
    N = 34000; rumo = ruido(62, 1, 5, 1); px = r.random(N) * L; py = r.random(N) * L
    for i in range(N):
        z = i / N; n = int((16 + r.random() * 44) * k) + 4; a = rumo[int(py[i]), int(px[i])] * 1.1 + r.normal() * 0.9; cur = r.normal() * 0.012 / k; s = np.arange(n, dtype=np.float32); an = a + cur * s
        x = px[i] + np.cumsum(np.cos(an)); y = py[i] + np.cumsum(np.sin(an)); t = s / n; la = ((0.7 + 0.7 * (i % 7 == 0)) * (1 - t) ** 0.7 + 0.25) * k; nx, ny = -np.sin(an), np.cos(an); alt = 0.012 * z + 0.007 * np.sin(np.pi * np.minimum(t * 1.2, 1)) + r.random() * 0.003; to = 0.55 + z * 0.35 + r.random() * 0.5; q = r.random()
        for w in np.arange(-1.5, 1.51, 0.5) * k:
            d = np.abs(w) <= la
            ix = (x + nx * w).astype(int)[d] % L; iy = (y + ny * w).astype(int)[d] % L; hh = (alt + 0.0011 * (1 - (w / la) ** 2))[d]; melhor = hh > h[iy, ix]; ix, iy, hh = ix[melhor], iy[melhor], hh[melhor]
            h[iy, ix] = hh; tom[iy, ix] = (to * (0.72 + 0.34 * t) * (1.12 if abs(w) < 0.4 * k else 0.94))[d][melhor]; quente[iy, ix] = q
    h = borrar(h, 0.7); c = tela(np.ones(3), (0.35 + 0.65 * borrar(tom, 0.6)) * (1 - np.clip(cava(h, 8) * 42, -0.12, 0.5)))
    c = c * mistura(np.array([0.93, 1.04, 0.9]), np.array([1.2, 0.98, 0.95]), degrau(0.62, 0.8, quente)); return relativa(c), h, m, 0.42
def asfalto():
    """Asfalto velho: brita lavada pela roda, piche no fundo, areia nas covas. Cor relativa."""
    m = 2.0; grao = ruido(71, 150, 512, 0.2); larga = ruido(72, 2, 18, 1.3); gasto = degrau(-1.2, 1.2, larga); h = larga * 0.0007 + grao * 0.0002; c = tela(np.array([0.5, 0.5, 0.52]), 1 + grao * 0.12)
    for n, corte, alto, sem in ((100, 0.25, 0.0036, 73), (190, 0.2, 0.0019, 74)):
        d1, d2, k = celulas(sem, n, None, (X + grao * 0.0005) % 1, (Y + larga * 0.0015) % 1); raio = 0.3 + 0.28 * ((k * 53) % 1); face = np.clip(1 - (d1 / raio) ** 2.6, 0, 1) * (k > corte); s = degrau(0.05, 0.35, face); q = (k * 211) % 1
        h = np.maximum(h, h + np.minimum(face * 1.7, 1) * alto * (0.6 + 0.5 * q)); tom = 0.75 + q * 0.95; cb = np.stack([tom * 1.03, tom, tom * (0.93 + 0.1 * ((k * 17) % 1))], -1) * (1 + grao * 0.07)[..., None]; c = mistura(c, cb, s * (0.35 + 0.6 * gasto))
    fundo = cava(h, 6); c = mistura(c, np.ones((L, L, 1)) * np.array([1.05, 0.93, 0.74]), degrau(0.0006, 0.002, fundo) * degrau(0.2, 1.4, ruido(75, 2, 20, 1.2)) * 0.7)
    fe = trincas(76, 5, 0.02, 1.4, 0.6); h = h - fe * 0.006; return relativa(c * (1 - np.clip(fundo * 120, -0.15, 0.5) - fe * 0.5)[..., None]), h, m, 1.2

def facetas(semente, n, m, u, v, tomba, sobe):
    """Pedra lascada: cada célula é um plano inclinado e vale o mais alto de todos. Contínua, com quina viva. Devolve (altura, sorteio da face, distância à quina)."""
    r = np.random.default_rng(semente); px, py, tx, ty, lv, num = (r.random((m, n)) for _ in range(6)); u = (u % 1) * n; v = (v % 1) * m; iu = np.floor(u).astype(int); iv = np.floor(v).astype(int)
    h = np.full((L, L), -99, np.float32); h2 = h.copy(); k = np.zeros((L, L), np.float32)
    for j in range(-3, 4):
        for i in range(-3, 4):
            a, b = (iu + i) % n, (iv + j) % m; dx = u - (iu + i + px[b, a]); dy = v - (iv + j + py[b, a])
            z = lv[b, a] * sobe + ((tx[b, a] - 0.5) * dx + (ty[b, a] - 0.5) * dy) * 2 * tomba - (dx * dx + dy * dy) * 0.22; perto = z > h; h2 = np.where(perto, h, np.maximum(h2, z)); h = np.where(perto, z, h); k = np.where(perto, num[b, a], k)
    return h.astype(np.float32), k, h - h2
def rocha():
    """Gnaisse de morro: lascas em ângulo, fenda funda, cristal claro e mica, líquen e a água que escorreu. Cor relativa."""
    m = 4.0; larga = ruido(81, 1, 7, 1.3); media = ruido(82, 6, 70, 1.05); grao = ruido(83, 90, 512, 0.25); torto = ruido(84, 6, 70, 1.05); u = X + media * 0.003 + larga * 0.008; v = Y + torto * 0.003 + media * 0.002
    g, k, g2 = facetas(85, 6, 7, u, v, 0.5, 0.5); p, q, p2 = facetas(86, 17, 21, u, v, 0.5, 0.45); f, w, _ = facetas(87, 56, 66, u, v, 0.5, 0.45)
    fe = (1 - degrau(0, 0.05, g2)) * degrau(0.1, 1.3, ruido(88, 1, 9, 1.0)) + (1 - degrau(0, 0.06, p2)) * degrau(0.4, 1.6, ruido(89, 1, 12, 1.0)) * 0.5
    h = norma(g) * 0.034 + norma(p) * 0.016 * degrau(-1.2, 0.8, media + larga) + norma(f) * 0.0018 + media * 0.0016 + grao * 0.0008 - fe * 0.018
    _, _, c1 = celulas(90, 210); fundo = cava(h, 14)
    t = 1 + larga * 0.05 + media * 0.06 + grao * 0.06 + (c1 - 0.5) * 0.22 + (k - 0.5) * 0.26 + (q - 0.5) * 0.16 + (w - 0.5) * 0.08 - fe * 0.3 - np.clip(fundo * 24, -0.3, 0.3)
    c = tela(np.ones(3), t) * mistura(np.array([1.03, 1.0, 0.95]), np.array([0.99, 1.0, 1.02]), degrau(-0.8, 0.8, ruido(92, 2, 30, 1.1)))
    li = degrau(1.5, 1.9, ruido(93, 5, 60, 0.9) + 0.6 * ruido(94, 1, 6, 1)) * degrau(-1.6, 0.4, grao + media); c = mistura(c, tela(np.array([1.3, 1.36, 1.14]), 1 + grao * 0.1), li * 0.6)
    agua = degrau(0.5, 2.0, ruido(95, 2, 40, 1.1, 1.0, 5.0)); c = c * (1 - 0.3 * agua)[..., None]
    return relativa(c), h, m, 1.0

SOL = (-0.70, 0.50, 0.69)   # Palco.direcaoSol (src/30); mudou lá, gere de novo os deitados
DEITADOS = (terra, mato, asfalto)
def ensolarar(c, s, quanto=0.5):
    """Pinta na cor a luz que o relevo receberia, no chão. `quanto`: a parte do sol na luz toda (o resto é céu, e há sombra)."""
    s = s / np.sqrt(1 + (s ** 2).sum(-1, keepdims=True)); k = np.maximum(1 - (s[..., 0] * SOL[0] + s[..., 1] * SOL[2]) / SOL[1], 0) / np.sqrt(1 + (s ** 2).sum(-1))
    return relativa(c * (1 + quanto * (k - 1))[..., None])
TODOS = [reboco, tijolo, concreto, madeira, telha, terra, mato, asfalto, rocha]   # a ordem é a das camadas em src/31 (`Materiais`)

def para_tela(c):
    c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
def relevo(h, m, puxa):
    mx, my = m if isinstance(m, tuple) else (m, m)
    sx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * L / (2 * mx) * puxa; sy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * L / (2 * my) * puxa
    return np.stack([sx, sy], -1)
def metade(a): return (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]) / 4
def niveis(a):
    r = [a]
    while r[-1].shape[0] > 4: r.append(metade(r[-1]))
    return r
def oito(a): return np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8)

def principal():
    import etcpak
    sai = sys.argv[1]; so = opcao('--so'); ver = opcao('--ver'); camadas = [f for f in TODOS if not so or f.__name__ in so.split(',')]
    C, R = [], []
    for f in camadas:
        c, h, m, puxa = f(); c = np.asarray(c, np.float32); s = relevo(h, m, puxa); c = ensolarar(c, s) if f in DEITADOS else c; b = h - borrar(h, L / 10); a = np.clip(0.5 + b / (6 * b.std()), 0, 1)
        C.append([(para_tela(x[..., :3]), x[..., 3:]) for x in niveis(np.concatenate([c, a[..., None]], -1))]); R.append([x / np.sqrt(1 + (x ** 2).sum(-1, keepdims=True)) * 0.5 + 0.5 for x in niveis(s)])
        print(f'{f.__name__:9s} altura {h.min()*1000:6.1f} a {h.max()*1000:5.1f} mm · inclinação média {np.abs(s).mean():.2f} · cor {para_tela(c).mean(axis=(0,1)).round(2)}', flush=True)
        if ver:
            os.makedirs(ver, exist_ok=True); Image.fromarray(oito(para_tela(c))).save(f'{ver}/{f.__name__}-cor.png')
            n = np.concatenate([-s, np.ones((L, L, 1))], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); luz = np.array([-0.62, -0.42, 0.66]); k = np.clip(n @ luz, 0, 1)
            Image.fromarray(oito(para_tela(np.asarray(c) * (0.35 + 1.25 * k)[..., None]))).save(f'{ver}/{f.__name__}-luz.png')
    for f, cam, rel in zip(camadas, C, R):
        pasta = os.path.join(sai, 'mat-' + f.__name__); os.makedirs(pasta, exist_ok=True); open(os.path.join(pasta, '.so-no-pacote'), 'w').close()
        for nome, formato, l in (('cor', 37496, cam), ('relevo', 37490, rel)):
            if nome == 'relevo' and f in DEITADOS: continue
            with open(os.path.join(pasta, nome + '.tex'), 'wb') as arq:
                arq.write(b'PTX1' + struct.pack('<4I', formato, L, 1, len(l)))
                for k, x in enumerate(l):
                    t = L >> k
                    if nome == 'cor': px = np.concatenate([oito(x[0]), oito(x[1])], -1); arq.write(etcpak.compress_etc2_rgba(np.ascontiguousarray(px[..., ORDEM]).tobytes(), t, t))
                    else: px = np.concatenate([oito(x), np.zeros((t, t, 2), np.uint8)], -1); arq.write(etcpak.compress_eac_rg(np.ascontiguousarray(px[..., ORDEM_RG]).tobytes(), t, t))
ORDEM = [0, 1, 2, 3]; ORDEM_RG = [0, 1, 2, 3]
if __name__ == '__main__': principal()
