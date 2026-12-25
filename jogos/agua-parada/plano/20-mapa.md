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
ssssssssssssssssssssswwwwwwwwwwwwwwwww..........................
ssssssssssssssssssssswwwwwwwwwwwwwwwww..........................
sssssssssssssssssssssss::::xxRxxx...............................
sssssssssssssssssssssssss::::~sss...............................
sssssssssssssssssssssssss::ss~~ss...............................
sssssssssssssssssssssssss:ssss~ss...........qqqqqqqqqqqqqqqq....
ssssssssssssM:::sssssss:::ssss~ss...........qqqqqqq-qqqqqqqq....
sssssssssssssss::::sTs::ssssss~~s...........qqqqqqq-qqqqq:qq....
ssssssssssssssssss:::::sssssss~~s...........qqqqqqq-qqqqq:qq....
sssssssssssssssssssss:ssssssss~ss...........qqqqqqq------:qq....
^^^^^^^^^^^^^^^^^^^^:3^^^^^^^~~.............qqqqqqq-qqqqqqqq....
....................:........~..............qqq-----qqqqqqqq....
...................::.......~~..............qqq-qqqqqqqqqqqq....
...................:........~^^^^^^^^^^^^^^^^^^2^^^^^^^^^^^^^^^^
...................:........~.....ccccccccccccc-ccc.............
...................:........~.....ccccccccccccc-ccc.............
..................::.......:~~....ccc------C-------.............
.............vvvvv:vvvvvvv::.~....cc---------------.............
.............vvvvv-vvvvvvv:..~--------ccc-ccccc-ccc.............
.............vvvvv-v----------1...ccc-ccc-ccccc-ccc.............
............----------vvvv....~~..c:::----------ccc.............
............:vvvv--vBvvvvv.....~~.c:ccccc-ccccccccc.............
............:vvvv-vvvvvvvv......~~.......---....................
rrrrrrrrrrr::rrr--rr.............~~.........----iiiiiiiiii......
rrrrrrrrrrA:rrrr-rrr..............~~~.......iii--iiiiiiiii......
rrrrrrrrrr:rrrr--rrr................~~......iiii-iiiiiiiii......
rrrrrr==@=:====-======================X==...iiii--D----iii......
=======rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrx~~========-iiiii-iii......
rrrrrrrrrrrrrrrrrrrr....................~~..iiii-=====-=========
rrrrrrrrrrrrrrrrrrrr.....................~~.iiiiiiiiiiiiii......
..........................................~~....................
...........................................~~...................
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

A rede é um grafo: 61 nós e 68 trechos retos. `Estradas` desenha uma faixa por trecho e arredonda as esquinas. Total: 2,0 km de rodovia, 5,4 km de rua e 2,5 km de terra.

| Tipo | Largura | Aparência | Observação |
|---|---|---|---|
| rodovia | 12 m | Asfalto, faixa amarela, acostamento | Onde mais há carcaças de carro |
| rua | 6 a 10 m | Asfalto ou paralelepípedo, meio-fio | 10 m nas avenidas |
| terra | 4 a 6 m | Chão batido | Se a velocidade cai na terra, quem diz é o `30-sistemas.md` |
| ruína | 12 m | Ponte sem tabuleiro | Desenhada, mas fora do grafo de caminhos |

