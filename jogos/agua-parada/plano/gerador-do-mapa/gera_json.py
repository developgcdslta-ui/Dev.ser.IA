"""Escreve fonte/ativos/dados/mapa.json a partir de dados.py e da montagem abaixo.

    python3 gera_json.py ../../fonte/ativos/dados/mapa.json

O grafo de estradas, as zonas, o rio e os pontos de interesse vêm de dados.py (a mesma fonte das
tabelas de 20-mapa.md). O que só existe aqui: como cada prédio fica assentado (MONTAGEM), as casas
da Vila (CASAS), os objetos fixos (OBJETOS), as cercas (CERCAS) e as linhas de postes (POSTES).
Confere sozinho: prédio não pisa em estrada, em outro prédio nem em terreno de base.
"""
import json, math, re, sys
from dados import *
import cidades

TIPO = {'rodovia': 0, 'rua': 1, 'terra': 2, 'ruina': 3}
ACOSTAMENTO = {0: 1.75, 1: 0.8, 2: 1.0, 3: 0}
NUMERO = {'ermo': 0, 'rodovia': 1, 'vila': 2, 'cidade': 3, 'industrial': 4, 'quarentena': 5, 'serra': 6}

# Largura x profundidade (m) de cada arquétipo que o jogo já monta (46-construcoes.js).
MEDIDA = {'casa-terrea': (10, 8), 'sobrado': (8, 10), 'loja': (8, 12), 'mercadinho': (16, 12),
          'posto': (16, 18), 'oficina': (12, 10), 'galpao': (20, 16), 'igreja': (16, 12.8)}
MEDIDA.update(cidades.MEDIDA)
SANTA_AURORA, DISTRITO, QUARENTENA, SERRA, CAMPO, MARCOS = cidades.tudo()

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
 'igreja-da-vila': dict(rumo=1),  # a porta fica na empena, virada para a praça (norte)
}

MONTAGEM.update(MARCOS)

# Casas da Vila do Entroncamento: arquétipo, x, z, rumo, cor (0 a 5)
CASAS = [
 ('casa-terrea', -602, 246, 2, 0), ('casa-terrea', -582, 246, 2, 3), ('loja', -562, 244, 2, 1), ('casa-terrea', -543, 246, 2, 4),
 ('casa-terrea', -498, 246, 2, 2), ('casa-terrea', -478, 246, 2, 5),
 ('casa-terrea', -606, 274, 0, 4), ('casa-terrea', -588, 274, 0, 1), ('sobrado', -570, 275, 0, 2), ('casa-terrea', -552, 274, 0, 0),
 ('casa-terrea', -530, 274, 0, 5), ('loja', -510, 276, 0, 3), ('casa-terrea', -490, 274, 0, 1),
 ('casa-terrea', -434, 196, 1, 3), ('sobrado', -434, 176, 1, 0), ('casa-terrea', -434, 154, 1, 2),
 ('casa-terrea', -406, 198, 3, 5), ('casa-terrea', -406, 178, 3, 1), ('casa-terrea', -406, 156, 3, 4),
]

def vans(objetos):
    """Uma van em cada quatro é a de carga da CMC (variação 1). O lugar não muda: dele sai o nome de cada uma no save."""
    n = 0
    for o in objetos:
        if o[0] == 'van':
            n += 1
            if n % 4 == 0 and len(o) > 5: o[5] = 1
    return objetos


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

