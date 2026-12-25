import random
"""Santa Aurora e o Distrito Industrial: prédios, fechados, objetos, cercas, postes e pisos.

Os marcos (MARCOS_*) têm lugar marcado; o resto da rua é preenchido por `frente`, que anda pela calçada
encostando prédio em prédio com um sorteio de semente fixa. O resultado é sempre o mesmo: os ids dos
prédios são a chave dos saves. Mudou uma receita depois de publicado? Os ids têm a posição no nome.
"""
import math, random
from dados import P, TRECHOS, LOTES

CALCADA = 3.1        # do asfalto à fachada
MEDIDA = {'sobrado-loja': (8, 12), 'sobrado-colado': (8, 10), 'casa-colada': (8, 10), 'loja-colada': (8, 12), 'supermercado': (24, 16),
          'rodoviaria': (24, 12), 'predio': (12, 12), 'hospital': (24, 16), 'publico': (20, 12), 'matriz': (24, 14), 'quartel': (16, 12),
          'galpao-metal': (20, 16), 'galpao-usina': (20, 16), 'guarita': (4, 4), 'casa-terrea': (10, 8), 'sobrado': (8, 10), 'loja': (8, 12),
          'mercadinho': (16, 12), 'posto': (16, 18), 'oficina': (12, 10), 'galpao': (20, 16),
          'tenda-militar': (6, 10), 'tenda-fechada': (6, 10), 'tenda-hospital': (8, 14), 'paiol': (10, 8)}
FRENTE = [(0, -1), (1, 0), (0, 1), (-1, 0)]   # para onde olha a frente em cada rumo

def cantos(x, z, w, h, graus, folga=0):
    a = math.radians(graus); c, s = math.cos(a), math.sin(a); w = w / 2 + folga; h = h / 2 + folga
    return [(x + lx * c + lz * s, z - lx * s + lz * c) for lx, lz in ((-w, -h), (w, -h), (w, h), (-w, h))]
def separados(q1, q2):
    for q in (q1, q2):
        for i in range(4):
            ex, ez = q[(i + 1) % 4][0] - q[i][0], q[(i + 1) % 4][1] - q[i][1]
            a = [p[0] * -ez + p[1] * ex for p in q1]; b = [p[0] * -ez + p[1] * ex for p in q2]
            if max(a) <= min(b) + 1e-6 or max(b) <= min(a) + 1e-6: return True
    return False

class Cidade:
    def __init__(self, sigla, semente):
        self.s = sigla; self.r = random.Random(semente); self.ocupado = []; self.predios = []; self.cascas = []
        self.objetos = []; self.cercas = []; self.postes = []; self.chao = []; self.usados = {}; self.vagos = []
        for (a, b, t, larg) in TRECHOS:                     # a pista com a calçada: ninguém pisa
            (ax, az), (bx, bz) = P[a], P[b]; L = math.hypot(bx - ax, bz - az); g = math.degrees(math.atan2(-(bz - az), bx - ax))
            m = CALCADA - 0.1 if t == 'rua' else 2.6
            self.ocupado.append(('pista', cantos((ax + bx) / 2, (az + bz) / 2, L + larg, larg + 2 * m, g)))
        for (l, x, z, w, h) in LOTES: self.ocupado.append((l, cantos(x, z, w, h, 0, 1.5)))
    def livre(self, q): return all(separados(q, o) for _, o in self.ocupado)
    def reservar(self, nome, x, z, w, h, g=0): self.ocupado.append((nome, cantos(x, z, w, h, g)))
    def id(self, arq, x, z): return '%s-%d-%d' % (self.s, round(x), round(z))
    def predio(self, arq, x, z, rumo, cor=None, uso='', giro=0, pid=None, aperto=0.0, fixo=False):
        """Põe um prédio em que se entra; devolve False se não couber."""
        w, h = MEDIDA[arq]; q = cantos(x, z, w, h, -90 * rumo + giro, -aperto)
        if not self.livre(q):
            if fixo: raise SystemExit('ERRO %s %s (%.1f, %.1f) bate em %s' % (self.s, pid or arq, x, z, [n for n, o in self.ocupado if not separados(q, o)]))
            return False
        self.ocupado.append((pid or arq, q)); l = [pid or self.id(arq, x, z), arq, round(x, 2), round(z, 2), rumo, self.r.randrange(12) if cor is None else cor, uso]
        if giro: l.append(giro)
        self.predios.append(l); return True
    def casca(self, x, z, rumo, nx, nz, andares, uso='', cor=None):
        q = cantos(x, z, nx * 2, nz * 2, -90 * rumo)
        if not self.livre(q): return False
        self.ocupado.append(('casca', q)); self.cascas.append([round(x, 2), round(z, 2), rumo, nx, nz, andares, self.r.randrange(12) if cor is None else cor, uso]); return True
    def obj(self, oid, x, z, rumo=0, escala=1, var=0, folga=None):
        """folga: meia largura do espaço que o objeto precisa livre de prédio (None = não confere)."""
        if folga is not None:
            q = cantos(x, z, folga * 2, folga * 2, 0)
            if any(not separados(q, o) for n, o in self.ocupado if n != 'pista'): return False
        self.objetos.append([oid, round(x, 2), round(z, 2), round(rumo) % 360, escala, var]); return True

    def frente(self, a, b, lado, receita, de=0.0, ate=1.0, recuo=0.0):
        """Preenche um lado da rua a→b (lado +1 = à direita de quem vai). Devolve os vãos que sobraram."""
        (ax, az), (bx, bz) = P[a], P[b]; L = math.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / L, (bz - az) / L
        larg = next(l for (p, q, _, l) in TRECHOS if {p, q} == {a, b})
        nx, nz = -uz * lado, ux * lado                       # para fora da rua
        rumo = max(range(4), key=lambda k: FRENTE[k][0] * -nx + FRENTE[k][1] * -nz); R = self.r; base = larg / 2 + CALCADA + recuo
        t = L * de; fim = L * ate; seguidos = 0; sobra = None
        while t < fim - 4:
            if seguidos and R.random() < receita['vao']:     # beco ou terreno baldio
                v = R.choice([2, 2.5, 3, 7, 10]) * receita.get('larguras', 1); 
                if v > 5: self.vagos.append((ax + ux * (t + v / 2) + nx * (base + 5), az + uz * (t + v / 2) + nz * (base + 5), v, rumo))
                else: self.vagos.append((ax + ux * (t + v / 2) + nx * (base + 3), az + uz * (t + v / 2) + nz * (base + 3), v, rumo))
                t += v; seguidos = 0; continue
            posto = False
            for _ in range(5):
                entra = R.random() < receita['entra']
                if entra:
                    arq, uso = R.choices(receita['abertos'], [x[2] for x in receita['abertos']])[0][:2]
                    if uso == '*': uso = self.sortear_uso(receita['usos'])
                    w, h = MEDIDA[arq]
                else:
                    nxc, nzc, andares, uso = R.choices(receita['fechados'], [x[4] for x in receita['fechados']])[0][:4]
                    if uso == '*': uso = self.sortear_uso(receita['usos'])
                    w, h = nxc * 2, nzc * 2
                if t + w > fim + 0.01: continue
                rec = base + (receita.get('jardim', 0) if entra and arq == 'casa-terrea' else 0)
                x = ax + ux * (t + w / 2) + nx * (rec + h / 2); z = az + uz * (t + w / 2) + nz * (rec + h / 2)
                ok = self.predio(arq, x, z, rumo, None, uso, aperto=0.02) if entra else self.casca(x, z, rumo, nxc, nzc, andares, uso)
                if ok: posto = True; t += w + (1.2 if entra and arq == 'casa-terrea' else 0); seguidos += 1; break
            if not posto: t += 1; seguidos = 0
    def sortear_uso(self, usos):
        """O menos repetido entre três sorteados: a cidade tem de tudo antes de repetir."""
        c = [self.r.choice(usos) for _ in range(3)]; u = min(c, key=lambda k: self.usados.get(k, 0)); self.usados[u] = self.usados.get(u, 0) + 1; return u

    def rua(self, a, b, carros, lixo, de=0.06, ate=0.94):
        """O que ficou na rua a→b: carros parados junto ao meio-fio e coisa largada."""
        (ax, az), (bx, bz) = P[a], P[b]; L = math.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / L, (bz - az) / L; R = self.r
        larg = next(l for (p, q, _, l) in TRECHOS if {p, q} == {a, b}); g = math.degrees(math.atan2(ux, uz))
        for i in range(round(L / 100 * carros)):
            t = L * (de + (ate - de) * (i + R.random()) / max(1, round(L / 100 * carros))); lado = R.choice([-1, 1]); d = lado * (larg / 2 - 1.15) if R.random() < 0.7 else lado * R.uniform(0.4, 1.8)
            oid, var = R.choice([('sucata', 0), ('sucata', 0), ('sedan', 0), ('sedan', 1), ('carro-queimado', 0), ('van', 0), ('picape', 0)])
            self.obj(oid, ax + ux * t - uz * d, az + uz * t + ux * d, g + (0 if lado < 0 else 180) + R.uniform(-14, 14), 1, var, 1.2)
        for i in range(round(L / 100 * lixo)):
            t = L * (de + (ate - de) * R.random()); lado = R.choice([-1, 1]); d = lado * (larg / 2 + R.uniform(0.7, 2.2))
            oid = R.choice(['lixo-ensacado', 'lixo-ensacado', 'papeis', 'roupas', 'mala', 'caixa-cmc', 'galoes', 'lixeira', 'floreira', 'entulho', 'cone', 'carrinho-mercado', 'cadeira', 'colchao'])
            self.obj(oid, ax + ux * t - uz * d, az + uz * t + ux * d, R.randrange(360), 1, R.randrange(2) if oid not in ('entulho', 'carrinho-mercado', 'floreira') else 0, 0.35)

USOS_CENTRO = ['bar', 'padaria-cid', 'farmacia-cid', 'mercearia', 'roupas', 'moveis', 'ferragens', 'eletronicos', 'barbearia', 'papelaria', 'banco', 'acougue']
CENTRO = dict(vao=0.10, entra=0.36, usos=USOS_CENTRO,
  abertos=[('sobrado-loja', '*', 5), ('loja-colada', '*', 3), ('sobrado-colado', '', 1.5), ('sobrado-colado', 'hotel', 0.4)],
  fechados=[(4, 5, 2, '*', 4), (5, 5, 2, '*', 3), (6, 6, 3, '*', 2.4), (4, 5, 3, '', 1.6), (7, 6, 3, '*', 1.2), (3, 5, 2, '*', 2), (5, 5, 1, '*', 1)])