### 3.1 Nós
| id | x | z | O que é |
|---|---|---|---|
| `n-borda-oeste` | -1024 | 720 | Borda oeste, barreira |
| `n-comboio` | -760 | 700 | Início do jogo, comboio parado, com o último caminhão capotado |
| `n-acesso-sitio` | -676 | 694 | Porteira do sítio |
| `n-sitio` | -676 | 584 | Canto do `lote-sitio` |
| `n-porteira` | -640 | 450 | Estrada de terra para a Vila |
| `n-trevo` | -520 | 660 | Trevo da rodovia para a Vila |
| `n-rod-meio` | -160 | 700 | Meio da rodovia |
| `n-ponte-caida-o` | 190 | 704 | Cabeceira oeste da ponte caída |
| `n-ponte-caida-l` | 246 | 698 | Cabeceira leste da ponte caída |
| `n-trevo-distrito` | 520 | 770 | Trevo do Distrito |
| `n-rod-distrito-leste` | 720 | 782 | Rodovia, saída leste do Distrito |
| `n-borda-leste` | 1024 | 800 | Borda leste, barreira |
| `n-vila-sul` | -470 | 440 | Entrada sul da Vila |
| `n-vila-campo` | -420 | 304 | Esquina da Rua do Campo |
| `n-campo` | -340 | 304 | Portão do `lote-campo` |
| `n-vila-praca` | -420 | 260 | Praça do Entroncamento |
| `n-vila-oeste` | -620 | 260 | Saída oeste da Vila |
| `n-vila-leste` | -200 | 240 | Saída leste da Vila |
| `n-vila-norte` | -420 | 90 | Saída norte da Vila |
| `n-pesqueiro` | -150 | 60 | Pesqueiro na beira do rio |
| `n-ponte-velha` | -60 | 200 | **Ponte Velha** (bloqueio, cap. 2) |
| `n-cid-oeste` | 70 | 150 | Entrada oeste de Santa Aurora |
| `n-cid-a1` | 180 | 120 | Av. Aurora com Rua Um |
| `n-cid-centro` | 300 | 120 | Praça da Matriz |
| `n-cid-a3` | 480 | 120 | Av. Aurora com Rua do Mirante |
| `n-cid-leste` | 600 | 120 | Fim leste da Av. Aurora |
| `n-cid-b1` | 180 | 0 | Rua do Mercado com Rua Um |
| `n-cid-b2` | 300 | 0 | Rua do Mercado com Rua da Matriz |
| `n-cid-b3` | 480 | 0 | Rua do Mercado com Rua do Mirante |
| `n-cid-b4` | 600 | 0 | Fim leste da Rua do Mercado |
| `n-cid-c1` | 180 | 260 | Rua de Baixo com Rua Um |
| `n-cid-c2` | 300 | 260 | Rua de Baixo com Rua da Matriz |
| `n-cid-c3` | 480 | 260 | Rua de Baixo com Rua do Mirante |
| `n-cid-norte` | 480 | -100 | Saída norte da cidade |
| `n-cid-sul` | 300 | 380 | Saída sul da cidade |
| `n-eta` | 96 | 322 | Portão da estação de tratamento |
| `n-tunel-do-mirante` | 480 | -180 | **Túnel do Mirante** (bloqueio, cap. 4) |
| `n-quar-portao` | 480 | -250 | Posto de controle da Quarentena |
| `n-quar-curva` | 620 | -300 | Curva depois da cancela |
| `n-quar-centro` | 620 | -420 | Cruzamento central da Quarentena |
| `n-quar-norte` | 620 | -600 | Fundo norte da Quarentena |
| `n-quar-leste` | 800 | -420 | Lado leste da Quarentena |
| `n-quar-paiol` | 800 | -520 | Paiol |
| `n-ligacao` | 400 | 460 | Estrada do Distrito |
| `n-dist-norte` | 520 | 520 | Entrada norte do Distrito |
| `n-dist-centro` | 520 | 640 | Cruzamento central do Distrito |
| `n-patio-acesso` | 600 | 640 | Rua do Pátio |
| `n-patio` | 600 | 672 | Portão do `lote-patio` |
| `n-dist-leste` | 720 | 640 | Lado leste do Distrito |
| `n-pasto` | -400 | -150 | Fazenda do Pasto |
| `n-portao-da-serra` | -340 | -380 | **Portão da Serra** (bloqueio, cap. 5) |
| `n-bifurcacao` | -340 | -460 | Bifurcação da serra |
| `n-torre` | -380 | -520 | Torre de rádio |
| `n-mineiros` | -520 | -560 | Vila dos Mineiros |
| `n-mina` | -620 | -640 | Boca da mina |
| `n-crista` | -220 | -640 | Crista da serra |
| `n-represa-oeste` | -180 | -880 | Ombreira oeste da represa |
| `n-represa-leste` | 20 | -880 | Ombreira leste da represa |
| `n-captacao` | -260 | -884 | Estação de captação |
| `n-desvio-forca` | -202 | -746 | Desvio da casa de força |
| `n-forca` | -122 | -828 | Pátio da casa de força |

