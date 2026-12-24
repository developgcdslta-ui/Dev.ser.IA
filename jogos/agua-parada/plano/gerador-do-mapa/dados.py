import math, heapq

ZONAS = {
 'rodovia':    [(-1024,-380,460,900), (-380,200,640,780)],
 'vila':       [(-620,-180,80,440)],
 'cidade':     [(60,620,-140,380)],
 'industrial': [(400,820,440,880)],
 'quarentena': [(380,900,-680,-220)],
 'serra':      [(-1024,40,-1024,-400)],
}
LETRA = {'ermo':'.','rodovia':'r','vila':'v','cidade':'c','industrial':'i','quarentena':'q','serra':'s'}

def zona(x,z):
    for k,rs in ZONAS.items():
        for (x0,x1,z0,z1) in rs:
            if x0<=x<=x1 and z0<=z<=z1: return k
    return 'ermo'

RIO = [(-80,-868,16),(-60,-700,16),(-20,-500,16),(-80,-300,20),(-110,-100,24),(-100,20,24),
       (-60,200,24),(20,420,28),(160,620,32),(216,700,36),(300,820,36),(400,1024,40)]
RESERVATORIO = (-360,200,-1024,-900)

NOS = [
 ('n-borda-oeste',-1024,720,'Borda oeste, barreira'),
 ('n-comboio',-760,700,'Início do jogo, comboio parado, com o último caminhão capotado'),
 ('n-acesso-sitio',-676,694,'Porteira do sítio'),
 ('n-sitio',-676,584,'Canto do `lote-sitio`'),
 ('n-porteira',-640,450,'Estrada de terra para a Vila'),
 ('n-trevo',-520,660,'Trevo da rodovia para a Vila'),
 ('n-rod-meio',-160,700,'Meio da rodovia'),
 ('n-ponte-caida-o',190,704,'Cabeceira oeste da ponte caída'),
 ('n-ponte-caida-l',246,698,'Cabeceira leste da ponte caída'),
 ('n-trevo-distrito',520,770,'Trevo do Distrito'),
 ('n-rod-distrito-leste',720,782,'Rodovia, saída leste do Distrito'),
 ('n-borda-leste',1024,800,'Borda leste, barreira'),
 ('n-vila-sul',-470,440,'Entrada sul da Vila'),
 ('n-vila-campo',-420,304,'Esquina da Rua do Campo'),
 ('n-campo',-340,304,'Portão do `lote-campo`'),
 ('n-vila-praca',-420,260,'Praça do Entroncamento'),
 ('n-vila-oeste',-620,260,'Saída oeste da Vila'),
 ('n-vila-leste',-200,240,'Saída leste da Vila'),
 ('n-vila-norte',-420,90,'Saída norte da Vila'),
 ('n-pesqueiro',-150,60,'Pesqueiro na beira do rio'),
 ('n-ponte-velha',-60,200,'**Ponte Velha** (bloqueio, cap. 2)'),
 ('n-cid-oeste',70,150,'Entrada oeste de Santa Aurora'),
 ('n-cid-a1',180,120,'Av. Aurora com Rua Um'),
 ('n-cid-centro',300,120,'Praça da Matriz'),
 ('n-cid-a3',480,120,'Av. Aurora com Rua do Mirante'),
 ('n-cid-leste',600,120,'Fim leste da Av. Aurora'),
 ('n-cid-b1',180,0,'Rua do Mercado com Rua Um'),
 ('n-cid-b2',300,0,'Rua do Mercado com Rua da Matriz'),
 ('n-cid-b3',480,0,'Rua do Mercado com Rua do Mirante'),
 ('n-cid-b4',600,0,'Fim leste da Rua do Mercado'),
 ('n-cid-c1',180,260,'Rua de Baixo com Rua Um'),
 ('n-cid-c2',300,260,'Rua de Baixo com Rua da Matriz'),
 ('n-cid-c3',480,260,'Rua de Baixo com Rua do Mirante'),
 ('n-cid-norte',480,-100,'Saída norte da cidade'),
 ('n-cid-sul',300,380,'Saída sul da cidade'),
 ('n-eta',96,322,'Portão da estação de tratamento'),
 ('n-tunel-do-mirante',480,-180,'**Túnel do Mirante** (bloqueio, cap. 4)'),
 ('n-quar-portao',480,-250,'Posto de controle da Quarentena'),
 ('n-quar-curva',620,-300,'Curva depois da cancela'),
 ('n-quar-centro',620,-420,'Cruzamento central da Quarentena'),
 ('n-quar-norte',620,-600,'Fundo norte da Quarentena'),
 ('n-quar-leste',800,-420,'Lado leste da Quarentena'),
 ('n-quar-paiol',800,-520,'Paiol'),
 ('n-ligacao',400,460,'Estrada do Distrito'),
 ('n-dist-norte',520,520,'Entrada norte do Distrito'),
 ('n-dist-centro',520,640,'Cruzamento central do Distrito'),
 ('n-patio-acesso',600,640,'Rua do Pátio'),
 ('n-patio',600,672,'Portão do `lote-patio`'),
 ('n-dist-leste',720,640,'Lado leste do Distrito'),
 ('n-pasto',-400,-150,'Fazenda do Pasto'),
 ('n-portao-da-serra',-340,-380,'**Portão da Serra** (bloqueio, cap. 5)'),
 ('n-bifurcacao',-340,-460,'Bifurcação da serra'),
 ('n-torre',-380,-520,'Torre de rádio'),
 ('n-mineiros',-520,-560,'Vila dos Mineiros'),
 ('n-mina',-620,-640,'Boca da mina'),
 ('n-crista',-220,-640,'Crista da serra'),
 ('n-represa-oeste',-180,-880,'Ombreira oeste da represa'),
 ('n-represa-leste',20,-880,'Ombreira leste da represa'),
 ('n-captacao',-260,-884,'Estação de captação'),
 ('n-desvio-forca',-202,-746,'Desvio da casa de força'),
 ('n-forca',-122,-828,'Pátio da casa de força'),
]
P = {n[0]:(n[1],n[2]) for n in NOS}

