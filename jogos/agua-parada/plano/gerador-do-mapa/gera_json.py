"""Escreve fonte/ativos/dados/mapa.json a partir de dados.py e da montagem abaixo.

    python3 gera_json.py ../../fonte/ativos/dados/mapa.json

O grafo de estradas, as zonas, o rio e os pontos de interesse vêm de dados.py (a mesma fonte das
tabelas de 20-mapa.md). O que só existe aqui: como cada prédio fica assentado (MONTAGEM), as casas
da Vila (CASAS), os objetos fixos (OBJETOS), as cercas (CERCAS) e as linhas de postes (POSTES).
Confere sozinho: prédio não pisa em estrada, em outro prédio nem em terreno de base.
"""
import json, math, re, sys
from dados import *

TIPO = {'rodovia': 0, 'rua': 1, 'terra': 2, 'ruina': 3}
ACOSTAMENTO = {0: 1.75, 1: 0.8, 2: 1.0, 3: 0}
NUMERO = {'ermo': 0, 'rodovia': 1, 'vila': 2, 'cidade': 3, 'industrial': 4, 'quarentena': 5, 'serra': 6}

# Largura x profundidade (m) de cada arquétipo que o jogo já monta (46-construcoes.js).
MEDIDA = {'casa-terrea': (10, 8), 'sobrado': (8, 10), 'loja': (8, 12), 'mercadinho': (16, 12),
          'posto': (16, 18), 'oficina': (12, 10), 'galpao': (20, 16)}

# id do ponto: rumo da frente (0 norte, 1 leste, 2 sul, 3 oeste), e, quando preciso, a posição
# assentada e o giro fino em graus (o posto acompanha a rodovia, que ali não é paralela à grade).
MONTAGEM = {
 'casa-do-sitio': dict(rumo=2),
 'celeiro-velho': dict(rumo=2),
 'posto-do-trevo': dict(rumo=0, x=-559, z=691, giro=12.3),
 'borracharia-do-trevo': dict(rumo=2),
 'mercadinho-da-vila': dict(rumo=2),
 'farmacia-da-vila': dict(rumo=2),
 'posto-policial': dict(rumo=2),
 'oficina-do-entroncamento': dict(rumo=2),
}

# Casas da Vila do Entroncamento: arquétipo, x, z, rumo, cor (0 a 5)
CASAS = [
 ('casa-terrea', -602, 246, 2, 0), ('casa-terrea', -582, 246, 2, 3), ('loja', -562, 244, 2, 1), ('casa-terrea', -543, 246, 2, 4),
 ('casa-terrea', -498, 246, 2, 2), ('casa-terrea', -478, 246, 2, 5),
 ('casa-terrea', -606, 274, 0, 4), ('casa-terrea', -588, 274, 0, 1), ('sobrado', -570, 275, 0, 2), ('casa-terrea', -552, 274, 0, 0),
 ('casa-terrea', -530, 274, 0, 5), ('loja', -510, 276, 0, 3), ('casa-terrea', -490, 274, 0, 1),
 ('casa-terrea', -434, 196, 1, 3), ('sobrado', -434, 176, 1, 0), ('casa-terrea', -434, 154, 1, 2),
 ('casa-terrea', -406, 198, 3, 5), ('casa-terrea', -406, 178, 3, 1), ('casa-terrea', -406, 156, 3, 4),
]

def reta(a, b, x):
    (ax, az), (bx, bz) = P[a], P[b]
    return az + (bz - az) * (x - ax) / (bx - ax)
def pista(x):
    "z do eixo da rodovia em x (trecho oeste)"
    if x < -760: return reta('n-borda-oeste', 'n-comboio', x)
    if x < -676: return reta('n-comboio', 'n-acesso-sitio', x)
    if x < -520: return reta('n-acesso-sitio', 'n-trevo', x)
    return reta('n-trevo', 'n-rod-meio', x)
