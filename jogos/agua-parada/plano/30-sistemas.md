# Água Parada · Sistemas

Números de partida para o equilíbrio. Manda o [`00-plano-mestre.md`](00-plano-mestre.md); nomes e ids vêm do [`05-glossario.md`](05-glossario.md). Este documento é o dono dos ids de itens, receitas, peças e estruturas.

**Convenções**
- Distância em metros (m), velocidade em m/s, peso em kg, tempo em segundos reais (s) ou minutos reais (min).
- 1 dia de jogo = 24 min reais. Logo **1 hora de jogo = 1 min real**. Dia: 6h às 22h (16 min). Noite: 22h às 6h (8 min).
- "Por minuto" quer dizer por minuto real de jogo correndo (pausa não conta).
- Todos os números passam pelos multiplicadores de dificuldade da seção 12.
- Velocidades do jogador: agachado 1,5 · andando 3,2 · correndo 5,6 · mirando 1,6 m/s.

## 1. Sobrevivência

### 1.1 As 4 barras (0 a 100; 100 é cheio)
| Barra | Parado | Andando | Correndo | Dormindo | Em 0 |
|---|---|---|---|---|---|
| `fome` | −1,5/min | −2,0/min | −3,5/min | −0,8/min | `vida` −2/min |
| `sede` | −2,5/min | −3,3/min | −6,0/min | −1,2/min | `vida` −4/min |
| `folego` | +12/s | +8/s | −10/s | cheio | não corre, não pula, golpe sai 50% mais lento |
| `vida` | +1/min se `fome` e `sede` > 50 | igual | igual | ver 1.6 | morte (seção 12) |

- De 100 a 0 andando: fome em 50 min (cerca de 2 dias de jogo), sede em 30 min (1 dia e um quarto).
- `folego` só volta a subir 1 s depois do último gasto. Pulo gasta 8. Golpes: ver 3.1.
- `fome` < 25: teto do `folego` cai para 70. `sede` < 25: o `folego` recupera na metade da velocidade. O HUD avisa em 25 e em 10.
- Peso acima do limite: ver seção 6.

### 1.2 Água suja, água limpa e purificação
| Fonte | Dá | Regra |
|---|---|---|
| Rio, poço, torneira, poça | `agua-suja` | Enche 1 `garrafa-vazia` em 2 s. Sem limite |
| `coletor-de-chuva` | `agua-suja` | A água da chuva é contaminada. 1 garrafa a cada 30 s de chuva |
| Saque | as duas | `agua-limpa` é rara fora de mercado e farmácia |

| Beber | Sede | Risco |
|---|---|---|
| `agua-limpa` | +40 | nenhum |
| `agua-suja` | +25 | 60% de chance de `enjoo` (1.4) |
| Direto do rio (sem garrafa) | +15 | 80% de chance de `enjoo` |

| Purificar | Precisa | Rende | Tempo |
|---|---|---|---|
| Ferver | `fogueira` acesa + `panela` | 1 suja → 1 limpa | 10 s |
| Pastilha | 1 `pastilha-purificadora` | 1 suja → 1 limpa | 2 s |
| `purificador` | `filtro-de-carvao` (dura 20 garrafas) | 1 suja → 1 limpa | 60 s, fila de 5, trabalha sozinho |

### 1.3 Chuva
Sorteio por dia: 35% de chance de chover (0% no dia 1). Dura de 3 a 6 min. 25% das chuvas viram tempestade. Aviso 2 min antes (plano mestre).

| Efeito | Chuva | Tempestade |
|---|---|---|
| Jogador sem teto e sem `capa-de-chuva` | `vida` −1,5/min | `vida` −3/min |
| Jogador com `capa-de-chuva`, sob telhado ou dentro de carro fechado | nada | nada |
| Raio de todo barulho | ×0,7 | ×0,5 |
| Afogados: velocidade / visão / audição (densidade: linha de chuva de `20-mapa.md`) | ×1,1 / ×0,6 / ×0,7 | ×1,15 / ×0,5 / ×0,5 |
| Horda (4.5) | 60% de chance | 100% |
| Aderência dos veículos | ×0,75 | ×0,6 |
| `fogueira` sem teto | apaga | apaga |
| `coletor-de-chuva` | 1 garrafa / 30 s | 1 garrafa / 15 s |
| Visão do jogador (neblina) | 90 m | 60 m |

### 1.4 Ferimentos e estados
| Estado | Como se pega | Efeito | Cura |
|---|---|---|---|
| `sangramento` | 20% por golpe de Afogado; cerca farpada; batida de veículo acima de 15 m/s | `vida` −4/min | `atadura` ou `kit-medico` |
| `fratura` | Queda acima de 5 m; cair da moto acima de 12 m/s | Velocidade ×0,7, não corre | `tala`; `analgesico` suspende por 5 min |
| `infeccao` | 8% por golpe de Afogado; poça do `inchado` por mais de 3 s | Depois de 5 min: `vida` −2/min e teto da `vida` em 70 | `antibiotico` |
| `enjoo` | Água suja, `mandioca` crua | 3 min: `sede` cai ×2, `vida` −3/min | `remedio-estomago`, `soro-caseiro` ou esperar |
| `encharcado` | Chuva sem proteção | O dano de chuva de 1.3 | Teto ou `capa-de-chuva`; passa em 20 s |

Queda: até 3 m, nada. Acima disso, 8 de dano por metro extra.

### 1.5 Cura
| Item | Vida | Tempo de uso | Extra |
|---|---|---|---|
| `atadura` | +15 | 3 s | Tira `sangramento` |
| `pomada-de-ervas` | +25 em 30 s | 2 s | |
| `kit-medico` | +60 | 5 s | Tira `sangramento` |
| `analgesico` | +10 | 1 s | Suspende `fratura` por 5 min |
| `adrenalina` | +20 | 1 s | `folego` não gasta por 30 s |

Usar item de cura deixa o jogador andando (não corre) e é cancelado por golpe recebido.

### 1.6 Dormir
| Regra | Valor |
|---|---|
| Onde | `cama` (estrutura), debaixo de telhado |
| Quando | Entre 20h e 6h, ou durante chuva |
| Bloqueio | Afogado a menos de 25 m; `fome` ou `sede` abaixo de 10 |
| Passagem do tempo | 1 hora de jogo a cada 2 s, até as 6h ou até ser acordado |
| Custo da noite | `fome` −10 e `sede` −15 no total |
| Ganho | `vida` +40, `folego` cheio, `fratura` cura em 2 noites |
| Efeitos | Grava a partida. A cama vira o ponto de retorno (seção 12) |
| Interrupção | Barulho a menos de 30 m ou ataque à base (9.4) |

## 2. Barulho

Toda fonte emite `Eventos.emitir('barulho', x, z, raio, origem)`. O raio da tabela vale em tempo limpo (chuva: 1.3).

| Fonte (`origem`) | Raio (m) | Duração |
|---|---|---|
| Passo agachado | 2 | pulso a cada passo |
| Passo andando | 6 | pulso a cada passo |
| Passo correndo | 14 | pulso a cada passo |
| Pulo, queda | 10 | pulso |
| Golpe corpo a corpo | 5 a 10 (3.1) | pulso |
| `besta` | 6 | pulso |
| `lanca-chamas` | 25 | contínuo enquanto dispara |
| `pistola` | 60 | pulso |
| `submetralhadora` | 65 | pulso por tiro |
| `revolver` | 70 | pulso |
| `arma-de-cano` | 85 | pulso |
| `escopeta` | 90 | pulso |
| `fuzil` | 95 | pulso por tiro |
| `rifle-de-caca` | 100 | pulso |
| `lanca-granadas` (disparo) | 40 | pulso |
| Explosão (`granada`, `granada-40`) | 120 | pulso |
| `garrafa-incendiaria` (quebra e fogo) | 20 | 8 s |
| `isca-sonora` | 50 | 20 s |
| Arma com `silenciador-improvisado` | raio ×0,35 | 3% de chance de entupir a cada tiro |
| `bicicleta` | 4 | contínuo andando |
| `moto` parada ligada / andando | 25 / 55 | contínuo |
| `sedan` parado ligado / andando | 18 / 40 | contínuo |
| `picape` parada ligada / andando | 22 / 50 | contínuo |
| Buzina | 90 | enquanto apertada |
| Batida de veículo | 60 | pulso |
| Alarme de carro (10% dos carros saqueados) | 80 | 15 s |
| Abrir porta | 5 | pulso |
| Arrombar com `pe-de-cabra` | 20 | 3 s |
| Arrombar a chutes | 30 | 3 chutes |
| Quebrar vidro | 25 | pulso |
| Colocar peça de construção | 15 | pulso |
| Desmontar peça | 20 | pulso |
| `gerador` ligado | 35 | contínuo |
| Grito da `sirene` | 80 | 2 s |

**Regras**
- Fonte contínua emite um pulso a cada 0,5 s.
- Um Afogado ouve se `distância ≤ raio × audição do tipo` e a distância não passa do teto de audição do tipo (tabela 4.1).
- Quem ouve e está `parado` ou `vagando` passa a `investigando`: vai até o ponto do barulho na velocidade de vagar ×1,5 e procura por 10 s. Barulho novo e mais perto troca o alvo.
- No máximo 8 Afogados reagem no mesmo quadro (os mais próximos). Os outros reagem com atraso de 0,5 a 2 s.
- **Pressão de barulho:** cada pulso soma `raio ÷ 10` pontos (no máximo 1 pulso contado a cada 0,5 s); a soma perde 3 pontos por segundo. Passos, motores e `gerador` não somam. Acima de 100 pontos em zona de perigo médio ou maior, a partir do capítulo 2, nasce uma horda de barulho (4.5). Exemplos que chegam a 100: 6 s de `fuzil` sem parar, 16 tiros seguidos de `escopeta`, 7 s de buzina.
- O HUD mostra o raio do último barulho do jogador (anel no minimapa, detalhe em `40-controles-e-telas.md`).

## 3. Armas

Armas são itens e ocupam peso. Dano em pontos de `vida` do Afogado (tabela 4.1).

### 3.1 Corpo a corpo
| id | Dano | Tempo do golpe (s) | Alcance (m) | Arco | Fôlego | Barulho (m) | Durabilidade (golpes) | Peso (kg) | Onde se acha | Fabricável |
|---|---|---|---|---|---|---|---|---|---|---|
| (mãos) | 5, empurra 1,5 m | 0,40 | 1,2 | 60° | 5 | 5 | sem fim | 0 | sempre | - |
| `bastao` | 24 | 0,45 | 1,7 | 80° | 6 | 7 | 150 | 1,2 | cap. 1, casas da rodovia | sim (`rec-bastao`) |
| `pe-de-cabra` | 30 | 0,60 | 1,8 | 60° | 11 | 8 | 400 | 2,0 | cap. 1, comboio | não |
| `facao` | 40 | 0,50 | 1,6 | 70° | 7 | 5 | 250 | 0,9 | cap. 2, sítios e Vila | não |
| `machado` | 65 | 0,90 | 1,9 | 90° | 14 | 10 | 300 | 2,8 | cap. 3, Santa Aurora | não |

- O golpe acerta todos os Afogados dentro do arco e do alcance (no máximo 2; `machado`, 3).
- **Golpe carregado:** segurar `atirar` por 0,6 s. Dano ×1,8, fôlego ×2, derruba o alvo (estado `caido` por 2,5 s).
- **Golpe furtivo:** por trás de um Afogado que não está perseguindo. Dano ×3.
- Mirar na cabeça: dano ×1,5.
- `pe-de-cabra` arromba portas trancadas (3 s). `machado` derruba portas de madeira (2 golpes) e corta árvores (4 golpes, 2 `lenha`).
- Durabilidade 0: a arma quebra e vira 1 `sucata`. Conserto: `kit-de-reparo-de-arma` devolve 50%.

Movimento (`14-jeito-das-armas.js`): quem bate seguido alterna três golpes, na ordem 1, 2, 3, 2; o carregado é outro. Bastão e machado se seguram com as duas mãos. O tempo e o alcance não mudam com o golpe. Parado de 6 a 22 s, sem Afogado atrás, o personagem confere a arma; qualquer comando interrompe.

Mãos ocupadas (`15-coisas-na-mao.js`): ao comer, beber ou se curar, a arma desce e o item aparece na mão; atirar ou mirar traz a arma de volta na hora. É só aparência: o efeito e o tempo do item não mudam. Item novo com `uso` de comer, beber ou curar precisa de uma linha na `TABELA`, senão o gesto sai de mão vazia.