TRECHOS = [
 ('n-borda-oeste','n-comboio','rodovia',12),
 ('n-comboio','n-acesso-sitio','rodovia',12),
 ('n-acesso-sitio','n-trevo','rodovia',12),
 ('n-trevo','n-rod-meio','rodovia',12),
 ('n-rod-meio','n-ponte-caida-o','rodovia',12),
 ('n-ponte-caida-o','n-ponte-caida-l','ruina',12),
 ('n-ponte-caida-l','n-trevo-distrito','rodovia',12),
 ('n-trevo-distrito','n-rod-distrito-leste','rodovia',12),
 ('n-rod-distrito-leste','n-borda-leste','rodovia',12),
 ('n-acesso-sitio','n-sitio','terra',4),
 ('n-sitio','n-porteira','terra',4),
 ('n-porteira','n-vila-oeste','terra',4),
 ('n-trevo','n-vila-sul','rua',8),
 ('n-vila-sul','n-vila-campo','rua',8),
 ('n-vila-campo','n-vila-praca','rua',8),
 ('n-vila-campo','n-campo','rua',6),
 ('n-vila-oeste','n-vila-praca','rua',8),
 ('n-vila-praca','n-vila-leste','rua',8),
 ('n-vila-praca','n-vila-norte','rua',8),
 ('n-vila-leste','n-pesqueiro','terra',4),
 ('n-vila-leste','n-ponte-velha','rua',8),
 ('n-ponte-velha','n-cid-oeste','rua',8),
 ('n-cid-oeste','n-cid-a1','rua',10),
 ('n-cid-a1','n-cid-centro','rua',10),
 ('n-cid-centro','n-cid-a3','rua',10),
 ('n-cid-a3','n-cid-leste','rua',10),
 ('n-cid-b1','n-cid-b2','rua',8),
 ('n-cid-b2','n-cid-b3','rua',8),
 ('n-cid-b3','n-cid-b4','rua',8),
 ('n-cid-c1','n-cid-c2','rua',8),
 ('n-cid-c2','n-cid-c3','rua',8),
 ('n-cid-a1','n-cid-b1','rua',8),
 ('n-cid-a1','n-cid-c1','rua',8),
 ('n-cid-centro','n-cid-b2','rua',8),
 ('n-cid-centro','n-cid-c2','rua',8),
 ('n-cid-a3','n-cid-b3','rua',8),
 ('n-cid-a3','n-cid-c3','rua',8),
 ('n-cid-leste','n-cid-b4','rua',8),
 ('n-cid-b3','n-cid-norte','rua',8),
 ('n-cid-norte','n-tunel-do-mirante','rua',8),
 ('n-tunel-do-mirante','n-quar-portao','rua',8),
 ('n-quar-portao','n-quar-curva','rua',8),
 ('n-quar-curva','n-quar-centro','rua',8),
 ('n-quar-centro','n-quar-norte','rua',8),
 ('n-quar-centro','n-quar-leste','rua',8),
 ('n-quar-leste','n-quar-paiol','terra',6),
 ('n-cid-c2','n-cid-sul','rua',8),
 ('n-cid-c1','n-eta','terra',4),
 ('n-cid-sul','n-ligacao','rua',8),
 ('n-ligacao','n-dist-norte','rua',8),
 ('n-dist-norte','n-dist-centro','rua',10),
 ('n-dist-centro','n-trevo-distrito','rua',10),
 ('n-dist-centro','n-patio-acesso','rua',10),
 ('n-patio-acesso','n-patio','terra',6),
 ('n-patio-acesso','n-dist-leste','rua',10),
 ('n-dist-leste','n-rod-distrito-leste','rua',8),
 ('n-vila-norte','n-pasto','terra',6),
 ('n-pasto','n-portao-da-serra','terra',6),
 ('n-portao-da-serra','n-bifurcacao','terra',6),
 ('n-bifurcacao','n-torre','terra',4),
 ('n-bifurcacao','n-mineiros','terra',6),
 ('n-mineiros','n-mina','terra',6),
 ('n-bifurcacao','n-crista','terra',6),
 ('n-crista','n-desvio-forca','terra',6),
 ('n-desvio-forca','n-represa-oeste','terra',6),
 ('n-represa-oeste','n-represa-leste','ruina',6),   # sem pista nem aterro: a crista é da barragem (13-serra.js)
 ('n-represa-oeste','n-captacao','terra',4),
 ('n-desvio-forca','n-forca','terra',4),
]

