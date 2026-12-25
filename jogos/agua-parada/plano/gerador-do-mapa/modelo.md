# Água Parada · Mapa

O Vale do Corisco em números: regiões, relevo, estradas, pontos de interesse, terrenos de base, arquétipos de prédio e o formato de `mapa.json`. Quem manda é o [`00-plano-mestre.md`](00-plano-mestre.md). Nomes e ids vêm do [`05-glossario.md`](05-glossario.md). Itens, números de Afogados e de veículos são do `30-sistemas.md`. Enredo é do `10-historia.md`.

Todas as coordenadas deste documento foram conferidas por roteiro: nada fora de −1024 a +1024, cada ponto de interesse dentro da sua zona, nenhuma estrada cruza o rio fora das pontes, nenhum trecho ou ponto invade um terreno de base.

## 1. Visão geral

### 1.1 Convenção de coordenadas
- 1 unidade = 1 m. X cresce para leste, Z cresce para o **sul**, Y para cima. Origem no centro do mapa. Escreve-se `(x, z)`.
- O mapa vai de −1024 a +1024 nos dois eixos. Norte é Z negativo.
- Tudo o que é construído se alinha à grade de 2 m: coordenadas de lotes e prédios são sempre pares.

### 1.2 Grade de pedaços
O mapa tem 32 × 32 pedaços de 64 m. O pedaço `(cx, cz)` vai de 0 a 31 em cada eixo. `(0, 0)` é o canto noroeste.

| Conta | Fórmula |
|---|---|
| Ponto para pedaço | `cx = Math.floor((x + 1024) / 64)`, `cz = Math.floor((z + 1024) / 64)` |
| Canto noroeste do pedaço | `x0 = cx * 64 - 1024`, `z0 = cz * 64 - 1024` |
| Índice único | `i = cz * 32 + cx` (0 a 1023) |
| Célula de 2 m dentro do pedaço | `gx = Math.floor((x - x0) / 2)`, `gz = Math.floor((z - z0) / 2)` (0 a 31) |

Exemplos: o início `(-760, 700)` fica no pedaço `(4, 26)`. A Ponte Velha `(-60, 200)` fica em `(15, 19)`. A represa `(-80, -880)` fica em `(14, 2)`.

### 1.3 Desenho do mapa
Norte em cima. Cada caractere vale 32 m na horizontal e 64 m na vertical (uma linha = uma fileira de pedaços). A coluna 0 começa em `x = -1024` e a coluna 32 em `x = 0`. A linha 0 começa em `z = -1024` e a linha 16 em `z = 0`.

```
{{MAPA}}
```

| Símbolo | Significado | Símbolo | Significado |
|---|---|---|---|
| `.` | `ermo` | `~` | Rio Corisco |
| `r` | `rodovia` | `w` | Reservatório |
| `v` | `vila` | `^` | Escarpa ou morro que não se sobe |
| `c` | `cidade` | `=` | Rodovia |
| `i` | `industrial` | `-` | Rua |
| `q` | `quarentena` | `:` | Estrada de terra |
| `s` | `serra` | `x` `X` | Ponte caída da rodovia (sem passagem) |
| `@` | Início do jogo | `1` | Ponte Velha |
| `A` `B` `C` `D` | `lote-sitio`, `lote-campo`, `lote-estacionamento`, `lote-patio` | `2` | Túnel do Mirante |
| `T` `M` `R` | Torre de rádio, mina, represa | `3` | Portão da Serra |

### 1.4 Zonas
`Mundo.zona(x, z)` testa os retângulos abaixo, nesta ordem. O que não cai em nenhum é `ermo`.

| nº | id | Retângulos `x0..x1, z0..z1` | Tamanho |
|---|---|---|---|
| 1 | `rodovia` | `-1024..-380, 460..900` e a faixa `-380..200, 640..780` (encosta no rio na ponte caída) | 644 × 440 m + faixa de 580 × 140 m |
| 2 | `vila` | `-620..-180, 80..440` | 440 × 360 m |
| 3 | `cidade` | `60..620, -140..380` | 560 × 520 m |
| 4 | `industrial` | `400..820, 440..880` | 420 × 440 m |
| 5 | `quarentena` | `380..900, -680..-220` | 520 × 460 m |
| 6 | `serra` | `-1024..40, -1024..-400` | 1064 × 624 m |
| 0 | `ermo` | o resto | cerca de 55% do mapa |

Os três bloqueios ficam no `ermo`, na fronteira entre duas zonas. Assim `entrou-zona` só dispara depois de o jogador passar pelo bloqueio.

### 1.5 O que impede de sair do caminho
| Barreira | Onde | Como barra |
|---|---|---|
| Rio Corisco | da represa até a borda sul | Não tem vau. Só se cruza pela Ponte Velha. A regra da água funda (dano, afogamento) é do `30-sistemas.md`; o mapa assume que nem jogador nem veículo atravessam |
| Ponte caída da rodovia | `(216, 700)` | Vão de 36 m sem tabuleiro. Nunca abre |
| Morro do Mirante | faixa em `z = -180`, de `x = -90` (margem do rio) até a borda leste | Encostas acima de 50°. Termina em paredão dentro da água. Só o túnel passa |
| Escarpa da Serra | faixa em `z = -380`, da borda oeste até `x = -70` | Paredão de 40 a 60 m. Só a rampa do portão sobe |
| Cânion do rio | o rio entre `z = -868` e `z = -200` | Paredes de 10 a 40 m. Liga a escarpa ao morro e fecha o norte |
| Borda do mapa | faixa de 32 m em toda a volta | Morro íngreme e cerca da quarentena. A rodovia termina em barreiras (`n-borda-oeste`, `n-borda-leste`) |

## 2. Relevo

O terreno vem de `Mundo.altura(x, z)`: mapa macro pintado à mão (64 × 64 amostras, uma a cada 32 m) mais ruído. O ruído é multiplicado por um fator de zona, para as cidades ficarem planas.

### 2.1 Altitude por região
| Zona | Altitude típica (m) | Ruído | Forma |
|---|---|---|---|
| `rodovia` | 30 a 40 | ±3 m | Pasto ondulado. A rodovia corre num aterro plano a 34 m |
| `vila` | 36 | ±0,3 m | Platô plano. Cai 6 m em direção ao rio, fora da zona |
| `cidade` | 32 | ±0,3 m | Plano. Cai 4 m até a margem do rio a oeste |
| `industrial` | 26 | 0 | Terraplanado. O ponto mais baixo habitado |
| `quarentena` | 56 | ±0,5 m | Planalto atrás do Morro do Mirante |
| `serra` | 84 a 150 nos caminhos, picos até 240 | ±6 m | Degraus: bifurcação 84, vila dos mineiros 100, torre 100, mina 120, crista 136, represa 150 |
| `ermo` | 28 a 60, morros até 90 | ±5 m | Pasto, capoeira e morros baixos |

