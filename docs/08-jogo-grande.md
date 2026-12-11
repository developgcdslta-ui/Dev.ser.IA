# 8. Jogo grande e detalhado num cartucho

Um jogo grande (muitas fases, história, personagens, sistemas) **cabe** num cartucho, mas dois tetos mandam no projeto desde o primeiro dia. Este guia mostra como planejar para não bater neles no meio do caminho.

## Os dois tetos
1. **6 MB de arquivo.** O app recusa baixar cartucho maior (`ConsoleLibrary.MAX_HTML_BYTES`). Não há segundo arquivo, nem download posterior, nem rede.
2. **Memória do celular.** Textura, geometria e áudio decodificados ocupam muito mais que no arquivo (uma textura de 1024 × 1024 com mipmaps ocupa ~5,3 MB na GPU, por menor que seja o WebP). Se o processo do WebView estourar, o Console fecha o cartucho com "Este cartucho ficou sem memória".

E um custo escondido: ativo embutido vai em **base64, +33%**. 6 MB de cartucho ≈ 4,5 MB de bytes reais.

## Orçamento de bytes de um jogo grande
O montador do kit (`npm run montar`) imprime essa conta a cada montagem. Um ponto de partida:

| Parte | Orçamento | Observação |
|---|---|---|
| three r186 mínimo + GLTFLoader | ~0,65 MB | Tire de `three/nomes.mjs` o que não usar |
| Código do jogo | 0,4–1,2 MB | Com `--minificar` cai ~50% (o do modelo: 71 KB → 37 KB). A fonte legível fica no repositório |
| Modelos (.glb quantizados) | 1–2 MB | Personagem 3–8 mil triângulos; reaproveite esqueleto e animações |
| Texturas (WebP) | 0,5–1 MB | Atlas e paletas; muita coisa sai melhor em cor por vértice |
| Dados (fases, diálogos, itens) | 0,1–0,5 MB | JSON compacta 4–10× com gzip, automático |
| Sons | 0–0,3 MB | Efeitos sintetizados; trechos curtos em OGG |
| Casca (HTML/CSS) | ~0,05 MB | |
| **Total** | **3–5,5 MB** | Acima de ~4,5 MB sobra pouco para as próximas versões |

O montador **compacta com gzip** cada ativo que encolhe (GLB, JSON, dados) e o jogo descompacta sem rede (`DecompressionStream`). Imagem e áudio já vêm comprimidos e vão como estão.

## O que mais come espaço, e o que fazer
| Vilão | Troque por |
|---|---|
| Música gravada (3 min de OGG a 64 kbps ≈ 1,4 MB) | Música sintetizada no código (sequenciador simples em WebAudio, como o do modelo) ou laços curtos de 10–20 s |
| Texturas grandes e únicas por objeto | Atlas de 1024, paleta de cores, cor por vértice, textura de detalhe que repete |
| Mapas desenhados à mão com tudo dentro | Dados compactos (grade, lista de peças) + gzip; ou gerado por **semente** (mundo grande em poucos KB) |
| Vozes e cenas em vídeo | Texto, retratos e cenas montadas no próprio motor |
| Um modelo por variação de inimigo | Um modelo + cores/acessórios por código + `clonarComEsqueleto` |
| Animações repetidas em cada modelo | Um esqueleto comum e um arquivo só de animações |

## Memória: carregar por partes
Os ativos do kit são **preguiçosos**: nada é decodificado até o jogo pedir.
- Carregue ao entrar na fase só o que ela usa: `Ativos.modelo('fase-2/ponte.glb')`.
- Ao sair dela, libere: `geometria.dispose()`, `material.dispose()`, `textura.dispose()` e `Ativos.descartar('fase-2/ponte.glb')`.
- Acompanhe `__modelo3d.info()` (geometrias e texturas vivas) e o medidor (Ⓨ). Se o número só sobe de fase em fase, há vazamento.
- Mostre uma tela de "carregando" entre fases: decodificar alguns MB leva fração de segundo no aparelho, mas não é instantâneo.

