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

**2. Prova visual na Vila: pronta.** Oito materiais de 1024 × 1024 uma pasta `ativos/mat-*` cada: reboco, tijolo, cimento, madeira, telha, terra, mato e asfalto.

| Peça | Onde | O que saber |
|---|---|---|
| Como nascem | `fonte/texturas/gerar.py` | Sem foto: cada um parte de uma altura em metros, e dela saem o relevo e a sombra das covas. `--ver <pasta>` grava PNG para conferir |
| Os arquivos `.tex` | `cor.tex` (ETC2 com alfa = altura) e, no que fica em pé, `relevo.tex` (EAC de dois canais = inclinação) | Um material por arquivo, com mipmaps prontos; viram camadas na carga. 17 MB na placa, 15,5 MB de download. Material novo ou mexido não faz baixar os outros |
| O que é deitado | terra, mato e asfalto: só `cor.tex` | A luz do relevo já vai pintada (`ensolarar`), com o sol de `Palco.direcaoSol`. Mudou o sol, gere de novo |
| Quem lê | `Materiais`, no fim de `31-texturas-da-rua.js` | Lê antes do título. Sem o arquivo ou se a leitura falhar, fica o desenho por código. Placa sem ETC2 (computador) descomprime por conta |
| Quem usa | `32` (parede, madeira, telha, cimento), `42` (chão), `44` (estrada) | A cor é relativa: cinza 0,5 = a cor que a malha já tem. Só o tijolo tem cor própria |
| Fora do HTML | `.so-no-pacote` em cada `mat-*` | O `montar.mjs` pula a pasta: o `cartucho.html` continua com 3 MB |
| Teste | `testes/testar-materiais.mjs` | Ligado, arquivo que falha, placa sem ETC2 e placa que cai e volta |

**Medido no S10+ (0.26.0, [issue 1](https://github.com/developgcdslta-ui/Dev.ser.IA/issues/1#issuecomment-8293182918)):** a pé, 60 quadros nas três qualidades. De carro na tempestade, com a placa quente (377 MHz), 53 em vez de 60: o chão lia mato e terra, cor e relevo. Ler só de perto não ajudou.

**Depois do corte (0.26.1), na placa simulada, em ms por quadro, média de duas rodadas:**

| Lugar | 0.26.0 sem texturas | 0.26.0 com | 0.26.1 com |
|---|---|---|---|
| Parede descascada | 131 | 146 | 138 |
| Mato, olhando para o chão | 189 | 192 | 165 |
| Rua da Vila | 129 | 143 | 131 |
| Ao lado do comboio, tempestade | 119 | 121 | 109 |
| Açude | 200 | 180 | 159 |
| Açude na tempestade | 207 | 201 | 158 |
| Represa | 163 | 163 | 118 |
| Beira do rio | 188 | 196 | 153 |

**3. Cidades (0.27.0): prontas.** Santa Aurora e o Distrito Industrial com os mesmos oito materiais: nada a mais para baixar. A parede descascada, que eram três leituras por ponto, virou uma (`Materiais`, `mancha`). Na mesma placa simulada, média de duas rodadas, 0.26.1 e 0.27.0:

| Lugar | 0.26.1 | 0.27.0 |
|---|---|---|
| Prédios fechados | 212 | 182 |
| Praça | 110 | 114 |
| Calçada, olhando para baixo | 149 | 164 |
| Centro na tempestade, 3ª pessoa | 153 | 155 |
| Distrito Industrial | 188 | 181 |

**4. Serra e represa (0.28.0): prontas.** O nono material, `mat-rocha` (ladrilho de 4 m, com relevo), vai nos rochedos, nas pedras soltas, no morro e na parede da mina. O concreto que já existia vai na barragem, no túnel, na mina e no muro da Serra; capim, terra e palha vão no barranco e no quiosque. São 20 MB na placa (eram 17,3) e mais 2,5 MB de download, uma vez só (19 MB no total, 23,2 MB no aparelho).

Lição: `textureGrad` no chão inteiro custou uns 50% a mais na placa simulada, até onde não havia pedra. A coordenada de cada caso é calculada antes do `if`, e cada ramo faz uma leitura simples. Mesma placa, média de duas rodadas, 0.27.0 e 0.28.0 (a margem entre rodadas chega a 20%):

| Lugar | 0.27.0 | 0.28.0 |
|---|---|---|
| Encosta de pedra | 131 | 120 |
| Rochedo de perto | 160 | 143 |
| Matacão e barragem ao longe | 135 | 130 |
| Boca do túnel | 140 | 145 |
| Pé da barragem | 120 | 118 |
| Muro da Serra | 106 | 108 |
| Represa | 105 | 100 |
| Encosta na tempestade, 3ª pessoa | 110 | 122 |
| Ao lado do comboio, tempestade (três rodadas) | 93 | 94 |

O dono do projeto pediu para seguir sem medir a 0.26.1 e a 0.27.0. **Falta confirmar as três no S10+**, com a placa quente.

O material das paredes é um só no mapa inteiro, então casas com aquele reboco, o chão e a estrada já mudaram em toda parte. **Ainda com o desenho antigo:** lona do acampamento, chapa e ferrugem, piso e móveis de dentro, tronco e folha, veículos, armas e gente.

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
