# Água Parada · Revisão do jogo inteiro (0.12.0)

Feita em 24 e 25/12/2026. A nota de **antes** é de cinco revisões independentes sobre a 0.11.0. A de **depois** foi dada por quem fez as correções, olhando as mesmas perguntas, e por isso vale menos: a prova que falta é jogar no aparelho.

| Área | Antes | Depois | O que pesava | O que mudou |
|---|---|---|---|---|
| Controle e câmera | 7,5 | 8 | De costas se andava tão rápido quanto de frente; a câmera tapava a briga | De costas e de lado mais devagar; a câmera chega e abre na luta corpo a corpo |
| Combate | 5,5 | 7 | Martelar um botão vencia tudo; porta fechada era invencível | Atordoa só no primeiro golpe, empurrão com fôlego, porta que se arromba, armas com número de alvos |
| Base | 5 | 6,5 | A casinha caía em 71 s e não havia prêmio | Madeira 60% mais forte, espólio depois do ataque, catálogo legível |
| Fabricação e mochila | 5,5 | 7 | Itens sem uso | Silenciador, gazua e binóculo servem para algo; adubo e munição se acham |
| Veículos | 6,5 | 6,5 | Combustível e porta-malas | Só a moto na boca do túnel e o aviso da bomba |
| Mapa e caminho | 5 | 7 | Dois lugares do mapa não existiam; estrada vazia | Fazenda, pesqueiro, Ponte Caída, 25 paradas, quintais, silhuetas no horizonte |
| Ensino | 4 | 7 | Ninguém explicava nada | 16 dicas de primeira vez, uma por situação |
| Telas e textos | 6,5 | 7,5 | Sem mapa; português misturado com inglês e espanhol | Mapa desenhado no Diário, placa de lugar, faixa atrás do objetivo, aviso de aparelho em pé, só português |
| Paisagem | 7 | 7,5 | Rocha esticada, capim flutuando | Corrigidos |
| Construções por fora | 5 | 7 | Casas lisas | Rachadura, tijolo à mostra, veneziana, mancha de umidade |
| Construções por dentro | 4 | 6 | Parede de cor chapada | Textura, objetos de parede. Na 0.19.0: móveis com material próprio (madeira, pano, esmalte), cortina, tapete, lâmpada e azulejo; o chão não fura mais o piso. Ainda falta a luz das paredes ao lado das janelas |
| Personagem e Afogados | 6 | 6,5 | Pescoço comprido, papo da Sirene de outra cor | Corrigidos. O rosto segue simples |
| Armas e animação | 6,5 | 6,5 | — | Quase nada: fica para a próxima |
| História (ordem dos passos) | 3,5 | 8 | Dava para pular capítulos a pé | Rio com correnteza, cerca na crista, objetivos presos ao capítulo |
| Ritmo | 5,5 | 7 | Mundo vazio de dia, túnel e sirene injustos, nada depois do fim | Encontros à frente do jogador, pontos de retorno, trégua ao acordar, "O que faltou" depois do final |
| Saves e memória | 8 | 8 | Já era bom | Sirene e cartão de capítulo entram no save |
| **O jogo inteiro** (média) | **5,7** | **7,1** | | |

## O que continua fraco
- ~~Rosto do personagem e detalhe das armas vistos de perto.~~ Feito na 0.13.0 (abaixo).
- ~~Carros parados lisos.~~ Feito na 0.14.0 (abaixo). O paiol da mina.
- Dirigir ainda é só transporte: não há mangueira nem porta-malas.
- Nenhuma pessoa ouviu os sons com atenção. (A 0.17.0 refez boa parte deles, medindo; ouvir continua faltando.)
- Nada desde a 0.6.0 foi medido no aparelho. O pátio da fazenda na qualidade baixa passa em 2 do teto de 36 chamadas.
- A abertura não mudou: com o processador 2 vezes mais lento e lado a lado, a 0.11.0 levou 22,1 e 19,1 s, e a 0.12.0, 19,6 e 20,6 s.

## Depois da revisão: armas e rostos (0.13.0)

| Área | Na 0.12.0 | Na 0.13.0 | O que mudou |
|---|---|---|---|
| Personagem e Afogados | 6,5 | 7,5 | Rosto esculpido (nariz, órbita, maçã, lábio, queixo), 5 rostos de Afogado em vez de 3, boca que abre no bote e no gemido, jogador que pisca, cabelo em mechas |
| Armas e animação | 6,5 | 7,5 | Cada face sabe de que é feita: aço escovado e gasto nas quinas, veio da madeira, couro, pele com unhas, manga com barro. Porta-cartuchos na escopeta |

