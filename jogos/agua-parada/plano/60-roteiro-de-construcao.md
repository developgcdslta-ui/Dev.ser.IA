# Água Parada · Roteiro de construção

O que fazer, em que ordem, o que roda em paralelo e quando cada coisa está pronta. Decisões de jogo: [`00-plano-mestre.md`](00-plano-mestre.md). Contratos de código: [`50-arquitetura.md`](50-arquitetura.md).

## Como uma sessão de trabalho funciona
1. **O integrador** (quem conduz a sessão) lê o estado em "Situação" no fim deste arquivo e escolhe a próxima **onda**.
2. Cada tarefa da onda vai para um agente com: os arquivos de que ele é dono, as funções que entrega (da arquitetura), os documentos de `plano/` que detalham o assunto e o critério de pronto.
3. Tarefas da mesma onda têm **arquivos diferentes**, então rodam ao mesmo tempo. Módulo que dá trabalho visual (malhas, telas) é desenvolvido numa cópia de rascunho e só entra em `fonte/src/` quando monta sem erro.
4. O integrador junta: liga o que precisar em `casca.html`, `80-jogo.js` e `99-inicio.js`, roda montar + validar + testar, olha as capturas e mede `__aguaParada.info()`.
5. Fecha a onda: atualiza "Situação", faz commit e push.

Tamanho de uma tarefa: o que um agente termina e testa em 20 a 40 minutos. Maior que isso, divide.

### Critério de pronto de qualquer tarefa
- `node --check` no arquivo, montar, validar e testar passando.
- Conferências novas no `fonte/testes/testar.mjs` para o que a tarefa entrega.
- Capturas em tela cheia (828 × 411) mostrando o resultado.
- Chamadas de desenho e triângulos medidos e dentro do orçamento do plano mestre.
- Joga-se inteiro só com os botões de toque do jogo, em tela cheia. O teclado funciona no navegador.
- Nada alocado por quadro; nenhum erro no console do navegador.

## Etapa 1 · Protótipo técnico
Objetivo: andar pelo mapa em 1ª e 3ª pessoa, a 60 qps, com os controles de toque próprios.

| Onda | Tarefa | Arquivos do dono | Depende de |
|---|---|---|---|
| 1A | Base, mundo por pedaços, jogador, entrada por ações, save pelos sistemas | `00-base`, `10-entrada`, `12-toque`, `30-palco`, `40-mundo`, `42-pedacos`, `48-colisao`, `50-jogador`, `60-saves`, `70-telas`, `80-jogo`, `99-inicio`, `casca.html`, `testes/testar.mjs` | — |
| 1A | Fábrica de malhas e galeria | `32-malhas`, `testes/galeria-malhas.js` | — |
| 1B | Trocar as caixas do jogador e as árvores provisórias pelas de `Malhas`; personagem em partes instanciadas com `Malhas.pose` | `50-jogador`, `42-pedacos` | 1A |
| 1B | Som ambiente do vale (vento, passos por tipo de chão) | `20-som` | 1A |
| 1C | **Medição no aparelho**: instalar o cartucho num Galaxy S10 (ou o aparelho de referência), andar 10 min, anotar qps, chamadas e temperatura | — (é do dono do projeto) | 1B |

Pronto quando: os critérios gerais passam e a medição no aparelho segura 60 qps na qualidade automática. **Se não segurar, o orçamento do plano mestre é revisto antes da etapa 2.**

## Etapa 2 · Combate
Objetivo: dá para morrer e dá para limpar uma rua.

| Onda | Tarefa | Arquivos do dono | Depende de |
|---|---|---|---|
| 2A | Tabelas de armas, Afogados e itens básicos em JSON + leitor | `02-dados`, `ativos/dados/armas.json`, `afogados.json`, `itens.json` | etapa 1 |
| 2A | Afogados: reserva de 40 instâncias em 6 chamadas, estados, percepção por visão e som, surgimento por zona (só `andarilho`) | `62-afogados` | etapa 1 |
| 2A | Armas: corpo a corpo e pistola, raio contra a colisão, recarga, evento `barulho`, deck nativo | `56-armas` | etapa 1 |
| 2A | Vida, fôlego, dano, morte e retorno | `52-sobrevivencia` | etapa 1 |
| 2B | HUD: barras, munição, mira, indicador de barulho, avisos | `72-hud`, trecho do HUD em `casca.html` (integrador) | 2A |
| 2B | Botões de toque de combate (atirar, mirar, recarregar, trocar) e ações no Console | `10-entrada`, `12-toque` | 2A |
| 2B | Sons: tiro, golpe, gemido, alerta | `20-som` | 2A |

Pronto quando: um teste automático surge 10 Afogados, o jogador abate todos com a pistola e morre se ficar parado.

## Etapa 3 · Mundo
Objetivo: uma ida e volta de saque completa na Vila.

| Onda | Tarefa | Arquivos do dono | Depende de |
|---|---|---|---|
| 3A | `mapa.json` (zonas, nós, trechos, pontos de interesse, lotes) a partir de `20-mapa.md` | `ativos/dados/mapa.json` | etapa 2 |
| 3A | Estradas: faixas de asfalto por pedaço, terreno aplainado sob elas, `naEstrada` | `44-estradas`, ajuste em `40-mundo` (combinar) | etapa 2 |
| 3A | Inventário: itens, peso, atalhos, contêineres | `54-inventario` | etapa 2 |
| 3B | Construções: arquétipos de prédio em peças, fundidos por pedaço, portas que abrem, colisão das paredes, interior só nos pedaços próximos | `46-construcoes` | 3A |
| 3B | Saque determinístico por semente, com bitset de abertos | `68-saque`, `ativos/dados/saque.json` | 3A |
| 3B | Mochila: abas de itens e mapa | `74-mochila` | 3A |
| 3C | Montar a Vila do Entroncamento inteira e a zona rural; câmera em 3ª pessoa que não atravessa parede | `46-construcoes`, `50-jogador` | 3B |

