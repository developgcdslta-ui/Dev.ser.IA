# Água Parada · Controles e telas

Os dois modos de controle, o HUD, a mochila e todas as telas. Quem manda: [`00-plano-mestre.md`](00-plano-mestre.md). Ids: [`05-glossario.md`](05-glossario.md). Ações: [`50-arquitetura.md`](50-arquitetura.md) §5. Números de armas, itens, veículos e peças: `30-sistemas.md` (este documento não define nenhum).

> **Decisão do dono do projeto (2026-12-23): o jogo é jogado só em tela cheia, com os próprios botões, sem depender dos do Console.** Ela vale acima de tudo o que este documento diz em contrário. Na prática:
>
> - **Porta de entrada:** na cabine só existe a tela "Toque para jogar". O toque pede `__pulsyScreen('full')`; o título aparece quando `onScreen('full')` chega. Na cabine não se joga.
> - **Voltar do Android** devolve a cabine: o jogo pausa, grava e mostra "Toque para voltar ao jogo".
> - **Reserva:** sem `__pulsyScreen`, ou se a tela cheia não vier em 1,5 s, o jogo roda na área que tiver, com os botões próprios encolhidos.
> - **Cada ação tem o seu botão.** Nada importante depende de segurar um botão de duas funções. Atalhos de arma, câmera e mochila são botões próprios.
> - **Interface sem glifos do Console:** "Toque para seguir", menus com alvos de 44 px ou mais.
> - **Deixam de valer:** o HUD da cabine (§3.2), o convite e "Ficar na cabine" (§4.2), a mochila em 420 × 370 (§5.2, que passa a ser desenhada para 828 × 411) e o deck nativo (§8).
> - **Continuam só como apoio:** a coluna do controle do Console em §1 (contrato `PulsyGame` e controle físico) e a do teclado (navegador).

## 0. Regras gerais

- Três fontes de entrada, um estado só: **controle do Console** (cabine, ~420 × 370), **toque próprio** (tela cheia, ~828 × 411, e navegador em celular) e **teclado e mouse** (navegador).
- Os sistemas leem **ações** (`Entrada.acao`, `Entrada.apertou`, `Entrada.mover`, `Entrada.olhar`). Só `10-entrada.js` e `12-toque.js` sabem de botões.
- Glifos usados aqui e na interface: Ⓐ Ⓑ Ⓧ Ⓨ Ⓛ Ⓡ, ⊕ (`start`), ⊖ (`select`), ✚ (direcional), ◎E e ◎D (analógicos).
- **Toque** = solto em menos de 300 ms. **Segurar** = 400 ms apertado (câmera: 500 ms). Botão com duas funções dispara o toque **ao soltar**.
- **Guarda do losango:** Ⓧ e Ⓑ são ignorados se Ⓐ ainda estiver apertado quando eles chegam (polegar escorregando). Nada irreversível fica em Ⓑ ou Ⓧ em nenhum modo.
- **Direcional é reserva de movimento.** Vale só quando o analógico esquerdo está abaixo de 0,2. Nunca tem função própria em jogo. Nos menus, analógico e direcional navegam igual.
- **Soltar tudo** em `onPause(true)`, `blur`, `onScreen`, abrir qualquer tela e trocar de modo. O botão que fechou uma tela só volta a valer depois de solto (`Entrada.exigirSoltar`).
- O símbolo de raio não aparece em lugar nenhum da interface (é a moeda do app). Fôlego usa um ícone de pulmão.

### Ações novas pedidas à arquitetura
A §5 de `50-arquitetura.md` lista `atirar`, `mirar`, `interagir`, `pular`, `agachar`, `correr`, `recarregar`, `trocar-arma`, `mochila`, `pausa`, `camera`, `acelerar`, `frear`, `sair`. Este plano precisa de mais estas (o integrador acrescenta lá):

| Ação | Uso |
|---|---|
| `arma-anterior` | o outro sentido de `trocar-arma` |
| `atalho-1` a `atalho-4` | equipar direto um atalho (toque e teclas 1 a 4) |
| `buzina`, `olhar-tras`, `farol` | veículo. Na `bicicleta`, `correr` é pedalar forte (`30-sistemas.md` §8) |
| `girar`, `ferramenta`, `peca-anterior`, `peca-proxima` | construção (`atirar` vira colocar, consertar ou desmontar, conforme a ferramenta, e `sair` fecha o modo) |
| `confirmar`, `voltar`, `aba-anterior`, `aba-proxima` | telas |

## 1. Tabela mestra de controles

### 1.1 A pé (`ape`)

| Ação | Controle do Console (cabine) | Toque (tela cheia) | Teclado e mouse |
|---|---|---|---|
| mover | ◎E. Reserva: ✚ (8 direções, velocidade de andar) | manche flutuante na metade do polegar esquerdo | W A S D ou setas |
| olhar (yaw e pitch) | ◎D | arrastar na área livre da direita; arrastar em cima do botão Atirar | mouse (trava de ponteiro no primeiro clique) |
| `atirar` (atacar, usar o que está na mão) | Ⓐ. Segurar repete ou dispara em rajada | botão Atirar. Segurar repete; arrastar sem soltar gira a mira | botão esquerdo |
| `mirar` | Ⓛ toque: liga e desliga (padrão). Opção: valer só enquanto segura | botão Mirar: liga e desliga | botão direito (segurar) |
| `interagir` (abrir, pegar, entrar, construir) | Ⓧ toque | botão contextual com rótulo, só aparece quando há alvo | E |
| `recarregar` | Ⓧ segurar 400 ms | botão Recarregar; ou toque no número da munição | R |
| `pular` | Ⓨ toque | botão Pular | Espaço |
| `camera` (1ª ↔ 3ª) | Ⓨ segurar 500 ms | botão Câmera, no alto | V |
| `agachar` (liga e desliga) | Ⓑ toque | botão Agachar | C ou Ctrl |
| `correr` | Ⓑ segurar, enquanto anda | arrastar o manche além do anel de fora (trava até soltar o manche) | Shift (segurar) |
| `trocar-arma` (próximo atalho) | Ⓡ toque | toque no atalho desejado (direto) | roda do mouse para baixo, ou Q |
| `arma-anterior` | Ⓡ segurar 400 ms | (não precisa: o atalho é direto) | roda para cima |
| `atalho-1..4` | (não tem: use Ⓡ ou o deck nativo) | os 4 quadros de atalho | teclas 1 2 3 4 |
| `mochila` | ⊖ | botão Mochila, no alto | Tab ou I |
| `pausa` | ⊕ | botão Pausa, no alto | Esc ou P |

Notas:
- Correr e agachar no mesmo Ⓑ: agachar dispara ao soltar em menos de 300 ms; passar de 300 ms com o manche fora do centro vira correr. Correr levanta quem está agachado.
- Opção "Correr alterna": depois de segurar Ⓑ por 300 ms, a corrida continua até o manche voltar ao centro ou o fôlego acabar. Libera o polegar direito para olhar.
- Na cabine o polegar direito sai do ◎D para apertar Ⓐ. Por isso o ímã de mira (§7) é mais forte ali e "Mirar" alterna em vez de segurar.
- App antigo sem `onAxisRight`: liga sozinha a opção "Virar com o manche" (esquerda e direita do ◎E ou do ✚ giram em vez de andar de lado; o pitch volta ao horizonte sozinho).

### 1.2 Mirando (subestado de `ape`, `mirar` ligado)

| Ação | Console | Toque | Teclado e mouse | O que muda |
|---|---|---|---|---|
| mover | ◎E ou ✚ | manche | W A S D | velocidade de andar reduzida, sem correr |
| olhar | ◎D | arrastar, ou arrastar no Atirar | mouse | sensibilidade própria ("Sensibilidade mirando", §9), ímã mais forte |
| `atirar` | Ⓐ | Atirar | botão esquerdo | igual |
| sair da mira | Ⓛ toque (ou soltar Ⓛ no modo segurar) | Mirar de novo | soltar o botão direito | |
| `correr` | Ⓑ segurar | anel de fora do manche | Shift | **sai da mira** e corre |
| `agachar` | Ⓑ toque | Agachar | C | fica mirando, agachado |
| `pular` | Ⓨ toque | Pular | Espaço | sai da mira |
| `recarregar` | Ⓧ segurar | Recarregar | R | continua mirando |
| `interagir` | Ⓧ toque | botão contextual | E | sai da mira e interage |
| `trocar-arma` | Ⓡ | atalhos | roda, 1 a 4 | continua mirando com a arma nova |
| `mochila`, `pausa` | ⊖, ⊕ | botões do alto | Tab, Esc | desligam a mira |

A mira também desliga sozinha ao entrar em veículo, abrir tela, entrar na construção e morrer.

### 1.3 No veículo (`veiculo`)

| Ação | Console | Toque | Teclado e mouse |
|---|---|---|---|
| virar (volante) | ◎E no eixo X. Reserva: ✚ ← → | manche flutuante, só o eixo X | A D ou ← → |
| `acelerar` | Ⓐ segurar. Opção "Pedais no manche": ◎E ou ✚ para cima | pedal Acelerar | W ou ↑ |
| `frear` e ré (parado, continua segurando: ré) | Ⓑ segurar. Opção "Pedais no manche": para baixo | pedal Frear | S ou ↓ |
| olhar em volta | ◎D (a câmera volta para trás do veículo 1,5 s depois de soltar) | arrastar na área livre da direita | mouse |
| `olhar-tras` | Ⓛ segurar | botão Olhar para trás (segurar) | botão direito (segurar) |
| `sair` | Ⓧ toque, abaixo de 2 m/s. Mais rápido, o toque só avisa "Segure para pular"; Ⓧ segurado 600 ms pula (com o dano de `30-sistemas.md` §8) | botão contextual "Sair" abaixo de 2 m/s; acima, vira "Pular" e pede segurar 600 ms (anel de progresso) | E; acima de 2 m/s, segurar E |
| `buzina` | Ⓨ toque (um toque curto de buzina) | botão Buzina (toca enquanto aperta) | H |
| `camera` | Ⓨ segurar 500 ms | botão Câmera | V |
| `farol` (liga e desliga; não existe na bicicleta) | Ⓡ toque | botão Farol | L |
| `correr` (só na bicicleta: pedalar forte) | Ⓡ segurar | o botão Farol vira "Forte" (segurar) | Shift |
| `mochila`, `pausa` | ⊖, ⊕ | botões do alto | Tab, Esc |

Notas:
- `leftControl` fica em `'stick'` (o padrão): o jogo é a pé na maior parte do tempo e o contrato não garante troca do desenho no meio da partida.
- Ⓑ freia: é secundária e não destrutiva. Um toque em Ⓧ só sai com o veículo quase parado; pular em movimento exige segurar, então escorregar o polegar não derruba ninguém.
- Porta-malas: de fora, olhando a traseira, `interagir` mostra "Porta-malas".

### 1.4 Construção (`construcao`)

O jogador anda normalmente com uma peça fantasma presa à grade, no ponto para onde olha (verde: cabe; vermelho: não cabe, com o motivo no aviso).

| Ação | Console | Toque | Teclado e mouse |
|---|---|---|---|
| mover | ◎E ou ✚ | manche | W A S D |
| olhar (leva a peça fantasma) | ◎D | arrastar; arrastar no Colocar | mouse |
| `atirar` = colocar a peça | Ⓐ | botão Colocar | botão esquerdo |
| `atirar` na ferramenta Consertar | Ⓐ sobre a peça gasta o material e conserta | botão Consertar | botão esquerdo |
| `atirar` na ferramenta Desmontar | Ⓐ marca a peça, Ⓐ de novo em até 2 s confirma e começa a desmontagem (1,5 s) | botão Desmontar, dois toques | botão esquerdo, duas vezes |
| `girar` (90°) | Ⓧ toque | botão Girar | R |
| `ferramenta` (Colocar → Consertar → Desmontar) | Ⓨ toque | botão Ferramenta | T |
| `camera` | Ⓨ segurar 500 ms | botão Câmera | V |
| `peca-anterior`, `peca-proxima` | Ⓛ, Ⓡ | setas ◀ ▶ ao lado da peça | roda do mouse, Q e E |
| catálogo de peças | ⊖ (a mochila abre na aba Peças) | toque no nome da peça | Tab |
| `sair` do modo | Ⓑ | botão Sair da obra | Backspace |
| `pausa` | ⊕ | botão Pausa | Esc ou P |

