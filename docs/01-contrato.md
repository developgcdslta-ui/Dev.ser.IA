# 1. O contrato entre o cartucho e o Console

O Console do Pulsy abre o seu `cartucho.html` num WebView isolado e desenha um controle de videogame dos dois lados da tela. O controle fala com o jogo de fora para dentro: o Console chama funções do seu `window.PulsyGame`. O jogo **não** tem acesso a nada do aparelho nem do app.

## O ambiente
- **CSP aplicada pelo Console:** `default-src 'none'; img-src data: blob:; media-src data: blob:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`.
- **Rede bloqueada** e nenhum acesso a arquivos. Tudo vem dentro do HTML.
- **`localStorage` próprio:** cada cartucho roda numa origem exclusiva (`https://save-<id>.pulsy.game/`, só interna), então nenhum jogo lê o save de outro.
- **Sem ponte JavaScript para o app:** não existe `window.Android`, `PulsyNative` nem nada parecido.
- A ponte do controle é injetada **antes** de qualquer script seu. Dentro do Console existe `window.__pulsyConsole` (hoje `{ version: 4, sessions: true, weaponDeck: true, screen: 'cabin' }`) e o evento `pulsy-console-ready` é disparado. Versões antigas do app mandam `version` menor e não têm `screen`: teste se cada recurso existe antes de usar. No navegador comum, `window.__pulsyConsole` não existe: use isso para mostrar dicas de teclado e toque.

## `window.PulsyGame`
Defina o objeto **no topo do script**, antes de iniciar o jogo. Todos os métodos são opcionais, mas um cartucho completo implementa todos os desta lista.

| Método | Quando o Console chama | O que fazer |
|---|---|---|
| `onButton(botao, apertado)` | Cada vez que um botão é apertado (`true`) ou solto (`false`) | `botao` ∈ `up`, `down`, `left`, `right`, `a`, `b`, `x`, `y`, `l`, `r`, `start` (+), `select` (−) |
| `onAxis(x, y)` | Analógico esquerdo mudou | `x` e `y` de −1 a 1; `y` positivo é **para baixo**; volta a `(0, 0)` ao soltar |
| `onAxisRight(x, y)` | Analógico direito mudou (opcional; `onAxis2` também é aceito) | Mira, câmera. Se o jogo não declarar, o Console mostra o analógico direito apagado |
| `onPause(pausado)` | `true` ao abrir o ⚙, apertar ⌂, ir para segundo plano; `false` ao voltar | Em `true`: pare o laço, solte entradas, suspenda o áudio. Em `false`: **continue pausado** e mostre "Ⓐ para seguir" |
| `saveSession()` | Ao apertar ⌂ → "Salvar e sair" (e quando o app vai para segundo plano) | Grave o estado no `localStorage` e devolva `{ exact, summary }` |
| `resumeSession()` | O jogador escolheu "Continuar" | Restaure do `localStorage`. Devolva `false` só se não der para retomar |
| `newSession()` | O jogador escolheu "Novo jogo" | Zere a partida. **Não** apague recorde nem preferências |
| `onScreen(modo)` | (v4) O Console trocou a cabine pela tela cheia (`'full'`) ou voltou (`'cabin'`). O modo **já está aplicado** | Re-meça a tela e mostre ou esconda os seus botões de toque (veja abaixo). Também chegam o evento `pulsy-screen` (`detail.mode`) e um `resize` |

Propriedade opcional:
- `leftControl: 'wheel'` pede ao Console o desenho de **volante** no analógico esquerdo (bom para corrida). O protocolo continua o mesmo `onAxis`. O padrão é `'stick'`.

