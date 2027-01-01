# Água Parada · Arquitetura

Como o código se organiza para que várias pessoas (ou agentes) construam ao mesmo tempo sem se atropelar. Leia antes de tocar em `fonte/`. Decisões de jogo: [`00-plano-mestre.md`](00-plano-mestre.md).

## 1. Pastas e comandos
```
jogos/agua-parada/
├── cartucho.html          gerado; nunca edite à mão
├── capa.png  ficha.json
├── plano/                 estes documentos
└── fonte/
    ├── casca.html         HTML e CSS (HUD, telas, botões de toque)
    ├── src/NN-nome.js     módulos, juntados em ordem de número num escopo só
    ├── ativos/dados/      tabelas JSON
    └── testes/            testar.mjs (roteiro no Chrome)
```
Sempre a partir de `modelo-3d/` (depois de `npm install`):
```bash
npm run montar -- --minificar --projeto ../jogos/agua-parada/fonte --saida ../jogos/agua-parada/cartucho.html
node ../ferramentas/validar-cartucho.mjs ../jogos/agua-parada/cartucho.html
node ../jogos/agua-parada/fonte/testes/testar.mjs
```
Os três precisam passar antes de qualquer entrega.

## 2. Regras de código
- **ES2019**, `var` e funções no estilo do kit. Nada de `?.`, `??`, campos de classe, `import`, `async` em laço quente.
- Cada módulo é **um global** criado por uma IIFE: `var Armas = (function () { ... return { ... }; })();`. Nada mais vaza para o escopo.
- Todo ponto de entrada externo (evento do DOM, método do `PulsyGame`, `then`) passa por `protegido(fn, nome)`. Toda promessa tem `.catch`.
- **Zero alocação no laço:** nada de `new`, `[]`, `{}` ou `.map` por quadro. Vetores temporários são criados uma vez no topo do módulo.
- Números lidos de fora (save, dados): `Number.isFinite(n) ? n : padrao`. Nunca `Number(x) || padrao`.
- Textos de interface em `TXT` (pt-BR obrigatório; en e es quando houver).
- Palavras proibidas pelo validador não podem aparecer **nem em comentário**: os nomes das APIs de rede, de execução dinâmica, de armazenamento fora do `localStorage`, de módulos dinâmicos, de WebAssembly e de workers (a lista exata está em `ferramentas/validar-cartucho.mjs`).
- Comentários dizem o porquê. Nomes em português, como no kit.

## 3. Módulos e donos
Um arquivo tem **um dono por tarefa**. Quem precisa de algo de outro módulo pede a função no contrato (§4), não edita o arquivo alheio. `casca.html`, `80-jogo.js` e `99-inicio.js` são do **integrador**.

| Arquivo | Global | Responsabilidade | Etapa |
|---|---|---|---|
| `00-base.js` | `JOGO_ID`, `TXT`, `t`, utilidades, `Eventos`, `Sistemas`, `Sorte` | Base, textos, barramento de eventos, registro de sistemas, sorteio com semente | 1 |
| `02-dados.js` | `Dados` | Lê e valida as tabelas de `ativos/dados/` | 2 |
| `05-ativos.js` | `Ativos` | Do kit, sem mudanças | 1 |
| `10-entrada.js` | `Entrada` | Console, teclado/mouse e toque viram **ações** (§5) | 1 |
| `12-toque.js` | `Toque` | Desenha e troca os conjuntos de botões de toque (a pé, veículo, construção) | 1 |
| `20-som.js` | `Som` | Efeitos, ambiente, motor, rádio, tudo sintetizado | 1 |
| `30-palco.js` | `Palco` | Renderizador, qualidade automática, câmera | 1 |
| `32-malhas.js` | `Malhas` | Fábrica de geometria por código: peças, objetos, partes de personagem, veículos | 1 |
| `21-som-receitas.js` | — | Receitas dos sons, separadas do motor | 1 |
| `16-sons-de-arma.js` | `SonsDeArma` | Tiro, mecanismo, golpe e impacto de cada arma | 8 |
| `17-sons-de-uso.js` | `SonsDeUso` | Som de cada item e `tempo(id, gesto)`: em que fração do gesto cada um toca | 8 |
| `18-lugares-do-som.js` | `Lugares` | Que lugar é este, o eco dele e quem fala nele a cada hora | 8 |
| `19-viola.js` | `Viola` | A corda dedilhada, as modas e as frases soltas | 8 |
| `33` a `38-malhas-*.js` | `Malhas` | Personagem, armas, natureza, objetos, veículos e Afogado, cada um no seu arquivo | 1 |
| `39-poses.js` | `Malhas.pose` | Como o corpo se mexe: poses, passadas, golpes, quedas | 1 |
| `40-mundo.js` | `Mundo` | Semente, `altura(x,z)`, `zona(x,z)`, mapa macro | 1 |
| `41-bonecos.js` | `Bonecos` | Desenha lotes de personagens e mistura as poses | 1 |
| `42-pedacos.js` | `Pedacos` | Carrega, gera aos poucos e descarta os pedaços de 64 m | 1 |
| `44-estradas.js` | `Estradas` | Grafo de estradas, faixas de asfalto, `naEstrada(x,z)` | 3 |
| `43-vegetacao.js` | `Vegetacao` | Capim, arbustos e flores com vento | 1 |
| `45-cenario.js` | `Cenario` | Objetos soltos do mapa e recipientes de saque | 3 |
| `46-construcoes.js` | `Construcoes` | Prédios do mapa feitos de peças, portas, interiores | 3 |
| `47-agua.js` | `Agua` | Rio, represa, açudes e poças | 3 |
| `48-colisao.js` | `Colisao` | Grade espacial, mover com colisão, raio para tiros | 1 |
| `49-ar.js` | `Ar` | Urubus, folhas, papel, redemoinho, fumaça, insetos e neblina baixa | 3 |
| `53-clima.js` | `Clima` | Relógio do dia, luz e céu de cada hora, chuva, tempestade, lanterna e farol. Leia as cores e a luz em `Palco.luzes/nevoa/clima/ceuDados` | 6 |
| `55-malhas-dirigiveis.js` | `Malhas` | Sedã, picape, moto e bicicleta de dirigir (os de cenário ficam no `37`) | 4 |
| `50-jogador.js` | `Jogador` | Movimento, estados, câmera em 1ª e 3ª pessoa | 1 |
| `51-letreiros.js` | `Letreiros` | Todo texto escrito no mundo, numa malha só | 3 |
| `52-sobrevivencia.js` | `Sobrevivencia` | Vida, fome, sede, fôlego, efeitos | 2 e 5 |
| `54-inventario.js` | `Inventario` | Itens, peso, atalhos, contêineres | 3 |
| `56-armas.js` | `Armas` | Equipar, atirar, recarregar, corpo a corpo, barulho, deck de armas | 2 |
| `58-efeitos.js` | `Efeitos` | Clarão, fumaça, lascas, marcas, cápsulas | 2 |
| `59-fabricacao.js` (a fazer) | `Fabricacao` | Receitas e bancadas | 5 |
| `60-saves.js` | `Saves` | Partida e preferências, migração | 1 |
| `62-afogados.js` | `Afogados` | Reserva de instâncias, IA, surgimento por zona, hordas | 2 |
| `61-veiculo-visual.js` | `VeiculoVisual` | Desenho, rodas, vidros, luzes e sombra dos dirigíveis | 4 |
| `63-bichos.js` | `Bichos` | Cão, galinha, boi, cavalo, passarinho e garça, numa malha só, com três formas cada. `Bichos.susto(x, z, raio)` | 6 |
| `64-veiculos.js` | `Veiculos` | Direção arcade, combustível, dano, porta-malas | 4 |
| `94-malhas-estrada.js` (fim) | `CarrosAbertos` | A tampa ou as portas de trás do carro parado girando enquanto se vasculha; fora disso não desenha nada | 4 |
| `98-comodos.js` | `Comodos` | O que se põe a mais nos cômodos (cortina, tapete, lâmpada, azulejo, folhas), sempre depois dos móveis que guardam coisa | 4 |
| `65-sombras.js` | `Sombras` | Sombra de contato do jogador e dos Afogados, numa chamada | 2 |
| `66-base.js` | `Base` | Modo construção, peças do jogador, estruturas funcionais | 5 |
| `68-saque.js` | `Saque` | Contêineres do mundo e tabelas de saque determinísticas | 3 |
| `70-telas.js` | `Telas` | Menus navegáveis (título, pausa, opções, ajuda, fim) | 1 |
| `72-hud.js` | `Hud` | Barras, munição, bússola, avisos, rádio | 2 |
| `74-mochila.js` | `Mochila` | Tela da mochila: inventário, fabricação, mapa, diário | 3 |
| `78-historia.js` | `Historia` | Capítulos, objetivos, bilhetes, transmissões | 7 |
| `80-jogo.js` | `Jogo` | Estados, laço, pausa, sessão, tela cheia | 1 |
| `99-inicio.js` | `PulsyGame` | O contrato com o Console | 1 |

