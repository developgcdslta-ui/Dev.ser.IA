// Base: identidade do jogo, textos, utilidades. Tudo aqui é ES2019 (WebView 69+): nada de `?.`,
// `??`, campos de classe ou `static {}` — o montador recusa.

var JOGO_ID = 'agua-parada';               // prefixo das chaves de save
var NO_CONSOLE = !!window.__pulsyConsole;  // dentro do Console Pulsy (a ponte é injetada antes deste script)

var IDIOMA = (function () {
  // A história, os itens e o rádio só existem em português: menu em inglês com conversa em português confundia mais que
  // ajudava. As tabelas en/es ficam prontas para o dia em que tudo estiver traduzido.
  return 'pt-BR';
})();

// Textos da interface (pt-BR completo; en e es caem no pt-BR quando falta a chave).
// O jogo é jogado em tela cheia, com os botões dele: nenhum texto fala dos botões do Console. `tn` troca {n}.
var TXT = {
  'pt-BR': {
    carregando: 'Carregando…', titulo: 'Água Parada', subtitulo: 'Vale do Corisco',
    novo: 'Novo jogo', continuar: 'Continuar', comoJogar: 'Como jogar', opcoes: 'Opções', som: 'Som', volume: 'Volume', musica: 'Música', qualidade: 'Qualidade',
    ligado: 'ligado', desligado: 'desligado', sim: 'sim', nao: 'não', auto: 'automática', alta: 'alta', media: 'média', baixa: 'baixa',
    pausa: 'Pausa', recomecar: 'Recomeçar', menu: 'Menu', confirmar: 'toque de novo para confirmar',
    novoConfirmar: 'apagar a partida? toque de novo',
    seguir: 'Toque para seguir', seguirTeclado: 'Clique ou Enter para seguir',
    medidor: 'Medidor', dia: 'Dia', camera: 'Câmera', pessoa1: '1ª pessoa', pessoa3: '3ª pessoa',
    semPartida: 'Nenhuma partida salva', comPartida: 'Partida salva',
    portaJogar: 'Toque para jogar', portaVoltar: 'Toque para voltar ao jogo', portaTela: 'O jogo abre em tela cheia, com botões próprios', portaAbrindo: 'Abrindo a tela cheia…', portaDeNovo: 'Não abriu. Toque de novo', portaGuardada: 'Sua partida está guardada',
    sairCheia: 'Sair da tela cheia', telaCheia: 'Tela cheia',
    abaControles: 'Controles', abaJogo: 'Imagem, som e jogo', sensMira: 'Sensib. na mira', mao: 'Mão dos botões', direita: 'direita', esquerda: 'esquerda', manche: 'Manche', flutuante: 'flutuante', fixo: 'fixo',
    atirar2: 'Segundo botão de atirar', mirarModo: 'Mirar', alternar: 'alternar', segurar: 'segurar', ima: 'Ímã de mira', imaAuto: 'automático', forte: 'forte', objetivo: 'Objetivo',
    sens: 'Sensibilidade', inverterY: 'Inverter Y',
    sombras: 'Sombras do sol',
    dificuldade: 'Dificuldade', leve: 'leve', normal: 'normal', dura: 'dura',
    difBaixar: 'baixar não tem volta: toque de novo', difProximo: 'Dificuldade: vale para o próximo jogo novo', difSoBaixa: 'Dificuldade: durante a partida só dá para baixar',
    opcoesPadrao: 'Restaurar padrões',
    aviso: 'Aviso', orgao: 'Companhia Mineradora Corisco', carimbo: 'Interditado',
    cheiaNegada: 'O Console não abriu a tela cheia: jogando aqui mesmo',
    semFolego: 'Sem fôlego', recarregue: 'Recarregue', semMunicao: 'Sem munição', vidaBaixa: 'Você está mal: saia daí',
    somLigado: 'Som ligado', somDesligado: 'Som desligado', amanheceu: 'Dia {n}. O vale continua aqui',
    objSitio: 'Encontre a casa do sítio', objVasculhar: 'Vasculhe os móveis da casa', objComer: 'Abra a mochila: coma e beba', objFerramenta: 'Pegue as ferramentas ao lado do material', objFezFerramenta: 'Martelo e serrote na mochila', objObra: 'Construa no terreno: 6 peças', objFezObra: 'A base começou', objCama: 'Faça uma cama debaixo de um telhado', objFezCama: 'Agora você acorda aqui', objVila: 'Siga até a Vila do Entroncamento', objFeito: 'Você chegou',
    objFezVasculhar: 'Tudo aqui era de alguém. Agora serve', objFezComer: 'Melhor assim. Agora, a Vila', perdeuMochila: 'Sua mochila ficou onde você caiu.',
    morteTitulo: 'Você afundou', causa: 'Causa', diasVivos: 'Dias vivos', recorde: 'Recorde', novoRecorde: 'novo recorde',
    morteAcorda: 'Você acorda no dia {n}, {onde}.', ondeComboio: 'junto ao comboio', ondeCama: 'na cama da sua base', ondeZona: 'num lugar seguro: {zona}', nadaPerdido: 'Nada se perdeu.', acordar: 'Acordar',
    causas: {
      andarilho: 'Pego por um andarilho', corredor: 'Alcançado por um corredor', inchado: 'Sufocado por um inchado', blindado: 'Derrubado por um blindado',
      sirene: 'Cercado', queda: 'Queda', fome: 'Fome', sede: 'Sede', chuva: 'Chuva contaminada', sangramento: 'Um ferimento sem atadura', arame: 'Preso no arame farpado', espinhos: 'A própria armadilha', enjoo: 'Água suja', explosao: 'Perto demais da explosão', fogo: 'Queimaduras', desconhecida: 'O vale',
    },
    norte: ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'],
    dicas: ['Agachado você faz menos barulho.', 'Tiro chama quem está longe.', 'Sem fôlego não dá para fugir. Guarde um pouco.', 'Eles perdem o rastro se você sumir de vista.', 'Água suja mata a sede. Depois cobra.', 'Vasculhar faz barulho. Olhe em volta antes.', 'Abaixo da metade de fome ou sede, a vida não volta.'],
    ajudaPaginas: [
      { titulo: 'Andar e olhar', acoes: [['andar', 'Andar'], ['olhar', 'Olhar'], ['correr', 'Correr'], ['agachar', 'Agachar'], ['pular', 'Pular'], ['camera', 'Trocar a câmera']] },
      { titulo: 'Lutar e barulho', acoes: [['atirar', 'Bater ou atirar'], ['mirar', 'Mirar ou empurrar'], ['recarregar', 'Recarregar'], ['trocar-arma', 'Trocar de arma'], ['interagir', 'Usar, abrir']],
        texto: 'Todo barulho chama os Afogados. A escala sob a mira mostra o quanto você acabou de se expor.' },
      { titulo: 'Ficar vivo', linhas: [['vida', 'Atadura e remédio curam. De barriga cheia e sem sede, a vida também volta, devagar.'], ['mochila', 'Vasculhe armários e geladeiras. Na mochila você come, bebe e se cura; no aperto, o botão claro no alto, à esquerda, faz isso num toque.'], ['folego', 'Correr, pular e bater gastam fôlego. Zerado, você só anda.'],
        ['bussola', 'A marca na bússola aponta o objetivo.'], ['onda', 'Se a água te levar, você acorda no dia seguinte: na cama da sua base ou no último lugar seguro da história.']] },
      { titulo: 'Construir e fabricar', linhas: [['usar', 'Com martelo na mochila e o pé num terreno de base aparece o botão Construir. Peça vermelha não cabe ali; verde, cabe.'], ['mochila', 'A aba Fabricar mostra o que falta em cada receita. Fogueira e bancada abrem as outras.'],
        ['vida', 'Parede e porta seguram os Afogados por um tempo, não para sempre. Porta caída volta com 3 tábuas.'], ['sol', 'A cama da base passa a noite e vira o lugar onde você acorda.']] },
      { titulo: 'Carro, diário e salvamento', linhas: [['correr', 'Chegue perto da porta do carro para entrar. Sem combustível ele não anda: bomba de posto e galão resolvem; peça que falta aparece no painel.'], ['mochila', 'O porta-malas guarda o que não cabe em você.'],
        ['bussola', 'O diário fica na mochila: bilhetes, rádio e o mapa do vale.'], ['pausa', 'A partida se salva sozinha: ao pausar, ao dormir e a cada passo da história.']] },
    ],
    // como se faz com o polegar o que não é um botão desenhado na tela
    comoFaz: { andar: 'polegar esquerdo', olhar: 'arraste o lado direito', correr: 'empurre até o fim', 'trocar-arma': 'toque na arma, embaixo', interagir: 'aparece perto do que dá para usar' },
    teclaEspaco: 'Espaço',
    // mochila, saque e estados
    vasculhar: 'Vasculhar', parar: 'Parar', vazio: 'Vazio', abrir: 'Abrir', pegar: 'Pegar', beber: 'Beber', vasculhando: 'Vasculhando', bebendo: 'Bebendo do poço', usandoItem: 'Usando',
    pegarTudo: 'Pegar tudo', deixar: 'Deixar', nadaAqui: 'Não sobrou nada', minhaMochila: 'Minha mochila', pegouMochila: 'Você recuperou a mochila',
    mochilaCheia: 'Mochila cheia', pesoDemais: 'Peso demais', jaTem: 'Você já tem uma', jaTemBalas: 'Você já tem uma: ficou com as balas', cancelado: 'Interrompido', lancar: 'Lançar', bater: 'Bater', atirar: 'Atirar', mirar: 'Mirar', empurrar: 'Empurrar', curar: 'Curar', salvo: 'Partida salva', correnteza: 'A correnteza é forte demais. Só por uma ponte', cancelar: 'Cancelar', pocoFundo: 'Água do fundo, de antes. Garrafas cheias', pocoBebeu: 'Água do fundo, de antes',
    comFome: 'Fome: coma alguma coisa', comSede: 'Sede: beba alguma coisa', muitaFome: 'Você está fraco de fome', muitaSede: 'A sede está te derrubando', pesado: 'Peso demais: assim não dá para correr',
    estados: { sangramento: 'Sangrando', enjoo: 'Enjoado', fratura: 'Perna machucada', peso: 'Pesado', fome: 'Com fome', sede: 'Com sede', bem: 'Inteiro' }, enfaixar: 'Enfaixar', semAtadura: 'Sangrando: ache uma atadura', ganhouEnjoo: 'O estômago reclamou', ganhouFratura: 'Você torceu a perna na queda',
    mAbas: ['Tudo', 'Comer', 'Curar', 'Armas', 'Coisas'], mFechar: 'Fechar', mVazia: 'Nada aqui', mVaziaTexto: 'Armário, geladeira, porta-malas: alguém sempre deixou alguma coisa.', mPeso: 'Peso', mAMao: 'À mão', mPorAqui: 'Toque num atalho para pôr aqui',
    mUsar: { comer: 'Comer', beber: 'Beber', curar: 'Usar', vestir: 'Vestir', juntar: 'Purificar' }, mTirar: 'Tirar', mEquipar: 'Equipar', mGuardar: 'Guardar', mLargar: 'Largar', mQuanto: 'Largar quanto?', mUm: 'Um', mMetade: 'Metade', mTudo: 'Tudo', mConfirma: 'Largar mesmo?', mFixo: 'Não se larga', mVestido: 'vestido', mNaMao: 'na mão', mNoAtalho: 'atalho {n}',
    mNaoPrecisa: 'Agora não precisa', mFaltaSuja: 'Falta água suja', mPerigo: 'Tem Afogado perto: leva {n} s',
    ef: { deRaio: 'de raio', deTempo: 'de duração', deSom: 'de alcance do som', fome: 'comida', sede: 'água', vida: 'vida', folego: 'fôlego', carga: 'kg de carga', dano: 'dano', enjoo: 'pode enjoar', enjoo1: 'dá enjoo', aosPoucos: 'aos poucos', dorme: 'segura a dor da perna', livre: 'fôlego livre por 30 s', recupera: 'fôlego volta mais rápido', chuva: 'segura a chuva', passo: 'passo mais quieto', tira: { sangramento: 'estanca', enjoo: 'tira o enjoo', fratura: 'firma a perna', infeccao: 'corta a infecção' } },
    cats: { comida: 'Comida', agua: 'Bebida', remedio: 'Remédio', municao: 'Munição', material: 'Material', peca: 'Peça', ferramenta: 'Ferramenta', chave: 'Chave', roupa: 'Roupa', arma: 'Arma' },
    moveis: { armario: 'Armário', geladeira: 'Geladeira', estante: 'Estante', fogao: 'Fogão', comoda: 'Cômoda', caixote: 'Caixote', mala: 'Mala', 'porta-malas': 'Porta-malas', balcao: 'Balcão', gaveta: 'Gaveta', corpo: 'Corpo', saco: 'No chão' },
    semWebgl: 'Este aparelho não roda 3D (falta WebGL2). Atualize o Android System WebView.',
    erro: 'Algo deu errado ao carregar o jogo.', voltar: 'Voltar', proxima: 'Próxima',
    mapa: 'Mapa', fimDoVale: 'O cerco do Exército fecha o vale. Daqui ninguém passa', silenciadorFoi: 'O silenciador entupiu. O próximo tiro se ouve longe', zonas: ['Campo aberto', 'Rodovia', 'Vila do Entroncamento', 'Santa Aurora', 'Distrito Industrial', 'Zona de Quarentena', 'Serra do Corisco'],
  },
  en: {
    carregando: 'Loading…', subtitulo: 'Corisco Valley',
    novo: 'New game', continuar: 'Continue', comoJogar: 'How to play', opcoes: 'Options', som: 'Sound', volume: 'Volume', musica: 'Music', qualidade: 'Quality',
    ligado: 'on', desligado: 'off', sim: 'yes', nao: 'no', auto: 'auto', alta: 'high', media: 'medium', baixa: 'low',
    pausa: 'Paused', recomecar: 'Restart', menu: 'Menu', confirmar: 'tap again to confirm',
    novoConfirmar: 'erase the saved game? tap again',
    seguir: 'Tap to continue', seguirTeclado: 'Click or Enter to continue',
    medidor: 'Meter', dia: 'Day', camera: 'Camera', pessoa1: '1st person', pessoa3: '3rd person',
    semPartida: 'No saved game', comPartida: 'Saved game',
    portaJogar: 'Tap to play', portaVoltar: 'Tap to return to the game', portaTela: 'The game opens in full screen with its own buttons', portaAbrindo: 'Opening full screen…', portaDeNovo: 'It did not open. Tap again', portaGuardada: 'Your game is saved',
    sairCheia: 'Leave full screen', telaCheia: 'Full screen',
    abaControles: 'Controls', abaJogo: 'Picture, sound and game', sensMira: 'Aim sens.', mao: 'Button hand', direita: 'right', esquerda: 'left', manche: 'Move stick', flutuante: 'floating', fixo: 'fixed',
    atirar2: 'Second fire button', mirarModo: 'Aim', alternar: 'toggle', segurar: 'hold', ima: 'Aim magnet', imaAuto: 'auto', forte: 'strong', objetivo: 'Goal',
    sens: 'Sensitivity', inverterY: 'Invert Y',
    sombras: 'Sun shadows',
    dificuldade: 'Difficulty', leve: 'easy', normal: 'normal', dura: 'hard',
    difBaixar: 'lowering is final: tap again', difProximo: 'Difficulty: applies to the next new game', difSoBaixa: 'Difficulty: during a game you can only lower it',
    opcoesPadrao: 'Restore defaults',
    aviso: 'Notice', orgao: 'Corisco Mining Company', carimbo: 'Off limits',
    cheiaNegada: 'The Console did not open full screen: playing here',
    semFolego: 'Out of breath', recarregue: 'Reload', semMunicao: 'No ammo', vidaBaixa: 'You are badly hurt: get out',
    somLigado: 'Sound on', somDesligado: 'Sound off', amanheceu: 'Day {n}. The valley is still here',
    objSitio: 'Find the farmhouse', objVasculhar: 'Search the furniture in the house', objComer: 'Open the backpack: eat and drink', objFerramenta: 'Pick up the tools by the supplies', objFezFerramenta: 'Hammer and saw packed', objObra: 'Build on the lot: 6 pieces', objFezObra: 'Your base has begun', objCama: 'Make a bed under a roof', objFezCama: 'You will wake up here now', objVila: 'Head to Vila do Entroncamento', objFeito: 'You made it',
    objFezVasculhar: 'It all belonged to someone. Now it helps', objFezComer: 'Better. Now, the village', perdeuMochila: 'Your backpack is where you fell.',
    morteTitulo: 'You went under', causa: 'Cause', diasVivos: 'Days alive', recorde: 'Best', novoRecorde: 'new best',
    morteAcorda: 'You wake up on day {n}, next to the convoy.', nadaPerdido: 'Nothing was lost.', acordar: 'Wake up',
    causas: { andarilho: 'Caught by a walker', corredor: 'Run down by a runner', inchado: 'Smothered by a bloated one', blindado: 'Beaten by an armored one', sirene: 'Surrounded', queda: 'A fall', fome: 'Hunger', sede: 'Thirst', chuva: 'Tainted rain', sangramento: 'An untreated wound', arame: 'Caught in barbed wire', espinhos: 'Your own trap', enjoo: 'Dirty water', explosao: 'Too close to the blast', fogo: 'Burns', desconhecida: 'The valley' },
    norte: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
    dicas: ['Crouching makes less noise.', 'Gunshots call the ones far away.', 'Out of breath you cannot run away. Save some.', 'They lose your trail if you drop out of sight.', 'Dirty water quenches you. Then it collects.', 'Searching makes noise. Look around first.', 'Below half food or water, health does not return.'],
    ajudaPaginas: [
      { titulo: 'Move and look', acoes: [['andar', 'Walk'], ['olhar', 'Look'], ['correr', 'Run'], ['agachar', 'Crouch'], ['pular', 'Jump'], ['camera', 'Switch camera']] },
      { titulo: 'Fighting and noise', acoes: [['atirar', 'Hit or shoot'], ['mirar', 'Aim'], ['recarregar', 'Reload'], ['trocar-arma', 'Swap weapon'], ['interagir', 'Use, open']],
        texto: 'Every noise calls the Drowned. The scale under the crosshair shows how much you just gave away.' },
      { titulo: 'Staying alive', linhas: [['vida', 'Bandages heal. Well fed and not thirsty, health also comes back, slowly.'], ['mochila', 'Search cupboards and fridges. Eat, drink and heal from the backpack; too much weight stops you running.'], ['folego', 'Running, jumping and hitting cost breath. At zero you can only walk.'],
        ['bussola', 'The mark on the compass points to your goal.'], ['onda', 'If the water takes you, you wake up the next day by the convoy.']] },
    ],
    // como se faz com o polegar o que não é um botão desenhado na tela
    comoFaz: { andar: 'left thumb', olhar: 'drag the right side', correr: 'push all the way', 'trocar-arma': 'tap the weapon below', interagir: 'shows up near things you can use' },
    teclaEspaco: 'Space',
    vasculhar: 'Search', parar: 'Stop', vazio: 'Empty', abrir: 'Open', pegar: 'Take', beber: 'Drink', vasculhando: 'Searching', bebendo: 'Drinking from the well', usandoItem: 'Using',
    pegarTudo: 'Take all', deixar: 'Leave', nadaAqui: 'Nothing left', minhaMochila: 'My backpack', pegouMochila: 'You got your backpack back',
    mochilaCheia: 'Backpack full', pesoDemais: 'Too heavy', jaTem: 'You already have one', jaTemBalas: 'You already have one: kept the rounds', cancelado: 'Interrupted', lancar: 'Throw', cancelar: 'Cancel', pocoFundo: 'Deep old water. Bottles filled', pocoBebeu: 'Deep old water',
    comFome: 'Hungry: eat something', comSede: 'Thirsty: drink something', muitaFome: 'You are weak with hunger', muitaSede: 'Thirst is bringing you down', pesado: 'Too heavy: you cannot run',
    estados: { sangramento: 'Bleeding', enjoo: 'Sick', fratura: 'Hurt leg', peso: 'Heavy', fome: 'Hungry', sede: 'Thirsty', bem: 'In one piece' }, enfaixar: 'Bandage', semAtadura: 'Bleeding: find a bandage', ganhouEnjoo: 'Your stomach complains', ganhouFratura: 'You twisted your leg in the fall',
    mAbas: ['All', 'Eat', 'Heal', 'Guns', 'Stuff'], mFechar: 'Close', mVazia: 'Nothing here', mVaziaTexto: 'Cupboard, fridge, car boot: someone always left something.', mPeso: 'Weight', mAMao: 'At hand', mPorAqui: 'Tap a slot to put it there',
    mUsar: { comer: 'Eat', beber: 'Drink', curar: 'Use', vestir: 'Wear', juntar: 'Purify' }, mTirar: 'Take off', mEquipar: 'Equip', mGuardar: 'Put away', mLargar: 'Drop', mQuanto: 'Drop how many?', mUm: 'One', mMetade: 'Half', mTudo: 'All', mConfirma: 'Really drop?', mFixo: 'Cannot be dropped', mVestido: 'worn', mNaMao: 'in hand', mNoAtalho: 'slot {n}',
    mNaoPrecisa: 'No need right now', mFaltaSuja: 'Needs dirty water', mPerigo: 'Drowned nearby: takes {n} s',
    ef: { deRaio: 'radius', deTempo: 'duration', deSom: 'sound range', fome: 'food', sede: 'water', vida: 'health', folego: 'breath', carga: 'kg capacity', dano: 'damage', enjoo: 'may cause sickness', enjoo1: 'causes sickness', aosPoucos: 'over time', dorme: 'eases the leg', livre: 'free breath for 30 s', recupera: 'breath returns faster', chuva: 'keeps rain off', passo: 'quieter steps', tira: { sangramento: 'stops bleeding', enjoo: 'cures sickness', fratura: 'sets the leg', infeccao: 'cures infection' } },
    cats: { comida: 'Food', agua: 'Drink', remedio: 'Medicine', municao: 'Ammo', material: 'Material', peca: 'Part', ferramenta: 'Tool', chave: 'Key', roupa: 'Clothing', arma: 'Weapon' },
    moveis: { armario: 'Cupboard', geladeira: 'Fridge', estante: 'Shelf', fogao: 'Stove', comoda: 'Dresser', caixote: 'Crate', mala: 'Suitcase', 'porta-malas': 'Car boot', balcao: 'Counter', gaveta: 'Drawer', corpo: 'Body', saco: 'On the ground' },
    semWebgl: 'This device cannot run 3D (no WebGL2). Update Android System WebView.',
    erro: 'Something went wrong while loading.', voltar: 'Back', proxima: 'Next',
  },
  es: {
    carregando: 'Cargando…', subtitulo: 'Valle del Corisco',
    novo: 'Nuevo juego', continuar: 'Continuar', comoJogar: 'Cómo jugar', opcoes: 'Opciones', som: 'Sonido', volume: 'Volumen', musica: 'Música', qualidade: 'Calidad',
    ligado: 'sí', desligado: 'no', sim: 'sí', nao: 'no', auto: 'automática', alta: 'alta', media: 'media', baixa: 'baja',
    pausa: 'Pausa', recomecar: 'Reiniciar', menu: 'Menú', confirmar: 'toca otra vez para confirmar',
    novoConfirmar: '¿borrar la partida? toca otra vez',
    seguir: 'Toca para seguir', seguirTeclado: 'Clic o Enter para seguir',
    medidor: 'Medidor', dia: 'Día', camera: 'Cámara', pessoa1: '1ª persona', pessoa3: '3ª persona',
    semPartida: 'Sin partida guardada', comPartida: 'Partida guardada',
    portaJogar: 'Toca para jugar', portaVoltar: 'Toca para volver al juego', portaTela: 'El juego se abre en pantalla completa, con botones propios', portaAbrindo: 'Abriendo la pantalla completa…', portaDeNovo: 'No se abrió. Toca otra vez', portaGuardada: 'Tu partida está guardada',
    sairCheia: 'Salir de pantalla completa', telaCheia: 'Pantalla completa',
    abaControles: 'Controles', abaJogo: 'Imagen, sonido y juego', sensMira: 'Sensib. al apuntar', mao: 'Mano de los botones', direita: 'derecha', esquerda: 'izquierda', manche: 'Palanca', flutuante: 'flotante', fixo: 'fija',
    atirar2: 'Segundo botón de disparo', mirarModo: 'Apuntar', alternar: 'alternar', segurar: 'mantener', ima: 'Imán de mira', imaAuto: 'automático', forte: 'fuerte', objetivo: 'Objetivo',
    sens: 'Sensibilidad', inverterY: 'Invertir Y',
    sombras: 'Sombras del sol',
    dificuldade: 'Dificultad', leve: 'fácil', normal: 'normal', dura: 'dura',
    difBaixar: 'bajar no tiene vuelta: toca otra vez', difProximo: 'Dificultad: vale para el próximo juego nuevo', difSoBaixa: 'Dificultad: durante la partida solo se puede bajar',
    opcoesPadrao: 'Restaurar valores',
    aviso: 'Aviso', orgao: 'Compañía Minera Corisco', carimbo: 'Clausurado',
    cheiaNegada: 'La Consola no abrió la pantalla completa: se juega aquí',
    semFolego: 'Sin aliento', recarregue: 'Recarga', semMunicao: 'Sin munición', vidaBaixa: 'Estás mal: sal de ahí',
    somLigado: 'Sonido activado', somDesligado: 'Sonido apagado', amanheceu: 'Día {n}. El valle sigue aquí',
    objSitio: 'Encuentra la casa de la finca', objVasculhar: 'Registra los muebles de la casa', objComer: 'Abre la mochila: come y bebe', objFerramenta: 'Recoge las herramientas junto al material', objFezFerramenta: 'Martillo y serrucho en la mochila', objObra: 'Construye en el terreno: 6 piezas', objFezObra: 'La base ha empezado', objCama: 'Haz una cama bajo techo', objFezCama: 'Ahora despiertas aquí', objVila: 'Sigue hasta Vila do Entroncamento', objFeito: 'Llegaste',
    objFezVasculhar: 'Todo era de alguien. Ahora sirve', objFezComer: 'Mejor así. Ahora, la Vila', perdeuMochila: 'Tu mochila quedó donde caíste.',
    morteTitulo: 'Te hundiste', causa: 'Causa', diasVivos: 'Días vivo', recorde: 'Récord', novoRecorde: 'nuevo récord',
    morteAcorda: 'Despiertas el día {n}, junto al convoy.', nadaPerdido: 'No se perdió nada.', acordar: 'Despertar',
    causas: { andarilho: 'Atrapado por un andante', corredor: 'Alcanzado por un corredor', inchado: 'Asfixiado por un hinchado', blindado: 'Derribado por un blindado', sirene: 'Rodeado', queda: 'Caída', fome: 'Hambre', sede: 'Sed', chuva: 'Lluvia contaminada', sangramento: 'Una herida sin venda', arame: 'Atrapado en el alambre de púas', espinhos: 'Tu propia trampa', enjoo: 'Agua sucia', explosao: 'Demasiado cerca de la explosión', fogo: 'Quemaduras', desconhecida: 'El valle' },
    norte: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
    dicas: ['Agachado haces menos ruido.', 'Un disparo llama a los que están lejos.', 'Sin aliento no puedes huir. Guarda un poco.', 'Pierden tu rastro si desapareces de su vista.', 'El agua sucia quita la sed. Después cobra.', 'Registrar hace ruido. Mira alrededor antes.', 'Con menos de la mitad de hambre o sed, la vida no vuelve.'],
    ajudaPaginas: [
      { titulo: 'Caminar y mirar', acoes: [['andar', 'Caminar'], ['olhar', 'Mirar'], ['correr', 'Correr'], ['agachar', 'Agacharse'], ['pular', 'Saltar'], ['camera', 'Cambiar la cámara']] },
      { titulo: 'Pelear y hacer ruido', acoes: [['atirar', 'Golpear o disparar'], ['mirar', 'Apuntar'], ['recarregar', 'Recargar'], ['trocar-arma', 'Cambiar de arma'], ['interagir', 'Usar, abrir']],
        texto: 'Todo ruido llama a los Ahogados. La escala bajo la mira muestra cuánto te acabas de exponer.' },
      { titulo: 'Seguir vivo', linhas: [['vida', 'Las vendas curan. Con comida y sin sed, la vida también vuelve, despacio.'], ['mochila', 'Registra armarios y neveras. En la mochila comes, bebes y te curas; con mucho peso no corres.'], ['folego', 'Correr, saltar y golpear gastan aliento. En cero solo caminas.'],
        ['bussola', 'La marca en la brújula señala el objetivo.'], ['onda', 'Si el agua te lleva, despiertas al día siguiente junto al convoy.']] },
    ],
    // como se faz com o polegar o que não é um botão desenhado na tela
    comoFaz: { andar: 'pulgar izquierdo', olhar: 'arrastra el lado derecho', correr: 'empuja hasta el fin', 'trocar-arma': 'toca el arma, abajo', interagir: 'aparece cerca de lo que se puede usar' },
    teclaEspaco: 'Espacio',
    vasculhar: 'Registrar', parar: 'Parar', vazio: 'Vacío', abrir: 'Abrir', pegar: 'Tomar', beber: 'Beber', vasculhando: 'Registrando', bebendo: 'Bebiendo del pozo', usandoItem: 'Usando',
    pegarTudo: 'Tomar todo', deixar: 'Dejar', nadaAqui: 'No quedó nada', minhaMochila: 'Mi mochila', pegouMochila: 'Recuperaste la mochila',
    mochilaCheia: 'Mochila llena', pesoDemais: 'Demasiado peso', jaTem: 'Ya tienes una', jaTemBalas: 'Ya tienes una: te quedas con las balas', cancelado: 'Interrumpido', lancar: 'Lanzar', cancelar: 'Cancelar', pocoFundo: 'Agua del fondo, de antes. Botellas llenas', pocoBebeu: 'Agua del fondo, de antes',
    comFome: 'Hambre: come algo', comSede: 'Sed: bebe algo', muitaFome: 'Estás débil de hambre', muitaSede: 'La sed te está tumbando', pesado: 'Demasiado peso: así no se corre',
    estados: { sangramento: 'Sangrando', enjoo: 'Mareado', fratura: 'Pierna herida', peso: 'Pesado', fome: 'Con hambre', sede: 'Con sed', bem: 'Entero' }, enfaixar: 'Vendar', semAtadura: 'Sangrando: busca una venda', ganhouEnjoo: 'El estómago protesta', ganhouFratura: 'Te torciste la pierna al caer',
    mAbas: ['Todo', 'Comer', 'Curar', 'Armas', 'Cosas'], mFechar: 'Cerrar', mVazia: 'Nada aquí', mVaziaTexto: 'Armario, nevera, maletero: alguien siempre dejó algo.', mPeso: 'Peso', mAMao: 'A mano', mPorAqui: 'Toca un espacio para ponerla ahí',
    mUsar: { comer: 'Comer', beber: 'Beber', curar: 'Usar', vestir: 'Vestir', juntar: 'Purificar' }, mTirar: 'Quitar', mEquipar: 'Equipar', mGuardar: 'Guardar', mLargar: 'Soltar', mQuanto: '¿Soltar cuánto?', mUm: 'Uno', mMetade: 'Mitad', mTudo: 'Todo', mConfirma: '¿Soltar?', mFixo: 'No se suelta', mVestido: 'puesto', mNaMao: 'en la mano', mNoAtalho: 'espacio {n}',
    mNaoPrecisa: 'Ahora no hace falta', mFaltaSuja: 'Falta agua sucia', mPerigo: 'Hay Ahogados cerca: tarda {n} s',
    ef: { deRaio: 'de radio', deTempo: 'de duración', deSom: 'de alcance del sonido', fome: 'hambre', sede: 'sed', vida: 'vida', folego: 'aliento', carga: 'kg de carga', dano: 'daño', enjoo: 'puede marear', enjoo1: 'marea', aosPoucos: 'de a poco', dorme: 'calma la pierna', livre: 'aliento libre por 30 s', recupera: 'el aliento vuelve antes', chuva: 'frena la lluvia', passo: 'pasos más callados', tira: { sangramento: 'frena la herida', enjoo: 'quita el mareo', fratura: 'afirma la pierna', infeccao: 'corta la infección' } },
    cats: { comida: 'Comida', agua: 'Bebida', remedio: 'Remedio', municao: 'Munición', material: 'Material', peca: 'Pieza', ferramenta: 'Herramienta', chave: 'Llave', roupa: 'Ropa', arma: 'Arma' },
    moveis: { armario: 'Armario', geladeira: 'Nevera', estante: 'Estante', fogao: 'Cocina', comoda: 'Cómoda', caixote: 'Cajón', mala: 'Maleta', 'porta-malas': 'Maletero', balcao: 'Mostrador', gaveta: 'Gaveta', corpo: 'Cuerpo', saco: 'En el suelo' },
    semWebgl: 'Este celular no ejecuta 3D (falta WebGL2). Actualiza Android System WebView.',
    erro: 'Algo salió mal al cargar el juego.', voltar: 'Volver', proxima: 'Siguiente',
  },
};
function t(chave) {
  var d = TXT[IDIOMA] || TXT['pt-BR'];
  return d[chave] !== undefined ? d[chave] : TXT['pt-BR'][chave];
}
function tn(chave, n) { return String(t(chave)).replace('{n}', String(n)); }