### 2.2 Onde o chão é plano por regra
`Mundo.plano(x, z)` (do `50-arquitetura.md`) devolve 1 dentro destes retângulos e cai para 0 na margem.

| Lugar | Regra |
|---|---|
| Terrenos de base | Altura única no retângulo do lote mais 4 m de margem. Variação zero |
| Lotes de prédio (pontos de interesse e quadras) | Altura única no retângulo do lote. O terreno em volta se ajusta em 4 m |
| Estradas | Perfil suavizado ao longo do trecho. Sem inclinação lateral. Rampa máxima de 25% (só na serra e no túnel) |
| Zonas `vila`, `cidade`, `industrial`, `quarentena` | Ruído quase nulo (tabela acima), para ruas e quadras não precisarem de degraus |

### 2.3 Rio Corisco
O rio é uma linha quebrada. Cada ponto tem a largura da água. O leito é um V raso: 1 m de fundo a 4 m da margem, 3 m no meio. No cânion o fundo tem 2 m.

| Ponto | x | z | Largura (m) | Nível da água (m) | Trecho |
|---|---|---|---|---|---|
| 0 | -80 | -868 | 16 | 96 | Pé da represa |
| 1 | -60 | -700 | 16 | 80 | Cânion, corredeiras |
| 2 | -20 | -500 | 16 | 60 | Cânion |
| 3 | -80 | -300 | 20 | 40 | Cânion, passa atrás da escarpa |
| 4 | -110 | -100 | 24 | 29 | Sai do cânion em `z = -200` (nível 34) |
| 5 | -100 | 20 | 24 | 28 | Várzea entre a Vila e a cidade |
| 6 | -60 | 200 | 24 | 26 | **Ponte Velha** |
| 7 | 20 | 420 | 28 | 24 | Curva para sudeste |
| 8 | 160 | 620 | 32 | 21 | |
| 9 | 216 | 700 | 36 | 20 | **Ponte caída** da rodovia |
| 10 | 300 | 820 | 36 | 18 | Passa a oeste do Distrito (a 50 m ou mais da zona) |
| 11 | 400 | 1024 | 40 | 16 | Sai pela borda sul |

Entre `z = -140` e `z = 380` a água do rio fica entre `x = -122` e `x = 20`. A Vila termina em `x = -180` e a cidade começa em `x = 60`: o rio separa as duas com pelo menos 40 m de margem de cada lado.

### 2.4 Represa e reservatório
| Parte | Onde | Medidas |
|---|---|---|
| Barragem | de `(-180, -880)` a `(20, -880)`, centro em `(-80, -880)` | 200 m de crista, 8 m de largura, coroamento a 150 m. Paredão de 54 m no lado sul |
| Reservatório | `x` de −360 a 200, `z` de −1024 a −900 | Nível 146 m. Água parada, sem corrente. Some na neblina ao norte |
| Vertedouro e comportas | `(-80, -880)`, no meio da crista | 3 comportas de 6 m. É de onde o rio nasce |
| Casa de força | `(-130, -850)`, ao pé, margem oeste | Plataforma a 100 m, ligada à ombreira oeste por escada de 50 m de desnível |
| Captação da CMC | `(-260, -880)`, margem do reservatório | Plataforma a 148 m |

O reservatório cabe em 2 fileiras de pedaços. Um plano de água por pedaço, sem ondas.

### 2.5 Serra e morros
| Elemento | Onde | Altitude | Papel |
|---|---|---|---|
| Escarpa da Serra | `z = -380`, de `x = -1024` a `-70` | pé a 60, topo a 100 a 120 | Fecha a serra. A rampa do portão sobe de 64 a 84 em 80 m |
| Platô da torre | `(-380, -520)`, raio de 30 m | 100 | A torre de 40 m chega a 140 m e se vê do mapa inteiro |
| Morro da mina | atrás de `(-620, -640)` | boca a 120, cume a 220 | A mina entra no morro para noroeste |
| Picos do noroeste | `x < -700`, `z < -760` | 200 a 240 | Fundo de cenário. Não se sobe |
| Morro do Mirante | `z = -180`, de `x = -90` a `1024` | crista a 110 | Separa a cidade (32) da Quarentena (56). O túnel sobe de 40 a 52 em 80 m |

## 3. Estradas

A rede é um grafo: {{NNOS}} nós e {{NTRE}} trechos retos. `Estradas` desenha uma faixa por trecho e arredonda as esquinas. Total: {{KM_ROD}} km de rodovia, {{KM_RUA}} km de rua e {{KM_TERRA}} km de terra.

| Tipo | Largura | Aparência | Observação |
|---|---|---|---|
| rodovia | 12 m | Asfalto, faixa amarela, acostamento | Onde mais há carcaças de carro |
| rua | 6 a 10 m | Asfalto ou paralelepípedo, meio-fio | 10 m nas avenidas |
| terra | 4 a 6 m | Chão batido | Se a velocidade cai na terra, quem diz é o `30-sistemas.md` |
| ruína | 12 m | Ponte sem tabuleiro | Desenhada, mas fora do grafo de caminhos |

### 3.1 Nós
{{NOS}}

### 3.2 Trechos
{{TRECHOS}}

Os três bloqueios são nós: `n-ponte-velha`, `n-tunel-do-mirante` e `n-portao-da-serra`. Enquanto o capítulo não abre, os dois trechos que tocam o nó ficam fechados para o jogador e para os veículos. Não existe outro caminho entre os dois lados (seção 1.5).

Ruas internas das quadras (becos de 4 m entre fundos de lote) não estão no grafo. Nascem da regra de quadra (seção 8).

### 3.3 Tempos de travessia
Pela estrada, sem parar. A pé correndo a 4 m/s, de carro a 20 m/s.

{{TEMPOS}}

Leitura: a pé o mapa inteiro leva de 8 a 12 minutos de corrida, meio dia de jogo. De carro leva 2 minutos, mas o motor chama Afogados o caminho todo. A viagem a pé da base ao saque e de volta fica entre 3 e 8 minutos, dentro da sessão de 15 a 30 minutos do plano mestre.

## 4. Regiões

Nas tabelas de pontos de interesse, perigo vai de 1 (quase vazio) a 5 (o pior do jogo). Onde a última coluna cita um capítulo, é sugestão do mapa: quem decide objetivos é o `10-historia.md`.