As notas são de quem fez, como as de "depois" lá em cima. Falta: silhueta da cabeça ainda facetada, as mesmas animações da arma, e medir no aparelho quanto pesa a textura das armas na tela cheia.

## Depois da medição: carros e motos (0.14.0)

| Área | Na 0.13.0 | Na 0.14.0 | O que mudou |
|---|---|---|---|
| Carros parados | 6 | 7,5 | Mesma forma dos que se dirigem, capô aberto, roda no chão, pneu murcho, ferrugem que escorre, vidro trincado e empoeirado, céu refletido e uma cor para cada um |
| Moto, bicicleta e picape | 7 | 7,5 | Para-lamas rentes ao pneu, placa presa, e a carga guardada aparece amarrada na garupa ou na caçamba |
| O que se faz com carro | 6 | 8 | Porta-malas guarda e tira (8 a 250 kg), abastece com a gasolina de lá, mangueira tira gasolina de qualquer carro, chave inglesa desmonta |

As notas são de quem fez. Falta: o carro desmontado continua com a mesma cara, as portas dos parados não abrem com o porta-malas, e medir no aparelho a praça da matriz e o painel ao apanhar.

## Depois da medição: animações das armas (0.15.0)

| Área | Na 0.14.0 | Na 0.15.0 | O que mudou |
|---|---|---|---|
| Animação em 1ª pessoa | 6 | 8 | Três golpes por arma de mão e um forte, rastro no golpe, saque e recarga próprios, peso ao virar, pisar e pular, gesto à toa depois de uns segundos parado |
| Animação em 3ª pessoa | 5 | 7,5 | As duas mãos no bastão, no machado e nas armas longas, saque da cintura ou do ombro, recarga com a peça se mexendo, coice menor na escopeta |

As notas são de quem fez. Falta: dedos que se mexem (a mão continua fechada), item na mão ao comer, e medir no aparelho.

## Depois das animações: mãos e item na mão (0.16.0)

| Área | Na 0.15.0 | Na 0.16.0 | O que mudou |
|---|---|---|---|
| Mãos em 1ª pessoa | 7 | 8,5 | Dedo por dedo: indicador fora do gatilho até atirar, pinça que abre e fecha na recarga, punho no soco, mão solta sem nada, mão que vai à porta e ao chão |
| Comer, beber e se curar | 3 | 8 | Os 23 itens têm forma própria e aparecem na mão nas duas câmeras; diminuem a cada mordida, colherada ou gole; a faixa enrola no braço |

As notas são de quem fez. Falta: medir no aparelho. Em 3ª pessoa os dedos abrem e fecham juntos, não um a um.

## Depois das mãos: sons (0.17.0)

| Área | Na 0.16.0 | Na 0.17.0 | O que mudou |
|---|---|---|---|
| Armas | 6 | 8 | Uma voz por arma (eram três para dez), silenciador de verdade, lança-chamas que deixou de ser mudo, bomba, ferrolho, tambor, cápsula que cai, lâmina diferente de bastão |
| Comer, beber e se curar | 3 | 8 | Cada item soa como o que é, no instante em que a mão faz: tampa, gole, colher na lata, biscoito, cartela, faixa |
| Lugar | 4 | 8 | Eco de sala, galpão, rua e túnel; rio que cresce de perto; bem-te-vi, sabiá, bacurau e outros na hora de cada um |
| Música | 3 | 7 | Viola caipira: moda do título, pedaços soltos no vale, a do pouso na base, e a corda abafada na perseguição |

As notas são de quem fez, e **ninguém ouviu**: foi tudo medido (volume, espectro, afinação, tempo do eco). O ouvido do dono é que decide.

## Construções por fora (0.20.0)

| Área | Na 0.19.3 | Na 0.20.0 | O que mudou |
|---|---|---|---|
| Galpões | 5 | 8,5 | Chapa ondulada com relevo de luz, emenda e ferrugem; sem fresta na quina |
| Casas e prédios em que se entra | 7 | 8,5 | Reboco com escorrido, tinta solta e trinca |
| Fachadas fechadas do centro | 7 | 8 | Tinta solta e grão de perto; as trincas desenhadas ficaram mais leves |
| Letreiros | 7,5 | 8,5 | Supermercado, hospital, rodoviária e bombeiros ganharam o nome |

As notas são de quem fez. Falta medir no aparelho.

## Caminhões e marca da enchente (0.21.0)