Notas:
- Sem pular, correr nem agachar neste modo (os botões têm outra função). Escada e rampa são peças.
- Desmontar fica em Ⓐ com confirmação, nunca em Ⓑ ou Ⓧ.
- Entrar no modo: com o `martelo` na mochila, dentro de um terreno de base e sem outro alvo na mira, o rótulo de `interagir` vira "Construir". Também há a linha "Modo construção" na aba Fabricar da mochila. Sem o martelo, a linha aparece apagada com "Precisa de martelo".
- Ação que destrói nunca usa o rótulo contextual do Ⓧ. Desmontar porta, janela, móvel ou cerca do mapa (`30-sistemas.md` §9.3) é feito com a ferramenta na mão e Ⓐ segurado sobre o alvo, com anel de progresso; soltar cancela.

### 1.5 Conferência

| Regra | Como fica |
|---|---|
| Nada irreversível em Ⓑ ou Ⓧ | Ⓑ: agachar, correr, frear, sair da obra, voltar. Ⓧ: interagir, recarregar, sair do veículo quase parado (pular em movimento só segurando 600 ms), girar peça, pôr no atalho. Largar item, desmontar, recomeçar, menu, novo jogo e a escolha do final ficam em Ⓐ com confirmação |
| Ⓑ nunca pausa | pausa só em ⊕ (e no `onPause` do Console) |
| ⊖ nunca começa partida | ⊖ abre e fecha a mochila em jogo; no título, na pausa e nas opções liga e desliga o som |
| Direções nunca começam partida | no título, ✚ e ◎E só movem o foco |
| Só analógico ou só direcional | a pé, mirando e na construção: os dois movem. No veículo: os dois viram; acelerar e frear ficam em Ⓐ e Ⓑ, ou no próprio manche com a opção "Pedais no manche" |
| Mesmo estado por qualquer fonte | toda fonte chama a mesma ação; não existe função que só o toque ou só o Console alcança (o atalho direto do toque equivale a Ⓡ repetido) |

## 2. Controles de toque da tela cheia

São o controle principal do jogo. Ficam em `#toque[data-pulsy-touch-controls]`, com `display: block !important` só em `body.tela-cheia` (Console) e em `body.com-toque` (navegador com tela de toque). Na cabine ficam escondidos: lá quem manda é o controle do Console.

Regras de desenho:
- Medidas para 828 × 411. Em outras telas: escala `k = limitar(altura / 411, 0,85, 1,3)`; os botões se prendem aos cantos (direita e baixo), não ao centro.
- Margem de 12 px mais `env(safe-area-inset-*)` em cada borda (furo da câmera e cantos arredondados).
- Alvo mínimo de 44 px. Distância mínima de 8 px entre alvos.
- Botões redondos, fundo preto a 28%, borda branca a 35%, ícone e, embaixo, rótulo de 12 px. Apertado: borda cheia e 1,08 de escala. Opacidade ajustável (§9).
- Cada botão tem `data-pulsy-button` quando equivale a um botão do Console (Atirar = `a`, Agachar = `b`, contextual = `x`, Pular = `y`, Mirar = `l`, Pausa = `start`, Mochila = `select`) e `aria-label` com o nome da ação.

### 2.1 A pé

Escala do desenho: 1 coluna = 8 px, 1 linha = 16 px. Valem os números da tabela.

```
0        100       200       300       400       500       600       700       828
┌───────────────────────────────────────────────────────────────────────────────────────────────────────┐ 0
│ ♥▓▓▓▓▓▓▓▓░░  S▓▓▓▓▓░░░░░             ╟──N────·────NE──▼──L──╢       ┌─────────────┐ ┌────┐┌────┐┌────┐│
│ F▓▓▓▓▓▓░░░░  P▓▓▓▓▓▓▓▓▓░               Ache a chave da ponte        │ D3 14:30 ☂2m│ │CÂM ││MOCH││ II ││
│                                                                     └─────────────┘ └────┘└────┘└────┘│ 56
│ ┌──────────┐                        ( aviso: Mochila cheia )                                          │
│ │ minimapa │                                                                                          │
│ │    ▲     │                                                                                          │
│ │  88 px   │                                                                                          │
│ └──────────┘                                                                                          │ 148
│· · · · · · · · · · · · · · · · · · · · · · · · ·┊                                                     │
│                                                ┊             ÁREA DE OLHAR (arrastar: yaw e pitch)    │
│   ÁREA DO MANCHE (x < 372, y > 150)            ┊                                                      │
│                                                ┊    ·+·          ┌──────────────┐                     │ 196
│                                                ┊  retículo       │ Ⓧ  ABRIR     │      ╭──────╮       │
│         ╭ ─ ─ ─ ─ ╮  anel de correr            ┊                 └──────────────┘      │MIRAR │ ╭────╮│
│        ╭─────────╮                             ┊   ▂▂▂░░ barulho                       │  56  │ │REC ││
│      ╎ │  ╭───╮  │ ╎                           ┊                                       ╰──────╯ │ 48 ││ 264
│      ╎ │  │ ● │  │ ╎   manche flutuante        ┊┌─────────────────────────────────┐ ╭────╮      ╰────╯│
│      ╎ │  ╰───╯  │ ╎   (nasce onde o dedo      ┊│ ▣ Marta: "Vai chover em dois    │ │AGA │ ╭────────╮ │
│        ╰─────────╯      encosta)               ┊│ minutos. Procura um teto."      │ │ 48 │ │        │ │
│         ╰ ─ ─ ─ ─ ╯                            ┊└─────────────────────────────────┘ ╰────╯ │ ATIRAR │ │ 328
│                                                ┊     Pistola   12 / 36                     │   76   │ │
│                                                ┊    ┌────┐┌────┐┌────┐┌────┐        ╭─────╮│        │ │
│                                                ┊    │ 1▣ ││ 2  ││ 3  ││ 4  │        │PULAR│╰────────╯ │
│                                                ┊    └────┘└────┘└────┘└────┘        ╰─────╯           │ 399
└───────────────────────────────────────────────────────────────────────────────────────────────────────┘ 411
```

| Botão | Forma | Caixa (x1 a x2, y1 a y2) | Ação |
|---|---|---|---|
| Atirar | círculo 76 | 698 a 774, 278 a 354 | `atirar`; arrastar gira a mira |
| Mirar | círculo 56 | 694 a 750, 208 a 264 | `mirar` (alterna; aceso quando ligado) |
| Recarregar | círculo 48 | 768 a 816, 220 a 268 | `recarregar` (mostra um anel de progresso) |
| Agachar | círculo 48 | 624 a 672, 266 a 314 | `agachar` (alterna; aceso quando agachado) |
| Pular | círculo 52 | 630 a 682, 330 a 382 | `pular` |
| Ação contextual | pílula 120 × 48 | 520 a 640, 196 a 244 | `interagir`; só existe quando há alvo |
| Atalhos 1 a 4 | 4 quadros de 44 × 44, vão de 6 | 317 a 511, 355 a 399 | `atalho-1..4`; o equipado tem moldura |
| Munição | texto tocável 194 × 20 (alvo estendido até os atalhos) | 317 a 511, 334 a 354 | `recarregar` |
| Câmera | quadro 44 × 44 | 668 a 712, 12 a 56 | `camera` |
| Mochila | quadro 44 × 44 | 720 a 764, 12 a 56 | `mochila` |
| Pausa | quadro 44 × 44 | 772 a 816, 12 a 56 | `pausa` |
| Minimapa | círculo 88 | 12 a 100, 60 a 148 | abre a mochila na aba Mapa |
| Segundo Atirar (opção, desligado) | círculo 56 | 16 a 72, 160 a 216 | `atirar` com o polegar esquerdo, para mirar com o direito |

O canto de baixo à direita (x > 778, y > 272) fica vazio de propósito: é onde a base do polegar encosta.

**Manche flutuante**
- Zona: x de 0 a 372 (45% da largura), y de 150 a 411, fora de qualquer botão. Nasce onde o dedo encosta e some ao soltar.
- Base de 112 px, pino de 48 px, curso de 52 px. Zona morta de 6 px. Saída = `(distância − 6) / 46`, de 0 a 1, na direção do arrasto.
- Se o dedo passa de 52 px, a base **acompanha** o dedo (o polegar nunca fica sem curso).
- Anel de correr: passar de 84 px do centro por 150 ms liga `correr` e pinta o anel; vale até soltar o manche ou o fôlego acabar. Voltar para dentro de 52 px não desliga (não precisa esticar o dedo o tempo todo).
- Um manche fixo pode ser escolhido nas opções ("Manche: flutuante ou fixo"): base parada em (120, 300).

**Olhar**
- Zona: x acima de 372, fora de botões. O primeiro dedo que encosta ali vira o dedo de olhar.
- `yaw += dx × ganho`, `pitch += dy × ganho × 0,75`. Ganho e curva na §7. Inverter Y nas opções.
- Não há toque para atirar na área de olhar (evita tiro e barulho por acidente). Dois toques rápidos na área de olhar **não** fazem nada.

**Atirar que também mira**
- Ao encostar no Atirar, o disparo começa e o ponteiro fica capturado (`setPointerCapture`). Tudo o que esse dedo arrastar depois gira a câmera com 0,8 do ganho normal. O disparo só para ao levantar o dedo, mesmo que ele saia de cima do botão.
- Arma de um tiro por aperto: dispara ao encostar; arrastar só mira. Arma automática: dispara enquanto o dedo estiver na tela.
- Arremessável: segurar mostra o arco, arrastar ajusta, soltar arremessa. Arrastar para cima do botão Recarregar (que vira "Cancelar" nessa hora) e soltar cancela.

**Ação contextual**
- Um botão só, que muda de rótulo conforme o alvo na mira (até a distância de interação de `30-sistemas.md`): Abrir, Fechar, Pegar, Revistar, Entrar, Porta-malas, Ler, Beber, Encher, Usar bancada, Dormir, Construir, Sair.
- Sem alvo, o botão **não existe** (a área volta a ser de olhar). Aparece com 120 ms de atraso para não piscar.
- Prioridade quando há mais de um alvo: o mais perto do centro da mira. Item solto vence contêiner; contêiner vence porta; "Construir" só quando não há mais nada.
- O mesmo rótulo aparece na cabine como "Ⓧ Abrir" e no teclado como "E Abrir".

**Vários dedos ao mesmo tempo**
- Até 5 ponteiros. Cada um ganha **um papel ao encostar** e fica com ele até levantar: manche, olhar, ou o botão em que nasceu. Um dedo não escorrega de um botão para outro (ao contrário do losango do Console).
- Combinações que precisam funcionar juntas: manche + olhar; manche + Atirar (arrastando); manche + Atirar + Mirar ou Pular com um terceiro dedo; manche + olhar + Segundo Atirar.
- Segundo dedo na zona do manche com o manche ocupado: ignorado, a não ser que caia num botão. Segundo dedo na área de olhar com o olhar ocupado: ignorado.
- Dedo de olhar e dedo do Atirar arrastando juntos: os giros se somam, com teto de 1,5 vez a velocidade máxima.
- `pointercancel`, `onPause(true)`, `blur`, `visibilitychange` e `onScreen`: todos os papéis são soltos e o manche some.
- Toque que nasce a menos de 10 px da borda física da tela é ignorado (palma e gesto do sistema).

**Canhotos ("Mão dos botões: direita ou esquerda")**
- Espelha tudo na horizontal: `x' = 828 − x`. Manche e minimapa vão para a direita; Atirar e companhia, para a esquerda. Barras, bússola e relógio trocam de canto junto. Os atalhos continuam no centro.
- Vale também para os conjuntos de veículo e de construção. Fica salvo nas preferências (`mao`).

