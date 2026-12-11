# Água Parada · Glossário e ids canônicos

Nomes e ids que **todos** os documentos, tabelas e módulos usam iguais. Ids em minúsculas com hífens. Id novo: acrescente aqui no mesmo commit.

## Mundo
- Mapa: 2048 × 2048 m. X cresce para leste, Z cresce para o **sul**, origem no centro (−1024 a +1024). Coordenadas escritas como `(x, z)`.
- Lugar fictício: o **Vale do Corisco**, interior do Brasil. Nenhum nome de empresa, marca ou pessoa real.
- A empresa: **Companhia Mineradora Corisco (CMC)**. A represa: **Represa do Corisco**. O rio: **Rio Corisco**, que desce da represa (norte) para o sudeste e separa a Vila da Cidade.
- Os infectados: **Afogados**. A doença: "a Água" (ninguém no jogo usa um nome científico).
- A voz do rádio: **Marta**, técnica da usina, que fala da torre de rádio.

## Regiões (`Mundo.zona` devolve o número)
| nº | id | Nome | Centro aproximado | Perigo |
|---|---|---|---|---|
| 0 | `ermo` | Mato, pasto e morros entre as regiões | — | baixo |
| 1 | `rodovia` | Rodovia e zona rural (início do jogo em `(-760, 700)`) | `(-700, 620)` | baixo |
| 2 | `vila` | Vila do Entroncamento | `(-420, 260)` | baixo |
| 3 | `cidade` | Santa Aurora | `(300, 120)` | médio |
| 4 | `industrial` | Distrito Industrial | `(560, 640)` | médio/alto |
| 5 | `quarentena` | Zona de Quarentena (militar) | `(620, -420)` | alto |
| 6 | `serra` | Serra do Corisco: mina `(-620, -640)`, torre de rádio `(-380, -520)`, represa `(-80, -880)` | `(-300, -700)` | final |

Bloqueios da história: **Ponte Velha** em `(-60, 200)` (Vila → Cidade, abre no cap. 2), **Túnel do Mirante** em `(480, -180)` (Cidade → Quarentena, abre no cap. 4), **Portão da Serra** em `(-340, -380)` (abre no cap. 5).

## Terrenos de base
| id | Onde | Tamanho |
|---|---|---|
| `lote-sitio` | Sítio na zona rural `(-700, 560)` | 32 × 32 m |
| `lote-campo` | Campo de futebol da Vila `(-360, 330)` | 48 × 32 m |
| `lote-estacionamento` | Estacionamento em Santa Aurora `(380, 40)` | 40 × 40 m |
| `lote-patio` | Pátio de cargas do Distrito `(600, 700)` | 48 × 48 m |

## Capítulos
| nº | id | Título | Região |
|---|---|---|---|
| 1 | `comboio` | O Comboio | rodovia |
| 2 | `entroncamento` | Entroncamento | vila |
| 3 | `santa-aurora` | Santa Aurora | cidade |
| 4 | `ferro-e-fumaca` | Ferro e Fumaça | industrial |
| 5 | `quarentena` | Quarentena | quarentena |
| 6 | `agua-parada` | Água Parada | serra |

Finais: `final-comportas` (abrir as comportas e esvaziar o reservatório) e `final-lacre` (lacrar a mina e desligar a captação).

## Armas
| Tipo | ids |
|---|---|
| Corpo a corpo | `pe-de-cabra`, `bastao`, `facao`, `machado` |
| Fogo e à distância | `pistola`, `revolver`, `submetralhadora`, `escopeta`, `arma-de-cano` (improvisada), `rifle-de-caca`, `fuzil`, `besta`, `lanca-chamas`, `lanca-granadas` |
| Arremessáveis | `garrafa-incendiaria`, `isca-sonora`, `granada` |
| Munição | `municao-9mm`, `municao-38`, `cartucho-12`, `municao-556`, `municao-762`, `virote`, `combustivel-de-lanca`, `granada-40` |

Deck nativo do Console (`docs/05`): `pistol` = pistola, revolver · `shotgun` = escopeta, arma-de-cano · `smg` = submetralhadora · `rifle` = fuzil, rifle-de-caca, besta · `flamer` = lanca-chamas · `launcher` = lanca-granadas.

## Afogados
`andarilho` (lento, comum) · `corredor` (rápido, frágil) · `inchado` (lento, resistente, solta água contaminada ao cair) · `blindado` (ex-militar com colete e capacete) · `sirene` (grita e chama os outros). **Horda**: evento, não tipo.

## Veículos
`bicicleta` (silenciosa, sem combustível) · `moto` · `sedan` · `picape` (carga grande).

## Barras do jogador
`vida`, `fome`, `sede`, `folego` (0 a 100). Água: `agua-suja`, `agua-limpa`.

## Modos e câmera
Modo do jogador: `ape`, `veiculo`, `construcao`. Câmera: `1` (primeira pessoa) ou `3` (terceira).

## Estados e dificuldade
Estados do jogador: `sangramento`, `fratura`, `infeccao`, `enjoo`, `encharcado`. Dificuldades: `leve`, `normal`, `dura`.

## Quem é dono de quais ids
| Ids | Documento dono |
|---|---|
| Regiões, capítulos, armas, munição, Afogados, veículos, barras, estados, dificuldades | este glossário |
| Itens, receitas, peças de construção, estruturas, tabelas de saque | `30-sistemas.md` |
| Pontos de interesse, nós e trechos de estrada, arquétipos de prédio, categorias de saque por lugar | `20-mapa.md` |
| Objetivos, bilhetes, transmissões, flags e itens-chave da história | `10-historia.md` |
| Ações de entrada, telas, chaves de texto | `40-controles-e-telas.md` |

## Vozes e pessoas da história
Detalhe em `10-historia.md`. Vozes de rádio: `voz-marta`, `voz-tiao`, `voz-renan`. Autores de bilhetes e personagens citados: Marta, Tião, Lia, Nilo, Ivo Taveira, Capitão Renan Dorneles, Zilda e a Diretoria da CMC.

## Famílias de ids da história
Objetivos `cN-oM` (e `c6-aM`, `c6-bM` nos dois finais), bilhetes `bilhete-01` a `bilhete-33`, transmissões `radio-01` a `radio-23`, flags com prefixo `f-`. Itens-chave: `radio-de-pilha`, `chave-da-igreja`, `chave-da-ponte`, `cracha-cmc`, `chave-do-sedan`, `chave-da-picape`, `macarico`, `cilindro-de-gas`, `cartao-da-quarentena`, `chaveiro-da-usina`, `chave-do-paiol`, `carga-de-demolicao`, `detonador`.

## Atenção a ids repetidos entre tabelas
`comboio` é capítulo e também ponto de interesse; `quarentena` é capítulo e também região. No código e nos dados, o id vale dentro da sua tabela (capítulos, lugares, zonas), nunca sozinho.

