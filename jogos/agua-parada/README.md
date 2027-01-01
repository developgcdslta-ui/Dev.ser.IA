# Água Parada

Mundo aberto de sobrevivência em 1ª e 3ª pessoa para o Console Pulsy. A história está completa (6 capítulos, dois finais). **Em ajuste e medição no aparelho.**

- O plano completo está em [`plano/`](plano/). Comece por [`plano/00-plano-mestre.md`](plano/00-plano-mestre.md).
- O código fica em [`fonte/`](fonte/) e é montado em `cartucho.html` pelo kit [`modelo-3d/`](../../modelo-3d/). Nunca edite o `cartucho.html` à mão.

## Montar, validar e testar
```bash
cd modelo-3d
npm install
npm run montar -- --projeto ../jogos/agua-parada/fonte --saida ../jogos/agua-parada/cartucho.html
node ../ferramentas/validar-cartucho.mjs ../jogos/agua-parada/cartucho.html
node ../jogos/agua-parada/fonte/testes/testar.mjs      # e testar-hud, -combate, -afogados, -mundo, -ambiente, -animacao, -som, -saque, -jogada, -clima, -bichos, -veiculos, -historia, -cidade, -serra, -revisao e outros; os longos aceitam --parte N
node ../jogos/agua-parada/fonte/testes/fotos.mjs --capturas <pasta>
```
O teste precisa do Google Chrome ou do Edge (`CHROME=/caminho/do/chrome` se ele não achar sozinho).

## Formato em pacote (em andamento)
O jogo está mudando para o cartucho em pacote, sem o teto de 6 MB: [`plano/80-formato-pacote.md`](plano/80-formato-pacote.md) tem os comandos e a ordem do trabalho. O `cartucho.html` continua valendo até o formato ser liberado na Loja.

Para ver no computador, com as texturas novas (de `modelo-3d/`):
```bash
node ferramentas/montar-pacote.mjs --minificar --projeto ../jogos/agua-parada/fonte --saida ../jogos/agua-parada/pacote
node ../ferramentas/pacote.mjs servir ../jogos/agua-parada/pacote
```

## Jogar no computador
Abra `ferramentas/simulador.html` no navegador e carregue `jogos/agua-parada/cartucho.html`. O jogo é só em tela cheia, com os próprios botões: toque em "Toque para jogar".

## Quem vai mexer no código
Leia [`plano/50-arquitetura.md`](plano/50-arquitetura.md) (módulos, donos de arquivo, contratos) e [`plano/60-roteiro-de-construcao.md`](plano/60-roteiro-de-construcao.md) (a próxima onda de tarefas e o critério de pronto).