**Sensibilidade**
- Controle deslizante de 1 a 10 (padrão 5) para olhar e outro para olhar mirando (padrão 4). Detalhes e curva na §7.
- A tela de opções tem uma faixa de teste: arrastar ali gira uma bússola de amostra, sem sair do menu.

### 2.2 Veículo

```
0        100       200       300       400       500       600       700       828
┌───────────────────────────────────────────────────────────────────────────────────────────────────────┐ 0
│ ♥▓▓▓▓▓▓▓▓░░  S▓▓▓▓▓░░░░░             ╟──N────·────NE──▼──L──╢       ┌─────────────┐ ┌────┐┌────┐┌────┐│
│ F▓▓▓▓▓▓░░░░  P▓▓▓▓▓▓▓▓▓░               Leve a gasolina ao sítio     │ D3 14:30    │ │CÂM ││MOCH││ II ││
│                                                                     └─────────────┘ └────┘└────┘└────┘│ 56
│ ┌──────────┐                                                                                          │
│ │ minimapa │                                                                                          │
│ │  88 px   │                                                                                          │
│ └──────────┘                                    ┊                                                     │ 148
│· · · · · · · · · · · · · · · · · · · · · · · · ·┊             ÁREA DE OLHAR (volta sozinha em 1,5 s)  │
│                                                ┊                                                      │
│   ÁREA DO VOLANTE (manche, só eixo X)          ┊                ┌──────────────┐     ╭─────╮          │ 196
│                                                ┊                │ Ⓧ  SAIR      │     │ RÉ  │  ╭─────╮ │
│                                                ┊                └──────────────┘     │VISTA│  │BUZI │ │
│        ╭─────────╮                             ┊                                     ╰─────╯  │ NA  │ │
│   ◀────┤    ●    ├────▶                        ┊                            ╭─────╮           ╰─────╯ │ 256
│        ╰─────────╯                             ┊                            │FAROL│   ╭─────────╮     │
│                                                ┊                            ╰─────╯   │         │     │
│                                                ┊                             ╭──────╮ │ ACELERAR│     │
│                                                ┊      ┌──────────────────┐   │FREAR │ │   84    │     │ 328
│                                                ┊      │  42 km/h         │   │  64  │ │         │     │
│                                                ┊      │  Comb ▓▓▓▓░░░░   │   ╰──────╯ ╰─────────╯     │
│                                                ┊      │  Dano ▓▓▓▓▓▓▓░   │                            │
│                                                ┊      └──────────────────┘                            │ 399
└───────────────────────────────────────────────────────────────────────────────────────────────────────┘ 411
```

| Botão | Forma | Caixa | Ação |
|---|---|---|---|
| Acelerar | círculo 84 | 702 a 786, 270 a 354 | `acelerar` (segurar) |
| Frear | círculo 64 | 608 a 672, 312 a 376 | `frear`; parado e segurando, ré |
| Buzina | círculo 48 | 768 a 816, 208 a 256 | `buzina` |
| Olhar para trás | círculo 48 | 688 a 736, 198 a 246 | `olhar-tras` (segurar) |
| Sair ou Pular | pílula 120 × 48 | 520 a 640, 196 a 244 | `sair`: "Sair" abaixo de 2 m/s (toque); "Pular" acima (segurar 600 ms) |
| Farol (na bicicleta: Forte) | círculo 48 | 616 a 664, 252 a 300 | `farol` (aceso quando ligado); na bicicleta, `correr` enquanto segura |
| Painel (velocidade, combustível, dano) | 194 × 65, não tocável | 317 a 511, 334 a 399 | HUD |
| Câmera, Mochila, Pausa, Minimapa | iguais aos de a pé | | |

- Volante: o mesmo manche flutuante, lendo só o eixo X, com curso de 64 px (mais fino para dirigir) e zona morta de 6 px. A base desenha uma barra horizontal em vez do círculo.
- Opção "Pedais no manche": o eixo Y do manche acelera (acima de 0,5 para cima) e freia (acima de 0,5 para baixo). Os pedais continuam na tela.
- Opção "Volante por inclinação": **não** entra na 1.0 (pediria sensores).
- Acelerar e Frear juntos: freia. Bicicleta usa os mesmos botões (Acelerar = pedalar).

### 2.3 Construção

```
0        100       200       300       400       500       600       700       828
┌───────────────────────────────────────────────────────────────────────────────────────────────────────┐ 0
│ ♥▓▓▓▓▓▓▓▓░░  S▓▓▓▓▓░░░░░             ╟──N────·────NE──▼──L──╢       ┌─────────────┐ ┌────┐┌────┐┌────┐│
│ F▓▓▓▓▓▓░░░░  P▓▓▓▓▓▓▓▓▓░                                            │ D3 14:30    │ │CÂM ││MOCH││ II ││
│                                                                     └─────────────┘ └────┘└────┘└────┘│ 56
│                          ( OBRA · Sítio · 123 / 400 peças )                                           │
│                                                                                                       │
│                                                 ┊                                                     │
│                                                 ┊         ÁREA DE OLHAR (leva a peça fantasma)        │ 148
│· · · · · · · · · · · · · · · · · · · · · · · · ·┊                                                     │
│                                                ┊                                                      │
│   ÁREA DO MANCHE                               ┊            ┌ ─ ─ ─ ┐                                 │ 196
│                                                ┊              peça                     ╭──────╮       │
│                                                ┊            │fantasma│                 │GIRAR │ ╭────╮│
│        ╭─────────╮                             ┊            └ ─ ─ ─ ┘                  │  56  │ │FERR││
│        │    ●    │                             ┊                                       ╰──────╯ │ 48 ││ 264
│        ╰─────────╯                             ┊                                                ╰────╯│
│                                                ┊                                           ╭────────╮ │
│                                                ┊                                           │        │ │
│                                                ┊                                           │COLOCAR │ │ 328
│                                                ┊   Tábua 2 · Prego 4  (tem 14 · 30)        │   76   │ │
│                                                ┊  ┌────┐┌───────────────┐┌────┐  ┌───────┐ │        │ │
│                                                ┊  │ ◀  ││Parede de tábua││ ▶  │  │ SAIR  │ ╰────────╯ │
│                                                ┊  └────┘└───────────────┘└────┘  └───────┘            │ 399
└───────────────────────────────────────────────────────────────────────────────────────────────────────┘ 411
```

| Botão | Forma | Caixa | Ação |
|---|---|---|---|
| Colocar, Consertar ou Desmontar (muda com a ferramenta) | círculo 76 | 698 a 774, 278 a 354 | `atirar`; arrastar leva a peça fantasma |
| Girar | círculo 56 | 694 a 750, 208 a 264 | `girar` |
| Ferramenta | círculo 48 | 768 a 816, 220 a 268 | `ferramenta` (colocar, consertar, desmontar; ícone e rótulo mudam) |
| ◀ e ▶ | quadros 44 × 44 | 293 a 337 e 491 a 535, 355 a 399 | `peca-anterior`, `peca-proxima` |
| Nome da peça | 142 × 44 | 343 a 485, 355 a 399 | abre o catálogo de peças |
| Custo | texto 12 px, não tocável | 293 a 535, 334 a 352 | precisa e tem; vermelho e com "falta" quando não dá |
| Sair da obra | pílula 84 × 44 | 600 a 684, 355 a 399 | `sair` |

- Desmontar: o primeiro toque marca a peça (contorno e rótulo "Toque de novo para desmontar"); o segundo, em até 2 s, desmonta.
- O minimapa some neste modo (o terreno de base cabe na tela) e a faixa de aviso mostra o nome do terreno e a contagem de peças.

## 3. HUD

Regras: texto de no mínimo 12 px; toda informação por cor tem também ícone, forma ou texto; nada do HUD recebe toque na cabine, fora o botão ⛶.

### 3.1 Tela cheia (828 × 411)

O desenho é o da §2.1. Posições:

| Elemento | Caixa | Conteúdo e comportamento |
|---|---|---|
| 4 barras | 12 a 232, 12 a 52 (2 × 2, cada barra 96 × 10 com ícone de 14) | `vida` (coração), `sede` (gota), `fome` (garfo), `folego` (pulmão). Abaixo de 25%: pisca devagar e mostra o número. Efeito ativo (ferido, molhado, com frio): ícone de 14 px à direita das barras, até 3 |
| Minimapa | 12 a 100, 60 a 148 | gira com o jogador; estradas, objetivo (losango), veículo (roda), base (casa), marcador próprio (bandeira). Raio mostrado: 120 m |
| Bússola | 304 a 524, 12 a 32 | faixa com N, NE, L... e marcas: objetivo ▼, marcador ⚑, base ⌂. Cabe 120° |
| Objetivo | 264 a 564, 36 a 52 | 1 linha de 13 px com reticências. Fica 6 s ao mudar, some, e volta por 4 s ao abrir e fechar a mochila ou parar por 3 s |
| Relógio e clima | 548 a 656, 12 a 40 | "D3 14:30", ícone do céu (sol, nuvem, chuva, tempestade), e contagem "☂ 2 min" durante o aviso de chuva. De noite o ícone vira lua |
| Avisos | 294 a 534, 60 a 84 | pílula de 13 px, um por vez, fila de até 3, 3 s cada (`Hud.aviso`). Entrar em região mostra o nome dela aqui |
| Retículo | centro (414, 205) | ponto e 4 traços que abrem com o espalhamento. Corpo a corpo: só o ponto. Fica mais grosso sobre um alvo (não só muda de cor) |
| Barulho | 384 a 444, 250 a 258 | 5 degraus. Mostra o raio do último barulho e desce em 2 s. Some quando zero. Agachado e parado: ícone de olho fechado no lugar. O mesmo raio aparece como um anel no minimapa (`30-sistemas.md` §2) |
| Dano | bordas | arco na direção de onde veio, 0,8 s. Vida abaixo de 25%: vinheta escura fixa (sem piscar) |
| Rádio (legenda) | 264 a 564, 272 a 328 | 2 linhas de 13 px, "Marta:" na frente, ícone de rádio. Cada trecho fica na tela por tempo proporcional ao texto (mínimo 2,5 s). O texto completo vai para o Diário |
| Arma e munição | 317 a 511, 334 a 354 | nome curto e "12 / 36" (no pente / na mochila). Corpo a corpo: só o nome. Pente vazio: "Recarregue" piscando devagar |
| Atalhos | 317 a 511, 355 a 399 | 4 quadros com ícone e número; o equipado tem moldura e um ponto embaixo |
| Ação contextual | 520 a 640, 196 a 244 | botão da §2.1 |
| Exposto à chuva | ao lado das barras | ícone de gota riscada quando abrigado, gota cheia quando na chuva (o efeito é de `30-sistemas.md`) |

### 3.2 Cabine (420 × 370)

Escala do desenho: 1 coluna = 7 px, 1 linha = 14 px.

```
0         70        140       210       280       350     420
┌────────────────────────────────────────────────────────────┐ 0
│♥▓▓▓▓▓░░ S▓▓▓▓░░░░   ╟─N───·──NE─▼─╢   D3 14:30 ☂2m  ┌─────┐│
│F▓▓▓▓░░░ P▓▓▓▓▓▓▓░                                   │  ⛶  ││
│                                                     │44×44││ 42
│      Ache a chave da ponte                          └─────┘│
│                                                            │
│                 ( Mochila cheia )                          │ 84
│                                                            │
│                                                            │
│                                                            │
│                                                            │
│                                                            │
│                                                            │
│                            ·+·                             │ 185
│                                                            │
│                                                            │
│                          ▂▂▂░░                             │ 226
│                       ( Ⓧ Abrir )                          │
│                                                            │
│                                                            │
│   ┌────────────────────────────────────────────────────┐   │ 280
│   │ ▣ Marta: "Vai chover em dois minutos.              │   │
│   │ Procura um teto."                                  │   │
│   └────────────────────────────────────────────────────┘   │ 326
│                                             Pistola        │
│ ▣1 ·2 ·3 ·4                                 12 / 36        │
└────────────────────────────────────────────────────────────┘ 370
```

