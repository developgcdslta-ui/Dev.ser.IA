# Água Parada · Plano mestre

Este é o documento que manda. Os outros arquivos de `plano/` detalham cada parte e **não podem contradizer este**. Se uma decisão mudar, muda aqui primeiro.

> **Decisões provisórias** (o dono do projeto ainda não confirmou; trocar é barato enquanto estiverem só aqui):
> o nome "Água Parada" (slug `agua-parada`), a história da água contaminada e a construção por **peças** (parede, piso, porta) em vez de blocos cúbicos.

## 1. O jogo em uma frase
Mundo aberto de sobrevivência em 1ª e 3ª pessoa num vale em quarentena: explorar cidades abandonadas, saquear, dirigir, fabricar armas, construir uma base e descobrir por que a água transformou as pessoas.

## 2. Pilares (o que decide qualquer dúvida de projeto)
1. **A água manda.** Água limpa é o recurso central; chuva é ameaça; a história termina na represa. Todo sistema deve tocar nisso de algum jeito.
2. **Barulho tem preço.** Tiro, motor e buzina atraem os Afogados. Jogar em silêncio é sempre possível e sempre mais lento.
3. **O mundo é um só.** As casas do mapa e a base do jogador usam o mesmo kit de peças; tudo o que se vê dá para entrar, subir ou desmontar.
4. **Cabe num celular.** 60 qps no Galaxy S10, um arquivo de até 6 MB, partidas que se retomam em segundos. Nenhuma ideia entra se estourar isso.
5. **Sem sangue, com tensão.** Visual low-poly estilizado, sem gore (classificação 14). O medo vem de som, escuridão, chuva e quantidade.

## 3. Onde o jogo roda e o que isso impõe
Regras do Console: `AGENTS.md` da raiz e `docs/01` a `docs/08`. O que mais pesa aqui:

| Regra | Decisão do jogo |
|---|---|
| Um HTML só, até 6 MB, sem rede | Geometria, texturas e sons **gerados por código**. Meta do cartucho: **abaixo de 2,5 MB** (three 0,66 + código ~1,2 + dados ~0,3) |
| Sem WebAssembly, sem Workers | Geração do mundo fatiada: no máximo 3 ms por quadro |
| ES2019 | Nada de `?.`, `??`, campos de classe (o montador recusa) |
| Abre sempre na cabine; a tela cheia (~828×411) só é aceita depois de um toque real | **O jogo é jogado só em tela cheia, com os próprios botões de toque** (decisão do dono do projeto). Na cabine existe apenas a porta "Toque para jogar". Os botões do Console não são necessários em nenhum momento |
| Save só em `localStorage`, ~250 KB | Mundo nasce de uma **semente fixa**; o save guarda só diferenças |
| 40–50 chamadas de desenho e ~50 mil triângulos | Personagens em **partes rígidas instanciadas** (ver §6), cenário fundido por pedaço, neblina |
| Convenção de botões | Vale para o contrato `PulsyGame`, que continua completo (pausa, salvar, continuar) e aceita controle físico, mas não é o caminho principal. Cada ação tem botão próprio na tela |

**Por que tudo por código:** quem constrói este jogo são agentes de IA, que não usam Blender. Malhas feitas por funções (`Malhas.*`) pesam quase nada, são editáveis em texto e saem coerentes entre si. Modelos `.glb` continuam possíveis mais tarde para peças de destaque, se alguém modelar.

## 4. Escopo fechado da versão 1.0

| Parte | Quantidade |
|---|---|
| Mapa | 2048 × 2048 m, 6 regiões, ~40 pontos de interesse, 4 terrenos de base |
| História | 6 capítulos, ~30 bilhetes, ~20 transmissões de rádio, 2 finais |
| Armas | 4 corpo a corpo, 10 de fogo/à distância, 3 arremessáveis |
| Itens | ~100 (comida, água, remédio, munição, materiais, peças, ferramentas, chaves; inclui os 12 da história) |
| Afogados | 5 tipos + horda |
| Veículos | 4 (bicicleta, moto, sedã, picape) |
| Construção | ~24 peças + 10 estruturas funcionais |
| Receitas | ~50 |

Fora da 1.0: multijogador, NPCs que andam e conversam (só rádio e bilhetes), animais, barcos, interiores com mais de 2 andares fora dos prédios marcados, clima além de sol/nublado/chuva/tempestade.

## 5. O laço de jogo
- **Minuto a minuto:** andar, olhar, decidir entre silêncio e barulho, saquear, fugir ou lutar.
- **Sessão (15–30 min):** sair da base com um objetivo (remédio, gasolina, peça), voltar antes da chuva ou da noite, guardar, fabricar, melhorar a base.
- **Jogo inteiro (8–12 h):** abrir regiões pela história, trocar bicicleta por picape, pistola por fuzil, barraca por fortaleza, e chegar à represa.

Tempo do mundo: 1 dia = 24 min reais (dia 16 min, noite 8 min). Chuva: sorteada por dia, com aviso no rádio e no céu 2 min antes.