# Objetos fixos: id, x, z, rumo em graus (0 = frente para o sul, 90 = leste), escala, variação e, se for
# 1, o sétimo campo diz que o objeto chegou depois da cheia (não leva lama nem marca d'água).
# 'caminhao', 'barreira', 'guard-rail'... podem não existir em Malhas: 45-cenario.js tem o substituto.
OBJETOS = [
 # o comboio, na mão direita de quem vai para leste; o último tombou atravessado, atrás do jogador
 ('caminhao-tombado', -771.5, na_pista(-771.5, 1.6), 62, 1, 0),
 ('caminhao', -747.5, na_pista(-747.5, 3.9), 97, 1, 2), # 2 = o da frente, com a porta do motorista aberta
 ('caminhao', -735, na_pista(-735, 3.4), 92, 1, 1),
 ('caminhao', -722.5, na_pista(-722.5, 3.7), 86, 1, 0),
 ('sedan', -712, na_pista(-712, 2.2), 118, 1, 0),
 ('caixote', -766, na_pista(-766, -1.6), 20, 1, 0), ('caixote', -767.4, na_pista(-767.4, -3.2), 65, 1, 0), ('caixote', -764.6, na_pista(-764.6, 4.9), 40, 0.8, 0),
 ('barril', -768.9, na_pista(-768.9, -4.6), 0, 1, 1), ('barril', -764.2, na_pista(-764.2, 6.3), 0, 1, 0),
 ('barreira', -704, na_pista(-704, -3.6), 78, 1, 0), ('barreira', -703.2, na_pista(-703.2, -0.6), 95, 1, 0), ('barreira', -704, na_pista(-704, 5), 110, 1, 0),
 ('sucata', -690, na_pista(-690, -4), 74, 1, 0),
 # o que as famílias largaram ao correr: malas (uma por pessoa), roupa, papel, água; e a carga da mineradora
 ('mala', -764.2, na_pista(-764.2, 1.2), 25, 1, 1), ('mala', -761.5, na_pista(-761.5, -3.4), 140, 1, 2), ('mala', -756.8, na_pista(-756.8, 3.1), 80, 1, 0), ('mala', -742.3, na_pista(-742.3, -1.2), 200, 1, 3), ('mala', -729.6, na_pista(-729.6, 0.6), 310, 1, 1), ('mala', -716.2, na_pista(-716.2, -2.0), 15, 1, 0),
 ('roupas', -760.6, na_pista(-760.6, -2.6), 0, 1, 0), ('roupas', -743.4, na_pista(-743.4, -0.4), 70, 1, 1), ('papeis', -758.8, na_pista(-758.8, 0.2), 0, 1, 0), ('papeis', -745.2, na_pista(-745.2, 0.6), 130, 1, 0), ('papeis', -718.6, na_pista(-718.6, -0.6), 40, 1, 0),
 ('brinquedo', -755.2, na_pista(-755.2, -1.6), 60, 1, 1), ('brinquedo', -728.2, na_pista(-728.2, -3.6), 200, 1, 0), ('galoes', -753.6, na_pista(-753.6, 5.9), 30, 1, 1), ('galoes', -738.9, na_pista(-738.9, -5.6), 0, 1, 0),
 ('caixa-cmc', -741.2, na_pista(-741.2, 5.6), 12, 1, 0), ('caixa-cmc', -740.4, na_pista(-740.4, 6.5), 50, 1, 0), ('caixa-cmc', -727.4, na_pista(-727.4, 6.2), 100, 1, 1), ('colchao', -749.6, na_pista(-749.6, -5.2), 20, 1, 0), ('cadeira', -751.2, na_pista(-751.2, -4.2), 200, 1, 1),
 ('cone', -706.4, na_pista(-706.4, -4.6), 0, 1, 0), ('cone', -706.8, na_pista(-706.8, 1.4), 40, 1, 1), ('cone', -706.2, na_pista(-706.2, 5.8), 0, 1, 0), ('fita', -704.4, na_pista(-704.4, 2.3), 92, 1, 0),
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
 ('picape', -684.5, 528, 200, 1, 0), ('varal', -707.5, 512.5, 90, 1, 0), ('carrinho', -693, 515, 130, 1, 0), ('cocho', -716, 556, 0, 1, 0), ('cocho', -834, 556, 90, 1, 0),
 # entre a rodovia e o sítio
 ('cupinzeiro', -744, 662, 0, 1, 1), ('cupinzeiro', -712, 646, 90, 1.2, 0), ('cupinzeiro', -660, 640, 30, 1, 1), ('cupinzeiro', -640, 588, 200, 1.1, 0), ('cupinzeiro', -768, 610, 60, 1, 0), ('mala', -731.5, 653.5, 60, 1, 1), ('bicicleta', -701, 634, 70, 1, 0), ('papeis', -716, 641, 0, 1, 0),
 ('caixote', -871.6, 566, 5, 1, 0), ('barril', -872, 563, 0, 1, 0), ('barril', -872.3, 562.2, 0, 1, 1), ('sucata', -845, 572, 140, 1, 0),
 # posto e borracharia
 ('sucata', -545, 683, 330, 1, 0), ('sedan', -561.5, 681, 282, 1, 0), ('barril', -547.6, 694, 0, 1, 0), ('barril', -547, 694.8, 0, 1, 1),
 ('sucata', -470, 630, 20, 1, 0), ('sedan', -487, 649, 250, 1, 0), ('sucata', -470.5, 646, 200, 1, 0), ('barril', -472.8, 639.5, 0, 1, 0), ('pneus', -474, 643.6, 0, 1, 0), ('pneus', -487.4, 642.4, 0, 1, 1),
 # Vila
 ('caixa-dagua', -560, 130, 0, 2, 0), ('sucata', -540, 257.5, 80, 1, 0), ('sedan', -455, 262.4, 95, 1, 0), ('sucata', -418, 214, 10, 1, 0),
 # praça: coreto, bancos, árvores, orelhão e o ponto de onde saiu o comboio da Vila
 ('coreto', -446, 280, 180, 1, 0), ('banco-praca', -453.5, 274.5, 200, 1, 0), ('banco-praca', -439, 274, 160, 1, 0), ('banco-praca', -437.6, 285.6, 290, 1, 0), ('banco-praca', -461.5, 283, 80, 1, 0), ('banco-praca', -466, 272.4, 180, 1, 0),
 ('arvore', -459, 271.5, 40, 0.8, 0), ('arvore', -433.2, 272.4, 200, 0.75, 1), ('arvore', -434.6, 288.2, 100, 0.85, 0), ('arvore', -472.5, 287, 300, 0.8, 1), ('arvore', -455.6, 287.6, 10, 0.75, 0),
 ('orelhao', -429.8, 279, 90, 1, 0), ('orelhao', -429.8, 280.3, 90, 1, 0), ('ponto-onibus', -444, 266.6, 180, 1, 0), ('lixeira', -440.6, 267.4, 180, 1, 0), ('lixeira', -469.4, 273.4, 20, 1, 1),
 ('mala', -445.6, 265.4, 30, 1, 0, 1), ('mala', -446.6, 265.1, 100, 1, 1, 1), ('mala', -441.8, 265.2, 200, 1, 2, 1), ('roupas', -441.4, 264.6, 0, 1, 0, 1), ('papeis', -449.8, 269.6, 0, 1, 0), ('caixa-cmc', -450.6, 276.4, 20, 1, 0), ('caixa-cmc', -449.8, 277.2, 65, 1, 1), ('galoes', -441.6, 277.2, 0, 1, 0), ('cone', -427.6, 266.4, 0, 1, 0), ('barreira', -425, 252.6, 40, 1, 1),
 ('lixeira', -406.4, 252.4, 180, 1, 1), ('colchao', -478.4, 266.4, 100, 1, 0), ('cadeira', -500.4, 255.2, 200, 1, 1), ('pneus', -536, 264.6, 0, 1, 1), ('carrinho', -556.4, 255, 240, 1, 0), ('mala', -548.2, 255.4, 100, 1, 1), ('galoes', -574.6, 265.4, 0, 1, 1), ('fita', -423.6, 243, 80, 1, 1), ('barreira', -424, 240, 100, 1, 0),
 ('placa-vila', -478, 446, 0, 1, 0), ('placa-vila', -628, 266.8, 270, 1, 0), ('placa-vila', -206, 246.6, 90, 1, 0),
 ('sucata', -496, 552, 170, 1, 0),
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
 # muro do adro da igreja
 ('muro', [-486, 292, -486, 312, -456, 312, -456, 294]),
 # defensa metálica na curva do trevo
 ('guard-rail', [-532, 671.5, -514, 669.2, -496, 671.2]),
]
# Cenas da história (capítulos 1 a 3). Vão sempre no FIM das listas: o sorteio de cada cerca sai da ordem dela.
def na_ponte(s, w): # s = metros ao longo da Ponte Velha (cresce para a cidade), w = para a direita de quem vai
    return round(-60 + 0.9615 * s + 0.2747 * w, 2), round(200 - 0.2747 * s + 0.9615 * w, 2)