## 4. Contratos entre módulos

### 4.1 `Sistemas` (em `00-base.js`)
O laço não conhece os sistemas pelo nome. Cada módulo se registra ao ser carregado:
```js
Sistemas.registrar({
  nome: 'afogados',
  ordem: 62,                      // o número do arquivo: define a ordem de atualização
  iniciar: function () {},        // uma vez, depois de o Palco existir
  novaPartida: function () {},    // zera o estado da partida
  atualizar: function (dt) {},    // a cada quadro de jogo (dt em segundos, no máximo 1/30)
  aoPausar: function (pausado) {},
  salvar: function () { return {}; },      // só dados simples e pequenos
  carregar: function (d) {},               // d pode ser undefined (save antigo): use padrões
  descartar: function () {},      // libera geometria e textura ao voltar ao menu
});
```
Todos os campos, menos `nome`, são opcionais. `Jogo` chama cada um dentro de `try/catch`: um sistema com erro não derruba os outros.

### 4.2 `Eventos` (em `00-base.js`)
Barramento mínimo, sem alocar por emissão (os dados são **3 números e 1 valor**, não um objeto novo):
```js
Eventos.ouvir('barulho', function (x, z, raio, origem) {});
Eventos.emitir('barulho', x, z, raio, 'tiro');
```
| Evento | Argumentos | Quem emite | Quem ouve |
|---|---|---|---|
| `barulho` | x, z, raio, origem | Armas, Veiculos, Jogador, Base | Afogados |
| `dano-jogador` | quantidade, x, z, tipo | Afogados, Sobrevivencia | Hud, Som, Jogador |
| `afogado-morto` | x, z, tipo, id | Afogados | Historia, Saque, Som |
| `item-pego` | idItem, quantidade, 0, origem | Inventario, Saque | Hud, Historia |
| `item-usado` | idItem, 1, 0, tipo | Inventario, Saque | Hud, Som |
| `vasculhou` | x, z, quantos itens, idRecipiente | Saque | Historia |
| `entrou-zona` | idZona, 0, 0, idAnterior | Mundo | Hud, Historia, Som, Afogados |
| `objetivo` | 0, 0, 0, idObjetivo | Historia | Hud, Mochila |
| `tempo` | hora, dia, 0, fase | Clima | Afogados, Hud, Som |
| `chuva` | intensidade, 0, 0, estado | Clima | Afogados, Sobrevivencia, Som, Base |
| `aviso` | 0, 0, duracao, texto | qualquer um | Hud |
| `modo` | 0, 0, 0, 'ape' \| 'veiculo' \| 'construcao' | Jogador, Veiculos, Base | Toque, Hud, Entrada |
| `horda` | x, z, tamanho, 'aviso' \| 'ativa' \| 'fim' | Afogados | Hud, Som, Base |
| `estado-jogador` | 0, 0, ligado (0 ou 1), idEstado | Sobrevivencia | Hud |

Novo evento: acrescente a linha aqui no mesmo commit.

### 4.3 Funções que os outros módulos podem chamar
Só estas são estáveis. Mudar assinatura exige atualizar este documento.

