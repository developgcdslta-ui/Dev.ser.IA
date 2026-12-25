# Água Parada · História

Enredo, capítulos, objetivos, bilhetes, transmissões e finais. Quem manda é o [`00-plano-mestre.md`](00-plano-mestre.md); nomes, ids e coordenadas vêm do [`05-glossario.md`](05-glossario.md). Lugares, saque, armas e números são de `20-mapa.md` e `30-sistemas.md`: aqui eles aparecem só pelo id.

Convenções deste documento:
- Objetivo: `cN-oM` (capítulo N, objetivo M). No capítulo 6, `c6-aM` é o caminho das comportas e `c6-bM` o do lacre.
- Bilhete: `bilhete-NN`. O número NN é o que vai para a lista `b` do save.
- Transmissão: `radio-NN`.
- Flag de história: `f-nome`.
- Lugares usam os ids e as coordenadas do `20-mapa.md`, conferidos na versão que existia quando este documento foi escrito. Itens-chave usam os ids da seção 10, os mesmos do `30-sistemas.md`.
- Não há voz gravada. Rádio é texto no HUD com chiado sintetizado; bilhete é texto na tela de leitura.

## 1. Premissa e linha do tempo

**Premissa.** A Companhia Mineradora Corisco (CMC) abriu a Galeria 9 fundo demais na Serra do Corisco e furou um bolsão de água presa na rocha. Para não parar a mina, bombeou essa água para a Represa do Corisco, que abastece o vale inteiro. Quem bebeu ficou com uma sede que não passa, parou de falar e foi atrás de água. São os Afogados. O vale foi fechado. O jogador estava no último comboio de saída, que capotou na rodovia. Sozinho, guiado pela voz de Marta no rádio, ele atravessa o vale até a represa e decide o que fazer com a água.

**O que a Água faz (regras do mundo, valem para todos os textos):**

| Regra | Consequência no jogo |
|---|---|
| A Água entra por beber: torneira, rio, represa, poça | `agua-suja` é perigo; `agua-limpa` é o recurso central |
| Fervura e filtro limpam volumes pequenos | O jogador purifica um cantil; ninguém purifica uma represa |
| Os Afogados seguem água, e mais ainda água em movimento | Eles se juntam em poças, rios, piscinas, porões alagados |
| Chuva põe todos a andar de uma vez | Chuva é o evento de horda |
| Sem água por perto, ficam parados, esperando | Lugar seco é lugar mais seguro |
| Enxergam mal e escutam bem | Barulho tem preço |
| Não há cura conhecida | Ninguém volta; a história não promete isso |

**Linha do tempo.** Dia 0 é o dia em que o jogo começa.

| Dia | O que aconteceu |
|---|---|
| −40 | A CMC fura o bolsão na Galeria 9. A água sobe com pressão. Para manter a meta, a mina instala bombas e joga essa água no canal da represa |
| −38 | Chegam ao Distrito Industrial as bombas e os tubos novos para a Galeria 9 |
| −36 | O geólogo Ivo Taveira avisa a Diretoria e pede para parar o bombeamento. A Diretoria manda continuar e guarda o laudo |
| −33 | Primeiros casos entre os mineiros: sede que não passa |
| −31 | Marta, na captação da usina, recebe ordem de manter as bombas ligadas. Mantém por dois dias. A Água chega às torneiras do vale |
| −30 | Na Vila, Zilda vê a água mudar de cor e fecha a entrada da caixa-d'água. O que ficou dentro é de antes |
| −28 | O hospital de Santa Aurora interna 41 pessoas com a mesma queixa. A enfermeira Lia registra tudo |
| −24 | A estação de tratamento descobre que cloro e filtro de areia não resolvem |
| −20 | Primeira noite de chuva forte. Os doentes saem para a rua todos juntos. O vale passa a chamá-los de Afogados. Marta sobe para a usina e não consegue mais descer |
| −19 | Lia busca Nilo, neto de Marta, no sítio. Os dois se abrigam na igreja da Vila |
| −18 | O Exército fecha o vale: Zona de Quarentena, Túnel do Mirante e Portão da Serra trancados. Começa a evacuação por comboios e helicópteros. De tarde, Lia e Nilo atravessam para Santa Aurora com as crianças do ponto de embarque da Vila. À noite, a Ponte Velha é fechada |
| −17 | O ponto de embarque do campo de futebol da Vila é desativado |
| −14 | O hospital fecha. Lia e Nilo seguem a pé para o Túnel do Mirante |
| −12 | Três noites de chuva. O comando da quarentena cai. O Capitão Renan deixa o plano Vazante sem autorização |
| −9 | Marta se tranca na torre de rádio e começa a transmitir todos os dias |
| −6 | Voo 6, o último helicóptero. Nilo embarca. Lia cede o lugar e fica |
| −3 | Tião, sozinho na garagem da frota do Distrito, abre a última caixa de garrafas. Passa a chamar no rádio toda noite |
| −1 | Noite. O Comboio 14, com os últimos civis da zona rural, sai pela rodovia. Chove na serra. O motorista da frente buzina para os Afogados na pista. A fila freia e o último caminhão, o dos civis, capota |
| 0 | O jogador acorda na carroceria do caminhão capotado, em `(-760, 700)` |

## 2. Personagens

Ninguém anda pelo mapa. Todos existem por rádio, bilhete ou cenário. O jogador não tem nome nem fala: os textos o tratam por "você".

| Personagem | Quem é | Como aparece | Função na trama |
|---|---|---|---|
| **Marta** | Técnica da usina da represa. Operava a captação. Avó de Nilo. Dona do sítio (`lote-sitio`) | Rádio em todos os capítulos; dois bilhetes (no poço do sítio e na captação); voz atrás da porta da torre no cap. 6 | Guia e tutorial. Carrega a culpa de ter mantido as bombas ligadas. Conta as garrafas que lhe restam (onze, quatro, nenhuma): é o relógio da história. Entrega as chaves do final e não escolhe pelo jogador |
| **Tião** | Mecânico da garagem da frota do Distrito Industrial. Fala pela faixa do cidadão | Rádio nos caps. 3 e 4; bilhetes na garagem da frota e no ferro-velho | Ensina veículo e barulho de motor. Dá o meio de abrir o Túnel do Mirante. Fica sem água e some: mostra o preço da sede |
| **Lia** | Enfermeira do posto da Vila e do hospital de Santa Aurora | Bilhetes no hospital e no heliponto | Explica o que os Afogados são e por que a chuva importa. Leva Nilo até o último voo e fica para trás |
| **Nilo** | Neto de Marta, 9 anos | Bilhetes de criança ao longo do caminho; o boné no sítio | Fio emocional. Seguir os bilhetes dele é seguir a rota da evacuação. Descobrir que ele embarcou muda as falas de Marta |
| **Ivo Taveira** | Geólogo da CMC | Bilhetes no escritório da CMC e na Galeria 9 | Prova da causa. Deixa pronto o caminho do `final-lacre` (cargas, chave do paiol, pilares marcados) |
| **Capitão Renan Dorneles** | Comandante da quarentena | Gravação em laço no rádio; bilhetes no posto de comando | Dono do plano Vazante, que é o `final-comportas`. Mostra que o Exército também não sabia o lado certo |
| **Zilda** | Dona do mercadinho da Vila, que todos chamam de armazém da Zilda | Bilhetes no mercadinho; a caixa-d'água fechada e as regras da igreja são obra dela | Rosto da Vila. Ensina que água limpa é guardada, contada e trancada. Salvou a água da `caixa-dagua` |
| **Diretoria de Operações da CMC** | Cargo, sem nome de pessoa | Um memorando | A decisão que causou tudo. Não é vilão de cena: é uma assinatura |

Autores de um bilhete só (guarda da ponte, operador da estação, morador do prédio, conferente, soldado da triagem) não têm nome. Servem ao lugar, não à trama.

## 3. Tom e regras de escrita

Classificação 14. O medo vem do que falta (água, luz, silêncio), não do que se mostra.