### 3.2 Trechos
| De | Para | Tipo | Largura (m) | Comprimento (m) |
|---|---|---|---|---|
| `n-borda-oeste` | `n-comboio` | rodovia | 12 | 265 |
| `n-comboio` | `n-acesso-sitio` | rodovia | 12 | 84 |
| `n-acesso-sitio` | `n-trevo` | rodovia | 12 | 160 |
| `n-trevo` | `n-rod-meio` | rodovia | 12 | 362 |
| `n-rod-meio` | `n-ponte-caida-o` | rodovia | 12 | 350 |
| `n-ponte-caida-o` | `n-ponte-caida-l` | ruína (intransitável) | 12 | 56 |
| `n-ponte-caida-l` | `n-trevo-distrito` | rodovia | 12 | 283 |
| `n-trevo-distrito` | `n-rod-distrito-leste` | rodovia | 12 | 200 |
| `n-rod-distrito-leste` | `n-borda-leste` | rodovia | 12 | 305 |
| `n-acesso-sitio` | `n-sitio` | terra | 4 | 110 |
| `n-sitio` | `n-porteira` | terra | 4 | 139 |
| `n-porteira` | `n-vila-oeste` | terra | 4 | 191 |
| `n-trevo` | `n-vila-sul` | rua | 8 | 226 |
| `n-vila-sul` | `n-vila-campo` | rua | 8 | 145 |
| `n-vila-campo` | `n-vila-praca` | rua | 8 | 44 |
| `n-vila-campo` | `n-campo` | rua | 6 | 80 |
| `n-vila-oeste` | `n-vila-praca` | rua | 8 | 200 |
| `n-vila-praca` | `n-vila-leste` | rua | 8 | 221 |
| `n-vila-praca` | `n-vila-norte` | rua | 8 | 170 |
| `n-vila-leste` | `n-pesqueiro` | terra | 4 | 187 |
| `n-vila-leste` | `n-ponte-velha` | rua | 8 | 146 |
| `n-ponte-velha` | `n-cid-oeste` | rua | 8 | 139 |
| `n-cid-oeste` | `n-cid-a1` | rua | 10 | 114 |
| `n-cid-a1` | `n-cid-centro` | rua | 10 | 120 |
| `n-cid-centro` | `n-cid-a3` | rua | 10 | 180 |
| `n-cid-a3` | `n-cid-leste` | rua | 10 | 120 |
| `n-cid-b1` | `n-cid-b2` | rua | 8 | 120 |
| `n-cid-b2` | `n-cid-b3` | rua | 8 | 180 |
| `n-cid-b3` | `n-cid-b4` | rua | 8 | 120 |
| `n-cid-c1` | `n-cid-c2` | rua | 8 | 120 |
| `n-cid-c2` | `n-cid-c3` | rua | 8 | 180 |
| `n-cid-a1` | `n-cid-b1` | rua | 8 | 120 |
| `n-cid-a1` | `n-cid-c1` | rua | 8 | 140 |
| `n-cid-centro` | `n-cid-b2` | rua | 8 | 120 |
| `n-cid-centro` | `n-cid-c2` | rua | 8 | 140 |
| `n-cid-a3` | `n-cid-b3` | rua | 8 | 120 |
| `n-cid-a3` | `n-cid-c3` | rua | 8 | 140 |
| `n-cid-leste` | `n-cid-b4` | rua | 8 | 120 |
| `n-cid-b3` | `n-cid-norte` | rua | 8 | 100 |
| `n-cid-norte` | `n-tunel-do-mirante` | rua | 8 | 80 |
| `n-tunel-do-mirante` | `n-quar-portao` | rua | 8 | 70 |
| `n-quar-portao` | `n-quar-curva` | rua | 8 | 149 |
| `n-quar-curva` | `n-quar-centro` | rua | 8 | 120 |
| `n-quar-centro` | `n-quar-norte` | rua | 8 | 180 |
| `n-quar-centro` | `n-quar-leste` | rua | 8 | 180 |
| `n-quar-leste` | `n-quar-paiol` | terra | 6 | 100 |
| `n-cid-c2` | `n-cid-sul` | rua | 8 | 120 |
| `n-cid-c1` | `n-eta` | terra | 4 | 104 |
| `n-cid-sul` | `n-ligacao` | rua | 8 | 128 |
| `n-ligacao` | `n-dist-norte` | rua | 8 | 134 |
| `n-dist-norte` | `n-dist-centro` | rua | 10 | 120 |
| `n-dist-centro` | `n-trevo-distrito` | rua | 10 | 130 |
| `n-dist-centro` | `n-patio-acesso` | rua | 10 | 80 |
| `n-patio-acesso` | `n-patio` | terra | 6 | 32 |
| `n-patio-acesso` | `n-dist-leste` | rua | 10 | 120 |
| `n-dist-leste` | `n-rod-distrito-leste` | rua | 8 | 142 |
| `n-vila-norte` | `n-pasto` | terra | 6 | 241 |
| `n-pasto` | `n-portao-da-serra` | terra | 6 | 238 |
| `n-portao-da-serra` | `n-bifurcacao` | terra | 6 | 80 |
| `n-bifurcacao` | `n-torre` | terra | 4 | 72 |
| `n-bifurcacao` | `n-mineiros` | terra | 6 | 206 |
| `n-mineiros` | `n-mina` | terra | 6 | 128 |
| `n-bifurcacao` | `n-crista` | terra | 6 | 216 |
| `n-crista` | `n-desvio-forca` | terra | 6 | 108 |
| `n-desvio-forca` | `n-represa-oeste` | terra | 6 | 136 |
| `n-represa-oeste` | `n-represa-leste` | ruína (intransitável) | 6 | 200 |
| `n-represa-oeste` | `n-captacao` | terra | 4 | 80 |
| `n-desvio-forca` | `n-forca` | terra | 4 | 115 |