```
Mundo.altura(x, z) → y                  Mundo.zona(x, z) → idZona (número)
Mundo.semente                           Mundo.normal(x, z, saida) → saida
Mundo.plano(x, z) → 0..1 (quanto o chão foi aplainado ali)      Mundo.nomeZona(id) → texto
Sorte.de(a, b, c) → função () → [0,1)   // gerador determinístico a partir de até 3 inteiros

Mundo.ocupado(x, z, margem) → boolean   // há estrada ou construção ali? mato e árvore não nascem
Estradas.ajustar(x, z, y) → y           Estradas.ocupa(x, z, margem) → boolean     Estradas.tipoEm(x, z) → '' | 'rodovia' | 'rua' | 'terra'
Construcoes.ocupa(x, z, margem) → boolean        Construcoes.dentro(x, y, z) → boolean   // debaixo de teto
Construcoes.portaPerto(x, y, z, alcance) → porta | null            Construcoes.usarPorta(porta)
Construcoes.luzEm(x, y, z) → 0,22..1             // luz do cômodo; 1 ao ar livre. Escurece jogador, Afogados e arma
Construcoes.recipientePerto(x, y, z, fx, fz, alcance) → recipiente | null      Construcoes.recipientes() → lista
Construcoes.marcarVasculhado(id, sim)            // recipiente = { id, tipo, x, y, z, predio, zona, categoria }; id estável
Agua.nivel(x, z) → altura | null no seco         Agua.fundo(x, z)      Agua.margem(x, z)      Agua.perto(...)
Mundo.aguaEm(x, z) → altura | -Infinity no seco
Palco.aquecer()                         // compila no carregamento tudo o que está escondido (senão o 1º tiro engasga)
Palco.aoDesenhar(fn)                    // fn(camera, qualidade) antes de cada desenho: é onde cada um corta o que não se vê
Palco.direcaoSol (Vector3 unitário, do chão para o sol)

Colisao.mover(corpo, dx, dz) → corpo    // corpo = {x, y, z, raio, altura}; desliza nas paredes
Colisao.raio(ox, oy, oz, dx, dy, dz, alcance, saida) → saida | null   // {x, y, z, dist, tipo, id}
Colisao.pisoEm(x, z, y) → y do piso mais alto abaixo de y (terreno ou peça)
Colisao.inserirCaixa(caixa) → id        Colisao.remover(id)
Colisao.inserirCirculo(x, z, raio, y, altura) → id   // troncos, pedras, postes
Jogador.registrarInteracao(fn)          // só o Jogador ouve `interagir`; quem se usa com o botão se registra
Colisao.livre(x, z, raio) → boolean

Pedacos.aoGerar(fn)   // fn(cx, cz, grupo, sorte): outros módulos povoam o pedaço
Pedacos.cobrir(cx, cz, m) // m = 128 × 128 (meio metro por ponto, 255 = terra escondida pela pista) ou null: ali o chão só grava a profundidade
Pedacos.aoDescartar(fn)                 Pedacos.pronto(cx, cz) → boolean
Pedacos.preparar(x, z)                  // gera de uma vez em volta do ponto (carregar, retomar, teleportar)
Pedacos.prepararUmPouco(x, z, ms) → quantas tarefas faltam   // a mesma coisa em fatias: é assim que o jogo carrega
Estradas.capa(x, z) → quanto o asfalto fica acima do terreno (Colisao.pisoEm já soma)
Som.registrar(nome, ficha, variantes)   // som novo; o 6º número da ficha é a taxa de amostras
Clima.noite / .fase / .chuva (0..1) / .estado / .exposto / .lanterna      Clima.avancar(horas)      Clima.secar()
Pedacos.TAM → 64

Jogador.pos (Vector3, só leitura)       Jogador.rumo → radianos
Jogador.modo → 'ape' | 'veiculo' | 'construcao'
Jogador.mira(saidaOrigem, saidaDirecao) // de onde e para onde sai o tiro
Jogador.teleportar(x, z)                Jogador.cam → 1 | 3

Sobrevivencia.vida / .folego / .morto (só leitura)       Sobrevivencia.gastarFolego(n) → boolean     Sobrevivencia.curar(n)
Armas.estado(saida) → saida { id, nome, corpo, pente, tamanho, reserva, recarregando (0..1), dispersao (graus), mirando }
Afogados.raio(ox, oy, oz, dx, dy, dz, alcance, saida) → saida | null   // { id, dist, parte: 'cabeca' | 'tronco' | 'pernas', x, y, z }
Inventario.adicionar(idItem, qtd) → quantidade que coube
Inventario.remover(idItem, qtd) → boolean       Inventario.conta(idItem) → número
Sobrevivencia.ferir(qtd, tipo)                  Sobrevivencia.vida → 0..100
Armas.equipada → idArma | null                  Armas.equipar(idArma) → boolean
Afogados.perto(x, z, raio) → número             Afogados.ferirEm(id, dano, dx, dz)
Hud.aviso(texto, segundos)                      Som.tocar(nome, volume, x, z)
Dados.item(id) / .arma(id) / .afogado(id) / .receita(id) / .veiculo(id) / .peca(id) / .saque(id) / .lista(tabela)
Afogados.surgirHorda(x, z, n, direcao)          // História e Base disparam hordas
```