| Regra | Como aplicar |
|---|---|
| Sem gore | Nenhum texto descreve ferimento, sangue ou corpo. Afogado "cai", "fica", "para". Pessoa "não voltou", "ficou com sede" |
| A água em todo texto | Todo bilhete e toda transmissão fala de água, sede, chuva, garrafa, torneira, poço ou rio, direta ou indiretamente |
| Frases curtas, voz de gente | Quem escreve está com pressa ou com medo. Sem discurso, sem explicação longa |
| Bilhete: até 60 palavras. Rádio: até 50 | Cabem na cabine (~420×370 px) com letra de 12 px ou mais, sem rolagem longa |
| Uma informação útil por texto | Cada bilhete ensina uma regra do jogo, aponta um lugar ou move a trama. Nada só de enfeite |
| Sem nome científico | A doença é "a Água". Os doentes são "Afogados" (civis) ou "afetados" (militares e laudos) |
| Sem marcas, sem pessoas reais, sem ano | Só Vale do Corisco, CMC, Santa Aurora. Datas como "Dia −20" ou "a chuva grande" |
| Sem vilão caricato | A CMC errou por meta, o Exército por demora, Marta por obediência. Ninguém ri do desastre |
| Sem pregação | Os finais custam caro os dois. O jogo não diz qual é o certo |
| Nada de dinheiro, aposta, bebida ou droga como recompensa | Regra do Console (`docs/06`). Remédio aparece só como item de cura |
| Palavras | "Afogados" sempre com maiúscula. "a Água" com maiúscula quando é a doença. Marta diz "o vale"; militares dizem "a zona" |
| Humor | Raro e seco, só na voz do Tião |

## 4. Capítulos

Gatilhos usam só o que a arquitetura já oferece: `entrou-zona`, `item-pego`, `chuva`, chegar a um raio de um ponto, ler bilhete e interagir com objeto de história. Cada objetivo concluído emite `objetivo` com o id.

Ordem: o HUD mostra o primeiro objetivo ainda aberto do capítulo, mas o jogador pode fechar os outros fora de ordem se o lugar já estiver ao alcance. O capítulo termina quando o último objetivo obrigatório fecha. Objetivos marcados "(opcional)" não seguram o capítulo.

Duração total estimada da trama, somando os capítulos: 6,5 a 8,5 horas. Com saque, base e exploração livre, 8 a 12 horas, como pede o plano mestre.

### Capítulo 1 · `comboio` · O Comboio

- **Gatilho de início:** novo jogo. O jogador acorda na carroceria do caminhão capotado, o último do Comboio 14, em `(-760, 700)`. Amanhece, céu limpo, `sede` em 35, mochila vazia.
- **Região:** `rodovia`.
- **Duração:** 25 a 40 min.

| Id | Lugar | O que o jogador faz | O que destrava |
|---|---|---|---|
| `c1-o1` | `comboio` `(-760, 700)` | Sai da carroceria do caminhão capotado pela lona rasgada e anda até o caminhão da frente | Movimento e câmera. Convite para a tela cheia, uma vez |
| `c1-o2` | `comboio` | Revista 3 contêineres: uma mala na pista, o porta-luvas e a caixa de socorro do caminhão da frente. Pega `radio-de-pilha`, `pe-de-cabra` e 1 `agua-limpa` | Mochila, saque, rádio (`radio-01`) |
| `c1-o3` | `comboio` | Bebe a `agua-limpa` | Barra de `sede` explicada (`radio-02`) |
| `c1-o4` | `comboio`, junto ao `sedan` da ponta da fila `(-736, 702)` | Passa pela ponta da fila. 3 `andarilho` estão parados na vala alagada ao lado do sedã. Atravessa agachado pela vala seca, do outro lado da pista | Medidor de barulho, agachar, `andarilho` (`radio-03`) |
| `c1-o5` | `casa-do-sitio` `(-700, 520)`, ao lado do `lote-sitio` `(-700, 560)` | Chega ao sítio, abre a casa, bebe do poço fundo do quintal e dorme | Primeiro terreno de base, poço com `agua-limpa`, save ao dormir (`radio-04`). Marta aponta a `bicicleta` do `posto-do-trevo` `(-560, 684)` |

**Tutorial embutido.** Nenhuma tela de tutorial. Cada lição é uma situação com um aviso curto no HUD.

| Lição | Onde | Como o jogo ensina |
|---|---|---|
| Andar e olhar | `c1-o1` | O caminhão está de lado: só há um caminho, pela lona rasgada. O aviso mostra o controle de andar e o de olhar |
| Tela cheia | `c1-o1`, ao pisar no asfalto | Aviso único: o jogo cabe na cabine, mas fica melhor em tela cheia. Aceitar ou recusar. Recusar não repete o convite (flag `f-convite-tela-cheia`); a opção fica na mochila |
| Saquear | `c1-o2` | Três contêineres a menos de 15 m, com brilho de interação. A caixa de socorro só abre com o `pe-de-cabra` achado no porta-luvas |
| Beber água | `c1-o3` | A `sede` começa em 35 e pisca. O objetivo só fecha quando o jogador bebe pela mochila ou pelo atalho |
| Água limpa e água suja | `c1-o4` | A vala alagada tem `agua-suja` ao alcance. Interagir mostra "Água suja: não beba sem tratar". O `bilhete-05` reforça |
| Silêncio contra barulho | `c1-o4` | O `sedan` da ponta da fila tem alarme (só nesta primeira vez). Agachado pela vala seca, o jogador passa sem luta. Se correr ou encostar no sedã, o alarme toca 10 s e os 3 `andarilho` vêm: o jogo mostra o preço sem matar (eles são lentos e a estrada está livre) |
| Base e descanso | `c1-o5` | O poço do sítio enche o cantil. Dormir salva e passa a noite |

- **Bloqueios que abrem:** nenhum. A estrada para a Vila já está livre.
- **Recompensa:** `radio-de-pilha`, `pe-de-cabra`, `lote-sitio` com o poço fundo ao lado. A `bicicleta` fica no `posto-do-trevo`, a 190 m do sítio.
- **Bilhetes:** `bilhete-01` a `bilhete-05`.

### Capítulo 2 · `entroncamento` · Entroncamento

- **Gatilho de início:** `c1-o5` concluído e `radio-04` ouvido. Marta manda procurar a Zilda.
- **Região:** `vila`.
- **Duração:** 60 a 80 min.

| Id | Lugar | O que o jogador faz | O que destrava |
|---|---|---|---|
| `c2-o1` | `praca-do-entroncamento` `(-420, 260)` | Entra na zona `vila` e chega à praça | Marcas da Vila no mapa da mochila |
| `c2-o2` | `mercadinho-da-vila` `(-450, 232)`, o armazém da Zilda | Lê o aviso da porta, entra pelos fundos, pega `chave-da-igreja` embaixo do balcão | Acesso à igreja. Saque do mercadinho |
| `c2-o3` | `igreja-da-vila` `(-470, 300)` e `caixa-dagua` `(-560, 130)` | Abre a igreja com `chave-da-igreja` e lê o aviso da Zilda: a água boa da Vila está na caixa-d'água, fechada antes de a Água chegar. Vai até lá, sobe a torre e enche o cantil | Abrigo de pedra para a chuva. Segunda fonte de `agua-limpa` (grande e finita). Destrava a estrutura `purificador` |
| `c2-o4` | `lote-campo` `(-360, 330)` | Lê a placa do ponto de embarque e abre a caixa de suprimentos deixada no gramado | Segundo terreno de base. Modo `construcao` apresentado |
| `c2-o5` | Qualquer abrigo fechado. Marta sugere a `igreja-da-vila` `(-470, 300)` | Passa a primeira chuva do jogo abrigado. A chuva é marcada: começa 2 min depois de `c2-o4`, com `radio-05` | Regra da chuva e da horda (`radio-06`). A partir daqui a chuva é sorteada por dia |
| `c2-o6` | `posto-policial` `(-520, 240)` | Entra no posto. Uma `sirene` está presa na cela. Pega `chave-da-ponte` e a `pistola` no armário 2 sem acordá-la, ou enfrenta o que ela chamar | Primeira arma de fogo. Tipo `sirene` apresentado (`radio-07`) |
| `c2-o7` | `ponte-velha` `(-60, 200)` | Usa `chave-da-ponte` no portão da cerca e atravessa | Região `cidade` |

- **Bloqueios que abrem:** **Ponte Velha** (`f-ponte-aberta`).
- **Recompensa:** `pistola`, a água da `caixa-dagua`, o `purificador`, `lote-campo`.
- **Bilhetes:** `bilhete-06` a `bilhete-12`.
- **Nota de projeto:** `c2-o5` é a única chuva com hora marcada do jogo. Se o jogador estiver ao ar livre, a horda sai do Rio Corisco e das poças da Vila; o objetivo fecha quando a chuva acaba e ele está vivo, abrigado ou não.