COMERCIO = dict(vao=0.14, entra=0.36, usos=USOS_CENTRO,
  abertos=[('sobrado-loja', '*', 3), ('loja-colada', '*', 4), ('sobrado-colado', '', 2.5), ('casa-colada', '', 1)],
  fechados=[(4, 5, 2, '*', 3), (5, 5, 1, '*', 3), (6, 6, 2, '*', 2), (4, 5, 1, 'casa', 2), (4, 5, 2, '', 3), (3, 5, 2, '', 1)])
MORADIA = dict(vao=0.22, entra=0.42, usos=USOS_CENTRO, jardim=2.5,
  abertos=[('casa-colada', '', 4), ('sobrado-colado', '', 4), ('casa-terrea', '', 3), ('loja-colada', '*', 1.2), ('sobrado-loja', '*', 1)],
  fechados=[(4, 5, 1, 'casa', 4), (5, 5, 1, 'casa', 3), (4, 5, 2, '', 4), (3, 5, 1, 'casa', 2), (5, 5, 2, '', 1.5), (4, 5, 2, '*', 1)])
BORDA = dict(MORADIA, vao=0.42, entra=0.34, larguras=1.3)

def santa_aurora():
    C = Cidade('cid', 1961)
    # ── os marcos ──
    C.reservar('praca', 262, 158, 61.5, 59.6)                                         # praça da Matriz (x 231..293, z 128..188)
    M = {'igreja-matriz': dict(arq='matriz', rumo=1, x=262, z=203), 'hospital-santa-aurora': dict(arq='hospital', rumo=2, x=222, z=-27),
         'delegacia': dict(arq='publico', rumo=0, x=541, z=137, uso='delegacia'), 'supermercado-aurora': dict(arq='supermercado', rumo=0, x=232, z=291),
         'edificio-aurora': dict(arq='predio', rumo=0, x=420, z=136), 'rodoviaria': dict(arq='rodoviaria', rumo=0, x=121, z=163, giro=15.3),
         'posto-aurora': dict(arq='posto', rumo=2, x=544, z=-18), 'eta-santa-aurora': dict(arq='galpao-metal', rumo=1, x=74, z=336),
         'bombeiros': dict(arq='quartel', rumo=1, x=464.5, z=-62)}
    for k, m in M.items():
        w, h = MEDIDA[m['arq']]; q = cantos(m['x'], m['z'], w, h, -90 * m['rumo'] + m.get('giro', 0))
        assert C.livre(q), (k, [n for n, o in C.ocupado if not separados(q, o)]); C.ocupado.append((k, q))
    C.predio('publico', 340, 105.9 , 2, 5, 'prefeitura', pid='prefeitura', fixo=True)
    # pátios que ficam livres
    C.reservar('adro', 222, -11.5, 30, 9); C.reservar('patio-super', 232, 275, 30, 15.5); C.reservar('patio-rodo', 150, 170, 30, 20, 15.3)
    C.reservar('eta', 78, 350, 60, 70); C.reservar('patio-bomb', 474, -62, 4, 16); C.reservar('patio-estac', 380, 12, 14, 12)
    # ── as ruas, da mais importante para a menos ──
    A = C.frente
    A('n-cid-centro', 'n-cid-a3', 1, CENTRO); A('n-cid-centro', 'n-cid-a3', -1, CENTRO); A('n-cid-a1', 'n-cid-centro', 1, CENTRO); A('n-cid-a1', 'n-cid-centro', -1, CENTRO)
    A('n-cid-centro', 'n-cid-c2', 1, CENTRO); A('n-cid-centro', 'n-cid-c2', -1, CENTRO); A('n-cid-centro', 'n-cid-b2', 1, COMERCIO); A('n-cid-centro', 'n-cid-b2', -1, COMERCIO)
    A('n-cid-a3', 'n-cid-leste', 1, COMERCIO); A('n-cid-a3', 'n-cid-leste', -1, COMERCIO)
    for a, b in (('n-cid-b1', 'n-cid-b2'), ('n-cid-b2', 'n-cid-b3')): A(a, b, 1, COMERCIO); A(a, b, -1, COMERCIO)
    for a, b in (('n-cid-a3', 'n-cid-b3'), ('n-cid-a3', 'n-cid-c3'), ('n-cid-a1', 'n-cid-c1'), ('n-cid-a1', 'n-cid-b1'), ('n-cid-c1', 'n-cid-c2'), ('n-cid-c2', 'n-cid-c3'), ('n-cid-b3', 'n-cid-b4'), ('n-cid-leste', 'n-cid-b4')):
        A(a, b, 1, MORADIA); A(a, b, -1, MORADIA)
    A('n-cid-c2', 'n-cid-sul', 1, BORDA, 0, 0.92); A('n-cid-c2', 'n-cid-sul', -1, BORDA, 0, 0.92); A('n-cid-b3', 'n-cid-norte', 1, BORDA, 0, 0.95); A('n-cid-b3', 'n-cid-norte', -1, BORDA, 0, 0.95)
    # ── fundos: galpões e muros que tapam o miolo das quadras ──
    R = C.r
    for (x0, x1, z0, z1) in ((196, 284, 20, 100), (316, 464, 70, 100), (400, 464, 16, 104), (496, 584, 20, 100), (196, 228, 140, 240), (316, 464, 146, 240)):
        for _ in range(12):
            nx, nz = R.choice([(8, 6), (6, 5), (7, 7), (5, 4)]); r = R.randrange(4); C.casca(R.uniform(x0, x1), R.uniform(z0, z1), r, nx, nz, R.choice([1, 1, 2]), R.choice(['galpao', 'casa', 'casa', '']))
    # ── praça da Matriz ──
    o = C.obj; o('chafariz', 262, 157); 
    for i in range(8):
        a = i * math.pi / 4 + 0.39; o('banco-concreto' if i % 2 else 'banco-praca', 262 + 9.5 * math.cos(a), 157 + 9.5 * math.sin(a), 90 - math.degrees(a) + 180, 1, 0)
    for (x, z, e, v) in ((238, 135, 0.95, 0), (286, 135, 0.9, 1), (238, 180, 1, 1), (286, 180, 0.95, 0), (250, 134, 0.8, 1), (274, 134, 0.85, 0), (237, 157, 0.9, 0), (287, 157, 0.85, 1)): o('arvore', x, z, R.randrange(360), e, v)
    for (x, z) in ((244, 143), (280, 143), (244, 172), (280, 172)): o('floreira', x, z, 0)
    for (x, z, r) in ((246, 165, 70), (252, 171, 160), (276, 166, 250)): o('tenda-triagem', x, z, r)
    for (x, z, r) in ((257, 170, 10), (268, 171, 40), (243, 158, 80), (279, 150, 120)): o('colchao', x, z, r, 1, 0)
    for (x, z, i, v) in ((266, 145, 'caixa-cmc', 0), (267.2, 144.4, 'caixa-cmc', 1), (254, 146, 'galoes', 0), (255, 147, 'galoes', 1), (271, 162, 'cadeira', 1), (249, 151, 'mala', 1), (275, 171, 'mala', 2), (260, 175, 'papeis', 0), (262, 143, 'roupas', 0)): o(i, x, z, R.randrange(360), 1, v)
    o('banca-jornal', 289.6, 131.5, 270); o('orelhao', 235, 129.6, 180); o('orelhao', 236.4, 129.6, 180); o('ponto-onibus', 250, 128.9, 180)
    # ── cenas de rua ──
    o('onibus', 232, 121.4, 82, 1, 0); o('barricada', 292, 98, 90); o('barricada', 296, 97, 80, 1, 0); o('viatura', 309, 112, 35); o('viatura', 520, 126.8, 250); o('grade-isolamento', 531, 129, 0); o('grade-isolamento', 534, 128.6, 12); o('grade-isolamento', 548, 129.2, 350)
    o('ambulancia', 214, -13, 95); o('ambulancia', 233, -10.5, 60); o('tenda-triagem', 205.5, -12, 0); o('sacos-areia', 212, -5.2, 0); o('sacos-areia', 229, -5.4, 8);
    o('torre-luz', 238.5, -9, 200); o('caminhao', 485, 40, 178, 1, 0); o('caminhao-pipa', 352, 1.6, 86); o('onibus', 470, 256.6, 95, 1, 1); o('van', 152, 128, 70); o('onibus', 146, 160, 107, 1, 0)
    for (x, z, r) in ((224, 272, 10), (229, 270, 40), (240, 274, 200), (222, 279, 100)): o('carrinho-mercado', x, z, r)
    for (x, z, i, r) in ((245, 271, 'sedan', 2), (219, 270, 'sucata', 178), (241, 281, 'van', 95)): o(i, x, z, r)
    for (x, z, r) in ((474, -96, 90), (477, -96.6, 85), (483.5, -97, 95)): o('sacos-areia', x, z, r)
    o('torre-luz', 472, -102, 150); o('caminhao', 484.5, -108, 170, 1, 1); o('placa-cidade', 66, 141, 270); o('placa-cidade', 306, 391, 0, 1, 0)
    # a estação de tratamento
    for (x, z) in ((92, 352), (76, 356), (92, 368), (76, 372)): o('tanque-eta', x, z, 0)
    o('caixa-elevada', 60, 356, 0); o('tambores', 87, 338, 20); o('caminhao-pipa', 88, 330, 30); o('cabine-forca', 62, 343, 90)
    C.cercas += [['tela', [52, 322, 52, 384, 104, 384, 104, 326]], ['tela', [52, 322, 90, 322]]]
    # feira na praça, mesas de bar, avisos e propaganda
    for (x, z, r, v) in ((248, 184, 180, 0), (254, 184.5, 172, 1), (270, 184, 185, 0), (277, 184.4, 178, 1)): o('barraca-feira', x, z, r, 1, v)
    for (x, z, r, v) in ((241, 131.5, 20, 0), (244.6, 132.2, 70, 1), (281, 131.6, 10, 0)): o('mesa-bar', x, z, r, 1, v)
    o('mural-avisos', 266, 130.2, 180, 1, 0); o('mural-avisos', 230, -6.4, 0, 1, 1); o('gerador-morto', 209, -16, 90); o('gerador-morto', 241, -13, 20, 1, 1)
    o('outdoor', 96, 133, 245); o('outdoor', 494, -120, 10, 1, 1); o('outdoor', 316, 366, 175)
    for (x, z, r) in ((305.2, 7.2, 0), (485.2, 7.2, 0), (185.2, 7.2, 0), (294.8, 252.8, 180), (474.8, 252.8, 180), (174.8, 252.8, 180)): o('placa-pare', x, z, r, 1, int(x) % 2)
    # semáforos e placas nas esquinas da avenida
    for (x, z) in ((180, 120), (300, 120), (480, 120)):
        o('semaforo', x + 5.6, z + 6.6, 270); o('semaforo', x - 5.6, z - 6.6, 90)
    for k, (x, z) in enumerate(((180, 0), (300, 0), (480, 0), (600, 0), (180, 120), (300, 120), (480, 120), (600, 120), (180, 260), (300, 260), (480, 260))): o('placa-esquina', x - 5.2, z + 6.6, 0, 1, k % 6)
    # ── o que ficou nas ruas ──
    for a, b in TRECHOS_CIDADE: C.rua(a, b, 4.6, 9)
    for (x, z, v, r) in C.vagos: # becos e baldios
        g = r * 90; f = FRENTE[r]
        for i in range(2 if v < 5 else 4): C.obj(R.choice(['lixo-ensacado', 'entulho', 'cacamba', 'pneus', 'caixote', 'sucata', 'mesa-virada', 'galoes']) if v > 5 else R.choice(['lixo-ensacado', 'caixote', 'lixeira', 'galoes']), x + R.uniform(-v / 3, v / 3) * abs(f[1]) + R.uniform(-3, 3) * abs(f[0]), z + R.uniform(-v / 3, v / 3) * abs(f[0]) + R.uniform(-3, 3) * abs(f[1]), R.randrange(360), 1, 0, 0.6 if v > 5 else 0.3)
        if v > 5: C.obj('arvore', x - f[0] * 4, z - f[1] * 4, R.randrange(360), 0.7, R.randrange(2), 1)
    # miolo das quadras
    for (x0, x1, z0, z1) in ((196, 284, 22, 98), (400, 464, 16, 104), (496, 584, 20, 100), (196, 230, 146, 240), (316, 464, 152, 240), (316, 350, 20, 90)):
        for _ in range(10): C.obj(R.choice(['arvore', 'arvore', 'entulho', 'sucata', 'varal', 'pilha-tijolos', 'caixote', 'pneus']), R.uniform(x0, x1), R.uniform(z0, z1), R.randrange(360), R.choice([0.8, 0.9, 1]), 0, 2)
    for (x, z, r) in ((92, 124, 2), (108, 118, 2), (128, 110, 2), (152, 104, 2), (92, 172, 0), (76, 178, 0)): C.casca(x, z, r, 4, 5, 1, 'casa')
    for _ in range(46): # quintais e capoeira em volta da cidade
        x, z = R.choice([(R.uniform(60, 160), R.uniform(0, 110)), (R.uniform(200, 460), R.uniform(-60, -26)), (R.uniform(630, 660), R.uniform(0, 160)), (R.uniform(500, 600), R.uniform(170, 300)), (R.uniform(330, 480), R.uniform(290, 330)), (R.uniform(100, 280), R.uniform(300, 370))])
        C.obj('arvore', x, z, R.randrange(360), R.choice([0.8, 0.9, 1, 1.1]), R.randrange(2), 2)
    # postes de concreto ao longo das ruas
    C.postes += [[['n-cid-oeste', 'n-cid-a1', 'n-cid-centro', 'n-cid-a3', 'n-cid-leste'], 5.6, 36], [['n-cid-b1', 'n-cid-b2', 'n-cid-b3', 'n-cid-b4'], -4.6, 36], [['n-cid-c1', 'n-cid-c2', 'n-cid-c3'], 4.6, 36],
        [['n-cid-b1', 'n-cid-a1', 'n-cid-c1'], -4.6, 36], [['n-cid-b2', 'n-cid-centro', 'n-cid-c2', 'n-cid-sul'], 4.6, 36], [['n-cid-norte', 'n-cid-b3', 'n-cid-a3', 'n-cid-c3'], 4.6, 36]]
    # pisos: praça de pedra, pátios
    C.chao += [[262, 158, 30.7, 29.8, 0, 6], [262, 158, 32, 31, 0, 1], [222, -12, 17, 5.6, 0, 5], [232, 274.8, 15, 8, 0, 4], [150, 171, 12, 11, 15.3, 4], [380, 40, 20, 20, 0, 4], [380, 40, 21, 21, 0, 1], [380, 13, 6, 7.4, 0, 4], [474, -62, 3.2, 8, 0, 5], [80, 354, 26, 30, 0, 5]]
    C.cercas += [['muro', [360, 19.5, 373, 19.5]], ['muro', [387, 19.5, 400.5, 19.5, 400.5, 60.5, 359.5, 60.5, 359.5, 19.5]]]
    return C, M