### 3.2 Armas de fogo e à distância: combate
| id | Dano | Cadência (tiros/min) | Pente | Recarga (s) | Alcance útil (m) | Dispersão mirando / sem mirar | Recuo por tiro | Barulho (m) |
|---|---|---|---|---|---|---|---|---|
| `pistola` | 28 | 240, semi | 12 | 1,6 | 30 | 1,2° / 3,5° | 1,5° | 60 |
| `revolver` | 55 | 90, semi | 6 | 2,8 | 40 | 0,8° / 3,0° | 4,0° | 70 |
| `submetralhadora` | 20 | 600, auto | 30 | 2,2 | 25 | 2,0° / 5,0° | 1,0° | 65 |
| `escopeta` | 14 × 8 chumbos | 60, bomba | 5 | 0,6 por cartucho | 14 | 6,0° / 8,0° | 6,0° | 90 |
| `arma-de-cano` | 12 × 8 chumbos | 25, tiro único | 1 | 2,4 | 9 | 9,0° / 11,0° | 8,0° | 85 |
| `rifle-de-caca` | 90 | 40, ferrolho | 5 | 3,2 | 120 | 0,3° / 9,0° | 5,0° | 100 |
| `fuzil` | 38 | 540, auto | 30 | 2,4 | 70 | 0,9° / 4,0° | 1,4° | 95 |
| `besta` | 70 | 20, tiro único | 1 | 2,6 | 35 | 0,5° / 7,0° | 0° | 6 |
| `lanca-chamas` | 45/s + fogo 8/s por 4 s | contínuo, 5 cargas/s | 100 cargas | 4,0 | 9 | cone de 12° | 0° | 25 |
| `lanca-granadas` | 220 no centro, raio 6 m | 20, tiro único | 1 | 3,0 | 60 (em arco) | 1,5° / 4,0° | 6,0° | 40 + 120 |

### 3.3 Armas de fogo e à distância: logística
| id | Munição | Durabilidade (tiros) | Peso (kg) | Deck nativo | Onde se acha | Fabricável |
|---|---|---|---|---|---|---|
| `pistola` | `municao-9mm` | 600 | 0,9 | `pistol` | cap. 1, rodovia (comboio, viatura) | não |
| `revolver` | `municao-38` | 800 | 1,1 | `pistol` | cap. 2, Vila (delegacia) | não |
| `submetralhadora` | `municao-9mm` | 900 | 2,6 | `smg` | cap. 3, Santa Aurora (polícia) | não |
| `escopeta` | `cartucho-12` | 400 | 3,2 | `shotgun` | cap. 3, Santa Aurora | não |
| `arma-de-cano` | `cartucho-12` | 60 | 2,2 | `shotgun` | cap. 2, só fabricada | sim (`rec-arma-de-cano`) |
| `rifle-de-caca` | `municao-762` | 500 | 3,8 | `rifle` | cap. 3, sítios e Santa Aurora (1% em `saque-rural` desde o cap. 2) | não |
| `fuzil` | `municao-556` | 1200 | 3,4 | `rifle` | cap. 5, Quarentena | não |
| `besta` | `virote` (70% se recupera do alvo) | 200 | 2,5 | `rifle` | cap. 2, só fabricada | sim (`rec-besta`) |
| `lanca-chamas` | `combustivel-de-lanca` (1 cilindro = 100 cargas) | 3000 cargas | 6,0 | `flamer` | cap. 4, só fabricado | sim (`rec-lanca-chamas`) |
| `lanca-granadas` | `granada-40` | 150 | 5,5 | `launcher` | cap. 5, Quarentena (arsenal) | não |

Deck nativo: `unlocked` lista os tipos de deck das armas que estão nos 4 atalhos (acerto com `40-controles-e-telas.md`). `selectWeapon(id)` equipa a arma daquele tipo que estiver nos atalhos (ou a de maior dano, se houver duas). Corpo a corpo e arremessáveis não entram no deck; trocam-se pelos atalhos.

### 3.4 Arremessáveis
| id | Efeito | Alcance do arremesso (m) | Barulho (m) | Peso (kg) | Pilha | Onde | Fabricável |
|---|---|---|---|---|---|---|---|
| `garrafa-incendiaria` | Fogo em raio de 3 m por 8 s, 20 de dano/s | 18 | 20 | 0,7 | 4 | cap. 2 | sim |
| `isca-sonora` | Barulho de 50 m por 20 s no ponto de queda | 22 | 50 | 0,4 | 4 | cap. 2 | sim |
| `granada` | 250 no centro, raio de 7 m, estoura em 3 s | 20 | 120 | 0,4 | 3 | cap. 5, Quarentena | não |

Segurar `atirar` mostra o arco; soltar arremessa. Explosão e fogo ferem o jogador (dano ×0,5).

### 3.5 Regras de tiro
| Regra | Valor |
|---|---|
| Mirar | Dispersão da coluna "mirando", velocidade 1,6 m/s, campo de visão de 60° para 45° (`rifle-de-caca`: 20°) |
| Movimento | Dispersão +30% andando, +50% correndo ou no ar, −20% agachado |
| Recuo | Cada tiro sobe a mira pelo valor da tabela; ela volta sozinha em 0,25 s |
| Rajada | Cada tiro seguido soma 0,3° de dispersão, até +3°; zera 0,4 s depois de parar |
| Fora do alcance útil | Dano cai em linha reta até ×0,4 no dobro do alcance; depois disso o tiro não conta |
| Tiro na cabeça | Dano ×2,5 (exceções do `blindado` em 4.1) |
| Tiro nas pernas | Dano ×0,8; 25% de chance de derrubar |
| Assistência de mira (controle e toque) | **Atrito:** sensibilidade ×0,6 com a mira a até 3° de um Afogado dentro do alcance útil. **Ímã:** ao começar a mirar, a mira anda até 6° para o alvo mais central, em 0,15 s |
| Assistência "forte" (opção) | Ímã de 9° que prende no tronco enquanto se mira |
| Assistência no mouse | Desligada |
| Desgaste | Abaixo de 20% de durabilidade: 5% de chance de engasgar por tiro (1 s para destravar) |
| Conserto | `kit-de-reparo-de-arma`: +50% de durabilidade, 4 s |
| Recarregar | Cancela ao correr ou trocar de arma. Sobra do pente volta para a mochila |
| Dentro de veículo | Na `moto` e na `bicicleta` não se atira. No `sedan` e na `picape`: só `pistola`, `revolver` e `submetralhadora`, com dispersão ×1,5 |

## 4. Afogados

### 4.1 Os 5 tipos
| id | Vida | Vagando (m/s) | Perseguindo (m/s) | Dano | Intervalo de ataque (s) | Alcance do golpe (m) | Visão de dia (m) | Visão de noite (m) | Audição (×) | Teto de audição (m) | Desde o cap. |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `andarilho` | 60 | 0,8 | 2,6 | 10 | 1,4 | 1,3 | 24 | 12 | 1,0 | 100 | 1 |
| `corredor` | 40 | 1,2 | 6,2 | 8 | 0,9 | 1,3 | 30 | 15 | 1,2 | 120 | 2 |
| `inchado` | 180 | 0,6 | 1,8 | 18 | 2,0 | 1,6 | 20 | 10 | 0,7 | 70 | 3 |
| `sirene` | 50 | 0,9 | 3,4 | 6 | 1,6 | 1,3 | 34 | 20 | 1,5 | 150 | 3 |
| `blindado` | 150 | 0,8 | 3,0 | 16 | 1,5 | 1,4 | 26 | 13 | 0,8 | 80 | 4 (raro), 5 (comum) |

| id | O que o torna diferente |
|---|---|
| `andarilho` | O comum. Perigoso em grupo. |
| `corredor` | Mais rápido que o jogador correndo (6,2 contra 5,6). Corre 8 s e para 2 s para tomar ar: é a hora de bater. Cai com um golpe carregado. |
| `inchado` | Ao cair, solta uma poça de água contaminada: raio de 3 m, 10 s, 6 de dano/s, risco de `infeccao`. `botas-de-borracha` anulam o dano. Matar de longe ou recuar. |
| `sirene` | Ao ver o jogador, prepara por 1,5 s e grita: barulho de 80 m. Repete a cada 12 s. Não chega perto; fica a 10 m. Um golpe ou tiro durante o preparo cancela o grito. |
| `blindado` | Colete: dano no tronco ×0,54. Capacete: anula os 2 primeiros tiros na cabeça (`rifle-de-caca` e `besta` furam na hora). Pernas, fogo e explosão passam inteiros. |

Sem sangue: o Afogado caído escurece e afunda no chão em 15 s, deixando uma mancha de água.

### 4.2 Máquina de estados
| Estado | O que faz | Sai quando |
|---|---|---|
| `parado` | Fica no lugar, balança. 60% nascem assim de dia, 30% de noite | Vê o jogador → `perseguindo`. Ouve barulho → `investigando`. A cada 20 a 40 s → `vagando` |
| `vagando` | Anda até um ponto sorteado a até 15 m, na velocidade de vagar | Chegou → `parado`. Vê → `perseguindo`. Ouve → `investigando` |
| `investigando` | Vai ao ponto do barulho (vagar ×1,5) e procura por 10 s | Vê → `perseguindo`. Nada achou → `vagando` |
| `perseguindo` | Corre para o jogador (ou para a última posição vista). Desvia de paredes pela grade de colisão; bate em porta ou peça que barre o caminho | A menos do alcance do golpe → `atacando`. 8 s sem ver nem ouvir → `investigando` na última posição |
| `atacando` | Golpe: 0,4 s de preparo (dá para recuar), acerta se o jogador ainda estiver no alcance | Fim do intervalo de ataque → `perseguindo` |
| `caido` | Derrubado: levanta em 2,5 s. Com vida 0: afunda em 15 s e libera a instância | Levanta → `perseguindo`. Vida 0 → descartado, emite `afogado-morto` |

**Visão:** cone de 110° à frente, com linha livre (`Colisao.raio`, no máximo 6 testes de visão por quadro no total). Jogador agachado: alcance de visão ×0,6. `lanterna` acesa de noite: ×1,5. Dentro de veículo: ×1,2.

**Custo:** a menos de 30 m do jogador, IA a cada quadro. De 30 a 60 m, a cada 4 quadros. Acima de 60 m, a cada 15 quadros e sem desvio fino.

### 4.3 Surgimento
A densidade e a mistura de tipos por zona e por período (dia, noite, chuva) são de `20-mapa.md` §4.0, em **Afogados por pedaço de 64 m**, contados nos 9 pedaços em volta do jogador. Este documento só diz como esse número vira surgimento.

| Regra da densidade | Valor |
|---|---|
| Alvo de ativos | Soma da densidade dos 9 pedaços em volta do jogador, para o período atual, vezes a dificuldade (seção 12), arredondada |
| Noite de chuva | Usa a linha de chuva do mapa ×1,2 |
| Tipo fora do capítulo | Um tipo só surge a partir do seu capítulo (4.1); antes disso a parte dele vai para o `andarilho` |
| `f-registro-fechado` (`10-historia.md`) | Densidade da zona `cidade` ×0,7 dali em diante |
| `f-fim-comportas` | Densidade de todas as zonas ×0,5; a chuva deixa de formar horda e ataque à base |
| Dentro da mina | Usa a linha de chuva da `serra` o tempo todo |

| Regra | Valor |
|---|---|
| Teto global | 40 Afogados ativos, somando ambiente, horda e ataque à base |
| Onde surgem | Entre 45 e 90 m do jogador, fora do cone de visão dele ou atrás de obstáculo |
| Distância mínima | Nunca a menos de 30 m (vale também ao retomar a partida e ao voltar da morte) |
| Onde não surgem | Dentro de terreno de base; dentro d'água; dentro de peça |
| Ritmo | No máximo 2 por segundo |
| Zona limpa | Cada Afogado morto baixa em 1 o alvo daquele pedaço de 64 m por 6 min |
| Interiores | Pontos fixos por prédio (de `20-mapa.md`), sorteados pela semente quando o pedaço é gerado |
| Descarte | A mais de 130 m; ou a mais de 100 m e fora de vista há 10 s; ou quando o pedaço dele é descartado |
| Jogador andando | Desde a 0.12.0 surgem à frente de quem se desloca, não atrás: a rua por onde se passou fica vazia |
| Veículo rápido | Acima de 15 m/s, surgem só à frente, entre 70 e 90 m |

### 4.4 Noite e chuva
| Condição | Visão | Velocidade perseguindo | Densidade | Comportamento |
|---|---|---|---|---|
| Dia limpo | tabela | tabela | linha "dia" do mapa | 60% `parado` |
| Noite | coluna "de noite" | ×1,15 | linha "noite" | 30% `parado`, o resto `vagando` |
| Chuva | ×0,6 | ×1,1 | linha "chuva" | Saem dos prédios para a rua |
| Noite de chuva | noite ×0,6 | ×1,25 | linha "chuva" ×1,2 | Horda e ataque à base |

### 4.5 Hordas
| Regra | Valor |
|---|---|
| Quando | (a) Chuva: 60% de chance por chuva, 100% em tempestade. (b) Pressão de barulho acima de 100 (seção 2). (c) Pontos marcados em `10-historia.md`. (d) Ataque à base (9.4) |
| A partir de | Capítulo 2 |
| Tamanho por capítulo | cap. 2: 12 · cap. 3: 16 · cap. 4: 20 · cap. 5: 26 · cap. 6: 30 |
| Composição | A mistura da zona, com pelo menos 1 `sirene` do cap. 3 em diante |
| Chegada | Aviso 20 s antes (gritos ao longe e texto no HUD). Surgem em 3 levas, a 80 ou 100 m, de uma só direção |
| Movimento | Em grupo, rumo à última posição conhecida do jogador, na velocidade de perseguir ×0,8 até verem o alvo |
| Espaço no teto | O ambiente é reduzido para a horda caber nos 40 |
| Acaba quando | Todos caídos; ou o jogador a mais de 150 m por 30 s; ou 60 s sem ser visto nem ouvido; ou 60 s depois do fim da chuva; ou depois de 4 min |
| Ao acabar | Os que sobraram viram `vagando` e contam como ambiente |
| Intervalo | No mínimo 10 min entre duas hordas |