### Capítulo 3 · `santa-aurora` · Santa Aurora

- **Gatilho de início:** atravessar a Ponte Velha (`entrou-zona` com `cidade`). `radio-08`.
- **Região:** `cidade`.
- **Duração:** 80 a 100 min.

| Id | Lugar | O que o jogador faz | O que destrava |
|---|---|---|---|
| `c3-o1` | `rodoviaria` `(130, 190)` | Chega ao antigo ponto de embarque da cidade e acha o bilhete do Nilo num ônibus | Marca do hospital no mapa. Terceiro terreno de base, o `lote-estacionamento` `(380, 40)` |
| `c3-o2` | `hospital-santa-aurora` `(220, -50)` | Sobe à ala de isolamento (2º andar, escura, com `inchado`) e lê os registros da Lia. Pega `cracha-cmc` na gaveta da recepção | O que os Afogados são (`bilhete-14`). Quem é Nilo (`radio-09`). Tipo `inchado` apresentado |
| `c3-o3` | `edificio-aurora` `(420, 160)`, escritório da CMC no 3º andar | Abre a porta com `cracha-cmc` e lê o aviso do Ivo e a resposta da Diretoria | A causa: Galeria 9 (`radio-10`). Marca da estação no mapa |
| `c3-o4` | `eta-santa-aurora` `(76, 330)`, a 75 m do Rio Corisco | Fecha o registro geral: 2 volantes, 15 s cada, com barulho | `f-registro-fechado`: o chafariz da praça da `igreja-matriz` `(290, 160)` seca e os Afogados do centro se espalham. A densidade da zona `cidade` cai (número em `30-sistemas.md`). `radio-11` |
| `c3-o5` | `rodoviaria` `(130, 190)` e `posto-aurora` `(540, -30)` | Pega `chave-do-sedan` no guichê, abastece o `sedan` da plataforma com gasolina do posto e liga. Vale também chegar com outro veículo a motor. Fecha ao dirigir 100 m na zona `cidade` | Tião entra no rádio (`radio-12`). Estrada para o Distrito |

- **Bloqueios que abrem:** nenhum de história. A praça central deixa de ser intransitável depois de `c3-o4`.
- **Recompensa:** `sedan`, `lote-estacionamento`, cidade mais calma, saque de remédios do hospital.
- **Bilhetes:** `bilhete-13` a `bilhete-20`.
- **Nota de projeto:** `c3-o4` é a primeira vez que o jogador muda o mundo mexendo na água. É o ensaio do final.

### Capítulo 4 · `ferro-e-fumaca` · Ferro e Fumaça

- **Gatilho de início:** `c3-o5` concluído. `radio-12` chama para o sul. `radio-13` ao entrar na zona `industrial`.
- **Região:** `industrial`.
- **Duração:** 80 a 100 min.

| Id | Lugar | O que o jogador faz | O que destrava |
|---|---|---|---|
| `c4-o1` | `garagem-da-frota` `(560, 800)` | Chega à garagem onde o Tião trabalhava. Ele não está. Lê o recado e pega `chave-da-picape` na caixa vermelha. A `picape` está quebrada: há peça igual no armazém da CMC | A `bancada-mecanica` da garagem e a receita dela |
| `c4-o2` | `armazem-cmc` `(470, 600)` | Acha a peça da picape (qual peça: `30-sistemas.md`) e, na doca, o manifesto das bombas da Galeria 9. Volta à garagem e conserta a `picape` | `picape` (`radio-23`). Quarto terreno de base, o `lote-patio` `(600, 700)`. Segunda prova contra a CMC |
| `c4-o3` | `usina-de-beneficiamento` `(680, 560)` | Atravessa o galpão escuro pela passarela do tanque de decantação, cheio de Afogados. Pega `macarico` na bancada do fundo | `radio-14`. `inchado` em quantidade |
| `c4-o4` | `ferro-velho` `(760, 830)` | Segue o chiado do rádio do Tião. Lê o último bilhete dele. Leva o `cilindro-de-gas` azul: 70 kg, na carga da `picape` ou nos braços, a passo lento | `radio-15` |
| `c4-o5` | `laboratorio-cmc` `(760, 700)` (opcional) | Lê a análise da amostra da Galeria 9 | Por que a represa não dilui a Água e por que ferver e filtrar funciona. Saque do laboratório |
| `c4-o6` | `tunel-do-mirante` `(480, -180)`, boca sul | Com `macarico` e `cilindro-de-gas`, corta o portão de aço: 90 s de barulho contínuo, sem poder largar por mais de 5 s | Região `quarentena` |

- **Bloqueios que abrem:** **Túnel do Mirante** (`f-tunel-aberto`).
- **Recompensa:** `picape`, `lote-patio`, `macarico`.
- **Bilhetes:** `bilhete-21` a `bilhete-24` e `bilhete-33`.
- **Nota de projeto:** `c4-o6` é o grande teste do pilar "barulho tem preço". O jogador pode preparar o terreno antes: `isca-sonora` longe do portão, barricada, picape apontada para a saída. Sem a picape, o cilindro vai nos braços: possível, lento e perigoso. Se fizer em dia de chuva, a horda dobra.

### Capítulo 5 · `quarentena` · Quarentena

- **Gatilho de início:** atravessar o Túnel do Mirante (`entrou-zona` com `quarentena`). `radio-16`, a gravação em laço.
- **Região:** `quarentena`.
- **Duração:** 80 a 100 min.

| Id | Lugar | O que o jogador faz | O que destrava |
|---|---|---|---|
| `c5-o1` | `posto-de-controle` `(503, -276)` | Passa a cancela da entrada e lê o protocolo de triagem | Tipo `blindado` apresentado. Marcas da zona no mapa |
| `c5-o2` | `hospital-de-campanha` `(590, -380)` | Lê o Laudo 7 na tenda do laboratório | Confirmação: a represa inteira está tomada; a fonte é a Galeria 9 |
| `c5-o3` | `comando` `(660, -440)` | Entra no centro de comando, guardado por `blindado`. Lê o plano Vazante e o último registro do Capitão Renan. Pega `cartao-da-quarentena` na gaveta | O plano das comportas (`radio-17`). O cartão também abre o arsenal do `paiol` `(822, -540)` |
| `c5-o4` | `heliponto` `(760, -360)` (opcional) | Lê a lista do Voo 6 | `f-nilo-achado`: Marta sabe que o neto saiu (`radio-18`). Muda as falas dela no cap. 6 e nos finais. Ela passa o segredo do armário da torre |
| `c5-o5` | `portao-da-serra` `(-340, -380)` | Atravessa o mapa para oeste e abre o portão com `cartao-da-quarentena` | Região `serra` (`radio-19`) |

- **Bloqueios que abrem:** **Portão da Serra** (`f-portao-aberto`).
- **Recompensa:** `cartao-da-quarentena` (abre também o arsenal do `paiol`), o armário da torre (se `f-nilo-achado`).
- **Bilhetes:** `bilhete-25` a `bilhete-29`.
- **Nota de projeto:** a gravação do Capitão (`radio-16`) repete a cada 150 s enquanto o jogador estiver perto de um alto-falante da Quarentena, e a voz sai dele. Ela para depois de `c5-o3`.

### Capítulo 6 · `agua-parada` · Água Parada

- **Gatilho de início:** atravessar o Portão da Serra (`entrou-zona` com `serra`).
- **Região:** `serra`.
- **Duração:** 60 a 90 min (o caminho do lacre é uns 30 min mais longo).

Parte comum:

| Id | Lugar | O que o jogador faz | O que destrava |
|---|---|---|---|
| `c6-o1` | `torre-de-radio` `(-380, -520)` | Sobe à torre. Marta fala pela porta trancada da sala do transmissor. O jogador passa 3 `agua-limpa` pela portinhola | `f-marta-agua`. Ela entrega o `chaveiro-da-usina` e conta o que fez (`radio-20`) |
| `c6-o2` | `mina-do-corisco` `(-620, -640)`, a galeria de 60 m (Galeria 9) | Desce à Galeria 9 e vê a fonte: a água sobe por uma fenda, e os Afogados estão de pé dentro dela. Lê o último bilhete do Ivo. Pega `chave-do-paiol` atrás do quadro | `f-fonte-vista`. Marta põe a escolha na mesa (`radio-21`) |
| `c6-o3` | `mina-do-corisco` ou `represa-do-corisco` `(-80, -880)` | Escolhe. Começar `c6-a1` ou `c6-b1` define o caminho. O outro continua possível até a confirmação do passo sem volta, que é quando este objetivo fecha | Um dos dois finais |

