# Água Parada · Mudança para o cartucho em pacote

**Decisão do dono do projeto (01/01/2027): o Água Parada vai ser o primeiro jogo no formato em pacote.** O teto de 6 MB deixa de mandar no jogo, e o espaço vai para gráfico, detalhe e som. Regras do formato: [`docs/09-cartucho-em-pacote.md`](../../../docs/09-cartucho-em-pacote.md).

## O que já está pronto
| Peça | Onde |
|---|---|
| Montador do pacote | `modelo-3d/ferramentas/montar-pacote.mjs` |
| Leitura de ativos do pacote, com a mesma interface `Ativos` | `modelo-3d/pacote/05-ativos.js` |
| Conferir e jogar no navegador | `ferramentas/pacote.mjs` |
| Os seus testes no formato novo | opção `--pacote <pasta>` em `fonte/testes/comum.mjs` |

**Nenhuma linha de `fonte/src` precisou mudar.** O montador troca só o `05-ativos.js`. Há um caso especial: `44-estradas.js` lê `dados/mapa.json` na hora, direto da etiqueta `script[data-ativo]`. O montador percebe isso e manda o mapa junto do motor. Sem esse cuidado o jogo abria sem estradas nem casas, e só um aviso no console denunciava. Ativo novo se lê por `Ativos`, esperando a promessa. Com a versão 0.25.0, o download cai de 3,1 MB (HTML) para 1,1 MB (pacote).

```bash
cd modelo-3d && npm install
node ferramentas/montar-pacote.mjs --minificar --projeto ../jogos/agua-parada/fonte --saida ../jogos/agua-parada/pacote
node ../ferramentas/pacote.mjs conferir ../jogos/agua-parada/pacote
node ../jogos/agua-parada/fonte/testes/testar.mjs --pacote ../jogos/agua-parada/pacote
node ../ferramentas/pacote.mjs servir ../jogos/agua-parada/pacote
```
A pasta `pacote/` é gerada e fica fora do git.

**Conferido em 01/01/2027, com a 0.25.0:** `testar.mjs` deu o mesmo resultado nos dois formatos, 109 de 110. A única falha, "W anda (teclado)", aparece igual no HTML, no computador onde foi medido (sem placa de vídeo no teste e com o processador cheio). Faltam comparar os outros testes: esse é o seu primeiro passo.

## Ordem sugerida
1. **Paridade (feita).** O pacote passa em todos os testes que o HTML passa, sem mudar nada no jogo. É a base para comparar depois.
2. **Uma prova visual pequena (feita; falta o aparelho).** Um lugar só (sugestão: um trecho da Vila) com textura de verdade no chão, no reboco e na madeira. Fotos de antes e depois nos mesmos pontos, custo em chamadas, triângulos e memória, e medição no S10+. Só depois espalhe.
3. **Por lugar do mapa.** Uma pasta de ativos por região (`vila/`, `cidade/`, `serra/`, `represa/`) e `comum/` para o que aparece em toda parte. Cada pasta é uma parte do download: mexer na Serra não faz ninguém baixar a cidade de novo.

## Feito até aqui (0.26.0)
**1. Paridade: pronta.** As 70 partes da bateria, com a 0.25.0, deram o mesmo nos dois formatos. A única falha era corrida do próprio teste (o toque apressado no cartão do fim de capítulo), igual no HTML, e foi consertada.

**2. Prova visual na Vila: pronta, à espera do dono do projeto.** Oito materiais de 1024 × 1024 em `ativos/comum/`: reboco, tijolo, cimento, madeira, telha, terra, mato e asfalto.

| Peça | Onde | O que saber |
|---|---|---|
| Como nascem | `fonte/texturas/gerar.py` | Sem foto: cada um parte de uma altura em metros, e dela saem o relevo e a sombra das covas. `--ver <pasta>` grava PNG para conferir |
| O arquivo `.tex` | `cor.tex` (ETC2 com alfa = altura) e `relevo.tex` (EAC de dois canais = inclinação) | Uma textura em camadas cada, com mipmaps prontos. 21 MB na placa, 19 MB de download |
| Quem lê | `Materiais`, no fim de `31-texturas-da-rua.js` | Lê antes do título. Sem o arquivo ou se a leitura falhar, fica o desenho por código. Placa sem ETC2 (computador) descomprime por conta |
| Quem usa | `32` (parede, madeira, telha, cimento), `42` (chão), `44` (estrada) | A cor é relativa: cinza 0,5 = a cor que a malha já tem. Só o tijolo tem cor própria |
| Fora do HTML | `ativos/comum/.so-no-pacote` | O `montar.mjs` pula a pasta: o `cartucho.html` continua com 3 MB |
| Teste | `testes/testar-materiais.mjs` | Ligado, arquivo que falha, placa sem ETC2 e placa que cai e volta |