### 4.3.1 Contrato da base (etapa 5)
```
// 66-base.js · peças: grade, encaixe, apoio, colisão, malha fundida por terreno, vida, save
Base.lotes → [{ i, id, x0, x1, z0, z1, y }]        Base.loteEm(x, z) → índice do terreno | -1
Base.pecas(lote) → [peca]      // peca = { n (número único na partida), id, lote, cx, cz, andar, giro, x, y, z, rumo, vida, dados }
Base.por(id, lote, cx, cz, andar, giro, de_graca) → peca | null        Base.tirar(peca, motivo)   // 'desmontada' | 'destruida' | 'sem-apoio'
Base.impedimento(id, lote, cx, cz, andar, giro) → '' | motivo          Base.coberto(x, y, z) → boolean   // debaixo de teto do jogador
Base.ferir(peca, dano, x, z, quem) → vida que sobrou                   Base.consertar(peca) → boolean
Base.barrando(x, z, ux, uz, dist) → peca | null    // a peça sólida à frente de quem anda: é nela que o Afogado bate
Base.conta(idItem) / Base.gastar(pares) → boolean  // materiais da mochila e dos baús do terreno onde se está
Base.aoMudar(fn(lote, peca, que))                  // 'por' | 'tirar' | 'ferir' | 'carregar'
Base.entrar() / Base.sair()                        // modo construção; Base.construindo
// 67-estruturas.js · o que cada estrutura faz (peca.dados é dele: objeto simples e pequeno, salvo junto da peça)
Estruturas.bancadas(x, z) → { fogueira, bancada, 'bancada-mecanica', gerador }   // a até 3 m e funcionando; gerador = ligado no terreno (a mecânica leva metade do tempo)
Estruturas.baus(lote) → [peca]    // peca.dados.i = [[idItem, qtd], …]   Estruturas.cama → { x, y, z, rumo } | null (ponto de retorno)
Estruturas.fachos → [{ x, y, z, rumo, alcance }] acesos agora (holofotes)
// 57-malhas-base.js · Malhas.pecaDeBase(id, variacao, nivel) → geometria   Malhas.niveisDeBase(lista, x, z, qualidade)   Malhas.folhaDeBase(id)   face de fora = +Z
//    (célula de (0,0,0) a (2,3,2), parede ao longo de X em z = 0)
// 59-fabricacao.js · Fabricacao.lista(aba) → receitas à vista       .falta(id) → '' | motivo       .fazer(id) → 'feito' | motivo
// 74-mochila.js · Jogo.abrirMochila({ bau: { titulo, carga, itens, mudou() } }) abre os dois lados, pôr e tirar; ({ fabricar: 'bancada' }) abre na aba Fabricar
// 69-recursos.js · Recursos.estoque(lote) → [[idItem, qtd], …] vivo | null      Recursos.mudou(lote)      Recursos.cortada(x, z) → boolean
// 42-pedacos.js · Pedacos.arvorePerto(x, z, fx, fz, alcance)  .arvoreDe(idColisao)  .tirarArvore(a, matriz)  .repintarSombra(cx, cz)  .obra / .trocarObra
// Colisao.ocupante, Jogador.obra / .subir / .subindo / .livreAte(x, y, z, dx, dy, dz, D), Vegetacao.replantar(x0, x1, z0, z1)
// 71-ataque.js · Ataque.estado → '' | 'aviso' | 'ativo'
// 53-clima.js · Clima.porLuz(x, y, z, tipo, forca, alcance) → luz { forca }     Clima.tirarLuz(luz)
```
A base não depende da história: sem `Historia`, o capítulo vale 6 para receitas e `min(6, 2 + piso((dia − 1) / 3))` para o tamanho do ataque.

### 4.3.2 Contrato das cidades (etapa 6)
**Três níveis de prédio na cidade.** Longe: a *fachada texturada* (`76-fachadas.js`), uma malha só para todos os prédios das cidades, 20 a 60 triângulos cada, tirada da mesma planta. Perto (cerca de 60 m): o pedaço monta os prédios de verdade, com porta, interior e móveis. Prédio fechado (`cascas` do mapa) é só fachada texturada mais o relevo de perto.
```
// mapa.json, escrito por plano/gerador-do-mapa
predios: [[id, arq, x, z, rumo, cor, uso, giro?], ...]        // entra-se neles; id é a chave dos saves: nunca renumere
cascas:  [[x, z, rumo, nx, nz, andares, cor, uso], ...]      // fechados; nx, nz em células de 2 m
// rumo 0..3 = para onde olha a frente (0 norte, 1 leste, 2 sul, 3 oeste). (x, z) = centro do retângulo.

// 46-construcoes.js
Construcoes.registrar(arq, A, op)   // A: a mesma estrutura de ARQ; op: { saque, patio, cenas, medida: [L, P] }
Construcoes.uso(nome, U)            // U: { nome: chave do letreiro, cor, barrado, toldo, cruz, mobilia, saque, fora }
// 73-predios-urbanos.js registra os arquétipos e usos das cidades.
// 45-cenario.js
Cenario.bloco(obra, x, z, r, que, y0, y1)   // com y0, y1: o interior deste bloco só aparece com o jogador nesta faixa de altura
// 51-letreiros.js: quem tem `U.nome` ganha o letreiro com esse nome; o texto mora lá.
// 44-estradas.js: rua em zona `cidade` ou `industrial` ganha calçada dos dois lados sozinha.
// chao do mapa: 0 calçada, 1 patamar, 2 trilha, 3 borracha, 4 pátio de asfalto, 5 pátio de concreto, 6 pedra da praça
```

### 4.4 Malhas e chamadas de desenho
- A fábrica já existe em `32-malhas.js`: `material`, `peca`, `objeto`, `partes`, `pose`, `boneco`, `veiculo`, `arma`, `colocada`, `fundir`, `pintar`, `triangulos`, `descartar`, e as listas `Malhas.pecas/objetos/veiculos/armas`. Veja tudo montado em `fonte/testes/galeria-malhas.js`.
- Convenções de `Malhas`: geometria sem índice, só `position/normal/color`. Célula de `(0,0,0)` a `(2,3,2)` com a origem no canto; parede ao longo de X em `z = 0`, e `colocada(geo, x, y, z, 1)` gira para a aresta em Z. Personagens, objetos e veículos olham para **+Z**; armas apontam para −Z. O que `peca/objeto/partes/veiculo/arma` devolvem fica em cache e é do módulo: **não** dê `dispose` nisso, só na geometria que você fundiu.
- Geometria só por `Malhas`. Um material por família (`Malhas.material('cenario')`, `'personagem'`, `'veiculo'`), todos Lambert com cor por vértice: fundir geometrias diferentes não aumenta as chamadas.
- Cenário fixo de um pedaço = **1 malha fundida**. Objetos repetidos = `InstancedMesh` global com reserva (árvores, postes, sucata).
- Personagens: `Bonecos` (em `41-bonecos.js`) desenha o lote inteiro em **uma** chamada por nível: perto (até 10 ou 11 m, só na média e na alta, no máximo 4 ou 6) e longe. A pele é uma malha só, com índice; o shader mistura as matrizes de pai e filho em cada junta (atributos `parte`, `feitio`, `peca`) e lê matriz, cor e peças vestidas de uma textura de números. Quantos usam o corpo de perto está em `PERTO`, no `41`.
- Estradas: uma malha só para todos os pedaços; o índice é refeito quando muda o conjunto de pedaços à vista (eram 9 a 12 chamadas na Vila).
- Para saber quem gasta: `__aguaParada.teste.quemDesenha()` devolve chamadas e triângulos por nome, e `teste.desligar(nome)` mede o jogo sem uma parte (malha, sistema, `'hud'` ou `'toque'`).
- A carga é em fatias (`Jogo.montarVale`) e a porta "Toque para jogar" só aparece no fim dela: com a página ocupada, o Console recusava o toque.
- **Carga:** trabalho pesado de um sistema vai em `aquece()`, que devolve uma lista de tarefas curtas; `iniciar` fica leve. Forma nova que possa nascer no meio do jogo entra no forno (`45`, sistema `forno`).
- **Fila depois do título:** o que só existe longe do sítio (mais de 600 m) não segura a carga: `Sistemas.deixar(fn)` dentro do `aquece()`. A fila anda uma tarefa por vez no título, na mochila e na pausa; jogando, só com o jogador parado. Só serve para o que também se monta sozinho na hora de usar. Nos testes, `entrar()` esvazia a fila; `SEM_FILA=1` mede quem pula o título na hora.
- **Tamanho do passo da fila:** até 2.000 triângulos sombreados (`acabar` com `oc`) por passo, e uma forma pesada por vez; `testar-carga.mjs` cobra. O que não se divide e passa disso vai para antes do título, atrás da barra. `ocluir` aceita normal já marcada com o tipo do material (comprimento diferente de 1).
- **Planta d'água:** colunas 4 (taboa) e 5 (aguapé) do desenho da vegetação; entram primeiro na célula e contam no mesmo teto do capim. Coluna nova: some em `COLUNAS`. **Água:** tudo o que é caro no shader (roda, árvore refletida, limo de perto) tem um corte antes; `Agua.onda(x, z, força)` para quem mexe nela.
- **Mundo que nasce aos poucos:** quem gera por quadro pede tempo a `Folga.pedir(quem, max)` e presta conta com `Folga.gastar()`: chão, capim e casas dividem 5 ms.
- **Envio à placa de vídeo:** no máximo perto de 1 MB por quadro com o jogo andando. Malha grande entra na cena com `setDrawRange(0, 0)` e ganha um atributo por quadro; textura grande se remenda com `Palco.remendar`. Normal em `Int8`, cor em meia precisão.
- Quem cria geometria ou textura é quem chama `dispose`.

