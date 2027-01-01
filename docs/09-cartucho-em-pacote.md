# 9. Cartucho em pacote (jogos maiores)

> **Situação em 01/01/2027: o formato está fechado e já funciona no código do app, mas ainda não foi publicado.** Até o README dizer "liberado", a Loja só aceita **um HTML de até 6 MB**. Você já pode montar, conferir e testar o seu jogo em pacote.

## O que muda
| | Hoje | Em pacote |
|---|---|---|
| Arquivo | um HTML só | uma pasta com vários arquivos |
| Tamanho | até 6 MB | alvo de 30 a 60 MB (o app recusa acima de 120 MB de download) |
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

## A pasta
```
pacote/
├── index.html           a casca: HTML, CSS e <script src="...">
├── motor/               código, .wasm, workers
├── vila/  serra/        modelos, texturas e dados de cada lugar do jogo
└── sons/                música e efeitos
```
**Cada pasta de primeiro nível é uma parte do download** (a raiz e `motor/` formam uma só). Quem já tem o jogo baixa só as partes que mudaram: separe por lugar ou fase, e mexer no código não faz ninguém rebaixar as texturas.

| Regra | Valor |
|---|---|
| Download / no aparelho | até 120 MB / 300 MB (mire em 30 a 60 MB de download) |
| Pastas / arquivos | até 32 / 4000 |
| Nomes | letras sem acento, números, `.`, `_` e `-`; pastas de primeiro nível em minúsculas |
| Tipos | html js mjs css json txt wasm glb gltf bin ktx2 tex webp avif png jpg svg ogg mp3 m4a woff2 |
| `pacote.json` na raiz (opcional) | `{ "webviewMinimo": 97 }`; não vai para o aparelho |

## O que o Console permite
- **Ler arquivo do pacote:** `fetch('vila/mapa.bin')`, `<img src>`, `<audio src>` (com avanço), `new Worker('motor/trabalho.js')`. Caminho relativo, sem barra no começo.
- **WebAssembly** (peça `webviewMinimo: 97`).
- **Bloqueado:** a internet inteira, `eval`, script escrito dentro do HTML, `onclick="..."` no HTML, e qualquer arquivo que não esteja no pacote (404).
- A política exata está em `csp()`, em [`ferramentas/pacote.mjs`](../ferramentas/pacote.mjs).

Não ponha a `<meta>` de CSP no `index.html`: o Console manda a dele.

## O que continua igual
- O contrato `window.PulsyGame`, a convenção de botões, a tela cheia e o "Salvar e sair".
- **O save.** A origem do jogo é a mesma nos dois formatos: mantenha as chaves do `localStorage`, e quem jogava o HTML continua de onde parou.
- Curadoria por pull request, sem rede, sem dinheiro, sem anúncios, e só arte e som seus ou livres.
- Quem tem uma versão antiga do app não vê os jogos em pacote. Um jogo pode sair nos dois formatos.

## Conferir e jogar no computador
Sem instalar nada:
```bash
node ferramentas/pacote.mjs conferir jogos/meu-jogo/pacote   # as regras de quem publica
node ferramentas/pacote.mjs servir   jogos/meu-jogo/pacote   # http://127.0.0.1:8123, com a política do Console
```
Abrir o `index.html` com dois cliques não funciona: o navegador recusa ler os arquivos.

## Um código, dois formatos
Leia tudo por uma função só, e troque apenas ela:
```js
async function ler(caminho) {
  if (window.EMBUTIDO) {                       // HTML único: base64 dentro do arquivo
    const s = atob(window.EMBUTIDO[caminho]);
    return Uint8Array.from(s, (c) => c.charCodeAt(0)).buffer;
  }
  const r = await fetch(caminho);              // pacote: arquivo local, sem internet
  if (!r.ok) throw new Error(caminho + ' ' + r.status);
  return r.arrayBuffer();
}
```
O validador do HTML único recusa a palavra `fetch(`: deixe esse trecho fora daquela montagem.

**Ativo só do pacote.** Uma pasta de `ativos/` com um arquivo vazio `.so-no-pacote` entra no pacote e fica fora do HTML único (é o `montar.mjs` que pula). Serve para texturas grandes: pergunte por `Ativos.lista()` e tenha um desenho por código como reserva.

**Ler arquivo nunca é na hora.** No HTML único o dado já está na página; no pacote ele chega um instante depois. Quem usa o dado enquanto o código ainda está carregando abre o jogo **sem ele, e sem travar**: parece que funciona. Espere a promessa antes de montar o mundo e, ao mudar de formato, compare o console do navegador e o cenário, não só se o jogo abre.

## Memória: o teto de verdade
O tamanho do download deixa de ser o limite, e a memória de vídeo passa a ser.
- Carregue ao entrar num lugar, libere ao sair (`dispose()`, `deleteTexture`).
- **Textura comum** (WebP, PNG, JPG) vira 4 bytes por pixel na GPU: 2048 × 2048 com mipmaps ocupa 21 MB, por menor que seja o arquivo.
- **ETC2** fica comprimida na GPU: a mesma textura ocupa 2,7 MB sem transparência. Use `WEBGL_compressed_texture_etc` (ou `THREE.CompressedTexture` com `RGB_ETC2_Format`), com os mipmaps prontos no arquivo. A prova usou o `etc1tool` do Android SDK, que gera um formato aceito como ETC2.
- Música longa: `<audio>`, que lê aos poucos. Decodificar 3 minutos inteiros gasta cerca de 60 MB.
- No primeiro instante `innerWidth` pode ser 0: recalcule a tela no `resize`.