TRECHOS_CIDADE = [(a, b) for (a, b, t, _) in TRECHOS if t == 'rua' and a.startswith('n-cid') and b.startswith('n-cid') and 'norte' not in a]

def distrito():
    C = Cidade('ind', 1974); o = C.obj; R = C.r
    M = {'usina-de-beneficiamento': dict(arq='galpao-usina', rumo=2, x=680, z=588), 'armazem-cmc': dict(arq='galpao-metal', rumo=1, x=484, z=600),
         'laboratorio-cmc': dict(arq='publico', rumo=3, x=748, z=700, uso='laboratorio'), 'garagem-da-frota': dict(arq='oficina', rumo=0, x=566, z=802),
         'posto-do-distrito': dict(arq='posto', rumo=1, x=499, z=716), 'ferro-velho': dict(arq='oficina', rumo=0, x=740, z=806)}
    for k, m in M.items():
        w, h = MEDIDA[m['arq']]; q = cantos(m['x'], m['z'], w, h, -90 * m['rumo'] + m.get('giro', 0))
        assert C.livre(q), (k, [n for n, x in C.ocupado if not separados(q, x)]); C.ocupado.append((k, q))
    C.predio('galpao-usina', 660, 588, 2, 1, '', pid='usina-oeste', fixo=True, aperto=0.02); C.predio('galpao-usina', 700, 588, 2, 1, '', pid='usina-leste', fixo=True, aperto=0.02)
    C.reservar('patio-usina', 680, 611, 84, 28); C.reservar('fundo-usina', 684, 566, 90, 26); C.reservar('patio-armazem', 502, 600, 16, 30); C.reservar('patio-lab', 734, 700, 8, 24)
    C.reservar('patio-frota', 566, 790, 30, 14); C.reservar('sucata', 775, 830, 50, 60)
    P2 = C.predio
    for (arq, x, z, r, uso, pid) in (('galpao-metal', 544, 560, 3, 'deposito', 'galpao-ferragista'), ('galpao-metal', 544, 596, 3, 'deposito', 'galpao-cimento'), ('oficina', 494, 548, 1, 'oficina-ind', None), ('galpao-metal', 484, 664, 1, 'deposito', None),
        ('publico', 556, 668, 0, 'escritorio-cmc', 'escritorio-cmc'), ('galpao-metal', 660, 662, 0, 'deposito', None), ('oficina', 690, 657, 0, 'oficina-ind', None), ('galpao-metal', 748, 652, 3, 'deposito', None),
        ('loja-colada', 540, 718, 3, 'bar', None), ('loja-colada', 540, 726, 3, 'mercearia', None), ('oficina', 542, 745, 3, 'oficina-ind', None), ('guarita', 645, 629, 2, '', 'guarita-usina'), ('galpao-metal', 748, 740, 3, 'deposito', None), ('oficina', 636, 800, 0, 'oficina-ind', None)):
        if not P2(arq, x, z, r, None, uso, pid=pid): print('AVISO não coube no Distrito:', arq, x, z, [n for n, q in C.ocupado if not separados(cantos(x, z, *MEDIDA[arq], -90 * r), q)])
    for (x, z, r, nx, nz, a, u) in ((552, 528, 3, 10, 9, 1, 'galpao'), (488, 520, 1, 9, 8, 1, 'galpao'), (478, 636, 1, 10, 8, 1, 'galpao'), (556, 624, 2, 12, 7, 1, 'galpao'), (596, 612, 2, 9, 10, 1, 'galpao'), (752, 620, 3, 9, 9, 1, 'galpao'), (690, 700, 1, 10, 9, 1, 'galpao'), (656, 700, 0, 8, 9, 1, 'galpao'), (690, 742, 1, 9, 9, 1, 'galpao'), (600, 746, 2, 12, 8, 1, 'galpao'), (652, 746, 2, 9, 8, 2, ''), (566, 704, 1, 7, 8, 1, 'galpao'), (612, 800, 0, 10, 8, 1, 'galpao'), (672, 806, 0, 10, 8, 1, 'galpao'), (448, 560, 1, 10, 9, 1, 'galpao'), (446, 690, 1, 9, 10, 1, 'galpao'), (584, 560, 3, 9, 9, 1, 'galpao'), (606, 582, 2, 8, 8, 1, 'galpao'), (440, 616, 1, 9, 9, 1, 'galpao'), (446, 650, 1, 8, 8, 1, 'galpao'), (780, 660, 3, 9, 9, 1, 'galpao'), (786, 700, 3, 8, 8, 2, ''), (780, 740, 3, 9, 9, 1, 'galpao'), (782, 616, 3, 9, 9, 1, 'galpao'), (446, 728, 1, 8, 8, 1, 'galpao'), (640, 808, 0, 9, 8, 1, 'galpao'), (522, 806, 0, 8, 8, 1, 'galpao'), (704, 812, 0, 8, 8, 1, 'galpao'), (668, 720, 1, 8, 6, 1, 'galpao'), (628, 742, 2, 6, 7, 1, 'galpao'), (556, 768 - 10, 3, 6, 5, 1, 'casa')):
        if not C.casca(x, z, r, nx, nz, a, u): print('AVISO casca não coube:', x, z, [n for n, q in C.ocupado if not separados(cantos(x, z, nx * 2, nz * 2, -90 * r), q)])
    # ── usina: chaminé, silos, esteira ──
    o('chamine', 722, 566); 
    for (x, z) in ((646, 562), (654, 562), (662, 562)): o('silo', x, z, 0)
    o('esteira', 690, 566, 90); o('esteira', 640, 596, 0); o('cabine-forca', 716, 596, 270); o('caixa-elevada', 728, 586, 0)
    for (x, z, i, r, v) in ((652, 606, 'conteiner', 90, 0), (652, 609.5, 'conteiner', 90, 1), (712, 608, 'conteiner', 10, 3), (672, 612, 'empilhadeira', 200, 0), (690, 610, 'palete', 5, 0), (693, 611, 'pilha-paletes', 40, 0), (702, 616, 'caminhao', 88, 0), (668, 618, 'tambores', 0, 0), (662, 612, 'sacos-cimento', 20, 0), (684, 620, 'caminhao-pipa', 270, 0), (720, 614, 'tubos', 90, 0), (644, 614, 'torre-luz', 120, 0)): o(i, x, z, r, 1, v)
    # armazém, pátios e depósitos
    for (x, z, i, r, v) in ((500, 591, 'palete', 0, 0), (502, 594, 'pilha-paletes', 12, 0), (499, 609, 'sacos-cimento', 90, 0), (503, 612, 'pilha-tijolos', 0, 0), (506, 588, 'empilhadeira', 130, 0), (508, 605, 'van', 10, 0), (526, 578, 'conteiner', 0, 2), (557, 578, 'conteiner', 90, 0), (528, 612, 'tambores', 0, 0), (466, 584, 'conteiner', 0, 1), (462, 616, 'tubos', 30, 0),
        (568, 652, 'bobina', 0, 0), (572, 650, 'bobina', 50, 0), (640, 655, 'palete', 10, 0), (676, 654, 'tambores', 60, 0), (708, 656, 'carro-queimado', 40, 0), (736, 690, 'ambulancia', 200, 0), (735, 708, 'viatura', 160, 0), (733, 700, 'sacos-areia', 90, 0), (737, 714, 'tenda-triagem', 270, 0), (580, 660, 'conteiner', 90, 3), (640, 690, 'conteiner', 0, 0), (640, 700, 'conteiner', 4, 1), (640, 712, 'conteiner', 90, 2), (572, 730, 'pilha-paletes', 0, 0),
        (558, 790, 'pneus', 170, 0), (574, 790, 'caminhao', 182, 1), (584, 806, 'pneus', 0, 0), (552, 808, 'tambores', 0, 0), (590, 793, 'onibus', 95, 1), (724, 760, 'cacamba', 80, 0), (712, 690, 'cacamba', 5, 0)): o(i, x, z, r, 1, v)
    # ferro-velho: corredores de carro empilhado
    for i in range(5):
        for j in range(2): o('pilha-carros', 760 + i * 7.5, 822 + j * 13, 90 * ((i + j) % 2) + R.uniform(-8, 8), 1, (i + j) % 2)
    for (x, z, i, r) in ((770, 815, 'sucata-prensada', 0), (774, 814.4, 'sucata-prensada', 40), (786, 846, 'sucata-prensada', 10), (762, 846, 'sucata', 30), (796, 838, 'guindaste-ima', 220), (752, 838, 'pneus', 0), (753, 836, 'pneus', 30), (748, 846, 'carro-queimado', 100), (780, 828.5, 'cacamba', 90), (757, 812, 'tambores', 0), (794, 815, 'onibus', 10)): o(i, x, z, r)
    C.cercas += [['tela', [748, 814, 750, 858, 804, 858, 804, 806, 782, 803]], ['tela', [630, 556, 630, 624, 634, 632]], ['tela', [648, 632, 712, 632, 736, 632, 736, 556]],
        ['tela', [576, 676, 576, 724, 624, 724, 624, 676, 605, 676]], ['tela', [576, 676, 595, 676]], ['muro-alto', [738, 640, 738, 632]], ['tela', [576, 740, 576, 756, 624, 756]], ['muro-alto', [676, 756, 704, 756, 704, 730]], ['muro-alto', [470, 584, 462, 584, 462, 618, 470, 618]], ['muro-alto', [548, 516, 566, 516, 566, 546]]]
    o('conteiner-pilha', 652, 618, 90); o('conteiner-pilha', 471, 610, 0, 1, 1); o('gerador-morto', 729, 708, 270); o('outdoor', 528, 806, 200, 1, 1); o('placa-pare', 712.6, 768, 0); o('mural-avisos', 507.5, 590, 90)
    o('portao-correr', 600, 676, 0); o('portao-correr', 641, 632, 0); o('placa-distrito', 512, 508, 340); o('placa-distrito', 508, 780.5, 270)
    for a, b in (('n-dist-norte', 'n-dist-centro'), ('n-dist-centro', 'n-trevo-distrito'), ('n-dist-centro', 'n-patio-acesso'), ('n-patio-acesso', 'n-dist-leste'), ('n-dist-leste', 'n-rod-distrito-leste')): C.rua(a, b, 2.6, 5)
    C.postes += [[['n-dist-norte', 'n-dist-centro', 'n-trevo-distrito'], -5.8, 40], [['n-dist-centro', 'n-patio-acesso', 'n-dist-leste', 'n-rod-distrito-leste'], 5.8, 40]]
    C.chao += [[600, 700, 25, 25, 0, 1], [600, 700, 24, 24, 0, 5], [682, 613, 48, 17, 0, 5], [502, 600, 10, 17, 0, 5], [734, 700, 9, 16, 0, 4], [566, 791, 20, 7, 0, 5], [775, 830, 26, 26, 0, 4], [544, 578, 10, 5, 0, 5], [684, 566, 46, 12, 0, 5], [640, 702, 12, 20, 0, 5]]
    return C, M