### Detalhes que pegam
- **O analógico também aperta o direcional.** Além de `onAxis`, o Console converte o analógico em `onButton('up' | 'down' | 'left' | 'right', ...)` com zona morta de 0,38 e 8 setores. Se o jogo usa os dois, trate o direcional como reserva: enquanto `|x|` ou `|y|` for maior que ~0,2, use só o analógico.
- **Solte antes de apertar.** Ao virar o manche, o Console solta a direção antiga antes de apertar a nova; o seu código deve aceitar `onButton('left', true)` chegando logo depois de `onButton('right', false)`.
- **Exceções dentro dos métodos** são engolidas pelo Console, mas deixam o jogo num estado estranho. Proteja o seu código.
- **`saveSession` não recebe nem devolve o save.** Os bytes ficam no `localStorage` do seu cartucho; o Console só guarda `summary` (até 140 caracteres) para mostrar "Continuar · Fase 3 · 1200 pts".

## Tela cheia sem a cabine (ponte v4, opcional)
O jogador pode tirar o controle da tela e deixar o jogo com o aparelho inteiro (no Galaxy S10, ~828 × 411 px de CSS em vez de ~420 × 370). Quem pede é o jogo, com um botão seu (⛶); quem decide é o Console.

```js
var temTelaCheia = typeof window.__pulsyScreen === 'function';      // só dentro do Console v4
botaoTelaCheia.addEventListener('pointerup', function () {
  window.__pulsyScreen(window.__pulsyConsole.screen === 'full' ? 'cabin' : 'full');
});
window.PulsyGame.onScreen = function (modo) { /* 'full' | 'cabin': re-meça e troque os botões */ };
```

- **Só depois de um toque de verdade.** `__pulsyScreen('full')` só é aceito até 1 s depois de um toque real na página, e o Console só lê o pedido quando o dedo sai da tela. Chamado por código, sem toque, devolve `false`. Um cartucho não consegue sumir com o controle do jogador sozinho.
- **`true` quer dizer "pedido aceito", não "já mudou".** Mude o layout só quando `onScreen` chegar.
- **Na tela cheia não há controle nenhum: o jogo vira o controle.** Mostre os seus botões de toque. O Console esconde `[data-pulsy-touch-controls]` com `display: none !important` (preferência do jogador, ligada por padrão); traga-os de volta **só na tela cheia** com uma regra mais específica:
  ```css
  body.tela-cheia #meus-botoes[data-pulsy-touch-controls] { display: block !important; }
  ```
- **O Voltar do Android sempre devolve a cabine** (e você recebe `onScreen('cabin')`). Ofereça também "Sair da tela cheia" na pausa: `__pulsyScreen('cabin')`.
- Na troca, o Console solta todos os botões (`onButton(..., false)`). Nada é gravado: o cartucho sempre abre na cabine.
- O modelo 3D (`modelo-3d/`) faz tudo isso e o teste dele confere.

## Cruz de luta (opcional)
O direcional da cabine divide as 8 direções com cardeais largos (65°) e diagonais estreitas (25°): certo para quem anda em grade e não pode virar sem querer. Jogo de luta vive de diagonal e pode pedir 8 fatias iguais de 45°:

```js
window.__pulsyCross && window.__pulsyCross('luta');   // 'padrao' volta ao normal
```

Vale só para este documento: recarregar ou abrir outro cartucho volta ao padrão.

## Sem o contrato (reserva)
Se o jogo não definir `window.PulsyGame`, o Console ainda tenta:
1. **Teclado:** envia a tecla que o seu código cita (setas ou WASD, nunca as duas; A → Espaço/Enter/Z; B → Esc/X; + → Enter/P; − → Shift/P; L → Q; R → E).
2. **Botões do próprio jogo:** toca no elemento com `data-pulsy-button="a"` (ou `data-key`, `data-dir`).
3. **Toque no canvas** como último recurso.

Isso existe para jogos simples, mas um cartucho para o Console **deve** usar o contrato oficial.

## Detectar o Console
```js
const noConsole = !!window.__pulsyConsole;
window.addEventListener('pulsy-console-ready', () => { /* opcional */ });
```
Use para esconder as dicas de teclado e mostrar a legenda dos botões do controle.