| Elemento | Caixa | Na cabine |
|---|---|---|
| 4 barras | 6 a 146, 6 a 34 (2 × 2, cada barra 54 × 8, ícone de 12) | sem número; o número só aparece abaixo de 25% |
| Bússola | 154 a 274, 6 a 22 | cabe 90°; mesmas marcas |
| Relógio e clima | 282 a 364, 6 a 24 | "D3 14:30" e ícone; a contagem da chuva substitui a hora enquanto durar o aviso |
| ⛶ Tela cheia | 370 a 414, 6 a 50 | único elemento tocável. Só existe se `typeof window.__pulsyScreen === 'function'` |
| Objetivo | 10 a 364, 40 a 56 | 1 linha de 12 px; aparece 5 s ao mudar e some |
| Avisos | 90 a 330, 62 a 84 | pílula de 12 px, um por vez |
| Retículo | centro (210, 185) | igual |
| Barulho | 180 a 240, 222 a 230 | igual |
| Dica contextual | 150 a 270, 236 a 260 | "Ⓧ Abrir": é só legenda, o botão é o Ⓧ do Console |
| Rádio | 30 a 390, 280 a 326 | 2 linhas de 12 px |
| Atalhos | 6 a 118, 340 a 364 | 4 marcas de 24 px; só mostram qual está na mão |
| Arma e munição | 300 a 414, 330 a 364 | nome em 12 px, munição em 16 px |

**O que some na cabine por falta de espaço**
- Todos os botões de toque (o controle é o do Console).
- O minimapa e o anel de barulho dele: ficam a bússola e o medidor de 5 degraus. O mapa completo está na mochila.
- Os números das barras e os nomes por extenso (só ícone e barra).
- Os ícones de efeito ao lado das barras: viram um aviso de texto na hora em que o efeito começa e aparecem na mochila.
- O objetivo fixo: só aparece ao mudar. O atual está sempre na aba Diário.
- A legenda de rádio longa: o que não cabe em 2 linhas entra no trecho seguinte.
- O painel do veículo encolhe para uma linha no lugar da arma: "42 km/h · Comb 60%".
- Na construção: nome da peça e custo ocupam o lugar da arma e do rádio (2 linhas embaixo); a contagem de peças vai para a faixa de aviso.

### 3.3 HUD por modo

| Modo | Sai | Entra |
|---|---|---|
| mirando | atalhos ficam a 50% de opacidade | retículo da arma; bordas escurecidas de leve |
| veículo | arma, atalhos, barulho do passo | painel: velocidade, combustível, dano; barulho do motor no mesmo medidor |
| construção | arma, atalhos, minimapa | peça atual, custo, contagem do terreno, ferramenta |
| tela aberta, pausa | todo o HUD | a tela |
| "para seguir" | retículo e dicas | a dica "Ⓐ para seguir" (cabine) ou o botão "Toque para seguir" (tela cheia) |

## 4. Fluxo de telas

```
            abrir o cartucho (sempre na cabine)
                        │
                  ┌─────▼─────┐
                  │ CARREGANDO│  kit, sons, tabelas (barra)
                  └─────┬─────┘
                        │                          resumeSession() do Console
                  ┌─────▼─────┐   Opções ◄──┐      ───────────────┐
        ┌────────►│  TÍTULO   ├────────────►│ Como jogar          │
        │         └─────┬─────┘             │                     │
        │   Continuar / Novo jogo (confirma se já há partida,     │
        │                          depois pede a dificuldade)     │
        │         ┌─────▼──────────┐                              │
        │         │ CONVITE ⛶      │  só no Console v4, com as    │
        │         │ (tela cheia?)  │  regras de "sem irritar"     │
        │         └─────┬──────────┘                              │
        │         ┌─────▼─────┐                                   │
        │         │ CARREGANDO│  mundo: pedaços em volta ◄────────┘
        │         │  O MUNDO  │
        │         └─────┬─────┘
        │               │ (retomada: entra em "PARA SEGUIR")
        │         ┌─────▼─────────────────────────────────────────────┐
        │         │                     JOGO                          │
        │         │   a pé ◄──► veículo        a pé ◄──► CONSTRUÇÃO   │
        │         └─┬───────┬────────┬─────────────┬──────────┬───────┘
        │      ⊕    │   ⊖   │  interagir           │ vida 0   │ objetivo final do capítulo
        │    ┌──────▼┐ ┌────▼────┐ ┌─▼──────────┐ ┌▼──────┐ ┌─▼──────────────┐
        │    │ PAUSA │ │ MOCHILA │ │ BAÚ        │ │ MORTE │ │ FIM DE CAPÍTULO│
        │    │       │ │ Itens   │ │ BANCADA    │ └┬──────┘ └─┬──────────────┘
        │    │ Opções│ │ Fabricar│ │ PORTA-MALAS│  │ acorda no │ cap. 1 a 5: volta ao jogo
        │    │ Como  │ │ Mapa    │ │ LEITURA    │  │ ponto de  │ cap. 6:
        │    │ jogar │ │ Diário  │ └────────────┘  │ retorno ┌─▼────────────┐   ┌───────┐
        │    │       │ │ Ajustes │                 ▼         │ PASSO SEM    ├──►│ FINAL │
        │    └───┬───┘ └─────────┘            volta ao JOGO  │ VOLTA (conf.)│   └───┬───┘
        │        │ Menu (confirma)            em "PARA       └──────────────┘       │
        └────────┴────────────────────────────SEGUIR" ──────────────────────────────┘
```

Leitura do diagrama: os capítulos 1 a 5 terminam na tela Fim de capítulo e devolvem o jogo. No capítulo 6, a tela Passo sem volta abre no mundo, quando o jogador começa o último passo de um dos dois caminhos; confirmada, leva ao Final. A mesma tela serve a qualquer outro passo sem volta da história.

Regras que valem para todas as telas:
- **Navegação pelo controle:** ✚ ou ◎E movem o foco (repetição: 350 ms no primeiro passo, depois 120 ms). Ⓐ confirma. Ⓑ volta um nível. O foco tem moldura grossa, não só cor.
- **Navegação pelo toque:** todo item é um alvo de pelo menos 44 px de altura; tocar foca e confirma. Toda tela tem "‹ Voltar" no canto de cima (lado da mão dos botões). Listas rolam arrastando.
- **Teclado:** setas ou W S, Enter ou Espaço (Ⓐ), Esc ou Backspace (Ⓑ), Q e E (Ⓛ e Ⓡ), P (⊕), M (som), Tab (⊖).
- **Mundo parado:** em toda tela (pausa, mochila, baú, bancada, porta-malas, leitura) a simulação para e o áudio do mundo baixa. Só o modo construção continua com o mundo rodando. É decisão deste plano, por causa da tela pequena; `30-sistemas.md` pode cobrar tempo de jogo por ação (fabricar, dormir).
- **Trava de 500 ms:** a tela ignora Ⓐ, Ⓑ, ⊕ e toques nos primeiros 500 ms e mostra a legenda apagada nesse tempo.
- **Confirmação:** o item vira "Aperte de novo para confirmar" por 2 s; outro botão ou o tempo cancela. Ⓑ e Ⓧ nunca confirmam.
- **Legenda** dos botões na última linha de cada tela, com os glifos do Console na cabine, sem glifos na tela cheia (os botões já estão escritos) e com teclas no navegador.

### 4.1 Tabela das telas

| Tela | Ⓐ | Ⓑ | ⊕ | ⊖ | Ⓛ / Ⓡ | Trava 500 ms | Confirmação |
|---|---|---|---|---|---|---|---|
| Título | escolhe o item | nada | igual a Ⓐ no item em foco (Continuar ou Novo jogo) | som liga e desliga | nada | não | "Novo jogo" quando já existe partida |
| Convite ⛶ | "Ficar na cabine" | "Ficar na cabine" | "Ficar na cabine" | nada | nada | sim | não |
| Carregando | nada | nada | nada | nada | nada | não | não |
| Jogo | `atirar` | `agachar`, `correr` | abre a Pausa | abre a Mochila | `mirar` / `trocar-arma` | não | não |
| Para seguir | retoma | nada | retoma | nada | nada | 300 ms | não |
| Dificuldade (em Novo jogo) | escolhe e segue | volta ao Título | igual a Ⓐ | som liga e desliga | nada | não | não |
| Pausa | escolhe | fecha e retoma direto | fecha e retoma direto | som liga e desliga | nada | não | Menu, baixar a dificuldade |
| Opções | muda o valor | volta | volta | som liga e desliga | aba anterior / próxima | não | "Restaurar padrões" |
| Como jogar | próxima página | volta | volta | nada | página anterior / próxima | não | não |
| Mochila | ações do item | fecha o submenu; na raiz, fecha a mochila | fecha a mochila e abre a Pausa | fecha a mochila | aba anterior / próxima | não | Largar |
| Baú, Porta-malas | move o item para o outro lado | fecha | fecha e abre a Pausa | fecha | troca o lado em foco | não | não (mover tem volta) |
| Bancada | fabrica 1 (segurar: repete) | fecha | fecha e abre a Pausa | fecha | categoria anterior / próxima | não | não |
| Leitura (bilhete, placa) | próxima página; na última, fecha | fecha | fecha e abre a Pausa | fecha | página anterior / próxima | não | não |
| Construção | colocar / desmontar | sai do modo | Pausa | Mochila na aba Peças | peça anterior / próxima | não | Desmontar |
| Morte | "Acordar" | nada | igual a Ⓐ | nada | nada | **sim** | Menu |
| Fim de capítulo | "Continuar" | nada | igual a Ⓐ | nada | nada | **sim** | não |
| Passo sem volta (inclui a escolha do final) | primeiro Ⓐ marca, segundo Ⓐ em até 2 s confirma | cancela e volta ao jogo | Pausa | nada | nada | **sim** | **sim** |
| Final | avança o texto; segurar 1 s pula os créditos | nada | no fim, volta ao Título | nada | nada | **sim** | não |

Na Pausa aberta pelo jogador, Ⓑ e ⊕ retomam direto (foi ele que pediu). O estado "Para seguir" só aparece depois de `onPause(false)`, de `resumeSession()`, de `onScreen` e de fechar a tela de Morte.

### 4.2 Cada tela

**Carregando (abertura).** Nome do jogo, barra, uma dica de uma linha. Sem entrada. Erro de WebGL: mensagem "Este aparelho não conseguiu abrir o 3D" e nada mais.

**Título.** Mostra: nome, a paisagem do vale ao fundo (câmera parada, laço a 30 qps), itens Continuar (só com partida; traz o resumo "Dia 3 · Vila do Entroncamento · Cap. 2"), Novo jogo, Opções, Como jogar. No canto, ⛶ (só no Console v4) e a versão. O foco nasce em Continuar, ou em Novo jogo se não há partida. ⊖ e direções nunca começam partida.

**Convite para a tela cheia.** Só existe quando `typeof window.__pulsyScreen === 'function'` e o modo atual é `'cabin'`.
- Aparece **depois** de escolher Continuar ou Novo jogo (ou do `resumeSession()` do Console) e **enquanto** o mundo carrega atrás, então não custa tempo.
- Mostra: "Água Parada tem controles próprios na tela cheia." Um botão grande de toque "⛶ Jogar em tela cheia" (200 × 56, no centro) e, embaixo, "Ⓐ Ficar na cabine". Caixa de marcar: "Não perguntar de novo".
- O botão grande chama `__pulsyScreen('full')` no `pointerup`. O layout só muda quando `onScreen('full')` chegar. Se não chegar em 1,5 s, o jogo segue na cabine e avisa "O Console não liberou a tela cheia".
- **Não dá para aceitar pelo controle:** o pedido exige um toque real na área do jogo. Por isso Ⓐ, Ⓑ e ⊕ significam "ficar na cabine" e a tela diz "toque no botão".
- **Sem irritar** (preferência `convite`): `'perguntar'` no começo. Marcar "Não perguntar de novo" ou recusar em 2 aberturas seguidas grava `'nunca'`. Quem aceitou continua vendo o convite a cada abertura (é um toque só, e o cartucho sempre abre na cabine). Nas opções dá para voltar a `'perguntar'`.
- Fora do convite, o ⛶ está sempre no HUD da cabine, no Título e na Pausa. Na tela cheia, "Sair da tela cheia" fica na Pausa e na aba Ajustes; o Voltar do Android também devolve a cabine.
- **Toda troca de tela** (`onScreen`) durante o jogo: re-mede, troca o HUD e os botões, solta as entradas e entra em "Para seguir".