LOTES = [('lote-sitio',-700,560,32,32),('lote-campo',-360,330,48,32),
         ('lote-estacionamento',380,40,40,40),('lote-patio',600,700,48,48)]

# id, nome, x, z, arquetipo, andares, saque, perigo, progressao
POIS = {
'rodovia': [
 ('comboio','Comboio parado',-760,700,'única (4 caminhões na pista, o último capotado)','-','`saque-veiculo`',1,'Início do jogo. Primeiro saque e primeira arma corpo a corpo'),
 ('casa-do-sitio','Casa do sítio',-700,520,'`casa-terrea`',1,'`saque-cozinha`',1,'Primeiro abrigo, ao lado do `lote-sitio`. Poço no quintal'),
 ('celeiro-velho','Celeiro velho',-860,560,'`galpao`',1,'`saque-rural`',1,'Ferramentas e madeira para as primeiras peças'),
 ('posto-do-trevo','Posto do Trevo',-560,684,'`posto`',1,'`saque-posto`',2,'Primeira bomba de combustível. Bicicleta'),
 ('borracharia-do-trevo','Borracharia do Trevo',-480,636,'`oficina`',1,'`saque-oficina`',2,'Peças de veículo. Sedã quebrado no pátio'),
 ('barreira-oeste','Barreira da rodovia',-990,720,'única (blocos e 2 viaturas)','-','`saque-policia`',2,'Limite oeste do mapa. Primeira arma de fogo possível'),
 ('ponte-caida','Ponte caída da rodovia',184,704,'única (vão quebrado)','-','`saque-veiculo`',2,'Mostra que a rodovia não cruza o rio. Vista do Distrito'),
],
'vila': [
 ('praca-do-entroncamento','Praça do Entroncamento',-420,260,'única (coreto)','-','-',1,'Centro da Vila. Ponto de referência do cap. 2'),
 ('mercadinho-da-vila','Mercadinho da Vila',-450,232,'`mercadinho`',1,'`saque-mercado`',2,'Comida e água para os primeiros dias'),
 ('farmacia-da-vila','Farmácia da Vila',-390,236,'`loja`',1,'`saque-farmacia`',2,'Primeiros remédios'),
 ('igreja-da-vila','Igreja do Entroncamento',-470,300,'`igreja`','1 + torre de 3','`saque-casa`',1,'Torre serve de mirante. Dá para ver a Ponte Velha'),
 ('posto-policial','Posto policial',-520,240,'`loja`',1,'`saque-policia`',3,'Arma de fogo e munição do começo'),
 ('oficina-do-entroncamento','Oficina do Entroncamento',-260,226,'`oficina`',1,'`saque-oficina`',2,'Moto. Bancada de ferramentas'),
 ('caixa-dagua','Caixa-d\'água da Vila',-560,130,'única (torre de 12 m)','-','`saque-ferramenta`',2,'Água limpa no começo do jogo. Marco visível'),
],
'cidade': [
 ('igreja-matriz','Igreja Matriz',290,160,'`igreja`','1 + torre de 3','`saque-casa`',3,'Torre visível desde a Ponte Velha. Praça com chafariz na frente'),
 ('hospital-santa-aurora','Hospital de Santa Aurora',220,-50,'`hospital`',2,'`saque-hospital`',4,'Remédios fortes. Candidato a objetivo do cap. 3'),
 ('delegacia','Delegacia',530,150,'`publico`',2,'`saque-policia`',4,'Armas, colete, chaves'),
 ('supermercado-aurora','Supermercado Aurora',230,300,'`mercadinho` (2 módulos lado a lado)',1,'`saque-mercado`',3,'Maior estoque de comida do mapa'),
 ('edificio-aurora','Edifício Aurora',420,160,'`predio`',4,'`saque-casa`',4,'Prédio marcado, o mais alto da cidade. Do topo se vê o Túnel do Mirante'),
 ('rodoviaria','Rodoviária',130,190,'`galpao`',1,'`saque-veiculo`',3,'Sedã. Entrada da cidade para quem vem da ponte'),
 ('posto-aurora','Posto Aurora',540,-30,'`posto`',1,'`saque-posto`',3,'Bomba de combustível da cidade'),
 ('eta-santa-aurora','Estação de tratamento de água',76,330,'`galpao`',1,'`saque-industrial`',4,'Borda oeste da cidade, a 75 m do rio. Registro geral da rede de água'),
 ('bombeiros','Quartel dos bombeiros',440,-90,'`oficina`',1,'`saque-ferramenta`',3,'Ferramentas pesadas. Fica no caminho do túnel'),
],
'industrial': [
 ('usina-de-beneficiamento','Usina de beneficiamento da CMC',680,560,'`galpao` (3 módulos) + chaminé única',1,'`saque-industrial`',4,'Chaminé é o marco do Distrito. Candidato a objetivo do cap. 4'),
 ('armazem-cmc','Armazém da CMC',470,600,'`galpao`',1,'`saque-industrial`',3,'Materiais de construção em volume'),
 ('laboratorio-cmc','Laboratório da CMC',760,700,'`publico`',2,'`saque-laboratorio`',5,'Lugar natural para documentos da CMC. Peças de filtro'),
 ('garagem-da-frota','Garagem da frota',560,800,'`oficina`',1,'`saque-oficina`',3,'Picape. Peças de veículo'),
 ('posto-do-distrito','Posto do Distrito',480,724,'`posto`',1,'`saque-posto`',3,'Bomba de combustível com mais reserva'),
 ('ferro-velho','Ferro-velho',760,830,'única (pátio de sucata) + `oficina`',1,'`saque-sucata`',3,'Metal e peças para a base'),
],
'quarentena': [
 ('posto-de-controle','Posto de controle',503,-276,'única (cancela e guarita) + `tenda-militar`',1,'`saque-militar`',4,'Entrada da Quarentena logo depois do túnel'),
 ('hospital-de-campanha','Hospital de campanha',590,-380,'`tenda-hospital` (3)',1,'`saque-hospital`',5,'Remédios raros. Muitos `inchado`'),
 ('comando','Centro de comando',660,-440,'`publico`',2,'`saque-militar`',5,'Candidato a objetivo do cap. 5'),
 ('heliponto','Heliponto',760,-360,'única (laje e tanque)','-','`saque-militar`',4,'Tanque de combustível militar. Marco: biruta e helicóptero no chão'),
 ('paiol','Paiol',822,-540,'`paiol`',1,'`saque-arsenal`',5,'Armas e munição do fim do jogo'),
 ('triagem','Galpão de triagem',590,-560,'`galpao-metal`',1,'`saque-hospital`',5,'Maior concentração de Afogados da zona'),
],
'serra': [
 ('torre-de-radio','Torre de rádio',-380,-520,'única (torre de 40 m) + `loja`',1,'`saque-eletrica`',4,'De onde Marta fala. Marco visto do mapa inteiro'),
 ('vila-dos-mineiros','Vila dos Mineiros',-520,-580,'`casa-terrea` (6)',1,'`saque-casa`',4,'Último saque comum antes da mina'),
 ('mina-do-corisco','Mina do Corisco',-620,-640,'única (boca da mina) + `galpao`',1,'`saque-industrial`',5,'Local do `final-lacre`'),
 ('captacao','Estação de captação',-260,-880,'`galpao`',1,'`saque-laboratorio`',5,'Captação de água da CMC na margem do reservatório'),
 ('casa-de-forca','Casa de força',-122,-844,'`publico`',2,'`saque-eletrica`',5,'Ao pé da represa. Acesso às comportas'),
 ('represa-do-corisco','Represa do Corisco',-80,-880,'única (barragem de 200 m)','-','`saque-eletrica`',5,'Local do `final-comportas`'),
],
'ermo': [
 ('ponte-velha','Ponte Velha',-60,200,'única (ponte de 40 m)','-','`saque-veiculo`',3,'Bloqueio. Abre no cap. 2'),
 ('tunel-do-mirante','Túnel do Mirante',480,-180,'única (túnel de 80 m)','-','`saque-veiculo`',4,'Bloqueio. Abre no cap. 4'),
 ('portao-da-serra','Portão da Serra',-340,-380,'única (portão e guarita)','-','`saque-militar`',4,'Bloqueio. Abre no cap. 5'),
 ('fazenda-do-pasto','Fazenda do Pasto',-430,-150,'`casa-terrea` + `galpao`',1,'`saque-rural`',2,'Parada no caminho da serra. Poço'),
 ('pesqueiro','Pesqueiro do rio',-160,50,'`casa-terrea`',1,'`saque-rural`',2,'Mostra o rio de perto antes da ponte. Bicicleta'),
],
}