| Área | Na 0.20.0 | Na 0.21.0 | O que mudou |
|---|---|---|---|
| Caminhão-pipa | 5 | 8,5 | Rodas redondas, tanque com cintas e corrimão, cabine com porta e grade, peças embaixo |
| Ônibus | 7 | 8 | Rodas, frisos, chapas, limpadores, placa e vidro de trás |
| Caminhão de lona | 7,5 | 8 | Corda, lona de tecido, tábua com veio, frestas da porta |
| Marca da enchente na Vila | 6 | 8,5 | Beira torta, risco escuro e as linhas de quando a água baixou, por fora e por dentro |

As notas são de quem fez. Falta medir no aparelho.

## Paiol da mina e cabeças (0.22.0)

| Área | Na 0.21.0 | Na 0.22.0 | O que mudou |
|---|---|---|---|
| Cabeça do jogador por trás | 5 | 8 | Contorno redondo, cabelo em camadas até a nuca, orelha de pele, sem mecha solta no ar |
| Cabeça dos Afogados | 6 | 8 | Cabelo cobre a nuca, calvos com crânio redondo, boné e capacete mais redondos |
| Paiol por dentro | 5 | 8,5 | Vigas, fiação, lâmpada acesa, caixas de explosivo, areia, extintor, placa e o plano do Ivo |
| Paiol por fora | 4 | 8 | Monte de terra liso, com capim e manchas, em vez de polígonos de camuflagem |
| Pedras da serra | 5 | 7,5 | Formas gastas, com líquen e mancha de água |
| Reboco solto em lugar escuro | 5 | 8 | Segue a luz do cômodo |

As notas são de quem fez. Falta medir no aparelho.

## Bichos e árvores (0.23.0)

| Área | Na 0.22.1 | Na 0.23.0 | O que mudou |
|---|---|---|---|
| Cachorro | 5 | 8,5 | Pernas e pescoço soldados ao corpo, focinho com degrau, olho com íris, patas, pelo; deita, se coça e dorme |
| Galinha e galo | 5,5 | 8 | Asa com volume, penas em escama, bico, brinco e dedos |
| Boi e cavalo | 5,5 | 8,5 | Boca fechada, orelha em concha, cascos escuros, crina inteira, músculo no ombro e na coxa |
| Passarinho e garça | 6 | 8 | Asa fechada com volume; asa aberta com pontas de pena |
| Ipê | 3 | 8,5 | Flores de verdade no lugar das placas amarelas |
| Outras árvores | 7 | 8 | Forquilha fechada, galhos na copa, casca que não estica, pinheiro de longe inteiro |

As notas são de quem fez. Falta medir no aparelho.

## Água e margens (0.24.0)

| Área | Na 0.23.1 | Na 0.24.0 | O que mudou |
|---|---|---|---|
| Água | 6 | 8 | Onda com o vento, árvore refletida, roda de quem entra, limo que parece planta |
| Margens | 4 | 8 | Taboa, aguapé com flor, árvore morta, cerca e canoa da cheia, trapiche; menos barro pelado |
| Fundo na névoa | 5,5 | 7 | Sem placas flutuando; o morro tapa o que está atrás dele |

As notas são de quem fez. Falta: medir no aparelho a vista do açude e da represa, e o telhado do quiosque do pesqueiro, que continua facetado.

## Corpo e roupa (0.25.0)

| Área | Na 0.24.0 | Na 0.25.0 | O que mudou |
|---|---|---|---|
| Roupa dos Afogados | 6 | 8 | Calça e camisa com folga, estampas, botão e bolso; cada um parece outra pessoa |
| Roupa do jogador | 6,5 | 8 | Jaqueta com pala, vivo e cotoveleira, calça cargo, barra que não serrilha |

As notas são de quem fez. Falta: dobra de verdade na malha (os anéis do corpo são poucos), gola e punho azuis por baixo da capa amarela.

## Materiais de verdade (0.26.0, só no pacote)

| Área | Na 0.25.0 | Na 0.26.0 | O que mudou |
|---|---|---|---|
| Parede da Vila | 6,5 | 8,5 | Tinta que solta, massa por baixo e tijolo onde ela caiu, com a quina em relevo |
| Chão e estrada | 6,5 | 8 | Brita no asfalto, torrão e pedrinha na terra, mato fio por fio |
| Telha, madeira e cimento | 6 | 8 | Telha de capa e canal, veio e fenda na tábua, mancha e brita no cimento |

As notas são de quem fez. Falta: medir no aparelho, e levar às fachadas da cidade, à represa, ao túnel e à serra.