Os três bloqueios são nós: `n-ponte-velha`, `n-tunel-do-mirante` e `n-portao-da-serra`. Enquanto o capítulo não abre, os dois trechos que tocam o nó ficam fechados para o jogador e para os veículos. Não existe outro caminho entre os dois lados (seção 1.5).

Ruas internas das quadras (becos de 4 m entre fundos de lote) não estão no grafo. Nascem da regra de quadra (seção 8).

### 3.3 Tempos de travessia
Pela estrada, sem parar. A pé correndo a 4 m/s, de carro a 20 m/s.

| Trajeto pela estrada | Distância (m) | A pé, 4 m/s | De carro, 20 m/s |
|---|---|---|---|
| Início → `lote-sitio` | 194 | 49 s | 10 s |
| Início → Praça do Entroncamento | 658 | 2 min 45 s | 33 s |
| Praça do Entroncamento → Ponte Velha | 367 | 1 min 32 s | 18 s |
| Ponte Velha → Praça da Matriz | 373 | 1 min 33 s | 19 s |
| Praça da Matriz → `lote-patio` | 754 | 3 min 09 s | 38 s |
| Praça da Matriz → Túnel do Mirante | 480 | 2 min 00 s | 24 s |
| Túnel do Mirante → centro da Quarentena | 339 | 1 min 25 s | 17 s |
| Praça do Entroncamento → Portão da Serra | 649 | 2 min 42 s | 32 s |
| Portão da Serra → torre de rádio | 152 | 38 s | 8 s |
| Portão da Serra → mina | 414 | 1 min 43 s | 21 s |
| Portão da Serra → represa | 540 | 2 min 15 s | 27 s |
| Início → paiol (a maior viagem para leste) | 2497 | 10 min 24 s | 2 min 05 s |
| Início → represa (a maior viagem para norte) | 1847 | 7 min 42 s | 1 min 32 s |
| Borda oeste → borda leste pela Vila e pela cidade | 2940 | 12 min 15 s | 2 min 27 s |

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

