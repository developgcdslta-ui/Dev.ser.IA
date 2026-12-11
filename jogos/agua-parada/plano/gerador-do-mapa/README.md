# Gerador das tabelas do mapa

As tabelas de `../20-mapa.md` (nós, trechos, tempos de travessia, pontos de interesse) saem destes arquivos, com conferência automática de coordenadas, zonas e travessias do rio.

- `dados.py`: os dados (zonas, rio, nós, trechos, pontos de interesse, veículos) e a função `conferir()`.
- `modelo.md`: o texto do documento, com os marcadores que o gerador preenche.
- `gera.py`: confere e escreve o documento.

Para mudar o mapa: edite `dados.py` (ou o texto em `modelo.md`), rode `python3 gera.py ../20-mapa.md` dentro desta pasta. Na etapa 3, `dados.py` é também a fonte para gerar `fonte/ativos/dados/mapa.json`.