### 4.8 História (etapa 7A, capítulos 1 a 3)

Sons: `26-som-radio` (chiado e vozes sintetizadas) e `27-som-papel`. Letras dos papéis: `ativos/letras/*.bin` (WOFF2 recortadas; licenças em `LICENCA.md` ao lado). `cenas.json` tem ainda `portas` (nome da tranca → id da porta) e `gente` (bandos parados de cada cena); `giro` é em graus no JSON e em radianos em `Cenas.lugar`.
Quatro peças, cada uma com um dono só. Texto e regra ficam em dados; quem desenha não sabe de capítulo.

| Arquivo | Módulo | O que é |
|---|---|---|
| `ativos/dados/historia.json` | — | Capítulos, objetivos, textos dos bilhetes e do rádio (vêm de `10-historia.md`) |
| `ativos/dados/cenas.json` | — | ONDE está cada coisa da história, e com que forma |
| `79-malhas-historia.js` | `Cenas` | Desenha as coisas da história e as cenas montadas; dá a posição delas no mundo |
| `75-leitura.js` | `Leitura`, `Diario` | A tela de ler um papel e a tela do diário |
| `26-som-radio.js` | `Som` | O chiado e a voz do rádio |
| `78-historia.js` | `Historia` | Estado, gatilhos, objetivos, rádio, trancas |

```
cenas.json: { "coisas": { id: { "f": forma, "e": [x, y, z, giro]                         // no mundo; y acima do chão
                              | "p": idDoPrédio, "l": [lx, ly, lz, giro] } } }            // no espaço da planta do prédio, com o andar em ly
            ids: "bilhete-NN", os itens-chave ("chave-da-ponte"…), e "maleta-comboio", "porta-luvas", "mala-comboio", "caixa-suprimentos",
            "registro-caixa", "volante-1", "volante-2", "guiche-rodoviaria", "portao-ponte", "cama-sitio", "sedan-alarme"
Cenas.lugar(id) → { x, y, z, giro, pronto } ou null       // mundo; `pronto` = o prédio já está montado e dá para chegar lá. Sempre o mesmo objeto por id
Cenas.sumir(id, sim)      // pegou a chave: ela some        Cenas.estado(id, v)   // 0..1: portão abrindo, volante girando, tampa da caixa
Cenas.destacar(id ou '')  // a única que brilha de leve
Leitura.abrir({ n, papel, titulo, lugar, texto, assina, fim() })     // papel: 'aviso' | 'caderno' | 'crianca' | 'oficial' | 'laudo' | 'parede' | 'livro'
Leitura.fechar()   .aberta   .botao(b, apertado) → tratou?
Diario.abrir({ capitulo, titulo, objetivos: [{ txt, feito, atual }], bilhetes: [{ n, titulo, lugar, papel, texto, assina } ou null], radios: [{ quem, texto } ou null], fim() })
Diario.fechar()    .aberto   .botao(b, apertado) → tratou?
Construcoes.trancar(idDaPorta, sim)     // porta trancada não abre: portaPerto devolve `trancada`
```

### 4.9 Capítulo 4 (Ferro e Fumaça)

Mesmas peças da 4.8. Coisas novas em `cenas.json` e o que `Cenas.estado(id, v)` faz com elas:

| Id | Onde | Estado |
|---|---|---|
| `bilhete-21`, `caixa-vermelha` | `garagem-da-frota` | 1 = caixa aberta e vazia |
| `ferramentas-do-tiao` | idem, quadro de ferramentas (chave inglesa) | 1 = levou |
| `bancada-do-tiao` | idem, bancada mecânica do mapa: `Historia` abre a fabricação nela | — |
| `peca-bateria`, `peca-pneu`, `bilhete-22` | `armazem-cmc`; o bilhete na doca | somem com `sumir` |
| `bilhete-23`, `macarico`, `bando-tanque` | `usina-de-beneficiamento`: tanque de decantação com passarela, galpão escuro. O bilhete fica no módulo `usina-oeste` (entrada) e o maçarico no `usina-leste` (fundo) | `macarico` some |
| `caldeira` | `usina-leste`, o fogo na boca do forno | só lugar (para o som) |
| porta `usina-fundos` | `usina-leste:0`. Fica trancada até pegar o maçarico, senão se chega a ele pelos fundos, sem passar pela passarela | `Construcoes.trancar` |
| `bilhete-24`, `radio-do-tiao`, `cilindro-de-gas`, `bando-tiao` | `ferro-velho` | `cilindro-de-gas` só tem lugar, sem forma: a malha é da `Carga` |
| `bilhete-33`, `armario-lab` | `laboratorio-cmc` (opcional) | 1 = armário aberto e vazio |
| `portao-tunel` | boca sul do túnel | 0 fechado; 0..0,9 o corte avança em brasa pela folha; 0,9..1 abre. Só em 1 dá passagem |
| `barreira-quarentena` | saída norte | só lugar |

