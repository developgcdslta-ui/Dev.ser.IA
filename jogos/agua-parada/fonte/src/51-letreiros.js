// Letreiros: todo texto escrito no mundo (fachadas, placas, avisos colados, pichações, letras de lataria) e a
// malha de arame dos alambrados, numa textura só e numa malha só: uma chamada de desenho para o mapa inteiro,
// com o índice refeito quando o jogador anda (o que é miúdo some logo, o nome da loja vai até a névoa).
// A tábua, o poste e o papel de fundo são de Malhas; aqui é só a tinta.
// Quem escreve em quê: fachadas pela chave `p.F.nome` do prédio (LOJAS dá vários nomes ao mesmo uso); placas,
// veículos e contêineres por OBJETOS; cartaz, pichação e número de porta saem sozinhos nas fachadas urbanas.
var Letreiros = (function () {
  var LARG = 2048, ALT = 1024;
  var L = { malha: null, semente: null, lista: [], quads: 0, tela: null, g: null, passos: null, ix: 0, iz: 0, relogio: 0, faixa: '', cx: null, cz: null, ate: null, mostra: 0 };
  // Onde cada desenho mora na textura: [x, y, largura, altura]. Os da Vila e das estradas têm lugar marcado no
  // canto de cima; os das cidades são arrumados em prateleiras por `arrumar`. O que não tem fundo (spray, letra
  // solta, arame) começa com `xis-`.
  var ONDE = {
    mercado: [0, 0, 512, 64], farmacia: [512, 0, 512, 64], policia: [0, 64, 512, 64], escola: [512, 64, 512, 64],
    padaria: [0, 128, 512, 64], borracharia: [512, 128, 512, 64], oficina: [0, 192, 512, 64], posto: [512, 192, 512, 64],
    'placa-0': [0, 256, 256, 128], 'placa-1': [256, 256, 256, 128], 'placa-2': [512, 256, 256, 128], 'placa-3': [768, 256, 256, 128],
    vila: [0, 384, 304, 128], 'aviso-0': [304, 384, 92, 128], 'aviso-1': [396, 384, 92, 128], 'aviso-2': [488, 384, 92, 128], 'aviso-3': [580, 384, 92, 128],
    'xis-0': [672, 384, 128, 128], 'xis-1': [800, 384, 128, 128],
  };
  var FONTE = 'Arial, Helvetica, sans-serif';
  // fundo, tinta, texto, sombra da letra
  var NOMES = {
    mercado: ['#7a4038', '#ecdcae', 'MERCADO DA ZILDA', '#3d1f1b'], farmacia: ['#e2e0d0', '#2f6b45', 'FARMÁCIA', '#b9bfae'], policia: ['#33475a', '#e6e6da', 'POLÍCIA', '#1b2731'],
    escola: ['#4f6a72', '#ece6cf', 'ESCOLA DO ENTRONCAMENTO', '#2a3a40'], padaria: ['#d9c394', '#6b3a24', 'PADARIA', '#b79d6b'], borracharia: ['#2b2f31', '#e0b53a', 'BORRACHARIA', '#121415'],
    oficina: ['#4b5557', '#e4ddc6', 'OFICINA', '#262d2f'], posto: ['#7a4038', '#ecdcae', 'POSTO DO TREVO', '#3d1f1b'],
  };
  // Placas de estrada: [texto, para onde]. As mãos e as distâncias são as do mapa.
  var PLACAS = [
    [['POSTO DO TREVO', '↑'], ['VILA DO ENTRONC.', '↖'], ['SÍTIO', '←']],
    [['DIVISA OESTE', '↑'], ['SÍTIO', '→']],
    [['TREVO 270 m', '↑'], ['VILA', '↖'], ['PONTE CAÍDA', '✕']],
    [['VILA DO ENTRONC.', '↑'], ['BORRACHARIA', '→']],
  ];
  // Avisos: [cor do papel, tarja, linhas]. O tom é o da história: a mineradora garante, o Exército manda sair.
  var AVISOS = [
    ['#e9e4d2', '#2f5f78', 'CMC', ['A ÁGUA', 'É SEGURA', '', 'Água é vida']],
    ['#e6dcb8', '#7a3b2c', 'AVISO', ['COMBOIO', '14', '1 MALA', 'por pessoa']],
    ['#ece9df', '#a03a2c', 'NÃO BEBA', ['da', 'TORNEIRA', 'poço', 'nem rio']],
    ['#ddd6bf', '#3a4a3a', 'EXÉRCITO', ['TODOS', 'EM CASA', 'depois', 'das 18h']],
  ];

  // ── Santa Aurora e o Distrito ──────────────────────────────────────────────────────────────
  // uso → nomes: [nome, linha de baixo, fundo, tinta, sombra, letra (0 bloco, 1 serifa, 2 pincel, 3 estreita), moldura (0 a 4), desenho]
  var LOJAS = {
    bar: [['BAR DO TIÃO', 'fiado só amanhã', '#8a3a2c', '#f0dfb0', '#4a1c16', 0, 1, 'copo'], ['Boteco Só Mais Uma', 'cerveja · torresmo · prosa', '#d8c48c', '#7a2f24', '#b09a62', 2, 2, 'copo'], ['BAR E SINUCA DA NENA', 'mesa boa e conversa ruim', '#2f5a4a', '#ecdcae', '#17332a', 3, 3, 'bola']],
    'padaria-cid': [['Padaria Pão Nosso', 'pão quente às 6 e às 16', '#d9b878', '#6b3218', '#b58f4e', 1, 1, 'pao'], ['PANIFICADORA AURORA', 'broa · sonho · café coado', '#7a4a2a', '#f1dfae', '#43260f', 0, 4, 'pao'], ['Dois Irmãos', 'padaria e confeitaria', '#e4d8bc', '#8a3d2a', '#c3b48e', 2, 2, 'pao']],
    'farmacia-cid': [['DROGARIA SANTA AURORA', 'manipulação · perfumaria', '#e4e2d4', '#2c6a48', '#b8c0ae', 0, 1, 'cruz'], ['Farmácia do Seu Nico', 'aplica-se injeção', '#2f6a50', '#ece8d2', '#173a2b', 1, 3, 'cruz']],
    mercearia: [['MERCEARIA DO ZÉ LINO', 'secos, molhados e notícias', '#c9a04a', '#4a2a16', '#9a7730', 0, 2, 'cesta'], ['Empório da Dalva', 'queijo · doce de leite · fumo', '#6a3f2a', '#ecd9a6', '#3a2014', 1, 1, 'cesta'], ['ARMAZÉM PIRES', 'tem de tudo, se procurar', '#3f5f6e', '#ece2c0', '#20343e', 3, 4, 'cesta']],
    roupas: [['Cidinha Modas', 'feminino · infantil · aviamentos', '#7a4560', '#f0dcd4', '#44243a', 2, 1, 'camisa'], ['VESTE BEM', 'crediário na hora', '#e6dcc4', '#6a3354', '#c0b290', 0, 3, 'camisa'], ['Agulha de Ouro', 'conserto, bainha e fofoca', '#38586a', '#f2dca0', '#1c303c', 1, 4, 'camisa']],
    moveis: [['MÓVEIS SÃO JORGE', 'entrega até na roça', '#5a3f24', '#efd9a0', '#301f10', 0, 4, ''], ['Lar Doce Lar', 'móveis e colchões', '#d2c096', '#5e3a1e', '#a89464', 1, 2, 'casa']],
    ferragens: [['FERRAGENS TEM DE TUDO', 'menos paciência', '#3f474a', '#e8b53c', '#1f2426', 3, 1, 'chave'], ['CASA DO PARAFUSO', 'tintas · canos · ferramentas', '#c8912e', '#2a2520', '#96691c', 0, 3, 'chave']],
    eletronicos: [['ELETRÔNICA FAÍSCA', 'conserta-se rádio e TV', '#2c3f5c', '#f0d25a', '#141f30', 0, 4, 'raio'], ['Som e Imagem', 'antenas · pilhas · discos', '#d4d2c4', '#24476a', '#a8a896', 1, 1, 'raio'], ['ELETRO PAULADA', 'se não ligar, bate do lado', '#8a4a2c', '#f0e2b4', '#4c2614', 3, 3, 'raio']],
    barbearia: [['Barbearia do Adão', 'cabelo, barba e política', '#e2d8c0', '#8a2f2a', '#b9ab88', 1, 4, 'tesoura'], ['NAVALHA DE OURO', 'salão unissex', '#2a2c30', '#d9b04a', '#101214', 3, 1, 'tesoura']],
    papelaria: [['PAPELARIA CADERNETA', 'xerox · livros · presentes', '#3f5a84', '#f0e6c6', '#20304c', 0, 2, 'lapis'], ['Boa Nota', 'material escolar', '#d8c25a', '#3a3a5c', '#a99438', 2, 3, 'lapis']],
    acougue: [['AÇOUGUE BOI FELIZ', 'carne fresca todo dia', '#a03a30', '#f2e6d0', '#5a1c17', 0, 1, 'boi'], ['Boi na Sombra', 'casa de carnes · linguiça', '#ece4d0', '#8e2c26', '#c6b99a', 1, 3, 'boi']],
    deposito: [['DEPÓSITO GERAL', 'carga e descarga', '#55605a', '#e6dcb8', '#2c3430', 3, 1, ''], ['ARMAZÉM 7', 'proibido fumar', '#8f8a78', '#2a2a26', '#6d6858', 3, 3, '']],
    'ferro-velho': [['FERRO-VELHO DO GERALDO', 'compro cobre, bateria e carro batido', '#6a4a30', '#f0c65a', '#38240f', 0, 2, '']],
    'oficina-ind': [['RETÍFICA DO DISTRITO', 'motores · bombas · compressores', '#34424a', '#ecdcb0', '#182228', 3, 4, 'engrenagem'], ['TORNEARIA E SOLDA LIMA', 'peça na medida', '#c0aa78', '#33302a', '#927e50', 3, 1, 'engrenagem']],
  };
  var OFICIAIS = { // uma casa só no mapa; tábua maior
    banco: ['BANCO DO VALE', 'agência Santa Aurora', '#2c4a6a', '#eee6cc', '#142638', 1, 1, 'moeda'], hotel: ['HOTEL MATRIZ', 'quartos · café · banho quente', '#5c2f3a', '#ecd9a4', '#30161d', 1, 4, 'cama'],
    delegacia: ['DELEGACIA DE POLÍCIA', 'Santa Aurora', '#33475a', '#e9e6d8', '#1a2631', 0, 1, 'estrela'], laboratorio: ['CMC · LABORATÓRIO DE ÁGUAS', 'análise e controle de qualidade', '#e2e4dc', '#2f5f78', '#b6bfbc', 3, 3, 'gota'],
    prefeitura: ['PREFEITURA MUNICIPAL', 'de Santa Aurora', '#dcd5bd', '#3f4a34', '#b0a888', 1, 1, 'brasao'], 'escritorio-cmc': ['CMC · ESCRITÓRIO CENTRAL', 'Companhia Mineradora Corisco', '#2f5f78', '#eef0e6', '#17323f', 0, 3, 'gota'],
    supermercado: ['SUPERMERCADO AURORA', 'preço baixo de sol a sol', '#b8472a', '#f6e6b0', '#6a2413', 0, 2, 'sol'], hospital: ['HOSPITAL SANTA AURORA', 'pronto-socorro 24 horas', '#e6e5da', '#2f6a5c', '#bcc4b6', 0, 1, 'cruz'],
    rodoviaria: ['TERMINAL RODOVIÁRIO', 'Santa Aurora', '#3a5a44', '#efe4be', '#1c3024', 3, 1, 'onibus'], bombeiros: ['CORPO DE BOMBEIROS', '3º pelotão · Santa Aurora', '#9a2f26', '#f2e2b8', '#541610', 0, 1, 'chama'],
    'posto-aurora': ['POSTO AURORA', 'troca de óleo · borracheiro', '#c98a2a', '#2e2a26', '#94631a', 0, 2, 'sol'], 'posto-distrito': ['POSTO DO DISTRITO', 'diesel · lavagem · balança', '#3f6a6a', '#f0e6c0', '#1e3838', 0, 4, ''],
    comando: ['CENTRO DE COMANDO', 'Zona de Quarentena do Corisco', '#474e35', '#e4dfc4', '#262b1b', 3, 1, 'estrela'],
  };
  var ESQUINAS = ['AV. AURORA', 'RUA DA MATRIZ', 'RUA DO MIRANTE', 'RUA DA ESTAÇÃO', 'RUA DAS FLORES', 'RUA DO COMÉRCIO'];
  // Cartazes de poste e de muro: [papel, tarja, título, linhas, desenho]. CMC, Exército, moradores.
  var CARTAZES = [
    ['#e4e8e0', '#2f5f78', 'CMC', ['ÁGUA 100%', 'TRATADA', 'beba sem medo', 'Água é vida'], 'gota'],
    ['#dcd8c0', '#3a4a3a', 'EXÉRCITO', ['COMBOIO', 'ÀS 6 H', 'Praça da', 'MATRIZ'], ''],
    ['#e6d8a8', '#8a2f22', 'PERIGO', ['ÁREA', 'FECHADA', 'risco de', 'contágio'], ''],
    ['#ece6d6', '#5a4a3a', 'PROCURA-SE', ['', '', 'DONA CIDA', 'casaco verde'], 'rosto'],
    ['#e8e2ce', '#4a3a4a', 'PROCURA-SE', ['', '', 'RAIMUNDO', 'foi buscar água'], 'rosto2'],
    ['#efe6b4', '#6a5a2a', 'TROCO', ['GERADOR', 'por água', 'DE CHUVA', 'casa azul'], ''],
    ['#e2dfd2', '#96301f', 'NÃO FERVA', ['FERVER', 'NÃO TIRA', 'só chuva', 'e filtro'], ''],
    ['#e3b64c', '#5a2430', 'BAILE', ['FORRÓ DO', 'ZÉ GAITA', 'sábado, 21 h', 'no Clube'], ''],
    ['#dfe4da', '#2f5f78', 'CMC', ['CADASTRO', 'DE ÁGUA', '1 galão por', 'família'], ''],
    ['#ece9df', '#3a4a3a', 'AVISO', ['NÃO HÁ', 'VAGAS', 'no hospital', 'VOLTE'], ''],
  ];
  var FRASES = [['NÃO BEBE', '#b03a22'], ['CMC MENTIU', '#232529'], ['TEM ÁGUA LIMPA', '#2f6f8a'], ['A ÁGUA ANDA', '#a8341f'], ['NINGUÉM VEIO', '#2a2c30'], ['DEUS TE GUARDE', '#d8d2be'], ['VOLTO JÁ · ANA', '#3f6a4a']];

  // Tamanho de cada desenho novo; o lugar quem dá é `arrumar`, uma vez.
  (function arrumar() {
    var I = [], k, i, j, LIVRE = [[0, 512, LARG, ALT], [1024, 0, LARG, 512], [932, 384, 1024, 512]], fila = []; // fila: [x, y, x final, altura]
    for (k in OFICIAIS) I.push(k === 'comando' ? [k, 300, 38] : [k, 408, 52]); // a textura está cheia: a do comando só cabe menor
    for (k in LOJAS) for (i = 0; i < LOJAS[k].length; i++) I.push([k + '-' + i, 320, 38]);
    for (i = 0; i < CARTAZES.length; i++) I.push(['cartaz-' + i, 92, 128]);
    for (i = 0; i < ESQUINAS.length; i++) I.push(['esquina-' + i, 160, 46]);
    for (i = 0; i < FRASES.length; i++) I.push(['xis-f' + i, 204, 50]);
    for (i = 0; i < 10; i++) I.push(['xis-n' + i, 22, 32]);
    I.push(['placa-cidade-0', 304, 124], ['placa-cidade-1', 304, 124], ['placa-distrito', 304, 124], ['outdoor-0', 280, 135], ['outdoor-1', 280, 135], ['xis-seta', 100, 50], ['xis-pare', 128, 46], ['xis-cmc', 180, 90], ['xis-cmcv', 55, 184], ['perigo', 78, 52], ['naoentre', 128, 84],
      ['xis-ambulancia', 180, 28], ['xis-policia', 180, 38], ['xis-potavel', 224, 28], ['xis-viacao', 224, 28], ['itinerario', 180, 38], ['banca', 256, 38], ['triagem', 224, 38], ['xis-vale', 256, 50], ['xis-tela', 200, 184], ['xis-farpado', 200, 28]);
    I.sort(function (a, b) { return b[2] - a[2] || b[1] - a[1]; });
    for (i = 0; i < I.length; i++) { // do mais alto ao mais baixo, na primeira prateleira em que couber
      var w = I[i][1], h = I[i][2], f = null;
      for (j = 0; j < fila.length && !f; j++) if (fila[j][3] >= h && fila[j][0] + w <= fila[j][2]) f = fila[j];
      for (j = 0; j < LIVRE.length && !f; j++) { var a = LIVRE[j]; if (a[0] + w <= a[2] && a[1] + h <= a[3]) { fila.push(f = [a[0], a[1], a[2], h]); a[1] += h + 4; } }
      if (!f) throw new Error('textura dos letreiros cheia: ' + I[i][0]);
      ONDE[I[i][0]] = [f[0], f[1], w, h]; if (f[3] - h > 34) LIVRE.push([f[0], f[1] + h + 4, f[0] + w, f[1] + f[3]]); f[0] += w + 4; // a sobra embaixo do baixinho também serve
    }
  })();

  // ── a pintura ──────────────────────────────────────────────────────────────────────────────
  var LETRAS = ['900 #px Arial, Helvetica, sans-serif', 'italic 700 #px Georgia, "Noto Serif", "Times New Roman", serif', 'italic 700 #px "Dancing Script", "Comic Sans MS", "Brush Script MT", cursive', '900 #px "Arial Narrow", "Roboto Condensed", sans-serif-condensed, Arial, sans-serif'];
  /** A pintura em tarefas curtas: a primeira cria a tela, a última devolve a textura pronta em L.tela. */
  function tarefas() {
    var c, g, s, k, T = [];
    // cabe na largura; `estica` desfaz a proporção da tábua
    function texto(t, x, y, larg, alt, cor, estica, letra) {
      g.save(); g.translate(x, y); g.font = letra ? LETRAS[letra].replace('#', alt) : '900 ' + alt + 'px ' + FONTE; var w = g.measureText(t).width * (estica || 1); g.scale((estica || 1) * Math.min(1, larg / w), 1); g.fillStyle = cor; g.fillText(t, 0, 0); g.restore();
    }
    function gastar(x, y, w, h, cor, n) { g.fillStyle = cor; for (var a = 0; a < n; a++) { g.globalAlpha = 0.05 + s() * 0.16; var l = 6 + s() * 60; g.fillRect(x + s() * w, y + s() * h, Math.min(l, 40), 1 + s() * 3); } g.globalAlpha = 1; for (a = 0; a < n / 3; a++) { g.globalAlpha = 0.1; var X = x + s() * w; g.fillRect(X, y, 2 + s() * 4, h * (0.3 + s() * 0.7)); } g.globalAlpha = 1; }
    /** Desenha dentro do lugar `q`; com (dw, dh), num papel desse tamanho que é encolhido para caber. */
    function dentro(q, fn, dw, dh) { g.save(); g.beginPath(); g.rect(q[0], q[1], q[2], q[3]); g.clip(); g.translate(q[0], q[1]); if (dw) g.scale(q[2] / dw, q[3] / dh); fn(dw || q[2], dh || q[3]); g.restore(); }
    T.push(function () { c = document.createElement('canvas'); c.width = LARG; c.height = ALT; g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; s = Sorte.de(47, 3); });
    T.push(function () { var q, i, j;
      for (k in NOMES) {
        q = ONDE[k]; var N = NOMES[k], larga = k === 'oficina' || k === 'borracharia'; g.fillStyle = N[0]; g.fillRect(q[0], q[1], q[2], q[3]);
        g.strokeStyle = N[1]; g.lineWidth = 3; g.globalAlpha = 0.75; g.strokeRect(q[0] + 5, q[1] + 5, q[2] - 10, q[3] - 10); g.globalAlpha = 1;
        texto(N[2], q[0] + q[2] / 2 + 3, q[1] + 36, q[2] - 44, 46, N[3], larga ? 1.35 : 1); texto(N[2], q[0] + q[2] / 2, q[1] + 34, q[2] - 44, 46, N[1], larga ? 1.35 : 1);
        if (k === 'farmacia' || k === 'policia') for (i = 0; i < 2; i++) { var cx = q[0] + (i ? q[2] - 56 : 56), cy = q[1] + 32; g.fillStyle = N[1]; if (k === 'farmacia') { g.fillRect(cx - 6, cy - 18, 12, 36); g.fillRect(cx - 18, cy - 6, 36, 12); } else { g.beginPath(); for (j = 0; j < 10; j++) { var ra = j % 2 ? 8 : 19, an = -Math.PI / 2 + j * Math.PI / 5; g.lineTo(cx + Math.cos(an) * ra, cy + Math.sin(an) * ra); } g.fill(); } }
        gastar(q[0], q[1], q[2], q[3], '#5b4a38', 26); gastar(q[0], q[1], q[2], q[3], '#d8d0bb', 12);
      }
      for (i = 0; i < 4; i++) {
        q = ONDE['placa-' + i]; g.fillStyle = '#3f6148'; g.fillRect(q[0], q[1], q[2], q[3]); g.strokeStyle = '#dcd9c8'; g.lineWidth = 4; g.strokeRect(q[0] + 5, q[1] + 5, q[2] - 10, q[3] - 10);
        var P = PLACAS[i], n = P.length, al = n > 2 ? 27 : 32;
        for (j = 0; j < n; j++) { var y = q[1] + 128 * (j + 0.5 + (n > 2 ? 0.05 - j * 0.05 : 0.06 - j * 0.12)) / n; texto(P[j][0], q[0] + 108, y, 186, al, '#ecead9'); seta(q[0] + 228, y, P[j][1], al * 0.46); }
        if (i === 2) { g.strokeStyle = '#8e2f22'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(q[0] + 14, q[1] + 104); g.lineTo(q[0] + 204, q[1] + 99); g.stroke(); }
        gastar(q[0], q[1], q[2], q[3], '#6b4a30', 22);
      }
      function seta(x, y, qual, r) {
        g.save(); g.translate(x, y); g.strokeStyle = qual === '✕' ? '#d8553f' : '#ecead9'; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.beginPath();
        if (qual === '✕') { g.moveTo(-r * 0.8, -r * 0.8); g.lineTo(r * 0.8, r * 0.8); g.moveTo(r * 0.8, -r * 0.8); g.lineTo(-r * 0.8, r * 0.8); }
        else { g.rotate({ '↑': 0, '↖': -Math.PI / 4, '←': -Math.PI / 2, '→': Math.PI / 2 }[qual]); g.moveTo(0, r); g.lineTo(0, -r); g.moveTo(-r * 0.65, -r * 0.3); g.lineTo(0, -r); g.lineTo(r * 0.65, -r * 0.3); }
        g.stroke(); g.restore();
      }
      q = ONDE.vila; g.fillStyle = '#4f6b50'; g.fillRect(q[0], q[1], q[2], q[3]); texto('VILA DO', q[0] + 152, q[1] + 24, 270, 24, '#ecead9'); texto('ENTRONCAMENTO', q[0] + 152, q[1] + 58, 278, 40, '#f0e6bd');
      g.fillStyle = '#ecead9'; g.fillRect(q[0] + 26, q[1] + 81, 252, 2); texto('BEM-VINDO · 312 MORADORES', q[0] + 152, q[1] + 100, 256, 19, '#ecead9'); // alguém corrigiu a conta
      g.strokeStyle = '#a5321f'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(q[0] + 134, q[1] + 106); g.lineTo(q[0] + 172, q[1] + 93); g.stroke(); texto('0', q[0] + 153, q[1] + 116, 30, 22, '#c23c26');
      gastar(q[0], q[1], q[2], q[3], '#4a3b2a', 26);
      for (i = 0; i < 4; i++) {
        q = ONDE['aviso-' + i]; var A = AVISOS[i]; g.fillStyle = A[0]; g.beginPath(); g.moveTo(q[0] + 4, q[1] + 3); g.lineTo(q[0] + 88, q[1] + 5); g.lineTo(q[0] + 89, q[1] + 112); g.lineTo(q[0] + 74, q[1] + 125); g.lineTo(q[0] + 3, q[1] + 124); g.fill();
        g.fillStyle = A[1]; g.fillRect(q[0] + 9, q[1] + 10, 73, 24); texto(A[2], q[0] + 46, q[1] + 23, 66, 18, '#f3eedd');
        for (j = 0; j < 4; j++) if (A[3][j]) texto(A[3][j], q[0] + 46, q[1] + 47 + j * 21, 74, /[a-zé]/.test(A[3][j]) ? 14 : 20, '#2c2a26');
        gastar(q[0] + 6, q[1] + 6, 78, 112, '#7a6242', 10);
      }
      for (i = 0; i < 2; i++) { // spray: o X e o que quem passou achou lá dentro
        q = ONDE['xis-' + i]; g.strokeStyle = g.fillStyle = i ? '#a83424' : '#b8401f'; g.lineCap = 'round'; g.lineWidth = 12; g.beginPath(); g.moveTo(q[0] + 24, q[1] + 14); g.lineTo(q[0] + 100, q[1] + 84); g.moveTo(q[0] + 102, q[1] + 16); g.lineTo(q[0] + 27, q[1] + 82); g.stroke();
        if (i) { g.lineWidth = 7; g.beginPath(); g.arc(q[0] + 64, q[1] + 49, 45, 0.3, Math.PI * 2); g.stroke(); }
        for (j = 0; j < 3; j++) g.fillRect(q[0] + [30, 66, 96][j], q[1] + [80, 52, 82][j], 3, 12 + j * 5); // escorrido
        texto(i ? 'SEM ÁGUA' : 'VAZIA', q[0] + 64, q[1] + 112, 116, 26, i ? '#a83424' : '#b8401f');
      }
    });
    // fachadas
    Object.keys(LOJAS).forEach(function (u) { T.push(function () { for (var i = 0; i < LOJAS[u].length; i++) fachada(ONDE[u + '-' + i], LOJAS[u][i]); }); });
    T.push(function () { var n = 0; for (k in OFICIAIS) if (n++ < 6) fachada(ONDE[k], OFICIAIS[k]); }, function () { var n = 0; for (k in OFICIAIS) if (n++ >= 6) fachada(ONDE[k], OFICIAIS[k]); });
    function fachada(q, N) {
      dentro(q, function (w, h) {
        var i, e = h / 48, x0 = N[7] ? 50 * e : 10 * e, lw = w - x0 - 12 * e, mx = x0 + lw / 2, sub = N[1], my = sub ? h * 0.41 : h * 0.52, al = (sub ? 27 : 34) * e;
        g.fillStyle = N[2]; g.fillRect(0, 0, w, h);
        g.globalAlpha = 0.12; g.fillStyle = N[4]; for (i = 0; i < 5; i++) g.fillRect(0, (i + 0.5) * h / 5 + (s() - 0.5) * 6, w, 1.5 * e); g.globalAlpha = 1; // pinceladas
        g.strokeStyle = g.fillStyle = N[3]; g.lineWidth = 2 * e;
        if (N[6] === 1) { g.globalAlpha = 0.8; g.strokeRect(3.5 * e, 3.5 * e, w - 7 * e, h - 7 * e); g.globalAlpha = 1; }
        else if (N[6] === 2) { g.globalAlpha = 0.85; g.fillRect(0, 0, w, 3.5 * e); g.fillRect(0, h - 3.5 * e, w, 3.5 * e); g.globalAlpha = 1; }
        else if (N[6] === 3) { g.globalAlpha = 0.9; g.beginPath(); g.moveTo(w, 0); g.lineTo(w - 26 * e, 0); g.lineTo(w - 8 * e, h); g.lineTo(w, h); g.fill(); g.globalAlpha = 1; lw -= 14 * e; mx -= 7 * e; }
        else if (N[6] === 4) { g.globalAlpha = 0.8; g.strokeRect(3 * e, 3 * e, w - 6 * e, h - 6 * e); g.lineWidth = e; g.strokeRect(6.5 * e, 6.5 * e, w - 13 * e, h - 13 * e); g.globalAlpha = 1; }
        if (N[7]) { g.save(); g.translate(27 * e, h / 2); g.scale(e, e); desenho(N[7], N[3], N[2]); g.restore(); }
        texto(N[0], mx + 1.6 * e, my + 1.8 * e, lw, al, N[4], 1, N[5]); texto(N[0], mx, my, lw, al, N[3], 1, N[5]);
        if (sub) texto(sub, mx, h * 0.795, lw * 0.92, 10.5 * e, N[3], 1, 0);
        gastar(0, 0, w, h, '#4a3a2a', 16); gastar(0, 0, w, h, '#d8d0bb', 8);
        g.fillStyle = '#5a3a22'; for (i = 0; i < 3; i++) { g.globalAlpha = 0.22; var X = s() * w; g.fillRect(X, 0, 2 + s() * 3, h * (0.3 + s() * 0.6)); } g.globalAlpha = 1; // ferrugem dos pregos
      });
    }
    /** Desenhos de tinta, num quadrado de 36 px com o centro em (0, 0). */
    function desenho(qual, A, B) {
      var i, a; g.fillStyle = g.strokeStyle = A; g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'; g.beginPath();
      if (qual === 'copo') { g.moveTo(-9, -13); g.lineTo(9, -13); g.lineTo(6, 14); g.lineTo(-6, 14); g.fill(); g.fillStyle = B; g.fillRect(-5, -5, 10, 2); }
      else if (qual === 'bola') { g.arc(0, 0, 14, 0, 7); g.fill(); g.beginPath(); g.fillStyle = B; g.arc(0, 0, 7, 0, 7); g.fill(); texto('8', 0, 1, 12, 13, A); }
      else if (qual === 'pao') { g.ellipse(0, 0, 17, 9, -0.35, 0, 7); g.fill(); g.strokeStyle = B; g.lineWidth = 2.5; for (i = -1; i < 2; i++) { g.beginPath(); g.moveTo(i * 8 - 2, 5 - i * 3); g.lineTo(i * 8 + 3, -5 - i * 3); g.stroke(); } }
      else if (qual === 'cruz') { g.fillRect(-5, -15, 10, 30); g.fillRect(-15, -5, 30, 10); }
      else if (qual === 'cesta') { g.moveTo(-15, -2); g.lineTo(15, -2); g.lineTo(10, 14); g.lineTo(-10, 14); g.fill(); g.beginPath(); g.arc(0, -1, 11, Math.PI, 0); g.stroke(); }
      else if (qual === 'camisa') { g.moveTo(-6, -13); g.lineTo(-17, -6); g.lineTo(-12, 2); g.lineTo(-8, 0); g.lineTo(-8, 14); g.lineTo(8, 14); g.lineTo(8, 0); g.lineTo(12, 2); g.lineTo(17, -6); g.lineTo(6, -13); g.quadraticCurveTo(0, -7, -6, -13); g.fill(); }
      else if (qual === 'casa') { g.moveTo(-16, 0); g.lineTo(0, -14); g.lineTo(16, 0); g.lineTo(11, 0); g.lineTo(11, 14); g.lineTo(-11, 14); g.lineTo(-11, 0); g.fill(); g.fillStyle = B; g.fillRect(-3, 4, 6, 10); }
      else if (qual === 'chave') { g.lineWidth = 7; g.moveTo(-10, 11); g.lineTo(7, -7); g.stroke(); g.lineWidth = 4.5; g.beginPath(); g.arc(9, -9, 6.5, -0.2, 4.9); g.stroke(); }
      else if (qual === 'raio') { g.moveTo(4, -16); g.lineTo(-10, 3); g.lineTo(-1, 3); g.lineTo(-5, 16); g.lineTo(10, -4); g.lineTo(1, -4); g.fill(); }
      else if (qual === 'tesoura') { g.moveTo(-8, -15); g.lineTo(6, 6); g.moveTo(8, -15); g.lineTo(-6, 6); g.stroke(); g.beginPath(); g.arc(-8, 11, 5, 0, 7); g.stroke(); g.beginPath(); g.arc(8, 11, 5, 0, 7); g.stroke(); }
      else if (qual === 'lapis') { g.rotate(0.7); g.fillRect(-4, -14, 8, 22); g.beginPath(); g.moveTo(-4, 10); g.lineTo(4, 10); g.lineTo(0, 17); g.fill(); }
      else if (qual === 'boi') { g.ellipse(0, 3, 9, 12, 0, 0, 7); g.fill(); g.lineWidth = 4; g.beginPath(); g.moveTo(-8, -5); g.quadraticCurveTo(-17, -6, -15, -15); g.moveTo(8, -5); g.quadraticCurveTo(17, -6, 15, -15); g.stroke(); g.fillStyle = B; g.fillRect(-5, 9, 3, 3); g.fillRect(2, 9, 3, 3); }
      else if (qual === 'engrenagem' || qual === 'sol') { for (i = 0; i < 8; i++) { a = i * Math.PI / 4; g.save(); g.rotate(a); g.fillRect(-3, -17, 6, qual === 'sol' ? 5 : 9); g.restore(); } g.arc(0, 0, qual === 'sol' ? 9 : 11, 0, 7); g.fill(); if (qual !== 'sol') { g.fillStyle = B; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); } }
      else if (qual === 'moeda') { g.arc(0, 0, 14, 0, 7); g.stroke(); texto('V', 0, 1, 20, 20, A, 1, 1); }
      else if (qual === 'cama') { g.fillRect(-16, -8, 3.5, 20); g.fillRect(-16, 2, 32, 6); g.fillRect(12.5, 0, 3.5, 12); g.fillRect(-11, -3, 9, 4); }
      else if (qual === 'estrela' || qual === 'brasao') { if (qual === 'brasao') { g.moveTo(-14, -14); g.lineTo(14, -14); g.quadraticCurveTo(14, 8, 0, 16); g.quadraticCurveTo(-14, 8, -14, -14); g.stroke(); g.beginPath(); } for (i = 0; i < 10; i++) { var r = (i % 2 ? 6 : 14) * (qual === 'brasao' ? 0.55 : 1); a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r - (qual === 'brasao' ? 1 : 0)); } g.fill(); }
      else if (qual === 'gota') { g.moveTo(0, -16); g.quadraticCurveTo(12, 0, 11, 6); g.arc(0, 5, 11, 0.1, Math.PI - 0.1); g.quadraticCurveTo(-12, 0, 0, -16); g.fill(); g.strokeStyle = B; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 5, 6, 0.6, 1.9); g.stroke(); }
      else if (qual === 'onibus') { g.fillRect(-16, -11, 32, 20); g.fillStyle = B; for (i = 0; i < 4; i++) g.fillRect(-13 + i * 7, -7, 5, 6); g.fillStyle = A; g.arc(-9, 10, 4, 0, 7); g.arc(9, 10, 4, 0, 7); g.fill(); }
      else if (qual === 'chama') { g.moveTo(0, -17); g.quadraticCurveTo(14, -2, 10, 8); g.quadraticCurveTo(6, 16, 0, 16); g.quadraticCurveTo(-8, 16, -10, 7); g.quadraticCurveTo(-10, -1, -4, -5); g.quadraticCurveTo(-1, -9, 0, -17); g.fill(); g.fillStyle = B; g.beginPath(); g.ellipse(0, 9, 4, 6, 0, 0, 7); g.fill(); }
      else if (qual === 'rosto' || qual === 'rosto2') { g.arc(0, -4, 8, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 16, 15, 11, 0, Math.PI, 0); g.fill(); g.beginPath(); if (qual === 'rosto') { g.arc(0, -11, 6, 0, 7); g.arc(0, -5, 9.5, Math.PI, 0); } else g.fillRect(-11, -11, 22, 3), g.fillRect(-7, -17, 14, 7); g.fill(); }
    }
    // cartazes
    T.push(function () {
      CARTAZES.forEach(function (A, i) { dentro(ONDE['cartaz-' + i], function () {
        g.fillStyle = A[0]; g.beginPath(); g.moveTo(2, 4); g.lineTo(88, 2); g.lineTo(90, i % 3 ? 126 : 108); if (i % 3 === 0) g.lineTo(76, 125); g.lineTo(4, 124); g.fill();
        g.fillStyle = A[1]; g.fillRect(7, 9, 78, 23); texto(A[2], 46, 21, 72, 17, '#f4efdf');
        if (A[4] === 'gota') { g.save(); g.globalAlpha = 0.28; g.translate(46, 78); g.scale(2.1, 2.1); desenho('gota', A[1], A[0]); g.restore(); }
        else if (A[4]) { g.fillStyle = '#c9c2ae'; g.fillRect(24, 36, 44, 42); g.save(); g.beginPath(); g.rect(24, 36, 44, 42); g.clip(); g.translate(46, 58); desenho(A[4], '#4a453d', '#c9c2ae'); g.restore(); }
        for (var j = 0; j < 4; j++) if (A[3][j]) texto(A[3][j], 46, 47 + j * 21, 77, /[a-zé]/.test(A[3][j]) ? 14 : 19, '#26241f');
        gastar(5, 5, 80, 114, '#7a6242', 9);
      }); });
    });
    // spray
    function spray(q, t, cor, letra) {
      dentro(q, function (w, h) {
        g.translate(w / 2, h * 0.46); g.rotate((s() - 0.5) * 0.05); g.lineJoin = g.lineCap = 'round'; g.font = 'italic ' + LETRAS[3].replace('#', Math.round(h * 0.7)); if ('letterSpacing' in g) g.letterSpacing = '2px'; var e = Math.min(1, (w - 16) / g.measureText(t).width);
        g.scale(e, 1); g.fillStyle = g.strokeStyle = cor; g.lineWidth = 1.6; g.strokeText(t, 0, 0); g.fillText(t, 0, 0); var m = g.measureText(t).width / 2;
        for (var i = 0; i < 9; i++) { var x = (s() * 2 - 1) * m * 0.95; g.fillRect(x, h * 0.05, 2.2, h * (0.18 + s() * 0.32)); } // escorrido
      });
    }
    T.push(function () {
      FRASES.forEach(function (F, i) { spray(ONDE['xis-f' + i], F[0], F[1]); });
      dentro(ONDE['xis-seta'], function () { g.strokeStyle = g.fillStyle = '#2f6f8a'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 11; g.beginPath(); g.moveTo(12, 34); g.quadraticCurveTo(60, 22, 108, 28); g.moveTo(82, 10); g.lineTo(112, 28); g.lineTo(86, 50); g.stroke(); g.fillRect(40, 30, 3, 26); g.fillRect(90, 40, 3, 18); }, 128, 64);
      for (var i = 0; i < 10; i++) { k = ONDE['xis-n' + i]; texto('' + i, k[0] + 11 + 1, k[1] + 17 + 1, 20, 31, '#2a2c30'); texto('' + i, k[0] + 11, k[1] + 17, 20, 31, '#e6dfca'); }
      // marcas da CMC: gota e letras, clara, para lataria
      dentro(ONDE['xis-cmc'], function () { g.save(); g.translate(32, 50); g.scale(1.75, 2.0); desenho('gota', '#e4e6dc', '#4a6a7a'); g.restore(); texto('CMC', 124, 44, 122, 66, '#e4e6dc'); g.fillStyle = '#e4e6dc'; g.fillRect(64, 76, 120, 6); }, 192, 96);
      dentro(ONDE['xis-cmcv'], function () { for (var j = 0; j < 3; j++) texto('CMC'[j], 30, 36 + j * 64, 56, 72, '#ded6c0'); }, 60, 200);
      texto('PARE', ONDE['xis-pare'][0] + 64, ONDE['xis-pare'][1] + 25, 124, 46, '#ece6d6');
      [['xis-ambulancia', 'AMBULÂNCIA', '#a53a24', 0], ['xis-policia', 'POLÍCIA', '#ece8da', 0], ['xis-potavel', 'ÁGUA POTÁVEL', '#2f5468', 3], ['xis-viacao', 'VIAÇÃO AURORA', '#6a3028', 1], ['xis-vale', 'CORISCO CARGAS', '#dcd8c8', 3]].forEach(function (D) { var q = ONDE[D[0]]; texto(D[1], q[0] + q[2] / 2, q[1] + q[3] / 2 + 1, q[2] - 6, Math.round(q[3] * 0.92), D[2], 1, D[3]); });
    });
    // tábuas, placas e painéis
    T.push(function () {
      ESQUINAS.forEach(function (n, i) { dentro(ONDE['esquina-' + i], function (w, h) { g.fillStyle = '#274a70'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e6e4d8'; g.lineWidth = 1.5; g.strokeRect(2.5, 2.5, w - 5, h - 5); texto(n, w / 2, 19, w - 14, 23, '#f0eee2', 1, 3); g.fillStyle = '#e6e4d8'; g.fillRect(12, 32, w - 24, 1); texto('CENTRO · SANTA AURORA', w / 2, 38, w - 28, 8, '#e6e4d8'); gastar(0, 0, w, h, '#6b4a30', 9); }); });
      dentro(ONDE.perigo, function (w, h) { g.fillStyle = '#d2a52c'; g.fillRect(0, 0, w, h); g.fillStyle = '#22231f'; g.fillRect(3, 3, w - 6, 18); texto('PERIGO', w / 2, 13, 80, 16, '#e8b93a'); g.save(); g.translate(20, 42); g.scale(1.05, 1.05); desenho('raio', '#22231f', '#d2a52c'); g.restore(); texto('ALTA', 62, 34, 54, 17, '#22231f'); texto('TENSÃO', 62, 51, 56, 17, '#22231f'); gastar(0, 0, w, h, '#6b4a30', 8); }, 96, 64);
      dentro(ONDE.naoentre, function (w, h) { g.fillStyle = '#e2dcc6'; g.fillRect(0, 0, w, h); g.fillStyle = '#a03426'; g.fillRect(0, 0, w, 30); texto('EXÉRCITO', w / 2, 16, 110, 22, '#f2ead2'); texto('NÃO', w / 2, 44, 110, 26, '#26241f'); texto('ULTRAPASSE', w / 2, 68, 116, 23, '#26241f'); gastar(0, 0, w, h, '#6b4a30', 10); });
      dentro(ONDE.itinerario, function (w, h) { g.fillStyle = '#14171a'; g.fillRect(0, 0, w, h); texto('102', 28, h / 2 + 1, 40, 25, '#e0b84a'); texto('MIRANTE', 116, h / 2 + 1, 128, 27, '#e0b84a', 1, 3); }, 192, 40);
      dentro(ONDE.banca, function (w, h) { g.fillStyle = '#c89a34'; g.fillRect(0, 0, w, h); texto('BANCA DO NONÔ', w / 2, 17, 236, 25, '#5a231c'); texto('jornais · revistas · fumo · bala', w / 2, 33, 200, 10, '#5a231c'); gastar(0, 0, w, h, '#4a3a2a', 14); }, 256, 40);
      dentro(ONDE.triagem, function (w, h) { g.fillStyle = '#e4dfcc'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f6a5c'; g.fillRect(0, 0, 40, h); g.save(); g.translate(20, h / 2); desenho('cruz', '#e4dfcc', '#2f6a5c'); g.restore(); texto('TRIAGEM', 146, 18, 196, 29, '#2a3a34'); texto('fila única · traga documento', 146, 36, 190, 10, '#2a3a34'); gastar(0, 0, w, h, '#4a3a2a', 14); }, 256, 44);
      [0, 1].forEach(function (i) { dentro(ONDE['placa-cidade-' + i], function (w, h) {
        g.fillStyle = i ? '#46664a' : '#35586e'; g.fillRect(0, 0, w, h); g.save(); g.translate(40, 48); g.scale(1.7, 1.7); desenho('sol', '#e6b648', '#35586e'); g.restore(); g.fillStyle = '#e6b648'; g.fillRect(8, 72, 64, 4);
        texto(i ? 'você está em' : 'bem-vindo a', 188, 20, 200, 18, '#f0ead4', 1, 1); texto('SANTA AURORA', 186, 52, 218, 40, '#f3e6b4'); g.fillStyle = '#f0ead4'; g.fillRect(80, 76, 212, 2); texto(i ? 'capital da água boa' : 'terra da água boa', 186, 92, 206, 19, '#f0ead4', 1, 1);
        if (!i) texto('24.318 HABITANTES', 152, 114, 220, 12, '#f0ead4');
        g.strokeStyle = '#b0331f'; g.lineCap = 'round'; g.lineWidth = 4; g.beginPath(); if (i) { g.moveTo(146, 99); g.lineTo(276, 88); g.stroke(); texto('NÃO ENTRE', 186, 111, 200, 20, '#d0452c'); } else { g.moveTo(98, 116); g.lineTo(150, 111); g.stroke(); }
        gastar(0, 0, w, h, '#4a3b2a', 26);
      }); });
      dentro(ONDE['placa-distrito'], function (w, h) { g.fillStyle = '#4a4f52'; g.fillRect(0, 0, w, h); g.fillStyle = '#d2a52c'; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8); texto('DISTRITO', w / 2, 33, 280, 38, '#f0e6c0'); texto('INDUSTRIAL', w / 2, 69, 280, 38, '#f0e6c0'); texto('Prefeitura e CMC: o progresso passa aqui', w / 2, 100, 276, 14, '#e0dcc8'); gastar(0, 0, w, h, '#4a3b2a', 26); });
    });
    T.push(function () { // painéis da beira da rua
      dentro(ONDE['outdoor-0'], function (w, h) {
        g.fillStyle = '#a9c4c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#5f8a6a'; g.beginPath(); g.moveTo(0, 118); g.quadraticCurveTo(80, 84, 170, 112); g.quadraticCurveTo(240, 92, w, 108); g.lineTo(w, h); g.lineTo(0, h); g.fill();
        g.save(); g.translate(62, 78); g.scale(3.9, 3.9); desenho('gota', '#2f6f94', '#e8f0ee'); g.restore(); g.fillStyle = '#eef4f0'; g.beginPath(); g.arc(50, 88, 5, 0, 7); g.arc(76, 88, 5, 0, 7); g.fill(); // a gota que sorri
        texto('ÁGUA É VIDA.', 212, 42, 196, 40, '#1f4a62'); texto('A NOSSA É SEGURA.', 212, 76, 190, 24, '#1f4a62'); g.fillStyle = '#1f4a62'; g.fillRect(126, 100, 178, 32); texto('CMC', 158, 117, 56, 26, '#f0ead4'); texto('Companhia Mineradora Corisco', 242, 117, 112, 12, '#f0ead4');
        g.fillStyle = '#c9bfa4'; g.beginPath(); g.moveTo(w, 0); g.lineTo(w - 40, 0); g.lineTo(w - 26, 18); g.lineTo(w - 12, 26); g.lineTo(w, 60); g.fill(); gastar(0, 0, w, h, '#5a4a34', 34);
      }, 320, 154);
      dentro(ONDE['outdoor-1'], function (w, h) {
        g.fillStyle = '#d9b45a'; g.fillRect(0, 0, w, h); g.save(); g.translate(70, 72); g.scale(3.2, 3.2); desenho('copo', '#7a3a22', '#f0dfb0'); g.restore(); texto('Guaraná Serrinha', 210, 44, 200, 40, '#6a2a1c', 1, 2); texto('GELADO É OUTRA COISA', 210, 84, 196, 20, '#6a2a1c'); 
        g.fillStyle = '#b8ab8c'; [[0, 96, 90, 154], [90, 118, 150, 154], [232, 0, 320, 36], [282, 36, 320, 120]].forEach(function (r) { g.beginPath(); g.moveTo(r[0], r[1] + 6); g.lineTo((r[0] + r[2]) / 2, r[1] - 4); g.lineTo(r[2], r[1] + 8); g.lineTo(r[2] - 6, r[3]); g.lineTo(r[0] + 4, r[3] - 5); g.fill(); }); gastar(0, 0, w, h, '#5a4a34', 40);
        g.save(); g.translate(170, 122); g.rotate(-0.05); g.font = 'italic ' + LETRAS[3].replace('#', 31); g.fillStyle = g.strokeStyle = '#a8301c'; g.lineWidth = 3; g.lineJoin = 'round'; g.fillText('CADÊ O EXÉRCITO?', 0, 0); g.restore();
      }, 320, 154);
    });
    // a cadeia de níveis é feita aqui para o arame não sumir na distância: em cada nível ele é redesenhado mais aberto
    T.push(function () { arame(g, 1); });
    T.push(function () {
      var N = [c], w = LARG, h = ALT, de = c, n = 1;
      while (w > 1 || h > 1) {
        w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); n *= 2;
        var m = document.createElement('canvas'); m.width = w; m.height = h; var gm = m.getContext('2d'); gm.imageSmoothingEnabled = true; gm.drawImage(de, 0, 0, w, h); if (n < 32) arame(gm, n); N.push(m); de = m;
      }
      L.tela = N;
    });
    function arame(d, n) {
      var q = ONDE['xis-tela'], f = ONDE['xis-farpado'], cel = Math.max(9.6, 6.2 * n), i, x, y;
      d.save(); d.setTransform(1 / n, 0, 0, 1 / n, 0, 0);
      [q, f].forEach(function (r) { d.clearRect(r[0], r[1], r[2], r[3]); });
      if (n < 16) { // depois disto a malha é névoa
        d.beginPath(); d.rect(q[0], q[1], q[2], q[3]); d.clip(); d.strokeStyle = '#a3a49b'; d.lineWidth = Math.max(1.25, 0.66 * n); d.beginPath();
        for (i = -q[3]; i < q[2]; i += cel) { d.moveTo(q[0] + i, q[1]); d.lineTo(q[0] + i + q[3], q[1] + q[3]); d.moveTo(q[0] + i, q[1] + q[3]); d.lineTo(q[0] + i + q[3], q[1]); } d.stroke();
        d.lineWidth = Math.max(2, 1.0 * n); d.strokeStyle = '#8d8f86'; d.beginPath(); [3, q[3] / 2, q[3] - 5].forEach(function (Y) { d.moveTo(q[0], q[1] + Y); d.lineTo(q[0] + q[2], q[1] + Y); }); d.stroke();
      }
      d.restore(); d.save(); d.setTransform(1 / n, 0, 0, 1 / n, 0, 0);
      if (n < 16) { d.strokeStyle = '#85827a'; d.lineWidth = Math.max(2, 1.1 * n); d.beginPath(); for (i = 0; i < 3; i++) { y = f[1] + 4 + i * 10; d.moveTo(f[0], y); d.lineTo(f[0] + f[2], y); if (n < 4) for (x = 8 + i * 5; x < f[2]; x += 14) { d.moveTo(f[0] + x - 2.5, y - 3); d.lineTo(f[0] + x + 2.5, y + 3); d.moveTo(f[0] + x + 2.5, y - 3); d.lineTo(f[0] + x - 2.5, y + 3); } } d.stroke(); }
      d.restore();
    }
    return T;
  }

  // ── onde cada tinta vai ────────────────────────────────────────────────────────────────────
  // Até onde se desenha (m): nome de loja e painel, letra de lataria e pichação, cartaz, número de porta.
  var ALCANCE = { alta: [135, 80, 52, 26], media: [100, 60, 38, 18], baixa: [74, 44, 28, 13] };
  var OBJETOS; // id → function (tinta, v): o que se escreve em cada objeto do mapa (abaixo)

  function montar() {
    var P = [], N = [], U = [], K = [], F = [], i, S = L.lista, M = new THREE.Matrix4(), R = new THREE.Matrix4(), eu = new THREE.Euler(), a = new THREE.Vector3(), nn = new THREE.Vector3(), ORDEM = [0, 1, 2, 3], atual = 0;
    S.length = 0;
    function canto(p, u, v, tom) { P.push(p.x, p.y, p.z); N.push(nn.x, nn.y, nn.z); U.push(u, v); K.push(tom, tom, tom); }
    /** Retângulo de tinta no espaço de `M`: centro (x, y, z), virado para o rumo `ry` (0 = +Z), `rx` = deitado para trás, `rz` = torto.
     *  `ue` = [de, até] corta o desenho na largura (letra que dá a volta num cilindro). */
    function tinta(qual, x, y, z, ry, w, h, tom, longe, rz, rx, ue) {
      var q = ONDE[qual]; if (!q) return;
      var f0 = ue ? ue[0] : 0, f1 = ue ? ue[1] : 1, u0 = (q[0] + 1 + (q[2] - 2) * f0) / LARG, u1 = (q[0] + 1 + (q[2] - 2) * f1) / LARG, v1 = 1 - (q[1] + 1) / ALT, v0 = 1 - (q[1] + q[3] - 1) / ALT;
      R.makeRotationFromEuler(eu.set(-(rx || 0), ry, rz || 0, 'YXZ')).setPosition(x, y, z).premultiply(M);
      nn.set(0, 0, 1).transformDirection(R);
      for (var j = 0; j < 4; j++) { var dir = j === 1 || j === 2, cima = j > 1; a.set(dir ? w / 2 : -w / 2, cima ? h / 2 : -h / 2, 0).applyMatrix4(R); canto(a, dir ? u1 : u0, cima ? v1 : v0, tom); }
      F.push(longe || 0); a.set(0, 0, 0).applyMatrix4(R);
      if (!ue && qual.indexOf('xis-n') && qual.indexOf('xis-f') && qual !== 'xis-seta') S.push({ qual: qual, x: a.x, y: a.y, z: a.z, nx: nn.x, nz: nn.z, w: w, h: h });
    }
    /** A mesma tinta em volta de um cilindro de `n` lados, no meio do lado virado para `ang`. */
    function enrolar(qual, y, h, r0, r1, n, lados, ang, tom) {
      var ap = Math.cos(Math.PI / n), w = 2 * Math.sin(Math.PI / n), rm = (r0 + r1) / 2, incl = Math.atan2((r0 - r1) * ap, h);
      for (var j = 0; j < lados; j++) { var g = ang + (j - (lados - 1) / 2) * 2 * Math.PI / n; tinta(qual, Math.sin(g) * (rm * ap + 0.03), y, Math.cos(g) * (rm * ap + 0.03), g, w * (rm + 0.03), h, tom, 0, 0, incl, [j / lados, (j + 1) / lados]); }
    }
    function quatro(qual, A, B, C, D, tom, longe, ny) { // cantos soltos: baixo-esquerda, baixo-direita, cima-direita, cima-esquerda; dos dois lados
      var q = ONDE[qual], u0 = q[0] / LARG, u1 = (q[0] + q[2]) / LARG, v1 = 1 - (q[1] + 1) / ALT, v0 = 1 - (q[1] + q[3] - 1) / ALT; nn.set(0, ny, 0);
      canto(A, u0, v0, tom); canto(B, u1, v0, tom); canto(C, u1, v1, tom); canto(D, u0, v1, tom); F.push(longe);
      canto(B, u1, v0, tom); canto(A, u0, v0, tom); canto(D, u0, v1, tom); canto(C, u1, v1, tom); F.push(longe);
    }
    // ── prédios ──
    var conta = Object.create(null);
    Construcoes.predios().forEach(function (p) {
      var A = p.A, f = p.F || {}, ox = (A.ox || 0) - p.hx, oz = (A.oz || 0) - p.hz, y0 = Construcoes.piso(p), s = Sorte.de(Mundo.semente, 47, p.i);
      M.makeRotationY(p.rumo).setPosition(p.x + ox * p.c + oz * p.s, y0, p.z - ox * p.s + oz * p.c);
      function em(qual, lx, y, lz, w, h, tom, giro, longe) { tinta(qual, lx, y, lz, Math.PI, w, h, tom, longe, -(giro || 0)); }
      var chave = f.nome || p.uso || (p.arq === 'quartel' ? 'bombeiros' : A.letreiroEm && ONDE[p.arq] ? p.arq : ''), nome = chave, n = LOJAS[nome] ? LOJAS[nome].length : 0;
      if (n) { // o nome cuja loja mais próxima está mais longe: duas padarias da mesma quadra nunca são a mesma
        var ja = conta[chave] || (conta[chave] = []), bom = 0, dist = -1, g, w;
        for (g = 0; g < n; g++) { var qg = (Mundo.semente + g) % n, d = 1e9; for (w = 0; w < ja.length; w++) if (ja[w][0] === qg) d = Math.min(d, Math.hypot(ja[w][1] - p.x, ja[w][2] - p.z)); if (d > dist + 0.5) { dist = d; bom = qg; } }
        ja.push([bom, p.x, p.z]); nome += '-' + bom;
      }
      if ((A.letreiro || A.letreiroEm) && chave) { var t = Construcoes.letreiroDe(p); em(nome, t.x, t.y, -0.262, t.w - 0.06, t.h - 0.05, 0.9); }
      if (A.cobertura) em(p.urbano && ONDE[nome] ? nome : 'posto', 8 - A.ox, 4.97, -0.09 - A.oz, 5.6, 0.62, 0.9);
      if (A.tenda || p.arq === 'paiol') return; // lona não tem número nem cartaz
      if (p.urbano) { fachadaUrbana(p, em); return; }
      if (!/^(casa|farm|posto-p|igreja)/.test(p.id) || p.id === 'casa-do-sitio' || A.igreja) return;
      // o X e o aviso vão no pano cego mais perto da porta; onde não há, no batente
      var fr = A.plantas[0][0], porta = -1, melhor = -1, k; for (k = 0; k < A.nx; k++) if (fr[k * 2 + 1] === 'P' && porta < 0) porta = k;
      for (k = 0; k < A.nx; k++) if (fr[k * 2 + 1] === '#' && (melhor < 0 || Math.abs(k - porta) < Math.abs(melhor - porta))) melhor = k;
      var dx = porta * 2 + 0.24, r1 = s(), r2 = Math.floor(s() * 4), r3 = s(); // o canto livre ao lado do batente
      if (p.vila && r1 < 0.62 && melhor >= 0 && p.arq !== 'loja') em('xis-' + (r1 < 0.3 ? 0 : 1), melhor * 2 + 1 + (r3 - 0.5) * 0.3, 1.62, -0.108, 1.0, 1.0, 0.85, (r3 - 0.5) * 0.16, 1);
      if (r3 < 0.8) em('aviso-' + r2, dx, 1.62, -0.108, 0.34, 0.47, 0.95, (r1 - 0.5) * 0.18, 2);
      if (p.arq === 'loja') { em('aviso-' + (r2 + 1) % 4, porta * 2 + 2.14, 1.55, -0.108, 0.34, 0.47, 0.95, 0.05, 2); }
    });
    /** Cartaz, pichação e número no pano cego da frente. O acaso sai do id do prédio, então o mapa pode crescer sem mudar o que já estava. */
    function fachadaUrbana(p, em) {
      var A = p.A, h = 7, k, cegos = [], porta = null; for (k = 0; k < p.id.length; k++) h = (h * 31 + p.id.charCodeAt(k)) % 1000003;
      var s = Sorte.de(Mundo.semente, 48, h), z = (A.frente || 0) - (A.chapa ? 0.165 : 0.112);   // na telha em pé, por fora das ondas
      if (A.livres) A.livres.forEach(function (q) { cegos.push([q[0], q[1]]); }); // trechos lisos da frente, [de, até] em metros: prédio fechado, sem planta
      else if (A.plantas && A.plantas[0] && A.plantas[0][0]) {
        var fr = A.plantas[0][0];
        for (k = 0; k < A.nx; k++) { var t = fr[k * 2 + 1]; if (t === 'P' && porta === null) porta = k * 2 + 1; if (t === '#') { var u = cegos[cegos.length - 1]; if (u && u[1] === k * 2) u[1] = k * 2 + 2; else cegos.push([k * 2, k * 2 + 2]); } }
      }
      var r1 = s(), r2 = s(), r3 = s(), r4 = s(), num = 10 + h % 890;
      if (porta !== null) numero(em, num, porta + 0.78, 2.02, z);
      if (!cegos.length) { if (porta !== null && r1 < 0.6) em('cartaz-' + Math.floor(r2 * 10), porta - 0.8, 1.5, z, 0.36, 0.5, 0.9, (r3 - 0.5) * 0.14, 2); return; }
      var c = cegos[Math.floor(r1 * cegos.length)], d = cegos[(Math.floor(r1 * cegos.length) + 1) % cegos.length], larg = c[1] - c[0];
      if (porta === null) numero(em, num, c[0] + 0.45, 2.3, z);
      if (r2 < 0.7) for (k = 0; k < (larg > 3 ? 3 : r3 < 0.5 ? 2 : 1); k++) em('cartaz-' + (Math.floor(r3 * 10) + k * 3) % 10, c[0] + 0.55 + k * 0.52 + s() * 0.1, 1.52 + (s() - 0.5) * 0.24, z, 0.42, 0.58, 0.92, (s() - 0.5) * 0.16, 2);
      if (r4 < 0.42 && (d !== c || r2 >= 0.7 || larg > 3)) { var lw = Math.min(2.5, d[1] - d[0] - 0.24), x = d === c && r2 < 0.7 ? d[1] - lw / 2 - 0.1 : (d[0] + d[1]) / 2; pichar(function (q, dx, dy, w, h2, g) { em(q, x + dx, 1.32 + dy, z, w, h2, 0.95, g, 1); }, lw, s(), s(), d === c && r2 < 0.7 && d[1] - d[0] < 5); }
    }
    function numero(em, n, x, y, z) { var t = '' + n; for (var k = 0; k < t.length; k++) em('xis-n' + t[k], x + (t.length - 1) * 0.055 - k * 0.11, y, z, 0.11, 0.16, 0.95, 0, 3); }
    /** `por(qual, dx, dy, largura, altura, giro)`: uma frase; se for a da água limpa, com a seta embaixo. */
    function pichar(por, larg, r, r2, baixo) { var i = Math.floor(r * FRASES.length), w = Math.min(larg, 2.3), g = (r2 - 0.5) * 0.1; por('xis-f' + i, 0, baixo ? -0.62 : 0.1, w, w * 0.25, g); if (i === 2) por('xis-seta', 0, (baixo ? -0.62 : 0.1) - w * 0.22, r2 < 0.5 ? 0.9 : -0.9, 0.45, g); }

    // ── objetos do mapa ──
    var O = Estradas.mapa().objetos, np = 0, nor = { x: 0, y: 1, z: 0 };
    for (i = 0; i < O.length; i++) {
      var o = O[i], fn = OBJETOS[o[0]], prumo = !Malhas.corpos || !Malhas.corpos[o[0]] || Malhas.aprumo[o[0]], r = o[3] * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), e = o[4] || 1, y = Mundo.altura(o[1], o[2]);
      if (!fn) continue;
      if (prumo) M.makeRotationY(r).scale(a.set(e, e, e)).setPosition(o[1], y - 0.06, o[2]);
      else { // acompanha a inclinação do chão, como em Cenario
        Mundo.normal(o[1], o[2], nor); var fx = s, fz = c, fy = -(nor.x * s + nor.z * c) / nor.y, l = Math.sqrt(1 + fy * fy); fx /= l; fy /= l; fz /= l;
        M.set((nor.y * fz - nor.z * fy) * e, nor.x * e, fx * e, o[1], (nor.z * fx - nor.x * fz) * e, nor.y * e, fy * e, y - 0.02, (nor.x * fy - nor.y * fx) * e, nor.z * e, fz * e, o[2], 0, 0, 0, 1);
      }
      fn(tinta, o[5] || 0, enrolar, o[0] === 'placa' && o[5] === 0 ? np++ : 0, M);
    }

    // ── alambrados e muros altos ──
    var B = (typeof Cenario !== 'undefined' && Cenario.urbanas) || [], v = [0, 1, 2, 3, 4, 5].map(function () { return new THREE.Vector3(); });
    for (i = 0; i < B.length; i++) {
      var q = B[i], alt = q.tipo === 'tela' ? Mundo.topo : Mundo.altura, ya = alt(q.x, q.z), yb = alt(q.x2, q.z2), dx = q.x2 - q.x, dz = q.z2 - q.z, Lg = Math.sqrt(dx * dx + dz * dz) || 1, ru = -Math.atan2(dz, dx);
      if (q.tipo === 'tela') {
        var ex = -Math.sin(ru) * 0.4, ez = -Math.cos(ru) * 0.4;
        v[0].set(q.x, ya + 0.04, q.z); v[1].set(q.x2, yb + 0.04, q.z2); v[2].set(q.x2, yb + 2.42, q.z2); v[3].set(q.x, ya + 2.42, q.z); v[4].set(q.x2 + ex, yb + 2.9, q.z2 + ez); v[5].set(q.x + ex, ya + 2.9, q.z + ez);
        quatro('xis-tela', v[0], v[1], v[2], v[3], 0.85, 0, 1); quatro('xis-farpado', v[3], v[2], v[4], v[5], 0.8, 1, 1);
      } else if (Cenario.formaDoMuro(q) === 0 && q.u < 0.24) {
        M.makeRotationY(ru).setPosition((q.x + q.x2) / 2, (ya + yb) / 2, (q.z + q.z2) / 2); var lado = q.u < 0.12 ? 1 : -1;
        pichar(function (qual, ddx, ddy, w, h, g) { tinta(qual, ddx * lado, 1.35 + ddy, lado * 0.09, lado > 0 ? 0 : Math.PI, w, h, 0.95, 1, g); }, Math.min(2.6, Lg - 0.6), q.u * 1e4 % 1, q.t * 1e4 % 1, false);
      } else if (Cenario.formaDoMuro(q) === 0 && q.u > 0.86) { M.makeRotationY(ru).setPosition((q.x + q.x2) / 2, (ya + yb) / 2, (q.z + q.z2) / 2); for (var z2 = 0; z2 < 3; z2++) tinta('cartaz-' + (Math.floor(q.u * 1e3) + z2 * 2) % 10, -0.9 + z2 * 0.5, 1.6 + (z2 % 2) * 0.05, 0.09, 0, 0.42, 0.58, 0.9, 2, (z2 - 1) * 0.05); }
    }

    var n = F.length, g = new THREE.BufferGeometry(); L.quads = n; L.cx = new Float32Array(n); L.cz = new Float32Array(n); L.ate = new Uint8Array(F);
    for (i = 0; i < n; i++) { L.cx[i] = (P[i * 12] + P[i * 12 + 6]) / 2; L.cz[i] = (P[i * 12 + 2] + P[i * 12 + 8]) / 2; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    g.setIndex(new THREE.BufferAttribute(n * 4 > 65535 ? new Uint32Array(n * 6) : new Uint16Array(n * 6), 1)); g.index.setUsage(THREE.DynamicDrawUsage); g.setDrawRange(0, 0);
    g.computeBoundingSphere();
    return g;
  }
  // No espaço de cada objeto, que olha para +Z (as medidas são as de 77-malhas-urbanas.js).
  var PI = Math.PI, VIRA = null;
  function torcer(M, x, y, z, rx, ry, rz) { VIRA = VIRA || [new THREE.Matrix4(), new THREE.Euler()]; M.multiply(VIRA[0].makeRotationFromEuler(VIRA[1].set(rx, ry, rz, 'YXZ')).setPosition(x, y, z)); }
  function doisLados(t, qual, x, y, z, w, h, tom, longe, rx) { t(qual, x, y, z, PI / 2, w, h, tom, longe, 0, rx); t(qual, -x, y, z, -PI / 2, w, h, tom, longe, 0, rx); }
  OBJETOS = {
    placa: function (t, v, e, n) { if (v === 0) t('placa-' + n % 4, 0, 2.05, 0.082, 0, 1.74, 0.84, 0.95, 0); },
    'placa-vila': function (t) { t('vila', 0, 1.625, 0.09, 0, 3.14, 1.29, 0.95, 0); },
    'ponto-onibus': function (t) { t('aviso-0', 0.25, 1.62, -0.5, 0, 0.4, 0.55, 0.8, 2, 0.04); t('aviso-1', 0.75, 1.62, -0.5, 0, 0.4, 0.55, 0.8, 2, -0.06); },
    'placa-esquina': function (t, v, e, n, M) { if (v > 5) torcer(M, 0, 0, 0, 0.09, 0, 0.13); t('esquina-' + v % 6, 0, 2.58, 0.06, 0, 1.2, 0.33, 1, 1); t('esquina-' + v % 6, 0, 2.58, 0.02, PI, 1.2, 0.33, 1, 1); },
    'placa-pare': function (t, v, e, n, M) { if (v) torcer(M, 0.2, 1.72, 0.66, 0.6, 0.1, -0.25); else torcer(M, 0, 2.05, 0.05, 0, 0, 0); t('xis-pare', 0, 0, 0.03, 0, 0.6, 0.22, 1, 1); },
    'placa-cidade': function (t, v) { t('placa-cidade-' + (v ? 1 : 0), 0, 2.025, 0.105, 0, 3.9, 1.57, 1, 0); t('placa-cidade-' + (v ? 1 : 0), 0, 2.025, -0.105, Math.PI, 3.9, 1.57, 0.92, 0); }, // dos dois lados: lê quem chega e quem sai
    'placa-distrito': function (t) { t('placa-distrito', 0, 2.025, 0.105, 0, 3.9, 1.57, 1, 0); t('placa-distrito', 0, 2.025, -0.105, Math.PI, 3.9, 1.57, 0.92, 0); },
    outdoor: function (t, v) { t('outdoor-' + (v ? 1 : 0), 0, 4.03, 0.05, 0, 6.02, 2.88, 0.95, 0); },
    'mural-avisos': function (t) { for (var i = 0; i < 8; i++) t(i === 5 ? 'aviso-2' : 'cartaz-' + [3, 1, 5, 4, 8, 0, 3, 6][i], -0.93 + (i % 4) * 0.62 + (i * 7 % 3) * 0.02, i < 4 ? 1.72 : 1.09, 0.045, 0, 0.41, 0.57, 0.95, 2, (i * 5 % 7 - 3) * 0.025); },
    'banca-jornal': function (t, v) { if (v) t('banca', 0, 1.95, 0.77, 0, 2.3, 0.36, 0.9, 1); else t('banca', 0, 0.56, 0.715, 0, 2.2, 0.34, 0.9, 1); t('cartaz-7', v ? 1.38 : 1.385, 1.35, v ? 0 : -0.2, PI / 2, 0.42, 0.58, 0.9, 2, 0.04); },
    'tenda-triagem': function (t) { t('triagem', -1.5, 1.98, 2.17, 0, 2.0, 0.34, 1, 1); },
    'grade-isolamento': function (t, v) { if (!v) t('naoentre', 0.1, 0.72, 0.05, 0, 0.62, 0.41, 1, 2); },
    'cabine-forca': function (t) { t('perigo', -0.41, 1.16, 0.965, 0, 0.42, 0.28, 1, 2); },
    onibus: function (t, v) { if (v) return; doisLados(t, 'xis-viacao', 1.235, 0.73, 0.35, 2.6, 0.32, 1, 1); t('itinerario', 0, 2.55, 5.25, 0, 1.5, 0.31, 1.1, 1); },
    ambulancia: function (t) { doisLados(t, 'xis-ambulancia', 0.905, 1.5, -1.55, 1.7, 0.3, 1, 1, 0.071); t('xis-ambulancia', 0, 1.93, -2.61, PI, 1.05, 0.17, 1, 1); },
    viatura: function (t, v) { if (!v) t('xis-policia', 0.875, 0.6, 0.05, PI / 2, 1.3, 0.27, 1, 1); t('xis-policia', -0.875, 0.6, 0.05, -PI / 2, 1.3, 0.27, 1, 1); },
    'caminhao-pipa': function (t) { doisLados(t, 'xis-potavel', 1.105, 1.8, -1.2, 3.3, 0.38, 1, 1); t('xis-cmc', 0, 1.95, -3.77, PI, 0.7, 0.35, 0.6, 1); t('xis-cmc', -1.108, 0.62, 0.62, -PI / 2, 0.34, 0.17, 0.8, 1); },
    van: function (t, v) { if (v) doisLados(t, 'xis-cmc', 0.898, 1.42, -1.64, 0.88, 0.4, 0.35, 1, 0.101); },
    conteiner: function (t, v) { if (v === 2) doisLados(t, 'xis-cmc', 1.21, 1.45, 0, 2.7, 1.35, 0.38, 0); else if (v < 2) doisLados(t, 'xis-vale', 1.21, 1.75, 0.6, 3.2, 0.62, 1, 0); },
    'conteiner-pilha': function (t, v, e, n, M) { doisLados(t, v ? 'xis-cmc' : 'xis-vale', 1.21, 1.6, v ? 0 : 0.6, v ? 2.7 : 3.2, v ? 1.35 : 0.62, v ? 0.38 : 1, 0); torcer(M, v ? 0.1 : -0.12, 2.61, v ? 0.35 : -0.2, 0, v ? -0.07 : 0.05, 0); if (!v) doisLados(t, 'xis-vale', 1.21, 1.75, 0.6, 3.2, 0.62, 1, 0); },
    silo: function (t, v, enrolar) { enrolar('xis-cmc', 9.8, 1.5, 2.42, 2.42, 14, 3, PI / 2, 0.42); enrolar('xis-cmc', 9.8, 1.5, 2.42, 2.42, 14, 3, -PI / 2, 0.42); },
    chamine: function (t, v, enrolar) { for (var i = 0; i < 2; i++) enrolar('xis-cmcv', 15, 5.8, 1.28, 1.19, 12, 3, i * PI, 0.95); },
    'caixa-elevada': function (t, v, enrolar) { enrolar('xis-cmc', 11.85, 1.5, v ? 2.24 : 2.25, v ? 2.24 : 2.24, 14, 3, PI / 2, 0.4); enrolar('xis-cmc', 11.85, 1.5, 2.24, 2.24, 14, 3, -PI / 2, 0.4); },
  };

  /** Escolhe o que se desenha: só o que o jogador alcança com a vista. Refeito a cada poucos metros andados. */
  function escolher(forcar) {
    if (!L.malha || typeof Jogador === 'undefined') return;
    var p = Jogador.pos, q = Palco.info().qualidade, dx = p.x - L.ix, dz = p.z - L.iz;
    if (!forcar && q === L.faixa && dx * dx + dz * dz < 25) return;
    L.ix = p.x; L.iz = p.z; L.faixa = q;
    var D = ALCANCE[q] || ALCANCE.baixa, d0 = D[0] * D[0], d1 = D[1] * D[1], d2 = D[2] * D[2], d3 = D[3] * D[3], ix = L.malha.geometry.index, a = ix.array, n = 0, i, X = L.cx, Z = L.cz, T = L.ate, px = p.x, pz = p.z;
    for (i = 0; i < L.quads; i++) {
      var x = X[i] - px, z = Z[i] - pz, d = x * x + z * z, t = T[i];
      if (d > (t === 0 ? d0 : t === 1 ? d1 : t === 2 ? d2 : d3)) continue;
      var v = i * 4; a[n++] = v; a[n++] = v + 1; a[n++] = v + 2; a[n++] = v; a[n++] = v + 2; a[n++] = v + 3;
    }
    L.mostra = n / 6; ix.clearUpdateRanges(); if (n) ix.addUpdateRange(0, n); ix.needsUpdate = true; L.malha.geometry.setDrawRange(0, n); L.malha.visible = n > 0;
  }
  function preparar() {
    if (L.malha && L.semente === Mundo.semente) return;
    desfazer();
    if (!L.tela) { if (!L.passos) L.passos = tarefas(); while (L.passos.length) L.passos.shift()(); }
    var tex = new THREE.CanvasTexture(L.tela[0]); tex.mipmaps = L.tela; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = false; tex.minFilter = THREE.LinearMipmapLinearFilter;
    var mat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); mat.name = 'letreiros';
    L.malha = new THREE.Mesh(montar(), mat); L.malha.name = 'letreiros'; L.malha.matrixAutoUpdate = false; L.malha.castShadow = false; L.malha.receiveShadow = false;
    Palco.cena.add(L.malha); L.semente = Mundo.semente; escolher(true);
  }
  function desfazer() {
    if (!L.malha) return;
    Palco.cena.remove(L.malha); L.malha.geometry.dispose(); L.malha.material.map.dispose(); L.malha.material.dispose(); L.malha = null;
  }
  Sistemas.registrar({
    nome: 'letreiros', ordem: 47,
    aquece: function () { // a pintura vai em fatias na carga
      if (L.tela) return [];
      L.passos = tarefas(); return L.passos.map(function () { return function () { if (L.passos.length) L.passos.shift()(); }; });
    },
    atualizar: function (dt) { if (!L.malha || L.semente !== Mundo.semente) preparar(); L.relogio -= dt; if (L.relogio < 0) { L.relogio = 0.25; escolher(false); } },
    descartar: desfazer,
  });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.letreiros = {
    lista: function () { return L.lista.slice(); },
    textura: function () { return L.malha ? L.tela[0].toDataURL() : null; },
    nivel: function (n) { return L.tela && L.tela[n] ? L.tela[n].toDataURL() : null; },
    onde: ONDE, total: function () { return [L.quads, L.mostra]; },
    refazer: function () { desfazer(); L.semente = null; preparar(); },
  };
  return { preparar: preparar, ESQUINAS: ESQUINAS };
})();