| id | Nome | `(x, z)` | Arquétipo | Andares | Saque | Perigo | Para que serve |
|---|---|---|---|---|---|---|---|
| `comboio` | Comboio parado | `(-760, 700)` | única (4 caminhões na pista, o último capotado) | - | `saque-veiculo` | 1 | Início do jogo. Primeiro saque e primeira arma corpo a corpo |
| `casa-do-sitio` | Casa do sítio | `(-700, 520)` | `casa-terrea` | 1 | `saque-cozinha` | 1 | Primeiro abrigo, ao lado do `lote-sitio`. Poço no quintal |
| `celeiro-velho` | Celeiro velho | `(-860, 560)` | `galpao` | 1 | `saque-rural` | 1 | Ferramentas e madeira para as primeiras peças |
| `posto-do-trevo` | Posto do Trevo | `(-560, 684)` | `posto` | 1 | `saque-posto` | 2 | Primeira bomba de combustível. Bicicleta |
| `borracharia-do-trevo` | Borracharia do Trevo | `(-480, 636)` | `oficina` | 1 | `saque-oficina` | 2 | Peças de veículo. Sedã quebrado no pátio |
| `barreira-oeste` | Barreira da rodovia | `(-990, 720)` | única (blocos e 2 viaturas) | - | `saque-policia` | 2 | Limite oeste do mapa. Primeira arma de fogo possível |
| `ponte-caida` | Ponte caída da rodovia | `(184, 704)` | única (vão quebrado) | - | `saque-veiculo` | 2 | Mostra que a rodovia não cruza o rio. Vista do Distrito |

### 4.2 `vila` · Vila do Entroncamento
Vila pequena de duas ruas que se cruzam na praça. Casas térreas com quintal, comércio na rua principal, um campo de futebol. É a primeira área urbana e ensina a entrar em casas, abrir contêineres e sair antes de escurecer. A rua leste desce até a Ponte Velha, fechada até o cap. 2. A rua norte vira estrada de terra e sobe para a serra.

| | |
|---|---|
| Tamanho | 440 × 360 m |
| Marcos de longe | Torre da igreja (3 andares). Caixa-d'água de 12 m no canto noroeste. Os refletores do campo |
| Construções sorteadas | Cerca de 56 lotes: 70% `casa-terrea`, 20% `sobrado`, 10% `loja` |
| Densidade | Linha `vila`. À noite aparece a primeira `sirene` |

| id | Nome | `(x, z)` | Arquétipo | Andares | Saque | Perigo | Para que serve |
|---|---|---|---|---|---|---|---|
| `praca-do-entroncamento` | Praça do Entroncamento | `(-420, 260)` | única (coreto) | - | - | 1 | Centro da Vila. Ponto de referência do cap. 2 |
| `mercadinho-da-vila` | Mercadinho da Vila | `(-450, 232)` | `mercadinho` | 1 | `saque-mercado` | 2 | Comida e água para os primeiros dias |
| `farmacia-da-vila` | Farmácia da Vila | `(-390, 236)` | `loja` | 1 | `saque-farmacia` | 2 | Primeiros remédios |
| `igreja-da-vila` | Igreja do Entroncamento | `(-470, 300)` | `igreja` | 1 + torre de 3 | `saque-casa` | 1 | Torre serve de mirante. Dá para ver a Ponte Velha |
| `posto-policial` | Posto policial | `(-520, 240)` | `loja` | 1 | `saque-policia` | 3 | Arma de fogo e munição do começo |
| `oficina-do-entroncamento` | Oficina do Entroncamento | `(-260, 226)` | `oficina` | 1 | `saque-oficina` | 2 | Moto. Bancada de ferramentas |
| `caixa-dagua` | Caixa-d'água da Vila | `(-560, 130)` | única (torre de 12 m) | - | `saque-ferramenta` | 2 | Água limpa no começo do jogo. Marco visível |

### 4.3 `cidade` · Santa Aurora
Cidade em grade de 3 avenidas por 3 ruas, com quadras de 120 a 180 m. Sobrados colados, lojas no térreo, a praça da Matriz com o chafariz no centro. Ruas estreitas entre fachadas altas: se ouve antes de se ver. Tem o melhor saque de comida e remédio, e a maior quantidade de `andarilho`. A Rua do Mirante sobe para o túnel ao norte e a Rua da Matriz desce para o Distrito ao sul.

| | |
|---|---|
| Tamanho | 560 × 520 m |
| Marcos de longe | Edifício Aurora (4 andares, o prédio mais alto da cidade). Torre da Matriz. A boca do túnel no morro ao norte |
| Construções sorteadas | Cerca de 120 lotes: 45% `sobrado`, 25% `loja`, 20% `casa-terrea`, 10% `predio` fechado (casca sem interior, só para o horizonte) |
| Densidade | Linha `cidade`. Na chuva chega a 37 nos 9 pedaços |