### 4.0 Densidade de Afogados
Os números são **Afogados por pedaço de 64 m**, contados nos 9 pedaços em volta do jogador (192 × 192 m). O teto de 40 ativos dá no máximo 4,4 por pedaço. Nenhuma linha passa disso. A horda é um evento à parte e usa as vagas que sobrarem até o teto. Vida, velocidade e regras de surgimento são do `30-sistemas.md`.

| Zona | Período | `andarilho` | `corredor` | `inchado` | `blindado` | `sirene` | Por pedaço | Nos 9 pedaços |
|---|---|---|---|---|---|---|---|---|
| `ermo` | dia | 0,15 | 0 | 0 | 0 | 0 | 0,15 | 1 |
| `ermo` | noite | 0,30 | 0,05 | 0 | 0 | 0 | 0,35 | 3 |
| `ermo` | chuva | 0,60 | 0,10 | 0,05 | 0 | 0 | 0,75 | 7 |
| `rodovia` | dia | 0,40 | 0 | 0 | 0 | 0 | 0,40 | 4 |
| `rodovia` | noite | 0,80 | 0,10 | 0 | 0 | 0 | 0,90 | 8 |
| `rodovia` | chuva | 1,20 | 0,20 | 0,05 | 0 | 0 | 1,45 | 13 |
| `vila` | dia | 0,80 | 0,10 | 0 | 0 | 0 | 0,90 | 8 |
| `vila` | noite | 1,40 | 0,30 | 0,05 | 0 | 0,05 | 1,80 | 16 |
| `vila` | chuva | 2,00 | 0,40 | 0,15 | 0 | 0,05 | 2,60 | 23 |
| `cidade` | dia | 1,40 | 0,30 | 0,15 | 0 | 0,10 | 1,95 | 18 |
| `cidade` | noite | 2,20 | 0,60 | 0,25 | 0 | 0,15 | 3,20 | 29 |
| `cidade` | chuva | 2,80 | 0,70 | 0,40 | 0 | 0,20 | 4,10 | 37 |
| `industrial` | dia | 1,20 | 0,30 | 0,40 | 0 | 0,10 | 2,00 | 18 |
| `industrial` | noite | 1,80 | 0,50 | 0,60 | 0,05 | 0,15 | 3,10 | 28 |
| `industrial` | chuva | 2,10 | 0,60 | 1,00 | 0,10 | 0,20 | 4,00 | 36 |
| `quarentena` | dia | 1,00 | 0,30 | 0,30 | 0,80 | 0,20 | 2,60 | 23 |
| `quarentena` | noite | 1,40 | 0,50 | 0,40 | 1,20 | 0,30 | 3,80 | 34 |
| `quarentena` | chuva | 1,50 | 0,60 | 0,60 | 1,40 | 0,30 | 4,40 | 40 |
| `serra` | dia | 0,80 | 0,40 | 0,50 | 0,20 | 0,20 | 2,10 | 19 |
| `serra` | noite | 1,20 | 0,70 | 0,70 | 0,30 | 0,30 | 3,20 | 29 |
| `serra` | chuva | 1,40 | 0,80 | 1,40 | 0,40 | 0,40 | 4,40 | 40 |

Regras do mapa sobre essa tabela:
- Dentro de um terreno de base e a 30 m do jogador ao retomar a partida, nada surge.
- Um ponto de interesse com perigo 4 ou 5 soma Afogados fixos dentro do prédio (seção 8, campo `guarda`). Eles contam no teto.
- Chuva vale de dia e de noite. Se chover à noite, vale a linha da chuva.

### 4.1 `rodovia` · Rodovia e zona rural
A rodovia corta o sul do vale de oeste a leste, entre pastos, cercas e dois sítios. O jogo começa no comboio parado na pista, em `(-760, 700)`, com o último caminhão capotado (o do jogador). É a região de aprender: pouca gente, muito espaço, saque fraco mas seguro. Para leste a rodovia segue vazia até a ponte caída, onde o jogador vê o Distrito do outro lado do rio sem poder chegar.

| | |
|---|---|
| Tamanho | 644 × 440 m, mais a faixa da rodovia até a ponte caída |
| Marcos de longe | A fila de caminhões do comboio. A cobertura vermelha do Posto do Trevo. Ao norte, a torre da igreja e a caixa-d'água da Vila. Ao fundo, a torre de rádio na serra |
| Construções sorteadas | Cerca de 10 lotes rurais (casa térrea ou galpão), a pelo menos 150 m um do outro |
| Densidade | Linha `rodovia` da tabela 4.0. Carcaças na pista escondem `andarilho` parado |

{{POI_rodovia}}

### 4.2 `vila` · Vila do Entroncamento
Vila pequena de duas ruas que se cruzam na praça. Casas térreas com quintal, comércio na rua principal, um campo de futebol. É a primeira área urbana e ensina a entrar em casas, abrir contêineres e sair antes de escurecer. A rua leste desce até a Ponte Velha, fechada até o cap. 2. A rua norte vira estrada de terra e sobe para a serra.

| | |
|---|---|
| Tamanho | 440 × 360 m |
| Marcos de longe | Torre da igreja (3 andares). Caixa-d'água de 12 m no canto noroeste. Os refletores do campo |
| Construções sorteadas | Cerca de 56 lotes: 70% `casa-terrea`, 20% `sobrado`, 10% `loja` |
| Densidade | Linha `vila`. À noite aparece a primeira `sirene` |

{{POI_vila}}

### 4.3 `cidade` · Santa Aurora
Cidade em grade de 3 avenidas por 3 ruas, com quadras de 120 a 180 m. Sobrados colados, lojas no térreo, a praça da Matriz com o chafariz no centro. Ruas estreitas entre fachadas altas: se ouve antes de se ver. Tem o melhor saque de comida e remédio, e a maior quantidade de `andarilho`. A Rua do Mirante sobe para o túnel ao norte e a Rua da Matriz desce para o Distrito ao sul.

| | |
|---|---|
| Tamanho | 560 × 520 m |
| Marcos de longe | Edifício Aurora (4 andares, o prédio mais alto da cidade). Torre da Matriz. A boca do túnel no morro ao norte |
| Construções sorteadas | Cerca de 120 lotes: 45% `sobrado`, 25% `loja`, 20% `casa-terrea`, 10% `predio` fechado (casca sem interior, só para o horizonte) |
| Densidade | Linha `cidade`. Na chuva chega a 37 nos 9 pedaços |

{{POI_cidade}}