def na_pista(x, lado): return round(pista(x) + lado, 1)

# Objetos fixos: id, x, z, rumo em graus (0 = frente para o sul, 90 = leste), escala, variação.
# 'caminhao', 'barreira', 'guard-rail'... podem não existir em Malhas: 45-cenario.js tem o substituto.
OBJETOS = [
 # o comboio, na mão direita de quem vai para leste; o último tombou atravessado, atrás do jogador
 ('caminhao-tombado', -771.5, na_pista(-771.5, 1.6), 62, 1, 0),
 ('caminhao', -747.5, na_pista(-747.5, 3.9), 97, 1, 0),
 ('caminhao', -735, na_pista(-735, 3.4), 92, 1, 1),
 ('caminhao', -722.5, na_pista(-722.5, 3.7), 86, 1, 0),
 ('sedan', -712, na_pista(-712, 2.2), 118, 1, 0),
 ('caixote', -766, na_pista(-766, -1.6), 20, 1, 0), ('caixote', -767.4, na_pista(-767.4, -3.2), 65, 1, 0), ('caixote', -764.6, na_pista(-764.6, 4.9), 40, 0.8, 0),
 ('barril', -768.9, na_pista(-768.9, -4.6), 0, 1, 1), ('barril', -764.2, na_pista(-764.2, 6.3), 0, 1, 0),
 ('barreira', -704, na_pista(-704, -3.6), 78, 1, 0), ('barreira', -703.2, na_pista(-703.2, -0.6), 95, 1, 0), ('barreira', -704, na_pista(-704, 5), 110, 1, 0),
 ('sucata', -690, na_pista(-690, -4), 74, 1, 0),
 # carcaças pela rodovia
 ('sucata', -640, na_pista(-640, 6.6), 300, 1, 0), ('sucata', -598, na_pista(-598, -2.6), 250, 1, 0), ('picape', -455, na_pista(-455, 7.4), 100, 1, 0),
 ('sucata', -380, na_pista(-380, -3.1), 262, 1, 0), ('sucata', -300, na_pista(-300, 2.9), 70, 1, 0), ('sucata', -830, na_pista(-830, -5.4), 282, 1, 0),
 ('sucata', -905, na_pista(-905, 3), 95, 1, 0),
 # barreira oeste
 ('barreira', -996, 714.5, 90, 1, 0), ('barreira', -996, 718, 90, 1, 0), ('barreira', -996, 721.5, 90, 1, 0), ('barreira', -996, 725, 90, 1, 0),
 ('sedan', -986, 714, 30, 1, 0), ('sedan', -985, 722, 160, 1, 0),
 # ponte caída: fecha a pista antes do vão
 ('barreira', 176, 699.5, 90, 1, 0), ('barreira', 176, 703, 90, 1, 0), ('barreira', 176, 706.5, 90, 1, 0), ('sucata', 166, 706, 60, 1, 0),
 # placas
 ('placa', -684, na_pista(-684, -10.5), 270, 1, 0), ('placa', -575, na_pista(-575, 10.5), 90, 1, 0), ('placa', -790, na_pista(-790, 10.5), 270, 1, 0), ('placa', -508, 648, 0, 1, 0),
 # sítio: caixa-d'água, poço, lenha, tambor
 ('caixa-dagua', -688, 512, 0, 1, 0), ('poco', -710, 530, 0, 1, 0), ('barril', -694, 526.5, 0, 1, 1), ('caixote', -706.6, 526, 12, 1, 0), ('caixote', -707.6, 525.4, 50, 0.8, 0),
 ('picape', -684.5, 528, 200, 1, 0),
 ('caixote', -871.6, 566, 5, 1, 0), ('barril', -872, 563, 0, 1, 0), ('barril', -872.3, 562.2, 0, 1, 1), ('sucata', -845, 572, 140, 1, 0),
 # posto e borracharia
 ('sucata', -545, 683, 330, 1, 0), ('sedan', -561.5, 681, 282, 1, 0), ('barril', -547.6, 694, 0, 1, 0), ('barril', -547, 694.8, 0, 1, 1),
 ('sucata', -470, 630, 20, 1, 0), ('sedan', -487, 649, 250, 1, 0), ('sucata', -470.5, 646, 200, 1, 0), ('barril', -472.8, 639.5, 0, 1, 0), ('pneus', -474, 643.6, 0, 1, 0), ('pneus', -487.4, 642.4, 0, 1, 1),
 # Vila
 ('caixa-dagua', -560, 130, 0, 2, 0), ('sucata', -540, 257.5, 80, 1, 0), ('sedan', -455, 262.4, 95, 1, 0), ('sucata', -418, 214, 10, 1, 0),
 ('sucata', -496, 552, 170, 1, 0), ('placa', -480, 452, 0, 1, 0),
]