## 5. Itens

103 itens, sem contar as 17 armas (seção 3). Peso por unidade. "Pilha" é quantas unidades cabem num espaço da mochila. Nenhum item se compra nem se vende: tudo vem de saque, fabricação ou história.

### 5.1 Comida (12)
| id | Nome | Peso (kg) | Pilha | Efeito ou uso |
|---|---|---|---|---|
| `lata-de-feijao` | Feijão em lata | 0,4 | 5 | `fome` +30 |
| `lata-de-sardinha` | Sardinha em lata | 0,2 | 5 | `fome` +20 |
| `lata-de-milho` | Milho em lata | 0,3 | 5 | `fome` +18, `sede` +5 |
| `biscoito` | Pacote de biscoito | 0,2 | 10 | `fome` +10 |
| `rapadura` | Rapadura | 0,2 | 10 | `fome` +12; `folego` recupera ×1,5 por 60 s |
| `carne-seca` | Carne-seca | 0,2 | 5 | `fome` +25, `sede` −5 |
| `manga` | Manga | 0,3 | 5 | `fome` +10, `sede` +8 |
| `arroz-cru` | Saco de arroz | 0,5 | 5 | Ingrediente. Não se come cru |
| `mandioca` | Mandioca | 0,5 | 5 | Ingrediente. Crua: `fome` +10 e `enjoo` |
| `mandioca-cozida` | Mandioca cozida | 0,4 | 5 | `fome` +35 |
| `prato-de-arroz-e-feijao` | Arroz com feijão | 0,5 | 3 | `fome` +60 |
| `sopa-quente` | Sopa quente | 0,5 | 3 | `fome` +45, `sede` +15, `vida` +5 |

### 5.2 Água (6)
| id | Nome | Peso (kg) | Pilha | Efeito ou uso |
|---|---|---|---|---|
| `garrafa-vazia` | Garrafa vazia | 0,1 | 5 | Enche em rio, torneira, coletor. Volta à mochila depois de beber |
| `agua-suja` | Garrafa de água suja | 0,6 | 5 | `sede` +25, 60% de `enjoo`. Purificar (1.2) |
| `agua-limpa` | Garrafa de água limpa | 0,6 | 5 | `sede` +40 |
| `agua-de-coco` | Água de coco | 0,4 | 5 | `sede` +30, `fome` +5 |
| `soro-caseiro` | Soro caseiro | 0,6 | 3 | `sede` +50, tira `enjoo` |
| `pastilha-purificadora` | Pastilha purificadora | 0,01 | 20 | 1 `agua-suja` vira 1 `agua-limpa` |

### 5.3 Remédio (9)
| id | Nome | Peso (kg) | Pilha | Efeito ou uso |
|---|---|---|---|---|
| `atadura` | Atadura | 0,1 | 10 | `vida` +15, tira `sangramento` |
| `kit-medico` | Kit médico | 0,8 | 2 | `vida` +60, tira `sangramento` |
| `analgesico` | Analgésico | 0,05 | 10 | `vida` +10, suspende `fratura` por 5 min |
| `antibiotico` | Antibiótico | 0,05 | 5 | Tira `infeccao` |
| `remedio-estomago` | Remédio de estômago | 0,05 | 5 | Tira `enjoo` |
| `tala` | Tala | 0,3 | 3 | Tira `fratura` (4 s de uso) |
| `ervas-medicinais` | Ervas medicinais | 0,05 | 20 | Ingrediente. Colhe-se no mato e nos sítios |
| `pomada-de-ervas` | Pomada de ervas | 0,1 | 5 | `vida` +25 ao longo de 30 s |
| `adrenalina` | Injeção de adrenalina | 0,1 | 2 | `vida` +20, `folego` não gasta por 30 s |

### 5.4 Munição (8)
| id | Nome | Peso (kg) | Pilha | Efeito ou uso |
|---|---|---|---|---|
| `municao-9mm` | Munição 9 mm | 0,012 | 60 | `pistola`, `submetralhadora` |
| `municao-38` | Munição .38 | 0,015 | 36 | `revolver` |
| `cartucho-12` | Cartucho calibre 12 | 0,04 | 20 | `escopeta`, `arma-de-cano` |
| `municao-556` | Munição 5,56 | 0,012 | 60 | `fuzil` |
| `municao-762` | Munição 7,62 | 0,025 | 30 | `rifle-de-caca` |
| `virote` | Virote | 0,05 | 20 | `besta`. 70% se recupera do alvo caído |
| `combustivel-de-lanca` | Cilindro de combustível | 1,5 | 3 | `lanca-chamas`. 1 cilindro = 100 cargas (20 s de fogo) |
| `granada-40` | Granada de 40 mm | 0,25 | 6 | `lanca-granadas` |

### 5.5 Material (22)
| id | Nome | Peso (kg) | Pilha | Efeito ou uso |
|---|---|---|---|---|
| `madeira` | Tábua | 1,0 | 20 | Construção e receitas. Desmontar móveis com `serrote` |
| `lenha` | Lenha | 0,8 | 10 | Fogueira (1 a cada 4 min), carvão |
| `sucata` | Sucata de metal | 1,0 | 20 | Receitas de metal. Desmontar carros com `chave-inglesa` |
| `chapa-de-metal` | Chapa de metal | 3,0 | 10 | Peças de metal |
| `tijolo` | Tijolo | 2,0 | 20 | Paredes e fundação de alvenaria |
| `cimento` | Saco de cimento | 5,0 | 4 | Alvenaria. Pesado: pede veículo |
| `vidro` | Placa de vidro | 1,0 | 5 | Janelas |
| `prego` | Prego | 0,01 | 100 | Peças de madeira |
| `parafuso` | Parafuso | 0,01 | 100 | Peças de metal, consertos |
| `pano` | Pano | 0,1 | 20 | Ataduras, corda, roupa |
| `corda` | Corda | 0,3 | 10 | `besta`, receitas |
| `fita-adesiva` | Fita adesiva | 0,1 | 10 | Receitas improvisadas |
| `arame` | Rolo de arame | 0,3 | 10 | Cercas, molas, armadilha |
| `arame-farpado` | Arame farpado | 1,0 | 5 | `cerca-farpada` |
| `plastico` | Plástico | 0,2 | 20 | Coletor, purificador, capa, cartuchos |
| `cano` | Cano de ferro | 1,5 | 5 | `arma-de-cano`, cercas, estruturas |
| `carvao` | Carvão | 0,3 | 10 | Filtro, pólvora, remédio |
| `adubo` | Saco de adubo | 2,0 | 5 | Pólvora |
| `polvora` | Pólvora | 0,05 | 20 | Munição |
| `alcool` | Garrafa de álcool | 0,5 | 5 | Ataduras, pomada, `garrafa-incendiaria` |
| `oleo` | Óleo de motor | 0,8 | 5 | Kits de reparo, combustível de lança |
| `gasolina` | Gasolina (1 litro) | 0,8 | 20 | Veículos, `gerador`, `garrafa-incendiaria` |

### 5.6 Peça (14)
| id | Nome | Peso (kg) | Pilha | Efeito ou uso |
|---|---|---|---|---|
| `mola` | Mola | 0,05 | 20 | Armas fabricadas, gazua, kit de reparo |
| `engrenagem` | Engrenagem | 0,2 | 10 | `portao-de-garagem`, `bancada-mecanica` |
| `fio-eletrico` | Fio elétrico | 0,2 | 10 | Gerador, holofote, lanterna |
| `circuito` | Placa de circuito | 0,1 | 10 | `isca-sonora` elétrica |
| `pilha` | Pilha | 0,05 | 10 | `lanterna` (1 a cada 10 min acesa), isca |
| `lampada` | Lâmpada | 0,1 | 5 | `holofote`, `lanterna` |
| `bateria` | Bateria de carro | 8,0 | 1 | `gerador`; veículo sem bateria não liga |
| `motor-pequeno` | Motor pequeno | 6,0 | 1 | `gerador`, `bancada-mecanica`, `lanca-chamas` |
| `pneu` | Pneu | 7,0 | 2 | Troca pneu furado (8.3) |
| `botijao-pequeno` | Botijão pequeno | 3,0 | 2 | `lanca-chamas` |
| `despertador` | Despertador de corda | 0,3 | 5 | `isca-sonora` |
| `filtro-de-carvao` | Filtro de carvão | 0,4 | 5 | `purificador` (20 garrafas por filtro) |
| `silenciador-improvisado` | Silenciador improvisado | 0,3 | 2 | Encaixa em `pistola`, `submetralhadora` ou `rifle-de-caca`. Barulho ×0,35; 3% de chance de entupir a cada tiro |
| `kit-de-reparo-de-arma` | Kit de reparo de arma | 0,8 | 2 | +50% de durabilidade numa arma. Gasta 1 |

### 5.7 Ferramenta (12)
Ferramenta não se gasta, salvo quando a tabela diz.

| id | Nome | Peso (kg) | Pilha | Efeito ou uso |
|---|---|---|---|---|
| `martelo` | Martelo | 0,8 | 1 | Abre o modo construção; conserta peças |
| `serrote` | Serrote | 0,6 | 1 | Desmonta móveis do mapa: 1 a 3 `madeira` |
| `chave-inglesa` | Chave inglesa | 0,7 | 1 | Conserta veículos; desmonta carros: 2 a 4 `sucata` |
| `alicate` | Alicate | 0,3 | 1 | Corta cercas de arame; exigido em receitas de arame |
| `mangueira` | Mangueira | 0,4 | 1 | Tira gasolina do tanque de carros abandonados |
| `panela` | Panela | 0,8 | 1 | Cozinhar e ferver na `fogueira` |
| `isqueiro` | Isqueiro | 0,05 | 1 | Acende `fogueira` e `garrafa-incendiaria`. 100 usos |
| `lanterna` | Lanterna | 0,3 | 1 | Luz em cone de 25 m. Gasta `pilha` |
| `radio-de-pilha` | Rádio de pilha | 0,5 | 1 | Recebe as transmissões. Item de história, não se perde |
| `gazua` | Gazua | 0,1 | 5 | Abre porta trancada em silêncio (4 s). Gasta 1 |
| `kit-de-reparo-de-veiculo` | Kit de reparo de veículo | 2,0 | 2 | +40 de vida no veículo (6 s, pede `chave-inglesa`). Gasta 1 |
| `binoculo` | Binóculo | 0,5 | 1 | Campo de visão de 15°. Marca Afogados vistos no minimapa por 20 s |

### 5.8 Chave e item de história (12)
Os ids, o lugar e a hora de cada um são de `10-historia.md` (seção 10 de lá). Aqui ficam o peso e a regra de mochila. Não se largam, não se perdem na morte, nunca saem de sorteio.

| id | Nome | Peso (kg) | Regra |
|---|---|---|---|
| `chave-da-igreja` | Chave da igreja | 0 | Abre a `igreja-da-vila` |
| `chave-da-ponte` | Chave da Ponte Velha | 0 | Abre o portão da Ponte Velha |
| `cracha-cmc` | Crachá da CMC | 0 | Abre a sala da CMC no `edificio-aurora` e as portas internas da CMC |
| `chave-do-sedan` | Chave do sedã | 0 | Liga o `sedan` de história |
| `chave-da-picape` | Chave da picape | 0 | Liga a `picape` de história |
| `macarico` | Maçarico de corte | 4,0 | Ocupa 1 espaço. Usado no Túnel do Mirante junto do `cilindro-de-gas` |
| `cilindro-de-gas` | Cilindro de gás | 70 | Não entra na mochila. Leva-se nos braços a 1,5 m/s, sem correr nem usar arma, ou na carga da `picape` |
| `cartao-da-quarentena` | Cartão da Quarentena | 0 | Abre o Portão da Serra e o `saque-arsenal` do paiol |
| `chaveiro-da-usina` | Chaveiro da usina | 0 | Abre a `casa-de-forca` e a `captacao` |
| `chave-do-paiol` | Chave do paiol da mina | 0 | Abre o `paiol-da-mina` |
| `carga-de-demolicao` | Carga de demolição | 8,0 | Pilha de 3 (24 kg). Só se usa nos pilares marcados |
| `detonador` | Detonador | 1,0 | Ocupa 1 espaço |

### 5.9 Roupa e mochila (8)
Um item por lugar do corpo: mochila, tronco, cabeça, pés, capa.