> **Como foi montada (0.6.0).** As posições da tabela são as do plano; as da montagem estão em `gerador-do-mapa/cidades.py` (o hospital, por exemplo, ficou em (222, -27), virado para a rua). Os marcos têm lugar marcado e o resto da rua é preenchido encostando prédio em prédio: uns em que se entra (`predios`), outros fechados (`cascas`), que só têm fachada, volume e colisão.

### 4.4 `industrial` · Distrito Industrial
Galpões grandes, pátios de asfalto e cercas de tela, tudo da CMC ou a serviço dela. Espaços abertos e longos, bons para arma de longo alcance e ruins para se esconder. É onde estão os materiais de construção em volume, a picape e o combustível com mais reserva. O rio passa a oeste, perto o bastante para a chuva encher o lugar de `inchado`.

| | |
|---|---|
| Tamanho | 420 × 440 m |
| Marcos de longe | Chaminé de 36 m da usina de beneficiamento. Os silos ao lado dela. As pilhas de sucata do ferro-velho |
| Construções sorteadas | Cerca de 18 lotes: 60% `galpao`, 25% `oficina`, 15% `loja` |
| Densidade | Linha `industrial`. O `inchado` é o tipo da zona |

{{POI_industrial}}

> **Como foi montado (0.6.0).** Os lugares finais estão em `gerador-do-mapa/cidades.py`: a usina são três galpões lado a lado em z = 588, com a chaminé em (722, 566), os silos e a esteira atrás, e o pátio cercado na frente.

### 4.5 `quarentena` · Zona de Quarentena
Acampamento militar montado num planalto atrás do Morro do Mirante. Fileiras de tendas, contêineres de carga, cercas duplas, torres de luz apagadas. Só se entra pelo túnel. O saque é o melhor do jogo (armas, munição, remédio), guardado por `blindado`. As cercas formam corredores: fugir exige conhecer os portões.

| | |
|---|---|
| Tamanho | 520 × 460 m |
| Marcos de longe | Torres de luz de 12 m. O helicóptero no heliponto. As lonas brancas do hospital de campanha |
| Construções sorteadas | Cerca de 24 `tenda-militar` em 4 fileiras, mais contêineres de carga como objeto |
| Densidade | Linha `quarentena`. Na chuva bate o teto de 40 |

{{POI_quarentena}}

> **Como foi montado (0.10.0).** Os lugares finais estão em `quarentena()`, no `gerador-do-mapa/cidades.py`. Entra-se na tenda do posto, em 22 tendas militares, nas três do hospital, no comando, no galpão da triagem e no paiol; o resto das fileiras são tendas fechadas. O paiol é um abrigo de concreto coberto de terra. O chão pisado das tendas vem de `BATIDO`.

### 4.6 `serra` · Serra do Corisco
A parte alta do vale: estrada de terra em rampa, mata, pedra e as três obras da CMC (torre, mina e represa). Pouca construção e muito desnível. Os caminhos são estreitos e têm barranco de um lado, o que torna o `corredor` e a `sirene` mais perigosos do que a quantidade sugere. O jogo termina aqui, na represa ou na mina.

| | |
|---|---|
| Tamanho | 1064 × 624 m, dos quais cerca de um terço é reservatório e pico que não se sobe |
| Marcos de longe | A torre de rádio com luz vermelha no topo. O paredão da represa. A água parada do reservatório |
| Construções sorteadas | Nenhuma fora dos pontos de interesse |
| Densidade | Linha `serra`. Na chuva o `inchado` dobra |

{{POI_serra}}

**Como ficou (0.11.0).** `serra()` em `cidades.py`. Os prédios em que se entra são `torre-de-radio` (-395, -526), `mineiro-1` a `mineiro-6` ao longo da estrada (-525, -572), `mina-do-corisco` (-638, -645), `paiol-da-mina` (-601, -644), `captacao` (-275, -885) e `casa-de-forca` (-122, -843). A Galeria 9 desce da boca em (-620, -656) até a câmara da fonte, em z de -708 a -728. A crista da barragem é um piso plano a 52 m, de x -180 a 20 em z -880, com escada da casa de força até a ponta oeste. O tubo novo da CMC acompanha a estrada da mina até a barragem e é a referência para quem se perde.

### 4.7 `ermo` · Entre as regiões
Pasto, capoeira, eucalipto e morros baixos. É o espaço de respiro e o caminho de quem evita a estrada. Quase não tem saque nem Afogados de dia. À noite e na chuva deixa de ser seguro, sem paredes para se abrigar. Os três bloqueios ficam aqui.

| | |
|---|---|
| Tamanho | Cerca de 55% do mapa |
| Marcos de longe | O rio, sempre a leste da Vila e a oeste da cidade. O Morro do Mirante ao norte da cidade. A escarpa ao norte da Vila |
| Construções sorteadas | Cerca de 8 ruínas ou barracões soltos (`casa-terrea` sem telhado), com `saque-rural` |
| Densidade | Linha `ermo` |

{{POI_ermo}}

**Como ficou (0.12.0).** `campo()` em `cidades.py` enche o caminho: Fazenda do Pasto (-430, -150), com casa e galpão em que se entra, Pesqueiro (-160, 50) com açude e quiosque, Ponte Caída (184, 704) e perto de 25 paradas de beira de estrada (capelinha, cruz, porteira, ponto de ônibus, carro largado). `quintais()` põe terra pisada, horta, varal e galinheiro nas casas da Vila.

### 4.8 Resumo
| Zona | Pontos de interesse | Perigo dos pontos | Lotes sorteados |
|---|---|---|---|
| `rodovia` | {{N_rodovia}} | 1 a 2 | ~10 |
| `vila` | {{N_vila}} | 1 a 3 | ~56 |
| `cidade` | {{N_cidade}} | 3 a 4 | ~120 |
| `industrial` | {{N_industrial}} | 3 a 5 | ~18 |
| `quarentena` | {{N_quarentena}} | 4 a 5 | ~24 |
| `serra` | {{N_serra}} | 4 a 5 | 0 |
| `ermo` | {{N_ermo}} | 2 a 4 | ~8 |
| **Total** | **{{NPOI}}** | | **~236** |

### 4.9 Categorias de saque
O mapa só diz a categoria. A lista de itens e as chances de cada uma ficam no `30-sistemas.md`.

