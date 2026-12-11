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
npm run montar -- --projeto ../jogos/agua-parada/fonte --saida ../jogos/agua-parada/cartucho.html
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
Um arquivo tem **um dono por tarefa**. Quem precisa de algo de outro módulo pede a função no contrato (§4), não edita o arquivo alheio. `casca.html`, `80-jogo.js` e `90-inicio.js` são do **integrador**.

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
| `40-mundo.js` | `Mundo` | Semente, `altura(x,z)`, `zona(x,z)`, mapa macro | 1 |
| `42-pedacos.js` | `Pedacos` | Carrega, gera aos poucos e descarta os pedaços de 64 m | 1 |
| `44-estradas.js` | `Estradas` | Grafo de estradas, faixas de asfalto, `naEstrada(x,z)` | 3 |
| `46-construcoes.js` | `Construcoes` | Prédios do mapa feitos de peças, portas, interiores | 3 |
| `48-colisao.js` | `Colisao` | Grade espacial, mover com colisão, raio para tiros | 1 |
| `49-clima.js` | `Clima` | Relógio do dia, luz, chuva, neblina | 6 |
| `50-jogador.js` | `Jogador` | Movimento, estados, câmera em 1ª e 3ª pessoa | 1 |
| `52-sobrevivencia.js` | `Sobrevivencia` | Vida, fome, sede, fôlego, efeitos | 2 e 5 |
| `54-inventario.js` | `Inventario` | Itens, peso, atalhos, contêineres | 3 |
| `56-armas.js` | `Armas` | Equipar, atirar, recarregar, corpo a corpo, barulho, deck de armas | 2 |
| `58-fabricacao.js` | `Fabricacao` | Receitas e bancadas | 5 |
| `60-saves.js` | `Saves` | Partida e preferências, migração | 1 |
| `62-afogados.js` | `Afogados` | Reserva de instâncias, IA, surgimento por zona, hordas | 2 |
| `64-veiculos.js` | `Veiculos` | Direção arcade, combustível, dano, porta-malas | 4 |
| `66-base.js` | `Base` | Modo construção, peças do jogador, estruturas funcionais | 5 |
| `68-saque.js` | `Saque` | Contêineres do mundo e tabelas de saque determinísticas | 3 |
| `70-telas.js` | `Telas` | Menus navegáveis (título, pausa, opções, ajuda, fim) | 1 |
| `72-hud.js` | `Hud` | Barras, munição, bússola, avisos, rádio | 2 |
| `74-mochila.js` | `Mochila` | Tela da mochila: inventário, fabricação, mapa, diário | 3 |
| `78-historia.js` | `Historia` | Capítulos, objetivos, bilhetes, transmissões | 7 |
| `80-jogo.js` | `Jogo` | Estados, laço, pausa, sessão, tela cheia | 1 |
| `90-inicio.js` | `PulsyGame` | O contrato com o Console | 1 |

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
| `item-pego` | idItem, quantidade, 0, origem | Inventario | Hud, Historia |
| `entrou-zona` | idZona, 0, 0, idAnterior | Mundo | Hud, Historia, Som, Afogados |
| `objetivo` | 0, 0, 0, idObjetivo | Historia | Hud, Mochila |
| `tempo` | hora, dia, 0, fase | Clima | Afogados, Hud, Som |
| `chuva` | intensidade, 0, 0, estado | Clima | Afogados, Sobrevivencia, Som, Base |
| `aviso` | 0, 0, duracao, texto | qualquer um | Hud |
| `modo` | 0, 0, 0, 'ape' \| 'veiculo' \| 'construcao' | Jogador, Veiculos, Base | Toque, Hud, Entrada |

Novo evento: acrescente a linha aqui no mesmo commit.

### 4.3 Funções que os outros módulos podem chamar
Só estas são estáveis. Mudar assinatura exige atualizar este documento.

```
Mundo.altura(x, z) → y                  Mundo.zona(x, z) → idZona (número)
Mundo.semente                           Mundo.normal(x, z, saida) → saida
Sorte.de(a, b, c) → função () → [0,1)   // gerador determinístico a partir de até 3 inteiros

Colisao.mover(corpo, dx, dz) → corpo    // corpo = {x, y, z, raio, altura}; desliza nas paredes
Colisao.raio(ox, oy, oz, dx, dy, dz, alcance, saida) → saida | null   // {x, y, z, dist, tipo, id}
Colisao.pisoEm(x, z, y) → y do piso mais alto abaixo de y (terreno ou peça)
Colisao.inserirCaixa(caixa) → id        Colisao.remover(id)
Colisao.livre(x, z, raio) → boolean

Pedacos.aoGerar(fn)   // fn(cx, cz, grupo, sorte): outros módulos povoam o pedaço
Pedacos.aoDescartar(fn)                 Pedacos.pronto(cx, cz) → boolean

Jogador.pos (Vector3, só leitura)       Jogador.rumo → radianos
Jogador.modo → 'ape' | 'veiculo' | 'construcao'
Jogador.mira(saidaOrigem, saidaDirecao) // de onde e para onde sai o tiro
Jogador.teleportar(x, z)

Inventario.adicionar(idItem, qtd) → quantidade que coube
Inventario.remover(idItem, qtd) → boolean       Inventario.conta(idItem) → número
Sobrevivencia.ferir(qtd, tipo)                  Sobrevivencia.vida → 0..100
Armas.equipada → idArma | null                  Armas.equipar(idArma) → boolean
Afogados.perto(x, z, raio) → número             Afogados.ferirEm(id, dano, dx, dz)
Hud.aviso(texto, segundos)                      Som.tocar(nome, volume, x, z)
Dados.item(id) / .arma(id) / .afogado(id) / .receita(id) / .lista(tabela)
```