function limitar(v, min, max) { return v < min ? min : v > max ? max : v; }
function misturar(a, b, k) { return a + (b - a) * k; }
// Suavização que não depende do qps: k = 1 - e^(-velocidade·dt)
function suave(velocidade, dt) { return 1 - Math.exp(-velocidade * dt); }
function anguloMisturar(a, b, k) {
  var d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}
function agora() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
// O mundo que nasce aos poucos (chão, casas, capim) divide UM tempo por quadro. Com um limite para cada um, na divisa entre
// dois pedaços todos gastavam o seu no mesmo quadro, e no celular isso virava um engasgo sempre no mesmo lugar da estrada.
var Folga = (function () {
  var TOTAL = 5, sobra = TOTAL, t0 = 0, fome = {};
  return {
    abrir: function () { sobra = TOTAL; },
    /** Quantos ms `quem` pode gastar agora (até `max`). 0 = fica para o próximo quadro, nunca dois seguidos. */
    pedir: function (quem, max) {
      t0 = agora();
      if (sobra >= 0.8 || fome[quem]) { fome[quem] = 0; return Math.max(0.5, Math.min(max, sobra)); }
      fome[quem] = 1; return 0;
    },
    /** Gastou: desconta o que passou desde o `pedir`. */
    gastar: function () { sobra -= agora() - t0; },
  };
})();
function formatarTempo(s) {
  s = Math.max(0, Math.floor(s));
  var m = Math.floor(s / 60);
  var r = s % 60;
  return m + ':' + (r < 10 ? '0' : '') + r;
}
function $(id) { return document.getElementById(id); }