| Categoria | Costuma ter |
|---|---|
| `saque-casa` | Coisas de casa: roupa, pano, pilha, um pouco de comida, de vez em quando um bilhete |
| `saque-cozinha` | Comida, água, panela, faca, fósforo |
| `saque-mercado` | Comida e bebida em quantidade, itens de limpeza |
| `saque-farmacia` | Remédio comum, curativo, álcool |
| `saque-hospital` | Remédio forte, material cirúrgico, soro |
| `saque-policia` | Arma curta, munição de arma curta, colete, chave |
| `saque-militar` | Munição de arma longa, ração, equipamento |
| `saque-arsenal` | Armas longas e pesadas, munição rara, explosivo |
| `saque-posto` | Galão, combustível, lanche, óleo |
| `saque-oficina` | Peças de veículo, ferramenta, pneu, bateria |
| `saque-ferramenta` | Ferramenta manual, prego, corda, fita |
| `saque-industrial` | Material de construção em volume: metal, cimento, cano, cabo |
| `saque-eletrica` | Fio, fusível, bateria, peças de rádio e de gerador |
| `saque-laboratorio` | Peças de filtro, reagente, documento da CMC |
| `saque-escritorio` | Papel, chave, pilha, pouca coisa útil |
| `saque-rural` | Ferramenta de roça, madeira, semente, comida em conserva |
| `saque-veiculo` | O que fica num porta-malas: ferramenta, galão, mochila, kit de socorro |
| `saque-sucata` | Sucata de metal, peça velha, pneu |

A categoria do ponto de interesse vale para todos os contêineres do prédio. Num lote sorteado vale a categoria padrão do arquétipo (seção 6).

## 5. Terrenos de base

Chão plano, sem nada sorteado dentro, sem Afogados surgindo dentro. O retângulo é centrado no ponto do glossário.

| id | Retângulo `x0..x1, z0..z1` | Altitude | Zona |
|---|---|---|---|
| `lote-sitio` | `-716..-684, 544..576` | 36 m | `rodovia` |
| `lote-campo` | `-384..-336, 314..346` | 36 m | `vila` |
| `lote-estacionamento` | `360..400, 20..60` | 32 m | `cidade` |
| `lote-patio` | `576..624, 676..724` | 26 m | `industrial` |

| id | O que há em volta | Bom | Ruim |
|---|---|---|---|
| `lote-sitio` | Casa do sítio 20 m ao norte, com poço no quintal. Pasto e cerca de arame nos quatro lados. Estrada de terra a 6 m do canto leste | Água limpa do poço ao lado. Menor densidade do mapa. Vê-se quem chega de longe. A 120 m da rodovia e a 190 m do posto | Pequeno (32 × 32 m). Longe de tudo: 1,4 km e 6 min de corrida até a Praça da Matriz. Saque fraco em volta. O motor na rodovia chama o pouco que há |
| `lote-campo` | Alambrado de 4 m em 3 lados (já serve de muro). Casas da Rua do Campo ao norte. Mercadinho a 130 m, farmácia a 100 m, caixa-d'água a 280 m | Cercado de fábrica. Comprido (48 × 32 m). Perto do comércio da Vila e a 330 m da Ponte Velha. Água da caixa-d'água | Dentro da Vila: barulho de construção atrai as ruas vizinhas. À noite a densidade dobra. Sem água no lote |
| `lote-estacionamento` | Muro baixo de 1 m, uma guarita. Prédios de 2 andares em 3 lados. Hospital a 180 m, Edifício Aurora a 130 m, posto a 175 m | No meio do melhor saque de comida e remédio. Piso de asfalto. Fica entre a ponte e o túnel | A maior densidade em volta de um lote. Fachadas altas tiram a visão. Sem água: o rio está a 480 m e é contaminado. Qualquer tiro acorda a quadra |
| `lote-patio` | Cerca de tela de 3 m, um portão de correr ao norte. Galpões em volta, laboratório a 160 m, garagem da frota a 110 m, posto a 120 m | O maior (48 × 48 m). Material de construção, combustível e picape ao lado. Espaço aberto para atirar de longe | Zona de `inchado`. O rio a 380 m enche o lugar na chuva. Longe de comida. Para chegar é preciso atravessar a cidade |

Progressão esperada: sítio no cap. 1, campo no cap. 2, estacionamento ou pátio do cap. 3 em diante. Nada obriga a mudar. A base pode existir em mais de um lote (teto de 400 peças por lote, do `50-arquitetura.md`).

## 6. Arquétipos de prédio

Todos são feitos do kit de peças: grade de 2 m, 3 m por andar, paredes nas arestas. O mesmo arquétipo aparece em qualquer zona, com cor e estado sorteados.

### 6.1 Orçamento
O orçamento do plano mestre é de 15 mil triângulos de construção em 9 pedaços: de 1500 a 2000 por pedaço. Custo de referência das peças, depois de fundir e tirar faces escondidas:

| Peça | Triângulos |
|---|---|
| Parede cega (2 faces) | 4 |
| Parede com janela | 20 |
| Parede com porta | 16 |
| Piso ou laje (por célula) | 2 |
| Telhado (por célula, mais empenas) | 3 |
| Escada (1 lance) | 24 |

Regra de geração: a soma dos prédios de um pedaço não passa de **1800 triângulos**. Se passar, os lotes sorteados mais distantes do centro viram **casca fechada** (caixa com telhado, 30 triângulos, sem interior). Móveis e contêineres são objetos instanciados e não entram nesta conta.

### 6.2 Tabela
| id | Células | Metros | Andares | Triângulos | Contêineres | Saque padrão |
|---|---|---|---|---|---|---|
| `casa-terrea` | 5 × 4 | 10 × 8 | 1 | ~240 | 4 | `saque-casa`, cozinha em `saque-cozinha` |
| `sobrado` | 4 × 5 | 8 × 10 | 2 | ~420 | 6 | `saque-casa`, cozinha em `saque-cozinha` |
| `loja` | 4 × 6 | 8 × 12 | 1 | ~220 | 6 | `saque-ferramenta` ou a do ponto de interesse |
| `mercadinho` | 8 × 6 | 16 × 12 | 1 | ~380 | 12 | `saque-mercado` |
| `posto` | 8 × 5 de cobertura + 5 × 4 de loja | 16 × 18 | 1 | ~320 | 4 + bombas | `saque-posto` |
| `oficina` | 6 × 5 | 12 × 10 | 1 | ~260 | 5 | `saque-oficina` |
| `galpao` | 10 × 8 | 20 × 16 | 1 (pé-direito de 6 m, mezanino) | ~520 | 12 | `saque-industrial` |
| `publico` | 10 × 6 | 20 × 12 | 2 | ~900 | 12 | `saque-escritorio` |
| `igreja` | 5 × 9 + torre 2 × 2 | 10 × 18 | 1 + torre de 3 | ~560 | 3 | `saque-casa` |
| `predio` | 6 × 6 | 12 × 12 | 4 | ~1500 | 16 | `saque-casa` |
| `hospital` | 12 × 8 | 24 × 16 | 2 | ~1400 | 20 | `saque-hospital` |
| `tenda-militar` | 4 × 6 | 8 × 12 | 1 | ~120 | 6 | `saque-militar` |