| id | Nome | `(x, z)` | Arquétipo | Andares | Saque | Perigo | Para que serve |
|---|---|---|---|---|---|---|---|
| `igreja-matriz` | Igreja Matriz | `(290, 160)` | `igreja` | 1 + torre de 3 | `saque-casa` | 3 | Torre visível desde a Ponte Velha. Praça com chafariz na frente |
| `hospital-santa-aurora` | Hospital de Santa Aurora | `(220, -50)` | `hospital` | 2 | `saque-hospital` | 4 | Remédios fortes. Candidato a objetivo do cap. 3 |
| `delegacia` | Delegacia | `(530, 150)` | `publico` | 2 | `saque-policia` | 4 | Armas, colete, chaves |
| `supermercado-aurora` | Supermercado Aurora | `(230, 300)` | `mercadinho` (2 módulos lado a lado) | 1 | `saque-mercado` | 3 | Maior estoque de comida do mapa |
| `edificio-aurora` | Edifício Aurora | `(420, 160)` | `predio` | 4 | `saque-casa` | 4 | Prédio marcado, o mais alto da cidade. Do topo se vê o Túnel do Mirante |
| `rodoviaria` | Rodoviária | `(130, 190)` | `galpao` | 1 | `saque-veiculo` | 3 | Sedã. Entrada da cidade para quem vem da ponte |
| `posto-aurora` | Posto Aurora | `(540, -30)` | `posto` | 1 | `saque-posto` | 3 | Bomba de combustível da cidade |
| `eta-santa-aurora` | Estação de tratamento de água | `(76, 330)` | `galpao` | 1 | `saque-industrial` | 4 | Borda oeste da cidade, a 75 m do rio. Registro geral da rede de água |
| `bombeiros` | Quartel dos bombeiros | `(440, -90)` | `oficina` | 1 | `saque-ferramenta` | 3 | Ferramentas pesadas. Fica no caminho do túnel |

> **Como foi montada (0.6.0).** As posições da tabela são as do plano; as da montagem estão em `gerador-do-mapa/cidades.py` (o hospital, por exemplo, ficou em (222, -27), virado para a rua). Os marcos têm lugar marcado e o resto da rua é preenchido encostando prédio em prédio: uns em que se entra (`predios`), outros fechados (`cascas`), que só têm fachada, volume e colisão.

### 4.4 `industrial` · Distrito Industrial
Galpões grandes, pátios de asfalto e cercas de tela, tudo da CMC ou a serviço dela. Espaços abertos e longos, bons para arma de longo alcance e ruins para se esconder. É onde estão os materiais de construção em volume, a picape e o combustível com mais reserva. O rio passa a oeste, perto o bastante para a chuva encher o lugar de `inchado`.

| | |
|---|---|
| Tamanho | 420 × 440 m |
| Marcos de longe | Chaminé de 36 m da usina de beneficiamento. Os silos ao lado dela. As pilhas de sucata do ferro-velho |
| Construções sorteadas | Cerca de 18 lotes: 60% `galpao`, 25% `oficina`, 15% `loja` |
| Densidade | Linha `industrial`. O `inchado` é o tipo da zona |

| id | Nome | `(x, z)` | Arquétipo | Andares | Saque | Perigo | Para que serve |
|---|---|---|---|---|---|---|---|
| `usina-de-beneficiamento` | Usina de beneficiamento da CMC | `(680, 560)` | `galpao` (3 módulos) + chaminé única | 1 | `saque-industrial` | 4 | Chaminé é o marco do Distrito. Candidato a objetivo do cap. 4 |
| `armazem-cmc` | Armazém da CMC | `(470, 600)` | `galpao` | 1 | `saque-industrial` | 3 | Materiais de construção em volume |
| `laboratorio-cmc` | Laboratório da CMC | `(760, 700)` | `publico` | 2 | `saque-laboratorio` | 5 | Lugar natural para documentos da CMC. Peças de filtro |
| `garagem-da-frota` | Garagem da frota | `(560, 800)` | `oficina` | 1 | `saque-oficina` | 3 | Picape. Peças de veículo |
| `posto-do-distrito` | Posto do Distrito | `(480, 724)` | `posto` | 1 | `saque-posto` | 3 | Bomba de combustível com mais reserva |
| `ferro-velho` | Ferro-velho | `(760, 830)` | única (pátio de sucata) + `oficina` | 1 | `saque-sucata` | 3 | Metal e peças para a base |