PONTE = 105.95 # rumo de quem atravessa para a cidade
def ponte(id, s, w, giro=0, v=0): x, z = na_ponte(s, w); return (id, x, z, round((PONTE + giro) % 360, 2), 1, v, 1)
HISTORIA = [
 ('tampa-poco', -710, 530, 20, 1, 0), ('bone-na-cerca', -695.68, 536, 25, 1, 0, 1),
 # ponto de embarque 3: o H a cal, a biruta e a fila que ficou
 ('h-de-cal', -360, 330, 4, 1, 0, 1), ('biruta', -334, 338, 0, 1, 0), ('malas-fila', -379.5, 312.3, 2, 1, 0, 1), ('malas-fila', -375.6, 312.4, 358, 1, 1, 1), ('malas-fila', -371.7, 312.2, 3, 1, 2, 1), ('colchonetes', -347.5, 312.4, 2, 1, 0, 1), ('colchonetes', -342.6, 312.5, 357, 1, 0, 1),
 # o posto militar da Ponte Velha
 ponte('batente-portao', -19, 0), ponte('concertina', -19, 6.5), ponte('concertina', -19, 9.2), ponte('concertina', -19, -6.5), ponte('concertina', -19, -9.2),
 ponte('guarita-militar', -16.6, -6.6, -180), ponte('sacos-areia', -21.6, 4.9, 180), ponte('sacos-areia', -21.8, -4.9, 176, 1), ponte('caixa-cmc', -16.4, 5.6, 20), ponte('cone', -25.5, 2.9, 0), ponte('cone', -25.8, -2.7, 40, 1),
] + [ponte('parapeito', s, w, 0 if w > 0 else 180, 1 if (s, w) in ((-4, -4.7), (8, 4.7)) else 0) for w in (-4.7, 4.7) for s in range(-12, 13, 4)] + [
 ('banco-de-onibus', 145.2, 157.5, 200, 1, 0),
]
# Túnel do Mirante (capítulo 4). A pista vai por x = 480; o portão fecha a boca sul em z = -144,9 e a boca norte sai em z = -220.
# A fila de carros deixa um corredor de 4 m por x = 476,4 a 481,6 até o portão; o fundo do túnel e a barreira ficam para o capítulo 5.
def carro(x, z, r, porta, id='sedan'): return [(id, x, z, r, 1, 0)] + ([('portas-do-sedan', x, z, r, 1, porta, 1)] if porta is not None else [])
TUNEL = carro(482.95, -132.6, 181, 0) + carro(482.8, -125.8, 178, None, 'van') + carro(483.0, -118.6, 183, 1) + carro(474.9, -129.4, 176, 2) + carro(474.6, -121.6, 184, None, 'picape') + carro(475.0, -113.6, 171, 0) + carro(486.6, -128.6, 152, None, 'sucata') + [
 ('garrafas-em-fila', 484.45, -137.2, 90, 1, 0, 1), ('garrafas-em-fila', 484.45, -128.4, 90, 1, 1, 1), ('garrafas-em-fila', 475.55, -137.6, 270, 1, 1, 1), ('garrafas-em-fila', 475.55, -134.7, 270, 1, 0, 1),
 ('malas-fila', 473.6, -140.2, 265, 1, 0, 1), ('malas-fila', 486.2, -140.6, 95, 1, 1, 1), ('malas-fila', 486.1, -136.2, 92, 1, 2, 1), ('mala', 477.0, -131.0, 40, 1, 1), ('mala', 481.5, -121.9, 110, 1, 0), ('colchonetes', 472.6, -135.6, 268, 1, 0, 1),
 ('roupas', 480.9, -129.3, 30, 1, 0), ('papeis', 478.2, -138.6, 0, 1, 0), ('papeis', 481.8, -141.3, 70, 1, 1), ('brinquedo', 476.2, -139.8, 50, 1, 1), ('galoes', 487.6, -138.4, 20, 1, 0), ('carrinho-mercado', 473.9, -126.2, 30, 1, 1),
 ('sacos-areia', 471.6, -142.0, 200, 1, 1), ('cone', 477.3, -142.6, 0, 1, 0), ('cone', 482.9, -142.4, 0, 1, 1), ('grade-isolamento', 488.6, -142.2, 15, 1, 0), ('grade-isolamento', 490.6, -140.9, 48, 1, 1),
 # a pedra dos dois lados da boca e pela encosta
 ('rochedo', 501.5, -147.2, 4, 1.15, 0), ('rochedo', 509.5, -149.6, 350, 1.0, 1), ('rochedo', 458.6, -147.4, 356, 1.2, 0), ('rochedo', 450.6, -149.2, 12, 1.05, 1), ('rochedo', 494.0, -153.4, 20, 0.8, 1), ('rochedo', 465.2, -153.8, 340, 0.85, 1),
 ('rochedo', 498.2, -142.6, 30, 1, 2), ('rochedo', 460.4, -141.8, 200, 1.1, 2), ('rochedo', 522.0, -150.6, 10, 1.1, 0), ('rochedo', 436.0, -151.4, 352, 1.15, 0), ('rochedo', 536.5, -158.0, 340, 1.0, 1), ('rochedo', 420.0, -160.2, 15, 1.1, 1),
 ('rochedo', 396.0, -152.8, 5, 1.2, 0), ('rochedo', 566.0, -152.2, 355, 1.2, 0), ('rochedo', 352.0, -156.0, 8, 1.15, 0), ('rochedo', 300.0, -153.0, 350, 1.2, 0), ('rochedo', 246.0, -155.4, 10, 1.1, 0), ('rochedo', 604.0, -156.6, 12, 1.1, 0),
 ('rochedo', 501.0, -216.4, 184, 1.1, 0), ('rochedo', 459.4, -216.2, 176, 1.15, 0), ('rochedo', 449.6, -214.0, 200, 1.0, 1), ('rochedo', 512.0, -213.2, 170, 1.0, 1), ('rochedo', 463.0, -223.0, 60, 1, 2),
 # a ponta oeste, até a beira do rio: passa gente, não passa carro
 ('rochedo', -48.5, -178.6, 10, 1.3, 2), ('rochedo', -56.0, -181.5, 80, 1.1, 2), ('rochedo', -63.5, -178.0, 200, 1.35, 2), ('rochedo', -71.0, -181.8, 320, 1.15, 2), ('rochedo', -78.5, -178.8, 140, 1.3, 2),
 # dentro da galeria, encostados na parede
 ('sucata', 482.9, -171.5, 186, 1, 0), ('mala', 477.0, -161.2, 80, 1, 2), ('galoes', 483.6, -190.3, 0, 1, 1), ('cone', 477.0, -201.5, 0, 1, 1), ('roupas', 478.2, -187.0, 0, 1, 1), ('papeis', 480.6, -176.0, 40, 1, 1),
 # a barreira da quarentena, a 25 m da boca norte
 ('cancela-quarentena', 480, -244.0, 0, 1, 0), ('placa-quarentena', 487.2, -241.4, 350, 1, 0), ('barreira', 477.4, -247.6, 4, 1, 0), ('barreira', 479.6, -247.8, 356, 1, 0), ('barreira', 482.6, -251.2, 6, 1, 0), ('barreira', 484.8, -251.0, 172, 1, 1),
 ('sacos-areia', 473.6, -243.4, 170, 1, 0), ('sacos-areia', 486.8, -246.2, 185, 1, 1), ('guarita-militar', 473.0, -249.0, 0, 1, 0), ('torre-luz', 489.6, -248.2, 200, 1, 0), ('gerador-morto', 491.8, -251.4, 80, 1, 0),
 ('concertina', 468.6, -244.6, 0, 1, 0), ('concertina', 465.9, -244.6, 0, 1, 0), ('concertina', 491.9, -244.4, 0, 1, 0), ('concertina', 494.6, -244.4, 0, 1, 0),
 ('caixa-cmc', 475.6, -254.2, 15, 1, 0), ('cone', 477.0, -241.2, 0, 1, 0), ('cone', 482.4, -240.8, 0, 1, 1), ('cone', 484.0, -242.0, 0, 1, 0), ('grade-isolamento', 470.6, -246.6, 90, 1, 0),
]
CERCAS_DO_TUNEL = [('tela', [470.2, -244.6, 452, -244.6, 440, -240]), ('tela', [490.4, -244.4, 508, -244.4, 520, -240])]
# O perímetro da CMC: a crista do Morro do Mirante e o pé da Serra. Sem ele os portões do capítulo 4 e do 5 se contornavam a pé.
# A oeste e a leste a cerca acaba no rio, que ninguém atravessa fora da ponte (47-agua `correnteza`).
PERIMETRO = [
 ('tela', [c for x in range(-92, 477, 71) for c in (x, round(-187 + 3 * math.sin(x * 0.03), 1))] + [474, -186]),
 ('tela', [474, -186, 486, -186]),
 ('tela', [486, -186] + [c for x in range(556, 1021, 66) for c in (x, round(-187 + 3 * math.sin(x * 0.03), 1))] + [1021, -186]),
 ('tela', [-1021, -381] + [c for x in range(-956, -430, 62) for c in (x, round(-381 + 4 * math.sin(x * 0.021), 1))] + [-406, -380]),
 ('tela', [-274, -380, -212, -383, -150, -379, -100, -381, -52, -380]),
]
CERCAS_DA_HISTORIA = [
 ('tela', [-386, 310.6, -364, 310.6]), ('tela', [-356, 310.6, -334, 310.6]),
] + [('tela', [c for p in ((-19, l * 5.2), (-19, l * 21), (-7, l * 24)) for c in na_ponte(*p)]) for l in (-1, 1)]
# Linhas de postes: nós por onde passa, afastamento do eixo (m, + = direita de quem segue), distância entre postes.
POSTES = [
 (['n-borda-oeste', 'n-comboio', 'n-acesso-sitio', 'n-trevo', 'n-rod-meio', 'n-ponte-caida-o'], -11, 46),
 (['n-trevo', 'n-vila-sul', 'n-vila-campo'], 8, 44),
 (['n-vila-oeste', 'n-vila-praca', 'n-vila-leste'], 5.6, 38),
 (['n-vila-praca', 'n-vila-norte'], 5.6, 38),
]