Caminho das comportas (`final-comportas`):

| Id | Lugar | O que o jogador faz | O que destrava |
|---|---|---|---|
| `c6-a1` | `casa-de-forca` `(-130, -850)` | Abre com `chaveiro-da-usina` e liga o painel das comportas | Os 3 volantes da crista |
| `c6-a2` | `represa-do-corisco` `(-80, -880)`, crista | Gira os 3 volantes, 20 s cada. No primeiro, o jogo pede confirmação: é o passo sem volta. A sirene da barragem dispara | Horda saindo do reservatório |
| `c6-a3` | `represa-do-corisco`, crista | Aguenta 3 min até o nível descer e a água levar a horda pelo cânion | Final |

Caminho do lacre (`final-lacre`):

| Id | Lugar | O que o jogador faz | O que destrava |
|---|---|---|---|
| `c6-b1` | `paiol-da-mina`, casa de alvenaria no pátio da mina | Abre com `chave-do-paiol`. Pega 3 `carga-de-demolicao` e o `detonador` | Pilares marcados na Galeria 9 |
| `c6-b2` | `mina-do-corisco`, Galeria 9 | Põe uma carga em cada um dos 3 pilares amarelos, dentro da água, no meio dos Afogados parados | `f-cargas-postas` |
| `c6-b3` | `mina-do-corisco` `(-620, -640)`, boca da mina | Sai e aciona o `detonador`. O jogo pede confirmação: é o passo sem volta | `f-mina-lacrada`. A galeria desaba; a fonte fecha |
| `c6-b4` | `captacao` `(-260, -880)` | Abre com `chaveiro-da-usina` e desliga as 2 bombas da captação | Final |

- **Bloqueios que abrem:** nenhum novo.
- **Recompensa:** o final. Depois dos créditos, o save vira "jogo terminado" (`c` = 7) e o jogador pode continuar no vale.
- **Bilhetes:** `bilhete-30` a `bilhete-32`.
- **`armario-da-torre`** (só com `f-nilo-achado`, segredo 0906): 60 `municao-556`, 2 `granada`, 2 `kit-medico`, 1 `antibiotico`, 2 `agua-limpa`.
- **Regras de botão nos passos sem volta:** a confirmação ignora botões por ~500 ms e pede A duas vezes; B cancela. Vale a convenção do Console.

## 5. Bilhetes

33 bilhetes. Texto pronto para uso, até 60 palavras cada. O número é um id fixo, não a ordem de leitura (`bilhete-33` é do cap. 4). "Cap." é o capítulo em que o bilhete fica alcançável; todos podem ser lidos depois. Bilhete lido vai para o diário da mochila.