### 4.4 Malhas e chamadas de desenho
- Geometria só por `Malhas`. Um material por família (`Malhas.material('cenario')`, `'personagem'`, `'veiculo'`), todos Lambert com cor por vértice: fundir geometrias diferentes não aumenta as chamadas.
- Cenário fixo de um pedaço = **1 malha fundida**. Objetos repetidos = `InstancedMesh` global com reserva (árvores, postes, sucata).
- Personagens: 6 `InstancedMesh` (uma por parte), com `setMatrixAt` por código e cor por instância.
- Quem cria geometria ou textura é quem chama `dispose`.

## 5. Entrada: ações, não botões
Os sistemas nunca leem botões. Leem ações, e `Entrada` traduz conforme a fonte e o `Jogador.modo`. Mapa completo em [`40-controles-e-telas.md`](40-controles-e-telas.md).
```
Entrada.mover(saida) → {x, y}           Entrada.olhar(dt, saida) → {yaw, pitch}
Entrada.acao('atirar') → segurado       Entrada.apertou('interagir') → borda, consumida no quadro
```
Ações: `atirar`, `mirar`, `interagir`, `pular`, `agachar`, `correr`, `recarregar`, `trocar-arma`, `mochila`, `pausa`, `camera`, e no veículo `acelerar`, `frear`, `sair`.

## 6. Save
Duas chaves, como manda `docs/04-saves.md`:
- `agua-parada.prefs.v1`: som, qualidade, sensibilidade, inverter Y, câmera preferida, mão dos botões, maior número de dias vivos.
- `agua-parada.partida.v1`:
```js
{
  versao: 1, semente: 20261211,
  relogio: { dia: 3, hora: 14.5 }, clima: { estado: 'limpo', ate: 16.0 },
  sistemas: {                    // uma entrada por sistema, o que `salvar()` devolveu
    jogador: { p: [x, y, z], r: rumo, cam: 1 },
    sobrevivencia: { v: 82, f: 40, s: 55 },
    inventario: { i: [['agua-limpa', 2], ['pistola', 1, 87]], a: ['pistola', 'pe-de-cabra'] },
    veiculos: [['sedan', x, z, rumo, comb, dano]],
    base: { 1: 'peças do terreno 1 em texto compacto' },
    saque: 'bitset em base64 dos contêineres abertos',
    historia: { c: 2, f: ['radio-01'], b: [1, 4, 7] }
  }
}
```
- Meta de tamanho: **abaixo de 60 KB**. Cada terreno de base tem teto de 400 peças (~4 KB em texto compacto).
- Afogados não são salvos: voltam pela densidade da zona. Ao retomar, nenhum surge a menos de 30 m.
- `saveSession()` devolve `exact: true` e um resumo como `Dia 3 · Vila do Entroncamento · Cap. 2`.
- Grava: ao pausar, ao dormir, no `pagehide`, em `saveSession()` e a cada 2 min de jogo. Nunca por quadro.
- Mudou o formato: sobe a versão e **migra** na leitura.

## 7. Testes
- `window.__aguaParada` (sempre): `estado()`, `info()` (qps, chamadas, triângulos, pedaços, afogados).
- `window.__aguaParada.teste` (só com `window.__PULSY_TEST__`): `teleportar`, `dar(idItem, qtd)`, `surgir(tipo, n)`, `hora(h)`, `chuva(bool)`, `avancar(segundos)`.
- `fonte/testes/testar.mjs`: abre o cartucho no Chrome com a CSP do Console e a ponte simulada (cabine 420×370 e tela cheia 828×411, idioma fixo em pt-BR) e confere contrato, pausa, sessão, tela cheia, CSP, rede e erros. Cada etapa acrescenta as suas conferências.
- O teste usa GPU por software: os números de desempenho dele servem para comparar versões, não para prever o celular. Desempenho de verdade só no aparelho, com o medidor.

## 8. Como trabalhar em paralelo
1. **Contrato primeiro.** A tarefa diz os arquivos do dono e as funções que ele entrega. Faltou algo em outro módulo? Combine a assinatura aqui antes de codar.
2. **Arquivos separados.** Dois agentes nunca editam o mesmo arquivo na mesma onda. `casca.html`, `80-jogo.js`, `90-inicio.js` e este documento são do integrador.
3. **Registro em vez de fiação.** `Sistemas.registrar`, `Eventos`, `Pedacos.aoGerar` e as tabelas JSON existem para ninguém precisar mexer no laço.
4. **Sempre verde.** Antes de entregar: `node --check` no arquivo, montar, validar e testar. Entrega com teste vermelho não entra.
5. **Dados antes de código.** Tabela nova vai para `ativos/dados/` com os campos descritos em `30-sistemas.md`.
6. **Orçamento é requisito.** Quem acrescenta desenho mede com `__aguaParada.info()` e diz no relatório quantas chamadas e triângulos custou.