## 6. Decisões técnicas que valem para todos os módulos
Detalhes e contratos em [`50-arquitetura.md`](50-arquitetura.md).

- **Motor:** three r186 mínimo do kit `modelo-3d/`. Projeto em `jogos/agua-parada/fonte/`, montado em `jogos/agua-parada/cartucho.html`.
- **Unidades:** 1 unidade = 1 m. Y para cima, X para leste, Z para o sul. Origem no centro do mapa (−1024 a +1024).
- **Pedaços:** 64 × 64 m (32 × 32 = 1024 pedaços). Carregados num raio de 2 (até 25); gerados aos poucos; descartados com `dispose`.
- **Terreno:** função de altura determinística (ruído + mapa macro pintado à mão em baixa resolução). Malha de 4 m por célula, cor por vértice.
- **Kit de peças:** grade de **2 m** na horizontal e **3 m** por andar. Paredes ficam nas arestas da grade; pisos e telhados, nas células.
- **Personagens (jogador, Afogados):** 6 partes rígidas (cabeça, tronco, 2 braços, 2 pernas) em `InstancedMesh`, animadas por código. Todos os Afogados juntos custam **6 chamadas de desenho**, sejam 5 ou 40.
- **Colisão própria:** altura do terreno + grade espacial de caixas (peças) e círculos (objetos). Tiros por raio contra essa grade. Sem motor de física.
- **Veículos:** modelo arcade de bicicleta (2 eixos) sobre a função de altura.
- **Dados fora do código:** tabelas em `fonte/ativos/dados/*.json` (itens, armas, afogados, receitas, mapa, história).
- **Módulos que se registram:** cada sistema chama `Sistemas.registrar(...)`; o laço em `80-jogo.js` não é editado a cada sistema novo.

### Orçamento por quadro (Galaxy S10, 60 qps)
> Os tetos por nível de qualidade agora estão em [`45-direcao-visual.md`](45-direcao-visual.md). A tabela abaixo é a divisão de partida da qualidade média.

| | Chamadas | Triângulos |
|---|---|---|
| Terreno (pedaços visíveis) | 9 | 5 mil |
| Construções fundidas | 9 | 15 mil |
| Objetos instanciados (árvores, postes, sucata, cercas) | 6 | 8 mil |
| Afogados (até 40) | 6 | 8 mil |
| Jogador e arma | 3 | 2 mil |
| Veículos (até 3 visíveis) | 3 | 4 mil |
| Céu, chuva, efeitos | 4 | 2 mil |
| **Total** | **40** | **44 mil** |

CPU por quadro: simulação ≤ 4 ms, geração de mundo ≤ 3 ms, o resto para o three desenhar.

## 7. Etapas (cada uma termina jogável e validada)
Tarefas, donos de arquivo e ordem em [`60-roteiro-de-construcao.md`](60-roteiro-de-construcao.md).

| Etapa | Entrega | Pronto quando |
|---|---|---|
| 1. Protótipo técnico | Terreno por pedaços, jogador em 1ª/3ª pessoa, controles de toque próprios, pausa, save | Anda-se pelo mapa a 60 qps em tela cheia; montar, validar e testar passam |
| 2. Combate | Afogados (andarilho), corpo a corpo, pistola, vida, barulho, HUD | Dá para morrer e para limpar uma rua |
| 3. Mundo | Estradas, a Vila com casas de peças, saque, inventário, mochila | Uma ida e volta de saque completa |
| 4. Veículos | Bicicleta, sedã, moto, picape, combustível, porta-malas | Atravessa-se o mapa dirigindo |
| 5. Construção | Modo construção nos terrenos, estruturas, fabricação, sobrevivência completa | Uma base funcional com água limpa |
| 6. Mapa completo | 6 regiões, 5 tipos de Afogado, todas as armas, dia/noite e chuva | Todo o mapa visitável, hordas na chuva |
| 7. História e acabamento | Capítulos, rádio, bilhetes, finais, equilíbrio, capa, envio | Jogo zerável do começo ao fim |

## 8. Índice do plano
| Arquivo | Conteúdo |
|---|---|
| `00-plano-mestre.md` | Este documento |
| `10-historia.md` | Enredo, capítulos, objetivos, bilhetes, transmissões, finais |
| `20-mapa.md` | Regiões, coordenadas, estradas, pontos de interesse, terrenos de base, saque por lugar |
| `30-sistemas.md` | Sobrevivência, armas, itens, Afogados, veículos, construção, fabricação, com números |
| `40-controles-e-telas.md` | Os dois modos de controle, HUD, mochila, pausa, todas as telas |
| `45-direcao-visual.md` | O alvo gráfico, luz, paleta, tetos por nível de qualidade |
| `50-arquitetura.md` | Módulos, contratos entre eles, formato do save, testes, regras para agentes |
| `60-roteiro-de-construcao.md` | Tarefas por etapa, o que roda em paralelo, critério de pronto |