# chão pisado do acampamento: [x, z, meia largura, meia fundura]; só a cor do chão e o capim (42-pedacos.js)
BATIDO = [[-416, -148, 9, 8], [-438, -154, 9, 9], [-166, 53, 8, 6], [-144, 42, 8, 8], [676, -327, 40, 6], [676, -373, 40, 6], [676, -350, 42, 7], [495, -300, 34, 16], [486, -338, 34, 18], [484, -366, 40, 12], [590, -380, 16, 26], [604, -380, 8, 26], [650, -430, 36, 14], [690, -440, 40, 10], [760, -360, 21, 24], [604, -556, 10, 26], [566, -580, 16, 12], [812, -540, 12, 16], [545, -268, 40, 6], [700, -410, 40, 10], [560, -548, 24, 8]]

def quarentena():
    """A Zona de Quarentena (capítulo 5): o acampamento em cima do túnel. Uma rua só, em L, com tudo pendurado nela:
    o corredor de telas de quem chegava a pé, o campo dos refugiados a oeste, as barracas a leste, o hospital, o comando,
    a triagem ao norte, o heliponto e o paiol no fim."""
    C = Cidade('quar', 1986); o = C.obj; R = C.r
    M = {'posto-de-controle': dict(arq='tenda-militar', rumo=2, x=503, z=-276, uso='posto', giro=-19.6), 'hospital-de-campanha': dict(arq='tenda-hospital', rumo=1, x=590, z=-380, uso='laboratorio'),
         'comando': dict(arq='publico', rumo=2, x=660, z=-440, uso='comando'), 'paiol': dict(arq='paiol', rumo=3, x=822, z=-540), 'triagem': dict(arq='galpao-metal', rumo=1, x=590, z=-560, uso='triagem')}
    for k, m in M.items(): C.predio(m['arq'], m['x'], m['z'], m['rumo'], m.get('cor', 0), m.get('uso', ''), m.get('giro', 0), pid=k, fixo=True)
    # ── o hospital: três tendas brancas com a boca para a rua, o toldo da espera na frente ──
    C.predio('tenda-hospital', 590, -366, 1, 0, 'recepcao', pid='tenda-recepcao', fixo=True); C.predio('tenda-hospital', 590, -394, 1, 0, 'enfermaria', pid='tenda-enfermaria', fixo=True)
    C.reservar('frente-hospital', 603, -380, 11, 40); C.reservar('helice', 760, -360, 34, 34); C.reservar('patio-motor', 672, -410, 62, 9); C.reservar('patio-comando', 660, -430.6, 30, 6)
    C.reservar('patio-triagem', 604, -560, 7, 26); C.reservar('boca-paiol', 813, -540, 8, 16); C.reservar('talude', 822, -540, 18, 22); C.reservar('curral', 566, -580, 24, 14)
    # ── as barracas: quatro fileiras de seis, bocas para as duas vielas; entra-se em quinze ──
    USOS = [['dormitorio', 'dormitorio', None, 'rancho', 'dormitorio', None], [None, 'dormitorio', 'deposito-militar', None, 'dormitorio', 'dormitorio'], ['radio', None, 'dormitorio', 'dormitorio', None, 'dormitorio'], ['dormitorio', None, 'dormitorio', None, 'deposito-militar', 'dormitorio']]
    for l, (z, r) in enumerate(((-318, 0), (-336, 2), (-364, 0), (-382, 2))):
        for i in range(6):
            u = USOS[l][i]; x = 644 + i * 11.6 + (l % 2) * 1.2; ok = C.predio('tenda-militar' if u else 'tenda-fechada', x, z, r, 0, u or '', R.choice([-1.5, 0, 0, 1, 2]))
            if not ok: print('AVISO barraca não coube', l, i)
    for (x, z, r, u) in ((452, -300, 1, 'dormitorio'), (452, -314, 1, 'dormitorio'), (532, -540, 1, 'dormitorio'), (788, -386, 2, 'dormitorio'), (712, -440, 2, 'radio'), (724, -440, 2, 'deposito-militar')):
        if not C.predio('tenda-militar', x, z, r, 0, u): print('AVISO tenda não coube', x, z)
    # ── a entrada: do portão à curva, corredor de telas de 3 m ao norte da pista, com o pórtico e a fila ──
    ux, uz = 0.9417, -0.3363; nx, nz = 0.3363, 0.9417; g = 19.6            # a rua do portão à curva; (nx, nz) aponta para o sul
    def na(t, d): return 480 + ux * t + nx * d, -250 + uz * t + nz * d
    def ao(oid, t, d, r=0, var=0, folga=None): x, z = na(t, d); return o(oid, x, z, r + g, 1, var, folga)
    ao('portico-triagem', 42, -9, 90); ao('placa-militar', 40, -5.6, 0, 5); ao('placa-militar', 134, 7, 0, 0); ao('barreira', 62, 2.2, 82); ao('barreira', 62.4, -0.6, 96); ao('barreira', 96, -2.4, 84, 1)
    for i, (t, v) in enumerate(((46, 0), (55, 1), (66, 2), (79, 0), (92, 1), (108, 2))): ao('malas-fila', t, -8 - (i % 2) * 2.0, 90 * (i % 3), v)
    for (t, d, i, r, v) in ((50, -10, 'colchonetes', 5, 0), (72, -8.2, 'brinquedo', 40, 0), (76, -9.8, 'roupas', 0, 0), (88, -8.4, 'papeis', 0, 1), (100, -9.6, 'galoes', 0, 0), (104, -8, 'cadeira', 70, 0), (61, -9.5, 'papeis', 30, 0), (84, -10, 'mala', 30, 1), (70, 7, 'lixo-ensacado', 0, 0), (118, 6.6, 'tambores', 0, 0)): ao(i, t, d, r, v)
    ao('caminhao', 24, 9.5, 82, 0); ao('caminhao', 34, 10.2, 96, 2); ao('viatura', 53, -1.5, 118); ao('ambulancia', 112, 0.6, 100); ao('onibus', 78, 9.8, 91, 1); ao('caixas-de-voo', 47, 8, 10, 0); ao('sacos-areia', 58, -3.4, 90, 0); ao('sacos-areia', 58.6, 4.2, 92, 1)
    def tela(*pts): C.cercas.append(['tela', [round(c, 1) for p in pts for c in p]])
    tela(na(40.5, -11.4), na(64, -11.4)); tela(na(67, -11.4), na(128, -11.4)); tela(na(44, -6.6), na(80, -6.6)); tela(na(84, -6.6), na(122, -6.6))
    # ── o cercado de fora: tela com concertina nos cantos, furado em quatro lugares ──
    tela((440, -262), (440, -330)); tela((440, -336), (440, -420), (470, -420)); tela((476, -420), (520, -420), (548, -406)); tela((632, -288), (715, -296)); tela((719, -296), (735, -300), (735, -330)); tela((560, -270), (616, -284))
    tela((840, -330), (840, -430)); tela((735, -326), (780, -326), (836, -330)); tela((730, -470), (730, -500), (792, -500)); tela((646, -466), (680, -466), (680, -520)); tela((536, -470), (536, -520)); tela((536, -596), (536, -612), (606, -612)); tela((850, -500), (850, -580), (800, -580), (800, -556))
    for (x, z, r) in ((440.4, -333, 90), (473, -420, 8), (717, -296, 5), (680, -497, 90), (536, -524, 88), (606, -612, 0), (850, -540, 90), (840, -386, 90), (612, -286.6, -20)): o('concertina', x, z, r)
    # ── torres, luz e as cornetas de onde sai a gravação ──
    for (x, z, r) in ((444, -266, 40), (636, -292.5, -20), (734, -304, 220), (838, -332, 200), (544, -400, 60), (846, -504, 230), (540, -606, 45), (676, -470, 200)): o('torre-vigia', x, z, r)
    for (x, z, r) in ((530, -262, 200), (570, -291, 20), (612, -312, 90), (631, -350, 270), (630, -404, 250), (700, -350, 0), (744, -388, 40), (776, -340, 220), (690, -428, 180), (611, -470, 90), (629, -530, 260), (610, -585, 60), (790, -500, 40), (806, -556, 330), (470, -300, 90)): o('torre-luz', x, z, r)
    for (x, z, r) in ((515, -254.5, 160), (627, -312, 270), (613, -414, 45), (712, -349.5, 90), (742, -372, 300), (627, -512, 250), (790, -470, 100), (462, -330, 120)): o('alto-falante', x, z, r)
    # ── campo dos refugiados, a oeste: lonas, varais, barracas que o vento derrubou ──
    for (x, z, i, r, v) in ((466, -286, 'tenda-triagem', 90, 0), (466, -297, 'tenda-triagem', 95, 1), (480, -290, 'lona-branca', 4, 0), (483, -306, 'tenda-triagem', 185, 0), (497, -308, 'lona-branca', 170, 1), (470, -318, 'tenda-caida', 20, 1), (486, -324, 'tenda-triagem', 0, 1), (502, -326, 'tenda-triagem', 5, 0), (520, -304, 'lona-branca', 14, 0), (518, -322, 'tenda-caida', 350, 1),
        (456, -340, 'tenda-triagem', 90, 0), (474, -344, 'varal', 0, 0), (492, -342, 'varal', 85, 0), (508, -344, 'tenda-triagem', 180, 1), (528, -344, 'tenda-triagem', 175, 0), (462, -362, 'tenda-caida', 80, 0), (482, -362, 'lona-branca', 6, 1), (504, -364, 'tenda-triagem', 10, 0), (524, -366, 'varal', 20, 0),
        (447, -356, 'banheiro-quimico', 90, 0), (447, -358, 'banheiro-quimico', 90, 0), (447.3, -360.4, 'banheiro-quimico', 84, 1), (447, -363, 'banheiro-quimico', 90, 0), (540, -330, 'tanque-bolha', 90, 0), (458, -386, 'tanque-bolha', 10, 1), (500, -388, 'lixo-ensacado', 0, 0), (502, -389, 'lixo-ensacado', 90, 1), (478, -303, 'colchonetes', 0, 0), (512, -334, 'malas-fila', 40, 1), (489, -333, 'malas-fila', 0, 2), (470, -354, 'galoes', 0, 0), (536, -318, 'caixa-cmc', 20, 0), (494, -354, 'brinquedo', 20, 1), (520, -354, 'cadeira', 0, 0), (478, -376, 'colchao', 20, 0), (512, -378, 'roupas', 0, 1), (468, -374, 'carrinho-mercado', 60, 0), (544, -352, 'tambores', 0, 0)): o(i, x, z, r, 1, v)
    # ── hospital ──
    o('lona-branca', 602, -371.6, 88, 1, 0); o('lona-branca', 602.4, -391, 92, 1, 1); o('placa-militar', 611, -359, 180, 1, 0); o('placa-militar', 610.6, -402, 170, 1, 4); o('ambulancia', 607, -354, 12); o('ambulancia', 578, -409, 95); o('banheiro-quimico', 576, -354, 180); o('banheiro-quimico', 574, -354.2, 184); o('gerador-morto', 577, -373, 270)
    for (x, z, i, r, v) in ((604, -379, 'malas-fila', 90, 0), (605, -383, 'malas-fila', 80, 2), (603, -400, 'caixa-cmc', 0, 0), (576, -387, 'caixa-cmc', 60, 0), (577, -399, 'lixo-ensacado', 0, 0), (575.4, -400, 'lixo-ensacado', 50, 1), (606, -364.4, 'grade-isolamento', 90, 0), (606.4, -398, 'grade-isolamento', 96, 1), (574, -363, 'tambores', 0, 0), (603, -376.4, 'cadeira', 200, 0), (574, -380, 'bebedouros-empilhados', 90, 0)): o(i, x, z, r, 1, v)
    # ── vielas das barracas: água, latrinas, rancho ao ar livre ──
    o('tanque-bolha', 716, -327, 0, 1, 0); o('tanque-bolha', 716, -373, 0, 1, 1)
    for i in range(4): o('banheiro-quimico', 719.5 + (i > 2) * 0.5, -358 + i * 1.6, 270, 1, 1 if i == 3 else 0)
    for (x, z, i, r, v) in ((650, -327, 'varal', 90, 0), (674, -326.6, 'caixas-de-voo', 10, 1), (696, -327.4, 'malas-fila', 30, 1), (662, -372.6, 'caixas-de-voo', 80, 0), (686, -373.4, 'varal', 88, 0), (702, -372.6, 'sacos-areia', 90, 0), (640, -350, 'sacos-areia', 90, 0), (640, -355, 'sacos-areia', 90, 1), (664, -350, 'caixa-cmc', 20, 0), (680, -350.6, 'tambores', 0, 0), (706, -350, 'gerador-morto', 0, 0), (693, -349, 'colchonetes', 70, 0), (655, -350.8, 'papeis', 0, 0), (671, -326.4, 'roupas', 0, 0), (637, -327, 'lixo-ensacado', 0, 0), (637.6, -372, 'lixo-ensacado', 0, 1)): o(i, x, z, r, 1, v)
    # ── o pátio dos caminhões, o comando e a antena ──
    for (x, z, i, r, v) in ((650, -408, 'caminhao', 2, 0), (658, -408.4, 'caminhao', 358, 2), (667, -408, 'caminhao', 4, 0), (684, -409, 'caminhao-pipa', 352, 0), (694, -407, 'viatura', 20, 0), (675, -406, 'pneus', 0, 0), (640, -405, 'tambores', 40, 0)): o(i, x, z, r, 1, v)
    o('antena-campanha', 678, -444, 20); o('radio-parabolica', 685, -437, 200); o('gerador-morto', 646, -447, 90); o('placa-militar', 640, -427.6, 180, 1, 1); o('sacos-areia', 655, -430.6, 0); o('sacos-areia', 665, -430.6, 0, 1, 1); o('sacos-areia', 652.4, -432.6, 90); o('sacos-areia', 667.6, -432.6, 90, 1, 1); o('tenda-triagem', 647, -431, 0, 1, 1); o('viatura', 672, -429, 80); o('caixas-de-voo', 676, -432, 60, 1, 1); o('conteiner', 700, -442, 0, 1, 0); o('conteiner', 703.4, -441, 3, 1, 1)
    # ── a rua para a triagem e o galpão ──
    o('placa-militar', 612, -476, 90, 1, 5); o('onibus', 616.4, -494, 172, 1, 0); o('onibus', 624.4, -526, 6, 1, 1); o('conteiner', 600, -536, 90, 1, 2); o('conteiner', 600, -532.6, 92, 1, 0); o('bebedouros-empilhados', 603, -549.6, 80); o('portico-triagem', 606, -560, 90); o('placa-militar', 603, -572, 100, 1, 4); o('banheiro-quimico', 579, -546, 0); o('banheiro-quimico', 577, -546, 6); o('ambulancia', 609, -577, 200, 1, 1)
    for (x, z, i, r, v) in ((605, -554, 'malas-fila', 90, 0), (605.6, -566, 'malas-fila', 86, 1), (608, -551, 'grade-isolamento', 0, 0), (608, -569, 'grade-isolamento', 0, 1), (612, -604, 'barreira', 4, 0), (616.4, -604.6, 'barreira', 170, 1), (621, -604, 'barreira', 8, 0), (625, -604.4, 'barreira', 2, 0), (604, -545, 'lixo-ensacado', 0, 0), (570, -548, 'conteiner-pilha', 0, 0), (560, -570, 'colchonetes', 0, 0), (566, -578, 'cadeira', 0, 0), (572, -586, 'roupas', 0, 0), (560, -584, 'malas-fila', 60, 2), (570, -576, 'galoes', 0, 1), (632, -556, 'tenda-caida', 80, 0), (628, -484, 'viatura', 160, 0), (613, -512, 'mala', 0, 1), (627, -508, 'papeis', 0, 1), (612.4, -452, 'sacos-areia', 90, 0)): o(i, x, z, r, 1, v)
    tela((554, -572), (578, -572), (578, -588)); tela((576, -588), (554, -588), (554, -574)); tela((566, -588), (566, -580))
    # ── heliponto: a laje, o helicóptero que não decolou, o tanque e o embarque ──
    o('helicoptero', 760, -360, 205); o('h-de-cal', 771, -371, 0); o('biruta', 778, -346, 30); o('tanque-combustivel', 741, -352, 80); o('tenda-triagem', 750, -384, 0, 1, 0); o('mesa-de-embarque', 755.4, -377.8, 0); o('placa-militar', 742, -411.4, 180, 1, 2)
    for (x, z, i, r, v) in ((759, -379, 'malas-fila', 90, 0), (762.6, -380, 'malas-fila', 80, 1), (766, -379.4, 'malas-fila', 96, 2), (770, -380.6, 'colchonetes', 0, 0), (748, -378, 'grade-isolamento', 0, 0), (775, -379, 'grade-isolamento', 8, 1), (774, -352, 'caixas-de-voo', 20, 0), (745, -366, 'caixas-de-voo', 95, 1), (764.6, -375.6, 'brinquedo', 30, 0), (757, -372, 'mala', 60, 1), (768, -376, 'roupas', 0, 0), (743, -346, 'tambores', 0, 0), (780, -366, 'sacos-areia', 90, 0)): o(i, x, z, r, 1, v)
    # ── paiol ──
    o('placa-militar', 794, -506, 90, 1, 3); o('sacos-areia', 808, -533, 40); o('sacos-areia', 808, -547, 140, 1, 1); o('guarita-militar', 795.6, -528, 90); o('grade-isolamento', 806, -528, 90); o('barreira', 803.6, -526, 90); o('caixas-de-voo', 810, -530, 0, 1, 1); o('caminhao', 804.6, -548, 178, 1, 0); o('gerador-morto', 812, -556, 300); o('caixa-cmc', 811, -549, 0)
    # ── no meio das ruas ──
    for (x, z, i, r, v) in ((618, -338, 'barreira', 5, 0), (622.4, -338.4, 'barreira', 174, 1), (622, -384, 'caminhao', 172, 2), (640, -419, 'viatura', 70, 0), (700, -421.6, 'onibus', 88, 0), (742, -418.4, 'caminhao', 95, 0), (770, -421, 'sucata', 60, 0), (799, -446, 'caminhao', 3, 2), (801.4, -476, 'viatura', 190, 0), (617, -440, 'van', 170, 0), (780, -416, 'cone', 0, 0), (623, -462, 'cone', 0, 1), (618, -352, 'caixa-cmc', 0, 0), (622, -398, 'papeis', 0, 1), (690, -418, 'papeis', 0, 0), (720, -423, 'mala', 0, 1), (798, -430, 'galoes', 0, 0)): o(i, x, z, r, 1, v)
    # ── capim, eucalipto e pedra em volta ──
    for _ in range(54):
        x, z = R.choice([(R.uniform(394, 434), R.uniform(-430, -250)), (R.uniform(545, 610), R.uniform(-262, -236)), (R.uniform(640, 830), R.uniform(-286, -246)), (R.uniform(852, 892), R.uniform(-600, -330)), (R.uniform(400, 528), R.uniform(-640, -440)), (R.uniform(640, 780), R.uniform(-660, -600)), (R.uniform(690, 780), R.uniform(-580, -520)), (R.uniform(560, 600), R.uniform(-500, -450))])
        C.obj('arvore', x, z, R.randrange(360), R.choice([0.8, 0.9, 1, 1.1]), R.randrange(2), 2)
    C.postes += [[['n-quar-curva', 'n-quar-centro', 'n-quar-norte'], -6.4, 40], [['n-quar-centro', 'n-quar-leste'], 6.4, 40]]
    C.chao += [[760, -360, 15, 15, 0, 5], [668, -409, 32, 5.6, 0, 5], [660, -430.4, 15, 3, 0, 5], [603, -380, 5, 21, 0, 5], [604.4, -560, 5.4, 14, 0, 5], [812, -540, 4.6, 8, 0, 5], [503.4, -277, 5, 7, 19.6, 2], [560, -580, 7, 8, 0, 2]]
    # ── Portão da Serra, no caminho do pasto (rumo norte, x = -340 em z = -380) ──
    gx, gz, ga = -340, -380, 0
    o('batente-serra', gx, gz, 0); o('guarita-militar', gx - 7.4, gz + 4.4, 0); o('sacos-areia', gx - 5, gz + 7, 0); o('caixa-cmc', gx - 9, gz + 3, 30); o('torre-luz', gx + 8.4, gz + 4, 200); o('placa-quarentena', gx + 7.6, gz + 12, -14); o('cone', gx - 2.4, gz + 8, 0); o('cone', gx + 2.6, gz + 7.4, 0, 1, 1); o('viatura', gx + 5.6, gz + 21, 24)
    tela((gx + 10.3, gz), (gx + 34, gz), (gx + 66, gz + 6)); tela((gx - 10.3, gz), (gx - 34, gz), (gx - 66, gz + 6))
    for i in range(5): o('rochedo', gx + 72 + i * 11.5, gz + 6 + (i % 2) * 3, 170 + i * 9, 1.1, i % 2); o('rochedo', gx - 72 - i * 11.5, gz + 6 + (i % 2) * 3, 190 - i * 9, 1.1, (i + 1) % 2)
    return C