`82-arremesso.js`: `Arremesso` é o que voa, quebra, queima e toca. `mostrar(id)` (o arco, a cada passo), `lancar(id)`, `explodir(x, y, z, D)` (também do lança-granadas). O arco e o voo usam a mesma conta, então o anel é onde cai. Arco, anéis, labaredas, chamas nos corpos e bola de fogo saem numa chamada só; cada objeto no ar é mais uma.
A mão é das Armas: estado `T` em `56-armas.js`, `Armas.arremessar()`, `Armas.cancelarArremesso()`, `Armas.apontar(i, id)`, `Armas.acabou(id)`. **No atalho, o que se joga é só um apontador**: a quantidade mora em `Inventario.conta(id)`, o peso não conta duas vezes e, na última, o atalho esvazia e a mão volta à arma de antes. `Inventario.ehArma(id)` continua falso para eles; o que cabe num atalho é `Inventario.vaiNaMao(id)`.
`Afogados.distrair(x, z, raio)` é o pulso da isca. `Clima.luzJa(luz)` faz uma luz nova clarear o mundo no mesmo quadro (explosão). `ferirEm(..., 'fogo')` não conta a ninguém onde está o jogador.

`86-carga.js`: `Carga` é o cilindro de gás, que não cabe na mochila. Fica no chão, nos braços (1,5 m/s, sem arma) ou na carga da picape. `Carga.onde` ('chao' | 'bracos' | 'picape'), `Carga.pos`, `Carga.por(x, y, z, rumo)`, `Carga.ligar(sim)`.
Com o cilindro nos braços, quem muda de comportamento lê `Carga.nosBracos`: `Jogador` (velocidade, gesto `carregar`, só aceita interação com `carga: true` ou porta) e `Armas` (guarda a arma). O botão de ataque larga o cilindro. O evento `carga` traz `pegou`, `largou` ou `picape`.
O corte: `Historia.cortando`, `Historia.corteEm` (o ponto em brasa, de `Cenas.pontaDoCorte`). Progresso em segundos (0 a 90) em `H.volta['portao-tunel']`; parado por mais de 8 s, esfria até o último terço; o save guarda só o terço (`t`). As levas entram aos 15, 45 e 75 s (6, 7 e 7; na chuva, 12 cada). `88-macarico.js` só desenha a tocha.
Em `COISAS`: `fica` (pegou, mas a coisa continua na parede), `pode(L)` (condição extra), `origem` e `cada` (barulho e som do que demora), `frente` (só pelo lado de fora), `icone`. Em `capitulos.json`: `depois` (texto quando muda o que falta) e `opc` (não segura o capítulo; no diário vira "Quando der").
As cenas do capítulo 4 estão em `81-cenas-distrito.js`. A usina são três módulos num salão só: `CENARIOS[id].arq` troca o arquétipo do mapa e `A.hall` (em 73, `USINA`) dá as luzes comuns aos três. `Construcoes.escuridao(x, y, z)` diz quanto um galpão é escuro mesmo de dia, e é por ela que a lanterna acende lá dentro. A cor do tubo novo é `Cenas.TUBO_NOVO`, com a faixa `Cenas.TUBO_FAIXA`: use as mesmas na serra, ou o objeto `tubos-novos`.
O túnel é `87-tunel.js` (`Tunel`): o Morro do Mirante no relevo (`Mundo.chao` chama `Tunel.relevo(x, z, y)`), a galeria, a colisão dela e a luz de dentro (`Tunel.dentro(x, z)` de 0 a 1).

- **Duas superfícies onde a galeria passa** (`|x − 480| < 5`, z de −220 a −144): `Mundo.altura` é a pista de baixo; `Mundo.terreno` e `Mundo.topo` são o alto do morro. Em cima se pisa numa fila de caixas em rampa, então quem está lá sempre usa `Colisao.pisoEm(x, z, y)`, nunca `Mundo.altura`.
- `Tunel.relevo(x, z, y, malha)` só soma altura (grade de 4 m com a diagonal da malha do chão) e só entre z = −224 e −140, a leste de x = −80. `Tunel.furar` tira do chão as células das duas bocas, que o portal ocupa.
- `Tunel.coberto(x, y, z)` (debaixo da abóbada), `Tunel.encoberto(x, y, z)` (em cima da tampa). O escuro por ponto está no shader comum: `Palco.tunel` e `noTunel` em `30-palco.js`; a claridade da boca sul segue o portão.
- Veículo não sobe o morro: `Colisao.semRodas(fn)`, com `fn(x, z)` maior que zero onde a ladeira é demais. Veículo se reconhece pelo corpo de 1,3 m de altura de `64-veiculos.js`.
- `Cenas.pontaDoCorte(saida)` diz onde está a brasa do corte. Ela só acende quando o estado aumenta; parada ou voltando, apaga em dois segundos.

## 5. Entrada: ações, não botões
Os sistemas nunca leem botões. Leem ações, e `Entrada` traduz conforme a fonte e o `Jogador.modo`. Mapa completo em [`40-controles-e-telas.md`](40-controles-e-telas.md).
```
Entrada.mover(saida) → {x, y}           Entrada.olhar(dt, saida) → {yaw, pitch}
Entrada.acao('atirar') → segurado       Entrada.apertou('interagir') → borda, consumida no quadro
```
O mapa de botão para ação é a tabela `ACOES` de `10-entrada.js`; os conjuntos de botões de toque por modo ficam em `12-toque.js` e trocam pelo evento `modo`.

Ações: `atirar`, `mirar`, `interagir`, `pular`, `agachar`, `correr`, `recarregar`, `trocar-arma`, `mochila`, `pausa`, `camera`, e no veículo `acelerar`, `frear`, `sair`.

Ações acrescentadas pelo plano de controles (definição e botões em `40-controles-e-telas.md` §0 e §1): `arma-anterior`, `atalho-1` a `atalho-4`, `buzina`, `olhar-tras`, `farol`, `girar`, `ferramenta`, `peca-anterior`, `peca-proxima` e as de menu. Um botão pode ter duas ações, uma no toque curto e outra ao segurar; quem resolve isso é `Entrada`, nunca o sistema.

