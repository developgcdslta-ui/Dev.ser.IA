# Kit 3D do Console Pulsy

Tudo o que um cartucho 3D (e grande) precisa, já adaptado às regras do Console:

- **three.js r186 mínimo**, montado sem nenhum caminho de rede (o Console bloqueia a rede, e o `GLTFLoader` normal usaria `fetch`). Só entram os nomes de [`three/nomes.mjs`](three/nomes.mjs): ~660 KB.
- **Montador** ([`ferramentas/montar.mjs`](ferramentas/montar.mjs)): junta o código, embute modelos, texturas, sons e dados (com gzip quando compensa), confere as proibições e mostra o **orçamento dos 6 MB**.
- **Um jogo de exemplo completo**, o *Robô do Vale*: andar, correr, pular, câmera em 3ª pessoa, 12 cristais, recorde, pausa navegável pelo controle, Salvar e sair / Continuar, qualidade automática e tela cheia.
- **Teste automático no Chrome** ([`ferramentas/testar-no-chrome.mjs`](ferramentas/testar-no-chrome.mjs)): abre o cartucho com a CSP do Console e uma ponte simulada e confere 39 itens (contrato, desenho, pausa, sessão, tela cheia, CSP, rede, erros).

Leia antes: [`../docs/07-jogos-3d.md`](../docs/07-jogos-3d.md) (o que funciona, motores, qualidade gráfica) e [`../docs/08-jogo-grande.md`](../docs/08-jogo-grande.md) (orçamento, memória, capítulos).

## Uso
Precisa do Node 20 ou mais novo e do Google Chrome (ou Edge) para o teste.

```bash
cd modelo-3d
npm install
npm run montar      # gera cartucho-modelo-3d.html
npm run validar     # o validador do repositório
npm run testar      # o teste no Chrome (CHROME=/caminho/do/chrome se não achar sozinho)
```

`npm run ativos-exemplo` refaz os ativos do exemplo (o robô, o cristal, a textura do chão e a fase) a partir do código; só é preciso se você mexer no gerador.

Opções do montador:

| Opção | O que faz |
|---|---|
| `--projeto <pasta>` | A pasta do jogo (padrão: esta, o exemplo) |
| `--saida <arquivo>` | Onde gravar o cartucho (padrão: `cartucho-modelo-3d.html`) |
| `--minificar` | Minifica o código do jogo (~50% menor). A fonte legível tem de ir junto no repositório |

Opções do teste: `--cartucho <arquivo>` (padrão: o exemplo) e `--capturas <pasta>` (salva as telas).

## Criar o seu jogo
1. Copie `src/`, `ativos/` e `casca.html` para `jogos/<seu-jogo>/fonte/`.
2. Troque o que for preciso: a casca (título, HUD, botões de toque), os módulos de `src/` e os ativos.
3. Monte, valide e teste:
   ```bash
   npm run montar -- --projeto ../jogos/seu-jogo/fonte --saida ../jogos/seu-jogo/cartucho.html
   node ../ferramentas/validar-cartucho.mjs ../jogos/seu-jogo/cartucho.html
   node ferramentas/testar-no-chrome.mjs --cartucho ../jogos/seu-jogo/cartucho.html
   ```
   O teste foi escrito para o exemplo: adapte as conferências ao seu jogo (o diagnóstico `window.__modelo3d.teste` só existe com `__PULSY_TEST__`).
4. Precisa de algo do three que não está na lista? Copie `three/nomes.mjs` para `jogos/<seu-jogo>/fonte/three/nomes.mjs` e acrescente o nome; o montador usa a lista do projeto quando ela existe. Cada nome aumenta o arquivo: confira o orçamento.

### Os módulos
Os arquivos de `src/` são juntados em ordem de número, num escopo só, com `THREE` disponível.

| Módulo | Faz |
|---|---|
| `00-base.js` | Textos pt-BR/en/es, `t()`, utilidades |
| `05-ativos.js` | `Ativos.modelo/textura/som/json/bytes`: lê os ativos embutidos sob demanda e descarta |
| `10-entrada.js` | Controle do Console, teclado e toque num estado só |
| `20-som.js` | Música e efeitos gerados por WebAudio |
| `30-palco.js` | Renderizador, câmera, luzes, qualidade automática, perda de contexto, `materialLeve` |
| `40-mundo.js` | Terreno, céu, árvores e pedras instanciadas, colisão |
| `50-jogador.js` | O robô do `.glb`, animações, física simples e câmera em 3ª pessoa |
| `60-saves.js` | `localStorage` com partida e preferências em chaves separadas |
| `70-telas.js` | Menus navegáveis pelo controle e pelo toque, confirmação com 2º Ⓐ |
| `80-jogo.js` | Estados, laço, HUD, pausa, sessão do Console, tela cheia |
| `90-inicio.js` | `window.PulsyGame` e a partida |

### Ativos
Ponha em `ativos/` (subpastas à vontade): `.glb`, `.webp`, `.png`, `.jpg`, `.ogg`, `.opus`, `.mp3`, `.json`, `.bin`, `.txt`. O nome no código é o caminho relativo: `Ativos.modelo('modelos/robo.glb')`. O montador mostra quanto cada um ocupa no cartucho.

Modelos: só `.glb`, otimizados com `gltf-transform optimize --compress quantize --texture-compress webp` (o passo a passo está no [docs/07](../docs/07-jogos-3d.md)).

## Controles do exemplo
| Controle do Console | Teclado | Faz |
|---|---|---|
| Analógico esquerdo / direcional | Setas, WASD | Andar |
| Analógico direito, L / R | Q / E, arrastar | Câmera |
| Ⓐ | Espaço, Enter, J | Pular, confirmar |
| Ⓑ (segurar) | Shift, Esc, K | Correr; voltar nos menus |
| Ⓧ | C | Câmera atrás do robô |
| Ⓨ | F | Medidor de desempenho |
| + | P | Pausa |
| − | M | Som |

## Desempenho
Aperte Ⓨ (ou F) para ver o medidor: quadros por segundo, tempo do quadro, chamadas de desenho, triângulos e a qualidade em uso. No console do navegador, `__modelo3d.info()` devolve os mesmos números.

O teste no Chrome usa o SwiftShader (a GPU por software): os números dele servem para comparar versões, não para prever o celular. O desempenho real só se mede no aparelho.

## Licença
O kit é MIT, como o resto do repositório. O three.js é MIT ([`three/three-LICENSE.txt`](three/three-LICENSE.txt)), e o cartucho montado leva o aviso de licença dele no começo do código.