def serra():
    """A Serra do Corisco (capítulo 6): a torre, a vila dos mineiros, o pátio da mina, o tubo, a captação, a casa de força
    e o que ficou na crista. O relevo destes lugares é de 13-serra.js; a barragem e a galeria, de 89-represa.js."""
    C = Cidade('serra', 906); o = C.obj; R = C.r
    # ── a torre de rádio, no alto do morro ──
    C.predio('loja', -395, -526, 1, 8, '', pid='torre-de-radio', fixo=True); C.reservar('torre', -397, -538, 6, 6)
    o('torre-radio', -397, -538, 0); o('radio-parabolica', -388, -536.6, 160); o('gerador-morto', -403.4, -529, 90, 1, 1); o('tambores', -403.4, -524.6, 20); o('caixa-dagua', -401.6, -518.8, 0); o('varal', -390, -516, 90); o('vasilhas-viradas', -386.6, -529.4, 90, 1, 0)
    o('picape', -380.6, -526.6, 20, 1, 0); o('banco-praca', -387, -523.2, 90); o('placa-cmc', -347.5, -470, 60, 1, 0)
    C.cercas += [['tela', [-379, -537, -388, -543, -404, -543, -408, -534, -408, -520, -403, -513, -394, -512]]]
    # ── a vila dos mineiros: três casas de cada lado da ladeira que desce para a mina ──
    ux, uz = -0.7809, -0.6247; nx, nz = 0.6247, -0.7809; g = 38.66         # (nx, nz) aponta morro acima, a nordeste
    def na(t, d): return round(-520 + ux * t + nx * d, 2), round(-560 + uz * t + nz * d, 2)
    def ao(oid, t, d, r=0, var=0, esc=1): x, z = na(t, d); return o(oid, x, z, r - g, esc, var)
    for i, (t, d, cor) in enumerate(((24, 12.4, 3), (46, 13, 1), (68, 12.6, 4), (30, -12.6, 5), (52, -13, 2), (74, -12.4, 0))):
        x, z = na(t, d); C.predio('casa-terrea', x, z, 2 if d > 0 else 0, cor, '', -g, pid='mineiro-%d' % (i + 1), fixo=True)
    for (t, d, i, r, v) in ((12, 6.4, 'mural-avisos', 0, 0), (9, -7, 'placa-cmc', 0, 0), (35, 15, 'caixa-dagua', 0, 0), (35.4, 8.6, 'varal', 90, 0), (57, 9, 'capacetes', 0, 0), (57.4, 10.6, 'bacias', 0, 0), (41, -9.4, 'varal', 90, 0), (63, -8.6, 'banco-praca', 180, 0), (15.6, 8.4, 'vasilhas-viradas', 10, 1), (37.6, -7.4, 'vasilhas-viradas', 180, 2),
        (63.6, -11, 'carrinho', 60, 0), (85, 9.4, 'madeirame', 10, 0), (86, -9, 'monte-de-rejeito', 20, 0), (18, -9.6, 'pneus', 0, 0), (62, 0.8, 'mala', 40, 1), (44, -0.6, 'roupas', 0, 0), (28, 1.6, 'brinquedo', 70, 1), (50.6, 2.0, 'baldes', 0, 1), (79, -5.8, 'orelhao', 180, 0)): ao(i, t, d, r, v)
    ao('sucata', 38, -1.8, 78); ao('picape', 82.6, 6.6, 92)
    # ── o pátio da mina: o galpão a oeste, o paiol enterrado a leste, os trilhos no meio ──
    C.predio('galpao-metal', -638, -645, 1, 2, '', pid='mina-do-corisco', fixo=True); C.predio('paiol', -601, -644, 3, 0, '', pid='paiol-da-mina', fixo=True); C.reservar('talude', -598, -644, 18, 20); C.reservar('trilhos', -620, -648, 5, 18)
    o('vagoneta', -620.35, -643.6, 0, 1, 0); o('vagoneta', -620.35, -647.8, 0, 1, 1); o('vagoneta', -614.0, -650.6, 40, 1, 2); o('madeirame', -611.4, -653.4, 86); o('monte-de-rejeito', -625.6, -627.4, 200, 1.1, 1); o('capacetes', -626.8, -653.6, 0, 1, 1); o('caminhao', -611.6, -636.0, 128, 1, 2); o('torre-luz', -626.6, -634.6, 140); o('tambores', -628, -650.8, 0)
    o('tubos-novos', -628.4, -638.4, 8, 1, 0); o('engradado-bomba', -627.6, -642.4, 90, 1, 2); o('caixa-cmc', -626, -657 + 5.4, 20); o('papeis', -617.8, -652.0, 40, 1, 1); o('galoes', -623.6, -651.8, 0, 1, 1); o('mala', -615.8, -642.6, 200, 1, 2)
    # ── o tubo novo: da boca da mina à ombreira, no lado de fora da estrada, com um vão onde se atravessa ──
    def tubo(*pts):
        C.cercas.append(['tubo', [round(c, 1) for p in pts for c in p]])
        (ax, az), (bx, bz) = pts[1], pts[0]; o('tubo-que-desce', bx, bz, math.degrees(math.atan2(-(bz - az), bx - ax)))
        (ax, az), (bx, bz) = pts[-2], pts[-1]; o('tubo-que-desce', bx, bz, math.degrees(math.atan2(-(bz - az), bx - ax)))
    def lado(a, b, d, vaos):
        (ax, az), (bx, bz) = P[a], P[b]; L = math.hypot(bx - ax, bz - az); vx, vz = (bx - ax) / L, (bz - az) / L
        for (t0, t1) in vaos: t1 = t1 if t1 > 0 else L + t1; tubo(*[(ax + vx * t - vz * d, az + vz * t + vx * d) for t in (t0, t1)])
    lado('n-mina', 'n-mineiros', -5.6, ((25, 43), (47, 63), (67, 86), (91, -4))); lado('n-mineiros', 'n-bifurcacao', -5.4, ((8, 70), (78, 140), (148, -10)))
    lado('n-bifurcacao', 'n-crista', 5.4, ((14, 84), (92, 150), (158, -8))); lado('n-crista', 'n-represa-oeste', 5.4, ((8, 60), (68, 92), (118, 170), (178, -8)))
    o('placa-cmc', -230.5, -652, 300, 1, 0); o('tubos-novos', -231, -628, 70, 1, 1); o('engradado-bomba', -329, -471, 40, 1, 1)
    # ── a captação, na beira do reservatório ──
    C.predio('galpao-metal', -275, -885, 1, 7, '', pid='captacao', fixo=True); o('tubos-novos', -258, -892.4, 88, 1, 0); o('tambores', -263.4, -895.2, 0); o('sedan', -254, -879.6, 74); o('torre-luz', -262.6, -873.4, 60); o('placa-militar', -249, -889, 200, 1, 5); o('caixa-cmc', -264, -877, 12); o('bacias', -262.8, -881, 0)
    # ── a casa de força, ao pé da barragem ──
    C.predio('galpao-usina', -122, -843, 2, 6, '', pid='casa-de-forca', fixo=True); o('caminhao', -111.4, -829.4, 78, 1, 1); o('tambores', -135, -832.6, 30); o('tubos-novos', -106.6, -838, 6, 1, 1); o('torre-luz', -133.6, -829.6, 160); o('bobina', -107.4, -844.6, 90); o('grade-isolamento', -126.6, -826, 12, 1, 0); o('cone', -116.4, -826.2, 0, 1, 1)
    # ── a crista: cobertura para os três minutos, no caminho entre os volantes ──
    for (x, z, i, r, v) in ((-166, -881, 'caminhao', 78, 0), (-146, -879.2, 'barreira', 4, 0), (-128, -881.8, 'viatura', 104, 0), (-110, -878.4, 'sacos-areia', 90, 0), (-108.6, -881.6, 'sacos-areia', 95, 1), (-62, -879, 'sacos-areia', 90, 1), (-52, -881.6, 'caminhao', 96, 2), (-30, -878.6, 'barreira', 176, 1), (-26.6, -881.4, 'barreira', 184, 0), (-8, -880.6, 'viatura', 70, 0), (8, -879, 'torre-luz', 270, 0), (-98, -882.2, 'caixas-de-voo', 0, 1), (-66.4, -882.4, 'caixa-cmc', 14, 0), (-140, -882.4, 'mala', 20, 1), (-42, -878.4, 'papeis', 0, 1)): o(i, x, z, r, 1, v)
    # ── pinheiro e pedra: a serra é mata ──
    for _ in range(150):
        x, z = R.choice([(R.uniform(-560, -350), R.uniform(-560, -430)), (R.uniform(-350, -200), R.uniform(-650, -470)), (R.uniform(-300, -200), R.uniform(-860, -650)), (R.uniform(-660, -540), R.uniform(-640, -560)), (R.uniform(-660, -560), R.uniform(-760, -670))])
        if (x + 392) ** 2 + (z + 528) ** 2 < 420 or (abs(x + 620) < 28 and z < -650): continue
        C.obj('arvore', x, z, R.randrange(360), R.choice([0.9, 1, 1.1, 1.2]), R.randrange(2), 2)
    for (x, z, r, e, v) in ((-629.4, -659.4, 20, 1.1, 0), (-610.6, -659.6, 340, 1.1, 1), (-596, -655.4, 320, 1.2, 0), (-644, -658.4, 10, 1.2, 1), (-152, -826, 60, 1.2, 0), (-146, -812, 40, 1.1, 1), (-86, -822, 300, 1.2, 0), (-94, -806, 30, 1, 1), (-378, -512, 0, 0.9, 2), (-406, -540, 40, 1, 2)): o('matacoes', x, z, r, e, v)
    C.postes += [[['n-bifurcacao', 'n-mineiros', 'n-mina'], 5.4, 44], [['n-bifurcacao', 'n-torre'], -4.4, 40], [['n-bifurcacao', 'n-crista', 'n-represa-oeste', 'n-captacao'], -5.6, 46]]
    C.chao += [[-619, -642, 9, 12, 0, 5], [-384, -526, 5, 7, 0, 5], [-261, -884, 5, 8, 0, 5], [-121, -829.6, 14, 4, 0, 5]]
    return C