**Estado do código:** o protótipo da etapa 1 ainda usa um mapa provisório (A pula, B segurado corre, Y câmera, L/R giram). O mapa definitivo do plano de controles (A atira, B agacha/corre, X interage/recarrega, Y pula/câmera, L mira, R troca de arma) entra na onda 2B, junto com toque curto contra segurar.

## 6. Save
Duas chaves, como manda `docs/04-saves.md`:
- `agua-parada.prefs.v1`: som, qualidade, sensibilidade, inverter Y, câmera preferida, mão dos botões, maior número de dias vivos. A lista completa dos campos está em `40-controles-e-telas.md` §9.
- `agua-parada.partida.v1`:
```js
{
  versao: 1, semente: 20261211,
  relogio: { dia: 3, hora: 14.5 }, clima: { estado: 'limpo', ate: 16.0 },
  sistemas: {                    // uma entrada por sistema, o que `salvar()` devolveu
    jogador: { p: [x, y, z], r: rumo, cam: 1, yaw: 0, pitch: 0 },
    sobrevivencia: { v: 82, f: 40, s: 55 },
    inventario: { i: [['agua-limpa', 2], ['pistola', 1, 87]], a: ['pistola', 'pe-de-cabra'] },
    veiculos: [['sedan', x, z, rumo, comb, dano]],
    base: { 1: 'peças do terreno 1 em texto compacto' },
    saque: 'bitset em base64 dos contêineres abertos',
    historia: { c: 2, f: ['radio-01'], b: [1, 4, 7] }
  }
}
```
- Campos a mais pedidos pelo plano de sistemas (`30-sistemas.md` §13.8), que cada sistema inclui no seu `salvar()`: em `sobrevivencia`, `e` (estados ativos com o tempo restante) e `d` (dificuldade); em `inventario`, `r` (roupa vestida) e `c` (mochila caída: x, z, dia, itens); em `base`, os baús e o estado das estruturas junto das peças; em `saque`, a lista de até 600 peças do mapa desmontadas.
- Meta de tamanho: **abaixo de 60 KB**. Cada terreno de base tem teto de 400 peças (~4 KB em texto compacto).
- Afogados não são salvos: voltam pela densidade da zona. Ao retomar, nenhum surge a menos de 30 m.
- (Fora de uso desde que o jogo é só em tela cheia; o deck só aparece na cabine.) Deck de armas nativo: `unlocked` lista só os tipos das armas que estão nos 4 atalhos (é o que L/R, Y e o toque alternam), não tudo o que há na mochila.
- `saveSession()` devolve `exact: true` e um resumo como `Dia 3 · Vila do Entroncamento · Cap. 2`.
- Grava: ao pausar, ao dormir, no `pagehide`, em `saveSession()` e a cada 2 min de jogo. Nunca por quadro.
- Mudou o formato: sobe a versão e **migra** na leitura.

## 7. Testes
- `testes/comum.mjs` tem o que todo teste repete (abrir o cartucho nas condições do Console, começar, conferir, capturar). Cada módulo grande tem o seu `testes/testar-<nome>.mjs` sobre ele. `testes/fotos.mjs` tira as fotos padrão para comparar o visual.
- `window.__aguaParada` (sempre): `estado()`, `info()` (qps, chamadas, triângulos, pedaços, afogados).
- `window.__aguaParada.teste` (só com `window.__PULSY_TEST__`): hoje `teleportar` e `avancar(segundos)`. Cada etapa acrescenta os seus: `dar(idItem, qtd)`, `surgir(tipo, n)`, `hora(h)`, `chuva(bool)`.
- Baterias, todas sobre `comum.mjs`: `testar` (contrato, pausa, sessão, tela cheia), `testar-hud`, `testar-combate`, `testar-afogados`, `testar-mundo`, `testar-ambiente` e `testar-jogada` (uma jogada de ponta a ponta). `testar-mundo` compara o jogo inteiro com os tetos de `45-direcao-visual.md`. Rode no máximo duas por vez: a GPU por software dá falso negativo quando falta núcleo.
- Eventos acrescentados na etapa 2: `tiro`, `acerto`, `pente-vazio`, `dados-prontos`, `jogador-morto`, `sem-folego`, `tempo`. O save tem os campos `armas`, `sobrevivencia`, `construcoes` (só portas trocadas) e `acordar` (partida gravada na morte).
- O que se usa com o botão de ação (portas, e no futuro baús e veículos) entra por `Jogador.registrarInteracao(fn)`. Só o Jogador ouve `interagir`.
- `fonte/testes/testar.mjs`: abre o cartucho no Chrome com a CSP do Console e a ponte simulada (a porta na cabine e o jogo em tela cheia 828×411, idioma fixo em pt-BR) e confere contrato, pausa, sessão, tela cheia, CSP, rede e erros. Cada etapa acrescenta as suas conferências.
- O teste usa GPU por software: os números de desempenho dele servem para comparar versões, não para prever o celular. Desempenho de verdade só no aparelho, com o medidor.

## 8. Como trabalhar em paralelo
1. **Contrato primeiro.** A tarefa diz os arquivos do dono e as funções que ele entrega. Faltou algo em outro módulo? Combine a assinatura aqui antes de codar.
2. **Arquivos separados.** Dois agentes nunca editam o mesmo arquivo na mesma onda. `casca.html`, `80-jogo.js`, `99-inicio.js` e este documento são do integrador.
3. **Registro em vez de fiação.** `Sistemas.registrar`, `Eventos`, `Pedacos.aoGerar` e as tabelas JSON existem para ninguém precisar mexer no laço.
4. **Sempre verde.** Antes de entregar: `node --check` no arquivo, montar, validar e testar. Entrega com teste vermelho não entra.
5. **Dados antes de código.** Tabela nova vai para `ativos/dados/` com os campos descritos em `30-sistemas.md`.
6. **Orçamento é requisito.** Quem acrescenta desenho mede com `__aguaParada.info()` e diz no relatório quantas chamadas e triângulos custou.

### 4.10 Capítulo 5 (Quarentena)

Mesmas peças da 4.8. O que `cenas.json` ganhou:

| Id | Onde | Estado |
|---|---|---|
| `bilhete-25` | `posto-de-controle`, na mesa | — |
| `bilhete-26` | `hospital-de-campanha`, bancada do laboratório | — |
| `bilhete-27` | `comando`, andar de cima, na mesa do plano | — |
| `gaveta-do-renan` | idem, a mesa do capitão | 0 fechada, 1 aberta. Só aberta oferece as duas coisas de dentro (`NA_GAVETA`), o bilhete antes do cartão |
| `bilhete-28`, `cartao-da-quarentena` | dentro da gaveta | somem com `sumir` |
| `bilhete-29` | mesa de embarque do heliponto (objetivo opcional) | — |
| porta `paiol` | `paiol:0` | trancada até ter o cartão |
| `portao-serra` | muro da serra, `(-340, -380)` | 0 fechado, 1 aberto (a folha corre para oeste); sem o cartão, a luz vermelha pisca |
| `bando-entrada`, `-hospital`, `-comando`, `-triagem`, `-heliponto`, `-paiol` | Quarentena | O bando só é posto com o jogador a mais de 14 m da âncora |

- `83-malhas-campanha.js` são os objetos e móveis do Exército; `84-acampamento.js`, as tendas, o paiol e o que há em cada cômodo (`SALAS[uso]`); `85-cenas-quarentena.js`, a gaveta, o cartão e o portão.
- **Prédio da Quarentena entra em `mapa.campanha`, nunca em `montar` nem em `predios`.** Essa lista é lida por último: assim os ids e os móveis das cidades, que são chave dos saves, não mudam.
- `mapa.batido` são as manchas de chão pisado: o chão (`tendencia`, em `42-pedacos.js`) puxa para a terra e a vegetação encurta o capim ali.
- Tenda é arquétipo com `tenda: 1` (entra-se) ou `2` (fechada). O teto dela é parede inclinada: não leva letreiro, número nem relevo de fachada.
- `ambulancia-aberta`, `van-aberta` e `viatura-aberta` são **só as portas de trás abertas**, que o saque põe por cima do veículo. No mapa entra o veículo inteiro.
- A gravação do Capitão (`radio-16`) só toca a até 75 m de um alto-falante e se cala quando o jogador se afasta; as outras vozes são do rádio de mão.
- Bando com `chao: 1` em `BANDOS`: a zona é inclinada, então cada Afogado nasce no próprio chão. Sem isso, todos usam a altura da âncora.
- A textura dos letreiros (`51-letreiros.js`) está cheia: nome novo só entra com até 300×38, ou aumentando a textura.
- Pedra e tronco somem a 42 m na qualidade baixa (`cortar`, em `42-pedacos.js`): eram as duas chamadas que passavam do teto no laboratório.
- Teste: `testar-historia --parte 5`.

### 4.11 Capítulo 6 (Serra do Corisco) e os finais

| Arquivo | Objeto global | O que faz |
|---|---|---|
| `13-serra.js` | `Serra` | O relevo que é obra: crista, lago, cânion, pátio da casa de força, a galeria da mina e o que há por baixo dela. `bruto` também aplaina a ladeira da vila dos mineiros e corta o morro na estrada da casa de força |
| `89-represa.js` | `Represa` | Barragem, comportas, água das calhas, multidão no lago, Galeria 9 e as luzes dela. `comporta(i, v)`, `vazia(sim)`, `lacrar(sim)` |
| `90-malhas-serra.js` | — | Objetos do mapa (torre de 40 m, tubo novo, vagonetas, matacões) e o interior de cada prédio da serra |
| `91-cenas-serra.js` | — | A forma das coisas em que a história mexe |
| `92-capitulo-6.js` | `Capitulo6` | As regras só deste capítulo: caminhos, confirmação, sirene, levas, finais |

`78-historia.js` continua sendo o motor. `Historia.estender(E)` recebe os textos, as `coisas`, os bandos e as regras do capítulo e devolve as funções internas de que ele precisa. Três campos novos em `COISAS`: `quando(id)` (só é oferecida se for verdade), `confirma(id, seguir)` (devolve `true` se vai perguntar antes) e `anda(id, quanto, dt)` (a cada passo do gesto demorado). `pesa: true` entrega o item mesmo com a mochila cheia, porque dele depende o final.

**Caminhos.** Cada passo de `capitulos.json` pode ter `via: "a"` (comportas) ou `"b"` (lacre). Vale o caminho em que se mexeu por último (`f-via-a`, `f-via-b`). No passo sem volta entra `f-sem-volta-a` ou `-b`: as coisas do outro caminho param de responder e os passos dele somem do diário.

| Id | Onde | Estado |
|---|---|---|
| `portinhola` | `torre-de-radio`, parede do transmissor | 1 aberta, com as três garrafas |
| `armario-da-torre` | idem, sala da frente | 1 aberto; só com `f-nilo-achado` |
| `bilhete-30`, `chave-do-paiol` | quadro de avisos da galeria | a chave só aparece com o bilhete lido |
| `bilhete-31` | `captacao`, escrivaninha (opcional) | — |
| `bilhete-32` | mural da vila dos mineiros | — |
| `cargas-do-ivo` | `paiol-da-mina`, na mesa | 1 vazio |
| `carga-1` a `-3` | pilares da câmara | 0 o X amarelo, 1 a carga com a luz |
| `ponto-do-detonador` | boca da mina, do lado de fora | 0,5 pronto; de dentro da mina ele não aciona |
| `painel-comportas` | `casa-de-forca`, fundo | 1 ligado |
| `volante-c1` a `-c3` | crista, um por comporta | 0 a 1 em 20 s; o que se girou não se perde |
| `bomba-1`, `bomba-2` | `captacao` | 1 parada; só depois da galeria lacrada |
| portas `marta-porta`, `marta-fundos` | `torre-de-radio` | nunca abrem |
| portas `casa-de-forca`, `captacao-frente`, `captacao-fundos` | — | `chaveiro-da-usina` |
| porta `paiol-da-mina` | — | `chave-do-paiol` |
| `bando-vila`, `-patio`, `-fonte`, `-forca`, `-captacao`, `-crista` | Serra | como nos outros capítulos |

**Os 3 minutos.** O relógio só corre com o jogador na crista e as três comportas abertas. As levas (`LEVAS`, 58 ao todo em tempo seco) nascem na própria crista, a uns 45 m, e nunca passam de 24 de pé. Morrer zera o relógio e devolve o jogador na cabeceira oeste, com as comportas como estavam.

**Finais.** `foto(nome, de, para)` move a câmera, abre a névoa, desenha um quadro e guarda numa tela pequena; as quatro telas do final usam essas fotos. O capítulo vira 7 e é salvo antes de a primeira tela aparecer; `f-viu-o-fim` faz o final abrir de novo se o jogo foi fechado no meio.