Pronto quando: entra-se numa casa, abre-se um armário, pega-se comida, o item aparece na mochila, e o save guarda tudo.

## Etapa 4 · Veículos
| Onda | Tarefa | Arquivos do dono | Depende de |
|---|---|---|---|
| 4A | Direção arcade sobre a altura do terreno, entrar e sair, câmera do veículo (bicicleta e sedã) | `64-veiculos`, `ativos/dados/veiculos.json` | etapa 3 |
| 4A | Conjunto de toque do veículo e ações no Console (`leftControl: 'wheel'` enquanto dirige, se o Console aceitar trocar em tempo real; senão, manche) | `12-toque`, `10-entrada` | etapa 3 |
| 4B | Moto e picape, combustível, bombas, dano, atropelar, porta-malas, barulho do motor | `64-veiculos`, `20-som` | 4A |
| 4B | Veículos no mapa e no save; pedaços carregando à frente em alta velocidade | `64-veiculos`, `42-pedacos` | 4A |

Pronto quando: atravessa-se da rodovia à Vila dirigindo sem o mundo "aparecer" na frente do carro.

## Etapa 5 · Construção e sobrevivência
| Onda | Tarefa | Arquivos do dono | Depende de |
|---|---|---|---|
| 5A | Modo construção nos terrenos: fantasma da peça, encaixe na grade, girar, colocar, remover com confirmação | `66-base`, `ativos/dados/pecas.json` | etapa 3 |
| 5A | Relógio do dia e chuva básica (eventos `tempo` e `chuva`), porque dormir, coletor de chuva e fogueira dependem deles | `53-clima` | etapa 3 |
| 5A | Fome, sede, água suja e limpa, dormir | `52-sobrevivencia` | etapa 3 |
| 5A | Fabricação e bancadas | `59-fabricacao`, `ativos/dados/receitas.json` | etapa 3 |
| 5B | Estruturas funcionais (baú, cama, coletor de chuva, purificador, gerador, armadilha) | `66-base` | 5A |
| 5B | Aba de fabricar na mochila; conjunto de toque da construção | `74-mochila`, `12-toque` | 5A |
| 5B | Save compacto das bases (até 400 peças por terreno em ~4 KB) | `66-base`, `60-saves` | 5A |

Pronto quando: constrói-se um abrigo fechado com baú, cama e água limpa, sai-se do jogo e ele volta igual.

## Etapa 6 · Mapa completo
| Onda | Tarefa | Arquivos do dono | Depende de |
|---|---|---|---|
| 6A | Luz, céu e neblina de dia, noite, chuva e tempestade (o relógio e os eventos já vêm da 5A) | `53-clima` | etapa 5 |
| 6A | Os outros 4 tipos de Afogado e as hordas | `62-afogados` | etapa 5 |
| 6A | As outras 9 armas e os arremessáveis | `56-armas` | etapa 5 |
| 6B | Santa Aurora, Distrito Industrial (um agente por região, cada um no seu trecho de dados) | `ativos/dados/mapa.json` por região, `46-construcoes` (um dono por onda) | 6A |
| 6C | Quarentena e Serra (mina, torre, represa); bloqueios | idem | 6B |
| 6C | Ataque à base em noite de chuva | `66-base`, `62-afogados` | 6A |

Pronto quando: todo o mapa é visitável a 60 qps no aparelho e o cartucho continua abaixo de 2,5 MB.

## Etapa 7 · História e acabamento
| Onda | Tarefa | Arquivos do dono | Depende de |
|---|---|---|---|
| 7A | Capítulos, objetivos e bloqueios | `78-historia`, `ativos/dados/historia.json` | etapa 6 |
| 7A | Bilhetes, transmissões de rádio, aba de diário | `78-historia`, `74-mochila`, `20-som` | etapa 6 |
| 7B | Os 2 finais, tela de fim, estatísticas | `78-historia`, `70-telas` | 7A |
| 7B | Equilíbrio (uma passada com o teste jogando sozinho por capítulo), en e es | dados e `TXT` | 7A |
| 7C | Capa definitiva, ficha, checklist de `docs/06`, pull request | `capa.png`, `ficha.json` | 7B |

Pronto quando: o jogo é zerável do capítulo 1 a um dos finais, com save retomando em qualquer ponto.

## Riscos e o que fazer
| Risco | Sinal | Resposta |
|---|---|---|
| Não segura 60 qps no S10 | Medição da onda 1C | Encurtar a neblina, cair a qualidade padrão, reduzir o teto de Afogados visíveis |
| Cartucho passa de 2,5 MB | Orçamento do montador | Ligar `--minificar` (fonte legível fica no repositório); mover textos para dados com gzip |
| Geração de pedaço trava o quadro ao dirigir | Pior quadro acima de 33 ms | Fatiar mais fino; gerar o pedaço da frente antes; reduzir detalhe de construção distante |
| Save cresce demais | Acima de 60 KB | Compactar bases; limitar veículos lembrados |
| Dois agentes no mesmo arquivo | Conflito na junção | A tabela de donos da onda manda; quem precisa de outro arquivo pede a função |

## Situação
Atualize a cada onda fechada.