def campo():
    """A beira da estrada e o campo (versão 0.12): a Fazenda do Pasto, o Pesqueiro, a Ponte Caída e uma parada a cada 60 m, mais
    ou menos. Os prédios entram no FIM de `campanha` e os objetos no fim da lista: nenhum id de save muda."""
    C = Cidade('campo', 907); o = C.obj
    def via(a, b, t, d, itens):
        """`t` metros depois do nó a, a caminho de b; `d` para a direita de quem segue. itens: (id, ao longo, para fora, giro, variação)."""
        (ax, az), (bx, bz) = P[a], P[b]; L = math.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / L, (bz - az) / L; g = math.degrees(math.atan2(ux, uz)); s = 1 if d > 0 else -1
        for (oid, l, f, giro, var) in itens: tt = t + l; dd = d + s * f; o(oid, ax + ux * tt - uz * dd, az + uz * tt + ux * dd, g + giro, 1, var)
    # ── a Fazenda do Pasto ──
    C.predio('casa-terrea', -424, -146, 1, 3, '', pid='fazenda-casa', fixo=True); C.predio('galpao', -446, -162, 2, 6, '', pid='fazenda-galpao', fixo=True)
    for (i, x, z, r, v) in (('porteira', -408.5, -150, 90, 1), ('poco', -412, -138, 0, 0), ('caixa-dagua', -433, -140, 0, 0), ('galinheiro', -430, -130, 200, 0), ('horta', -418, -131, 0, 0), ('varal', -416, -156, 0, 0), ('carrinho', -431, -157, 70, 0), ('cocho', -428, -178, 90, 0), ('cocho', -441, -184, 0, 0),
        ('silo', -464, -152, 0, 0), ('tambores', -434, -152.4, 20, 0), ('pneus', -459, -168, 0, 0), ('cadeira', -418.2, -143.6, 80, 0), ('palete', -458, -158, 10, 0), ('cupinzeiro', -386, -128, 0, 0), ('cupinzeiro', -389, -172, 60, 0), ('arvore', -412, -164, 40, 1), ('arvore', -440, -132, 200, 0), ('arvore', -424, -164, 100, 0),
        ('sucata', -414, -170, 30, 0), ('caixote', -432.4, -149.4, 12, 0), ('baldes', -412.6, -135.6, 0, 0), ('madeirame', -466, -166, 80, 0), ('vasilhas-viradas', -419, -141, 30, 1)): o(i, x, z, r, 1, v)
    C.cercas += [['madeira', [-444, -176, -424, -176, -424, -196, -444, -196, -444, -182]], ['arame', [-408, -146.6, -408, -120, -470, -116]], ['arame', [-408, -153.4, -408, -200, -470, -204]]]
    # ── o Pesqueiro: dois tanques, o quiosque seco e a casa de quem cuidava ──
    C.predio('casa-terrea', -166, 60, 1, 4, '', pid='pesqueiro-casa', fixo=True)
    for (i, x, z, r, v) in (('quiosque', -144, 42, 20, 0), ('mesa-bar', -138.6, 45.6, 30, 0), ('cadeira', -137.4, 46.4, 200, 0), ('mesa-bar', -149.8, 45.8, 110, 0), ('banco-concreto', -150, 33.5, 90, 0), ('banco-concreto', -158, 42.6, 0, 0), ('banco-concreto', -134.6, 30, 90, 0), ('caixa-dagua', -174, 50, 0, 0),
        ('horta', -173, 70, 90, 0), ('varal', -158, 68, 0, 0), ('picape', -156, 74, 200, 0), ('sucata', -139, 66, 100, 0), ('barraca-feira', -134, 57, 270, 0), ('caixote', -131.6, 55, 20, 0), ('placa', -160, 84, 340, 1), ('baldes', -151.4, 30.8, 0, 0), ('barril', -148.4, 40.2, 0, 0), ('galoes', -161, 54, 0, 0),
        ('arvore', -176, 36, 0, 1), ('arvore', -128, 38, 90, 0), ('arvore', -150, 18, 30, 1), ('tronco-caido', -126, 24, 40, 1)): o(i, x, z, r, 1, v)
    # ── a Ponte Caída ──
    o('ponte-caida', 203.4, 703.1, 96.1, 1, 0); o('ponte-caida', 217.4, 701.1, 96.1, 1, 1); o('ponte-caida', 233.6, 699.3, 276.1, 1, 2)
    via('n-rod-meio', 'n-ponte-caida-o', 316, 2.4, (('barreira', 0, 0, 4, 0), ('barreira', 0.6, -2.6, 0, 0), ('barreira', 0.2, 2.4, -6, 1), ('cone', -3, -4, 0, 0), ('cone', -5, 1, 0, 1), ('placa-cmc', -8, 6.4, 0, 0), ('viatura', -14, -3.6, 16, 0), ('mala', -16, 1.6, 40, 1), ('sedan', -27, 0.6, 3, 0), ('van', -40, -0.4, -4, 0), ('roupas', -33, 3, 0, 0), ('brinquedo', -21, 4.4, 50, 1)))
    # ── paradas da rodovia: do trevo até a ponte ──
    T, M, O = 'n-trevo', 'n-rod-meio', 'n-ponte-caida-o'
    via(T, M, 118, 9.4, (('ponto-onibus', 0, 0, 90, 0), ('mala', 2.4, -1, 30, 1), ('mala', -2.6, -0.6, 80, 2), ('lixeira', 4, 0, 0, 0), ('papeis', 1, -3, 0, 1), ('placa-pare', -12, 0, 180, 0)))
    via(T, M, 178, -10.5, (('cruz-estrada', 0, 0, 90, 0), ('cruz-estrada', 1.4, 0.4, 84, 1), ('carro-queimado', -8, 3.6, 140, 0), ('cupinzeiro', 12, 6, 0, 0), ('pneus', -3.4, 4.6, 0, 0)))
    via(T, M, 240, 10.4, (('barraca-feira', 0, 0, -90, 0), ('barraca-feira', 5.4, 0.8, -84, 0), ('caixote', 2.8, 1.6, 20, 0), ('caixote', -2.8, 0.6, 50, 0), ('cadeira', 1.4, 2.6, 10, 0), ('picape', -9, 2.4, 14, 0), ('placa', 12, -1.4, 180, 0), ('barril', 8.6, 1.4, 0, 0)))
    via(T, M, 312, -9.6, (('outdoor', 0, 6, -90, 0), ('arvore', -14, 9, 0, 0), ('sedan', 9, 1, 176, 0), ('galoes', 6.2, 2.6, 0, 1)))
    via(M, O, 14, 1.2, (('onibus', 0, 0, 58, 0), ('malas-fila', -7, 4.6, 80, 0), ('roupas', 4, 7, 0, 0), ('cadeira', -3, 7.4, 40, 0), ('colchao', 0.6, 9.6, 30, 0), ('lixo-ensacado', 7, 6, 0, 0)))
    via(M, O, 84, -11, (('capelinha', 0, 0, 90, 0), ('banco-praca', 3.4, -0.6, 90, 0), ('arvore', -4, 3.4, 0, 1), ('van', 12, 1, 188, 0)))
    via(M, O, 146, 12, (('lona-branca', 0, 1.6, 0, 0), ('colchao', 1.6, -1, 10, 0), ('colchao', -1.4, -1.2, 80, 0), ('cadeira', 3.4, -1.6, 200, 0), ('galoes', -3.4, 0, 0, 0), ('varal', 5, 3, 90, 0), ('sedan', -7, -1.6, 170, 0), ('vasilhas-viradas', 0.4, -3, 0, 0)))
    via(M, O, 208, -4.6, (('caminhao', 0, 0, 196, 1), ('caixote', -6, 2, 30, 0), ('caixote', -7.4, 0.4, 70, 0), ('caixote', -8, 3.4, 10, 0), ('palete', -5, 4.4, 40, 0), ('cone', 7, 1.4, 0, 0), ('cone', 8.4, -1, 0, 1)))
    # ── do outro lado da ponte, a caminho do Distrito ──
    L, D = 'n-ponte-caida-l', 'n-trevo-distrito'
    via(L, D, 24, 2.6, (('sedan', 0, 0, 184, 0), ('picape', 9, 0.4, 176, 0), ('malas-fila', 5, 5, 10, 0), ('barreira', -9, 0, 0, 0), ('barreira', -9.4, -3, 5, 1)))
    # ── Trevo a Vila ──
    via(T, 'n-vila-sul', 74, 8.6, (('capelinha', 0, 0, -90, 0), ('arvore', 4, 3, 0, 0), ('banco-praca', -3.2, 0, -90, 0))); via(T, 'n-vila-sul', 150, -7.4, (('van', 0, 0, 12, 0), ('mala', -4, 1, 30, 1), ('roupas', 3.6, 1.4, 0, 0), ('brinquedo', 5, 0, 20, 0)))
    # ── Vila a Ponte Velha, e a trilha do Pesqueiro ──
    via('n-vila-leste', 'n-ponte-velha', 34, 8.4, (('cruz-estrada', 0, 0, -90, 0), ('cupinzeiro', 7, 4, 0, 0), ('sedan', -12, 0.4, 8, 0))); via('n-vila-leste', 'n-ponte-velha', 84, -8.6, (('picape', 0, 0, 170, 0), ('caixote', 4.6, 1, 20, 0), ('sacos-areia', -6, 0, 90, 0), ('papeis', 3, -3, 0, 0)))
    via('n-vila-leste', 'n-pesqueiro', 90, 6.4, (('porteira', 0, 0, 90, 1), ('cocho', 5, 3, 0, 0), ('arvore', -5, 4, 0, 1)))
    # ── o caminho do Pasto até o Portão da Serra ──
    N, Q, S = 'n-vila-norte', 'n-pasto', 'n-portao-da-serra'
    via(N, Q, 56, -7.4, (('cruz-estrada', 0, 0, 90, 1), ('cupinzeiro', 5, 6, 0, 0))); via(N, Q, 118, 7.8, (('van', 0, 0, 6, 0), ('colchao', 4.4, 2, 40, 0), ('galoes', -3.8, 0.6, 0, 0), ('cadeira', 5.2, 0, 160, 0))); via(N, Q, 176, -8, (('outdoor', 0, 5, 90, 0), ('pneus', 6, 0, 0, 0)))
    via(Q, S, 64, 7.4, (('sucata', 0, 0, 20, 0), ('mala', 3.4, 1.4, 0, 2), ('roupas', 5, 0, 0, 0))); via(Q, S, 128, -7.8, (('caminhao', 0, 0, 4, 2), ('caixa-cmc', 6, 0.6, 20, 0), ('caixa-cmc', 7.4, 1.8, 60, 0), ('placa-cmc', -8, 0, 0, 0))); via(Q, S, 186, 7.6, (('placa-quarentena', 0, 0, 180, 0), ('cone', 3, -2, 0, 0), ('barreira', 5, 0, 0, 1)))
    # ── o caminho do gás (capítulo 4): da ligação até a cidade ──
    via('n-dist-norte', 'n-ligacao', 62, 1.6, (('onibus', 0, 0, 24, 0), ('lixo-ensacado', 6, 4, 0, 0), ('malas-fila', -6, 5, 90, 0))); via('n-ligacao', 'n-cid-sul', 58, 7.8, (('ambulancia', 0, 0, 170, 0), ('barraca-feira', 9, 1, -90, 0), ('caixote', 6, 2, 0, 0), ('papeis', 3, -2, 0, 0)))
    return C