def rio_x(z):
    for (a,b) in zip(RIO,RIO[1:]):
        if a[1]<=z<=b[1]:
            t=(z-a[1])/(b[1]-a[1]); return a[0]+t*(b[0]-a[0]), a[2]+t*(b[2]-a[2])
    return None

def seg_int(p1,p2,p3,p4):
    def cc(a,b,c): return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    d1=cc(p3,p4,p1); d2=cc(p3,p4,p2); d3=cc(p1,p2,p3); d4=cc(p1,p2,p4)
    return (d1*d2<0) and (d3*d4<0)

def conferir():
    erros=[]
    for n in NOS:
        if not(-1024<=n[1]<=1024 and -1024<=n[2]<=1024): erros.append('no fora '+n[0])
    for zn,l in POIS.items():
        for p in l:
            x,z=p[2],p[3]
            if not(-1024<=x<=1024 and -1024<=z<=1024): erros.append('poi fora '+p[0])
            if zona(x,z)!=zn: erros.append('poi %s em %s, devia %s'%(p[0],zona(x,z),zn))
            r=rio_x(z)
            if r and abs(x-r[0])<r[1]/2+16 and p[0] not in('ponte-velha','represa-do-corisco'): erros.append('poi no rio '+p[0])
            for (lid,lx,lz,w,h) in LOTES:
                if abs(x-lx)<w/2+6 and abs(z-lz)<h/2+5: erros.append('poi %s dentro de %s'%(p[0],lid))
    for (lid,lx,lz,w,h) in LOTES:
        print(lid, zona(lx,lz))
    pontes={'n-ponte-velha'}
    for (a,b,t,w) in TRECHOS:
        for (r1,r2) in zip(RIO,RIO[1:]):
            if seg_int(P[a],P[b],r1[:2],r2[:2]):
                if t!='ruina': erros.append('trecho cruza rio: %s %s'%(a,b))
        # trecho passa por lote?
        for (lid,lx,lz,w2,h) in LOTES:
            for i in range(0,101):
                tt=i/100; x=P[a][0]+tt*(P[b][0]-P[a][0]); z=P[a][1]+tt*(P[b][1]-P[a][1])
                if abs(x-lx)<w2/2+w/2 and abs(z-lz)<h/2+w/2:
                    erros.append('trecho %s-%s invade %s'%(a,b,lid)); break
    ids=[p[0] for l in POIS.values() for p in l]
    assert len(ids)==len(set(ids))
    return erros