// Exceção que escapa vira "Este cartucho travou" no Console. Todo ponto de entrada (rAF, eventos,
// promessas, métodos do PulsyGame) passa por aqui.
function protegido(fn, nome) {
  return function () {
    try {
      return fn.apply(this, arguments);
    } catch (e) {
      if (window.console && console.warn) console.warn('[' + (nome || 'jogo') + ']', e && e.message ? e.message : e);
      return undefined;
    }
  };
}

// ── Eventos: barramento mínimo. Os dados são 3 números e 1 valor: emitir não aloca nada. ────────
var Eventos = (function () {
  var ouvintes = Object.create(null);
  function ouvir(nome, fn) { (ouvintes[nome] || (ouvintes[nome] = [])).push(fn); }
  function emitir(nome, a, b, c, d) {
    var lista = ouvintes[nome];
    if (!lista) return;
    for (var i = 0; i < lista.length; i++) {
      try { lista[i](a, b, c, d); } catch (e) {
        if (window.console && console.warn) console.warn('[evento ' + nome + ']', e && e.message ? e.message : e);
      }
    }
  }
  return { ouvir: ouvir, emitir: emitir };
})();

// ── Sistemas: o laço não conhece ninguém pelo nome. Cada módulo se registra ao ser carregado e o
// Jogo chama todos na ordem do número do arquivo. Um sistema com erro não derruba os outros. ────
var Sistemas = (function () {
  var lista = [], mudos = null;   // mudos: só nos testes, para medir o jogo sem um sistema
  var fila = [];                  // o que é longe do sítio e pode ficar pronto depois do título (ver `deixar`)
  function registrar(s) {
    if (!s || !s.nome) return;
    if (!Number.isFinite(s.ordem)) s.ordem = 99;
    var i = lista.length;
    while (i > 0 && lista[i - 1].ordem > s.ordem) i--;
    lista.splice(i, 0, s);
  }
  function avisar(s, metodo, e) {
    if (window.console && console.warn) console.warn('[' + s.nome + '.' + metodo + ']', e && e.message ? e.message : e);
  }
  function chamar(metodo, arg) {
    for (var i = 0; i < lista.length; i++) {
      var s = lista[i];
      if (typeof s[metodo] !== 'function' || (mudos && metodo === 'atualizar' && mudos[s.nome])) continue;
      try { s[metodo](arg); } catch (e) { avisar(s, metodo, e); }
    }
  }
  /** O que cada sistema quer guardar: { nome: dados }. Só fora do laço (pausa, sessão, a cada 2 min). */
  function salvar() {
    var saida = {};
    for (var i = 0; i < lista.length; i++) {
      var s = lista[i];
      if (typeof s.salvar !== 'function') continue;
      try { var d = s.salvar(); if (d !== undefined) saida[s.nome] = d; } catch (e) { avisar(s, 'salvar', e); }
    }
    return saida;
  }
  /** Entrega a cada sistema a sua parte (undefined em save antigo: o sistema usa os padrões). */
  function carregar(dados) {
    var d = dados && typeof dados === 'object' ? dados : {};
    for (var i = 0; i < lista.length; i++) {
      var s = lista[i];
      if (typeof s.carregar !== 'function') continue;
      try { s.carregar(d[s.nome]); } catch (e) { avisar(s, 'carregar', e); }
    }
  }
  return {
    registrar: registrar, salvar: salvar, carregar: carregar,
    /** Inicia só o k-ésimo sistema (a carga é em fatias, para a página responder ao toque). Falso quando acabou; 'mais' se
     *  ele ainda tem trabalho miúdo: `aquece()` devolve a lista de tarefas curtas que rodam, uma por vez, antes do `iniciar`. */
    iniciarUm: function (k) {
      var s = lista[k];
      if (!s) return false;
      if (typeof s.aquece === 'function') {
        if (!s.tarefas) { try { s.tarefas = s.aquece() || []; } catch (e) { s.tarefas = []; avisar(s, 'aquece', e); } }
        if (s.tarefas.length) { try { s.tarefas.shift()(); } catch (e) { avisar(s, 'aquece', e); } return 'mais'; }
      }
      if (typeof s.iniciar === 'function') { try { s.iniciar(); } catch (e) { avisar(s, 'iniciar', e); } }
      return true;
    },
    /** Trabalho que não segura a carga: `deixar(fn)` guarda uma tarefa curta para depois do título, `umaDeixada()` faz a próxima e diz
     *  quantas faltam. Tarefa comprida anda um pedaço por vez e devolve true enquanto falta; a que não se divide é `pesada`. Só serve para o que também se monta sozinho na hora de usar, se a vez dele não tiver chegado. */
    deixar: function (fn, pesada) { if (pesada) fn.pesada = true; fila.push(fn); },
    umaDeixada: function (soLeve) {
      var i = 0; while (soLeve && i < fila.length && fila[i].pesada) i++;
      if (i < fila.length) { var f = fila[i], falta = false; try { falta = f() === true; } catch (e) { avisar({ nome: 'fila' }, 'deixar', e); } if (!falta) fila.splice(fila.indexOf(f), 1); }
      return fila.length;
    },
    /** Alguém voltou a jogar: a tarefa que ficou no meio (devolveu true) desfaz o que pôs no mundo e recomeça depois. */
    pararDeixada: function () { for (var i = 0; i < fila.length; i++) if (fila[i].parar) fila[i].parar(); },
    get total() { return lista.length; },
    calar: function (nome, sim) { mudos = mudos || {}; mudos[nome] = !!sim; },
    novaPartida: function () { chamar('novaPartida'); },
    atualizar: function (dt) { chamar('atualizar', dt); },
    aoPausar: function (p) { chamar('aoPausar', !!p); },
    descartar: function () { chamar('descartar'); },
    nomes: function () { return lista.map(function (s) { return s.nome; }); },
  };
})();

// ── Sorte: sorteio com semente. O mesmo (a, b, c) devolve sempre a mesma sequência: o pedaço
// (cx, cz) nasce igual em todo aparelho e em toda visita, sem guardar nada no save. ────────────
var Sorte = (function () {
  function de(a, b, c) {
    var h = 2166136261 >>> 0;
    h = Math.imul(h ^ ((a | 0) + 0x9e3779b9), 16777619) >>> 0;
    h = Math.imul(h ^ ((b | 0) + 0x85ebca6b), 16777619) >>> 0;
    h = Math.imul(h ^ ((c | 0) + 0xc2b2ae35), 16777619) >>> 0;
    var s = (h ^ (h >>> 15)) >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  return { de: de };
})();