# O que se pinta (ou se aplaina) no chão: x, z, meia largura, meio comprimento, giro em graus, tipo.
# Tipo 0 = calçada de concreto, 1 = patamar (o relevo fica plano ali), 2 = trilha pisada, 3 = borracha de freada.
def riscos(pontos, meia, tipo, bitola=0):
    l = []
    if tipo == 2: # a mancha de terra é redonda: trilha comprida vira uma fila delas
        fino = [pontos[0]]
        for (x0, z0), (x1, z1) in zip(pontos, pontos[1:]):
            n = max(1, round(math.hypot(x1 - x0, z1 - z0) / 3.4)); fino += [(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) for i in range(1, n + 1)]
        pontos = fino
    for lado in ((-bitola, bitola) if bitola else (0,)):
        for (x0, z0), (x1, z1) in zip(pontos, pontos[1:]):
            c = math.hypot(x1 - x0, z1 - z0); nx, nz = (z1 - z0) / c * lado, -(x1 - x0) / c * lado
            l.append((round((x0 + x1) / 2 + nx, 2), round((z0 + z1) / 2 + nz, 2), meia, round(c / 2 + (0.12 if tipo == 3 else 1.3), 2), round(math.degrees(math.atan2(x1 - x0, z1 - z0)), 1), tipo))
    return l