| id | Nome | Peso (kg) | Lugar | Efeito |
|---|---|---|---|---|
| `mochila-escolar` | Mochila escolar | 0,5 | mochila | Limite de peso +10 kg |
| `mochila-de-trilha` | Mochila de trilha | 1,0 | mochila | Limite de peso +20 kg |
| `mochila-militar` | Mochila militar | 1,5 | mochila | Limite de peso +30 kg |
| `capa-de-chuva` | Capa de chuva | 0,4 | capa | Anula o dano da chuva |
| `colete-acolchoado` | Colete acolchoado | 1,5 | tronco | Dano recebido ×0,85 |
| `colete-balistico` | Colete balístico | 4,0 | tronco | Dano recebido ×0,7 |
| `capacete-de-obra` | Capacete de obra | 0,5 | cabeça | Dano recebido ×0,9 (soma com o colete: multiplica) |
| `botas-de-borracha` | Botas de borracha | 1,0 | pés | Anula a poça do `inchado`; barulho dos passos ×0,8 |

Roupa vestida pesa a metade.

## 6. Inventário

| Regra | Valor |
|---|---|
| Limite de peso sem mochila | 20 kg |
| Com mochila | 30, 40 ou 50 kg (só uma mochila vestida) |
| Espaços | No máximo 30 pilhas diferentes na mochila |
| Sobrepeso | De 100% a 120% do limite: não corre, velocidade ×0,7, `folego` recupera ×0,5. Acima de 120%: não pega mais nada |
| Atalhos | 4. Cada um aponta para uma arma, um arremessável ou um consumível da mochila. O item continua pesando |
| Trocar de arma | 0,5 s entre atalhos. Não troca durante recarga nem durante golpe |
| Largar | Item largado fica no chão até o pedaço ser descartado. Depois some |
| Chaves, itens de história (5.8) e `radio-de-pilha` | Não se largam e não se perdem. Peso e espaço conforme 5.8 (a maioria pesa 0 e não ocupa espaço) |

**Contêineres**
| Tipo | Capacidade | Regra |
|---|---|---|
| Contêiner do mundo (armário, geladeira, gaveta, caixa, cofre, porta-luvas) | 5 a 30 kg, conforme o tipo | Só se tira. O conteúdo nasce do sorteio (seção 7) ao abrir. O que ficar lá some quando o pedaço é descartado. No save: 1 bit por contêiner |
| `bau` (estrutura da base) | 60 kg | Guarda e tira. Até 6 por terreno. Entra no save da base |
| Porta-malas | `bicicleta` 8 · `moto` 15 · `sedan` 80 · `picape` 250 kg | Guarda e tira com o veículo parado, na mesma tela do baú. Entra no save do veículo. O que se guarda na garupa e na caçamba aparece amarrado nelas (0.14.0) |
| Mochila caída | sem limite | Nasce na morte (seção 12). Só existe uma |

Fabricar com a `bancada` ou a `fogueira` usa também o que está nos baús a até 10 m.

**O que se perde ao morrer** (dificuldade `normal`; as outras estão na seção 12)
| Fica com o jogador | Vai para a mochila caída |
|---|---|
| Roupa e mochila vestidas, os 4 itens dos atalhos (com a munição do pente), chaves, `radio-de-pilha` | Todo o resto, no lugar da morte, por 3 dias de jogo (72 min). Morrer de novo antes de buscar apaga a anterior |

## 7. Categorias de saque

`20-mapa.md` marca cada contêiner com uma das 18 categorias dele (seção 4.9 de lá). Aqui está o que cada uma sorteia, mais `saque-afogado`, que é deste documento. O número depois do item é a chance em % por sorteio; entre parênteses, a quantidade.

| Categoria | O que é (lugares em `20-mapa.md`) | Sorteios | Tabela |
|---|---|---|---|
| `saque-casa` | Quartos e salas: guarda-roupas, cômodas | 2 | `pano` 27 (1–3) · `pilha` 8 (1–2) · `despertador` 8 (1) · `fita-adesiva` 6 (1) · `analgesico` 6 (1) · `biscoito` 6 (1) · `lanterna` 5 (1) · `isqueiro` 5 (1) · `corda` 5 (1) · `alcool` 5 (1) · `mochila-escolar` 4 (1) · `capa-de-chuva` 4 (1) · `municao-38` 4 (2–6) · `botas-de-borracha` 3 (1) · `bastao` 3 (1) · `mochila-de-trilha` 1 (1) |
| `saque-cozinha` | Cozinhas de casa, bar, cantina | 2 a 3 | `lata-de-feijao` 14 (1–2) · `lata-de-sardinha` 12 (1–2) · `lata-de-milho` 10 (1–2) · `arroz-cru` 10 (1–2) · `biscoito` 10 (1–3) · `agua-suja` 8 (1–2) · `garrafa-vazia` 8 (1–2) · `rapadura` 6 (1–2) · `carne-seca` 5 (1) · `mandioca` 5 (1–2) · `agua-limpa` 4 (1) · `panela` 3 (1) · `isqueiro` 3 (1) · `alcool` 2 (1) |
| `saque-mercado` | Prateleiras de mercado | 3 | `lata-de-feijao` 14 (1–3) · `lata-de-sardinha` 12 (1–3) · `lata-de-milho` 12 (1–3) · `biscoito` 12 (1–3) · `arroz-cru` 10 (1–2) · `agua-limpa` 8 (1–2) · `rapadura` 6 (1–3) · `agua-de-coco` 6 (1–2) · `pilha` 5 (1–3) · `garrafa-vazia` 4 (1–3) · `isqueiro` 4 (1) · `plastico` 4 (1–3) · `carvao` 3 (1–2) |
| `saque-farmacia` | Farmácias | 2 a 3 | `atadura` 22 (1–3) · `analgesico` 16 (1–2) · `alcool` 14 (1–2) · `remedio-estomago` 12 (1–2) · `pastilha-purificadora` 12 (2–4) · `antibiotico` 8 (1) · `tala` 6 (1) · `kit-medico` 4 (1) · `agua-limpa` 4 (1) · `adrenalina` 2 (1) |
| `saque-hospital` | Hospital, hospital de campanha, triagem | 3 | `atadura` 18 (2–4) · `antibiotico` 14 (1–2) · `kit-medico` 12 (1) · `analgesico` 12 (1–3) · `alcool` 10 (1–2) · `tala` 8 (1) · `adrenalina` 6 (1) · `soro-caseiro` 6 (1–2) · `remedio-estomago` 6 (1–2) · `pastilha-purificadora` 4 (2–5) · `pano` 4 (1–3) |
| `saque-policia` | Delegacias, viaturas, barreiras | 2 | `municao-9mm` 26 (6–15) · `municao-38` 18 (4–10) · `cartucho-12` 12 (2–6) · `atadura` 8 (1–2) · `lanterna` 7 (1) · `pilha` 6 (1–2) · `pistola` 5 (1) · `kit-de-reparo-de-arma` 5 (1) · `revolver` 3 (1) · `colete-acolchoado` 3 (1) · `escopeta` 2 (1) · `gazua` 2 (1–2) · `binoculo` 2 (1) · `submetralhadora` 1 (1) |
| `saque-militar` | Tendas, guaritas e caminhões militares | 3 | `municao-556` 26 (10–25) · `municao-9mm` 12 (10–20) · `municao-762` 10 (4–10) · `lata-de-feijao` 10 (1–2) · `atadura` 8 (2–3) · `kit-medico` 6 (1) · `kit-de-reparo-de-arma` 6 (1) · `pilha` 5 (1–3) · `lanterna` 3 (1) · `adrenalina` 3 (1) · `colete-balistico` 3 (1) · `binoculo` 3 (1) · `granada` 3 (1) · `mochila-militar` 2 (1) |
| `saque-arsenal` | Paiol e armários de armas | 3 | `municao-556` 22 (20–40) · `granada-40` 14 (1–3) · `municao-762` 12 (8–15) · `granada` 12 (1–2) · `cartucho-12` 10 (4–8) · `fuzil` 8 (1) · `kit-de-reparo-de-arma` 8 (1) · `submetralhadora` 4 (1) · `escopeta` 4 (1) · `lanca-granadas` 3 (1) · `colete-balistico` 3 (1) |
| `saque-posto` | Lojas de posto de combustível | 2 | `gasolina` 20 (1–3) · `oleo` 14 (1–2) · `biscoito` 12 (1–2) · `agua-limpa` 8 (1) · `garrafa-vazia` 8 (1–3) · `agua-de-coco` 6 (1) · `isqueiro` 6 (1) · `fita-adesiva` 6 (1) · `mangueira` 6 (1) · `pilha` 6 (1–2) · `rapadura` 4 (1–2) · `carvao` 4 (1–2) |
| `saque-oficina` | Oficinas, borracharia, garagem da frota | 3 | `sucata` 16 (2–4) · `parafuso` 12 (5–15) · `prego` 8 (10–25) · `oleo` 8 (1) · `fita-adesiva` 8 (1–2) · `fio-eletrico` 7 (1–2) · `mola` 6 (1–3) · `engrenagem` 6 (1–2) · `cano` 6 (1–2) · `chave-inglesa` 3 (1) · `alicate` 3 (1) · `serrote` 3 (1) · `martelo` 3 (1) · `gasolina` 3 (1–3) · `mangueira` 2 (1) · `kit-de-reparo-de-veiculo` 2 (1) · `pneu` 2 (1) · `bateria` 2 (1) |
| `saque-ferramenta` | Lojas de ferragem, bombeiros, depósitos | 2 | `prego` 16 (10–25) · `corda` 10 (1–2) · `fita-adesiva` 10 (1–2) · `martelo` 8 (1) · `parafuso` 8 (5–15) · `serrote` 7 (1) · `alicate` 7 (1) · `arame` 7 (1–2) · `chave-inglesa` 6 (1) · `madeira` 6 (1–3) · `lanterna` 4 (1) · `pe-de-cabra` 3 (1) · `mangueira` 3 (1) · `gazua` 3 (1) · `machado` 2 (1) |
| `saque-industrial` | Galpões, armazém e usina da CMC | 3 | `sucata` 14 (2–5) · `chapa-de-metal` 14 (1–3) · `tijolo` 12 (3–6) · `cano` 10 (1–2) · `cimento` 8 (1) · `parafuso` 8 (10–20) · `fio-eletrico` 8 (1–3) · `arame` 5 (1–2) · `engrenagem` 5 (1–2) · `vidro` 4 (1) · `botijao-pequeno` 4 (1) · `motor-pequeno` 3 (1) · `arame-farpado` 3 (1) · `capacete-de-obra` 2 (1) |
| `saque-eletrica` | Torre de rádio, casa de força, quadros de luz | 2 | `fio-eletrico` 22 (1–3) · `pilha` 14 (1–3) · `circuito` 14 (1–2) · `lampada` 12 (1–2) · `bateria` 8 (1) · `fita-adesiva` 8 (1) · `motor-pequeno` 6 (1) · `alicate` 5 (1) · `lanterna` 5 (1) · `despertador` 3 (1) · `plastico` 3 (1–2) |
| `saque-laboratorio` | Laboratório e captação da CMC | 2 | `filtro-de-carvao` 20 (1–2) · `pastilha-purificadora` 18 (3–6) · `carvao` 12 (2–4) · `alcool` 12 (1–2) · `plastico` 10 (1–3) · `agua-limpa` 8 (1–2) · `garrafa-vazia` 6 (1–3) · `antibiotico` 5 (1) · `circuito` 5 (1) · `capa-de-chuva` 4 (1) |
| `saque-escritorio` | Escritórios, escola, prefeitura | 2 | `pilha` 14 (1–2) · `fita-adesiva` 12 (1–2) · `plastico` 12 (1–3) · `circuito` 10 (1–2) · `fio-eletrico` 10 (1–2) · `lampada` 8 (1) · `biscoito` 8 (1–2) · `despertador` 6 (1) · `garrafa-vazia` 6 (1–2) · `agua-limpa` 5 (1) · `analgesico` 5 (1) · `gazua` 2 (1) · `lanterna` 2 (1) |
| `saque-rural` | Celeiros, paióis, casas de sítio, ruínas do mato | 2 | `mandioca` 14 (1–3) · `manga` 12 (1–3) · `ervas-medicinais` 12 (1–3) · `adubo` 8 (1) · `corda` 8 (1) · `carne-seca` 8 (1–2) · `arroz-cru` 6 (1–2) · `madeira` 5 (1–3) · `lenha` 5 (2–4) · `cartucho-12` 5 (2–4) · `municao-762` 4 (2–5) · `arame-farpado` 4 (1) · `facao` 3 (1) · `botas-de-borracha` 3 (1) · `virote` 2 (2–4) · `rifle-de-caca` 1 (1) |
| `saque-veiculo` | Porta-luvas e porta-malas de carcaças e do comboio | 1 a 2 | `fita-adesiva` 10 (1) · `sucata` 8 (1–2) · `garrafa-vazia` 8 (1–2) · `pilha` 8 (1–2) · `biscoito` 8 (1) · `pano` 6 (1–2) · `lanterna` 6 (1) · `agua-suja` 6 (1) · `oleo` 6 (1) · `gasolina` 5 (1–2) · `pneu` 4 (1) · `bateria` 4 (1) · `mangueira` 4 (1) · `chave-inglesa` 4 (1) · `atadura` 4 (1–2) · `mochila-escolar` 3 (1) · `municao-9mm` 3 (3–8) · `analgesico` 3 (1) |
| `saque-sucata` | Ferro-velho, pilhas de entulho | 3 | `sucata` 34 (2–5) · `chapa-de-metal` 12 (1–2) · `cano` 10 (1–2) · `pneu` 8 (1) · `engrenagem` 8 (1–2) · `mola` 8 (1–3) · `parafuso` 8 (5–15) · `arame` 6 (1–2) · `bateria` 3 (1) · `motor-pequeno` 3 (1) |
| `saque-afogado` | Afogado caído (só 20% deles têm algo) | 1 | `pano` 30 (1) · `garrafa-vazia` 12 (1) · `municao-9mm` 10 (1–4) · `biscoito` 10 (1) · `isqueiro` 8 (1) · `pilha` 8 (1) · `atadura` 8 (1) · `fita-adesiva` 6 (1) · `analgesico` 4 (1) · `municao-38` 4 (1–3) |