**Carregando o mundo.** Barra com os pedaços em volta do jogador (25). Em retomada, mostra o resumo da partida. Sem entrada.

**Para seguir.** O mundo aparece parado e escurecido a 40%. Cabine: "Ⓐ para seguir". Tela cheia: botão "Toque para seguir" (220 × 56, centro) e os botões de jogo apagados. Navegador: "Clique ou Enter para seguir". Só Ⓐ ou ⊕ retomam. O botão que retomou não age até ser solto.

**Dificuldade.** Só depois de "Novo jogo": `leve`, `normal` (foco inicial), `dura`, com uma linha de explicação cada (`30-sistemas.md` §12.2). Ⓐ escolhe e segue; Ⓑ volta ao Título.

**Pausa.** Itens: Continuar, Opções, Como jogar, Sair da tela cheia ou ⛶ Tela cheia (conforme o modo; só toque), Dificuldade (só dá para baixar, e não tem volta: confirma), Menu (confirma; grava antes). Não há "Recomeçar": a morte já tem regra própria (`30-sistemas.md` §12.1) e "Novo jogo" fica no Título. Embaixo: resumo (dia, região, capítulo, objetivo) e a legenda dos botões do modo atual. Ao abrir, grava a partida.

**Opções.** Abas trocadas por Ⓛ/Ⓡ: Controles, Imagem, Som, Acessibilidade (lista na §9). ↑↓ escolhe a linha; ← → ou Ⓐ mudam o valor; deslizantes andam de 1 em 1. Tudo vale na hora e grava ao sair. "Restaurar padrões" confirma.

**Como jogar.** Não é tutorial obrigatório (as lições vêm como avisos no HUD, `10-historia.md`); é consulta. 5 páginas curtas, cada uma com desenho do controle certo para a fonte em uso (Console, toque, teclado): Andar e olhar · Lutar e barulho · Água, fome e chuva · Mochila e fabricar · Veículos e construção. Ⓛ/Ⓡ ou ← → trocam de página.

**Mochila.** §5.

**Baú e porta-malas.** Duas grades lado a lado: à esquerda a mochila, à direita o contêiner, cada uma com nome e ocupação. Ⓛ/Ⓡ ou ← → na borda trocam de lado. Ⓐ move 1 unidade; segurar Ⓐ move a pilha. Ⓨ: "Guardar tudo do mesmo tipo". Ⓧ: ordenar. Sem "largar" nesta tela. Toque: tocar move 1; segurar move a pilha; botões "Guardar iguais" e "Ordenar". Na cabine, cada grade tem 4 colunas × 5 linhas de 44 px (2 × 188 px, mais vão); na tela cheia, 7 × 5 de 52 px. O contêiner revistado no mundo ("Revistar") usa a mesma tela, com o botão extra Ⓨ "Pegar tudo".

**Bancada.** A aba Fabricar da mochila, sozinha na tela, com as receitas daquela bancada liberadas e a categoria no lugar das abas (Ⓛ/Ⓡ). Mostra: lista à esquerda, ingredientes (tem / precisa) à direita, botão "Fabricar". O que falta aparece com "falta 2", não só em vermelho.

**Leitura.** Bilhete ou placa em papel claro, 14 px, até 9 linhas por página na cabine. "1 / 2" no rodapé.

**Modo construção.** §1.4 e §2.3. Não para o mundo. Ⓑ sai sem perguntar (nada se perde).

**Morte.** Trava de 500 ms. A tela escurece e enche de água (`30-sistemas.md` §12.1). Mostra: dia, causa, dias vivos, o recorde, onde o jogador vai acordar e o que ficou na mochila caída, conforme a dificuldade. Itens: "Acordar" (Ⓐ ou ⊕), "Menu" (confirma). Ⓑ não faz nada. Depois de acordar, entra em "Para seguir".

**Fim de capítulo.** Trava de 500 ms. Mostra: número e título do capítulo, 2 ou 3 linhas de fechamento, bilhetes e transmissões achados no capítulo (n de m), dias de jogo, e "Ⓐ Continuar". Grava ao aparecer.

**Passo sem volta.** A escolha do final não é um menu: acontece no mundo, ao começar o último passo de um dos dois caminhos (`10-historia.md`, `c6-o3`). Esta tela é a confirmação desse passo e de qualquer outro passo sem volta da história. Mostra o que vai acontecer em uma ou duas linhas, o aviso "Não tem volta" e um item só. Trava de 500 ms. Ⓐ marca ("Aperte de novo para confirmar", 2 s), Ⓐ de novo confirma. Ⓑ cancela e devolve o jogo (cancelar não destrói nada). Ⓧ, Ⓨ, Ⓛ, Ⓡ e direções não fazem nada. No toque: "Confirmar" pede dois toques, e "Agora não" fica do outro lado da tela.

**Final.** Trava de 500 ms. Texto do final em páginas, estatísticas (dias, bilhetes, transmissões, peças construídas) e créditos. No fim: "Ⓐ Voltar ao título". A partida fica guardada como concluída; o recorde de dias vai para as preferências.

## 5. A mochila

Abre no ⊖ (ou no botão Mochila, ou Tab). O mundo para. Fecha em ⊖ ou em Ⓑ na raiz. Ao abrir, volta na aba em que foi fechada; a primeira vez, em Itens.

### 5.1 Abas

| Aba | Conteúdo | Quando existe |
|---|---|---|
| Itens | grade, detalhe, atalhos, peso, roupa | sempre |
| Fabricar | receitas de mão; atalho para o modo construção | sempre |
| Mapa | o vale, onde estou, objetivo, marcador | sempre |
| Diário | objetivo atual, bilhetes, transmissões | sempre |
| Ajustes | som, volume, sensibilidade, câmera, tela cheia, "Todas as opções", "Como jogar" | sempre (é por onde o ⊖ chega ao som e às opções) |
| Peças | catálogo de peças por categoria | só no modo construção, e é a aba que abre primeiro |

Ⓛ e Ⓡ trocam de aba nos dois sentidos e dão a volta. No toque, cada aba é um alvo. No teclado, Q e E.

### 5.2 Aba Itens na cabine (420 × 370)

Os limites vêm de `30-sistemas.md` §6: no máximo 30 pilhas e 4 atalhos. A grade de 6 × 5 mostra as 30 de uma vez, sem rolagem.

```
0         70        140       210       280       350     420
┌────────────────────────────────────────────────────────────┐ 0
│Ⓛ ▌ITENS▐  Fabricar   Mapa    Diário   Ajustes            Ⓡ │
│                                                            │ 40
│┌────┬────┬────┬────┬────┬────┐  ┌─────────────────┐        │ 46
││ ▣3 │ ▣  │ ▣12│ ▣  │ ▣2 │ ▣  │  │ Água limpa      │        │
│├────┼────┼────┼────┼────┼────┤  │ Bebida · x3     │        │
││ ▣  │[▣1]│ ▣  │ ▣5 │ ▣  │ ▣  │  │ 1,5 kg          │        │
│├────┼────┼────┼────┼────┼────┤  │                 │        │
││ ▣  │ ▣  │ ▣  │ ▣  │    │    │  │ Mata a sede.    │        │
│├────┼────┼────┼────┼────┼────┤  │ Não faz mal.    │        │
││    │    │    │    │    │    │  │                 │        │
│├────┼────┼────┼────┼────┼────┤  │ ► Usar          │        │
││    │    │    │    │    │    │  │   Pôr no atalho │        │
│└────┴────┴────┴────┴────┴────┘  │   Largar        │        │ 274
│                                 └─────────────────┘        │
│┌────┐┌────┐┌────┐┌────┐   Peso 12,4 / 30 kg                │ 282
││1 ▣ ││2 ▣ ││3   ││4 ▣ │   ▓▓▓▓▓▓▓▓░░░░░░░░░░               │
│└────┘└────┘└────┘└────┘   Vestido: mochila, botas          │ 326
│                                                            │
│ Ⓐ Ações  Ⓧ Atalho  Ⓨ Ordenar  Ⓑ Fechar  ⓁⓇ Abas            │ 364
└────────────────────────────────────────────────────────────┘ 370
```

| Parte | Caixa | Detalhe |
|---|---|---|
| Abas | 0 a 420, 4 a 40 | 5 abas de 76 px, glifos Ⓛ e Ⓡ de 20 px nas pontas; a ativa tem fundo e sublinhado |
| Grade | 6 a 280, 46 a 274 | 6 × 5 células de 44 px, vão de 2. Ícone, quantidade no canto (12 px), marca de atalho (1 a 4) e marca de vestido |
| Detalhe | 286 a 414, 46 a 274 | nome (13 px, até 2 linhas), tipo e quantidade, peso da pilha, efeito (até 3 linhas de 12 px), durabilidade em barra quando houver |
| Atalhos | 6 a 190, 282 a 326 | 4 quadros de 44 px |
| Peso | 198 a 414, 282 a 326 | número e barra; acima de 100% a barra ganha listras e o texto "Sobrepeso" |
| Legenda | 6 a 414, 344 a 364 | 12 px |

Na tela cheia (828 × 411): abas de 44 px de altura; grade 6 × 5 de 56 px (12 a 368, 56 a 352); detalhe com os botões de ação sempre visíveis, 44 px cada (380 a 620); coluna da direita (632 a 816) com os 4 atalhos em 2 × 2, os 5 lugares de roupa (mochila, tronco, cabeça, pés, capa) e o peso. "‹ Fechar" no canto.

### 5.3 Navegação e ações

| Entrada | Na grade | No menu de ações |
|---|---|---|
| ✚ ou ◎E | move o foco; passar da borda direita vai para os atalhos | ↑↓ escolhe |
| Ⓐ | abre o menu de ações do item (a primeira ação é a mais provável) | confirma |
| Ⓑ | fecha a mochila | fecha o menu |
| Ⓧ | põe no atalho ou tira dele (abre a escolha de 1 a 4; ← → escolhe, Ⓐ ou Ⓧ confirma) | nada |
| Ⓨ | ordenar: por tipo, por peso, por novidade | nada |
| ◎D | rola o texto do detalhe, se não couber | igual |
| toque | tocar foca e mostra as ações; segurar e arrastar para um atalho põe no atalho | tocar confirma |

| Ação | Vale para | O que faz | Confirmação |
|---|---|---|---|
| Usar | comida, bebida, remédio | consome 1; a mochila continua aberta e mostra o efeito ("Sede +30") | não |
| Equipar | arma, arremessável, ferramenta de mão | vai para a mão (`Armas.equipar`). Se não está em atalho, ocupa o atalho em foco ou o primeiro vazio | não |
| Vestir / Tirar | roupa e mochilas | troca com o que estava no lugar | não |
| Pôr no atalho / Tirar do atalho | arma, arremessável, consumível | escolhe o atalho 1 a 4; se estava ocupado, troca | não |
| Ler | bilhete | abre a Leitura | não |
| Largar | tudo menos itens de história | larga 1 no chão, aos pés. "Largar tudo" larga a pilha | **sim**: "Aperte de novo para largar", 2 s. Nunca em Ⓑ ou Ⓧ |
| Dividir | pilha com mais de 1, só nas telas de baú | separa metade | não |

- Item de história e chave: sem "Largar" no menu, com a etiqueta "Não se larga".
- Mochila cheia ao pegar algo no mundo: aviso "Mochila cheia" e o item fica onde está.

### 5.4 As outras abas