`predio` aberto só existe no Edifício Aurora (o plano mestre limita interiores com mais de 2 andares a prédios marcados). Os demais `predio` da cidade são casca fechada. `predio`, `hospital` e `publico` ocupam quase um pedaço sozinhos: os lotes vizinhos no mesmo pedaço viram casca.

### 6.3 Plantas
Um caractere por célula de 2 m. A moldura de fora representa as paredes do perímetro. Parede interna aparece ocupando um caractere, mas no jogo fica na aresta. A frente (rua) é a linha de cima.

| Símbolo | Significado | Símbolo | Significado |
|---|---|---|---|
| `#` | Parede cega | `C` | Ponto de contêiner |
| `J` | Parede com janela | `E` | Escada |
| `P` | Porta | `B` | Bomba de combustível |
| `G` | Portão de garagem (um `G` por célula) | `o` | Pilar |
| `.` | Piso | | |

`casa-terrea` (5 × 4): sala e cozinha à esquerda, dois quartos à direita.
```
#J#P#J#
#..#.C#
J..#..J
#....C#
#C.#C.#
##J#J##
```

`sobrado` (4 × 5): térreo e 1º andar.
```
térreo    1º andar
#JP#J#    #J##J#
#...E#    #..#E#
#C.###    #C.#.#
J....J    J....J
#..#.#    #.C#C#
#C.#C#    #..#.#
##J###    ##J#J#
```

`loja` (4 × 6): salão na frente, depósito no fundo.
```
#JPJJ#
#....#
#C..C#
#C..C#
#....#
####P#
#C..C#
##P###
```

`mercadinho` (8 × 6): duas fileiras de prateleiras, depósito com porta de carga.
```
#JJPPJJJJ#
#........#
#.CC.CC.C#
#........#
#.CC.CC.C#
#.....####
#C....P.C#
###GG#####
```

`posto`: cobertura aberta de 8 × 5 com 4 bombas, loja de 5 × 4 atrás.
```
o......o
.B....B.
........
.B....B.
o......o
 #JJPJ##
 #....C#
 #C.#..#
 #C.#.C#
 ###P###
```

`oficina` (6 × 5): vão de serviço com portão, escritório e depósito à direita.
```
#GG##JP#
#....#C#
#....P.#
#.C..###
#C...P.#
#C...#C#
###J####
```

`galpao` (10 × 8): vão livre com estantes, escritório no fundo com mezanino em cima.
```
#JJ#GG#JJ#J#
#..........#
#.CC....CC.#
#..........#
#.CC....CC.#
#..........#
#......#####
#C.....P..C#
#C....E#.C.#
####P###J###
```

`publico` (10 × 6): corredor central, salas dos dois lados. O 1º andar repete a planta sem as portas de fora.
```
#J#J#PP#J#J#
#C.#....#.C#
#..P....P..#
#####..#####
#C.P....P.C#
#..#...E#..#
#C.#....#.C#
#J#J##P#J#J#
```

`igreja` (nave 5 × 9, torre 2 × 2 de 3 andares no canto da frente).
```
####J#P#J#
#E.#.....#
#..P.....#
####.....J
   J.....#
   #.....J
   J.....#
   #.....J
   #C...C#
   #..C..#
   ###J###
```

`predio` (6 × 6): térreo com duas lojas e saguão. Andares 1 a 3 com dois apartamentos.
```
térreo      andares 1 a 3
#JP##PJ#    #J##J#J#
#C.#.C.#    #C.#.C.#
#..#...#    #..P...#
##P#..E#    ####..E#
#..P...#    #..P...#
#C.#.C.#    #C.#.C.#
#..#...#    #..#...#
#J##J#J#    #J##J#J#
```

`hospital` (12 × 8): recepção ao centro, consultórios à esquerda, enfermaria e farmácia à direita. O 1º andar repete a planta com quartos.
```
#J#J#J#PP#J#J#
#C.#C.#..#.C.#
#..P..P..P...#
####.........#
#C.P.....#####
#..#..E..P..C#
####.....#.C.#
#C.P.....P...#
#C.#..C..#.C.#
#J#J##PP##J#J#
```

`tenda-militar` (4 × 6): lona, duas entradas, macas ou caixas dos lados.
```
##PP##
#C..C#
#....#
#C..C#
#....#
#C..C#
#....#
##PP##
```

### 6.4 Estruturas únicas
Não são arquétipos. Cada uma é uma função própria em `Malhas`, usada uma vez. Teto de 1800 triângulos cada (a represa, 2500, dividida em 4 pedaços).

| Estrutura | Ponto de interesse | Observação |
|---|---|---|
| Ponte de treliça, 40 × 8 m | `ponte-velha` | Tabuleiro a 30 m, 4 m acima da água. Bloqueio: caminhões atravessados e cerca até o cap. 2 |
| Ponte sem o vão central | `ponte-caida` | Duas cabeceiras de 12 m e pilares no rio |
| Túnel de 80 × 8 × 5 m | `tunel-do-mirante` | Bloqueio: portão de aço na boca sul até o cap. 4 |
| Portão e guarita | `portao-da-serra`, `posto-de-controle` | Bloqueio: portão trancado até o cap. 5 |
| Barragem, vertedouro e comportas | `represa-do-corisco` | Seção 2.4 |
| Torre treliçada de 40 m | `torre-de-radio` | Dá para subir por escada de mão até 12 m |
| Boca da mina e galeria de 60 m | `mina-do-corisco` | A galeria é o único interior subterrâneo do jogo |
| Caixa-d'água de 12 m | `caixa-dagua` | Escada de mão. Ponto de água limpa |
| Coreto, chaminé, laje de heliponto, comboio, barreira, pátio de sucata | vários | Peças simples, abaixo de 300 triângulos cada |

## 7. Veículos e combustível

### 7.1 Veículos fixos
Posição e estado inicial são fixos. Depois que o jogador mexe, o veículo passa para o save. Estados: **funcionando**, **sem combustível**, **quebrado** (falta uma peça; qual peça é do `30-sistemas.md`).