O `blindado` caído usa `saque-militar` com 1 sorteio e 35% de chance de ter algo.

**Regras do sorteio**
| Regra | Valor |
|---|---|
| Determinismo | Cada contêiner tem um número `n` estável dentro do pedaço (ordem de geração, no máximo 16 por pedaço). O conteúdo sai de `Sorte.de(Mundo.semente, cz × 32 + cx, n)`. Mesma semente, mesmo conteúdo, em qualquer aparelho |
| Quando sorteia | Ao abrir, não ao gerar o pedaço |
| Save | Bitset de 16 384 bits (1024 pedaços × 16), cerca de 2,8 KB em base64. Bit ligado = aberto e vazio |
| Arma sorteada | Vem com durabilidade de 40% a 80% e pente de 0 a metade |
| Trava por capítulo | Arma cujo capítulo ainda não chegou (campo `cap`, seção 3) é trocada por `sucata`. A munição segue o capítulo da primeira arma que a usa |
| Saque de Afogado | Usa `Sorte.de(Mundo.semente, dia, contador de mortes do dia)`. Não entra no bitset |
| Itens fixos | Chaves, bilhetes e itens de história são colocados à mão (`10-historia.md`, `20-mapa.md`), fora do sorteio |
| Combustível de carro abandonado | Cada carro tem de 0 a 6 litros no tanque (mesma semente). Tira-se com `mangueira`, 2 s por litro, do lado do carro, atrás da porta. Parar no meio guarda o que já saiu, e o resto continua no tanque. Pronto na 0.14.0: `daRua()` em `64-veiculos.js` |
| Motor de carro abandonado | Na frente do carro, com `chave-inglesa`, 10 s: 2 a 4 `sucata`, 2 a 6 `parafuso` e, às vezes, `pneu` (20%), `bateria` (16%) ou `fio-eletrico` (30%). Uma vez por carro. Barulho de 20 m |
| Primeira `mangueira` garantida | No chão, ao lado da moto da oficina do entroncamento |
| Dificuldade | Multiplica a quantidade depois do sorteio (seção 12), com mínimo de 1 |
| Sem reposição | Contêiner aberto não volta a encher. Água, `lenha`, `ervas-medicinais`, `manga` e `mandioca` de coleta no mato voltam a cada 3 dias de jogo |

## 8. Veículos

### 8.1 Os 4 veículos
| id | Vel. máxima (m/s · km/h) | 0 à máxima (s) | Ré (m/s) | Tanque (L) | Consumo (L/km) | Alcance (km) | Barulho parado / andando (m) | Carga (kg) | Vida | Lugares | Onde se acha |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `bicicleta` | 7 · 25 (pedalando forte: 9 · 32) | 3 | - | - | - | sem fim | 0 / 4 | 8 | 60 | 1 | cap. 1, rodovia |
| `moto` | 26 · 94 | 5 | - | 12 | 0,5 | 24 | 25 / 55 | 15 | 120 | 1 | cap. 2, Vila |
| `sedan` | 24 · 86 | 8 | 6 | 40 | 1,0 | 40 | 18 / 40 | 80 | 300 | 4 | cap. 3, Santa Aurora (história); o mapa tem outros desde a rodovia |
| `picape` | 20 · 72 | 10 | 5 | 60 | 1,6 | 37 | 22 / 50 | 250 | 450 | 2 + caçamba | cap. 4, Distrito Industrial |

O mapa tem 2 km de lado: uma ida e volta de saque gasta de 3 a 6 km. Os consumos são altos de propósito, para a gasolina ser um objetivo de sessão.

| Regra | Valor |
|---|---|
| Estrada de terra | Velocidade máxima: `bicicleta` ×0,9 · `moto` ×0,9 · `sedan` ×0,8 · `picape` ×0,95. Consumo ×1,2 |
| Fora da estrada | Velocidade máxima: `bicicleta` ×0,7 · `moto` ×0,75 · `sedan` ×0,5 · `picape` ×0,85. Consumo ×1,5 |
| Pedalar forte | Ação `correr` na `bicicleta`: gasta 5 de `folego` por segundo |
| Subida forte (mais de 20°) | Velocidade máxima ×0,6; `bicicleta` ×0,4 |
| Entrar e sair | 1 s. Só sai abaixo de 2 m/s; acima disso, pula: 10 de dano por cada 5 m/s |
| Estado ao achar | Os 12 veículos fixos e o estado de cada um são de `20-mapa.md` §7.1. "Funcionando": tanque a 30%, vida a 70%. "Sem combustível": tanque 0, vida a 70%. "Quebrado": tanque a 10%, vida a 40% e falta uma peça |
| Peça que falta no "quebrado" | `moto`: 1 `kit-de-reparo-de-veiculo`. `sedan` da borracharia: 1 `pneu`. `sedan` da delegacia: 1 `bateria`. `picape` da garagem da frota: 1 `bateria` e 1 `pneu` |
| Chave | Só os veículos de história pedem chave (`chave-do-sedan`, `chave-da-picape`). Os outros ligam sem chave |
| Veículos no save | Os 12 fixos, depois de mexidos: posição, rumo, combustível, vida, porta-malas |
| Faróis | Automáticos: acendem de noite e na chuva com o motor ligado. Luz de 40 m. Acesos, os Afogados veem o veículo a 1,5× da distância. Não há botão de farol |
| Proteção | No `sedan` e na `picape`, o Afogado bate primeiro no veículo (dano do tipo por golpe). O motorista só é ferido com a vida do veículo abaixo de 20% |

### 8.2 Batida e atropelamento
| Caso | Efeito |
|---|---|
| Batida em obstáculo fixo | Abaixo de 5 m/s, nada. Acima: veículo perde `(v − 5) × 4` de vida. Barulho de 60 m |
| Motorista na batida | `sedan` e `picape`: 25% do dano do veículo. `moto` e `bicicleta`: 60%, e cai acima de 12 m/s |
| Atropelar com `sedan` ou `picape` | O Afogado leva `v × 12` de dano e é derrubado. O veículo perde 6 de vida e 15% da velocidade (`inchado`: 15 de vida e 30%; `blindado`: 12 e 20%) |
| Atropelar com `moto` | O Afogado leva `v × 8`. A moto perde 12 de vida e 40% da velocidade; acima de 14 m/s o piloto cai |
| `bicicleta` contra Afogado | Não atropela: o jogador cai e leva 5 de dano |
| Atropelar `inchado` | A poça nasce no lugar; o veículo protege o motorista |
| Vida abaixo de 50% | Fumaça clara; velocidade máxima ×0,8 |
| Vida abaixo de 20% | Fumaça escura; o motor engasga (corta por 0,5 s a cada 6 a 10 s) |
| Vida 0 | O motor morre. Não explode. Conserta-se no lugar |
| Pneu furado | 10% de chance em batida acima de 12 m/s e ao passar em `cerca-farpada`. Velocidade máxima ×0,6 até trocar |

### 8.3 Conserto e combustível
| Ação | Precisa | Efeito | Tempo |
|---|---|---|---|
| Conserto de campo | `kit-de-reparo-de-veiculo` + `chave-inglesa` | +40 de vida | 6 s |
| Conserto na base | Veículo a até 10 m de uma `bancada-mecanica` + `chave-inglesa` | +10 de vida por `sucata` | 2 s por sucata |
| Trocar pneu | `pneu` + `chave-inglesa` | Tira o pneu furado | 8 s |
| Trocar bateria | `bateria` | Veículo achado sem bateria (30% dos carros extras) passa a ligar | 4 s |
| Abastecer | `gasolina` na mochila ou no porta-malas | +1 litro por unidade | 1 s por litro |
| Tirar gasolina | `mangueira` + carro abandonado ou veículo próprio | +1 `gasolina` por litro | 2 s por litro |
| Bomba ou tanque (`20-mapa.md` §7.2) | Bomba manual, sem energia. Enche o veículo ao lado ou vira `gasolina` na mochila. Barulho de 10 m | Reserva mínima: 5 L · baixa: 20 L · média: 40 L · alta: 80 L. Não repõe | 2 s por litro |

Tanque vazio: o veículo para e pode ser empurrado a 1 m/s (`moto` e `bicicleta`).

## 9. Construção

Grade do plano mestre: 2 m na horizontal, 3 m por andar. **Célula** = quadrado de 2 × 2 m. **Aresta** = lado de uma célula (2 m de largura por 3 m de altura). As casas do mapa usam as mesmas peças.

### 9.1 As 24 peças
| id | O que é | Onde encaixa | Custo | Vida |
|---|---|---|---|---|
| `fundacao-de-madeira` | Estrado de 0,5 m que nivela o chão | célula | 4 `madeira`, 8 `prego` | 480 |
| `fundacao-de-concreto` | Base de alvenaria de 0,5 m | célula | 6 `tijolo`, 1 `cimento` | 900 |
| `piso-de-madeira` | Piso do andar de cima ou laje | célula | 3 `madeira`, 6 `prego` | 320 |
| `piso-de-metal` | Piso reforçado | célula | 2 `chapa-de-metal`, 6 `parafuso` | 500 |
| `parede-de-madeira` | Parede cheia | aresta | 4 `madeira`, 8 `prego` | 400 |
| `parede-de-metal` | Parede cheia | aresta | 3 `chapa-de-metal`, 8 `parafuso` | 600 |
| `parede-de-tijolo` | Parede cheia | aresta | 10 `tijolo`, 1 `cimento` | 900 |
| `meia-parede-de-madeira` | Mureta de 1,5 m; atira-se por cima | aresta | 2 `madeira`, 4 `prego` | 240 |
| `janela-de-madeira` | Parede com janela de vidro | aresta | 3 `madeira`, 8 `prego`, 1 `vidro` | 320 |
| `janela-de-metal` | Parede com janela gradeada; atira-se por ela | aresta | 3 `chapa-de-metal`, 8 `parafuso`, 1 `arame` | 500 |
| `vao-de-madeira` | Parede com vão de porta | aresta | 3 `madeira`, 6 `prego` | 350 |
| `vao-de-metal` | Parede com vão de porta | aresta | 2 `chapa-de-metal`, 6 `parafuso` | 550 |
| `porta-de-madeira` | Porta; abre e tranca por dentro | dentro de um vão | 3 `madeira`, 4 `prego`, 1 `sucata` | 290 |
| `porta-de-metal` | Porta reforçada | dentro de um vão | 2 `chapa-de-metal`, 2 `sucata`, 4 `parafuso` | 500 |
| `portao-de-garagem` | Portão de 4 m; passa veículo | 2 arestas seguidas | 4 `chapa-de-metal`, 2 `engrenagem`, 2 `cano` | 600 |
| `escada-de-madeira` | Sobe um andar (3 m) | 2 células seguidas | 6 `madeira`, 12 `prego` | 320 |
| `escada-de-mao` | Escada vertical. Afogados não sobem | aresta | 3 `madeira`, 6 `prego` | 100 |
| `rampa-de-madeira` | Sobe 0,5 m; põe veículo sobre a fundação | célula | 4 `madeira`, 8 `prego` | 400 |
| `telhado-de-madeira` | Cobertura inclinada; abriga da chuva | célula | 3 `madeira`, 6 `prego` | 290 |
| `telhado-de-metal` | Cobertura reforçada | célula | 2 `chapa-de-metal`, 6 `parafuso` | 400 |
| `cerca-de-madeira` | Cerca de 1,5 m | aresta | 2 `madeira`, 4 `prego` | 190 |
| `cerca-de-arame` | Alambrado de 2 m; vê-se e atira-se através | aresta | 2 `arame`, 1 `cano` | 200 |
| `cerca-farpada` | Fere 5/s e deixa 50% mais lento quem encosta | aresta | 2 `arame-farpado`, 1 `cano` | 220 |
| `barricada` | Tábuas cruzadas; fecha um vão, uma janela ou uma aresta livre | aresta ou vão | 3 `madeira`, 6 `prego` | 560 |

### 9.2 As 10 estruturas funcionais
Ocupam 1 célula (a `cama` e a `bancada-mecanica`, 2). Contam no teto de peças.