> **Como foi montado (0.6.0).** Os lugares finais estão em `gerador-do-mapa/cidades.py`: a usina são três galpões lado a lado em z = 588, com a chaminé em (722, 566), os silos e a esteira atrás, e o pátio cercado na frente.

### 4.5 `quarentena` · Zona de Quarentena
Acampamento militar montado num planalto atrás do Morro do Mirante. Fileiras de tendas, contêineres de carga, cercas duplas, torres de luz apagadas. Só se entra pelo túnel. O saque é o melhor do jogo (armas, munição, remédio), guardado por `blindado`. As cercas formam corredores: fugir exige conhecer os portões.

| | |
|---|---|
| Tamanho | 520 × 460 m |
| Marcos de longe | Torres de luz de 12 m. O helicóptero no heliponto. As lonas brancas do hospital de campanha |
| Construções sorteadas | Cerca de 24 `tenda-militar` em 4 fileiras, mais contêineres de carga como objeto |
| Densidade | Linha `quarentena`. Na chuva bate o teto de 40 |

| id | Nome | `(x, z)` | Arquétipo | Andares | Saque | Perigo | Para que serve |
|---|---|---|---|---|---|---|---|
| `posto-de-controle` | Posto de controle | `(503, -276)` | única (cancela e guarita) + `tenda-militar` | 1 | `saque-militar` | 4 | Entrada da Quarentena logo depois do túnel |
| `hospital-de-campanha` | Hospital de campanha | `(590, -380)` | `tenda-hospital` (3) | 1 | `saque-hospital` | 5 | Remédios raros. Muitos `inchado` |
| `comando` | Centro de comando | `(660, -440)` | `publico` | 2 | `saque-militar` | 5 | Candidato a objetivo do cap. 5 |
| `heliponto` | Heliponto | `(760, -360)` | única (laje e tanque) | - | `saque-militar` | 4 | Tanque de combustível militar. Marco: biruta e helicóptero no chão |
| `paiol` | Paiol | `(822, -540)` | `paiol` | 1 | `saque-arsenal` | 5 | Armas e munição do fim do jogo |
| `triagem` | Galpão de triagem | `(590, -560)` | `galpao-metal` | 1 | `saque-hospital` | 5 | Maior concentração de Afogados da zona |

> **Como foi montado (0.10.0).** Os lugares finais estão em `quarentena()`, no `gerador-do-mapa/cidades.py`. Entra-se na tenda do posto, em 22 tendas militares, nas três do hospital, no comando, no galpão da triagem e no paiol; o resto das fileiras são tendas fechadas. O paiol é um abrigo de concreto coberto de terra. O chão pisado das tendas vem de `BATIDO`.

### 4.6 `serra` · Serra do Corisco
A parte alta do vale: estrada de terra em rampa, mata, pedra e as três obras da CMC (torre, mina e represa). Pouca construção e muito desnível. Os caminhos são estreitos e têm barranco de um lado, o que torna o `corredor` e a `sirene` mais perigosos do que a quantidade sugere. O jogo termina aqui, na represa ou na mina.

| | |
|---|---|
| Tamanho | 1064 × 624 m, dos quais cerca de um terço é reservatório e pico que não se sobe |
| Marcos de longe | A torre de rádio com luz vermelha no topo. O paredão da represa. A água parada do reservatório |
| Construções sorteadas | Nenhuma fora dos pontos de interesse |
| Densidade | Linha `serra`. Na chuva o `inchado` dobra |

| id | Nome | `(x, z)` | Arquétipo | Andares | Saque | Perigo | Para que serve |
|---|---|---|---|---|---|---|---|
| `torre-de-radio` | Torre de rádio | `(-380, -520)` | única (torre de 40 m) + `loja` | 1 | `saque-eletrica` | 4 | De onde Marta fala. Marco visto do mapa inteiro |
| `vila-dos-mineiros` | Vila dos Mineiros | `(-520, -580)` | `casa-terrea` (6) | 1 | `saque-casa` | 4 | Último saque comum antes da mina |
| `mina-do-corisco` | Mina do Corisco | `(-620, -640)` | única (boca da mina) + `galpao` | 1 | `saque-industrial` | 5 | Local do `final-lacre` |
| `captacao` | Estação de captação | `(-260, -880)` | `galpao` | 1 | `saque-laboratorio` | 5 | Captação de água da CMC na margem do reservatório |
| `casa-de-forca` | Casa de força | `(-122, -844)` | `publico` | 2 | `saque-eletrica` | 5 | Ao pé da represa. Acesso às comportas |
| `represa-do-corisco` | Represa do Corisco | `(-80, -880)` | única (barragem de 200 m) | - | `saque-eletrica` | 5 | Local do `final-comportas` |