def freada(x0, lados, passo=4.5): return riscos([(x0 + i * passo, na_pista(x0 + i * passo, d)) for i, d in enumerate(lados)], 0.15, 3, 0.95)
CHAO = [
 (-454, 279, 27, 12.4, 0, 1), (-454, 279, 25.6, 11, 0, 0), (-470, 300, 9, 10.4, 0, 1),
] + riscos([(-759, 687), (-741, 662), (-716, 641), (-688, 624)], 1.5, 2) + riscos([(-700, 508), (-706, 492), (-724, 478)], 1.3, 2) + riscos([(-470, 291), (-470, 288)], 1.6, 2) \
  + freada(-799, [3.6, 3.4, 2.4, 0.8, -0.4, 0.2, 1.4]) + freada(-762, [3.2, 3.9, 3.8]) + freada(-748.5, [3.2, 3.6, 3.4], 3) + freada(-728, [-1.8, -2.8, -3.0, -2.2, 0.4], 4) + freada(-604, [-0.5, -1.2, -2.6], 4)
CHAO_DA_HISTORIA = riscos([(-360, 306), (-360, 313), (-360.5, 324)], 1.5, 2) # o caminho pisado até o H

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

# Capitulo 4: o labirinto aberto do ferro-velho, o barraco do Tiao e a doca do armazem. Sempre no fim da lista.
HISTORIA_DO_DISTRITO = [
    ('barraco-tiao', 772, 852, 180, 1, 0), ('suporte-cilindros', 759.0, 851, -90, 1, 0),
    ('muro-sucata', 771.3, 822.2, 4, 1, 0), ('muro-sucata', 786.4, 822, -5, 1, 1), ('muro-sucata', 763.7, 835.2, -4, 1, 1), ('muro-sucata', 778.8, 834.8, 6, 1, 0),
    ('muro-sucata', 767.4, 828.4, 88, 1, 0), ('muro-sucata', 786.6, 828.6, 93, 1, 1),
    ('pilha-carros', 766.6, 843.6, 84, 1, 1), ('pilha-carros', 777.6, 843.4, 96, 1, 0), ('muro-sucata', 782.4, 843.8, 3, 1, 1), ('pilha-carros', 786.8, 850.5, 8, 1, 1),
    ('tubos-novos', 465.2, 597.5, 8, 1, 0), ('tubos-novos', 468.0, 604.6, -4, 1, 1), ('engradado-bomba', 471.2, 588.2, 96, 1, 1),
]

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
        predios=SANTA_AURORA.predios + DISTRITO.predios, cascas=SANTA_AURORA.cascas + DISTRITO.cascas,
        objetos=vans([list(o) for o in OBJETOS] + SANTA_AURORA.objetos + DISTRITO.objetos + [list(o) for o in HISTORIA] + [list(o) for o in HISTORIA_DO_DISTRITO + TUNEL] + QUARENTENA.objetos + SERRA.objetos + CAMPO.objetos + cidades.quintais(CASAS)[0]), cercas=[list(c) for c in CERCAS] + SANTA_AURORA.cercas + DISTRITO.cercas + [list(c) for c in CERCAS_DA_HISTORIA + CERCAS_DO_TUNEL] + QUARENTENA.cercas + SERRA.cercas + [list(c) for c in PERIMETRO] + CAMPO.cercas,
        batido=cidades.BATIDO + cidades.quintais(CASAS)[1], campanha=QUARENTENA.predios + SERRA.predios + CAMPO.predios,   # depois das cascas: a ordem dos prédios das cidades não muda (dela saem mobília e cor)
        postes=[list(p) for p in POSTES] + SANTA_AURORA.postes + DISTRITO.postes + QUARENTENA.postes + SERRA.postes, chao=[list(c) for c in CHAO] + SANTA_AURORA.chao + DISTRITO.chao + [list(c) for c in CHAO_DA_HISTORIA] + QUARENTENA.chao + SERRA.chao)
    assert all(a in idx and b in idx for a, b, _, _ in TRECHOS)
    txt = json.dumps(mapa, ensure_ascii=False, separators=(',', ':'))
    open(sys.argv[1], 'w', encoding='utf-8').write(txt + '\n')
    print('ok', len(txt), 'bytes', len(NOS), 'nos', len(TRECHOS), 'trechos', len(predios), 'predios', len(OBJETOS), 'objetos')

if __name__ == '__main__': main()