def quintais(casas):
    """O que dá vida a uma casa por fora: terra pisada da porta à rua e, nos fundos, horta, varal, balde. `casas` é a lista
    [arquétipo, x, z, rumo, cor] do mapa. Devolve (objetos, batidos); os objetos entram no fim da lista."""
    R = random.Random(912); obs, bat = [], []
    KIT = [[('horta', 0, 3.4, 0), ('baldes', -2.6, 1.2, 0)], [('varal', 0, 3, 90), ('cadeira', 3, 0.8, 0)], [('galinheiro', 1.5, 4, 180), ('carrinho', -3, 1.6, 0)], [('tambores', 3, 1, 0), ('pneus', -2.4, 2.4, 0)], [('horta', -1.5, 3.6, 90), ('varal', 3.4, 3, 0), ('galoes', 2.4, 0.8, 0)], [('caixa-dagua', -3.4, 3.4, 0), ('baldes', 0.6, 1, 0)]]
    for n, c in enumerate(casas):
        arq, x, z, rumo = c[:4]; fx, fz = [(0, -1), (1, 0), (0, 1), (-1, 0)][rumo]; lx, lz = -fz, fx
        bat.append([round(x + fx * 7, 1), round(z + fz * 7, 1), 3.4 if fx == 0 else 6.5, 6.5 if fx == 0 else 3.4])
        if arq not in ('casa-terrea', 'sobrado'): continue
        for (oid, l, d, g) in KIT[n % 6]:
            d0 = 5.6 + d; obs.append([oid, round(x - fx * d0 + lx * l, 2), round(z - fz * d0 + lz * l, 2), (g + rumo * 90 + R.randrange(-14, 15)) % 360, 1, 0])
    return obs, bat

def tudo():
    a, ma = santa_aurora(); b, mb = distrito(); ma.update(mb); c5 = quarentena(); c6 = serra(); c7 = campo()
    for c in (a, b):                                       # metade das cores 0 a 5 vira caiação de cidade (12 a 17)
        for l, i in [(p, 5) for p in c.predios] + [(q, 6) for q in c.cascas]:
            x, z = (l[2], l[3]) if i == 5 else (l[0], l[1])
            if l[i] < 6 and int(x * 3 + z * 5) % 2: l[i] += 12
    return a, b, c5, c6, c7, ma