| Id | Cap. | Onde se acha | Texto |
|---|---|---|---|
| `bilhete-01` | 1 | `comboio`, preso na lona do caminhão capotado | COMBOIO 14. Saída ao anoitecer pela rodovia. Não bebam água de torneira, de poço raso nem de rio. Só garrafa lacrada. Se chover, fiquem dentro dos veículos, janelas fechadas, motor desligado, em silêncio. Defesa Civil do Vale do Corisco. |
| `bilhete-02` | 1 | `comboio`, painel do caminhão da frente | Choveu na serra e eles desceram para a pista. Estavam todos parados no asfalto molhado, de cara para cima. Buzinei para abrir caminho. Não devia ter buzinado. Freei, e o caminhão de trás não segurou. Fui ver se alguém saiu de lá. |
| `bilhete-03` | 1 | `casa-do-sitio`, preso na cerca junto com um boné | Vó, a tia Lia veio me buscar. Ela disse que a gente espera o helicóptero no campo de futebol da Vila. Deixei meu boné aqui para a senhora saber que eu passei. Não bebi da torneira. Nilo |
| `bilhete-04` | 1 | `casa-do-sitio`, tampa do poço | O poço é fundo e é de antes. Pode beber. A caixa de cima enche pela rede da cidade: essa não. Fechei o registro e amarrei com arame. Não abra, nem para lavar a mão. Marta |
| `bilhete-05` | 1 | `comboio`, pichado na placa da rodovia ao lado do `sedan` | Eles não enxergam direito. Escutam. Passei agachado pela vala seca e nenhum virou a cabeça. Pela vala cheia não vá: é lá que eles ficam. Não encoste no sedã prata. Tem alarme. |
| `bilhete-06` | 2 | `mercadinho-da-vila`, porta da frente | FECHADO. Quem precisar de água boa: leia o aviso no quadro da igreja. A chave da igreja está embaixo do meu balcão. A porta dos fundos daqui não tranca direito. Leve o que precisar e deixe a igreja fechada ao sair. Zilda |
| `bilhete-07` | 2 | `mercadinho-da-vila`, caderno no balcão | Caderno de fiado. Ninguém mais me deve nada. Seu Olavo levou três garrafões de manhã e voltou à noite pedindo mais um. Bebeu inteiro aqui no balcão e continuou com sede. Foi o primeiro da Vila. Zilda |
| `bilhete-08` | 2 | `igreja-da-vila`, quadro de avisos | REGRAS DA IGREJA. 1. Água boa só a da caixa-d'água da Vila: fechei a entrada dela antes de a água mudar de cor. 2. Um copo por pessoa, três vezes ao dia. 3. Quando chover, ninguém abre a porta. Nem para parente. 4. Nenhum balde cheio do lado de fora. Zilda |
| `bilhete-09` | 2 | `igreja-da-vila`, banco da frente, com desenho de criança | Hoje choveu e o seu Olavo ficou batendo na porta a noite toda. Ele não queria entrar para ficar com a gente. Queria a pia de água benta. A tia Lia cobriu a pia com a toalha do altar e ele parou. Nilo |
| `bilhete-10` | 2 | `lote-campo`, placa no alambrado | PONTO DE EMBARQUE 3 DESATIVADO. Próximo embarque: Zona de Quarentena, depois do Túnel do Mirante. As crianças e os acompanhantes que estavam aqui seguiram para Santa Aurora antes de a ponte fechar. Não esperem neste campo. |
| `bilhete-11` | 2 | `posto-policial`, livro de ocorrências | Dia da chuva grande. Fechei o portão da Ponte Velha por ordem do Exército. Tem gente dos dois lados pedindo para passar. A chave fica no armário 2. Estou com muita sede desde ontem. Vou me trancar na cela e jogar a chave fora. |
| `bilhete-12` | 2 | `ponte-velha`, guarita | NÃO ATRAVESSE COM CHUVA. Eles ficam no raso, embaixo da ponte, olhando rio acima. Com sol não sobem. Com chuva sobem todos. Atravessei de bicicleta, sem lanterna, e nenhum se mexeu. |
| `bilhete-13` | 3 | `hospital-santa-aurora`, recepção | Passagem de plantão. 41 internados com a mesma queixa: sede. Exames normais, sem febre. Soro não adianta, eles querem beber. Um geólogo da CMC trouxe seis mineiros e esqueceu o crachá no balcão. Guardei na gaveta de cima. Lia |
| `bilhete-14` | 3 | `hospital-santa-aurora`, ala de isolamento | Eles não atacam por raiva. Vão para a água e nós estamos no caminho. Com as torneiras fechadas ficam quietos, de pé, virados para o banheiro. Quando chove lá fora, levantam todos juntos. Tiramos os bebedouros da parede. Lia |
| `bilhete-15` | 3 | `hospital-santa-aurora`, sala da enfermagem | Fecharam o hospital. Vou levar o Nilo para o ponto de embarque. A avó dele trabalha na usina e não desceu da serra. Se a Marta aparecer: o menino está comigo e está bem. Não bebeu nada da rede. Lia |
| `bilhete-16` | 3 | `edificio-aurora`, escritório da CMC, mesa da geologia | À Diretoria. A água da Galeria 9 não é do lençol. Estava presa na rocha desde antes de a serra ter nome. Peço parar hoje o bombeamento para a represa. Não é pedido técnico. É aviso. Ivo Taveira, geologia |
| `bilhete-17` | 3 | `edificio-aurora`, grampeado no anterior | Ivo: parar a Galeria 9 custa a meta do trimestre. A represa é grande e dilui. O laudo fica interno até segunda ordem. Mantenha o bombeamento e não fale com a usina. Diretoria de Operações, CMC |
| `bilhete-18` | 3 | `eta-santa-aurora`, sala de controle | O cloro não faz nada. O filtro de areia não faz nada. Carvão e fervura limpam um balde, e eu tenho uma cidade inteira. Se sobrar alguém: feche o registro geral. Água parada em porão e chafariz chama eles. |
| `bilhete-19` | 3 | `rodoviaria`, banco de um ônibus | A tia Lia falou que o ônibus não vem mais e que a gente vai a pé pelo túnel. Contei catorze garrafas na mochila dela. Ela não bebe as dela para sobrar para mim. Eu vi. Não falei nada. Nilo |
| `bilhete-20` | 3 | `edificio-aurora`, porta de um apartamento do 2º andar | Enchi a banheira para ter reserva. Foi a pior ideia da minha vida. Estão todos no meu corredor, parados, virados para a minha porta. Se você leu isto, esvazie tudo o que tiver água em casa. Tudo. |
| `bilhete-21` | 4 | `garagem-da-frota`, quadro de ferramentas | Para quem ouviu meu rádio: a chave da picape está na caixa vermelha. Falta uma peça nela, tem igual no armazém da CMC. Ela bebe muito e ronca alto. Motor ligado chama eles de três quarteirões. Chegue rodando, saia rodando, não fique parado com ela ligada. Tião |
| `bilhete-22` | 4 | `armazem-cmc`, prancheta na doca | Manifesto de carga. Destino: Mina do Corisco, Galeria 9. Quatro bombas de recalque, 600 m de tubo. Obs. do conferente: a outra ponta desse tubo é o canal da represa. Estão jogando água de mina na água da cidade? |
| `bilhete-23` | 4 | `usina-de-beneficiamento`, relógio de ponto | Turno da noite. O tanque de decantação está cheio deles. Entraram e ficaram, com a água pelo peito, sem se mexer. Apaguei as luzes e saí devagar. O maçarico ficou na bancada do fundo. Eu não volto para buscar. |
| `bilhete-24` | 4 | `ferro-velho`, ao lado de um rádio ligado | Minha água acabou na terça. Aguentei até quinta. Tem um bebedouro aqui que ainda gela, e eu sei o que tem nele. Deixo o rádio ligado para você achar o lugar. O cilindro cheio é o azul. Vai com Deus. Tião |
| `bilhete-25` | 5 | `posto-de-controle`, mesa da entrada | TRIAGEM. Pergunta 1: bebeu água da rede depois do aviso? Pergunta 2: sente sede agora? Quem responder sim às duas vai para a ala azul do galpão. A ala azul não tem bebedouro nem pia. Não expliquem o motivo. |
| `bilhete-26` | 5 | `hospital-de-campanha`, tenda do laboratório | Laudo 7. Origem confirmada: Galeria 9. A represa inteira está tomada. Fervura e carvão limpam volumes pequenos. Os afetados seguem água, e mais ainda água em movimento. Chuva os põe a andar. Seca os deixa parados. Não há reversão. |
| `bilhete-27` | 5 | `comando`, mesa de mapas | OPERAÇÃO VAZANTE. Abrir as três comportas. O reservatório desce em seis horas. Os afetados acompanham a água pelo cânion até a bacia de contenção, fora do vale. Risco aceito: contaminação do rio abaixo. Aguardo autorização. Cap. Renan Dorneles |
| `bilhete-28` | 5 | `comando`, gaveta, junto do cartão | A autorização não veio. Choveu três noites. Metade do meu efetivo bebeu do caminhão-pipa errado. Deixo meu cartão nesta gaveta. Ele abre o Portão da Serra. Quem subir a serra decida o que eu não pude. Eu já não sei qual é o lado certo. Renan |
| `bilhete-29` | 5 | `heliponto`, prancheta de embarque | Voo 6, o último. Embarcadas: onze crianças. Nilo, 9 anos, sem acompanhante. A enfermeira Lia cedeu o lugar e ficou na triagem. Recado dela para a avó: ele chorou por causa do boné que deixou no sítio. Só por isso. |
| `bilhete-30` | 6 | `mina-do-corisco`, Galeria 9, quadro de avisos antes da fenda | Furei onde mandaram. A culpa também é minha. As cargas estão no paiol da mina, a chave atrás deste quadro. Três pilares marcados de amarelo derrubam a galeria e fecham a fonte. Não consegui terminar. Fiquei com sede antes. Ivo |
| `bilhete-31` | 6 | `captacao`, diário na mesa | Diário da captação. Recebi ordem de manter as bombas ligadas. Eu vi a cor da água no canal e mantive. Dois dias. Foi o tempo de ela chegar em todas as torneiras do vale. Assino embaixo. Marta |
| `bilhete-32` | 6 | `vila-dos-mineiros` `(-520, -580)`, quadro de turno do alojamento | Turno C. O pessoal da 9 subiu pedindo água. Beberam o bebedouro inteiro do alojamento e desceram de novo para a mina. Ninguém mandou. Desceram porque lá embaixo tem mais. Não desça atrás deles. |
| `bilhete-33` | 4 | `laboratorio-cmc`, bancada do térreo | Amostra da Galeria 9. Uma gota num balde de água da rede: em dois dias o balde inteiro é dela. Cloro e sal não mudam nada. Fervida e passada em carvão, fica limpa. Avisamos a Diretoria. Mandaram guardar os frascos e trancar a sala. |

## 6. Transmissões de rádio

23 transmissões. Texto pronto para uso, até 50 palavras cada. Só tocam depois de o jogador pegar o `radio-de-pilha`. Regras: uma por vez; nunca durante combate (espera até 10 s sem Afogado em perseguição); se o jogador pausar, a transmissão recomeça. As já ouvidas ficam no diário da mochila.