| Veículo | Lugar | `(x, z)` | Estado |
|---|---|---|---|
| `bicicleta` | `posto-do-trevo`, encostada na loja | `(-548, 676)` | funcionando |
| `sedan` | `comboio`, ponta leste da fila | `(-736, 702)` | quebrado para sempre (só o alarme funciona; não é dirigível, para o primeiro veículo a motor ser o do cap. 3) |
| `sedan` | `borracharia-do-trevo`, no pátio | `(-470, 626)` | quebrado |
| `bicicleta` | `pesqueiro` | `(-154, 58)` | funcionando |
| `moto` | `oficina-do-entroncamento`, no vão de serviço | `(-262, 228)` | sem combustível |
| `moto` | `fazenda-do-pasto`, no galpão | `(-440, -158)` | quebrado |
| `sedan` | `rodoviaria`, na plataforma | `(136, 196)` | sem combustível |
| `sedan` | `delegacia`, viatura na porta | `(530, 136)` | quebrado |
| `moto` | `bombeiros` | `(446, -84)` | funcionando |
| `picape` | `garagem-da-frota` | `(564, 806)` | quebrado |
| `picape` | `heliponto`, ao lado do tanque | `(770, -350)` | sem combustível |
| `sedan` | `vila-dos-mineiros` | `(-512, -572)` | sem combustível |

Leitura: a primeira bicicleta está a 210 m do início. O primeiro motor que anda sem conserto exige achar combustível. A picape só aparece do Distrito em diante. O pior caso é o trevo: a bicicleta, o sedã do comboio e o sedã da borracharia cabem num círculo de 140 m de raio. É o teto de 3 visíveis: se o jogador trouxer um quarto, `Veiculos` deixa de desenhar o mais distante.

Carcaças (carros parados que não andam) são objetos de cenário sorteados na rodovia e nas ruas. Servem de cobertura e de contêiner `saque-veiculo`.

### 7.2 Bombas e tanques
| Lugar | `(x, z)` | O que tem | Reserva |
|---|---|---|---|
| `posto-do-trevo` | `(-560, 684)` | 2 bombas | baixa |
| `posto-aurora` | `(540, -30)` | 4 bombas | média |
| `posto-do-distrito` | `(480, 724)` | 4 bombas | alta |
| `heliponto` | `(760, -360)` | 1 tanque militar | média |
| `casa-do-sitio` | `(-694, 526)` | 1 tambor no quintal | mínima (uma vez) |

Os litros de cada classe de reserva, e se a bomba precisa de energia ou ferramenta, são do `30-sistemas.md`. O que resta em cada bomba vai para o save.

## 8. Formato de `fonte/ativos/dados/mapa.json`

Um arquivo só, lido por `Dados` e usado por `Mundo`, `Estradas`, `Construcoes`, `Saque`, `Veiculos` e `Afogados`. Coordenadas inteiras em metros. Arrays posicionais onde a lista é longa.

| Campo | Conteúdo | Formato |
|---|---|---|
| `versao` | Versão do formato | número |
| `relevo` | Mapa macro de altura | `{ n: 64, passo: 32, min: 0, max: 255, dados: 'base64 de 4096 bytes' }` (1 byte = 1 m) |
| `zonas` | Retângulos de cada zona e parâmetros | `{ id, n, ret: [[x0, x1, z0, z1]], ruido, densidade: { dia: [a, c, i, b, s], noite: [...], chuva: [...] } }` |
| `rio` | Linha do rio | `[[x, z, largura, nivel], ...]` |
| `agua` | Reservatório | `{ ret: [x0, x1, z0, z1], nivel }` |
| `barreiras` | Escarpas e bordas | `[[x0, z0, x1, z1, altura], ...]` |
| `nos` | Nós das estradas | `{ id: [x, z] }` |
| `trechos` | Trechos | `[de, para, tipo, largura]`, tipo `0` rodovia, `1` rua, `2` terra, `3` ruína |
| `bloqueios` | Os 3 bloqueios | `{ id, no, capitulo }` |
| `pois` | Pontos de interesse | `{ id, nome, x, z, zona, arq, rumo, andares, saque, perigo, guarda: [[tipo, n]], unica }` |
| `lotes` | Terrenos de base e quadras | `{ id, tipo: 'base' ou 'quadra', ret: [x0, x1, z0, z1], y, regra, frente }` |
| `regras` | Mistura de arquétipos por regra de quadra | `{ id: [[arq, peso], ...], recuo, larguraLote }` |
| `veiculos` | Veículos fixos | `[tipo, x, z, rumo, estado]`, estado `0` funcionando, `1` sem combustível, `2` quebrado |
| `bombas` | Bombas e tanques | `[idPoi, x, z, n, reserva]` |

`rumo` é a direção da frente do prédio em quartos de volta (0 norte, 1 leste, 2 sul, 3 oeste). `nome` é a chave do texto em `TXT`, não o texto. `guarda` são Afogados fixos dentro do ponto.

Exemplo curto:
```json
{
  "versao": 1,
  "relevo": { "n": 64, "passo": 32, "min": 0, "max": 255, "dados": "IiIjJCQl..." },
  "zonas": [
    { "id": "vila", "n": 2, "ret": [[-620, -180, 80, 440]], "ruido": 0.3,
      "densidade": { "dia": [0.8, 0.1, 0, 0, 0], "noite": [1.4, 0.3, 0.05, 0, 0.05], "chuva": [2, 0.4, 0.15, 0, 0.05] } }
  ],
  "rio": [[-80, -868, 16, 96], [-60, -700, 16, 80], [-60, 200, 24, 26]],
  "agua": { "ret": [-360, 200, -1024, -900], "nivel": 146 },
  "barreiras": [[-1024, -380, -70, -380, 50], [-90, -180, 1024, -180, 70]],
  "nos": { "n-vila-praca": [-420, 260], "n-vila-leste": [-200, 240], "n-ponte-velha": [-60, 200] },
  "trechos": [["n-vila-praca", "n-vila-leste", 1, 8], ["n-vila-leste", "n-ponte-velha", 1, 8]],
  "bloqueios": [{ "id": "ponte-velha", "no": "n-ponte-velha", "capitulo": 2 }],
  "pois": [
    { "id": "farmacia-da-vila", "nome": "poi.farmacia-da-vila", "x": -390, "z": 236, "zona": "vila",
      "arq": "loja", "rumo": 2, "andares": 1, "saque": "saque-farmacia", "perigo": 2, "guarda": [["andarilho", 2]] },
    { "id": "ponte-velha", "nome": "poi.ponte-velha", "x": -60, "z": 200, "zona": "ermo",
      "unica": "ponte-trelica", "rumo": 1, "saque": "saque-veiculo", "perigo": 3 }
  ],
  "lotes": [
    { "id": "lote-campo", "tipo": "base", "ret": [-384, -336, 314, 346], "y": 36 },
    { "id": "q-vila-03", "tipo": "quadra", "ret": [-410, -210, 268, 296], "regra": "casas-vila", "frente": 0 }
  ],
  "regras": { "casas-vila": { "mistura": [["casa-terrea", 7], ["sobrado", 2], ["loja", 1]], "recuo": 4, "larguraLote": 14 } },
  "veiculos": [["moto", -262, 228, 1, 1]],
  "bombas": [["posto-do-trevo", -560, 684, 2, 0]]
}
```