# Cercas: tipo e a linha quebrada. 'arame' = mourões e fios; 'madeira' = a peça de cerca.
def ao_longo(x0, x1, afasta, passo=40):
    n = max(1, round(abs(x1 - x0) / passo)); l = []
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n; l += [round(x, 1), round(pista(x) + afasta, 1)]
    return l
CERCAS = [
 # faixa norte da rodovia, com o rombo em frente ao comboio e a porteira do sítio
 ('arame', ao_longo(-980, -771, -15)), ('arame', ao_longo(-749, -684, -15)), ('arame', ao_longo(-668, -536, -16)),
 # faixa sul, aberta no posto
 ('arame', ao_longo(-980, -590, 15)), ('arame', ao_longo(-528, -400, 16)),
 # os quatro lados do sítio (o terreno de base fica dentro)
 ('arame', [-728, 584, -728, 500, -684, 500]), ('arame', [-728, 584, -682, 584]), ('arame', [-672, 502, -678, 540]),
 # quintal da casa
 ('madeira', [-712, 536, -712, 508, -686, 508]), ('madeira', [-712, 536, -703, 536]), ('madeira', [-697, 536, -690, 536]),
 # curral do celeiro
 ('madeira', [-846, 552, -828, 552, -828, 572, -846, 572]),
 # defensa metálica na curva do trevo
 ('guard-rail', [-532, 671.5, -514, 669.2, -496, 671.2]),
]
# Linhas de postes: nós por onde passa, afastamento do eixo (m, + = direita de quem segue), distância entre postes.
POSTES = [
 (['n-borda-oeste', 'n-comboio', 'n-acesso-sitio', 'n-trevo', 'n-rod-meio', 'n-ponte-caida-o'], -11, 46),
 (['n-trevo', 'n-vila-sul', 'n-vila-campo'], 8, 44),
 (['n-vila-oeste', 'n-vila-praca', 'n-vila-leste'], 5.6, 38),
 (['n-vila-praca', 'n-vila-norte'], 5.6, 38),
]

def arquetipo(texto):
    m = re.search(r'`([a-z-]+)`', texto)
    return m.group(1) if m else None

def cantos(x, z, w, h, graus, folga=0):
    a = math.radians(graus); c, s = math.cos(a), math.sin(a); w = w / 2 + folga; h = h / 2 + folga
    return [(x + lx * c + lz * s, z - lx * s + lz * c) for lx, lz in ((-w, -h), (w, -h), (w, h), (-w, h))]

def dist_seg(px, pz, a, b):
    ax, az = a; bx, bz = b; l2 = (bx - ax) ** 2 + (bz - az) ** 2
    t = max(0, min(1, ((px - ax) * (bx - ax) + (pz - az) * (bz - az)) / l2)) if l2 else 0
    return math.hypot(px - ax - t * (bx - ax), pz - az - t * (bz - az))