**Fabricar.** Lista à esquerda (6 a 206; linhas de 36 px, 6 visíveis, rola), detalhe à direita (212 a 414): ingredientes "tem / precisa", resultado e "Ⓐ Fabricar". Ⓐ fabrica 1; segurar repete a cada 400 ms. Ⓨ: filtro "só o que dá para fazer". Ⓧ: fixar a receita (os ingredientes que faltam ganham uma marca na grade e no saque). Receita que pede bancada aparece com cadeado e "Precisa de bancada". Dentro de um terreno de base, a primeira linha é "Modo construção".

**Mapa.** Quadro de 288 × 288 (6 a 294, 46 a 334) e painel à direita (300 a 414) com a região sob o cursor, a distância até o objetivo e a legenda dos ícones. ✚ ou ◎E movem o cursor e arrastam o mapa. Ⓐ põe ou tira o **marcador** (um só; aparece na bússola e no minimapa). Ⓧ centraliza em mim. Ⓨ troca o zoom (vale inteiro ou 512 m). Toque: arrastar move, pinça dá zoom, tocar põe o marcador, botões "Centralizar" e "Zoom". O que aparece como conhecido é decisão de `20-mapa.md`.

**Diário.** Três seções numa lista só, com cabeçalho: Objetivo (o atual e os concluídos do capítulo), Bilhetes (n de 30), Rádio (n de 20). Ⓐ abre o texto (na cabine, em tela de Leitura; na tela cheia, no painel da direita). Ⓨ pula de seção. Item novo tem um ponto e a palavra "novo".

**Ajustes.** Linhas: Som (liga e desliga), Volume, Sensibilidade, Câmera (1ª ou 3ª), Tela cheia ou Sair da tela cheia (só toque), Todas as opções, Como jogar. Mesma navegação da tela de Opções.

**Peças (só na construção).** Ⓨ troca a categoria (estrutura, aberturas, telhado, defesa, funcionais; a lista real é de `30-sistemas.md`). Grade igual à de Itens. Ⓐ escolhe a peça e volta para a obra. Mostra o custo e quantas dá para fazer com o que há na mochila.

### 5.5 Como ficaram o mapa e as dicas (0.12.0)
- **Mapa** (`95-mapa`): é a terceira aba do Diário, aberta também tocando na bússola. Desenho à mão do vale; só aparece o que já foi visitado, em casas de 64 m guardadas no save. Dois tamanhos, arrasta-se com o dedo ou o direcional. Mostra o jogador, o objetivo, o veículo e a cama. O `binoculo` na mochila revela três vezes mais longe. O minimapa redondo do plano não foi feito: a bússola faz esse papel e a tela fica limpa.
- **Dicas** (`96-dicas`): 16 cartões, cada um na primeira vez em que a situação acontece (andar, correr, mirar, sede, noite, base...). Nunca dois seguidos, nunca com Afogado em cima, e não voltam numa partida nova.
- **Placa de lugar:** fazenda, pesqueiro, pontes, celeiro, túnel e portão da Serra mostram o nome na chegada, como as regiões.
- **Horizonte** (`97-horizonte`): as silhuetas dos marcos aparecem na borda da névoa para dar rumo.

## 6. Câmera

| | 1ª pessoa (`1`) | 3ª pessoa (`3`) |
|---|---|---|
| Posição | olhos a 1,62 m (agachado: 1,05 m) | atrás do ombro: 3,2 m de distância, pivô a 1,55 m de altura, 0,45 m para a direita |
| Pitch | de −80° a +80° | de −50° a +65° |
| Campo de visão vertical | 62° na cabine, 55° na tela cheia (a tela larga já mostra mais para os lados). Opção de 50° a 75° | igual |
| Corpo | só braços e arma | corpo inteiro; o retículo continua no centro da tela e o tiro sai da arma na direção do ponto mirado (`Jogador.mira`) |
| Bom para | interiores, mirar, construir com precisão | andar, lutar corpo a corpo, ver quem vem por trás |

- **Alternar:** Ⓨ segurar 500 ms, botão Câmera, tecla V, ou a linha Câmera nos Ajustes. Transição de 0,25 s. A escolha fica salva (`cam`), uma para a pé e outra para veículo (`camVeiculo`).
- **Ao mirar em 3ª:** a câmera chega a 1,5 m, o deslocamento do ombro vai a 0,6 m e o campo de visão fecha para 80% (o zoom por arma é de `30-sistemas.md`). **Em 1ª:** o campo fecha para 75% e a arma sobe para o centro. Entrada e saída em 0,15 s.
- **Ombro:** a 3ª pessoa troca de ombro sozinha quando a parede está do lado da câmera. Com a mão dos botões na esquerda, o ombro padrão é o esquerdo.
- **Correndo:** campo de visão +4° (desligado com "Reduzir movimento").

**Colisão da câmera (3ª pessoa)**
1. Um raio (`Colisao.raio`) vai do pivô até a posição desejada. Se bate, a câmera fica 0,2 m antes do ponto.
2. Aproximar é imediato; afastar de volta leva 0,3 s (não treme ao passar por postes).
3. Abaixo de 0,8 m do pivô, o corpo do jogador fica invisível (só a sombra) para não tapar a tela.
4. Teto: a câmera nunca passa de 0,25 m abaixo do piso de cima (`Colisao.pisoEm`).
5. **Dentro de casa:** ao entrar numa construção fechada, a distância padrão cai para 2,0 m. Com a opção "1ª pessoa em interiores" (ligada por padrão), a câmera troca para 1ª ao passar a porta e volta para a escolhida ao sair. A troca automática não mexe na preferência salva.
6. O plano de corte próximo é 0,1 m; a câmera em 1ª fica a pelo menos 0,25 m de qualquer parede (o raio do corpo garante).

**Veículo**
- 3ª (padrão): atrás e acima. Distância 6,0 m para sedã e picape, 4,5 m para moto e bicicleta; altura 2,4 m; olha para 1,2 m acima do veículo. Segue o rumo com atraso de 0,15 s. Em ré, não vira (use "Olhar para trás").
- ◎D ou arrastar: gira até 120° para cada lado e 30° para cima; volta sozinha 1,5 s depois de soltar. `olhar-tras`: vira 180° enquanto segura.
- 1ª: olhos do motorista, com o painel na parte de baixo; yaw limitado a 100° para cada lado.
- A colisão da câmera vale igual (túnel, garagem): chega perto e sobe.
- Entrar e sair do veículo: transição de 0,3 s, sem corte.

**Construção.** Usa a câmera escolhida. Em 3ª, a distância sobe para 4,5 m e o pitch máximo para 75°, para ver a peça fantasma por cima.

## 7. Assistência de mira e conforto

**Ímã de mira** (toque e analógico; nunca com mouse). Opção: automático, desligado, leve, forte. Automático (padrão): forte na cabine; na tela cheia, forte na dificuldade `leve` e leve nas outras (`30-sistemas.md` §12.2).

| Parte | Leve | Forte | Quando |
|---|---|---|---|
| Freio: a sensibilidade cai quando o retículo passa sobre um Afogado ao alcance da arma | ×0,7 num cone de 4° | ×0,5 num cone de 6° | sempre |
| Arrasto: a mira acompanha o alvo que anda de lado | 30% da velocidade angular do alvo | 60% | só enquanto o jogador move ou olha (parado e sem tocar, nada se mexe sozinho) |
| Encaixe ao mirar: ao ligar `mirar`, a mira gira para o alvo mais perto do centro | cone de 6°, em 0,15 s | cone de 12°, em 0,15 s | alvo visível (um `Colisao.raio` livre) e a até 30 m |
| Encaixe ao atirar na cabine: ao apertar Ⓐ sem `mirar`, mesma regra do encaixe | não | cone de 8° | só no controle do Console, porque o polegar larga o ◎D para apertar Ⓐ |

- O ímã mira o tronco. Nunca atravessa parede. Não vale para arremessáveis nem para a construção. Corpo a corpo: o golpe vira até 20° para o alvo mais perto, dentro do alcance.
- Custo: no máximo 1 busca de alvo a cada 100 ms, sobre os Afogados já no cone de visão.

**Tiro automático** (opção, desligada por padrão). Com arma de fogo na mão e o retículo sobre um Afogado ao alcance por 250 ms, o jogo atira sozinho na cadência da arma. Não vale para arremessáveis, não vale agachado (quem agacha quer silêncio) e para ao abrir qualquer tela. A tela de opções avisa: "Atirar faz barulho."

**Zonas mortas**

| Entrada | Zona morta | Depois dela |
|---|---|---|
| ◎E (andar) | 0,15 radial | reescala de 0 a 1; abaixo de 0,5 é andar devagar (menos barulho de passo), acima é andar |
| ✚ como reserva | só vale com ◎E abaixo de 0,2 | sempre velocidade de andar; diagonais normalizadas |
| ◎D (olhar) | 0,12 radial | curva abaixo |
| Manche de toque | 6 px | reescala de 0 a 1 em 46 px |
| Arrasto de olhar | 2 px no começo do gesto | depois, sem zona morta |

**Curva do olhar**
- **Analógico:** `velocidade = sinal × |v|^1,8 × máximo`. Máximo na sensibilidade 5: 150°/s no yaw, 90°/s no pitch. Depois de 0,35 s com `|v|` acima de 0,9, o máximo cresce até ×1,6 em 0,3 s (virar para trás sem perder a mira fina).
- **Toque:** `giro = pixels × 0,0055 rad × ganho`, com `ganho = limitar(0,7 + velocidade do dedo / 1200 px/s, 0,7, 1,6)`. Arrasto lento é fino; arrasto rápido vira mais. Pitch = 75% do yaw. Na sensibilidade 5, a largura da tela cheia dá cerca de 260° num arrasto médio.
- **Mouse:** 0,0022 rad por unidade na sensibilidade 5, sem aceleração.
- **Escala de sensibilidade:** de 1 a 10, cada ponto multiplica por 1,2 (5 = ×1). "Sensibilidade mirando" é uma escala separada (padrão 4), multiplicada ainda pelo zoom da arma.
- Inverter Y vale para as três fontes.

**Conforto**

| Opção | Normal | Reduzido |
|---|---|---|
| Balanço do passo (1ª pessoa) | 3 cm andando, 5 cm correndo | 0 |
| Balanço da arma | sim | metade |
| Tremor de tela (dano, explosão) | até 0,3 s | 0; fica só o arco de dano |
| Campo de visão ao correr e no veículo | +4° e até +6° | 0 |
| Recuo que sobe a câmera | sim, e volta sozinho | só o desenho da arma recua |
| Clarão (tempestade, tiro no escuro) | sim | brilho limitado a 30% e subida em 150 ms |

Uma opção só, "Reduzir movimento", liga a coluna da direita inteira; "Clarões" tem chave própria.

## 8. Deck de armas nativo

Regras de `docs/05-deck-de-armas.md` e de `30-sistemas.md` §3. O deck é só mais uma fonte de entrada.

```js
getWeaponControls() → { enabled, unlocked, current }   // barato: lê 3 campos que Armas mantém prontos
selectWeapon(id)    → boolean
```

| Campo | Valor |
|---|---|
| `enabled` | `true` só com o jogo rodando no modo `ape` (inclusive mirando). `false` no título, em qualquer tela, em "Para seguir", no veículo, na construção e na morte |
| `unlocked` | os tipos de deck (`pistol`, `shotgun`, `smg`, `rifle`, `flamer`, `launcher`) das armas de fogo que estão **nos 4 atalhos**, na ordem dos atalhos, sem repetir |
| `current` | o tipo da arma na mão. Com corpo a corpo, arremessável ou consumível na mão: o tipo da última arma de fogo usada, se ainda estiver nos atalhos; senão, o primeiro de `unlocked` |

