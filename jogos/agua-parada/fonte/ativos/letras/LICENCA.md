# Letras dos papéis

Cada `.bin` é um woff2 cortado: só os caracteres de português, espanhol e inglês, sem instruções de grade. O nome de família
no jogo é outro ("AP Mao", "AP Forma", "AP Maquina"). Quem carrega é `src/75-leitura.js`.

| Arquivo | Letra | Origem e licença |
|---|---|---|
| `mao.bin` | Caveat 600 | Copyright 2014 The Caveat Project Authors. SIL Open Font License 1.1 (scripts.sil.org/OFL) |
| `crianca.bin` | Patrick Hand 400 | Copyright 2010-2012 Patrick Wagesreiter. SIL Open Font License 1.1 (scripts.sil.org/OFL) |
| `maquina.bin` | Special Elite 400 | Copyright Astigmatic. Apache License 2.0 (apache.org/licenses/LICENSE-2.0) |

Corte feito com `fontTools.subset` a partir dos pacotes fontsource 5.3.1; a Special Elite passou de 2048 para 1000 unidades por eme.