def dist(a,b): return math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1])

def caminho(a,b):
    g={}
    for (u,v,t,w) in TRECHOS:
        if t=='ruina': continue
        d=dist(u,v); g.setdefault(u,[]).append((v,d)); g.setdefault(v,[]).append((u,d))
    D={a:0}; h=[(0,a)]
    while h:
        d,u=heapq.heappop(h)
        if u==b: return d
        if d>D.get(u,1e9): continue
        for v,w in g.get(u,[]):
            if d+w<D.get(v,1e9): D[v]=d+w; heapq.heappush(h,(d+w,v))
    return None

def mapa_ascii():
    W,H=64,32
    g=[[LETRA[zona(-1024+c*32+16,-1024+r*64+32)] for c in range(W)] for r in range(H)]
    def put(x,z,ch,forca=True):
        c=int((x+1024)//32); r=int((z+1024)//64)
        c=max(0,min(W-1,c)); r=max(0,min(H-1,r))
        if forca or g[r][c] in '.rvciqs': g[r][c]=ch
    # reservatorio
    for r in range(H):
        for c in range(W):
            x=-1024+c*32+16; z=-1024+r*64+32
            if RESERVATORIO[0]<=x<=RESERVATORIO[1] and RESERVATORIO[2]<=z<=RESERVATORIO[3]: g[r][c]='w'
    # escarpas
    x=-1024
    while x<-70: put(x,-380,'^'); x+=32
    x=-88
    while x<1024: put(x,-180,'^'); x+=32
    # rio
    for (a,b) in zip(RIO,RIO[1:]):
        n=int(math.hypot(b[0]-a[0],b[1]-a[1])/8)+1
        for i in range(n+1):
            t=i/n; put(a[0]+t*(b[0]-a[0]), min(1023,a[1]+t*(b[1]-a[1])),'~')
    CH={'rodovia':'=','rua':'-','terra':':','ruina':'x'}
    for (a,b,t,w) in TRECHOS:
        n=int(dist(a,b)/8)+1
        for i in range(n+1):
            tt=i/n; put(max(-1023,min(1023,P[a][0]+tt*(P[b][0]-P[a][0]))), P[a][1]+tt*(P[b][1]-P[a][1]), CH[t])
    for (lid,lx,lz,w,h),ch in zip(LOTES,'ABCD'): put(lx,lz,ch)
    put(-380,-520,'T'); put(-620,-640,'M'); put(-80,-880,'R')
    put(-60,200,'1'); put(480,-180,'2'); put(-340,-380,'3'); put(216,700,'X'); put(-760,700,'@')
    return '\n'.join(''.join(l) for l in g)

if __name__=='__main__':
    for e in conferir(): print('ERRO',e)
    print(mapa_ascii())
    print(len(NOS),'nos',len(TRECHOS),'trechos',sum(len(l) for l in POIS.values()),'pois')
    print('rede total m', sum(dist(a,b) for a,b,t,w in TRECHOS))