## Organização de um projeto grande
```
jogos/meu-jogo/
├── cartucho.html        # gerado pelo montador; é o que a Loja publica
├── capa.png
├── ficha.json
└── fonte/               # o projeto (cópia de modelo-3d/, sem node_modules)
    ├── casca.html
    ├── src/
    │   ├── 00-base.js        utilidades, textos
    │   ├── 05-ativos.js      leitura dos embutidos
    │   ├── 10-entrada.js     controle, teclado, toque
    │   ├── 20-som.js
    │   ├── 30-palco.js       renderizador e qualidade
    │   ├── 40-mundo.js …     um módulo por sistema: fases, inimigos, IA, diálogo,
    │   ├── 5x-…              inventário, missões, chefes, cenas
    │   ├── 60-saves.js
    │   ├── 70-telas.js
    │   ├── 80-jogo.js        estados e laço
    │   └── 90-inicio.js      o contrato PulsyGame
    └── ativos/
        ├── modelos/  texturas/  sons/
        └── dados/    fases, diálogos e itens em JSON
```
Monte com:
```bash
cd modelo-3d
npm run montar -- --projeto ../jogos/meu-jogo/fonte --saida ../jogos/meu-jogo/cartucho.html --minificar
```
- **Dados fora do código.** Fase, diálogo, item e tabela de equilíbrio em `ativos/dados/*.json`: o código fica menor, os dados compactam muito e a IA que te ajuda edita sem mexer na lógica.
- **Um sistema por módulo**, com funções pequenas e testáveis. O montador junta tudo num escopo só, em ordem de número.
- **ES2019.** O montador recusa sintaxe mais nova (WebView antigo daria "cartucho travou").

## Saves de um jogo grande
- Continua sendo só `localStorage`, com o teto sugerido de ~250 KB.
- Guarde **estado**, não conteúdo: índices de fase, flags de missão, inventário como `{id: quantidade}`, posição e vida. Nunca geometria nem texto.
- Versione e **migre** ao mudar o formato (veja [`04-saves.md`](04-saves.md)). Jogo grande recebe muitas atualizações; quem estava no meio não pode perder 20 horas.
- Ofereça mais de um espaço de save se fizer sentido; recorde e preferências seguem numa chave separada.

## Atualizações
Cada versão nova é **baixada inteira de novo** pela Loja (o app guarda um HTML só). Um cartucho de 5,5 MB custa 5,5 MB de dados a cada atualização: junte correções em versões maiores e mantenha o tamanho sob controle.

## O que NÃO cabe num cartucho hoje
| Quer | Situação |
|---|---|
| Mais de 6 MB | O app recusa. Corte, compacte, gere por código; ou divida em **capítulos** |
| Multijogador online, ranking global, nuvem, login | Sem rede no cartucho |
| Física ou decodificador em WebAssembly | Bloqueado pela CSP |
| Compras, moedas do app, anúncios | Proibido pelas regras de conteúdo |

**Capítulos:** um jogo maior que 6 MB pode sair como cartuchos separados (Capítulo 1, 2, 3…). Os saves são isolados por cartucho, então o progresso não passa sozinho de um para o outro. O jeito clássico é um **código de continuação**: o fim do Capítulo 1 mostra um código curto (fase, itens, escolhas) e o Capítulo 2 pede esse código ao começar.

Recursos além disso (cartucho maior, vários arquivos, rede) dependeriam de uma versão nova do app Pulsy e de uma decisão da equipe; não existem hoje. Planeje o jogo para caber nas regras acima.

## Checklist de um jogo grande
- [ ] `npm run montar` mostra o orçamento abaixo de ~4,5 MB, com folga para crescer.
- [ ] `npm run testar` passa (CSP, rede, erros, sessão, controle).
- [ ] Medidor (Ⓨ) no aparelho: 60 qps nas cenas mais pesadas, ou qualidade automática segurando.
- [ ] Jogar 20–30 min seguidos sem o aparelho esquentar demais nem a memória só subir.
- [ ] Save de uma versão antiga abre na versão nova (migração testada).
- [ ] Salvar e sair → Continuar no meio de cada fase.
