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
          'mercadinho': (16, 12), 'posto': (16, 18), 'oficina': (12, 10), 'galpao': (20, 16)}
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

def tudo():
    a, ma = santa_aurora(); b, mb = distrito(); ma.update(mb)
    for c in (a, b):                                       # metade das cores 0 a 5 vira caiação de cidade (12 a 17)
        for l, i in [(p, 5) for p in c.predios] + [(q, 6) for q in c.cascas]:
            x, z = (l[2], l[3]) if i == 5 else (l[0], l[1])
            if l[i] < 6 and int(x * 3 + z * 5) % 2: l[i] += 12
    return a, b, ma