- O vetor de `unlocked` é refeito só quando os atalhos mudam, nunca na consulta.
- Correspondência de ids: a do glossário (`pistol` = pistola, revolver; `shotgun` = escopeta, arma-de-cano; `smg` = submetralhadora; `rifle` = fuzil, rifle-de-caca, besta; `flamer` = lanca-chamas; `launcher` = lanca-granadas).
- **Um caminho só:** `selectWeapon(id)`, Ⓡ, Ⓡ segurado, o toque num atalho, as teclas 1 a 4, a roda do mouse e "Equipar" na mochila chamam todos `Armas.equipar(idArma)`. É ali que moram as regras (0,5 s entre trocas; não troca durante recarga nem golpe) e é dali que sai o `false`.
- `selectWeapon(id)`: acha nos atalhos a arma daquele tipo. Havendo duas, a de maior dano (regra de `30-sistemas.md`); se ela já está na mão, a outra. Tipo fora de `unlocked`: devolve `false` sem fazer nada.
- Depois de qualquer troca, o HUD (moldura do atalho, nome e munição), o deck (`current`) e o save (`inventario.a` e a arma na mão) mostram a mesma coisa. O teste confere: equipar pelo deck e ler o atalho em foco; equipar por Ⓡ e ler `getWeaponControls().current`.
- Corpo a corpo e arremessáveis não têm ícone no deck: trocam-se por Ⓡ, pelo toque ou pela mochila. O jogo é jogável inteiro sem o deck (hoje ele nem aparece).
- Ponto a acertar com `30-sistemas.md`: lá, `unlocked` lista as armas que o jogador **carrega**. Este plano restringe aos **atalhos**, para o deck nunca oferecer um ícone que `selectWeapon` recusaria.

## 9. Acessibilidade e preferências

Tudo na chave `agua-parada.prefs.v1`, gravado ao sair das Opções ou dos Ajustes. "Novo jogo" não apaga nada daqui. Os campos em negrito são novos em relação à lista de `50-arquitetura.md` §6 (o integrador acrescenta lá).

| Aba | Opção | Campo | Valores (padrão primeiro) |
|---|---|---|---|
| Controles | Sensibilidade do olhar | `sens` | 5 (1 a 10) |
| | **Sensibilidade mirando** | `sensMira` | 4 (1 a 10) |
| | Inverter Y | `inverterY` | não, sim |
| | Mão dos botões | `mao` | direita, esquerda |
| | **Manche** | `manche` | flutuante, fixo |
| | **Tamanho dos botões de toque** | `botoesTam` | 100% (85%, 100%, 115%, 130%) |
| | **Opacidade dos botões de toque** | `botoesOp` | 60% (30% a 100%) |
| | **Segundo botão de atirar** | `atirar2` | não, sim |
| | **Mirar** | `mirarModo` | alternar, segurar |
| | **Correr** | `correrModo` | segurar, alternar |
| | **Ímã de mira** | `ima` | automático (regra da §7), desligado, leve, forte |
| | **Tiro automático** | `tiroAuto` | não, sim |
| | **Pedais no manche** | `pedaisManche` | não, sim |
| | **Virar com o manche** (sem analógico direito) | `virarManche` | automático, sim, não |
| | **Convite para a tela cheia** | `convite` | perguntar, nunca |
| Imagem | Qualidade | `qualidade` | automática, baixa, média, alta |
| | Câmera a pé | `cam` | 3, 1 |
| | **Câmera no veículo** | `camVeiculo` | 3, 1 |
| | **1ª pessoa em interiores** | `camInterior` | sim, não |
| | **Campo de visão** | `fov` | automático (62° cabine, 55° tela cheia), 50° a 75° |
| | **Mostrar minimapa** (tela cheia) | `minimapa` | sim, não |
| | **Mostrar medidor de qps** | `medidor` | não, sim |
| Som | Som | `som` | ligado, desligado |
| | Som e música | `som`+`vol`, `musica` | 8 (0 a 10) cada; som em 0 = desligado. Feitos na 0.17.0 |
| | **Efeitos, ambiente, rádio** | `volFx`, `volAmb`, `volRadio` | 8 (0 a 10) cada |
| Acessibilidade | **Tamanho do texto** | `texto` | normal (12 px no mínimo), grande (14 px no mínimo; o HUD da cabine perde o nome da arma e a 2ª linha do rádio vira página) |
| | **Legendas do rádio** | `legendas` | sim, não |
| | **Indicador visual de som** (setas na borda para grito de `sirene`, motor, trovão) | `somVisual` | não, sim |
| | **Reduzir movimento** | `menosMov` | não, sim |
| | **Clarões** | `claroes` | normais, reduzidos |
| | **Alto contraste do HUD** (fundo preto a 70% atrás de texto e barras, contorno nos Afogados ao mirar) | `contraste` | não, sim |
| | **Cores das barras** | `cores` | padrão, alternativa (azul, laranja, branco, amarelo); o ícone e a posição nunca mudam |
| | **Segurar vira tocar** (as funções de segurar passam para um segundo toque rápido) | `semSegurar` | não, sim |
| | **Tempo das confirmações** | `tempoConf` | 2 s, 4 s |
| | **Vibração** | `vibrar` | não, sim (só depois de um toque na tela, dentro de `try/catch`) |
| (fora das opções) | maior número de dias vivos | `recordeDias` | 0 |
| | aba da mochila, páginas de ajuda já vistas, recusas seguidas do convite | `abaMochila`, `ajudaVista`, `conviteNao` | |

Regras de acessibilidade que não são opção:
- Nada depende só de cor: foco com moldura, peça inválida com hachura e texto do motivo, "falta 2" nas receitas, barra crítica com número.
- Nenhuma reação obrigatória abaixo de 250 ms. Não há eventos de apertar rápido.
- Todo botão de toque tem `aria-label`; todo item de menu é um elemento com foco e rótulo.
- A dificuldade (`leve`, `normal`, `dura`) é escolhida em "Novo jogo", fica na partida e não nas preferências. Pela pausa só dá para baixar.
- Leitura de preferências: `Number.isFinite(n) ? n : padrão` e lista fechada para os textos; valor desconhecido vira o padrão.

## 10. Chaves de texto (pt-BR)

Prontas para a tabela `TXT`. `{n}`, `{m}`, `{nome}` são trocados em tempo de execução. Glifos (`{A}`, `{B}`, `{X}`, `{Y}`, `{L}`, `{R}`, `{MAIS}`, `{MENOS}`) viram o glifo do Console, o rótulo do toque ou a tecla, conforme a fonte em uso. Textos de história, nomes de itens, armas, peças e regiões ficam nas tabelas de dados, não aqui.