def separados(q1, q2):
    for q in (q1, q2):
        for i in range(4):
            ex, ez = q[(i + 1) % 4][0] - q[i][0], q[(i + 1) % 4][1] - q[i][1]
            a = [p[0] * -ez + p[1] * ex for p in q1]; b = [p[0] * -ez + p[1] * ex for p in q2]
            if max(a) <= min(b) or max(b) <= min(a): return True
    return False

def main():
    erros = conferir()
    pois = []
    for zn, lista in POIS.items():
        for (pid, nome, x, z, arq, andares, saque, perigo, _) in lista:
            d = dict(id=pid, x=x, z=z, zona=NUMERO[zn], perigo=perigo)
            a = arquetipo(arq)
            if a: d['arq'] = a
            s = saque.replace('`', '')
            if s != '-': d['saque'] = s
            if pid in MONTAGEM: d.update(MONTAGEM[pid]); d['montar'] = 1
            pois.append(d)
    predios = [(p['id'], p['arq'], p['x'], p['z'], p['rumo'], p.get('giro', 0)) for p in pois if p.get('montar')]
    predios += [('casa-%d' % i, a, x, z, r, 0) for i, (a, x, z, r, _) in enumerate(CASAS)]
    quads = []
    for (pid, arq, x, z, rumo, giro) in predios:
        w, h = MEDIDA[arq]; g = -90 * rumo + giro
        q = cantos(x, z, w, h, g)
        borda = [(q[i][0] + (q[(i + 1) % 4][0] - q[i][0]) * k / 8, q[i][1] + (q[(i + 1) % 4][1] - q[i][1]) * k / 8) for i in range(4) for k in range(8)]
        for (a, b, t, larg) in TRECHOS:
            falta = larg / 2 + ACOSTAMENTO[TIPO[t]] + 1 - min(dist_seg(px, pz, P[a], P[b]) for px, pz in borda)
            if falta > 0: erros.append('%s pisa na estrada %s-%s (%.1f m)' % (pid, a, b, falta))
        folgado = cantos(x, z, w, h, g, 1)
        for (o, qo) in quads:
            if not separados(folgado, qo): erros.append('%s encosta em %s' % (pid, o))
        for (lid, lx, lz, lw, lh) in LOTES:
            if not separados(folgado, cantos(lx, lz, lw, lh, 0)): erros.append('%s dentro de %s' % (pid, lid))
        quads.append((pid, q))
    if erros:
        print('\n'.join('ERRO ' + e for e in erros)); sys.exit(1)
    idx = [n[0] for n in NOS]
    mapa = dict(versao=1,
        zonas=[dict(id=k, n=NUMERO[k], ret=[list(r) for r in v]) for k, v in ZONAS.items()],
        rio=[list(r) for r in RIO], agua=dict(ret=list(RESERVATORIO), nivel=146),
        nos={n[0]: [n[1], n[2]] for n in NOS},
        trechos=[[a, b, TIPO[t], w] for (a, b, t, w) in TRECHOS],
        bloqueios=[dict(id='ponte-velha', no='n-ponte-velha', capitulo=2), dict(id='tunel-do-mirante', no='n-tunel-do-mirante', capitulo=4), dict(id='portao-da-serra', no='n-portao-da-serra', capitulo=5)],
        pois=pois, casas=[list(c) for c in CASAS],
        lotes=[dict(id=l, tipo='base', ret=[x - w // 2, x + w // 2, z - h // 2, z + h // 2]) for (l, x, z, w, h) in LOTES],
        objetos=[list(o) for o in OBJETOS], cercas=[list(c) for c in CERCAS], postes=[list(p) for p in POSTES])
    assert all(a in idx and b in idx for a, b, _, _ in TRECHOS)
    txt = json.dumps(mapa, ensure_ascii=False, separators=(',', ':'))
    open(sys.argv[1], 'w', encoding='utf-8').write(txt + '\n')
    print('ok', len(txt), 'bytes', len(NOS), 'nos', len(TRECHOS), 'trechos', len(predios), 'predios', len(OBJETOS), 'objetos')

if __name__ == '__main__': main()