| Data | Onda | Estado |
|---|---|---|
| 2026-12-11 | Plano (`00` a `60`) | Escrito e enviado. Pendências e decisões em aberto em `70-pendencias.md` |
| 2026-12-11 | 1A: base, mundo por pedaços, jogador 1ª/3ª, entrada, toque, save | Pronta. 75 conferências |
| 2026-12-11 | 1A: fábrica de malhas e galeria | Pronta |
| 2026-12-11 | 1B: jogador, árvores e pedras com `Malhas`; casa de demonstração no sítio | Pronta. 77 conferências. A casa ainda não tem colisão nas paredes e a porta não abre |
| 2026-12-11 | 1B: som ambiente | Não começada |
| — | 1C: medição no aparelho | **Falta, e é do dono do projeto.** Até aqui só há números do Chrome com GPU por software |
| 2026-12-11 | 2B (adiantada): mapa de botões definitivo, toque curto contra segurar, botões de toque a pé | Pronta para o que existe. 86 conferências. Ficaram de fora: atirar arrastando a mira, atalhos 1 a 4, canhoto, sensibilidade, trava de ponteiro do mouse. O − ainda liga e desliga o som, porque a mochila não existe |
| 2026-12-11 | 2A (adiantada): Afogados, só `andarilho` | Pronta: lote de 40 em 6 chamadas, 6 estados, visão, audição do evento `barulho`, surgimento por zona. 14 conferências em `testar-afogados.mjs`. **Eles atacam, mas ainda não há vida nem armas**: o golpe só emite `dano-jogador`. Faltam linha de visão, noite e chuva |
| 2026-12-23 | Direção visual (`45-direcao-visual.md`) | Primeira passada pronta: luz, céu, névoa com direção, chão, capim e arbustos com vento, malhas novas de tudo. Mire nas fotos de `testes/fotos.mjs` para comparar |
| 2026-12-23 | Etapa 2: dados, armas, vida, morte, HUD, sons, toque completo | Pronta. Testadas pistola, pé de cabra, escopeta e fuzil; as outras só têm números. Os 5 tipos de Afogado existem em dados e comportamento; o capacete do `blindado` ainda não aparece. Arremessáveis não |
| 2026-12-23 | 3A e 3B (parte): `mapa.json`, estradas dos 59 nós, colisão completa, 27 prédios com portas | Pronta. Zona rural e 19 casas da Vila. Faltam igreja, hospital, prédios públicos, as cidades e a ponte em ruína |
| 2026-12-23 | Só em tela cheia | Pronta: porta "Toque para jogar", volta à cabine, reserva sem tela cheia |
| 2026-12-23 | Bonecos numa chamada só | O corpo tem 10 partes e sai num desenho por lote (matrizes numa textura). Tirou 9 chamadas do jogador e 9 dos Afogados. Conta com textura de números no vertex shader (WebGL 2 garante a leitura); conferir no aparelho |
| 2026-12-23 | Crítica de gráficos, animação, armas e som, e as melhorias dela | Pronta: casas iguais de longe e de perto, interiores com luz por cômodo, marca da cheia, letreiros e cenas; 5 silhuetas de Afogado; copas de folhas; mistura entre poses, passada pela distância, quedas e reações; 10 recargas com peças móveis, mira de ferro e luneta; todos os sons refeitos. **Ninguém ouviu os sons ainda além do dono do projeto, que não opinou** |
| 2026-12-23 | Etapa 3 fechada: `54-inventario`, `68-saque`, `74-mochila`, fome e sede | Pronta: 198 recipientes de id estável, mochila de 4 abas, lista de saque, ferimentos, mochila caída na morte. Faltam a aba de mapa e os nomes de itens em en e es |
| 2026-12-23 | Água e ar (`47-agua`, `49-ar`) | Pronta: rio, represa, 5 açudes, poças, urubus, folhas. Faltam andar mais devagar na água e o modelo das pontes |
| 2026-12-23 | Vídeo | Programas compilados no carregamento (`Palco.aquecer`); estradas numa chamada só |
| 2026-12-23 | 1C: medição no Galaxy S10+ (0.3.0, issue 1) | **Feita.** 59 a 60 fps nas nove cenas e nas três qualidades, 40 Afogados com p95 de 16,8 ms, 10 min andando sem queda. Em aberto: perto de 1% de quadros soltos perdidos, sem causa achada (meça com `teste.desligar`) |
| 2026-12-23 | Porta e carga | Pronta: a porta só aparece com o vale carregado; toque recusado pede outro toque |
| 2026-12-23 | Corpo novo de Afogados e jogador | Pronta: pele contínua, trama, rasgo e lama por pixel, 4 rostos, roupas por indivíduo, peças vestidas no corpo. Faltam as mãos da 1ª pessoa (`34`) e detalhe na baixa |
| 2026-12-23 | Animações, segunda rodada | Pronta: gestos de vasculhar, usar, pegar e abrir; um jeito por tipo de Afogado; peso do corpo; água funda. Faltam item na mão, golpe por tipo e recarga em 3ª pessoa |
| 2026-12-23 | Clima (`53`, `24`) | Pronta: dia de 24 min, noite, chuva, tempestade, lanterna; muda visão, audição, velocidade e número dos Afogados. A pilha da lanterna ainda não gasta |
| 2026-12-23 | Bichos e ar (`63`, `22`, `49`) | Pronta: 6 espécies, vento no capim, papel, fumaça. Falta varal, placa e portão batendo |
| 2026-12-23 | Etapa 4: sedã, picape, moto e bicicleta (`55`, `61`, `64`, `23`) | Pronta. Faltam mangueira, guardar no porta-malas e teste de rampa e água |
| 2026-12-23 | Medição da 0.4.0 no Galaxy S10+ (issue 1) | **Feita.** 58 a 60 fps a pé, dirigindo, na chuva e à noite; porta em 6 a 8 s. Os quadros soltos são um estado do aparelho, não do jogo. **A placa de vídeo está a 78 a 90% do que resta quando quente, na alta:** o que entrar de novo na alta sai dessa folga |
| 2026-12-23 | Jogabilidade e câmera | Pronta: medida com dedo simulado e protegida por `testar-jogabilidade`. Faltam a troca de câmera sem corte no veículo e o aviso de cano encostado na quina |
| 2026-12-23 | Etapa 5: modo construção (`66`), peças (`57`), estruturas (`67`), fabricação (`59`), baú, dormir, ataque à base (`71`), recursos (`69`), sons (`25`) | Pronta para testar no aparelho (0.5.0, cartucho compactado com 1,8 MB). Receitas todas à vista até existir a História, menos as 4 de arremesso. Horda de chuva só do dia 3 em diante |
| 2026-12-24 | Engasgos da carga e da estrada (0.5.1) | Feito no computador, **falta medir no aparelho.** Carga com o processador 4× mais lento: maior fatia de código de 8,3 s para 1,6 s ou menos. Estrada: o maior envio à placa num quadro caiu de 2,4 para 0,95 MB, nos mesmos lugares em que o aparelho engasgava. Os montes de material eram modelados com o carro andando (107 ms) |
| 2026-12-24 | Cidades (0.6.0): `73-predios-urbanos`, `76-fachadas`, `77-malhas-urbanas`, `31-texturas-da-rua`, `51`, `44`, gerador `cidades.py` | Santa Aurora e o Distrito Industrial de pé: 170 prédios em que se entra (14 arquétipos, 20 usos) e 300 fechados, calçada com meio-fio, 55 objetos novos, letreiros. De longe a cidade é uma malha só (fachadas pintadas); a menos de 58 m o prédio é montado aos poucos. **Falta medir no aparelho.** Faltam som de passo no concreto e mais variedade de cor por uso |
| 2026-12-24 | História, capítulos 1 a 3 (0.7.0): `78-historia`, `79-malhas-historia`, `75-leitura`, `26-som-radio`, `27-som-papel`, `historia.json`, `cenas.json` | Joga-se do comboio à cidade: 17 objetivos, 20 bilhetes para ler, 12 transmissões de rádio com voz sintetizada, portas e a Ponte Velha trancadas de verdade, chuva marcada, cenas com Afogados, cartão de fim de capítulo, diário. A partida nova começa de mãos vazias; a antiga entra no capítulo 2. **Os textos dos bilhetes e do rádio só existem em pt-BR.** Do capítulo 4 em diante falta: a usina, a represa, a serra e a quarentena ainda não têm prédios |
| 2026-12-24 | Medição da 0.6.0 no Galaxy S10+ (issue 1) | **Feita.** Cidades a 59,8 fps na média e na alta (58,6 a 59,7 com o aparelho a 39 °C); porta em 10 a 16 s. A única queda sentida foi o fim do ataque à noite (49 a 55 fps na alta, quente). Por isso, na 0.7.0, a qualidade automática desce abaixo de 54 fps, espera mais para subir e não sobe durante um ataque. Memória: aqui o código e as malhas não crescem depois de quatro voltas e duas bases; o crescimento visto no aparelho segue sem causa. Em aberto: quadro lento ao desmontar (8 em 16 vezes), seis prédios da avenida que ficam só na fachada com a moto a 15 m, `cenario.resumo()` que falha com prédio pela metade |
| 2026-12-24 | História, capítulo 4 (0.8.0): `86-carga` (o cilindro nos braços, no chão ou na picape), `88-macarico`, `28-som-ferro`, `81-cenas-distrito`, `87-tunel`, regras em `78-historia` | Joga-se da garagem do Tião ao Túnel do Mirante: 6 objetivos (o laboratório é opcional), 5 bilhetes, 5 transmissões; picape consertada com peças achadas; corte do portão de 90 s com três levas de Afogados. `testar-historia --parte 4` |
| 2026-12-24 | Armas de arremesso (0.9.0): `82-arremesso`, `29-som-arremesso`, mais trechos em `56`, `54`, `74`, `12`, `39`, `53`, `62`, `71` | Granada, garrafa incendiária e isca sonora se jogam. Segurar o ataque arma o braço e mostra o arco, soltar joga, levar o dedo ao Cancelar desiste. A isca tira a horda de cima do jogador; o fogo queima 8 s (metade na chuva) e clareia a noite; a granada respeita parede e fere quem jogou. O lança-granadas usa a mesma explosão. As 51 receitas aparecem. `testar-arremesso`, 4 partes. **Falta medir no aparelho e ouvir os sons.** Atiçar fogo em peça da base, em bicho e em veículo ainda não faz nada |
| 2026-12-24 | História, capítulo 5 (0.10.0): `83-malhas-campanha`, `84-acampamento`, `85-cenas-quarentena`, `quarentena()` em `cidades.py`, regras em `78-historia` | Joga-se do túnel ao Portão da Serra: 5 objetivos (a lista de voo é opcional), 5 bilhetes, gravação nos alto-falantes, blindados guardando o comando, cartão que abre o paiol e o portão. Zona nova: posto, hospital de lona, fileiras de tendas, comando, heliponto com helicóptero, triagem, paiol enterrado. Pior giro em 16 lugares, sem Afogados: alta 54 chamadas e 48,0 mil triângulos; média 44 e 38,5 mil; baixa 36 e 27,1 mil. **Falta medir no aparelho** |
| 2026-12-24 | História, capítulo 6 e os dois finais (0.11.0): `13-serra`, `89-represa`, `90-malhas-serra`, `91-cenas-serra`, `92-capitulo-6`, `serra()` em `cidades.py`, o motor em `78-historia` | A história fecha. Torre, vila dos mineiros, mina com a Galeria 9, captação, casa de força e barragem de 200 m com comportas que abrem. Escolha entre dois caminhos até o passo sem volta (A duas vezes, B desiste), 3 minutos de sirene e levas na crista, desabamento da galeria, finais com fotos tiradas do próprio vale na hora, créditos, dias vivos no recorde e jogo livre. `testar-historia --parte 6` (comportas) e `--parte 7` (lacre). Faltam: medir no aparelho, e alguém ouvir a sirene |
| 2026-12-25 | Revisão do jogo inteiro (0.12.0): `93-pele-antiga`, `94-malhas-estrada`, `95-mapa`, `96-dicas`, `97-horizonte`, `campo()` e `quintais()` em `cidades.py` | Cinco críticas independentes, notas por área e correções. História que não sai de ordem, portas que se arrombam, interiores com textura, fazenda, pesqueiro, Ponte Caída, quintais na Vila, mapa desenhado no Diário, dicas de primeira vez, mais Afogados à frente e à noite, túnel e sirene com ponto de retorno, espólio do ataque, jogo depois do fim. `testar-revisao`, 2 partes. **Falta medir no aparelho** |
| 2026-12-25 | Armas e rostos (0.13.0): `33` (`esculpir`, `ROSTO`), `38` (`rostos`, `relevar`), `34` (`marcar`, `uso`), `56` (`materialDePerto`) | A mesma soma de montes e covas faz a malha da cabeça e a sombra pintada nela; 6 pinturas (4 Afogados, sirene, jogador). O tipo de material vai no comprimento da normal da arma (1 + tipo, + 10 = quina) e o desenho sai de uma textura só, de 256 px, feita no código. Na baixa, as armas usam uma versão curta do mesmo desenho. A boca é o texel 38 de cada boneco (`lote.boca`). |
| 2026-12-25 | Carros e motos (0.14.0): `37`, `55` (`abandonado`, `trouxa`), `45` (`tintaDe`), `32` (tipos 7 lataria e 8 vidro), `64` (`daRua`, porta-malas), `44` (`taparChao`), `75` (`ensaiar`) | Carro parado usa a forma do dirigível sem o interior, com cor própria, ferrugem, vidro trincado e céu refletido. Porta-malas abre como o baú; mangueira e desmonte leem os recipientes do cenário (`r.carro`) e guardam o que já foi feito nas marcas do saque (`id:t`, `id:m`). Da medição da 0.13.0: `will-change` no painel; a terra debaixo do piso opaco da cidade só escreve profundidade (na praça da matriz, de 32 a 37% da tela); bilhete e diário ensaiam na carga; a arma recebe a volta do facho da lanterna |
| 2026-12-25 | Animações das armas (0.15.0): `14-jeito-das-armas` (só números e contas), `56` (`golpear`, `molejar`, `andarMania`, `conduzir`, `emendar`), `39` (`empunhar`, `levarEsquerda`), `44` (`desce`), `75`, `72`, `66` | A 1ª e a 3ª pessoa leem as mesmas curvas. Cada arma tem peso, repouso, corrida, saque e um gesto à toa; as de mão têm três golpes e um forte. Uma mola balança a arma ao virar, pisar, pular, atirar e recarregar. Em 3ª pessoa `conduzir` põe a arma onde a curva manda e os braços vão atrás; na mira, manda a pose de mira. Corrigido: a lista da peça móvel era lida com um número de atraso e tambor, cano e ferrolho quase não abriam. Da medição da 0.14.0: a terra que furava o piso liso baixa na malha desenhada; bilhete e diário pintam menos e ensaiam no título; avisos de item entram um por quadro e o painel da obra espera o desmonte. `testar-coreografia`, 3 partes. Bateria: 1564 de 1566; as duas que falharam passaram repetidas (tempo medido com a máquina cheia; galinha que o sorteio mandou fugir para o lado). Peso igual ao da 0.14.0 |
| 2026-12-25 | Mãos e item na mão (0.16.0): `34` (`viva`, `emVolta`, `outraMao`), `15-coisas-na-mao` (formas e caminhos), `56` (`andarMaos`, `porCoisa`, `coisaNoBoneco`), `50` (`abrirMaos`, gesto com item), `41` (mão E e D no texel 38), `39` (`colher`, `beliscar`, `injetar`) | Cada mão guarda a segunda posição dos dedos em `mexe1`, `mexe2` e `normal2`, e a placa dobra dedo por dedo com `uDedos`: nenhuma chamada a mais. No gesto, as quatro malhas da arma viram mãos e item; em 3ª pessoa entra no máximo uma malha enquanto a arma está na mão. As malhas do item nascem uma por quadro enquanto a arma desce. Teste novo: `testar-maos.mjs` (4 partes) |
| 2026-12-26 | Sons (0.17.0): `16-sons-de-arma`, `17-sons-de-uso` (pauta de cada item), `18-lugares-do-som` (eco e bichos por hora), `19-viola` (corda dedilhada e modas), mesa com eco e volume de música em `20`, vozes por tipo de Afogado em `21` e `62`, `testar-som` em 6 partes | Pronta. 65 sons novos, todos por código. Memória dos sons: de 17,1 para cerca de 24 MB. Falta ouvir e medir no aparelho |
| 2026-12-26 | Correções da medição da 0.17.0 no S10+ (0.17.1): camada própria para o anel de recarga, a barra da munição, o anel de carga e o medidor de barulho (`12`, casca); áudio com folga (`latencyHint: 'balanced'`, `20`); ordem dos cantos das faces guardada ao fazer a mão (`32` e `34`, `viva`); piso e terra em duas contas (`44`, `taparChao`); toque nas escalas de 0 a 10 (`70`); barra de atalhos quase some com item na mão em 1ª pessoa | Pronta. Falta confirmar no aparelho os quadros ao recarregar e golpear, o som andando e o atraso do tiro |
| 2026-12-26 | Carros e chuva (0.18.0): van e ambulância refeitas no nível dos carros que se dirigem (`55`, `furgao`), 7 das 28 vans viram a de carga da CMC; cada carro parado sai em partes (`Malhas.partesDoCarro`): a tampa ou as portas de trás abrem à vista enquanto se vasculha (`98-carros-abertos`), o sedã do jogador também abre a dele, e o carro desmontado fica sem motor, sem roda e de capô em pé (`Cenario`, segunda troca `desmonte`, guardada como `:m`); chuva: som da lata no carro e no galpão de zinco, telhado que abafa por andar, nenhum telhado no túnel, limpadores, gotas no vidro visto de dentro, respingo na lataria, e quem está no carro fechado não se molha | Pronta. Medida no S10+: 35 quadros na alta, quente, dentro do carro na tempestade; corrigido na 0.18.1 |
| 2026-12-26 | Correções da medição da 0.18.0 no S10+ (0.18.1): vidro visto de dentro com sombreador próprio, luz e reflexo nos cantos (`61`, `criarDentro`); terra que a pista esconde não é mais pintada, meio metro por ponto (`42` `Pedacos.cobrir`, `44` `esconderTerra`); mochila some por `em-folha` (opacidade) sem refazer estilo e passa pela tela na carga (`Mochila.ensaiar`); camada própria na barra que apaga e no anel de vasculhar; avisos do corpo abaixo do painel do carro | Pronta. Medir de novo no S10+ a tempestade no carro, por dentro e por fora, e na Vila a pé |
| 2026-12-26 | Casas por dentro (0.19.0): cada móvel ganha o material do que é feito, sem chamada de desenho a mais: madeira com veio, poro e nó, pano com trama e mancha, esmalte e fórmica com escorrido e brilho de raspão, azulejo com junta (`32`, tipos 4,5 a 10; a cor diz o material, `Malhas.kit.feitoDe`). `98-comodos`: cortina, tapete, lâmpada no fio, azulejo na cozinha e folha seca, no fim da lista de móveis (as 1.224 chaves de recipiente conferidas são as da 0.18.1). Porta de dentro com a luz do cômodo (`46`, `portas-dentro`). Defeitos antigos achados pelas fotos: o forro e o piso do cenário piscavam enquanto um pedaço do mapa nascia (malha sem normal troca o sombreador do three; `45`); mancha de sombra, pátio e trilha furavam o piso de 90 dos 248 prédios (`44`, `vazar`); telhado da varanda entrava na sala; pontos brancos no batente. O porta-malas (`98-carros-abertos`) passou para o fim de `94` | `testar-comodos` 11/11, `testar-predios` 56/56, fotos de antes e depois | Conferir no S10+ se o custo dentro de casa ficou igual |
| 2026-12-27 | Consertos da medição (0.19.1). Fechar a mochila: `#hud`, `#seguir`, `#toque` e `#medidor` com `will-change:opacity` guardam a pintura (antes três camadas de tela cheia eram repintadas); o ponto da mira tem camada sua, para a busca não repintar a bússola. `Jogo.adiantar` espera 0,5 s depois de abrir uma folha. O recorte do piso só olha as casas que encostam no pedaço, e estrada, máscara da terra e recorte viraram três etapas de `finalizar` (malha idêntica à da 0.19.0). Porta de dentro: a tinta sobe até 2,4× quando a luz do chão cai. Parede ao lado da janela: a luz da janela some aos poucos na própria parede, e a beira do painel segue as fiadas do painel liso (`beirasDe`) |
| 2026-12-27 | Tempestade em 3ª pessoa (0.19.2). No S10+ o carro na tempestade ficava em 52,9 quadros. Medido por objeto e por trecho de sombreador: o molhado custava 1/5 do quadro, quase todo em três leituras anisotrópicas de chão visto de lado. Agora a mancha larga e a ondinha leem a textura do solo com `textureLod` no nível da área do ponto (`NIVEL`, em 42); o ponto além do alcance da vista sai já com a cor da névoa (`NO_FIM`, em 30: opacos, folhas e estrada); perto, sem névoa, a cor dela não é calculada; o céu só calcula a serra onde ela pode estar e nada atrás dela. Cena de teste: −25% de tempo de desenho no computador; diferença máxima de 12 níveis em 255 em 14 vistas. No S10+ a 377 MHz: 58,1 andando e 59,8 parado |
| 2026-12-27 | O que a medição da 0.19.2 deixou (0.19.3). O trecho do comboio pesava porque a pista corre na divisa de dois pedaços (z = 704) e a máscara da terra escondida só usava a pista do próprio pedaço: agora junta a dos vizinhos, em fila, até 2 ms por quadro (`mascararUmPouco`, em 44), fora das etapas de `finalizar`. Véu e fumaça do `ar` saem antes da conta da névoa onde são transparentes. Primeira busca: `Jogo.adiantar` não anda com barra de ação nem com a vista mexendo, o ensaio de prédio anda 5 ms por vez (`ensaioAosPoucos`), os móveis vão de 2 em 2, e as tarefas que não se dividem esperam 6 s parado, ou a mochila, a pausa e o título. Câmera de trás com obstáculo logo atrás do carro: sobe para cima do teto em vez de parar dentro dele. Falta medir no aparelho |
| 2026-12-27 | Construções por fora (0.20.0). Duas superfícies novas no grão do cenário (32-malhas): 5,5 reboco de rua (escorrido, tinta solta, trinca, limo) e 6,5 chapa ondulada (a onda entorce a normal, sem triângulo; emenda e ferrugem). O tipo entra pela malha (`K.superficie`) nos prédios da cidade e pelo item (`pele`, em 45 `copiar`) nas casas da Vila e do campo, só na face de fora. A fachada pintada (76) tem uma versão leve do reboco, com duas leituras, de 10 a 27 m. Galpão: chapa num plano só, com cantoneira (antes via-se o céu entre os painéis) e sem o degrau de luz a 3 m. Celeiro de madeira velha. Letreiro do supermercado, do hospital, da rodoviária e dos bombeiros, que nunca aparecia. Falta medir no aparelho |
| 2026-12-27 | Caminhões e marca da enchente (0.21.0). Caminhão-pipa refeito (77): roda redonda com aro, cubo e porcas (`rodao`, também no ônibus), tanque liso com cintas, passadiço, corrimão e boca de visita, para-lama, tanque de diesel, caixa de ferramentas, registro com volante, cabine com porta, limpador, quebra-sol e grade. Ônibus: chapas, friso, borracha, limpadores, placas e o vidro de trás, que ficava atrás da chapa. Caminhão de lona: corda, tecido e tábua de verdade, estribo e para-barro. Empilhadeira: lataria, contrapeso listrado. As formas de longe não mudaram. Marca da enchente: a beira torta, o risco e as linhas de baixa são do material (`MARCA`, em 32), sem triângulo; quem tomou a cheia sai de `copiar` (45) com a normal 0,014 mais curta (`marca` → `vCheia`), e o que chegou depois (`novo`) ou é construído pelo jogador não leva. Azulejo de casa alagada ganhou película de barro. Falta medir no aparelho |
| 2026-12-27 | Paiol da mina e cabeças (0.22.0). Cabeças (33 e 38): do alto da testa para cima o crânio é cúpula (`naCabeca`), a `calota` ganhou anéis e colunas e acompanha a nuca, a raiz do cabelo é uma linha quebrada (`raizEm`), a orelha é sempre pele e o cabelo pintado no crânio usa a textura de fio, não a trama do pano. Só o corpo de perto mudou de peso: `LUGARES_J` 276 (o lugar inteiro é desenhado, mesmo vazio: não folgue) e `LUGARES` 300 (longe 72); o crânio do jogador fica nas colunas antigas (`COLF_J`), escondido pelo cabelo. Paiol (84): talude liso em grade fina com terra e capim, e por dentro `armacao-do-paiol` (vigas, fiação, chave de luz, faixas), `caixas-de-dinamite`, `baldes-de-areia`, `mapa-da-galeria` e `aviso-do-paiol`; nenhum guarda nada, então as chaves dos baús são as mesmas. Lâmpada acesa: opção `acesa` do móvel. Pedras e rejeito da serra: `K.pedra`. Superfícies novas do grão (32): 1,5 terra com capim, 2,5 pedra. O reboco à mostra segue a luz do cômodo em vez de brilhar no escuro. |
| 2026-12-29 | O que a medição da 0.22.0 achou (0.22.1). S10+: comboio na tempestade resolvido (59,1 a 59,6), cidade de carro com 1 a 3 perdidos, primeira van sem o salto de 167 ms, tudo a pé a 59,8. Corrigido: a trinca do `REBOCO_DE_RUA` saiu do canal B para o A, com largura mínima em pontos da tela (virava pontinhos que piscavam desde a 0.20.0); `caixas-de-dinamite` caiu de ~265 para ~22 ms no computador (travava 0,7 s no aparelho): só se faz a face que aparece, porque a oclusão conta face contra face. Regra: móvel novo passa por um cronômetro de `Malhas.objeto` antes de entrar, e nada de `K.madeirar` antes do acabamento (a cor em `feitoDe` já resolve). `torre-radio` sem oclusão. O caco de vidro da janela é liso (8,5), sem reboco. Paiol: giz mais claro e fora da mancha, pilares do mapa com contorno. |
| 2026-12-29 | Bichos e árvores (0.23.0). `63-bichos`: três formas por bicho (0 colado, com anéis amaciados; 1 perto; 2 longe), `soldar` (a perna e o pescoço usam a luz do corpo onde entram nele), olho com íris, pena em escama (`fibra` negativa), barriga clara (marca negativa), cor em duas parcelas (sem o branco que vazava em casco e focinho), cão que deita, se coça e dorme à noite, senta com o quadril no chão, tornozelo. O teto de triângulos dos bichos não mudou. `35-malhas-natureza`: o canto do cartão do ipê lia o pedaço opaco do atlas e virava placa amarela; cartão visto de quina some; casca que não estica; forquilha fechada; galhos por dentro da copa; pinheiro de longe com 7 andares. Relevo de casca por derivada de tela foi tentado e tirado: vira chuvisco. Testes novos em `testar-bichos` (42). |
| 2026-12-29 | Carga sem pausas (0.23.1). A sombra de contato (`ocluir`, `32-malhas`) era metade da carga: agora o quadrado plano vale uma face só, os vértices vão em grupos de vizinhos, uma tabela de 64 faixas diz que raios podem cair na face e a divisão fica para quem acerta. 2,4 vezes mais rápida nas 449 malhas reais, mesma cor (diferença máxima 0,0000006), menos nas 6 que chegavam com a normal já marcada pelo material: ali a conta velha errava; os matacões passaram a `forca` 0,55 para manter o brilho. Ensaio de prédio aos poucos: uma forma nova de móvel por passo (`obra.devagar`/`obra.resto`). Cilindro de gás em quatro passos. Portão do túnel, portão da serra e caixa vermelha voltam para antes do título. No PC: antes do título 5,0 → 3,8 s; depois dele 1.254 → cerca de 800 ms, maior passo de 62 → cerca de 20 ms. `testar-carga.mjs` (novo, 9): a sombra contra a conta ingênua e o teto de 2.000 triângulos sombreados por passo. |
| 2027-01-01 | Água e margens (0.24.0). `47-agua`: ondas que seguem a rajada do capim (`rajadaEm`), 8 árvores da margem refletidas por conta no shader (`verArvores`, só as que estão à frente), rodas de quem pisa, cai ou salta (`Agua.onda`), limo em folhinhas, faixa de barro de 9 para 5 m. `43-vegetacao`: duas colunas novas no desenho (taboa e aguapé), plantadas na água rasa e fora do que já ocupa o lugar (`Agua.ocupadoPorOutro`), e touceiras de taboa nos arbustos para a outra margem. `94`: árvore morta, canoa, cerca que entra na água e trapiche (dá para andar), 41 no mapa. `89`: a multidão da represa com ombro, pescoço e cabeça, e a mata morta, que fica quando o lago seca. `97`: as silhuetas do horizonte não viram mais funil no ar (todo canto na mesma distância) e o morro tapa o que está atrás dele. `testar-agua.mjs` (novo, 18). Na placa simulada, a vista do açude custa 26% a mais e a da represa 13%. |
| 2027-01-01 | Corpo e roupa (0.25.0). A folga do pano é do vertex shader (`41`: `#ifdef COM_LUZ` em `LER`): onde o pixel vai pintar tecido, o corpo engorda de 3 a 24 mm, mais na barra, na boca da calça e no punho; nada de triângulo. Estampas no pixel (`38`, `PANO`): xadrez, listra, botão com bolso, faixa no peito; 9 é a do jogador (pala escura com vivo, cotoveleira, recorte, bolso cargo). `estampa + folga` num número só (`ossos[38].w`, inteiro e fração). Calça gasta na coxa e no joelho, sem as listras; cabelo sem zebrado; sapato com peito do pé (+32 triângulos no de perto); ombro e pescoço mais firmes. `testar-afogados` +2. |
| 2027-01-01 | Cartucho em pacote e materiais de verdade (0.26.0; [`80-formato-pacote.md`](80-formato-pacote.md)). Paridade: a bateria inteira passa no pacote como no HTML. Prova visual: oito texturas próprias com relevo (`fonte/texturas/gerar.py` → `ativos/comum/*.tex`, ETC2 e EAC, 21 MB na placa), lidas por `Materiais` (`31`) antes do título. Quem usa: paredes, madeira, telha e cimento (`32`, `deVerdade`), chão (`42`, `chaoDeVerdade`) e estrada (`44`). Cada ponto lê uma cor e um relevo: primeiro decide a camada, depois lê. Sem o arquivo fica o desenho por código, e é assim no HTML. Placa sem ETC2 (computador): `descomprimir`. Novo `testes/testar-materiais.mjs`. |
| 2027-01-02 | O que a medição no S10+ achou (0.26.1). **Chão e estrada:** uma leitura de cor por ponto e nenhuma de relevo; a luz do relevo vai pintada na textura (`ensolarar`, em `gerar.py`), porque o sol é parado. O grão fino e a pedra só se leem onde aparecem. **Água (`47`):** o leito debaixo da água funda não se pinta (`Agua.esconder`, na máscara da pista, `44`); além da vista só a névoa; árvores refletidas testadas quatro de uma vez; rodas só no círculo de quem mexe (`cercarOndas`); cada coisa do reflexo só onde aparece. **Céu (`40`):** lua, sol, relâmpago e estrela só quando existem. **Pacote:** uma pasta por material (`ativos/mat-*`), juntadas na carga; 16,6 MB de download. `.gitattributes` com fim de linha fixo. `testar-agua` +7. |
| 2027-01-02 | Materiais de verdade nas cidades (0.27.0; só no pacote). **Fachadas (`76`, `PELE_DE_VERDADE`):** reboco, tijolo onde a massa caiu, telha, laje e tábua em todos os prédios de Santa Aurora e do Distrito, de perto e de longe; a cor some em 50 m e o relevo em 30 m. **Mancha do reboco (`31`, `mancha`):** uma textura de 512 × 512 com a conta pronta, a mesma nas casas (`32`) e nas fachadas, para a troca pelo prédio de dentro não aparecer. **Calçada (`44`):** placas e cimentado leem o cimento; pedra portuguesa e ladrilho ficam como estavam. **Igreja:** de longe, a torre piscava no mesmo plano da parede. Nenhum triângulo e nenhum download a mais. `testar-materiais` confere a fachada. |

Medida da 0.4.0, pior giro em seis lugares, sem Afogados: alta 43 chamadas e 56,6 mil triângulos; média 41 e 48,1 mil; baixa 33 e 37,8 mil. O aperto continua nos **triângulos da baixa** (teto de 38 mil, dentro do sobrado). O aparelho aguentou 65 mil na alta com folga.

Provisório: `testes/galeria-malhas.js` ainda desenha com o material antigo.

### O que a próxima sessão deve fazer primeiro
0. **Mudança para o cartucho em pacote (decisão do dono do projeto, 01/01/2027).** Ler [`80-formato-pacote.md`](80-formato-pacote.md) e seguir a ordem de lá: paridade, prova visual num lugar só, depois região por região. O `cartucho.html` continua sendo montado e medido.
1. Ler na issue 1 a medição da 0.27.0 no aparelho (fachadas da praça a pé e de carro na tempestade, carro e açude na tempestade com a placa em 377 MHz, represa, beira do rio) e atacar o que ficou em aberto na da 0.6.0.
2. Ouvir os sons no aparelho, de fone e no alto-falante, e acertar o volume do que sobrar ou faltar.