| Id | Gatilho | Quem fala | Texto |
|---|---|---|---|
| `radio-01` | `item-pego` de `radio-de-pilha` (`c1-o2`) | Marta | Alô. Alô, rodovia. Vi os faróis do comboio daqui de cima e depois não vi mais. Se alguém pegou esse rádio, só escute. Meu nome é Marta. Estou na torre da serra. Você não está sozinho. |
| `radio-02` | `c1-o3`, quando a `sede` pisca pela primeira vez | Marta | Primeira regra do vale: não beba de torneira, de rio nem de poça. A Água entra por aí. Só garrafa lacrada, poço fundo, ou água fervida e filtrada. Sede comum passa quando você bebe. A outra não passa nunca. |
| `radio-03` | Chegar a 40 m do `sedan` da ponta da fila (`c1-o4`) | Marta | Está vendo aqueles parados na vala? São os Afogados. Enxergam mal e escutam bem. Agache e vá devagar. Tiro, motor, buzina, tudo isso chama. Barulho aqui tem preço, e quem cobra são eles. |
| `radio-04` | Chegar à `casa-do-sitio` (`c1-o5`) | Marta | Esse sítio é meu. A chave fica no vaso da varanda. O poço é fundo, pode beber. Durma. Amanhã pegue a bicicleta do Posto do Trevo e vá para a Vila do Entroncamento. Procure o armazém da Zilda. Ela sabe da água boa. |
| `radio-05` | 2 min antes da chuva marcada de `c2-o5` | Marta | Atenção, vale. Nuvem carregada descendo da serra. Menos de um minuto. A chuva acorda todos eles de uma vez, e eles andam atrás da água. Entre, feche a porta, apague a luz e não faça barulho até parar. |
| `radio-06` | Fim da primeira chuva (`c2-o5` concluído) | Marta | Passou. Reparou onde eles pararam? Nas poças. Enquanto houver poça, ficam ali. Conto as minhas garrafas toda manhã. Hoje são onze. Faça igual. Quem sabe quanto tem, sabe até onde pode ir. |
| `radio-07` | `item-pego` de `chave-da-ponte` (`c2-o6`) | Marta | A Ponte Velha é a única passagem para Santa Aurora. Lá tem o hospital, e gente que anotou o que viu. Preciso saber o que é essa água. Atravesse de dia e com céu limpo. Com chuva, eles sobem do rio. |
| `radio-08` | `entrou-zona` com `cidade` pela primeira vez | Marta | Santa Aurora tinha trinta mil pessoas e água encanada em toda casa. Faça a conta. Não entre em porão, não chegue perto de chafariz. Comece pelo hospital. Procure os registros de uma enfermeira chamada Lia. Falta arma? A delegacia fica no lado leste. |
| `radio-09` | Ler `bilhete-15` | Marta | Você leu o nome dele. Nilo é meu neto. Nove anos. Subi para a usina num turno de doze horas e não desci mais. Falo neste rádio todo dia por causa dele. Agora você sabe. Continue, por favor. |
| `radio-10` | Ler `bilhete-17` (`c3-o3`) | Marta | Galeria 9. Então foi lá. Eu vi a água da mina entrar no canal e achei que era barro. Depois me leia o resto. Agora vá à estação de tratamento, na beira do rio, e feche o registro geral. |
| `radio-11` | `c3-o4` concluído | Marta | Fechou. Daqui eu vejo a praça secando. Sem água parada eles se espalham e a rua fica mais calma. Guarde isso: quem manda neles é a água. Quem mandar na água, manda no vale. |
| `radio-12` | `c3-o5` concluído | Tião | Câmbio. Aqui é o Tião, da garagem da frota, no Distrito. Ouvi motor na cidade, e motor não liga sozinho. Quem dirige, escute: o Túnel do Mirante tem portão de aço, e eu sei abrir. Desça para o sul. |
| `radio-13` | `entrou-zona` com `industrial` pela primeira vez | Tião | Está vendo a fumaça? É a chaminé da usina, a caldeira ficou acesa desde a evacuação. Serve de farol. Me procure na garagem da frota. Se eu não estiver, a chave da picape está na caixa vermelha. Fui buscar gás. |
| `radio-14` | `item-pego` de `macarico` (`c4-o3`) | Tião | Pegou o maçarico. Bom. Falta o cilindro de gás, no ferro-velho. Maçarico corta aquele portão em um minuto e meio e faz um barulho dos diabos. Leve munição ou leve coragem. De preferência os dois. |
| `radio-15` | Ler `bilhete-24` (`c4-o4`) | Marta | O rádio do Tião está aberto, só chiado. Ele falava comigo toda noite. Dizia que consertava qualquer coisa, menos sede. Pegue o cilindro azul e abra o túnel. Faça valer o que ele deixou. |
| `radio-16` | `entrou-zona` com `quarentena`; repete a cada 10 min até `c5-o3` | Capitão Renan (gravação) | Atenção. Esta é uma gravação. Zona de Quarentena do Corisco sob comando militar. Civis: apresentem-se à triagem desarmados. Não bebam água sem selo verde. Em caso de chuva, permaneçam nas tendas. Esta mensagem se repete. |
| `radio-17` | Ler `bilhete-27` (`c5-o3`) | Marta | Vazante. Abrir as comportas e mandar tudo rio abaixo. O vale ficaria limpo em uma estação. E as cidades do rio? Ninguém escreveu isso no plano. Eu tenho a chave das comportas. Nunca contei a ninguém. |
| `radio-18` | Ler `bilhete-29` (`c5-o4`) | Marta | Voo seis. Ele embarcou. Ele saiu. Me dê um minuto. Pronto. Faz dias que eu falo neste rádio sem saber se tinha para quem. Obrigada. Tem um armário na torre, o segredo é 0906. Agora suba a serra. Me restam quatro garrafas. |
| `radio-19` | Abrir o Portão da Serra (`c5-o5`) | Marta | O portão abriu, vi a luz verde daqui. Venha primeiro à torre. Tenho umas chaves para te entregar e uma coisa para contar que não cabe no rádio. Traga água limpa, se sobrar. A minha acabou ontem. |
| `radio-20` | Entregar as 3 `agua-limpa` na torre (`c6-o1`) | Marta | Eu operava a captação. Mandaram manter as bombas ligadas e eu mantive, dois dias. Foi por elas que a Água chegou às torneiras. Eu carrego isso. As chaves agora são suas. Veja a mina antes de escolher. |
| `radio-21` | `c6-o2` concluído, ao sair da mina | Marta | Você viu a fonte. Ela não para sozinha. Dois caminhos: abrir as comportas e limpar o vale, sujando o rio. Ou lacrar a galeria, desligar a captação e deixar o vale parado para sempre. Eu não escolho mais. Escolhe você. |
| `radio-22` | 2 min antes de toda chuva sorteada, depois de `c2-o5` | Marta | Vale, atenção. Chuva em dois minutos. Quem está na rua, entre. Quem está de carro, desligue. Eles vão andar. |
| `radio-23` | Consertar a `picape` (`c4-o2`) | Tião | A picape leva o cilindro e mais meia casa. Só não esqueça: desligue o motor antes de descer e deixe ela apontada para a saída. Quem estaciona de frente para a parede não volta para contar. |

Notas:
- `radio-22` é a única transmissão que repete e não entra em `f`. Depois do `final-lacre` ela continua; depois do `final-comportas` também (ver seção 7).
- Depois de `c4-o4`, Tião não fala mais. Se o jogador consertar a `picape` só depois disso, `radio-23` não toca.
- O segredo 0906 de `radio-18` abre o `armario-da-torre`, com saque de fim de jogo definido em `20-mapa.md`. Sem `f-nilo-achado`, o armário fica fechado.

## 7. Finais

Os dois finais pedem `f-fonte-vista` (o jogador viu a Galeria 9) e o `chaveiro-da-usina`. O passo sem volta de um caminho fecha o outro: depois dele, os objetos do outro caminho deixam de responder. Não existe final "os dois".

| | `final-comportas` | `final-lacre` |
|---|---|---|
| Ideia | Abrir as comportas e esvaziar o reservatório. É o plano Vazante do Capitão Renan | Lacrar a mina e desligar a captação. É o plano que Ivo não terminou |
| Passos | `c6-a1`, `c6-a2`, `c6-a3` | `c6-b1`, `c6-b2`, `c6-b3`, `c6-b4` |
| Passo sem volta | Girar o primeiro volante (`c6-a2`) | Acionar o `detonador` (`c6-b3`) |
| O que custa no jogo | A maior horda do jogo, 3 min na crista, com a sirene da barragem tocando sem parar. Rápido e barulhento | Descer duas vezes à Galeria 9, o lugar mais cheio do mapa, e trabalhar dentro da água. Cerca de 30 min a mais. Lento e silencioso |
| O que custa no mundo | A Água desce o Rio Corisco e sai do vale. As cidades rio abaixo bebem desse rio. A bacia de contenção do plano nunca foi construída | A represa fica cheia e tomada. Os Afogados continuam no vale por anos. O vale nunca mais é devolvido a ninguém |
| O que salva | O vale. Sem água parada, os Afogados vão embora com a correnteza | O resto do mundo. Nada passa da cerca |
| Pilar | Barulho tem preço | Silêncio é possível e mais lento |
| Flag | `f-fim-comportas` | `f-fim-lacre` |

### Texto final de `final-comportas`

Quatro telas, com A para avançar (cada tela ignora botões por ~500 ms).

1. As três comportas abrem. A represa, parada havia tanto tempo, volta a ser rio.
2. Na margem, os Afogados viram o rosto todos juntos e descem atrás da água pelo cânion. Em seis horas, o reservatório é um chão de lama rachando ao sol.
3. No vale, as poças secam e ninguém mais se junta em volta delas. Na chuva seguinte, as ruas ficam vazias.
4. Rio abaixo, depois da cerca, há cidades que bebem do Corisco. A bacia de contenção do plano nunca saiu do papel. A água corre. Você não sabe até onde.

Última fala de Marta (rádio, sobre a tela 4):

| Condição | Texto |
|---|---|
| Com `f-nilo-achado` | O vale é nosso de novo. E o Nilo está rio abaixo, em algum lugar. Vou descer atrás dessa água e avisar quem eu puder. Obrigada por ter escolhido. Eu não conseguia. |
| Sem `f-nilo-achado` | O vale é nosso de novo. Rio abaixo tem gente que não sabe o que vem. Fico neste rádio até alguém de lá responder. Obrigada por ter escolhido. Eu não conseguia. |

### Texto final de `final-lacre`

Quatro telas, mesmas regras.