```js
// geral
'geral.sim': 'Sim',
'geral.nao': 'Não',
'geral.ligado': 'Ligado',
'geral.desligado': 'Desligado',
'geral.voltar': 'Voltar',
'geral.fechar': 'Fechar',
'geral.continuar': 'Continuar',
'geral.confirmar': 'Aperte de novo para confirmar',
'geral.confirmarToque': 'Toque de novo para confirmar',
'geral.novo': 'novo',
'geral.falta': 'falta {n}',
'geral.pagina': '{n} / {m}',

// carregando
'carregando.titulo': 'Carregando…',
'carregando.mundo': 'Montando o vale…',
'carregando.erro3d': 'Este aparelho não conseguiu abrir o 3D.',
'carregando.dica1': 'Agachado você faz menos barulho.',
'carregando.dica2': 'Tiro chama quem está longe.',
'carregando.dica3': 'O rádio avisa da chuva dois minutos antes.',
'carregando.dica4': 'Água suja mata a sede e cobra depois.',

// título
'titulo.nome': 'Água Parada',
'titulo.continuar': 'Continuar',
'titulo.novo': 'Novo jogo',
'titulo.novoConfirmar': 'Apagar a partida atual? Aperte de novo',
'titulo.opcoes': 'Opções',
'titulo.ajuda': 'Como jogar',
'titulo.resumo': 'Dia {n} · {regiao} · Cap. {m}',
'titulo.legenda': '{A} Escolher   {MENOS} Som',
'titulo.telaCheia': 'Tela cheia',

// dificuldade
'dificuldade.titulo': 'Dificuldade',
'dificuldade.leve': 'Leve',
'dificuldade.normal': 'Normal',
'dificuldade.dura': 'Dura',
'dificuldade.leveTexto': 'Menos Afogados, mais saque. Nada se perde na morte.',
'dificuldade.normalTexto': 'O jogo como foi pensado.',
'dificuldade.duraTexto': 'Mais Afogados, menos saque. A mochila caída some em um dia.',

// convite
'convite.titulo': 'Jogar em tela cheia?',
'convite.texto': 'Água Parada tem controles próprios na tela cheia.',
'convite.aceitar': 'Jogar em tela cheia',
'convite.toque': 'Toque no botão para aceitar',
'convite.recusar': '{A} Ficar na cabine',
'convite.naoPerguntar': 'Não perguntar de novo',
'convite.negado': 'O Console não liberou a tela cheia.',
'convite.voltar': 'O botão Voltar do aparelho traz o controle de volta.',

// para seguir
'seguir.console': '{A} para seguir',
'seguir.toque': 'Toque para seguir',
'seguir.teclado': 'Clique ou Enter para seguir',

// HUD
'hud.dia': 'D{n}',
'hud.chuvaEm': 'Chuva em {n} min',
'hud.chovendo': 'Chovendo',
'hud.abrigado': 'Abrigado',
'hud.recarregue': 'Recarregue',
'hud.semMunicao': 'Sem munição',
'hud.mochilaCheia': 'Mochila cheia',
'hud.sobrepeso': 'Sobrepeso',
'hud.segurePular': 'Segure para pular',
'hud.semFolego': 'Sem fôlego',
'hud.salvo': 'Partida salva',
'hud.radio': 'Marta:',
'hud.objetivoNovo': 'Novo objetivo',
'hud.entrou': '{regiao}',
'hud.kmh': '{n} km/h',
'hud.comb': 'Comb',
'hud.dano': 'Dano',
'hud.camera1': '1ª pessoa',
'hud.camera3': '3ª pessoa',
'hud.somLigado': 'Som ligado',
'hud.somDesligado': 'Som desligado',

// ação contextual (o glifo vai na frente)
'acao.abrir': 'Abrir',
'acao.fechar': 'Fechar',
'acao.pegar': 'Pegar',
'acao.pegarNome': 'Pegar {nome}',
'acao.revistar': 'Revistar',
'acao.entrar': 'Entrar',
'acao.sair': 'Sair',
'acao.pular': 'Pular (segure)',
'acao.portaMalas': 'Porta-malas',
'acao.ler': 'Ler',
'acao.beber': 'Beber',
'acao.encher': 'Encher',
'acao.bancada': 'Usar bancada',
'acao.dormir': 'Dormir',
'acao.construir': 'Construir',
'acao.trancado': 'Trancado',
'acao.precisaChave': 'Precisa de {nome}',

// botões de toque (rótulos de 12 px e aria-label)
'toque.atirar': 'Atirar',
'toque.atacar': 'Bater',
'toque.usar': 'Usar',
'toque.arremessar': 'Lançar',
'toque.cancelar': 'Cancelar',
'toque.mirar': 'Mirar',
'toque.recarregar': 'Recarregar',
'toque.agachar': 'Agachar',
'toque.pular': 'Pular',
'toque.camera': 'Câmera',
'toque.mochila': 'Mochila',
'toque.pausa': 'Pausa',
'toque.acelerar': 'Acelerar',
'toque.frear': 'Frear',
'toque.buzina': 'Buzina',
'toque.tras': 'Olhar para trás',
'toque.farol': 'Farol',
'toque.forte': 'Forte',
'toque.consertar': 'Consertar',
'toque.colocar': 'Colocar',
'toque.desmontar': 'Desmontar',
'toque.girar': 'Girar',
'toque.ferramenta': 'Ferramenta',
'toque.sairObra': 'Sair da obra',

// pausa
'pausa.titulo': 'Pausa',
'pausa.continuar': 'Continuar',
'pausa.opcoes': 'Opções',
'pausa.ajuda': 'Como jogar',
'pausa.telaCheia': 'Tela cheia',
'pausa.sairTelaCheia': 'Sair da tela cheia',
'pausa.dificuldade': 'Dificuldade: {nome}',
'pausa.dificuldadeConfirmar': 'Baixar não tem volta. Aperte de novo',
'pausa.menu': 'Menu',
'pausa.resumo': 'Dia {n} · {regiao} · Cap. {m}',
'pausa.objetivo': 'Objetivo: {texto}',
'pausa.legendaApe': '{A} Atirar  {B} Agachar, correr  {X} Usar, recarregar  {Y} Pular, câmera  {L} Mirar  {R} Trocar  {MENOS} Mochila',
'pausa.legendaVeiculo': '{A} Acelerar  {B} Frear  {X} Sair  {Y} Buzina, câmera  {L} Olhar para trás  {R} Farol  {MENOS} Mochila',
'pausa.legendaObra': '{A} Colocar  {B} Sair  {X} Girar  {Y} Ferramenta  {L}{R} Peça  {MENOS} Peças',
'pausa.legendaMenu': '{A} Escolher  {B} Voltar  {MENOS} Som',

// opções
'opcoes.titulo': 'Opções',
'opcoes.abaControles': 'Controles',
'opcoes.abaImagem': 'Imagem',
'opcoes.abaSom': 'Som',
'opcoes.abaAcesso': 'Acessibilidade',
'opcoes.sens': 'Sensibilidade do olhar',
'opcoes.sensMira': 'Sensibilidade mirando',
'opcoes.teste': 'Arraste aqui para testar',
'opcoes.inverterY': 'Inverter Y',
'opcoes.mao': 'Mão dos botões',
'opcoes.maoDireita': 'Direita',
'opcoes.maoEsquerda': 'Esquerda',
'opcoes.manche': 'Manche',
'opcoes.mancheFlutuante': 'Flutuante',
'opcoes.mancheFixo': 'Fixo',
'opcoes.botoesTam': 'Tamanho dos botões',
'opcoes.botoesOp': 'Opacidade dos botões',
'opcoes.atirar2': 'Segundo botão de atirar',
'opcoes.mirarModo': 'Mirar',
'opcoes.correrModo': 'Correr',
'opcoes.alternar': 'Alternar',
'opcoes.segurar': 'Segurar',
'opcoes.ima': 'Ímã de mira',
'opcoes.imaAuto': 'Automático',
'opcoes.imaLeve': 'Leve',
'opcoes.imaForte': 'Forte',
'opcoes.tiroAuto': 'Tiro automático',
'opcoes.tiroAutoAviso': 'Atirar faz barulho.',
'opcoes.pedaisManche': 'Pedais no manche',
'opcoes.virarManche': 'Virar com o manche',
'opcoes.convite': 'Convite para a tela cheia',
'opcoes.convitePerguntar': 'Perguntar',
'opcoes.conviteNunca': 'Nunca',
'opcoes.qualidade': 'Qualidade',
'opcoes.qualAuto': 'Automática',
'opcoes.qualBaixa': 'Baixa',
'opcoes.qualMedia': 'Média',
'opcoes.qualAlta': 'Alta',
'opcoes.cam': 'Câmera a pé',
'opcoes.camVeiculo': 'Câmera no veículo',
'opcoes.camInterior': '1ª pessoa em interiores',
'opcoes.fov': 'Campo de visão',
'opcoes.minimapa': 'Minimapa',
'opcoes.medidor': 'Medidor de qps',
'opcoes.som': 'Som',
'opcoes.vol': 'Volume geral',
'opcoes.volFx': 'Efeitos',
'opcoes.volAmb': 'Ambiente',
'opcoes.volRadio': 'Rádio',
'opcoes.texto': 'Tamanho do texto',
'opcoes.textoNormal': 'Normal',
'opcoes.textoGrande': 'Grande',
'opcoes.legendas': 'Legendas do rádio',
'opcoes.somVisual': 'Indicador visual de som',
'opcoes.menosMov': 'Reduzir movimento',
'opcoes.claroes': 'Clarões',
'opcoes.claroesReduzidos': 'Reduzidos',
'opcoes.contraste': 'Alto contraste',
'opcoes.cores': 'Cores das barras',
'opcoes.semSegurar': 'Segurar vira tocar',
'opcoes.tempoConf': 'Tempo das confirmações',
'opcoes.vibrar': 'Vibração',
'opcoes.padroes': 'Restaurar padrões',
'opcoes.legenda': '{A} Mudar  {B} Voltar  {L}{R} Abas',

// como jogar
'ajuda.titulo': 'Como jogar',
'ajuda.p1': 'Andar e olhar',
'ajuda.p2': 'Lutar e barulho',
'ajuda.p3': 'Água, fome e chuva',
'ajuda.p4': 'Mochila e fabricar',
'ajuda.p5': 'Veículos e construção',
'ajuda.p1Texto': 'Um polegar anda, o outro olha. Empurre o manche até o fim para correr.',
'ajuda.p2Texto': 'Todo barulho chama os Afogados. Agachar e bater é lento e seguro. Atirar é rápido e caro.',
'ajuda.p3Texto': 'Beba água limpa. Coma. Na chuva, procure um teto.',
'ajuda.p4Texto': 'Ponha armas e remédios nos 4 atalhos. Fabrique o que falta com o que achar.',
'ajuda.p5Texto': 'Motor faz barulho e gasta gasolina. Nos terrenos de base você constrói com as mesmas peças das casas.',
'ajuda.legenda': '{L}{R} Página  {B} Voltar',

// mochila
'mochila.abaItens': 'Itens',
'mochila.abaFabricar': 'Fabricar',
'mochila.abaMapa': 'Mapa',
'mochila.abaDiario': 'Diário',
'mochila.abaAjustes': 'Ajustes',
'mochila.abaPecas': 'Peças',
'mochila.vazia': 'Mochila vazia',
'mochila.peso': 'Peso {n} / {m} kg',
'mochila.vestido': 'Vestido: {lista}',
'mochila.usar': 'Usar',
'mochila.equipar': 'Equipar',
'mochila.vestir': 'Vestir',
'mochila.tirar': 'Tirar',
'mochila.atalhoPor': 'Pôr no atalho',
'mochila.atalhoTirar': 'Tirar do atalho',
'mochila.atalhoEscolha': 'Qual atalho? 1 a 4',
'mochila.ler': 'Ler',
'mochila.largar': 'Largar',
'mochila.largarTudo': 'Largar tudo',
'mochila.largarConfirmar': 'Aperte de novo para largar',
'mochila.naoLarga': 'Não se larga',
'mochila.ordemTipo': 'Ordem: tipo',
'mochila.ordemPeso': 'Ordem: peso',
'mochila.ordemNovo': 'Ordem: novidade',
'mochila.legenda': '{A} Ações  {X} Atalho  {Y} Ordenar  {B} Fechar  {L}{R} Abas',

// fabricar e bancada
'fabricar.fabricar': 'Fabricar',
'fabricar.temPrecisa': '{n} / {m}',
'fabricar.precisaBancada': 'Precisa de bancada',
'fabricar.filtroTudo': 'Mostrando: tudo',
'fabricar.filtroDa': 'Mostrando: o que dá para fazer',
'fabricar.fixar': 'Fixar receita',
'fabricar.feito': 'Feito: {nome}',
'fabricar.semEspaco': 'Sem espaço na mochila',
'fabricar.construcao': 'Modo construção',
'fabricar.precisaMartelo': 'Precisa de martelo',
'fabricar.legenda': '{A} Fabricar  {X} Fixar  {Y} Filtro  {B} Fechar',

// mapa
'mapa.voce': 'Você',
'mapa.objetivo': 'Objetivo',
'mapa.base': 'Base',
'mapa.veiculo': 'Veículo',
'mapa.marcador': 'Marcador',
'mapa.distancia': '{n} m',
'mapa.centralizar': 'Centralizar',
'mapa.zoom': 'Zoom',
'mapa.legenda': '{A} Marcador  {X} Centralizar  {Y} Zoom  {B} Fechar',

// diário
'diario.objetivo': 'Objetivo',
'diario.bilhetes': 'Bilhetes {n} / {m}',
'diario.radio': 'Rádio {n} / {m}',
'diario.vazio': 'Nada anotado ainda.',
'diario.legenda': '{A} Ler  {Y} Seção  {B} Fechar',

// baú, porta-malas, revistar
'bau.mochila': 'Mochila',
'bau.bau': 'Baú',
'bau.portaMalas': 'Porta-malas',
'bau.ocupacao': '{n} / {m}',
'bau.cheio': 'Está cheio',
'bau.guardarIguais': 'Guardar iguais',
'bau.pegarTudo': 'Pegar tudo',
'bau.dividir': 'Dividir',
'bau.legenda': '{A} Mover  {Y} Guardar iguais  {X} Ordenar  {L}{R} Lado  {B} Fechar',

// construção
'obra.faixa': 'Obra · {nome} · {n} / {m} peças',
'obra.custo': 'Precisa: {lista}',
'obra.naoCabe': 'Não cabe aqui',
'obra.semApoio': 'Precisa de apoio',
'obra.foraDoTerreno': 'Fora do terreno',
'obra.limite': 'Limite de peças do terreno',
'obra.faltaMaterial': 'Falta material',
'obra.desmontarConfirmar': 'Aperte de novo para desmontar',
'obra.ferramentaColocar': 'Ferramenta: colocar',
'obra.ferramentaConsertar': 'Ferramenta: consertar',
'obra.ferramentaDesmontar': 'Ferramenta: desmontar',

// morte
'morte.titulo': 'Você não resistiu',
'morte.dias': 'Dias vivos: {n}',
'morte.recorde': 'Recorde: {n} dias',
'morte.causa': 'Causa: {texto}',
'morte.acorda': 'Você acorda em: {lugar}',
'morte.perdeu': 'Sua mochila ficou onde você caiu. Ela dura {n} dias.',
'morte.nadaPerdido': 'Nada se perdeu.',
'morte.continuar': 'Acordar',
'morte.menu': 'Menu',

// fim de capítulo, escolha e final
'capitulo.fim': 'Fim do capítulo {n}',
'capitulo.achados': 'Bilhetes {n} / {m} · Rádio {a} / {b}',
'capitulo.dias': 'Dia {n}',
'capitulo.continuar': '{A} Continuar',
'semVolta.titulo': 'Não tem volta',
'semVolta.fazer': 'Fazer isso',
'semVolta.confirmar': 'Aperte de novo para confirmar',
'semVolta.agoraNao': 'Agora não',
'semVolta.legenda': '{A} Confirmar (duas vezes)  {B} Agora não',
'final.estatisticas': 'Dias: {n} · Bilhetes: {a} / {b} · Peças construídas: {m}',
'final.creditos': 'Créditos',
'final.pular': 'Segure {A} para pular',
'final.voltar': '{A} Voltar ao título',
```

## 11. Pontos a acertar com os outros documentos

| Assunto | Com quem | O que este plano assumiu |
|---|---|---|
| Ações novas (§0) e campos novos de preferências (§9) | `50-arquitetura.md` | o integrador acrescenta à §5 e à §6 de lá |
| `unlocked` do deck | `30-sistemas.md` §3 | só as armas dos atalhos |
| Mundo parado com a mochila aberta | `30-sistemas.md` | para; fabricar e dormir podem cobrar tempo de jogo |
| Farol e lanterna | `30-sistemas.md` §8 | o farol é manual, em Ⓡ; a lanterna é item de atalho, ligada e desligada por `atirar` |
| Pular do veículo acima de 2 m/s | `30-sistemas.md` §8 | exige segurar 600 ms; um toque nunca pula |
| Desmontar peças do mapa | `30-sistemas.md` §9.3 | Ⓐ segurado com a ferramenta na mão, nunca o Ⓧ contextual |
| Sem "Recomeçar" na pausa | `30-sistemas.md` §12.1 | a morte devolve o jogador à cama ou ao ponto de retorno; carregar save antigo anularia a mochila caída |
| Frases do fim de capítulo e dos finais; texto de cada passo sem volta | `10-historia.md` | este plano só define a tela e a confirmação (500 ms, Ⓐ duas vezes, Ⓑ cancela) |
| O que o mapa mostra como conhecido | `20-mapa.md` | o mapa da mochila desenha o que vier de lá |
