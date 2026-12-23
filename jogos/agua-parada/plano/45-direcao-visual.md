# Água Parada · Direção visual

O dono do projeto pediu gráficos muito melhores que os do primeiro protótipo. Este documento diz qual é o alvo. Vale para toda etapa, não só para o acabamento.

## O alvo em uma frase
Low-poly **bem iluminado e com clima**: fim de tarde úmido num vale abandonado, sol baixo e quente, sombra fria, névoa ao longe, mato tomando conta de tudo. Quem olha uma captura tem de sentir o lugar.

## Luz e cor
| Item | Valor de partida |
|---|---|
| Sol | baixo (cerca de 28° do horizonte), vindo de sudoeste, quente `#ffd9a0`, forte. É a mesma direção em luz, céu, névoa e sombra: `Palco.direcaoSol` |
| Céu (hemisfério) | azul acinzentado `#9fb4c8` em cima, terra `#4a4632` embaixo, fraco: a sombra tem cor, nunca é preta |
| Tom | `ACESFilmicToneMapping` ou `NeutralToneMapping`, exposição ajustada na captura |
| Névoa | cor de `#b9b8a4` contra o sol a `#8fa0a6` do lado oposto; começa a 25% da distância |
| Paleta | verdes secos `#6f7348` `#8a8450`, terra `#7a6247`, asfalto `#4b4c4e`, concreto `#8d8a80`, ferrugem `#8a4b2c`, reboco `#b3a68c`, madeira velha `#6b5236`. Nada saturado, menos o que importa ao jogador (item, porta, perigo) |

## O que faz a cena parecer cheia
- **Chão** com detalhe em duas escalas: manchas grandes de terra e grama seca e textura fina de perto. Nunca borrado aos pés do jogador.
- **Capim e arbustos** instanciados em volta do jogador, balançando com o vento.
- **Contato com o chão:** tudo tem a base escurecida (oclusão pintada no vértice) ou disco de sombra. Nada parece flutuar.
- **Oclusão pintada** nos cantos de paredes, sob beirais, embaixo de carros, nas juntas.
- **Desgaste:** manchas de umidade na base das paredes, ferrugem, telhas de tons diferentes, tábuas faltando.
- **Silhueta:** objeto se reconhece pela sombra. Menos caixas puras, mais chanfros e ângulos.

## Níveis de qualidade
Todo efeito caro tem chave em `QUALIDADES` (`30-palco.js`), para cortar sem mexer no resto. Estes tetos são **estimativa até a medição no aparelho** e substituem os do plano mestre §6.

| | alta | media | baixa |
|---|---|---|---|
| Chamadas de desenho | 60 | 48 | 36 |
| Triângulos na tela | 80 mil | 55 mil | 38 mil |
| Sombra do sol em tempo real | opcional (`sombra`), só perto do jogador | não | não |
| Capim | cheio | metade | pouco |
| Suavização de bordas | sim | sim | não |

A qualidade automática não liga a sombra em tempo real sozinha: é escolha do jogador na qualidade alta.

## Como conferir
`node ../jogos/agua-parada/fonte/testes/fotos.mjs --capturas <pasta>` tira as fotos padrão (sempre dos mesmos pontos) e mostra o custo de cada uma. Toda tarefa visual compara o antes e o depois.