**Como ficou (0.11.0).** `serra()` em `cidades.py`. Os prédios em que se entra são `torre-de-radio` (-395, -526), `mineiro-1` a `mineiro-6` ao longo da estrada (-525, -572), `mina-do-corisco` (-638, -645), `paiol-da-mina` (-601, -644), `captacao` (-275, -885) e `casa-de-forca` (-122, -843). A Galeria 9 desce da boca em (-620, -656) até a câmara da fonte, em z de -708 a -728. A crista da barragem é um piso plano a 52 m, de x -180 a 20 em z -880, com escada da casa de força até a ponta oeste. O tubo novo da CMC acompanha a estrada da mina até a barragem e é a referência para quem se perde.

### 4.7 `ermo` · Entre as regiões
Pasto, capoeira, eucalipto e morros baixos. É o espaço de respiro e o caminho de quem evita a estrada. Quase não tem saque nem Afogados de dia. À noite e na chuva deixa de ser seguro, sem paredes para se abrigar. Os três bloqueios ficam aqui.

| | |
|---|---|
| Tamanho | Cerca de 55% do mapa |
| Marcos de longe | O rio, sempre a leste da Vila e a oeste da cidade. O Morro do Mirante ao norte da cidade. A escarpa ao norte da Vila |
| Construções sorteadas | Cerca de 8 ruínas ou barracões soltos (`casa-terrea` sem telhado), com `saque-rural` |
| Densidade | Linha `ermo` |

| id | Nome | `(x, z)` | Arquétipo | Andares | Saque | Perigo | Para que serve |
|---|---|---|---|---|---|---|---|
| `ponte-velha` | Ponte Velha | `(-60, 200)` | única (ponte de 40 m) | - | `saque-veiculo` | 3 | Bloqueio. Abre no cap. 2 |
| `tunel-do-mirante` | Túnel do Mirante | `(480, -180)` | única (túnel de 80 m) | - | `saque-veiculo` | 4 | Bloqueio. Abre no cap. 4 |
| `portao-da-serra` | Portão da Serra | `(-340, -380)` | única (portão e guarita) | - | `saque-militar` | 4 | Bloqueio. Abre no cap. 5 |
| `fazenda-do-pasto` | Fazenda do Pasto | `(-430, -150)` | `casa-terrea` + `galpao` | 1 | `saque-rural` | 2 | Parada no caminho da serra. Poço |
| `pesqueiro` | Pesqueiro do rio | `(-160, 50)` | `casa-terrea` | 1 | `saque-rural` | 2 | Mostra o rio de perto antes da ponte. Bicicleta |

**Como ficou (0.12.0).** `campo()` em `cidades.py` enche o caminho: Fazenda do Pasto (-430, -150), com casa e galpão em que se entra, Pesqueiro (-160, 50) com açude e quiosque, Ponte Caída (184, 704) e perto de 25 paradas de beira de estrada (capelinha, cruz, porteira, ponto de ônibus, carro largado). `quintais()` põe terra pisada, horta, varal e galinheiro nas casas da Vila.

### 4.8 Resumo
| Zona | Pontos de interesse | Perigo dos pontos | Lotes sorteados |
|---|---|---|---|
| `rodovia` | 7 | 1 a 2 | ~10 |
| `vila` | 7 | 1 a 3 | ~56 |
| `cidade` | 9 | 3 a 4 | ~120 |
| `industrial` | 6 | 3 a 5 | ~18 |
| `quarentena` | 6 | 4 a 5 | ~24 |
| `serra` | 6 | 4 a 5 | 0 |
| `ermo` | 5 | 2 a 4 | ~8 |
| **Total** | **46** | | **~236** |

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
| `nos` | 61 | ~1 900 |
| `trechos` | 68 | ~2 900 |
| `pois` | 46 | ~7 500 |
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