| id | Custo | Vida | Efeito | Limite |
|---|---|---|---|---|
| `bau` | 6 `madeira`, 10 `prego`, 1 `sucata` | 150 | Guarda 60 kg | 6 por terreno |
| `cama` | 4 `madeira`, 6 `pano`, 8 `prego` | 100 | Dormir (1.6), gravar, ponto de retorno. Pede telhado em cima | 1 por terreno |
| `fogueira` | 4 `lenha`, 2 `sucata` | 80 | Cozinha e ferve água. Luz de 8 m. Queima 1 `lenha` a cada 4 min. Apaga na chuva sem telhado | 2 por terreno |
| `bancada` | 8 `madeira`, 12 `prego`, 2 `sucata` | 200 | Libera as receitas de `bancada` | 1 por terreno |
| `bancada-mecanica` | 4 `chapa-de-metal`, 2 `engrenagem`, 12 `parafuso`, 1 `motor-pequeno` | 300 | Libera as receitas de `bancada-mecanica` e o conserto de veículo a 10 m. Pede uma `bancada` no mesmo terreno | 1 por terreno |
| `coletor-de-chuva` | 2 `chapa-de-metal`, 4 `plastico`, 2 `cano` | 120 | Na chuva: 1 `agua-suja` a cada 30 s (tempestade: 15 s). Guarda 10. Pede céu aberto. Já vem com as garrafas | 4 por terreno |
| `purificador` | 2 `cano`, 4 `plastico`, 2 `sucata`, 1 `filtro-de-carvao` | 120 | 1 `agua-suja` vira 1 `agua-limpa` a cada 60 s; fila de 5. Ao lado de um coletor, puxa a água sozinho. Troca de filtro a cada 20 garrafas | 2 por terreno |
| `gerador` | 1 `motor-pequeno`, 1 `bateria`, 4 `sucata`, 4 `fio-eletrico` | 200 | Queima 1 `gasolina` a cada 6 min. Liga até 6 holofotes a 16 m e dobra a velocidade da `bancada-mecanica`. Barulho de 35 m | 1 por terreno |
| `holofote` | 1 `lampada`, 2 `fio-eletrico`, 2 `sucata`, 1 `cano` | 80 | Pede `gerador` ligado. Cone de luz de 30 m. Afogados no cone ficam 20% mais lentos e visíveis como de dia | 6 por terreno |
| `armadilha-de-espinhos` | 4 `madeira`, 10 `prego`, 1 `arame` | 12 acionamentos | Afogado que pisa leva 40 de dano e fica 50% mais lento por 3 s. Jogador leva 10. Rearma com 2 `madeira` | 12 por terreno |

### 9.3 Regras do modo construção
| Regra | Valor |
|---|---|
| Entrar | Com o `martelo` na mochila, dentro de um dos 4 terrenos de base (glossário). Emite `modo` com `'construcao'` |
| Onde | Só dentro do terreno. A grade é alinhada ao terreno, não ao mundo |
| Teto | 400 peças por terreno, somando peças e estruturas |
| Altura | Térreo, 1 andar e cobertura (até 6,5 m de piso) |
| Apoio | Toda peça toca o chão, uma fundação ou outra peça. Piso e telhado pedem uma parede de apoio a até 2 células (4 m). Peça que perde o apoio é desmontada sozinha |
| Colocar | 1 s por peça, barulho de 15 m. Os materiais saem da mochila e dos baús do terreno |
| Bloqueios | Não coloca com Afogado perseguindo a menos de 15 m; nem em cima do jogador, de veículo ou de Afogado |
| Desmontar | 1,5 s, barulho de 20 m. Devolve 50% do custo, arredondado para baixo, vezes a fração de vida da peça. Sempre pelo menos 1 do material principal |
| Consertar | Com `martelo`: 1 unidade do material principal repõe 100 de vida. 1 s |
| Melhorar | Trocar madeira por metal ou tijolo no lugar: paga a peça nova e recebe 50% da antiga |
| Peças do mapa | Portas, janelas, móveis e cercas do mapa desmontam-se com `pe-de-cabra` ou `serrote` e devolvem 25%. Paredes e pisos do mapa não saem. No save: até 600 peças removidas |
| Destruída por Afogado | A peça some e deixa 25% do custo no chão |
| Sair do modo | Botões em `40-controles-e-telas.md`. O jogo não pausa no modo construção |
| Graça | Afogados não surgem dentro do terreno. Entram andando se houver passagem ou se abrirem uma |

### 9.4 Ataque à base em noite de chuva
| Regra | Valor |
|---|---|
| Condição | Chuva entre 22h e 6h, jogador dentro de um terreno com 10 peças ou mais (ou dormindo nele), capítulo 2 em diante |
| Chance | 50% por noite de chuva; 100% em tempestade. No máximo 1 por noite |
| Graça | Nenhum ataque na primeira noite depois de montar a primeira `cama` |
| Aviso | 30 s antes: trovão, gritos ao longe e texto no HUD. Se o jogador dorme, acorda |
| Tamanho | `8 + 2 × capítulo + peças do terreno ÷ 40` (a última parte vale no máximo 10). Cap. 2 com 80 peças: 14. Cap. 6 com 400 peças: 30 |
| Ondas | 3 ondas iguais, com 40 s entre elas |
| Direções | Cap. 2 e 3: um lado. Cap. 4 e 5: dois lados. Cap. 6: três lados |
| Alvo | O jogador. No caminho, batem na peça que barra a passagem; entre duas, na de menos vida |
| Dano às peças | O dano do tipo por golpe. `inchado` ×2, `blindado` ×1,5. Um `andarilho` derruba uma `porta-de-madeira` em 25 s; seis juntos, em 4 s |
| Defesas | `cerca-farpada` e `armadilha-de-espinhos` ferem. `holofote` atrasa. `escada-de-mao` recolhida isola o andar de cima |
| Acaba quando | Todos caídos; ou a chuva para; ou amanhece. Os que sobram vão embora |
| Jogador ausente | Nada acontece. A base não é simulada com o jogador longe |
| Espólio | Desde a 0.12.0, quem aguenta as 3 ondas acha material e munição largados junto ao terreno |
| Se o jogador morrer | Volta na `cama`, se ela estiver inteira. O ataque termina |

## 10. Fabricação

Fabrica-se pela aba da mochila. "Mãos" = em qualquer lugar. As outras pedem estar a até 3 m da estrutura. A ferramenta exigida não se gasta. Com a mochila aberta o mundo para (decisão de `40-controles-e-telas.md`): fabricar avança o relógio do jogo pelo tempo da receita, e `fome` e `sede` caem junto. Não se fabrica com Afogado perseguindo a menos de 15 m. A coluna "Cap." diz a partir de quando a receita aparece na lista.

### 10.1 Água e comida
| id | Resultado | Ingredientes | Bancada | Ferramenta | Tempo (s) | Cap. |
|---|---|---|---|---|---|---|
| `rec-agua-fervida` | 1 `agua-limpa` | 1 `agua-suja` | `fogueira` | `panela` | 10 | 1 |
| `rec-agua-pastilha` | 1 `agua-limpa` | 1 `agua-suja`, 1 `pastilha-purificadora` | mãos | - | 2 | 1 |
| `rec-soro-caseiro` | 1 `soro-caseiro` | 1 `agua-limpa`, 1 `rapadura` | mãos | - | 4 | 1 |
| `rec-arroz-e-feijao` | 1 `prato-de-arroz-e-feijao` | 1 `arroz-cru`, 1 `lata-de-feijao`, 1 `agua-limpa` | `fogueira` | `panela` | 15 | 1 |
| `rec-mandioca-cozida` | 2 `mandioca-cozida` | 2 `mandioca`, 1 `agua-limpa` | `fogueira` | `panela` | 12 | 1 |
| `rec-sopa-quente` | 1 `sopa-quente` | 1 `lata-de-milho`, 1 `carne-seca`, 1 `agua-limpa` | `fogueira` | `panela` | 15 | 1 |
| `rec-carvao` | 2 `carvao` | 3 `lenha` | `fogueira` | - | 20 | 1 |

### 10.2 Remédio
| id | Resultado | Ingredientes | Bancada | Ferramenta | Tempo (s) | Cap. |
|---|---|---|---|---|---|---|
| `rec-atadura` | 2 `atadura` | 2 `pano`, 1 `alcool` | mãos | - | 4 | 1 |
| `rec-tala` | 1 `tala` | 1 `madeira`, 2 `pano` | mãos | - | 5 | 1 |
| `rec-pomada-de-ervas` | 1 `pomada-de-ervas` | 3 `ervas-medicinais`, 1 `alcool` | `fogueira` | `panela` | 10 | 1 |
| `rec-remedio-estomago` | 1 `remedio-estomago` | 2 `ervas-medicinais`, 1 `carvao` | `fogueira` | `panela` | 8 | 2 |
| `rec-kit-medico` | 1 `kit-medico` | 3 `atadura`, 1 `analgesico`, 1 `alcool`, 1 `fita-adesiva` | `bancada` | - | 10 | 2 |

### 10.3 Materiais e peças
| id | Resultado | Ingredientes | Bancada | Ferramenta | Tempo (s) | Cap. |
|---|---|---|---|---|---|---|
| `rec-lenha` | 2 `lenha` | 1 `madeira` | mãos | - | 2 | 1 |
| `rec-madeira` | 1 `madeira` | 2 `lenha` | `bancada` | `serrote` | 5 | 1 |
| `rec-corda` | 1 `corda` | 3 `pano` | mãos | - | 5 | 1 |
| `rec-prego` | 10 `prego` | 1 `sucata` | `bancada` | `martelo` | 6 | 1 |
| `rec-arame` | 2 `arame` | 1 `sucata` | `bancada` | `alicate` | 6 | 2 |
| `rec-arame-farpado` | 1 `arame-farpado` | 2 `arame`, 4 `prego` | `bancada` | `alicate` | 8 | 2 |
| `rec-mola` | 2 `mola` | 1 `arame` | `bancada` | `alicate` | 5 | 2 |
| `rec-fio-eletrico` | 2 `fio-eletrico` | 1 `arame`, 1 `plastico` | `bancada` | `alicate` | 6 | 3 |
| `rec-filtro-de-carvao` | 1 `filtro-de-carvao` | 3 `carvao`, 2 `pano`, 1 `plastico` | `bancada` | - | 8 | 2 |
| `rec-polvora` | 6 `polvora` | 2 `carvao`, 1 `adubo` | `bancada` | - | 10 | 2 |
| `rec-parafuso` | 10 `parafuso` | 1 `sucata` | `bancada-mecanica` | - | 6 | 4 |
| `rec-chapa-de-metal` | 1 `chapa-de-metal` | 4 `sucata` | `bancada-mecanica` | - | 10 | 4 |
| `rec-cano` | 1 `cano` | 2 `sucata` | `bancada-mecanica` | - | 8 | 4 |
| `rec-engrenagem` | 1 `engrenagem` | 2 `sucata` | `bancada-mecanica` | - | 8 | 4 |
| `rec-tijolo` | 4 `tijolo` | 1 `cimento`, 1 `agua-suja` | `bancada` | - | 12 | 3 |

### 10.4 Ferramentas e equipamento
| id | Resultado | Ingredientes | Bancada | Ferramenta | Tempo (s) | Cap. |
|---|---|---|---|---|---|---|
| `rec-martelo` | 1 `martelo` | 1 `madeira`, 2 `sucata` | mãos | - | 6 | 1 |
| `rec-capa-de-chuva` | 1 `capa-de-chuva` | 6 `plastico`, 2 `fita-adesiva` | mãos | - | 8 | 1 |
| `rec-lanterna` | 1 `lanterna` | 1 `lampada`, 1 `plastico`, 1 `fio-eletrico`, 1 `pilha` | `bancada` | - | 8 | 2 |
| `rec-gazua` | 2 `gazua` | 1 `arame`, 1 `mola` | `bancada` | `alicate` | 6 | 2 |
| `rec-colete-acolchoado` | 1 `colete-acolchoado` | 6 `pano`, 2 `fita-adesiva`, 2 `plastico` | `bancada` | - | 12 | 2 |
| `rec-kit-de-reparo-de-arma` | 1 `kit-de-reparo-de-arma` | 2 `sucata`, 1 `oleo`, 1 `pano`, 1 `mola` | `bancada` | - | 10 | 2 |
| `rec-silenciador-improvisado` | 1 `silenciador-improvisado` | 1 `cano`, 2 `pano`, 1 `fita-adesiva`, 1 `plastico` | `bancada` | `serrote` | 10 | 3 |
| `rec-kit-de-reparo-de-veiculo` | 1 `kit-de-reparo-de-veiculo` | 3 `sucata`, 1 `oleo`, 2 `fita-adesiva`, 4 `parafuso` | `bancada` | `chave-inglesa` | 12 | 2 |
| `rec-mochila-de-trilha` | 1 `mochila-de-trilha` | 1 `mochila-escolar`, 6 `pano`, 2 `corda`, 2 `fita-adesiva` | `bancada` | - | 15 | 3 |

