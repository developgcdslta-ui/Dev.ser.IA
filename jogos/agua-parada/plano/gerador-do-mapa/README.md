# Gerador das tabelas do mapa

As tabelas de `../20-mapa.md` (nós, trechos, tempos de travessia, pontos de interesse) saem destes arquivos, com conferência automática de coordenadas, zonas e travessias do rio.

- `dados.py`: os dados (zonas, rio, nós, trechos, pontos de interesse, veículos) e a função `conferir()`.
- `modelo.md`: o texto do documento, com os marcadores que o gerador preenche.
- `gera.py`: confere e escreve o documento.

Para mudar o mapa: edite `dados.py` (ou o texto em `modelo.md`), rode `python3 gera.py ../20-mapa.md` dentro desta pasta. Na etapa 3, `dados.py` é também a fonte para gerar `fonte/ativos/dados/mapa.json`.

## `gera_json.py`: o mapa que o jogo lê

`python3 gera_json.py ../../fonte/ativos/dados/mapa.json` escreve o arquivo que entra no cartucho: nós e
trechos da malha de estradas, pontos de interesse, casas da Vila, objetos, cercas e postes. O jogo o lê em
`fonte/src/44-estradas.js`. Mudou uma posição? Mude no gerador e rode de novo; não edite o JSON à mão. O
script recusa prédio em cima de estrada, de outro prédio ou de objeto.

Diferenças da montagem para o plano: o posto do trevo fica em (-559, 691), girado 12,3° para acompanhar a
pista; o sedã da ponta do comboio fica em (-712, 699).

`chao` é a lista do que se pinta ou se aplaina no chão (`CHAO`): `[x, z, meia largura, meio comprimento,
giro em graus, tipo]`, com tipo 0 = calçada, 1 = patamar plano, 2 = trilha, 3 = borracha de freada. O sétimo
campo de um objeto, quando é 1, diz que ele chegou depois da cheia da Vila e não leva lama.