1. A serra treme uma vez só. A Galeria 9 fecha sobre a fonte, e o que estava lá embaixo fica lá embaixo.
2. Na captação, as duas bombas param. Pela primeira vez desde o começo, nenhum cano do vale leva nada a lugar nenhum.
3. A represa continua cheia. Na margem, eles continuam de pé, olhando. Vão ficar assim por anos. O vale não volta a ser de ninguém.
4. Rio abaixo, as torneiras seguem limpas, e quem bebe delas nunca vai saber que você existiu. A água parou. Você ficou do lado de cá.

Última fala de Marta (rádio, sobre a tela 4):

| Condição | Texto |
|---|---|
| Com `f-nilo-achado` | Nada passa da cerca. O Nilo vai crescer bebendo água boa e achando que a avó foi teimosa. Foi. Eu fico na torre, avisando da chuva. Tem poço no sítio. Volte quando quiser. |
| Sem `f-nilo-achado` | Nada passa da cerca. Amanhã alguém lá fora abre a torneira sem pensar em nada. Foi isso que a gente comprou. Eu fico na torre, avisando da chuva. O sítio é seu. |

### Depois do final

Créditos, depois a linha "Dias vivos: N" (vai para as preferências como recorde). O save fica com `c` = 7 e o jogador pode continuar. Mudanças mínimas no mundo, todas ligadas por flag e baratas de fazer:

| Flag | O que muda no jogo livre |
|---|---|
| `f-fim-comportas` | O plano de água da represa some e o leito aparece. A densidade de Afogados cai em todas as zonas e a chuva deixa de formar horda (números em `30-sistemas.md`). `radio-22` continua, com Marta avisando só da chuva |
| `f-fim-lacre` | A boca da mina fica fechada por entulho. O resto do mundo segue igual: chuva, horda e sede continuam. `radio-22` continua |

## 8. Narrativa pelo cenário

15 cenas montadas com o kit de peças e os objetos instanciados que já existem (garrafas, baldes, malas, cercas, carros). Nenhuma pede malha nova de personagem nem chamada de desenho a mais. Afogados "de cenário" são Afogados comuns parados: contam no limite de 40.

| Nº | Onde | O que se vê | O que conta |
|---|---|---|---|
| 1 | `comboio` `(-760, 700)` | Fila de caminhões parada, o último capotado, marcas de pneu em S, malas abertas, garrafas vazias no asfalto, 3 `andarilho` parados na vala alagada | O comboio freou por causa de gente na pista. Os Afogados não vieram pelos caminhões: estão ali pela vala |
| 2 | `casa-do-sitio` `(-700, 520)` | Mesa posta para dois, um par de botas grande e um pequeno na porta, um boné de criança preso na cerca, registro da caixa de cima amarrado com arame | Aqui moravam uma avó e um neto. Alguém saiu às pressas e alguém cuidou da água |
| 3 | Ruas da Vila `(-420, 260)` | Em toda varanda, baldes, bacias e panelas de boca para baixo | A Vila aprendeu a regra: nenhuma água parada do lado de fora |
| 4 | `igreja-da-vila` `(-470, 300)` | Bancos empilhados contra a porta por dentro, copos numerados em fila, pia de água benta coberta com a toalha do altar | Gente racionou água aqui e se defendeu da chuva |
| 5 | `lote-campo` `(-360, 330)` | Círculo com H pintado a cal no gramado, malas em fila ordenada que ninguém levou, colchonetes | O helicóptero veio poucas vezes. A fila ficou |
| 6 | `ponte-velha` `(-60, 200)` | Embaixo da ponte, Afogados de pé no raso, todos virados rio acima, para o lado da represa | Eles não olham para a cidade. Olham para de onde a água vem |
| 7 | Praça da `igreja-matriz` `(290, 160)` | Dezenas de Afogados imóveis em volta do chafariz ligado. Depois de `f-registro-fechado`, o chafariz seca e a praça esvazia | A água manda neles. E dá para mandar na água |
| 8 | `hospital-santa-aurora` `(220, -50)` | Bebedouros arrancados da parede e empilhados numa sala trancada; torneiras enroladas com esparadrapo | A equipe entendeu a doença antes de todo mundo e lutou com o que tinha |
| 9 | `edificio-aurora` `(420, 160)`, 2º andar | Um corredor cheio de Afogados virados para uma única porta. Lá dentro, uma banheira cheia | Guardar água do jeito errado mata. Reforça o `bilhete-20` |
| 10 | `pesqueiro` `(-160, 50)` | Os tanques de pesca cheios de Afogados com a água pelo peito. Ao lado, o quiosque seco e vazio | Lugar de água é deles. Lugar seco é seu. É o aviso antes da ponte |
| 11 | `usina-de-beneficiamento` `(680, 560)` | A chaminé ainda solta fumaça, visível de quase todo o mapa. De perto: uma caldeira acesa há semanas, sem ninguém para desligar | Marco de navegação desde o cap. 1. Não sobrou quem cuide de nada |
| 12 | `tunel-do-mirante` `(480, -180)` | Fila de carros abandonados com as portas abertas, todos apontados para o portão fechado. Garrafas vazias alinhadas no meio-fio | A cidade tentou sair por aqui e o portão não abriu. Esperaram até acabar a água |
| 13 | `triagem` `(560, -560)` | Ala azul do galpão com cadeado por fora e sem pia. No pátio, caminhão-pipa com um X vermelho pintado à mão | O Exército separou quem bebeu. E errou de caminhão uma vez |
| 14 | Estrada da serra, depois do Portão `(-340, -380)` | Tubo novo e brilhante correndo ao lado da estrada, da mina até o canal da represa. Placa da CMC "Água é vida", pichada com um X | Seguir o tubo é seguir a causa. O jogador vê a prova antes de ler |
| 15 | `represa-do-corisco` `(-80, -880)` | Na margem rasa, a maior concentração de Afogados do jogo, de pé, virados para a água. Ao fundo, silhuetas fundidas ao cenário sugerem milhares | É para cá que todos vinham. A pergunta do final está na frente do jogador |

Custo: a cena 15 usa silhuetas de baixo detalhe fundidas na malha do pedaço (entram na linha "Construções fundidas" do orçamento) e no máximo 25 Afogados de verdade. A fumaça da cena 11 é uma malha simples no céu, não partículas por quadro.

## 9. Estado da história no save

Formato já fixado em `50-arquitetura.md`: `historia: { c, f, b }`. Este documento só define o que entra em cada campo.

| Campo | Tipo | Conteúdo | Tamanho no pior caso |
|---|---|---|---|
| `c` | número | Capítulo atual, 1 a 6. 7 = jogo terminado | 1 caractere |
| `f` | lista de textos | Objetivos concluídos (`c2-o3`), transmissões já tocadas (`radio-07`) e flags de mundo (`f-...`) | ~900 bytes |
| `b` | lista de números | Números dos bilhetes lidos, 1 a 33 | ~90 bytes |

O que entra em `f`:

| Grupo | Quantos, no máximo | Exemplo | Bytes (com aspas e vírgula) |
|---|---|---|---|
| Objetivos concluídos | 35 (38 no total, menos os 3 ou 4 do final não escolhido) | `c4-o6` | ~280 |
| Transmissões tocadas | 22 (`radio-22` repete e não é guardada) | `radio-12` | ~240 |
| Flags de mundo | 14 | `f-ponte-aberta` | ~330 |

Flags de mundo:

| Flag | Liga quando | Quem lê |
|---|---|---|
| `f-convite-tela-cheia` | O convite da tela cheia foi mostrado | Historia, Jogo |
| `f-radio-pego` | Pegou `radio-de-pilha` | Historia, Hud |
| `f-primeira-chuva` | Passou a chuva marcada de `c2-o5` | Clima (libera o sorteio de chuva) |
| `f-ponte-aberta` | `c2-o7` | Construcoes, Colisao |
| `f-registro-fechado` | `c3-o4` | Afogados (densidade da `cidade`), Construcoes (chafariz) |
| `f-tunel-aberto` | `c4-o6` | Construcoes, Colisao |
| `f-tiao-calou` | Leu `bilhete-24` | Historia (bloqueia `radio-23`) |
| `f-portao-aberto` | `c5-o5` | Construcoes, Colisao |
| `f-nilo-achado` | Leu `bilhete-29` | Historia (falas de Marta), Saque (armário da torre) |
| `f-marta-agua` | Entregou 3 `agua-limpa` em `c6-o1` | Historia |
| `f-fonte-vista` | `c6-o2` | Historia (libera os finais) |
| `f-cargas-postas` | `c6-b2` | Historia |
| `f-mina-lacrada` | `c6-b3` | Construcoes, Afogados |
| `f-fim-comportas` ou `f-fim-lacre` | Final concluído | Clima, Afogados, Telas |