Como uma quadra vira casas: `Construcoes` corta o retângulo em lotes de `larguraLote` ao longo da `frente`, e sorteia o arquétipo de cada lote pela `mistura` com `Sorte.de(semente, índice da quadra, índice do lote)`. O resultado é sempre o mesmo para a mesma semente.

Tamanho estimado:

| Parte | Quantidade | Bytes |
|---|---|---|
| `relevo` | 4096 amostras em base64 | ~5 500 |
| `zonas`, `rio`, `agua`, `barreiras`, `bloqueios`, `regras` | | ~2 500 |
| `nos` | {{NNOS}} | ~1 900 |
| `trechos` | {{NTRE}} | ~2 900 |
| `pois` | {{NPOI}} | ~7 500 |
| `lotes` | 4 bases + ~60 quadras | ~5 000 |
| `veiculos`, `bombas` | 12 + 5 | ~700 |
| **Total** | | **~26 KB em texto, ~8 KB com o gzip do montador** |

Cabe com folga nos ~0,3 MB de dados do plano mestre.

## 9. O que é fixo e o que é sorteado

A semente é fixa (`Mundo.semente`), então o mundo é igual para todos e em todas as partidas. "Sorteado" quer dizer: decidido por `Sorte.de(...)` na geração do pedaço, não escrito à mão. Nada disso vai para o save, só as diferenças (contêiner aberto, veículo movido, peça desmontada).

| Coisa | Fixo (neste documento e no `mapa.json`) | Sorteado pela semente |
|---|---|---|
| Relevo | Mapa macro, rio, reservatório, escarpas, chão plano dos lotes | Ruído fino, pedras, barrancos pequenos |
| Estradas | Nós, trechos, tipo, largura, bloqueios | Buracos, remendos, posição das carcaças |
| Zonas | Retângulos, densidade por tipo e período | Onde cada Afogado surge e para onde anda |
| Pontos de interesse | Posição, arquétipo, rumo, andares, categoria de saque, perigo, guarda | Cor, sujeira, quais janelas estão quebradas |
| Lotes de quadra | Retângulo da quadra, regra, frente | Arquétipo de cada lote, quais casas estão abertas (cerca de 60%; as outras têm a porta trancada ou são casca), móveis |
| Terrenos de base | Posição, tamanho, altitude, cercas de fábrica | Nada |
| Contêineres | Pontos de contêiner de cada arquétipo, categoria | Se o ponto tem contêiner (cerca de 70%), o tipo do móvel, o conteúdo |
| Veículos | Os 12 veículos fixos e os estados | Carcaças de cenário |
| Combustível | Bombas, tanques e classe de reserva | Nada |
| Vegetação e sucata | Densidade por zona (mata na serra, pasto na rodovia) | Posição de cada árvore, moita, poste, cerca e monte de sucata |
| História | Onde ficam bilhetes e objetivos (no `10-historia.md`, por id de ponto de interesse) | Nada |

Regra para quem sorteia: use sempre `Sorte.de(Mundo.semente, cx, cz)` ou os índices da quadra e do lote, nunca `Math.random`. O mesmo pedaço gerado duas vezes tem de dar o mesmo resultado, senão o bitset de contêineres do save aponta para o lugar errado.

## 10. Ids novos deste documento

Acrescentar ao `05-glossario.md` na integração.

| Grupo | ids |
|---|---|
| Pontos de interesse | `comboio`, `casa-do-sitio`, `celeiro-velho`, `posto-do-trevo`, `borracharia-do-trevo`, `barreira-oeste`, `ponte-caida`, `praca-do-entroncamento`, `mercadinho-da-vila`, `farmacia-da-vila`, `igreja-da-vila`, `posto-policial`, `oficina-do-entroncamento`, `caixa-dagua`, `igreja-matriz`, `eta-santa-aurora`, `hospital-santa-aurora`, `delegacia`, `supermercado-aurora`, `edificio-aurora`, `rodoviaria`, `posto-aurora`, `bombeiros`, `usina-de-beneficiamento`, `armazem-cmc`, `laboratorio-cmc`, `garagem-da-frota`, `posto-do-distrito`, `ferro-velho`, `posto-de-controle`, `hospital-de-campanha`, `comando`, `heliponto`, `paiol`, `triagem`, `torre-de-radio`, `vila-dos-mineiros`, `mina-do-corisco`, `captacao`, `casa-de-forca`, `represa-do-corisco`, `ponte-velha`, `tunel-do-mirante`, `portao-da-serra`, `fazenda-do-pasto`, `pesqueiro` |
| Arquétipos | `casa-terrea`, `sobrado`, `loja`, `mercadinho`, `posto`, `oficina`, `galpao`, `publico`, `igreja`, `predio`, `hospital`, `tenda-militar` |
| Categorias de saque | `saque-casa`, `saque-cozinha`, `saque-mercado`, `saque-farmacia`, `saque-hospital`, `saque-policia`, `saque-militar`, `saque-arsenal`, `saque-posto`, `saque-oficina`, `saque-ferramenta`, `saque-industrial`, `saque-eletrica`, `saque-laboratorio`, `saque-escritorio`, `saque-rural`, `saque-veiculo`, `saque-sucata` |
| Nós de estrada | prefixo `n-`, lista na seção 3.1 |
| Quadras | prefixo `q-` mais zona e número (`q-vila-03`) |

Pendências para os outros documentos:
- `30-sistemas.md`: regra da água funda do rio, velocidade na terra, peça que falta em cada veículo quebrado, litros das classes de reserva, itens de cada categoria de saque.
- `10-historia.md`: em que ponto de interesse fica cada bilhete e objetivo, e a forma exata de cada bloqueio abrir. O `armario-da-torre` que ele cita é um contêiner fixo dentro da casa da `torre-de-radio`, não um ponto de interesse novo.
- `50-arquitetura.md`: `Mundo.zona` por retângulos e o limite de inclinação que o jogador sobe (este mapa assume que acima de 50° não se sobe).