### 10.5 Armas e arremessáveis
| id | Resultado | Ingredientes | Bancada | Ferramenta | Tempo (s) | Cap. |
|---|---|---|---|---|---|---|
| `rec-bastao` | 1 `bastao` | 2 `madeira`, 6 `prego`, 1 `fita-adesiva` | mãos | - | 6 | 1 |
| `rec-garrafa-incendiaria` | 1 `garrafa-incendiaria` | 1 `garrafa-vazia`, 1 `gasolina`, 1 `pano` | mãos | `isqueiro` | 4 | 2 |
| `rec-garrafa-incendiaria-alcool` | 1 `garrafa-incendiaria` | 1 `garrafa-vazia`, 2 `alcool`, 1 `pano` | mãos | `isqueiro` | 4 | 2 |
| `rec-isca-sonora` | 1 `isca-sonora` | 1 `despertador`, 1 `fita-adesiva`, 1 `sucata` | mãos | - | 5 | 2 |
| `rec-isca-sonora-eletrica` | 2 `isca-sonora` | 1 `circuito`, 1 `pilha`, 1 `plastico` | `bancada` | - | 8 | 3 |
| `rec-arma-de-cano` | 1 `arma-de-cano` | 2 `cano`, 1 `madeira`, 1 `mola`, 2 `fita-adesiva` | `bancada` | `serrote` | 15 | 2 |
| `rec-besta` | 1 `besta` | 3 `madeira`, 1 `corda`, 1 `mola`, 2 `sucata` | `bancada` | `serrote` | 15 | 2 |
| `rec-lanca-chamas` | 1 `lanca-chamas` | 2 `cano`, 1 `botijao-pequeno`, 1 `motor-pequeno`, 4 `fita-adesiva`, 2 `fio-eletrico` | `bancada-mecanica` | `chave-inglesa` | 30 | 4 |

### 10.6 Munição
| id | Resultado | Ingredientes | Bancada | Ferramenta | Tempo (s) | Cap. |
|---|---|---|---|---|---|---|
| `rec-virote` | 4 `virote` | 1 `madeira`, 1 `sucata` | `bancada` | - | 6 | 2 |
| `rec-cartucho-12` | 4 `cartucho-12` | 2 `polvora`, 1 `plastico`, 1 `sucata` | `bancada` | - | 8 | 2 |
| `rec-municao-9mm` | 10 `municao-9mm` | 2 `polvora`, 1 `sucata` | `bancada-mecanica` | - | 8 | 4 |
| `rec-municao-38` | 6 `municao-38` | 2 `polvora`, 1 `sucata` | `bancada-mecanica` | - | 8 | 4 |
| `rec-municao-762` | 5 `municao-762` | 3 `polvora`, 1 `sucata` | `bancada-mecanica` | - | 10 | 4 |
| `rec-municao-556` | 10 `municao-556` | 3 `polvora`, 1 `sucata` | `bancada-mecanica` | - | 10 | 5 |
| `rec-combustivel-de-lanca` | 1 `combustivel-de-lanca` | 3 `gasolina`, 1 `oleo` | `bancada-mecanica` | - | 8 | 4 |

Não se fabricam: `granada`, `granada-40`, armas de fábrica, remédios de farmácia (`antibiotico`, `analgesico`, `adrenalina`), `cimento`, `vidro`, `bateria`, `motor-pequeno`, `pneu`, `circuito`, `lampada`, `pilha`. Isso mantém o saque necessário até o fim.

## 11. Progressão

O que o jogador deve ter ao **fim** de cada capítulo, jogando na dificuldade `normal`. É o alvo do equilíbrio: se o teste mostrar menos, o saque da região está magro; se mostrar mais, está gordo.

| Cap. | Tempo somado | Armas | Munição em estoque | Veículo | Base | Mochila e roupa | Água |
|---|---|---|---|---|---|---|---|
| 1 `comboio` | 1 h (dia 3) | `pe-de-cabra`, `bastao`, `pistola` | 24 de 9 mm | `bicicleta` | `lote-sitio`: 1 cômodo de madeira (cerca de 20 peças), `cama`, `fogueira`, 1 `bau` | 20 kg; `capa-de-chuva` | Fervida, 2 garrafas limpas |
| 2 `entroncamento` | 2,5 h (dia 7) | + `facao`, `revolver`, `besta`, `arma-de-cano`, `isca-sonora` | 40 de 9 mm, 18 de .38, 8 cartuchos, 10 virotes | `moto` | `lote-sitio` ou `lote-campo`: 60 peças, `bancada`, `coletor-de-chuva`, `purificador` (destravado em `c2-o3`), cerca em volta | `mochila-escolar` (30 kg), `colete-acolchoado` | Coletor + purificador, 5 limpas |
| 3 `santa-aurora` | 4,5 h (dia 12) | + `machado`, `submetralhadora`, `escopeta`, `rifle-de-caca`, `garrafa-incendiaria` | 90 de 9 mm, 20 cartuchos, 15 de 7,62 | `sedan` | `lote-estacionamento` ou anterior: 120 peças, 2 purificadores, 4 armadilhas, 2 baús | `mochila-de-trilha` (40 kg), `botas-de-borracha` | Água deixa de ser urgência e vira logística: filtros e garrafas |
| 4 `ferro-e-fumaca` | 6,5 h (dia 17) | + `lanca-chamas`; munição passa a ser fabricada | 120 de 9 mm, 30 cartuchos, 25 de 7,62, 3 cilindros | `picape` | `lote-patio` ou anterior: 200 peças, térreo de metal, `bancada-mecanica`, `gerador`, 2 holofotes, `portao-de-garagem` | 40 kg, `capacete-de-obra` | 10 limpas em estoque |
| 5 `quarentena` | 8,5 h (dia 22) | + `fuzil`, `lanca-granadas`, `granada` | 150 de 5,56, 6 granadas de 40 mm, 3 granadas | `picape` com 40 L de reserva | 280 peças, 2 andares, cerca farpada, 4 holofotes | `mochila-militar` (50 kg), `colete-balistico` | 15 limpas |
| 6 `agua-parada` | 10 h (dia 25); faixa aceita: 8 a 12 h | Tudo. Jogo zerável com `fuzil` + `escopeta` + corpo a corpo | 200 de 5,56, 40 cartuchos, 30 de 7,62 | Qualquer um; a subida da Serra pede `picape` ou `moto` | Base não cresce: o capítulo é uma expedição de 2 dias | 50 kg, 3 `kit-medico`, 2 `antibiotico` | 8 limpas na mochila para a subida |

**Alvos de combate** (dificuldade `normal`)
| Medida | Alvo |
|---|---|
| Golpes de `bastao` para derrubar um `andarilho` | 3 (2 com um carregado) |
| Tiros de `pistola` no tronco para um `andarilho` | 3; na cabeça, 1 |
| Golpes de `andarilho` que o jogador aguenta com vida cheia | 10 |
| Tiros de `fuzil` no tronco para um `blindado` | 10; nas pernas, 5 |
| Uma horda do capítulo gasta | Cerca de 60% da munição em estoque do alvo acima, se enfrentada só a tiro |
| Uma ida de saque (20 min) rende | 8 a 14 kg de itens úteis |

## 12. Morte, retorno e dificuldade

### 12.1 Morte e retorno
| Regra | Valor |
|---|---|
| Morre quando | `vida` chega a 0 |
| Tela | Sem sangue: a tela escurece e enche de água. Mostra dia, causa e dias vivos. Ignora botões por 500 ms. Opções em `40-controles-e-telas.md` |
| Onde volta | Na última `cama` em que dormiu, se ela ainda existir. Senão, no ponto de retorno do capítulo (definido em `10-historia.md` e `20-mapa.md`) |
| Com que barras | `vida` 60, `fome` 50, `sede` 50, `folego` 100. Sem ferimentos |
| Relógio | Avança para as 6h do dia seguinte. A chuva é zerada |
| Itens | Tabela da seção 6 e linha "Na morte" abaixo |
| Veículo | Fica onde estava, com o porta-malas intacto |
| Mundo | Base, baús, contêineres abertos e história ficam como estavam. Afogados e hordas reiniciam; nenhum a menos de 30 m |
| Dias vivos | Zera. O maior valor fica nas preferências (`agua-parada.prefs.v1`) |
| Save | A partida é gravada no instante da morte, já com a mochila caída. Sair e voltar não desfaz a morte |
| Depois de voltar | O jogo volta pausado com "Ⓐ para seguir" (regra do Console) |

### 12.2 Dificuldade
Escolhida ao criar a partida. Pode ser baixada pela pausa a qualquer hora; subir, não.

| Multiplicador | `leve` | `normal` | `dura` |
|---|---|---|---|
| Dano recebido | ×0,6 | ×1,0 | ×1,4 |
| Vida dos Afogados | ×0,8 | ×1,0 | ×1,25 |
| Densidade de Afogados e tamanho de horda | ×0,75 | ×1,0 | ×1,25 |
| Alcance de visão e audição dos Afogados | ×0,85 | ×1,0 | ×1,15 |
| Queda de `fome` e `sede` | ×0,7 | ×1,0 | ×1,3 |
| Quantidade no saque | ×1,25 | ×1,0 | ×0,8 |
| Desgaste de armas e peças | ×0,75 | ×1,0 | ×1,25 |
| Chance de `sangramento` e `infeccao` | ×0,5 | ×1,0 | ×1,5 |
| Assistência de mira padrão | forte | normal | normal |
| Ataque à base | 25% (tempestade 50%) | 50% (100%) | 75% (100%) |
| Na morte | Nada se perde | Mochila caída por 3 dias de jogo | Mochila caída por 1 dia de jogo; armas dos atalhos perdem 20% de durabilidade |

O teto de 40 Afogados ativos não muda com a dificuldade.

## 13. Formato das tabelas em `fonte/ativos/dados/`

Cada arquivo é um vetor JSON de objetos com `id`. `Dados` (`02-dados.js`) valida na carga: id único, campos obrigatórios, números com `Number.isFinite`, e toda referência a outro id tem de existir. Campo ausente vale o padrão dito aqui. Nomes de campo curtos, sem acento. `nome` é o texto em pt-BR; traduções entram em `TXT` com a chave `item.<id>`.

### 13.1 `itens.json`
| Campo | Tipo | Obrig. | Significado |
|---|---|---|---|
| `id` | texto | sim | Id da seção 5 |
| `nome` | texto | sim | Nome mostrado |
| `cat` | texto | sim | `comida`, `agua`, `remedio`, `municao`, `material`, `peca`, `ferramenta`, `chave`, `roupa` |
| `peso` | número (kg) | sim | Por unidade |
| `pilha` | inteiro | sim | Unidades por espaço |
| `uso` | objeto | não | `tipo` (`comer`, `beber`, `curar`, `vestir`, `encaixar`), `tempo` (s), `fome`, `sede`, `vida`, `vidaEm` (s, cura ao longo do tempo), `da` (estado que causa), `chance` (0 a 1), `tira` (vetor de estados), `devolve` (id do item que sobra) |
| `lugar` | texto | não | Só roupa: `mochila`, `tronco`, `cabeca`, `pes`, `capa` |
| `bonus` | objeto | não | Só roupa: `carga` (kg), `dano` (multiplicador), `passo` (multiplicador), `chuva` (0 anula), `poca` (0 anula) |
| `usos` | inteiro | não | Ferramenta que se gasta (`isqueiro`: 100) |
| `fixo` | booleano | não | `true` em chaves e `radio-de-pilha`: não larga, não perde |

```json
{ "id": "agua-suja", "nome": "Garrafa de água suja", "cat": "agua", "peso": 0.6, "pilha": 5,
  "uso": { "tipo": "beber", "tempo": 1.5, "sede": 25, "da": "enjoo", "chance": 0.6, "devolve": "garrafa-vazia" } }
```

### 13.2 `armas.json`
| Campo | Tipo | Significado |
|---|---|---|
| `id`, `nome`, `peso` | | Como nos itens. A arma também é item (`Dados.item(id)` devolve `cat: 'arma'`) |
| `tipo` | texto | `corpo`, `fogo`, `arremesso` |
| `dano` | número | Por golpe, por projétil ou no centro da explosão |
| `chumbos` | inteiro | Projéteis por tiro (padrão 1) |
| `cadencia` | número | Tiros por minuto. Em `corpo`: use `golpe` |
| `auto` | booleano | Dispara segurando |
| `pente`, `recarga` | inteiro, s | `recargaPorTiro: true` na `escopeta` |
| `alcance` | m | Alcance útil; em `corpo`, alcance do golpe |
| `disp`, `dispMira` | graus | Sem mirar e mirando |
| `recuo` | graus | Por tiro |
| `barulho` | m | Raio do evento `barulho` |
| `durab` | inteiro | Tiros, golpes ou cargas |
| `municao` | id | Item de munição |
| `deck` | texto | `pistol`, `shotgun`, `smg`, `rifle`, `flamer`, `launcher` ou ausente |
| `cap` | inteiro | Capítulo a partir do qual pode sair em sorteio |
| `fovMira` | graus | Padrão 45 |
| `golpe`, `arco`, `folego` | s, graus, pontos | Só `corpo` |
| `raio`, `duracao`, `espoleta`, `arremesso` | m, s, s, m | Explosão, fogo, isca e arremessáveis |
| `fura` | booleano | Ignora o capacete do `blindado` |

```json
{ "id": "pistola", "nome": "Pistola", "tipo": "fogo", "peso": 0.9, "dano": 28, "cadencia": 240, "auto": false,
  "pente": 12, "recarga": 1.6, "alcance": 30, "dispMira": 1.2, "disp": 3.5, "recuo": 1.5, "barulho": 60,
  "durab": 600, "municao": "municao-9mm", "deck": "pistol", "cap": 1 }
```