Total estimado da entrada `historia`: **até 1 KB**, 2% da meta de 60 KB do save.

Regras:
- Capítulo, objetivo e bilhete são sempre lidos com padrão seguro: `c` fora de 1 a 7 vira 1; id desconhecido em `f` é ignorado, não apagado.
- Os bloqueios (ponte, túnel, portão) são reconstruídos a partir das flags ao carregar. Nada de geometria no save.
- O objetivo atual não é guardado: é o primeiro da ordem do capítulo que não está em `f`. Objetivos de um capítulo podem ser feitos fora de ordem quando o lugar já está ao alcance; um que dependa de item de outro simplesmente não fecha antes.
- Se precisar encolher: trocar os ids de `f` por índices numéricos de uma tabela fixa leva a entrada a ~250 bytes. Não é necessário na 1.0.

Dados da história em `fonte/ativos/dados/historia.json`: capítulos, objetivos, gatilhos, bilhetes e transmissões. Tamanho estimado em pt-BR: ~22 KB (33 bilhetes × ~380 bytes, 23 transmissões × ~300 bytes, textos de objetivo e finais ~3 KB).

## 10. Ids novos

Para acrescentar ao `05-glossario.md`. Nenhum substitui id existente. Os lugares deste documento usam os ids do `20-mapa.md`; os itens abaixo são os mesmos 13 que o `30-sistemas.md` já lista com peso (ferramentas e seção 5.8 de lá).

**Itens-chave da história** (não se fabricam, não se largam, não se perdem na morte):

| Id | O que é | Onde se pega | Onde se usa |
|---|---|---|---|
| `radio-de-pilha` | Rádio portátil. Liga as transmissões | `c1-o2`, `comboio` | Sempre |
| `chave-da-igreja` | Chave da igreja da Vila | `c2-o2`, `mercadinho-da-vila` | `igreja-da-vila` |
| `chave-da-ponte` | Chave do portão da Ponte Velha | `c2-o6`, `posto-policial` | `ponte-velha` |
| `cracha-cmc` | Crachá de acesso do geólogo | `c3-o2`, `hospital-santa-aurora` | Escritório da CMC no `edificio-aurora` |
| `chave-do-sedan` | Chave do sedã da rodoviária | `c3-o5`, guichê da `rodoviaria` | `sedan` de `(136, 196)` |
| `chave-da-picape` | Chave da picape do Tião | `c4-o1`, `garagem-da-frota` | `picape` de `(564, 806)` |
| `macarico` | Maçarico de corte | `c4-o3`, `usina-de-beneficiamento` | `tunel-do-mirante` |
| `cilindro-de-gas` | Cilindro azul, 70 kg. Vai na carga da `picape` ou nos braços | `c4-o4`, `ferro-velho` | `tunel-do-mirante` |
| `cartao-da-quarentena` | Cartão do Capitão Renan | `c5-o3`, `comando` | `portao-da-serra`; arsenal do `paiol` |
| `chaveiro-da-usina` | Chaves da casa de força e da captação | `c6-o1`, `torre-de-radio` | `casa-de-forca`, `captacao` |
| `chave-do-paiol` | Chave do paiol da mina | `c6-o2`, Galeria 9 | `paiol-da-mina` |
| `carga-de-demolicao` | Carga para os pilares. 3 unidades | `c6-b1`, `paiol-da-mina` | Galeria 9 |
| `detonador` | Aciona as 3 cargas de fora da mina | `c6-b1`, `paiol-da-mina` | Boca da mina |

**Lugares novos:**

| Id | Região | O que precisa ter |
|---|---|---|
| `eta-santa-aurora` | `cidade`, `(76, 330)`, a 75 m do Rio Corisco | Ponto de interesse pedido por esta história e já incluído no `20-mapa.md`. Estação de tratamento de água: sala de controle e 2 volantes do registro geral |
| `paiol-da-mina` | `serra`, sala do galpão de `mina-do-corisco` | Não é ponto de interesse: é uma sala com porta de chave. Não confundir com o `paiol` da quarentena |
| `armario-da-torre` | `serra`, dentro de `torre-de-radio` | Contêiner de história com segredo, aberto por `f-nilo-achado` |

**Objetos de história dentro de lugares que o mapa já tem** (não são pontos de interesse novos):

| Onde | O que a história precisa |
|---|---|
| `comboio` | O último caminhão capotado (os outros parados); vala alagada de um lado da pista e vala seca do outro; alarme de uma vez no `sedan` de `(-736, 702)` |
| `casa-do-sitio` | Poço com tampa, boné na cerca |
| `mercadinho-da-vila` | Porta da frente trancada, porta dos fundos aberta, balcão |
| `igreja-da-vila` | Porta que abre com `chave-da-igreja`, quadro de avisos, pia coberta |
| `caixa-dagua` | Registro de saída no alto da torre, água limpa finita |
| `posto-policial` | Cela trancada com uma `sirene`, armário 2 |
| `ponte-velha` | Portão na cerca, que abre com `chave-da-ponte` |
| `rodoviaria` | Guichê com a `chave-do-sedan`; um ônibus com o bilhete do Nilo |
| `edificio-aurora` | Escritório da CMC no 3º andar, com porta de crachá; apartamento da banheira no 2º |
| `igreja-matriz` | Chafariz na praça da frente, que seca com `f-registro-fechado` |
| `garagem-da-frota` | Caixa vermelha com a `chave-da-picape`, quadro de ferramentas, `bancada-mecanica` |
| `usina-de-beneficiamento` | Tanque de decantação com água e passarela, bancada do fundo com o `macarico`, chaminé com fumaça |
| `ferro-velho` | Rádio ligado, bebedouro, o `cilindro-de-gas` azul |
| `tunel-do-mirante` | Portão de aço na boca sul, cortável com `macarico` e `cilindro-de-gas` em 90 s |
| `triagem` | Ala azul trancada por fora; caminhão-pipa no pátio |
| `torre-de-radio` | Sala do transmissor com porta trancada e portinhola |
| `mina-do-corisco` | Na galeria: fenda com água, 3 pilares amarelos, quadro de avisos com a `chave-do-paiol` atrás |
| `casa-de-forca` | Painel das comportas; acesso aos 3 volantes da crista |
| `captacao` | 2 bombas com chave de desligar; diário na mesa |

**Flags de história:** as 15 da seção 9 (`f-convite-tela-cheia`, `f-radio-pego`, `f-primeira-chuva`, `f-ponte-aberta`, `f-registro-fechado`, `f-tunel-aberto`, `f-tiao-calou`, `f-portao-aberto`, `f-nilo-achado`, `f-marta-agua`, `f-fonte-vista`, `f-cargas-postas`, `f-mina-lacrada`, `f-fim-comportas`, `f-fim-lacre`).

**Vozes do rádio** (timbre do chiado e cor do nome no HUD): `voz-marta`, `voz-tiao`, `voz-renan`.

**Famílias de id:** `cN-oM`, `c6-aM`, `c6-bM` (objetivos), `bilhete-NN` (01 a 33), `radio-NN` (01 a 23).

**Pendências para os outros documentos** (não decididas aqui):
- `20-mapa.md`: o mapa descreve o `comboio` como "parado"; a história precisa de um caminhão capotado nele (o último da fila). Saque do `armario-da-torre`.
- `30-sistemas.md`: os itens de história de lá batem com esta lista, mas três lugares citados lá têm outro id no mapa: `oficina-do-tiao` é a `garagem-da-frota`, `escritorio-cmc` é uma sala do `edificio-aurora`, "casa de comando" e "casa de bombas" são `casa-de-forca` e `captacao`. Falta definir a peça que conserta a `picape` de história e o tamanho das hordas de `c2-o5`, `c4-o6` e `c6-a3`.
- `40-controles-e-telas.md`: tela de leitura de bilhete, faixa do rádio no HUD, diário da mochila, confirmação dos passos sem volta, convite da tela cheia.
