import sys
from dados import *

def t(seg):
    seg=int(round(seg)); return '%d min %02d s'%(seg//60,seg%60) if seg>=60 else '%d s'%seg

erros=conferir()
assert not erros, erros

nos='| id | x | z | O que é |\n|---|---|---|---|\n'+'\n'.join('| `%s` | %d | %d | %s |'%n for n in NOS)
NOME={'rodovia':'rodovia','rua':'rua','terra':'terra','ruina':'ruína (intransitável)'}
tre='| De | Para | Tipo | Largura (m) | Comprimento (m) |\n|---|---|---|---|---|\n'+'\n'.join('| `%s` | `%s` | %s | %d | %d |'%(a,b,NOME[tp],w,round(dist(a,b))) for a,b,tp,w in TRECHOS)
tot={}
for a,b,tp,w in TRECHOS: tot[tp]=tot.get(tp,0)+dist(a,b)

ROTAS=[('Início → `lote-sitio`','n-comboio','n-sitio'),
('Início → Praça do Entroncamento','n-comboio','n-vila-praca'),
('Praça do Entroncamento → Ponte Velha','n-vila-praca','n-ponte-velha'),
('Ponte Velha → Praça da Matriz','n-ponte-velha','n-cid-centro'),
('Praça da Matriz → `lote-patio`','n-cid-centro','n-patio'),
('Praça da Matriz → Túnel do Mirante','n-cid-centro','n-tunel-do-mirante'),
('Túnel do Mirante → centro da Quarentena','n-tunel-do-mirante','n-quar-centro'),
('Praça do Entroncamento → Portão da Serra','n-vila-praca','n-portao-da-serra'),
('Portão da Serra → torre de rádio','n-portao-da-serra','n-torre'),
('Portão da Serra → mina','n-portao-da-serra','n-mina'),
('Portão da Serra → represa','n-portao-da-serra','n-represa-oeste'),
('Início → paiol (a maior viagem para leste)','n-comboio','n-quar-paiol'),
('Início → represa (a maior viagem para norte)','n-comboio','n-represa-oeste'),
('Borda oeste → borda leste pela Vila e pela cidade','n-borda-oeste','n-borda-leste')]
tem='| Trajeto pela estrada | Distância (m) | A pé, 4 m/s | De carro, 20 m/s |\n|---|---|---|---|\n'
for nome,a,b in ROTAS:
    d=caminho(a,b); tem+='| %s | %d | %s | %s |\n'%(nome,round(d),t(d/4),t(d/20))

def tab_poi(z):
    s='| id | Nome | `(x, z)` | Arquétipo | Andares | Saque | Perigo | Para que serve |\n|---|---|---|---|---|---|---|---|\n'
    for p in POIS[z]:
        s+='| `%s` | %s | `(%d, %d)` | %s | %s | %s | %d | %s |\n'%(p[0],p[1],p[2],p[3],p[4],p[5],p[6],p[7],p[8])
    return s
npoi=sum(len(l) for l in POIS.values())

doc=open('modelo.md',encoding='utf-8').read()
doc=doc.replace('{{MAPA}}',mapa_ascii()).replace('{{NOS}}',nos).replace('{{TRECHOS}}',tre).replace('{{TEMPOS}}',tem.rstrip())
for z in POIS: doc=doc.replace('{{POI_%s}}'%z,tab_poi(z).rstrip())
doc=doc.replace('{{NPOI}}',str(npoi)).replace('{{NNOS}}',str(len(NOS))).replace('{{NTRE}}',str(len(TRECHOS)))
doc=doc.replace('{{KM_ROD}}',('%.1f'%(tot['rodovia']/1000)).replace('.',',')).replace('{{KM_RUA}}',('%.1f'%(tot['rua']/1000)).replace('.',',')).replace('{{KM_TERRA}}',('%.1f'%(tot['terra']/1000)).replace('.',','))
for z in POIS: doc=doc.replace('{{N_%s}}'%z,str(len(POIS[z])))
assert '{{' not in doc, doc[doc.index('{{'):doc.index('{{')+40]
open(sys.argv[1],'w',encoding='utf-8').write(doc)
print('ok',len(doc),'bytes',npoi,'pois')