### 13.3 `afogados.json`
| Campo | Tipo | Significado |
|---|---|---|
| `id`, `nome` | texto | Id do glossário |
| `vida` | número | |
| `velVagar`, `velPerseguir` | m/s | |
| `dano`, `intervalo`, `alcance` | pontos, s, m | Golpe |
| `visaoDia`, `visaoNoite` | m | |
| `ouvido`, `tetoOuvido` | multiplicador, m | Seção 2 |
| `cap` | inteiro | Capítulo de estreia |
| `escala` | vetor de 3 números | Largura, altura e fundo das partes rígidas em relação ao `andarilho` |
| `cor` | texto hex | Cor por instância |
| `danoPecas` | multiplicador | Contra construção (padrão 1) |
| `saque` | objeto | `cat` (categoria) e `chance` |
| `especial` | objeto | `folegoCorre` e `folegoPara` (s, `corredor`); `poca` com `raio`, `duracao`, `dano` (`inchado`); `grito` com `preparo`, `raio`, `intervalo`, `distancia` (`sirene`); `colete` (multiplicador) e `capacete` (tiros) (`blindado`) |

```json
{ "id": "inchado", "nome": "Inchado", "vida": 180, "velVagar": 0.6, "velPerseguir": 1.8, "dano": 18, "intervalo": 2.0,
  "alcance": 1.6, "visaoDia": 20, "visaoNoite": 10, "ouvido": 0.7, "tetoOuvido": 70, "cap": 3,
  "escala": [1.5, 1.05, 1.6], "cor": "#6f8f7a", "danoPecas": 2,
  "saque": { "cat": "saque-afogado", "chance": 0.2 }, "especial": { "poca": { "raio": 3, "duracao": 10, "dano": 6 } } }
```

A densidade e a mistura por zona ficam em `mapa.json`, de `20-mapa.md`. O tamanho das hordas por capítulo (4.5) fica em `afogados.json` como um objeto à parte: `{ "id": "horda", "tamanho": [0, 0, 12, 16, 20, 26, 30], "levas": 3, "intervalo": 600 }`.

### 13.4 `veiculos.json`
| Campo | Tipo | Significado |
|---|---|---|
| `id`, `nome` | texto | |
| `velMax`, `re` | m/s | |
| `acel` | s | Tempo de 0 à máxima |
| `foraDaEstrada` | multiplicador | Da velocidade máxima |
| `tanque`, `consumo` | L, L/km | 0 na `bicicleta` |
| `barulhoParado`, `barulhoAndando` | m | |
| `carga` | kg | Porta-malas |
| `vida` | número | |
| `lugares` | inteiro | |
| `atropela` | objeto | `dano` (multiplica a velocidade), `perdeVida`, `perdeVel` (0 a 1); ausente = não atropela |
| `protege` | booleano | O veículo recebe os golpes antes do motorista |
| `atiraDentro` | vetor de ids de deck | Armas que se usam ao volante |
| `eixos` | m | Distância entre eixos do modelo arcade |

```json
{ "id": "picape", "nome": "Picape", "velMax": 20, "re": 5, "acel": 10, "foraDaEstrada": 0.85, "tanque": 60, "consumo": 1.6,
  "barulhoParado": 22, "barulhoAndando": 50, "carga": 250, "vida": 450, "lugares": 2, "protege": true,
  "atropela": { "dano": 12, "perdeVida": 6, "perdeVel": 0.15 }, "atiraDentro": ["pistol", "smg"], "eixos": 3.2 }
```

### 13.5 `pecas.json`
Peças e estruturas na mesma tabela.

| Campo | Tipo | Significado |
|---|---|---|
| `id`, `nome` | texto | Ids da seção 9 |
| `classe` | texto | `peca` ou `estrutura` |
| `encaixe` | texto | `celula`, `aresta`, `vao`, `2-arestas`, `2-celulas` |
| `material` | texto | `madeira`, `metal`, `tijolo`, `arame`: escolhe a cor e o som |
| `custo` | vetor de pares `[id, qtd]` | O primeiro par é o material principal (conserto e devolução mínima) |
| `vida` | número | |
| `malha` | texto | Nome da função em `Malhas` |
| `bloqueia` | objeto | `passo`, `tiro`, `visao`, `chuva` (booleanos) |
| `limite` | inteiro | Máximo por terreno (só estruturas) |
| `funcao` | objeto | Só estruturas: `tipo` (`bau`, `cama`, `fogo`, `bancada`, `coletor`, `purificador`, `gerador`, `luz`, `armadilha`) e os números do efeito |
| `pede` | vetor de textos | `telhado`, `ceu-aberto`, `gerador`, `bancada` |

```json
{ "id": "parede-de-madeira", "nome": "Parede de madeira", "classe": "peca", "encaixe": "aresta", "material": "madeira",
  "custo": [["madeira", 4], ["prego", 8]], "vida": 250, "malha": "parede",
  "bloqueia": { "passo": true, "tiro": true, "visao": true, "chuva": false } }
```

### 13.6 `receitas.json`
| Campo | Tipo | Significado |
|---|---|---|
| `id` | texto | Começa com `rec-` |
| `da` | par `[id, qtd]` | Resultado |
| `usa` | vetor de pares `[id, qtd]` | Ingredientes |
| `bancada` | texto | `maos`, `fogueira`, `bancada`, `bancada-mecanica` |
| `ferramenta` | id | Opcional; não se gasta |
| `tempo` | s | |
| `cap` | inteiro | Capítulo em que aparece na lista |
| `aba` | texto | `agua-e-comida`, `remedio`, `material`, `equipamento`, `arma`, `municao` |

```json
{ "id": "rec-besta", "da": ["besta", 1], "usa": [["madeira", 3], ["corda", 1], ["mola", 1], ["sucata", 2]],
  "bancada": "bancada", "ferramenta": "serrote", "tempo": 15, "cap": 2, "aba": "arma" }
```

### 13.7 `saque.json`
| Campo | Tipo | Significado |
|---|---|---|
| `id` | texto | Categoria (`saque-cozinha`, ...) |
| `sorteios` | par `[mín, máx]` | Quantas vezes sorteia |
| `chance` | 0 a 1 | Chance de o contêiner ter algo (padrão 1) |
| `tabela` | vetor de `[idItem, peso, qtdMín, qtdMáx]` | Os pesos somam 100. `Dados` recusa a tabela se não somarem |

```json
{ "id": "saque-farmacia", "sorteios": [2, 3], "tabela": [["atadura", 22, 1, 3], ["analgesico", 16, 1, 2],
  ["alcool", 14, 1, 2], ["remedio-estomago", 12, 1, 2], ["pastilha-purificadora", 12, 2, 4], ["antibiotico", 8, 1, 1],
  ["tala", 6, 1, 1], ["kit-medico", 4, 1, 1], ["agua-limpa", 4, 1, 1], ["adrenalina", 2, 1, 1]] }
```

### 13.8 Pedidos ao integrador (ainda não estão em `50-arquitetura.md`)
| Pedido | Motivo |
|---|---|
| `Dados.veiculo(id)`, `Dados.peca(id)`, `Dados.saque(id)` | Tabelas 13.4, 13.5 e 13.7 |
| Evento `horda` (x, z, tamanho, estado `'aviso'` \| `'ativa'` \| `'fim'`) | Hud, Som e Base precisam saber (4.5 e 9.4) |
| Evento `estado-jogador` (0, 0, ligado 0 ou 1, id do estado) | Hud mostra `sangramento`, `fratura`, `infeccao`, `enjoo`, `encharcado` |
| Save de `sobrevivencia`: acrescentar `e` (estados ativos com o tempo restante) e `d` (dificuldade) | Seções 1.4 e 12.2 |
| Save de `inventario`: acrescentar `r` (roupa vestida) e `c` (mochila caída: x, z, dia, itens) | Seções 5.9 e 6 |
| Save de `base`: baús e estado das estruturas (lenha, filtro, gasolina, água) junto das peças | Seção 9.2 |
| Save de `saque`: lista de até 600 peças do mapa removidas | Seção 9.3 |
| `Afogados.surgirHorda(x, z, n, direcao)` | História e Base disparam hordas |
| Glossário: acrescentar os estados (`sangramento`, `fratura`, `infeccao`, `enjoo`, `encharcado`), as dificuldades (`leve`, `normal`, `dura`) e apontar este documento como dono dos ids de itens, receitas, peças, estruturas e categorias de saque | Regra do glossário: id novo entra lá no mesmo commit |

## 14. Respostas aos outros planos

Números que `10-historia.md`, `20-mapa.md` e `40-controles-e-telas.md` deixaram para este documento.

| Pergunta | De onde | Resposta |
|---|---|---|
| Estrutura de purificar água destravada em `c2-o3` | história | `purificador`. Só aparece na lista de construção depois de `c2-o3` |
| Bancada de oficina de `c4-o1` | história | A `garagem-da-frota` (a oficina do Tião) tem uma `bancada-mecanica` do mapa. Depois de `c4-o1`, a `bancada-mecanica` entra na lista de construção |
| Bancadas do mapa | mapa | Bancada ou fogueira que exista num prédio do mapa funciona igual à da base, sem baús |
| Horda da chuva marcada de `c2-o5` | história | 12 Afogados, só `andarilho` e `corredor`. Só nasce se o jogador estiver ao ar livre |
| Horda do corte do portão em `c4-o6` | história | 20 Afogados em 3 levas, aos 15, 45 e 75 s do corte. Em dia de chuva: 36 (o teto de 40 manda). O maçarico faz barulho de 70 m contínuo |
| Horda da crista em `c6-a3` | história | Mantém 30 ativos por 3 min, repondo os caídos a 2 por segundo, até 70 no total. No fim, os que sobram são levados pela água |
| Queda da densidade com `f-registro-fechado` e `f-fim-comportas` | história | Tabela 4.3: ×0,7 na `cidade`; ×0,5 em tudo e fim das hordas de chuva |
| Peso de `cilindro-de-gas` e `carga-de-demolicao` | história | 70 kg e 8 kg (5.8) |
| Água funda do Rio Corisco | mapa | Até 0,6 m: velocidade ×0,6 e `encharcado`. Acima de 0,6 m: 10 de dano/s e, depois de 3 s, o jogador é devolvido à margem de onde veio. Veículo para ao entrar e perde 20 de vida/s. Afogados atravessam andando pelo fundo |
| Velocidade na estrada de terra | mapa | Tabela 8.1 |
| Peça que falta em veículo "quebrado" | mapa | Tabela 8.1 |
| Litros das classes de reserva e regra das bombas | mapa | Tabela 8.3 |
| Itens de cada categoria de saque | mapa | Seção 7 |
| Distância de interação | controles | 2,5 m do centro do jogador, com o alvo dentro de 30° da mira. Veículo e porta-malas: 3 m |
| Farol manual | controles | Não há. Farol automático (8.1) |
| Lanterna | controles | Item de atalho, liga e desliga com `atirar`. Gasta 1 `pilha` a cada 10 min acesa |
| Zoom por arma ao mirar | controles | Campo `fovMira` (13.2): 45° em tudo, 20° no `rifle-de-caca`, 15° no `binoculo` |
| `unlocked` do deck | controles | Só as armas dos atalhos (3.3) |
| Mundo parado com a mochila aberta | controles | Aceito. Fabricar cobra tempo de jogo (seção 10). Dormir cobra o tempo de 1.6 |
| Dificuldade | controles | 3 níveis, escolhidos em "Novo jogo", guardados na partida (12.2) |
| "Voltar ao último ponto salvo" na pausa | controles | Só existe na dificuldade `leve`. Na `normal` e na `dura` o item sai, senão anularia a mochila caída. A partida é gravada no instante da morte |
| Botão da tela de morte | controles | O rótulo deve ser "Voltar para a cama" ou "Voltar ao ponto do capítulo": a morte não recarrega o save (12.1) |
| Texto da causa da morte | controles | Ids de causa, texto em `TXT`: `afogado`, `fome`, `sede`, `chuva`, `queda`, `fogo`, `explosao`, `veiculo`, `agua-contaminada`, `sangramento`, `infeccao`, `enjoo` |
| O que se perdeu, na tela de morte | controles | "Nada" (`leve`) ou "Sua mochila ficou em <zona>, por <n> dias" |

**Pontos em aberto, para o integrador decidir**
| Ponto | Situação |
|---|---|
| Primeiro `sedan` | O mapa põe um `sedan` sem combustível no comboio (cap. 1) e um tambor de 5 L no sítio. A história chama o `sedan` do cap. 3 de primeiro veículo a motor. A progressão da seção 11 segue a história. Se o mapa ficar como está, o jogador esperto dirige no cap. 1 por 5 km |
| `saque-arsenal` no paiol | Este documento pede o `cartao-da-quarentena` para abrir. A história pode querer outra trava |
| Itens de história | Com os 12 de `10-historia.md`, o total vai a 103 itens, acima dos cerca de 90 do plano mestre. Os de sorteio e fabricação são 91 |