Custo no PC (placa simulada, na alta, com e sem as texturas): média de três medidas com a máquina livre: parede e rua cerca de 14% a mais, chão 4%, dentro de casa 6%. Chamadas e triângulos não mudam. **Falta medir no S10+**: o dono do projeto pediu essa medida antes de espalhar; a receita pelo Chrome do aparelho, com e sem as texturas, está [na issue 1](https://github.com/developgcdslta-ui/Dev.ser.IA/issues/1#issuecomment-8290338921). Duas coisas fizeram a diferença: ler uma cor e um relevo por ponto (decidir a camada antes, e não ler dentro de cada ramo) e filtro de ângulo 2 na cor e nenhum no relevo; com 4 nos dois, a parede custava quase o triplo.

O material das paredes é um só no mapa inteiro, então casas com aquele reboco, o chão e a estrada já mudaram em toda parte. **Ainda com o desenho antigo:** fachadas da cidade (`76`), pisos da cidade (`31`, `TexturasDaRua`), concreto da represa e do túnel, lona do acampamento, pedra da serra, veículos, armas e gente.

## Onde o espaço rende mais
| Prioridade | O quê | Por quê |
|---|---|---|
| 1 | Texturas com relevo: asfalto, terra, reboco, tijolo, telha, madeira, mato | É o que mais separa o jogo de hoje de um jogo "de verdade", e não custa triângulo |
| 2 | O que fica perto da câmera: armas e mãos, painel e volante, rosto e roupa dos Afogados | O jogador olha para isso o tempo todo. Modelo do Blender em `.glb` |
| 3 | Sons gravados: ambiente, chuva, motor, vozes do rádio | O que é difícil de sintetizar. O sintetizado continua para efeitos curtos |
| 4 | Construções e veículos marcantes de cada capítulo | Poucos modelos únicos, nos lugares da história |

O que já é bom por código (relevo do mundo, vegetação, água, clima) fica como está. O alvo de [`45-direcao-visual.md`](45-direcao-visual.md) continua valendo: a textura entra na mesma paleta, sem virar fotografia colada.

## Orçamento de partida
Estimativas, até a medição no aparelho.

| | Teto |
|---|---|
| Download | 30 a 60 MB no total; o Console recusa acima de 120 MB |
| Texturas na placa de vídeo, ao mesmo tempo | 128 MB |
| Quadros | 60 por segundo no S10+, como hoje |
| Carga da porta | não piorar os tempos medidos; o resto entra pela fila, aos poucos |

- Textura comum (WebP ou PNG) de 1024 × 1024 ocupa 5,3 MB na placa; em ETC2, 0,7 MB. Até umas 12 texturas comuns tudo bem; acima disso, ETC2 com mipmaps prontos no arquivo (`THREE.CompressedTexture` e `RGB_ETC2_Format`, que precisam entrar em `three/nomes.mjs`).
- Numa prova separada no S10+, 6 texturas ETC2 de 2048, relevo, sombra fixa e 411 mil triângulos rodaram a 59,8 quadros por segundo. Era uma cena simples, sem jogo por cima: serve de referência, não de promessa.
- Ao sair de uma região, `dispose()` nas texturas e `Ativos.descartar(nome)`.

## Cuidados
- **Não mude as chaves do save** (`agua-parada.*`). A origem é a mesma nos dois formatos, e o progresso continua.
- **Todo ativo novo tem reserva por código.** `if (Ativos.lista().indexOf('vila/asfalto.webp') < 0)`, usa o desenho atual. Assim o `cartucho.html` continua montando e serve para medir enquanto o pacote não chega ao app instalado no S10+.
- Arte e som próprios ou de licença livre, com a origem anotada em `fonte/ativos/<pasta>/LICENCA.md`.
- A palavra proibida `fetch` continua fora de `fonte/src`: leia sempre por `Ativos`.

## O que ainda não está pronto
- O app com suporte a pacote e o servidor da Loja **não foram publicados**. O Console já abre pacotes na versão de desenvolvimento, e um cartucho passou de HTML para pacote levando o save.
- A medição do pacote no S10+ depende de instalar essa versão no aparelho. Até lá, meça o `cartucho.html` como hoje e o pacote no Chrome.
- Publicar na Loja continua sendo decisão do dono do projeto.
