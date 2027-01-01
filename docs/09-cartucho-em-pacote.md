# 9. Cartucho em pacote (jogos maiores): o que vem aí

> **Ainda não existe no app.** Hoje o Console só aceita **um HTML de até 6 MB**, e é isso que você deve enviar. Este guia mostra o formato que provamos em aparelho, para você já organizar o projeto sem retrabalho. Os detalhes podem mudar, e não há data. Quando a Loja aceitar, avisamos no README.

## O que muda
| | Hoje | Em pacote |
|---|---|---|
| Arquivo | um HTML só | uma pasta com vários arquivos |
| Tamanho | até 6 MB | alvo em estudo: 30 a 60 MB |
| Imagens, modelos e sons | embutidos em base64 (+33%) | arquivos normais, lidos quando a fase precisa |
| Atualização | baixa tudo de novo | baixa só a parte que mudou |
| Internet caiu no meio | recomeça | continua de onde parou |
| WebAssembly e Worker | bloqueados | liberados |
| Rede | bloqueada | **continua bloqueada** |

Os cartuchos de um arquivo continuam valendo. Quem tem uma versão antiga do app não verá os jogos em pacote.

## A prova
Feita em 01/01/2027 num **Galaxy S10+** (2019), com um app de teste e um jogo de 41,7 MB (29,9 MB de download). A mesma cena e a mesma geometria, sem e com texturas:

![À esquerda, a cena só com cores lisas; à direita, a mesma cena com texturas e relevo](imagens/pacote-antes-depois.jpg)
![A segunda fase do teste: rua de tijolo e areia](imagens/pacote-segunda-fase.jpg)

| O que medimos | Resultado |
|---|---|
| Quadros, tela cheia (1519 × 719), 411 mil triângulos, sombra e relevo | 59,8 por segundo, por 1 min 40 s seguidos |
| Da abertura até a 1ª fase pronta (17 MB lidos) | cerca de 0,6 s |
| Trocar de fase | cerca de 0,2 s, e a memória de vídeo volta ao mesmo lugar |
| 6 texturas de 2048 × 2048 com mipmaps | 16 MB em ETC2, contra 128 MB abertas em RGBA |
| Save ao passar de um formato para o outro | continua, nos dois sentidos |
| Atualização em que só o código mudou | 0,5 MB baixado, de 29,9 MB |
| Três quedas de conexão e o app fechado no meio | retomou sem baixar nada de novo |

Por que não basta aumentar o limite de 6 MB: o modo como o Console abre um HTML único tem um teto do próprio WebView. No teste, 13,9 MB abriu e 16,2 MB não.

Foi um aparelho só. Em celular mais fraco, planeje menos triângulos e qualidade automática.

## Como se preparar desde já
Nada disto atrapalha o envio no formato atual.

1. **Separe os ativos do código.** Modelos, texturas, sons e dados em arquivos próprios na pasta `fonte/`, e um montador que embute tudo no `cartucho.html`.
2. **Leia tudo por uma função só.** Assim o mesmo jogo roda nos dois formatos:
   ```js
   async function ler(caminho) {
     if (window.EMBUTIDO) {                       // hoje: base64 dentro do HTML
       const s = atob(window.EMBUTIDO[caminho]);
       return Uint8Array.from(s, (c) => c.charCodeAt(0)).buffer;
     }
     const r = await fetch(caminho);              // pacote: arquivo local, sem internet
     if (!r.ok) throw new Error(caminho + ' ' + r.status);
     return r.arrayBuffer();
   }
   ```
   O validador de hoje recusa a palavra `fetch(` no cartucho: deixe esse trecho **fora** da montagem atual.
3. **Divida por fase.** Carregue ao entrar, libere ao sair (`deleteTexture`, `dispose`). É o que mantém a memória estável.
4. **Guarde as texturas originais em alta.** Lados em potência de 2 (1024, 2048). No pacote, elas vão em **ETC2**, que o celular usa sem descompactar: de 4 a 8 vezes menos memória.
5. **Não troque a chave do save.** Mantenha as chaves do `localStorage`, e o jogador não perde o progresso quando o jogo mudar de formato.
6. **Não conte com o tamanho da tela no primeiro instante.** No teste, `innerWidth` veio 0 ao abrir. Recalcule no `resize`.

## Rascunho do formato (pode mudar)
```
meu-jogo/
├── manifesto.json       versão, arquivo de entrada e as partes, com tamanho e sha256
├── index.html           só a casca; sem script dentro do HTML
├── motor/               código, .wasm, workers
├── fase-1/  fase-2/     modelos, texturas e dados de cada fase
└── sons/                música e efeitos
```
- Cada parte é baixada, conferida e atualizada separadamente.
- O jogo só enxerga os arquivos listados no manifesto.
- Código em arquivo (`<script src>`); script dentro do HTML e `eval` ficam bloqueados.
- Contrato `window.PulsyGame`, convenção de botões, saves e regras de conteúdo: **iguais aos de hoje**.

## O que não muda
Curadoria por pull request, revisão no aparelho, sem rede, sem dinheiro, sem anúncios, e só arte e som seus ou livres.
