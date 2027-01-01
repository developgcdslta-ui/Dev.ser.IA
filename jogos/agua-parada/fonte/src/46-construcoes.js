// Construções: arquétipos de prédio em DADOS (planta em texto e lista de móveis), montados com as
// peças de `Malhas` e fundidos na obra do pedaço (45-cenario.js). As mesmas plantas dão a colisão:
// parede, janela (a bala passa pelo vão), piso, laje, telhado e móvel. As portas têm malha própria
// (uma InstancedMesh para todas as próximas), abrem, fecham e ficam guardadas na partida.
// A luz de dentro (janela, sobra, mancha de sol) é calculada na montagem e pintada nos vértices; móvel que
// guarda coisa vira recipiente de saque; o texto das fachadas é de 51-letreiros.js.
//
// Como ler uma planta: caractere em posição par/ímpar é ARESTA da grade de 2 m; os espaços no meio
// das células são só o piso. A primeira linha é a FRENTE do prédio.
//   # parede   J janela   P porta com folha   V vão sem folha   G portão aberto   M meia parede
var Construcoes = (function () {
  var CEL = 2, ANDAR = 3, ESP = 0.1, ACIMA = 0.1; // o piso fica 10 cm acima do patamar
  var GP = Malhas.GRADE;

  // Cores de reboco desbotado (o campo `cor` do mapa). Cada uma é uma paleta de Malhas.
  var REBOCO = [
    { base: 0xb3a68c, escuro: 0x857962, claro: 0xc9bfa6, detalhe: 0x5f4c36, telhado: 0x8f5238 },
    { base: 0x8d9ea0, escuro: 0x66716f, claro: 0xb4bdb8, detalhe: 0x4b4a42, telhado: 0x7f4a35 },
    { base: 0xae8b78, escuro: 0x7a6152, claro: 0xc8ad9a, detalhe: 0x55453a, telhado: 0x8a5a42 },
    { base: 0x929d82, escuro: 0x687058, claro: 0xb5bca2, detalhe: 0x4f4b39, telhado: 0x935a3c },
    { base: 0xb59d68, escuro: 0x83714c, claro: 0xcdb98a, detalhe: 0x5e4a30, telhado: 0x7c4632 },
    { base: 0xb7b2a3, escuro: 0x86806f, claro: 0xd0cbbb, detalhe: 0x4f5a5c, telhado: 0x85503a },
    // 6 em diante: fachadas com nome (FACHADA)
    { base: 0xa9b8a8, escuro: 0x5f7a68, claro: 0xcdd3c4, detalhe: 0x4a5a4c, telhado: 0x85503a },
    { base: 0x9ba3a6, escuro: 0x4d5f70, claro: 0xbfc4c2, detalhe: 0x3b444a, telhado: 0x7f4a35 },
    { base: 0xc0a263, escuro: 0x55707c, claro: 0xd2bd8c, detalhe: 0x4a5558, telhado: 0x7c4632 },
    { base: 0xb98a6a, escuro: 0x7a4a38, claro: 0xd0ad8e, detalhe: 0x5a3f30, telhado: 0x8a5a42 },
    { base: 0xb7a27f, escuro: 0x7a5a3e, claro: 0xcfbd9a, detalhe: 0x5e4a30, telhado: 0x935a3c },
    { base: 0xc3bcab, escuro: 0x7d8a94, claro: 0xd9d3c3, detalhe: 0x55483a, telhado: 0x8a5238 },
    // 12 a 17: caiações das cidades
    { base: 0xb98f84, escuro: 0x84625a, claro: 0xd3beb0, detalhe: 0x4d4238, telhado: 0x8a5038 },
    { base: 0x7f97a6, escuro: 0x56697a, claro: 0xc4ccca, detalhe: 0x434b50, telhado: 0x80503c },
    { base: 0x8fa995, escuro: 0x5f7a69, claro: 0xc9d2c0, detalhe: 0x474d40, telhado: 0x8a5a42 },
    { base: 0xb58c5e, escuro: 0x7f5a3c, claro: 0xd2bb98, detalhe: 0x55402f, telhado: 0x7c4632 },
    { base: 0xc6c1b2, escuro: 0x8a857a, claro: 0xdad5c8, detalhe: 0x3f5a6e, telhado: 0x935a3c },
    { base: 0xa9a183, escuro: 0x767056, claro: 0xc8c1a5, detalhe: 0x4a4a3e, telhado: 0x85503a },
  ];
  var TABUA = { tipo: 'tabua', base: 0x73614c, escuro: 0x625240, claro: 0x807059, detalhe: 0x3a2e22, telhado: 0x7a4a34 };
  var OFICINA = { base: 0x9c978a, escuro: 0x55606a, claro: 0xb3ae9f, detalhe: 0x4a4338, telhado: 0x6f7476 };

  // O que diferencia cada fachada: nome (texto do letreiro), cor (REBOCO), barrado (faixa pintada até 0,95 m),
  // toldo [x, largura, cor, cor], mobília própria e os objetos de fora [id, x, z, quartos, variação].
  var FACHADA = {
    'mercadinho-da-vila': { nome: 'mercado', cor: 9, barrado: 0x7a4a38, toldo: [6, 6.6, 0x8e4a40, 0xb9b3a0], fora: [['lixeira', 9.4, -0.6, 0, 1], ['caixote', 1.2, -0.7, 0, 2], ['galoes', 12.2, -0.8, 0, 0], ['carrinho', 3.0, -1.6, 1, 0]] },
    'farmacia-da-vila': { nome: 'farmacia', cor: 6, barrado: 0x5f7a68, cruz: 1, fora: [['caixa-cmc', 1.0, -0.8, 0, 1], ['papeis', 4.8, -1.3, 0, 0]], mobilia: 'farmacia' },
    'posto-policial': { nome: 'policia', cor: 7, barrado: 0x4d5f70, fora: [['barreira', 5.8, -2.4, 0, 0], ['cone', 4.2, -2.3, 0, 0], ['cone', 1.6, -2.5, 0, 1], ['fita', 3.0, -3.2, 0, 1]], mobilia: 'policia' },
    'casa-2': { nome: 'escola', cor: 8, barrado: 0x55707c, fora: [['colchao', 0.6, -0.5, 2, 1], ['baldes', 5.2, -1.0, 0, 0], ['brinquedo', 6.6, -1.4, 0, 1]], mobilia: 'escola' },
    'casa-11': { nome: 'padaria', cor: 10, barrado: 0x7a5a3e, toldo: [4, 6.4, 0x6f7c62, 0xb9b3a0], fora: [['lixeira', 7.3, -0.6, 0, 0], ['cadeira', 0.9, -1.2, 1, 1]], mobilia: 'padaria' },
    'borracharia-do-trevo': { nome: 'borracharia', fora: [] },
    'oficina-do-entroncamento': { nome: 'oficina', fora: [['pneus', 5.0, -1.2, 0, 0], ['barril', 4.4, -0.7, 0, 0]] },
    'posto-do-trevo': { nome: 'posto', fora: [] },
    'igreja-da-vila': { cor: 11, fora: [] },
  };

  // moveis: [id, x, z, quartos (0 = de frente para o fundo, 1 = +X, 2 = para a rua, 3 = −X), andar, extra]
  // extra: { v variação, y altura (em cima da mesa, na parede), g giro a mais, vazio: já nasceu revirado (não é recipiente) }
  var VAZIO = { vazio: 1 };
  var ARQ = {
    'casa-terrea': {
      nx: 5, nz: 4, teto: 'telhado', piso: 'madeira', varanda: [2, 8],
      plantas: [[
        '+#+J+P+#+J+',
        'J     #   #',
        '+ + + + + +',
        '#     P   J',
        '+#+#+V+#+#+',
        '#     P   #',
        '+ + + + + +',
        'J     #   #',
        '+J+#+P+#+J+']],
      moveis: [['fogao', 2.5, 7.55, 2], ['geladeira', 3.35, 7.55, 2], ['armario', 0.4, 5.1, 1], ['cama', 9.3, 2.85, 0], ['armario', 7.1, 0.42, 0], ['cama', 9.3, 5.15, 2], ['comoda', 7.0, 7.68, 2]],
    },
    'sobrado': {
      nx: 4, nz: 5, teto: 'telhado', piso: 'madeira', escada: [3, 1],
      plantas: [[
        '+J+P+#+J+',
        '#       #',
        '+ + + + +',
        '#       #',
        '+ + + + +',
        'J       #',
        '+#+V+#+#+',
        '#   #   J',
        '+ + + + +',
        '#   P   #',
        '+J+#+#+P+'], [
        '+J+J+#+J+',
        '#   #   #',
        '+ + + +M+',
        'J   # M #',
        '+ + + + +',
        '#   P M #',
        '+#+#+ + +',
        '#   P   J',
        '+ + + + +',
        '#   #   #',
        '+J+#+#+J+']],
      moveis: [['fogao', 1.55, 9.55, 2], ['geladeira', 2.4, 9.55, 2], ['armario', 5.2, 6.4, 0],
        ['cama', 0.7, 1.2, 2, 1], ['armario', 3.6, 3.6, 3, 1], ['cama', 0.7, 8.8, 0, 1], ['comoda', 3.0, 6.4, 0, 1], ['caixote', 7.3, 9.3, 2, 1]],
    },
    'loja': {
      nx: 4, nz: 6, teto: 'laje', piso: 'concreto', letreiro: 1,
      plantas: [[
        '+J+P+J+J+',
        '#       #',
        '+ + + + +',
        '#       #',
        '+ + + + +',
        '#       #',
        '+ + + + +',
        '#       #',
        '+#+#+#+P+',
        '#       #',
        '+ + + + +',
        '#       J',
        '+#+#+P+#+']],
      moveis: [['estante', 0.32, 2.4, 1], ['estante', 0.32, 3.6, 1, 0, VAZIO], ['estante', 3.9, 4.0, 1, 0, VAZIO], ['estante', 3.5, 4.0, 3], ['balcao', 6.4, 3.4, 1],
        ['estante', 7.68, 5.8, 3], ['caixote', 0.7, 11.2, 0], ['caixote', 1.6, 11.3, 0, 0, VAZIO], ['armario', 7.6, 10.4, 3]],
    },
    'mercadinho': {
      nx: 8, nz: 6, teto: 'laje', piso: 'concreto', letreiro: 1,
      plantas: [[
        '+J+J+P+P+J+J+J+J+',
        '#               #',
        '+ + + + + + + + +',
        '#               #',
        '+ + + + + + + + +',
        '#               #',
        '+ + + + + + + + +',
        '#               #',
        '+#+#+#+#+#+P+#+#+',
        '#               J',
        '+ + + + + + + + +',
        '#               #',
        '+#+P+#+G+G+#+#+J+']],
      moveis: [['estante', 2.2, 3.2, 1], ['estante', 1.8, 3.2, 3, 0, VAZIO], ['estante', 2.2, 4.4, 1, 0, VAZIO], ['estante', 1.8, 4.4, 3], ['estante', 2.2, 5.6, 1, 0, VAZIO], ['estante', 1.8, 5.6, 3, 0, VAZIO],
        ['estante', 7.2, 3.2, 1, 0, VAZIO], ['estante', 6.8, 3.2, 3], ['estante', 7.2, 4.4, 1], ['estante', 6.8, 4.4, 3, 0, VAZIO], ['estante', 7.9, 6.1, 1, 0, { v: 1, vazio: 1, g: 0.5 }],
        ['balcao', 11.2, 2.2, 1], ['balcao', 13.4, 2.2, 1], ['geladeira', 15.5, 4.2, 3], ['geladeira', 15.5, 5, 3], ['geladeira', 15.5, 5.8, 3], ['caixote', 1, 9, 0], ['caixote', 2, 8.8, 0], ['caixote', 12.8, 11.2, 0], ['estante', 14.5, 8.32, 0],
        ['papeis', 9.4, 2.4, 0], ['caixa-cmc', 9.6, 5.8, 1, 0, { v: 1, vazio: 1 }], ['cadeira', 12.4, 2.6, 3], ['cadeira', 12.6, 4.4, 1, 0, { v: 1 }], ['colchao', 5.0, 10.6, 1], ['galoes', 3.6, 11.4, 0], ['baldes', 6.2, 9.0, 0], ['quadro', 9.0, 8.1, 0, 0, { v: 0, y: 1.65 }]],
    },
    'oficina': {
      nx: 6, nz: 5, teto: 'telhado', piso: 'concreto', paleta: OFICINA, letreiro: 4,
      plantas: [[
        '+G+G+#+J+P+#+',
        '#       #   #',
        '+ + + + + + +',
        '#       P   J',
        '+ + + + +#+#+',
        '#       #   #',
        '+ + + + + + +',
        'J       P   #',
        '+ + + + + + +',
        '#       #   #',
        '+#+J+#+#+#+J+']],
      moveis: [['estante', 0.32, 5.4, 1], ['estante', 0.32, 8.4, 1, 0, VAZIO], ['mesa', 4.6, 9.4, 2], ['pneus', 6.9, 9.2, 0], ['pneus', 7.2, 1.4, 0], ['barril', 0.6, 9.4, 0], ['barril', 6.0, 9.5, 0], ['caixote', 7.4, 4.6, 0],
        ['mesa', 10.2, 2.9, 0], ['cadeira', 10.2, 2.1, 0, 0, { g: 0.5 }], ['papeis', 9.2, 1.7, 0], ['armario', 11.6, 1.0, 3], ['estante', 9.0, 4.32, 0, 0, VAZIO], ['caixote', 11.3, 8.6, 0], ['colchao', 9.4, 8.6, 1], ['caixa-cmc', 11.0, 5.0, 0], ['galoes', 9.0, 5.2, 0, 0, { v: 1 }], ['louca', 4.5, 9.4, 1, 0, { y: 0.775 }]],
    },
    'galpao': {
      nx: 10, nz: 8, teto: 'telhado', piso: 'terra', paleta: TABUA, pe: 2, // pé-direito de dois níveis
      plantas: [[
        '+#+#+J+#+G+G+#+J+#+#+',
        '#                   #', '+ + + + + + + + + + +', '#                   #', '+ + + + + + + + + + +', 'J                   J', '+ + + + + + + + + + +',
        '#                   #', '+ + + + + + + + + + +', '#                   #', '+ + + + + + + + + + +', 'J                   J', '+ + + + + + + + + + +',
        '#                   #', '+ + + + + + + + + + +', '#                   #',
        '+#+#+P+#+#+#+#+J+#+#+']],
      moveis: [['feno', 1.0, 9.6, 1], ['feno', 1.0, 10.9, 1], ['feno', 1.8, 10.3, 1], ['feno', 1.2, 14.9, 0], ['feno', 2.5, 14.9, 0], ['feno', 1.9, 14.2, 0], ['caixote', 18.9, 14.9, 0], ['caixote', 18.0, 15.2, 0], ['caixote', 19.1, 13.9, 0],
        ['barril', 19.2, 6.4, 0], ['barril', 19.2, 7.2, 0], ['mesa', 18.9, 10.4, 1], ['louca', 18.9, 10.5, 1, 0, { y: 0.775 }], ['estante', 0.32, 4.6, 1], ['estante', 0.32, 5.8, 1], ['armario', 13.4, 15.55, 2], ['caixote', 8.2, 5.6, 0], ['caixote', 1.0, 2.0, 1], ['mala', 14.6, 14.6, 0, 0, { v: 0, g: 0.4 }],
        ['colchao', 15.6, 14.0, 0], ['roupas', 14.4, 12.8, 0], ['cocho', 5.4, 13.6, 0], ['comoda', 14.8, 15.6, 2], ['caixa-cmc', 6.4, 5.4, 0], ['caixa-cmc', 7.2, 9.8, 1], ['carrinho', 12.4, 7.4, 2], ['brinquedo', 16.8, 12.6, 1], ['galoes', 16.8, 15.2, 0]],
    },
    'posto': {
      nx: 5, nz: 4, larg: 16, prof: 18, ox: 3, oz: 10, teto: 'laje', piso: 'concreto', letreiro: 1, cobertura: 1,
      plantas: [[
        '+J+J+P+J+#+',
        'J     #   #',
        '+ + + + + +',
        '#     P   J',
        '+#+#+V+#+#+',
        '#     #   #',
        '+ + + + + +',
        '#     P   #',
        '+#+J+#+P+#+']],
      moveis: [['estante', 0.32, 1.5, 1, 0, VAZIO], ['balcao', 3.5, 1.35, 3], ['geladeira', 1.2, 3.55, 2], ['geladeira', 0.45, 3.55, 2, 0, { v: 2, vazio: 1 }], ['estante', 1.0, 4.32, 0], ['caixote', 0.7, 7.3, 0], ['barril', 5.5, 4.6, 0], ['mesa', 9.2, 1.2, 3], ['cadeira', 8.4, 1.3, 1, 0, { v: 1 }], ['armario', 7.2, 0.42, 0], ['caixote', 9.3, 7.2, 0, 0, VAZIO],
        ['papeis', 2.2, 1.6, 0], ['colchao', 8.6, 5.4, 1], ['galoes', 3.2, 7.2, 0, 0, { v: 1 }]],
    },
  };
  // A nave corre ao longo de X; a frente é a empena em x = 0, com a torre ao lado.
  ARQ.igreja = {
    nx: 8, nz: 5, larg: 16, prof: 12.8, oz: 2.8, teto: 'telhado', piso: 'concreto', pe: 2, igreja: 1, semTrilha: 1,
    plantas: [[
      '+#+J+#+J+#+J+#+#+', '#               #', '+ + + + + + + + +', '#               #', '+ + + + + + + + +', 'P               #', '+ + + + + + + + +', '#               #', '+ + + + + + + + +', '#               #', '+#+J+#+J+#+J+P+#+']],
    moveis: [['banco-igreja', 3.6, 3.0, 1], ['banco-igreja', 5.0, 3.0, 1], ['banco-igreja', 6.4, 3.0, 1, 0, { g: 0.12 }], ['banco-igreja', 8.6, 3.0, 1], ['banco-igreja', 3.6, 7.0, 1], ['banco-igreja', 5.0, 7.0, 1], ['banco-igreja', 6.6, 7.1, 1, 0, { g: -0.3 }], ['banco-igreja', 8.6, 7.0, 1],
      ['mesa', 13.6, 5.0, 1], ['louca', 13.6, 5.0, 1, 0, { y: 0.775 }], ['armario', 15.55, 1.3, 3], ['comoda', 15.6, 8.7, 3], ['caixote', 14.6, 7.4, 0], ['galoes', 15.2, 3.4, 0], ['galoes', 15.2, 5.9, 0], ['galoes', 12.4, 8.9, 0, 0, { v: 1 }], ['colchao', 10.6, 1.4, 1], ['colchao', 10.6, 8.6, 1], ['colchao', 12.3, 2.0, 0], ['roupas', 11.2, 3.2, 0], ['papeis', 11.4, 5.4, 0], ['brinquedo', 10.2, 6.6, 0], ['mala', 9.9, 9.4, 2, 0, { v: 2, vazio: 1 }], ['baldes', 1.2, 8.8, 0]],
  };
  // Mobília de quem usa a planta da loja para outra coisa.
  var MOBILIA = {
    padaria: null,
    farmacia: [['estante', 0.32, 1.6, 1], ['estante', 0.32, 2.8, 1, 0, VAZIO], ['estante', 0.32, 4.0, 1], ['estante', 7.68, 2.0, 3, 0, VAZIO], ['estante', 7.68, 3.2, 3], ['balcao', 4.0, 5.4, 0], ['balcao', 6.0, 5.4, 0, 0, { v: 1, vazio: 1 }], ['estante', 2.4, 7.68, 2], ['estante', 3.6, 7.68, 2, 0, VAZIO], ['armario', 5.0, 7.55, 2],
      ['papeis', 3.4, 2.6, 0], ['caixa-cmc', 5.6, 3.4, 0, 0, { v: 1, vazio: 1, g: 0.5 }], ['caixa-cmc', 1.2, 11.2, 0], ['colchao', 6.4, 10.6, 0], ['cadeira', 2.0, 4.6, 1, 0, { v: 1 }], ['baldes', 3.4, 10.8, 0], ['caixote', 2.4, 11.3, 0, 0, VAZIO]],
    policia: [['balcao', 4.4, 2.5, 0], ['mesa', 6.9, 4.4, 1], ['cadeira', 6.0, 4.4, 1, 0, { g: 0.3 }], ['papeis', 5.4, 3.7, 0], ['papeis', 7.2, 5.9, 0, 0, { v: 1 }], ['armario', 7.6, 2.0, 3], ['armario', 7.6, 0.8, 3, 0, VAZIO],
      ['grade', 0.12, 5.4, 0, 0, { g: 0 }], ['grade', 3.1, 5.4, 3, 0, { g: 0 }], ['grade', 2.15, 5.4, 0, 0, { g: 0.95, l: 0.47 }], ['cama', 0.65, 6.9, 2], ['baldes', 2.3, 7.4, 0],
      ['armario', 1.0, 8.45, 0], ['armario', 2.2, 8.45, 0], ['comoda', 7.6, 9.6, 3], ['caixote', 0.8, 11.3, 0], ['colchao', 3.4, 10.6, 1], ['galoes', 5.8, 8.8, 0], ['cadeira', 2.6, 3.6, 0, 0, { v: 1 }], ['quadro', 7.9, 6.9, 3, 0, { v: 2, y: 1.6 }]],
    escola: [['mesa', 1.6, 2.2, 0], ['mesa', 4.4, 2.1, 0, 0, { g: 0.2 }], ['mesa-virada', 6.8, 1.0, 2], ['cadeira', 1.5, 3.0, 2], ['cadeira', 4.5, 3.0, 2], ['cadeira', 6.4, 3.6, 1, 0, { v: 1 }], ['cadeira', 2.9, 3.5, 3, 0, { v: 1 }], ['armario', 0.4, 5.4, 1], ['estante', 0.32, 6.8, 1], ['estante', 7.68, 5.0, 3], ['colchao', 3.2, 5.6, 0], ['colchao', 4.4, 5.6, 0], ['colchao', 5.6, 5.7, 0, 0, { g: 0.2 }],
      ['brinquedo', 2.4, 4.7, 0, 0, { v: 0 }], ['brinquedo', 5.1, 4.2, 1, 0, { v: 1 }], ['galoes', 2.0, 7.3, 0], ['louca', 1.6, 2.2, 0, 0, { y: 0.775 }], ['papeis', 5.6, 2.6, 0], ['roupas', 6.6, 7.0, 0], ['comoda', 0.4, 9.8, 1], ['caixa-cmc', 2.2, 11.3, 0], ['armario', 7.6, 10.4, 3], ['mala', 3.4, 8.6, 0, 0, { v: 3, vazio: 1 }]],
  };
  // O que aconteceu em cada casa. Uma cena por casa, sem repetir na vizinha (o sorteio só escolhe por
  // onde a fila começa). As cenas mexem só na sala e no que está solto: os recipientes fixos ficam.
  var CENAS = {
    'casa-terrea': [
      // a mala na cama: alguém escolhia o que levar
      [['sofa', 0.62, 2.7, 1], ['mesa', 2.7, 2.3, 0], ['cadeira', 2.7, 3.1, 2], ['cadeira', 1.7, 1.2, 1, 0, { v: 1 }], ['mala', 3.7, 0.5, 0, 0, { v: 0, g: 0.3 }], ['mala', 9.25, 2.7, 1, 0, { v: 2, vazio: 1, y: 0.56 }], ['roupas', 7.9, 2.4, 0], ['papeis', 2.3, 1.2, 0], ['quadro', 0.11, 2.7, 1, 0, { v: 2, y: 1.75 }], ['quadro', 5.89, 1.0, 3, 0, { v: 0, y: 1.65 }], ['roupas', 7.8, 6.0, 1, 0, { v: 1 }]],
      // a barricada: fecharam a janela com o que havia e tombaram o armário na porta dos fundos
      [['sofa', 0.62, 1.05, 1], ['colchao', 0.3, 1.05, 1, 0, { v: 1, y: 0.86 }], ['mesa-virada', 3.0, 0.62, 2], ['armario-tombado', 5.0, 7.38, 1], ['cadeira', 3.6, 2.7, 1, 0, { v: 1 }], ['galoes', 1.6, 3.4, 0], ['papeis', 2.4, 2.0, 0, 0, { v: 1 }], ['colchao', 8.0, 1.9, 0], ['quadro', 5.89, 1.0, 3, 0, { v: 1, y: 1.65 }]],
      // todos dormiam na sala, longe das janelas
      [['colchao', 1.0, 2.7, 0], ['colchao', 2.1, 2.7, 0], ['colchao', 3.2, 2.75, 0, 0, { g: 0.12 }], ['sofa', 1.3, 0.62, 0], ['brinquedo', 3.4, 1.2, 0, 0, { v: 1 }], ['louca', 2.5, 1.35, 0, 0, { y: 0 }], ['galoes', 0.7, 3.95, 1, 0, { v: 1 }], ['mala', 3.75, 0.45, 0, 0, { v: 1 }], ['quadro', 5.89, 1.0, 3, 0, { v: 0, y: 1.65 }], ['baldes', 1.2, 7.2, 0], ['cadeira', 3.6, 5.2, 2]],
      // passaram por aqui depois: tudo revirado
      [['sofa', 1.1, 1.1, 0, 0, { g: 0.5 }], ['mesa-virada', 2.7, 2.6, 1], ['cadeira', 3.9, 1.0, 1, 0, { v: 1 }], ['cadeira', 1.2, 3.2, 3, 0, { v: 1 }], ['estante', 5.7, 1.0, 3, 0, VAZIO], ['armario-tombado', 2.6, 5.6, 1], ['papeis', 3.5, 1.9, 0], ['papeis', 8.0, 1.8, 0], ['roupas', 7.9, 2.5, 0], ['roupas', 2.0, 3.4, 0, 0, { v: 1 }], ['quadro', 5.89, 1.75, 3, 0, { v: 1, y: 1.6 }], ['caixote', 0.6, 7.3, 0, 0, VAZIO]],
      // esperando a torneira: toda vasilha da casa em fila
      [['sofa', 0.62, 2.7, 1], ['mesa', 2.8, 1.9, 0], ['cadeira', 2.8, 2.7, 2], ['louca', 2.8, 1.9, 0, 0, { y: 0.775 }], ['baldes', 1.4, 7.35, 2], ['baldes', 1.5, 6.2, 1], ['galoes', 3.0, 5.4, 0], ['galoes', 3.9, 3.4, 0, 0, { v: 1 }], ['cadeira', 0.8, 6.5, 0], ['papeis', 3.6, 0.9, 0], ['quadro', 0.11, 3.0, 1, 0, { v: 0, y: 1.75 }]],
      // a mesa ficou posta
      [['mesa', 2.8, 2.0, 0], ['louca', 2.8, 2.0, 0, 0, { y: 0.775 }], ['cadeira', 2.4, 2.85, 2], ['cadeira', 3.3, 1.15, 0, 0, { g: 0.2 }], ['cadeira', 1.5, 2.0, 1], ['cadeira', 4.2, 2.7, 0, 0, { v: 1 }], ['brinquedo', 1.2, 0.9, 0, 0, { v: 0 }], ['sofa', 1.4, 3.42, 2], ['quadro', 5.89, 1.0, 3, 0, { v: 1, y: 1.65 }], ['mala', 7.0, 3.5, 1, 0, { v: 1 }], ['brinquedo', 8.0, 6.3, 2, 0, { v: 1 }]],
    ],
    // o sítio da Marta: fechado com calma, por quem pretendia voltar
    'casa-do-sitio': [[['sofa', 0.62, 2.7, 1], ['mesa', 2.8, 1.9, 0], ['louca', 2.8, 1.9, 0, 0, { y: 0.775 }], ['cadeira', 2.4, 2.72, 2], ['cadeira', 3.3, 1.08, 0], ['quadro', 0.11, 2.7, 1, 0, { v: 0, y: 1.75 }], ['quadro', 5.89, 1.0, 3, 0, { v: 0, y: 1.65 }], ['brinquedo', 8.0, 6.3, 0, 0, { v: 0 }], ['papeis', 7.2, 6.2, 0, 0, { v: 1 }], ['mala', 3.75, 0.5, 0, 0, { v: 0, g: -0.2 }], ['galoes', 1.4, 7.3, 0], ['roupas', 7.9, 2.3, 0], ['baldes', 3.4, 5.0, 0]]],
    'sobrado': [
      [['sofa', 0.62, 2.4, 1], ['mesa', 3.2, 3.0, 0], ['cadeira', 3.2, 3.8, 2], ['cadeira', 4.5, 2.6, 1, 0, { v: 1 }], ['estante', 0.35, 4.9, 1, 0, VAZIO], ['mala', 4.4, 0.6, 0, 0, { v: 1 }], ['colchao', 1.3, 7.4, 0], ['galoes', 5.0, 9.2, 0], ['papeis', 2.4, 1.6, 0], ['roupas', 2.2, 2.4, 0, 1], ['mala', 1.6, 4.6, 0, 1, { v: 2, vazio: 1 }], ['brinquedo', 2.0, 8.2, 0, 1, { v: 0 }], ['quadro', 0.11, 1.2, 1, 0, { v: 1, y: 1.65 }], ['papeis', 5.2, 8.0, 0, 1]],
      [['mesa-virada', 0.75, 0.75, 1, 0, { g: 0.3 }], ['sofa', 5.0, 0.62, 0], ['armario-tombado', 6.9, 9.2, 0], ['colchao', 1.6, 2.6, 0], ['colchao', 2.8, 2.6, 0], ['brinquedo', 3.8, 1.5, 0, 0, { v: 1 }], ['baldes', 1.3, 7.2, 0], ['galoes', 0.8, 9.2, 0], ['cadeira', 2.2, 8.0, 1, 0, { v: 1 }], ['roupas', 2.2, 2.4, 0, 1, { v: 1 }], ['mala', 5.6, 7.6, 1, 1, { v: 0 }], ['papeis', 2.0, 4.2, 0, 1, { v: 1 }], ['quadro', 0.11, 4.9, 1, 0, { v: 2, y: 1.65 }]]],
  };
  ARQ.casa = ARQ['casa-terrea'];
  // Cena da história num prédio só (79-malhas-historia.js), sem mexer nos irmãos do mesmo arquétipo:
  // { dentro(lista de móveis) → lista, fora: [id, lx, y, lz, quartos, variação], presas: { nº da porta: 1 },
  //   arq: 'arquétipo no lugar do que o mapa diz' (a mesma medida) }.
  // Porta presa nunca abre nem se oferece. Móvel novo vai sempre para o fim da lista: a ordem é chave de save.
  var CENARIOS = Object.create(null), SEM_CENA = {};
  function arrumar(id, op) { CENARIOS[id] = op; }
  function moveisEm(p, M) { var c = CENARIOS[p.id]; if (c && c.dentro) M = c.dentro(M); if (p.A.tenda || p.arq === 'paiol') return M; M = M.concat(miudos(p, M)); return typeof Comodos === 'undefined' ? M : M.concat(Comodos.enfeites(p, M)); }
  /** Interruptor, folhinha, relógio... nas paredes cheias que sobraram, sempre as mesmas para o mesmo prédio. Vão no
      fim da lista e não guardam nada, então não mexem na chave de nenhum recipiente. */
  var ALTO_DO_MIUDO = [1.25, 0.32, 1.6, 1.95, 1.5, 1.6];
  function miudos(p, M) {
    var L = [], P = p.A.plantas, a, r, i, n = 0, lar = p.arq === 'casa-terrea' || p.arq === 'sobrado' || p.arq === 'fazenda-casa' || !!p.A.lar, teto = lar ? 6 : p.A.nx * p.A.nz > 30 ? 0 : 3; // prédio grande já usa todo o orçamento de dentro
    if (!P) return L;
    for (a = 0; a < P.length && a < 2; a++) { var C = []; if (a) teto = Math.min(teto, 3); for (r = 0; r < P[a].length; r++) for (i = 0; i < P[a][r].length; i++) {
      if (P[a][r].charAt(i) !== '#' || (r + i) % 2 === 0) continue;
      var deitada = r % 2 === 0, fim = deitada ? P[a].length - 1 : P[a][r].length - 1, k = deitada ? r : i, s = k === 0 ? 1 : k === fim ? -1 : acaso(p.x + i, p.z + r, 31) < 0.5 ? 1 : -1, q = acaso(p.x + i * 3, p.z + r * 7, 32 + a);
      var x = i + (deitada ? q - 0.5 : s * 0.105), z = r + (deitada ? s * 0.105 : q - 0.5), v = Math.floor(acaso(p.x + r, p.z + i, 33) * 6) % 6, j, livre = true;
      if (!lar && v === 5) v = 2; if (!lar && v === 4) v = 0;
      for (j = 0; j < M.length && livre; j++) if ((M[j][4] || 0) === a && Math.abs(M[j][1] - x) < 0.85 && Math.abs(M[j][2] - z) < 0.85) livre = false;
      if (livre) C.push([acaso(p.x + i, p.z + r * 5, 34), ['miudo-de-parede', x, z, deitada ? (s > 0 ? 0 : 2) : (s > 0 ? 1 : 3), a, { v: v, y: ALTO_DO_MIUDO[v] }]]);
    }
    C.sort(function (u, w) { return u[0] - w[0]; }); for (n = 0; n < C.length && n < teto; n++) L.push(C[n][1]); }
    return L;
  }
  // Móvel que se vasculha: [tipo do recipiente, soma na variação para a forma revirada].
  var GUARDA = { armario: ['armario', 1], geladeira: ['geladeira', 2], estante: ['estante', 1], comoda: ['comoda', 1], balcao: ['balcao', 1], caixote: ['caixote', 2], mala: ['mala', 2], 'caixa-cmc': ['caixote', 1] };
  var SEM_CORPO = { papeis: 1, roupas: 1, quadro: 1, 'miudo-de-parede': 1, brinquedo: 1, louca: 1, colchao: 1, mala: 1, baldes: 1 };
  // Categoria de saque de quem não tem a do ponto de interesse (plano/20-mapa.md §6.2).
  var PADRAO = { 'casa-terrea': 'saque-casa', sobrado: 'saque-casa', loja: 'saque-ferramenta', mercadinho: 'saque-mercado', posto: 'saque-posto', oficina: 'saque-oficina', galpao: 'saque-industrial', igreja: 'saque-casa' };
  var DA_COZINHA = { geladeira: 1, fogao: 1 };

  var B = { lista: null, porPedaco: new Map(), portas: [], malhaPortas: null, trocadas: Object.create(null), trancas: Object.create(null), pecas: Object.create(null), relogio: 0, mexendo: false, geoPorta: null, molhadas: Object.create(null), terreas: 0, sobrados: 0 };

  // Arquétipos e usos das cidades chegam de fora (73-predios-urbanos.js), antes de o mapa ser lido.
  var USOS = Object.create(null);
  /** op = { saque: categoria padrão, patio: [centro para a frente, meia largura, meia fundura], cenas: [[móveis], ...] } */
  function registrar(arq, A, op) { op = op || {}; ARQ[arq] = A; if (op.saque) PADRAO[arq] = op.saque; if (op.patio) PATIO[arq] = op.patio; if (op.cenas) CENAS[arq] = op.cenas; }
  /** U = { nome, cor, barrado, toldo, cruz, mobilia (lista de móveis ou chave de MOBILIA), saque, fora }: o que um prédio comum é por dentro e por fora. */
  function uso(nome, U) { USOS[nome] = U; if (U.mobilia && typeof U.mobilia !== 'string') { MOBILIA['uso:' + nome] = U.mobilia; U.mobilia = 'uso:' + nome; } }
  /** Móvel novo: guarda = [tipo de recipiente, soma na variação para a forma revirada] ou null; semCorpo: não barra ninguém. */
  function movel(id, guarda, semCorpo) { if (guarda) GUARDA[id] = guarda; if (semCorpo) SEM_CORPO[id] = 1; }
  function espalhar(t) { for (var h = 7, i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 1000003; return h; } // o acaso de um prédio de cidade sai do id, não da ordem no mapa

  // ── a lista de prédios do mapa ─────────────────────────────────────────────────────────────
  function chave(cx, cz) { return (cx + 512) * 1024 + cz + 512; }
  function novo(id, arq, x, z, rumo, giro, cor, saque, usa) {
    if (CENARIOS[id] && CENARIOS[id].arq) arq = CENARIOS[id].arq;
    var A = ARQ[arq];
    if (!A) return;
    var r = -(rumo || 0) * Math.PI / 2 + (giro || 0) * Math.PI / 180;
    if (Math.abs(r - Math.round(r / (Math.PI / 2)) * Math.PI / 2) < 1e-9) r = Math.round(r / (Math.PI / 2)) * Math.PI / 2;
    var L = A.larg || A.nx * CEL, P = A.prof || A.nz * CEL, c = Math.cos(r), s = Math.sin(r);
    if (Math.abs(c) < 1e-9) c = 0; if (Math.abs(s) < 1e-9) s = 0;
    var F = FACHADA[id] || (usa && USOS[usa]) || null, urbano = usa !== undefined;
    var p = { id: id, arq: arq, uso: usa || '', urbano: urbano, A: A, x: x, z: z, rumo: r, c: c, s: s, hx: L / 2, hz: P / 2, cor: F && F.cor !== undefined ? F.cor : cor, i: B.lista.length, y: null, F: F, saque: saque || (F && F.saque) || '', vila: id.indexOf('casa-') === 0 && id !== 'casa-do-sitio', cena: 0, luz: null, manchas: undefined, feitio: espalhar(id) };
    if (p.vila && arq === 'casa-terrea') p.cena = B.terreas++ + Mundo.semente % 6; else if (urbano) p.cena = B.lista.length * 5 + Mundo.semente % 7; else if (arq === 'sobrado') p.cena = B.sobrados++ + Mundo.semente % 2;
    B.lista.push(p);
    var k = chave(Math.floor(x / 64), Math.floor(z / 64)), l = B.porPedaco.get(k);
    if (l) l.push(p); else B.porPedaco.set(k, [p]);
  }
  function listar(m) {
    if (B.lista) return;
    B.lista = []; B.semMato = (m.chao || []).filter(function (q) { return q[5] === 0 || q[5] === 2; }).map(function (q) { var a = q[4] * Math.PI / 180; return { x: q[0], z: q[1], hx: q[2] - 0.3, hz: q[3] - 0.3, c: Math.cos(a), s: Math.sin(a) }; });
    for (var i = 0; i < m.pois.length; i++) { var p = m.pois[i]; if (p.montar && p.arq) novo(p.id, p.arq, p.x, p.z, p.rumo, p.giro, (p.x * 7 + p.z) % 6 < 0 ? 0 : Math.floor(Math.abs(p.x + p.z)) % 6, p.saque, p.zona === 3 || p.zona === 4 ? p.uso || '' : undefined); }
    for (i = 0; i < m.casas.length; i++) { var c = m.casas[i]; novo('casa-' + i, c[0], c[1], c[2], c[3], 0, c[4]); }
    var extra = window.__PULSY_TEST__ && window.__PULSY_TEST__.prediosExtras; // testar-predios.mjs põe os seus aqui
    if (extra) m.predios = (m.predios || []).concat(extra);
    for (i = 0; m.predios && i < m.predios.length; i++) { c = m.predios[i]; novo(c[0], c[1], c[2], c[3], c[4], c[7] || 0, c[5], '', c[6] || ''); }
    for (i = 0; m.cascas && i < m.cascas.length && typeof Fachadas !== 'undefined'; i++) { // fechados: uma caixa com fachada; ninguém entra
      c = m.cascas[i]; ARQ['#'] = Fachadas.fechado(B.lista.length, c[3], c[4], c[5], c[7] || ''); novo('fechado-' + i, '#', c[0], c[1], c[2], 0, c[6], '', c[7] || ''); var q = B.lista[B.lista.length - 1]; q.casca = true; q.cor = c[6];
    }
    for (i = 0; m.campanha && i < m.campanha.length; i++) { c = m.campanha[i]; novo(c[0], c[1], c[2], c[3], c[4], c[7] || 0, c[5], '', c[6] || ''); } // a Quarentena entra por último
  }
  /** Retângulos que Estradas precisa nivelar, um por prédio. */
  function patamares(m) {
    listar(m);
    var l = B.lista.map(function (p) { return { x: p.x, z: p.z, hx: p.hx + 0.3, hz: p.hz + 0.3, rumo: p.rumo, arq: p.A.familia || p.arq, solto: p.urbano && !p.casca && !p.A.colado }; }), Q = m.chao || [];
    // galpões iguais lado a lado (a usina) são um prédio só: um nível para todos
    for (var a = 0; a < l.length; a++) for (var b = a + 1; l[a].solto && b < l.length; b++) if (l[b].arq === l[a].arq && l[b].rumo === l[a].rumo && Math.abs(l[a].rumo % Math.PI) < 1e-6 && Math.abs(l[a].z - l[b].z) < 0.1 && Math.abs(l[a].x - l[b].x) < l[a].hx + l[b].hx + 0.1) { var x0 = Math.min(l[a].x - l[a].hx, l[b].x - l[b].hx), x1 = Math.max(l[a].x + l[a].hx, l[b].x + l[b].hx); l[a].x = (x0 + x1) / 2; l[a].hx = (x1 - x0) / 2; l.splice(b, 1); b = a; }
    for (var i = 0; i < Q.length; i++) if (Q[i][5] === 1) l.push({ x: Q[i][0], z: Q[i][1], hx: Q[i][2], hz: Q[i][3], rumo: Q[i][4] * Math.PI / 180 });
    return l;
  }
  /** O ponto está dentro de um prédio, a menos de `margem` metros da parede, ou no pátio dele? */
  function ocupa(x, z, margem) {
    if (!B.lista) listar(Estradas.mapa());
    var m = Number.isFinite(margem) ? margem : 0, Q = B.semMato;
    for (var j = 0; j < Q.length; j++) { var qx = x - Q[j].x, qz = z - Q[j].z; if (Math.abs(qx * Q[j].c - qz * Q[j].s) <= Q[j].hx + m * 0.5 && Math.abs(qx * Q[j].s + qz * Q[j].c) <= Q[j].hz + m * 0.5) return true; } // calçada e trilha
    for (var dz = -1; dz <= 1; dz++) for (var dx = -1; dx <= 1; dx++) {
      var l = B.porPedaco.get(chave(Math.floor(x / 64) + dx, Math.floor(z / 64) + dz));
      if (l) for (var i = 0; i < l.length; i++) {
        var p = l[i], ex = x - p.x, ez = z - p.z;
        if (Math.abs(ex * p.c - ez * p.s) <= p.hx + m && Math.abs(ex * p.s + ez * p.c) <= p.hz + m) return true;
        var V = p.A.varanda, vx = ex * p.c - ez * p.s + p.hx, vz = ex * p.s + ez * p.c + p.hz; // o alpendre também é piso
        if (V && vx >= V[0] - 0.1 - m && vx <= V[1] + 0.1 + m && vz <= 0 && vz >= -2.3 - m) return true;
        var q = PATIO[p.arq]; // no pátio, o mato só avança pela beirada
        if (q && Math.abs(ex * p.c - ez * p.s) <= q[1] - 1 && Math.abs(ex * p.s + ez * p.c - q[0]) <= q[2] - 1) return true;
      }
    }
    return false;
  }
  var achadoEm = { p: null, lx: 0, lz: 0, debaixo: false };
  function predioEm(x, y, z) { // em que prédio (ou debaixo de que cobertura) está o ponto; sempre o mesmo objeto
    if (!B.lista) listar(Estradas.mapa());
    for (var dz = -1; dz <= 1; dz++) for (var dx = -1; dx <= 1; dx++) {
      var l = B.porPedaco.get(chave(Math.floor(x / 64) + dx, Math.floor(z / 64) + dz));
      if (l) for (var i = 0; i < l.length; i++) {
        var p = l[i]; if (p.casca) continue;
        var A = p.A, ex = x - p.x, ez = z - p.z, lx = ex * p.c - ez * p.s + p.hx, lz = ex * p.s + ez * p.c + p.hz, base = Mundo.altura(p.x, p.z) - 0.5;
        if (y < base) continue;
        achadoEm.p = p; achadoEm.debaixo = false;
        for (var cb = 0; A.cobre && cb < A.cobre.length; cb++) { var K = A.cobre[cb]; if (lx >= K[0] && lz >= K[1] && lx <= K[2] && lz <= K[3] && y < base + 0.6 + K[4]) { achadoEm.debaixo = true; return achadoEm; } }
        if (A.cobertura && lx >= 0 && lx <= 16 && lz >= 0 && lz <= 9.4 && y < base + 5.2) { achadoEm.debaixo = true; return achadoEm; }
        lx -= A.ox || 0; lz -= A.oz || 0;
        if (lx >= 0 && lz >= 0 && lx <= A.nx * CEL && lz <= A.nz * CEL && y < base + 0.6 + ANDAR * A.plantas.length * (A.pe || 1)) { achadoEm.lx = lx; achadoEm.lz = lz; return achadoEm; }
      }
    }
    return null;
  }
  /** (x, y, z) está debaixo de teto? Vale para a chuva, o som e a luz. */
  function dentro(x, y, z) { return !!predioEm(x, y, z) || (typeof Base !== 'undefined' && Base.coberto(x, y, z)); }   // o teto que o jogador fez também vale
  var PATIO = { posto: [-5, 15, 14], oficina: [-9.5, 8.5, 9], mercadinho: [-10, 9.5, 5.5] }; // [centro para a frente, meia largura, meia fundura]
  function sombras(cx, cz, r) {
    if (!B.lista) listar(Estradas.mapa());
    var l = B.porPedaco.get(chave(cx, cz));
    var Q = Estradas.mapa().chao || [], t;
    for (t = 0; t < Q.length; t++) if (Q[t][5] !== 1 && Math.floor(Q[t][0] / 64) === cx && Math.floor(Q[t][1] / 64) === cz) r.push(Q[t][5] >= 4 ? { chao: Q[t][5], x: Q[t][0], z: Q[t][1], hx: Q[t][2], hz: Q[t][3], rumo: Q[t][4] * Math.PI / 180 } : Q[t][5] >= 2 ? { solo: Q[t][5] === 2, x: Q[t][0], z: Q[t][1], hx: Q[t][2], hz: Q[t][3], rumo: Q[t][4] * Math.PI / 180, forca: 1 } : { patio: true, tom: 1.7, x: Q[t][0], z: Q[t][1], hx: Q[t][2], hz: Q[t][3], rumo: Q[t][4] * Math.PI / 180 });
    if (l) for (var i = 0; i < l.length; i++) {
      var q = PATIO[l[i].arq];
      if (q) r.push({ patio: true, x: l[i].x + q[0] * l[i].s, z: l[i].z + q[0] * l[i].c, hx: q[1], hz: q[2], rumo: l[i].rumo });
      var p = l[i], A = p.A, w = A.nx * CEL / 2, h = A.nz * CEL / 2, lx = (A.ox || 0) + w - p.hx, lz = (A.oz || 0) + h - p.hz;
      if (!q && !A.semTrilha) { // terra pisada em volta da casa e a trilha da porta até a rua
        r.push({ solo: true, x: p.x - 1.2 * p.s, z: p.z - 1.2 * p.c, hx: w * 1.45 + 1, hz: h * 1.5 + 1.5, rumo: p.rumo, forca: 1 });
        if (p.vila) { var ps = A.nz + 4.2, pl = (p.arq === 'loja' || p.arq === 'sobrado') ? -1 : 0; r.push({ solo: true, x: p.x - ps * p.s + pl * p.c, z: p.z - ps * p.c - pl * p.s, hx: 1.3, hz: 4.6, rumo: p.rumo, forca: 1 }); }
      }
      r.push({ x: p.x + lx * p.c + lz * p.s, z: p.z - lx * p.s + lz * p.c, hx: w * 1.25 + 0.6, hz: h * 1.25 + 0.6, rumo: p.rumo, forca: 1 });
      if (A.cobertura) r.push({ x: p.x + (4.7 - p.hz) * p.s, z: p.z + (4.7 - p.hz) * p.c, hx: 9.4, hz: 5.8, rumo: p.rumo, forca: 0.75 });
    }
  }

  /** Onde há piso de prédio perto do pedaço: [x, z, meia largura, meio fundo, cos, sen, altura]. As estradas recortam ali a malha delas. */
  function pisosEm(cx, cz) {
    if (!B.lista) listar(Estradas.mapa());
    var r = [], i, j, k;
    for (i = -1; i < 2; i++) for (j = -1; j < 2; j++) {
      var l = B.porPedaco.get(chave(cx + i, cz + j)); if (!l) continue;
      for (k = 0; k < l.length; k++) {
        var p = l[k]; if (p.recorte) { r.push(p.recorte); continue; }
        var A = p.A, w = A.nx * CEL / 2, h = A.nz * CEL / 2, lx = (A.ox || 0) + w - p.hx, lz = (A.oz || 0) + h - p.hz;
        r.push(p.recorte = [p.x + lx * p.c + lz * p.s, p.z - lx * p.s + lz * p.c, w + 0.07, h + 0.07, p.c, p.s, piso(p) - 0.002]); // até o meio da parede: entre casas coladas não sobra filete
      }
    }
    return r;
  }

  // Volume de cada prédio para a sombra no chão: um caixote e, se for o caso, as duas águas do telhado.
  function vultos(cx, cz, mais) {
    var l = B.porPedaco.get(chave(cx, cz));
    if (l) for (var i = 0; i < l.length; i++) {
      var p = l[i], A = p.A, w = A.nx * CEL, h = A.nz * CEL, alt = ANDAR * A.plantas.length * (A.pe || 1), y = Mundo.altura(p.x, p.z) + ACIMA;
      var lx = (A.ox || 0) + w / 2 - p.hx, lz = (A.oz || 0) + h / 2 - p.hz, x = p.x + lx * p.c + lz * p.s, z = p.z - lx * p.s + lz * p.c;
      mais(bloco(1, 1, 1, 0), x, y, z, p.rumo, w + 0.2, alt + (A.teto === 'telhado' ? 0 : 0.5), h + 0.2);
      if (A.tenda) mais(cumeeira(), x, y + alt - 0.1, z, p.rumo + Math.PI / 2, h + 0.2, A.queda + 0.1, w + 0.4); else
      if (A.teto === 'telhado') mais(cumeeira(), x, y + alt - 0.1, z, p.rumo, w + 0.2, A.queda ? A.queda + 0.2 : h / 4 + 0.2, h + 0.8);
      if (A.longe) for (var vq = 0; vq < A.longe.length; vq++) { var V = A.longe[vq], vx = V[0] + (A.ox || 0) - p.hx, vz = V[2] + (A.oz || 0) - p.hz; mais(bloco(1, 1, 1, 0), p.x + vx * p.c + vz * p.s, y + V[1], p.z - vx * p.s + vz * p.c, p.rumo, V[3], V[4], V[5]); } // torre, cobertura, lanternim
      if (A.igreja) mais(bloco(1, 1, 1, 0), p.x + (1.3 - p.hx) * p.c + (1.4 - p.hz) * p.s, y, p.z - (1.3 - p.hx) * p.s + (1.4 - p.hz) * p.c, p.rumo, 2.6, 9, 2.6);
      if (A.cobertura) mais(bloco(1, 1, 1, 0), p.x + (4.7 - p.hz) * p.s, y + 4.9, p.z + (4.7 - p.hz) * p.c, p.rumo, 16, 0.5, 9.4);
    }
  }
  function cumeeira() {
    if (B.pecas.cumeeira) return B.pecas.cumeeira;
    var g = new THREE.BufferGeometry(), a = -0.5, b = 0.5;
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, 0, a, a, 1, 0, b, 1, 0, a, 0, a, b, 1, 0, b, 0, a, a, 0, b, b, 0, b, b, 1, 0, a, 0, b, b, 1, 0, a, 1, 0, a, 0, a, a, 0, b, a, 1, 0, b, 0, a, b, 1, 0, b, 0, b], 3));
    return (B.pecas.cumeeira = g);
  }

  // ── montagem ───────────────────────────────────────────────────────────────────────────────
  // Peças de paleta própria não ficam no cache de Malhas: guardamos aqui e soltamos em `descartar`.
  function peca(id, pal, nome, vao, variacao) {
    var op = vao || variacao ? { vao: vao || 1, variacao: variacao || 0 } : undefined;
    if (typeof pal === 'string') return Malhas.peca(id, pal, op);
    var k = id + '|' + nome + '|' + (vao || 0) + '|' + (variacao || 0);
    return B.pecas[k] || (B.pecas[k] = Malhas.peca(id, pal, op));
  }
  function bloco(lx, ly, lz, hex) { var k = 'b' + lx + '|' + ly + '|' + lz + '|' + hex; return B.pecas[k] || (B.pecas[k] = Malhas.caixa(lx, ly, lz, hex)); }

  // Parede no meio de uma fila: as pontas (e o fundo) ficam encostadas em outra peça. Tirar esses
  // triângulos uma vez, na peça guardada, corta perto de metade do custo da casca.
  function semPontas(id, pal, nome, variacao) {
    var k = 'corte|' + id + '|' + nome + '|' + (variacao || 0);
    if (B.pecas[k]) return B.pecas[k];
    var g = peca(id, pal, nome, 0, variacao), P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, p = [], n = [], c = [], i, q;
    for (i = 0; i < P.length; i += 9) {
      var x = (P[i] + P[i + 3] + P[i + 6]) / 3, y = (P[i + 1] + P[i + 4] + P[i + 7]) / 3;
      if (Math.abs(N[i]) > 0.95 && (x < 0.02 || x > 1.98)) continue;
      if (Math.abs(N[i + 1]) > 0.95 && (y < 0.02 || y > 2.97)) continue;
      for (q = 0; q < 9; q++) { p.push(P[i + q]); n.push(N[i + q]); c.push(C[i + q]); }
    }
    var r = new THREE.BufferGeometry();
    r.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); r.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    if (id === 'parede-janela') r.beiras = Malhas.kit.beirasDe(r, pal);
    return (B.pecas[k] = r);
  }
  // Tom médio das faces de uma peça que olham para o lado dado: as versões de longe usam a cor da de perto.
  function tomDe(g, eixo, y0, y1) {
    var P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, r = 0, v = 0, b = 0, n = 0;
    for (var i = 0; i < P.length; i += 3) { if (Math.abs(N[i + eixo]) < 0.4 || P[i + 1] < y0 || P[i + 1] > y1) continue; r += C[i]; v += C[i + 1]; b += C[i + 2]; n++; }
    return n ? [r / n, v / n, b / n] : [0.3, 0.27, 0.22];
  }
  function chapa(faces) { // [[x0,y0,x1,y1,z,cor,corDeCima?], ...] de frente para −Z e a cópia de costas não existe
    var p = [], n = [], c = [];
    faces.forEach(function (f) { var q = [f[0], f[1], f[2], f[3], f[2], f[1], f[0], f[1], f[0], f[3], f[2], f[3]]; for (var i = 0; i < 12; i += 2) { p.push(q[i], q[i + 1], f[4]); n.push(0, 0, -1); var cv = f[6] && q[i + 1] === f[3] ? f[6] : f[5]; c.push(cv[0], cv[1], cv[2]); } });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return g;
  }
  // Parede vista de longe: só a face de fora, com o vão, o batente, a travessa e um brilho de vidro; as
  // tábuas da janela tampada e a linha da cheia continuam lá, para a troca não aparecer. `lado` −1 = fora é −Z.
  var VAO = [0.022, 0.022, 0.021], linear = new THREE.Color();
  function lin(hex) { linear.set(hex); return [linear.r, linear.g, linear.b]; }
  function paredeLonge(t, pal, nome, lado, tab) {
    var k = 'longe|' + t + '|' + nome + '|' + lado + '|' + (tab ? 1 : 0);
    if (B.pecas[k]) return B.pecas[k];
    var g = peca('parede', pal, nome), h = pal.agua || 0.45, z = -0.1, cima = tomDe(g, 2, h + 0.03, 2.6), topo = tomDe(g, 2, 2.9, 9), ag = pal.agua, yb = ag >= 2.9 ? 1.5 : ag, yp = ag >= 2.9 ? 0.12 : Math.min(0.12, ag * 0.5), baixo = ag ? tomDe(g, 2, yb - 0.004, yb + 0.004) : tomDe(g, 2, h * 0.4, h - 0.01), pe = ag ? tomDe(g, 2, yp - 0.004, yp + 0.004) : tomDe(g, 2, -1, 0.05), x0 = GP.portaX, x1 = x0 + GP.portaLargura, det = lin(pal.detalhe), f = [];
    if (ag > 1) det = [det[0] * 0.45 + 0.11, det[1] * 0.45 + 0.08, det[2] * 0.45 + 0.042]; // batente que ficou debaixo d'água
    if (h < 2.9) f.push([0, h, 2, Math.max(2.5, h), z, cima], [0, Math.max(2.5, h), 2, 3, z, cima, topo]);
    f.push([0, 0, 2, Math.min(3, h), z, pe, baixo]);
    if (t === 'J') {
      f.push([0.43, 0.94, 1.57, 2.17, -0.13, det], [0.5, 1, 1.5, 2.1, -0.135, VAO], [0.975, 1, 1.025, 2.1, -0.14, det], [0.5, 1.53, 1.5, 1.575, -0.14, det], [0.37, 0.93, 1.63, 1.0, -0.15, lin(pal.claro)]);
      if (tab) for (var i = 0; i < 3; i++) f.push([0.325, 1.08 + i * 0.33, 1.675, 1.25 + i * 0.33, -0.19, lin(i % 2 ? 0x6b5236 : 0x7a6247)]);
      else f.push([0.5, 1.72, 0.72, 2.1, -0.138, lin(0x55686f)], [1.2, 1, 1.5, 1.24, -0.138, lin(0x4a5c63)]);
    }
    if (t === 'P' || t === 'V') f.push([x0 - 0.07, 0, x1 + 0.07, GP.portaAltura + 0.07, -0.13, det], [x0, 0, x1, GP.portaAltura, -0.135, t === 'P' ? lin(0x5f4b37) : VAO]);
    if (t === 'P') f.push([x0 + 0.14, 0.17, x1 - 0.14, 0.84, -0.137, lin(0x43331f)], [x0 + 0.14, 1.12, x1 - 0.14, 1.96, -0.137, lin(0x43331f)]);
    if (t === 'G') f = [[0, 0, 2, 2.6, -0.02, VAO], [0, 2.6, 2, 3, -0.1, cima]];
    var r = chapa(f);
    if (lado > 0) { r.rotateY(Math.PI); r.translate(2, 0, 0); }
    return (B.pecas[k] = r);
  }
  // Quina de longe: as duas faces de fora do pilar, do piso ao teto. É o que fecha a fresta entre as
  // chapas de duas paredes. `qual`: bit 0 = lado +X, bit 1 = lado +Z.
  function pilarLonge(pal, nome, qual) {
    var k = 'longe|pilar|' + (nome || pal) + '|' + qual;
    if (B.pecas[k]) return B.pecas[k];
    var c = tomDe(peca('pilar', pal, nome), 0, 0.5, 2.5), c2 = [c[0] * 0.62, c[1] * 0.62, c[2] * 0.6], sx = qual & 1 ? 1 : -1, sz = qual & 2 ? 1 : -1, e = 0.15, p = [], n = [], cc = [], i, lados = [];
    function quad(x0, z0, x1, z1, y0, y1, nx, nz, ca, cb) { // de baixo para cima, virado para (nx, nz)
      var V = [[x0, y0, z0, ca], [x1, y0, z1, ca], [x1, y1, z1, cb], [x0, y0, z0, ca], [x1, y1, z1, cb], [x0, y1, z0, cb]], cr = (z1 - z0) * nx - (x1 - x0) * nz; // produto com o vertical
      if (cr > 0) V = [V[0], V[2], V[1], V[3], V[5], V[4]];
      for (i = 0; i < 6; i++) { p.push(V[i][0], V[i][1], V[i][2]); n.push(nx, 0, nz); cc.push(V[i][3][0], V[i][3][1], V[i][3][2]); }
    }
    quad(sx * e, -e, sx * e, e, 0, 3, sx, 0, c2, c); quad(-e, sz * e, e, sz * e, 0, 3, 0, sz, c2, c);
    quad(-sx * e, -e, -sx * e, e, 0, 3, -sx, 0, c2, c); quad(-e, -sz * e, e, -sz * e, 0, 3, 0, -sz, c2, c); // e as de dentro, para quem olha rente
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    return (B.pecas[k] = g);
  }
  // Telhado de longe: as fiadas de telha viram degraus de cor (a beirada clara, a junta escura), a
  // cumeeira e as duas empenas, que encostam no telhado e na parede sem deixar fresta.
  function telhadoLonge(LX, LZ, pal, nome) {
    var k = 'longe|telhado|' + LX + '|' + LZ + '|' + nome;
    if (B.pecas[k]) return B.pecas[k];
    var c = tomDe(peca('telhado', pal, nome, LZ / CEL), 1, 0.05, 99), e = tomDe(peca('parede', pal, nome), 2, 2.4, 2.6), e0 = [e[0] * 0.76, e[1] * 0.76, e[2] * 0.76], v = LZ, h = v * 0.25, b = 0.42, ga = 0.1, zb = -b, yb = -b * 0.5, dz = v / 2 + b, dy = h - yb, l = Math.sqrt(dz * dz + dy * dy), n = Math.max(2, Math.round(l / 0.52)), ny = dz / l, nz = dy / l, p = [], nn = [], cc = [], s, i, x0 = -0.02, x1 = LX + 0.02;
    function pt(s2, x, t, alto) { var z = zb + dz * t - nz * alto, y = yb + dy * t + ny * alto; return [x, y, s2 ? v - z : z]; }
    function tri(a, b2, d, nx, nyy, nzz, ca, cb, cd) {
      var ux = b2[0] - a[0], uy = b2[1] - a[1], uz = b2[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2], q = (uy * wz - uz * wy) * nx + (uz * wx - ux * wz) * nyy + (ux * wy - uy * wx) * nzz;
      if (q < 0) { var tt = b2; b2 = d; d = tt; tt = cb; cb = cd; cd = tt; }
      p.push(a[0], a[1], a[2], b2[0], b2[1], b2[2], d[0], d[1], d[2]); for (var j = 0; j < 3; j++) nn.push(nx, nyy, nzz); cc.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cd[0], cd[1], cd[2]);
    }
    for (s = 0; s < 2; s++) {
      var d = s ? 1 : -1, det = lin(pal.detalhe);
      for (i = 0; i < n; i++) {
        for (var me2 = 0; me2 < 2; me2++) {
        var q = [1.06, 0.98, 0.92, 0.84][Math.floor(acaso(i, s + me2 * 5, LX) * 3.99)] * 0.94, xm = LX * (0.25 + 0.5 * acaso(i, s + 9, LX)), ca = [c[0] * 1.16 * q, c[1] * 1.16 * q, c[2] * 1.16 * q], cb = [c[0] * 0.72 * q, c[1] * 0.72 * q, c[2] * 0.72 * q], xa0 = me2 ? xm : x0, xa1 = me2 ? x1 : xm, A = pt(s, xa0, i / n, ga + 0.03), D = pt(s, xa1, i / n, ga + 0.03), T = pt(s, xa0, (i + 1) / n, ga + 0.03), U = pt(s, xa1, (i + 1) / n, ga + 0.03);
        tri(A, D, U, 0, ny, d * nz, ca, ca, cb); tri(A, U, T, 0, ny, d * nz, ca, cb, cb);
        }
      }
      var B0 = pt(s, x0, 0, 0), B1 = pt(s, x1, 0, 0), B2 = pt(s, x1, 0, ga + 0.03), B3 = pt(s, x0, 0, ga + 0.03), I0 = pt(s, x0, (b + 0.1) / dz, 0), I1 = pt(s, x1, (b + 0.1) / dz, 0);
      tri(B0, B1, B2, 0, 0, d, det, det, det); tri(B0, B2, B3, 0, 0, d, det, det, det); // testeira do beiral
      var esc = lin(pal.escuro); tri(B0, B1, I1, 0, -1, 0, esc, esc, esc); tri(B0, I1, I0, 0, -1, 0, esc, esc, esc);  // forro do beiral
      // empena da face da parede até debaixo da telha, e a beirada da telha por cima dela
      var X = s ? LX + 0.1 : -0.1, xt = s ? x1 : x0, sx = s ? 1 : -1;
      tri([X, -0.02, -0.1], [X, -0.02, v + 0.1], [X, h + 0.02, v / 2], sx, 0, 0, e0, e0, e);
      for (i = 0; i < 2; i++) { var K0 = pt(i, xt, 0, -0.02), K1 = pt(i, xt, 1, -0.02), K2 = pt(i, xt, 1, ga + 0.03), K3 = pt(i, xt, 0, ga + 0.03); K0[0] = K1[0] = K2[0] = K3[0] = s ? LX + 0.11 : -0.11; tri(K0, K1, K2, sx, 0, 0, det, det, det); tri(K0, K2, K3, sx, 0, 0, det, det, det); }
    }
    var c1 = pt(0, x0 - 0.09, 1, ga + 0.03), c2 = pt(0, x1 + 0.09, 1, ga + 0.03), c3 = pt(1, x1 + 0.09, 1, ga + 0.03), c4 = pt(1, x0 - 0.09, 1, ga + 0.03), cm = [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8]; c1[1] = c2[1] = c3[1] = c4[1] = c1[1] + 0.012; c1[2] = c2[2] -= 0.1; c3[2] = c4[2] += 0.1;
    tri(c1, c2, c3, 0, 1, 0, cm, cm, cm); tri(c1, c3, c4, 0, 1, 0, cm, cm, cm); // cumeeira
    // a telha passa 11 cm da linha da parede: tampa de cima entre a água e a empena
    for (s = 0; s < 2; s++) for (i = 0; i < 2; i++) { var xa = i ? x1 : -0.11, xb = i ? LX + 0.11 : x0, W0 = pt(s, xa, 0, ga + 0.03), W1 = pt(s, xb, 0, ga + 0.03), W2 = pt(s, xb, 1, ga + 0.03), W3 = pt(s, xa, 1, ga + 0.03), dn = s ? 1 : -1; tri(W0, W1, W2, 0, ny, dn * nz, c, c, c); tri(W0, W2, W3, 0, ny, dn * nz, c, c, c); }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    return (B.pecas[k] = g);
  }
  // Piso inteiro do prédio: tábuas corridas (ou cimento queimado) com a beirada escura junto às paredes.
  var TOM_PISO = { madeira: [0x8a7253, 0xa38a66, 0x7d674a, 0x94805d], concreto: [0x8f8d84, 0x97958b, 0x888679, 0x929085], terra: [0x5f4d38, 0x65523c, 0x5a4934, 0x614f39] };
  function assoalho(LX, LZ, tipo, lama) {
    var k = 'piso|' + LX + '|' + LZ + '|' + tipo + '|' + (lama ? 1 : 0);
    if (B.pecas[k]) return B.pecas[k];
    // madeira: tábua de 0,5 m por fiada, cortada a cada metro para a luz da janela ter onde pousar
    var fx = tipo === 'madeira' ? 0.5 : 1, n = Math.round(LZ / fx), ni = Math.round(LX), p = [], nn = [], c = [], cor = new THREE.Color(), barro = new THREE.Color(0x7a6549), i, j, q;
    for (j = 0; j < n; j++) for (i = 0; i < ni; i++) {
      cor.set(TOM_PISO[tipo][tipo === 'madeira' ? 3 : (Math.floor(j / 2) * 7 + Math.floor(i / 2) * 3) % 4]);
      var z0 = j * fx, z1 = z0 + fx, V = [i, z0, i, z1, i + 1, z1, i, z0, i + 1, z1, i + 1, z0];
      for (q = 0; q < 12; q += 2) {
        var x = V[q], z = V[q + 1], m = Math.min(x, LX - x, z, LZ - z), t = 0.7 + 0.3 * Math.min(1, m / 0.6), r = cor.r, v = cor.g, b = cor.b;
        if (lama) { var f = limitar(Malhas.kit.ruido(x * 0.55 + 4, 2, z * 0.55) * 1.9 - 0.35 + (m < 0.7 ? 0.3 : 0), 0.12, 0.92), g2 = 0.85 + 0.35 * Malhas.kit.ruido(x * 1.7, 5, z * 1.7); r += (barro.r * g2 - r) * f; v += (barro.g * g2 - v) * f; b += (barro.b * g2 - b) * f; } // barro seco, mais grosso nos cantos
        p.push(x, 0, z); nn.push(0, tipo === 'madeira' ? 2 : 5, 0); c.push(r * t, v * t, b * t);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return (B.pecas[k] = g);
  }

  function planta(p, a) { return p.A.plantas[Math.min(a, p.A.plantas.length - 1)]; }
  function arestaX(pl, i, j) { return pl[j * 2].charAt(i * 2 + 1); } // ao longo de X, na linha j
  function arestaZ(pl, i, j) { return pl[j * 2 + 1].charAt(i * 2); } // ao longo de Z, na coluna i
  function escadaEm(A, a, i, j) { return A.escada && a > 0 && i === A.escada[0] && (j === A.escada[1] || j === A.escada[1] + 1); }

  function acaso(a, b, c) { var s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); }
  /** Janela tampada com tábuas? Sai da posição, não da ordem: a luz pergunta antes de a parede existir. */
  function tampada(p, nivel, lx, lz, deZ) { return acaso((p.A.casca ? p.feitio % 977 : p.i * 3) + nivel, lx + (deZ ? 50 : 0), lz) < (p.A.casca ? (nivel ? 0.06 : p.A.tabuas || 0.06) : p.F && !p.A.igreja ? 0.22 : 0.32); }
  /** Até que altura está erguida a porta de enrolar nesta aresta: 0 fechada, 1,25 (passa-se agachado) ou 2,1. */
  function rolo(p, lx, lz, deZ) { var q = acaso(p.feitio % 991, lx + (deZ ? 50 : 0), lz + 3); return q < 0.5 ? 0 : q < 0.85 ? 1.25 : 2.1; }
  var CLARO = { J: 1.1, L: 1.9, G: 4.6, V: 1.8, W: 2.6, Q: 2.3, A: 2.6, ' ': 4.6, B: 0.9 }; // quanto cada vão ilumina; o resto é fresta

  // ── luz de dentro ──────────────────────────────────────────────────────────────────────────
  // Uma conta por prédio: cômodos (o que as paredes separam), as janelas de cada um e a sobra que passa
  // de um para o outro. `em` responde quanto chega num ponto: céu frio pela janela, rebote quente da
  // mancha de sol no piso e a sobra; cantos e teto escurecem. Sai como cor de vértice (Cenario.copiar).
  function iluminar(p) {
    if (p.luz) return p.luz;
    if (p.A.hall) return (p.luz = breu(p));
    var A = p.A, nx = A.nx, nz = A.nz, d = Palco.direcaoSol, solX = d.x * p.c - d.z * p.s, solZ = d.x * p.s + d.z * p.c, solY = d.y, alto = ANDAR * (A.pe || 1), P = [], a, i, j, k;
    for (a = 0; a < A.plantas.length; a++) {
      var pl = A.plantas[a], sala = new Int8Array(nx * nz).fill(-1), S = [], fila = [];
      var abre = function (t) { return t === ' ' || t === 'M'; };
      for (i = 0; i < nx * nz; i++) {
        if (sala[i] >= 0) continue;
        var s = { x0: 99, x1: 0, z0: 99, z1: 0, area: 0, amb: 0, j: [], viz: [] }, n = S.length; S.push(s); fila.length = 0; fila.push(i); sala[i] = n;
        while (fila.length) {
          var c = fila.pop(), ci = c % nx, cj = (c - ci) / nx; s.area += 4; s.x0 = Math.min(s.x0, ci * 2); s.x1 = Math.max(s.x1, ci * 2 + 2); s.z0 = Math.min(s.z0, cj * 2); s.z1 = Math.max(s.z1, cj * 2 + 2);
          if (ci > 0 && sala[c - 1] < 0 && abre(arestaZ(pl, ci, cj))) { sala[c - 1] = n; fila.push(c - 1); }
          if (ci < nx - 1 && sala[c + 1] < 0 && abre(arestaZ(pl, ci + 1, cj))) { sala[c + 1] = n; fila.push(c + 1); }
          if (cj > 0 && sala[c - nx] < 0 && abre(arestaX(pl, ci, cj))) { sala[c - nx] = n; fila.push(c - nx); }
          if (cj < nz - 1 && sala[c + nx] < 0 && abre(arestaX(pl, ci, cj + 1))) { sala[c + nx] = n; fila.push(c + nx); }
        }
      }
      var ver = function (t, lx, lz, deZ, ca, cb) { // ca, cb: células dos dois lados (−1 = fora)
        var ext = ca < 0 || cb < 0;
        if (t === '#' || (t === 'M' || t === ' ') && !ext) return;
        if (ca >= 0 && cb >= 0) { var g = t === 'P' ? 0.22 : 0.5; if (sala[ca] !== sala[cb]) { S[sala[ca]].viz.push([sala[cb], g]); S[sala[cb]].viz.push([sala[ca], g]); } return; }
        var fora = ca < 0 ? -1 : 1, q = S[sala[ca < 0 ? cb : ca]], tab = t === 'J' && tampada(p, a, lx, lz, deZ); // a normal para dentro é −fora
        var w = t === 'J' && tab ? 0.6 : t === 'R' ? rolo(p, lx, lz, deZ) * 0.9 + 0.05 : CLARO[t] || 0.22, nxd = deZ ? -fora : 0, nzd = deZ ? 0 : -fora, sol = -(solX * nxd + solZ * nzd); // > 0: o sol entra
        var o = { t: t, tab: tab, x: lx + (deZ ? 0 : 1), y: t === 'J' || t === 'L' ? 1.55 : t === 'B' ? alto - 0.8 : 1.2, z: lz + (deZ ? 1 : 0), nx: nxd, nz: nzd, w: w, sol: sol > 0.12 && t !== 'P' && t !== 'R' && t !== 'B' && t !== 'M' ? sol * w : 0, deZ: deZ, bx: 0, bz: 0 };
        o.bx = limitar(o.x - solX / solY * o.y, q.x0 + 0.4, q.x1 - 0.4); o.bz = limitar(o.z - solZ / solY * o.y, q.z0 + 0.4, q.z1 - 0.4);
        q.j.push(o); q.amb += w + o.sol * 1.6;
      };
      for (j = 0; j <= nz; j++) for (i = 0; i < nx; i++) ver(arestaX(pl, i, j), i * 2, j * 2, false, j ? (j - 1) * nx + i : -1, j < nz ? j * nx + i : -1);
      for (i = 0; i <= nx; i++) for (j = 0; j < nz; j++) ver(arestaZ(pl, i, j), i * 2, j * 2, true, i ? j * nx + i - 1 : -1, i < nx ? j * nx + i : -1);
      if (A.cima && !a) for (k = 0; k < 4; k++) for (i = 0; i < A.cima[k].length; i++) if (A.cima[k][i] === 'B') { if (k < 2) ver('B', i * 2, k * nz * 2, false, k ? (nz - 1) * nx + i : -1, k ? -1 : i); else ver('B', (k - 2) * nx * 2, i * 2, true, k > 2 ? i * nx + nx - 1 : -1, k > 2 ? -1 : i * nx); }
      for (k = 0; k < S.length; k++) S[k].amb = 0.6 + (A.claraboia || 0) + Math.min(0.4, S[k].amb / (S[k].area + 6) * 1.3);
      for (var volta = 0; volta < 2; volta++) for (k = 0; k < S.length; k++) for (i = 0; i < S[k].viz.length; i++) { var v = S[S[k].viz[i][0]].amb * (0.55 + S[k].viz[i][1] * 0.6); if (v > S[k].amb) S[k].amb = v; }
      P.push({ sala: sala, S: S });
    }
    var L = { r: 1, g: 1, b: 1, andares: P, alto: alto, solX: solX, solY: solY, solZ: solZ };
    L.salaEm = function (lx, y, lz) { // número da sala + 100 × andar
      var a2 = limitar(Math.floor((y + 0.05) / alto), 0, P.length - 1), ci = limitar(Math.floor(lx / 2), 0, nx - 1), cj = limitar(Math.floor(lz / 2), 0, nz - 1);
      return P[a2].sala[cj * nx + ci] + a2 * 100;
    };
    L.em = function (X, Y, Z, NX, NY, NZ, qual) {
      var ex = X - p.x, ez = Z - p.z, lx = ex * p.c - ez * p.s - L.ox, lz = ex * p.s + ez * p.c - L.oz, y = Y - p.y, ax = NX * p.c - NZ * p.s, az = NX * p.s + NZ * p.c;
      if (qual < 0) qual = L.salaEm(lx + ax * 0.25, y + NY * 0.2, lz + az * 0.25);
      var a2 = qual / 100 | 0, q = P[a2].S[qual % 100], ly = y - a2 * alto, ceu = 0, sol = 0, i2;
      for (i2 = 0; i2 < q.j.length; i2++) {
        var J = q.j[i2], dx = J.x - lx, dy = J.y - ly, dz = J.z - lz, d2 = dx * dx + dy * dy + dz * dz, dd = Math.sqrt(d2) || 1, cj2 = -(dx * J.nx + dz * J.nz) / dd, cs = (dx * ax + dy * NY + dz * az) / dd;
        if (cj2 > 0) { cs = cs * 0.75 + 0.25; if (cs > 0) ceu += J.w * (0.25 + 0.75 * cj2) * (cj2 < 0.16 ? cj2 * 6.25 : 1) * cs / (d2 + 1.1); } // a parede da própria janela não recebe luz dela: some aos poucos, senão um painel ficava claro e o vizinho não
        if (J.sol) { dx = J.bx - lx; dy = 0.05 - ly; dz = J.bz - lz; d2 = dx * dx + dy * dy + dz * dz; dd = Math.sqrt(d2) || 1; cs = (dx * ax + dy * NY + dz * az) / dd * 0.7 + 0.3; if (cs > 0) sol += J.sol * cs / (d2 + 1.3); }
      }
      ceu *= 3; sol *= 2.4;
      // cantos: perto do encontro com outra parede ou com o teto chega menos luz
      var ao = 1, h; if (ax < 0.6 && ax > -0.6) { h = Math.min(lx - q.x0, q.x1 - lx); if (h < 0.9) ao *= 0.72 + 0.31 * (h < 0 ? 0 : h); } if (az < 0.6 && az > -0.6) { h = Math.min(lz - q.z0, q.z1 - lz); if (h < 0.9) ao *= 0.72 + 0.31 * (h < 0 ? 0 : h); }
      h = alto - ly; if (h < 0.9 && NY > -0.6) ao *= 0.8 + 0.22 * (h < 0 ? 0 : h);
      var amb = q.amb;
      L.r = Math.min(1.6, amb * 1.06 + ceu * 0.9 + sol * 1.2) * ao; L.g = Math.min(1.5, amb * 0.98 + ceu * 0.98 + sol * 1.0) * ao; L.b = Math.min(1.45, amb * 0.9 + ceu * 1.06 + sol * 0.76) * ao;
    };
    L.ox = (A.ox || 0) - p.hx; L.oz = (A.oz || 0) - p.hz;
    return (p.luz = L);
  }
  // Galpão às escuras (A.hall): vários módulos em fila são um salão só, com as mesmas luzes para todos, senão a emenda
  // apareceria no piso. hall = { u0: onde este módulo começa no salão, U: comprimento, V: fundo, alto, amb: [r, g, b],
  // F: [[u, y, v, alcance, r, g, b, nu, ny, nv], ...] } (nu, ny, nv = para onde o foco olha; sem eles, para todo lado).
  function breu(p) {
    var A = p.A, H = A.hall, F = H.F, L = { r: 1, g: 1, b: 1, andares: [{ sala: new Int8Array(A.nx * A.nz), S: [{ x0: 0, x1: A.nx * 2, z0: 0, z1: A.nz * 2, area: 1, amb: 0.2, j: [], viz: [] }] }], alto: H.alto, solX: 0, solY: 1, solZ: 0, ox: -p.hx, oz: -p.hz };
    L.salaEm = function () { return 0; };
    L.em = function (X, Y, Z, NX, NY, NZ) {
      var ex = X - p.x, ez = Z - p.z, u = ex * p.c - ez * p.s + p.hx + H.u0, v = ex * p.s + ez * p.c + p.hz, y = Y - p.y, au = NX * p.c - NZ * p.s, av = NX * p.s + NZ * p.c, ao = 1, h, i;
      var r = H.amb[0], g = H.amb[1], b = H.amb[2];
      for (i = 0; i < F.length; i++) {
        var f = F[i], du = f[0] - u, dy = f[1] - y, dv = f[2] - v, d2 = du * du + dy * dy + dv * dv, k = 1 - d2 / (f[3] * f[3]); if (k <= 0) continue;
        var d = Math.sqrt(d2) || 1, cs = 0.3 + 0.7 * (du * au + dy * NY + dv * av) / d; if (cs <= 0) continue;
        if (f.length > 7) { var cj = -(du * f[7] + dy * f[8] + dv * f[9]) / d; cs *= cj < 0 ? 0.06 : 0.1 + 0.9 * cj; }
        k = k * k * cs / (0.35 + d2 * 0.055); r += f[4] * k; g += f[5] * k; b += f[6] * k;
      }
      if (au < 0.6 && au > -0.6) { h = Math.min(u, H.U - u); if (h < 1.2) ao *= 0.6 + 0.33 * (h < 0 ? 0 : h); } if (av < 0.6 && av > -0.6) { h = Math.min(v, H.V - v); if (h < 1.2) ao *= 0.6 + 0.33 * (h < 0 ? 0 : h); }
      if (NY < 0.6) { h = y; if (h < 1) ao *= 0.72 + 0.28 * (h < 0 ? 0 : h); }
      L.r = Math.min(1.7, r) * ao; L.g = Math.min(1.6, g) * ao; L.b = Math.min(1.5, b) * ao;
    };
    return L;
  }
  /** Quanto o lugar é escuro mesmo de dia, de 0 a 1 (galpão às escuras). É o que faz a lanterna acender de dia. */
  function escuridao(x, y, z) { var p = predioEm(x, y, z); return p && !p.debaixo && p.p.A.hall ? p.p.A.hall.breu : 0; }
  /** Quanto da luz de fora chega em (x, y, z), de 0 a 1: 1 ao ar livre; dentro de casa, conforme a janela. */
  function luzEm(x, y, z) {
    var p = predioEm(x, y, z);
    if (!p || p.debaixo) return p ? 0.7 : 1;
    var L = iluminar(p.p); if (!p.p.y && p.p.y !== 0) return 0.5;
    L.em(x, y, z, 0, 1, 0, L.salaEm(p.lx, y - p.p.y, p.lz));
    return limitar((L.r + L.g + L.b) / 3 * 0.85, 0.22, 0.85);
  }

  // Manchas de sol: o vão da janela projetado, na direção do sol, no piso e nas paredes do cômodo. A
  // travessa vira sombra entre os vidros; a janela com tábuas deixa passar só as frestas.
  function recortar(Q, eixo, lim, maior) { // Sutherland-Hodgman contra um plano do cômodo
    var R = [], n = Q.length, i;
    for (i = 0; i < n; i++) {
      var a = Q[i], b = Q[(i + 1) % n], da = maior ? a[eixo] - lim : lim - a[eixo], db = maior ? b[eixo] - lim : lim - b[eixo];
      if (da >= 0) R.push(a);
      if ((da >= 0) !== (db >= 0)) { var t = da / (da - db); R.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); }
    }
    return R;
  }
  function manchasDeSol(p, L, so) { // `so`: um andar apenas (os prédios das cidades desenham o interior andar por andar)
    if (so === undefined && p.manchas !== undefined) return p.manchas;
    var A = p.A, pos = [], nor = [], cor = [], a, k, i, pn, e = 0.115, kp = new THREE.Color(TOM_PISO[A.piso][1]), kw = new THREE.Color(p.corDentro || (A.paleta || REBOCO[p.cor % REBOCO.length]).base), urb = so !== undefined;
    for (a = so || 0; a < (urb ? so + 1 : L.andares.length); a++) for (k = 0; k < L.andares[a].S.length; k++) {
      var q = L.andares[a].S[k], yb = a * L.alto, lim = [[q.x0 + e, q.x1 - e], [0.014, L.alto - 0.2], [q.z0 + e, q.z1 - e]], D = [-L.solX, -L.solY, -L.solZ];
      for (i = 0; i < q.j.length; i++) {
        var J = q.j[i]; if (!J.sol || J.t === 'V') continue;
        var fr = J.t === 'G' || J.t === ' ' ? [[-0.95, 0.95, 0.02, 2.55]] : J.t === 'A' || J.t === 'Q' ? [[-0.88, 0.88, 0.02, 2.05]] : J.t === 'W' ? [[-0.85, 0.85, 0.55, 2.3]] : J.t === 'L' ? [[-0.82, -0.02, 1, 2.15], [0.02, 0.82, 1, 2.15]] : urb && !J.tab ? [[-0.47, -0.03, 1.02, 2.08], [0.03, 0.47, 1.02, 2.08]] : J.tab ? [[-0.48, 0.48, 1.26, 1.4], [-0.48, 0.48, 1.6, 1.72], [-0.48, 0.48, 1.93, 2.08]] : [[-0.47, -0.03, 1.02, 1.52], [0.03, 0.47, 1.02, 1.52], [-0.47, -0.03, 1.58, 2.08], [0.03, 0.47, 1.58, 2.08]];
        var va = A.varanda && !J.deZ && J.z === 0 && J.x > A.varanda[0] && J.x < A.varanda[1] ? 1.42 : 9; // o alpendre corta o sol alto
        for (pn = 0; pn < fr.length; pn++) {
          var F = fr[pn], y1 = Math.min(F[3], va); if (y1 <= F[2] + 0.05) continue;
          var C = [[F[0], F[2]], [F[1], F[2]], [F[1], y1], [F[0], y1]].map(function (u) { return [J.x + (J.deZ ? 0 : u[0]) + J.nx * 0.1, u[1], J.z + (J.deZ ? u[0] : 0) + J.nz * 0.1]; });
          for (var pl = 0; pl < 3; pl++) { // 0 = parede em x, 1 = piso, 2 = parede em z
            var lado = D[pl] > 0 ? 1 : 0; if (pl !== 1 && Math.abs(D[pl]) < 0.05) continue;
            var alvo = pl === 1 ? lim[1][0] : lim[pl][lado], Q = C.map(function (v) { var t = (alvo - v[pl]) / D[pl]; return [v[0] + D[0] * t, v[1] + D[1] * t, v[2] + D[2] * t]; });
            if (pl !== 1 && (J.deZ ? 0 : 2) === pl && Math.abs(C[0][pl] - alvo) < 0.3) continue;
            for (var ex = 0; ex < 3 && Q.length > 2; ex++) if (ex !== pl) { Q = recortar(Q, ex, lim[ex][0], true); Q = recortar(Q, ex, lim[ex][1], false); }
            if (Q.length < 3) continue;
            var N = [0, 0, 0]; N[pl] = pl === 1 ? 1 : (lado ? -1 : 1); var kk = pl === 1 ? kp : kw, f = pl === 1 ? 1.05 : 0.95;
            for (var t2 = 1; t2 < Q.length - 1; t2++) {
              var T = [Q[0], Q[t2], Q[t2 + 1]], u1 = [T[1][0] - T[0][0], T[1][1] - T[0][1], T[1][2] - T[0][2]], u2 = [T[2][0] - T[0][0], T[2][1] - T[0][1], T[2][2] - T[0][2]], cr = (u1[1] * u2[2] - u1[2] * u2[1]) * N[0] + (u1[2] * u2[0] - u1[0] * u2[2]) * N[1] + (u1[0] * u2[1] - u1[1] * u2[0]) * N[2];
              if (Math.abs(cr) < 1e-5) continue;
              if (cr < 0) T = [T[0], T[2], T[1]];
              for (var w2 = 0; w2 < 3; w2++) { pos.push(T[w2][0], T[w2][1] + yb, T[w2][2]); nor.push(N[0], N[1], N[2]); cor.push(kk.r * f, kk.g * f, kk.b * f); }
            }
          }
        }
      }
    }
    if (!pos.length) return urb ? null : (p.manchas = null);
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
    if (!urb) p.manchas = g;
    return g;
  }

  /** Altura do piso do térreo. Na cidade o vizinho pode estar mais alto, e a malha do chão (células de 4 m) entraria na sala: o piso sobe até passar dela. */
  function piso(p) {
    if (p.piso !== undefined) return p.piso;
    var y = Mundo.altura(p.x, p.z) + ACIMA, h = Mundo.terreno, i, k;
    if (p.urbano || p.vila) for (i = -4; i <= 4; i++) for (k = -4; k <= 4; k++) {
      var lx = (p.hx - 0.1) * i / 4, lz = (p.hz - 0.1) * k / 4, x = (p.x + lx * p.c + lz * p.s) / 4, z = (p.z - lx * p.s + lz * p.c) / 4, a = Math.floor(x), b = Math.floor(z), u = x - a, v = z - b, B1 = h(a * 4 + 4, b * 4), C1 = h(a * 4, b * 4 + 4), D = u + v < 1 ? h(a * 4, b * 4) : h(a * 4 + 4, b * 4 + 4);
      y = Math.max(y, 0.03 + (u + v < 1 ? D + (B1 - D) * u + (C1 - D) * v : D + (C1 - D) * (1 - u) + (B1 - D) * (1 - v)));
    }
    return (p.piso = y + (p.A.tenda ? 0.07 : 0)); // o piso de lona passa por cima da mancha de contato
  }
  // Um prédio em etapas curtas (cada uma cabe numa fatia): casca por andar, cobertura, fachada, móveis e quintal.
  function planejar(obra, p) {
    var A = p.A, nx = A.nx, nz = A.nz, ox = (A.ox || 0) - p.hx, oz = (A.oz || 0) - p.hz, y0 = piso(p), F = p.F || {};
    var sorte = Sorte.de(Mundo.semente, 46, p.i), agua = Cenario.cheia(p.x, p.z), H = agua === null ? 0 : limitar(Math.round((agua - y0) / 0.05) * 0.05, 0, 20);
    var pal = A.paleta || REBOCO[p.cor % REBOCO.length], base = A.paleta ? p.arq : 'r' + p.cor, andares = A.plantas.length, pe = A.pe || 1;
    p.y = y0;
    var LX = nx * CEL, LZ = nz * CEL, topo = andares * pe * ANDAR, L = iluminar(p);
    var MEIA = Math.PI / 2, opFora = {}, opDentro = { luz: L, agua: null }, opPiso = { luz: L }, SO_PERTO = { longe: null }, passos = [], PELE = pal.tipo === 'tabua' ? 0 : pal.tipo === 'chapa' ? 6.5 : 5.5, REBOCADA = { longe: null, pele: PELE };
    // a paleta com a linha da cheia naquele andar: cada altura é outra peça guardada
    function molhada(nivel) { var h = Math.round((H - nivel * ANDAR) * 100) / 100; if (h < 0.12) return [pal, base]; if (h > 3) h = 3; var k = base + '~' + h; return [B.molhadas[k] || (B.molhadas[k] = Object.assign({}, pal, { agua: h })), k]; }
    if (!A.casca) { Cenario.bloco(obra, p.x, p.z, Math.min(p.hx, p.hz)); if (p.urbano) obra.blocos[obra.blocos.length - 1].casa = p; }
    function mx(lx, lz) { return p.x + (ox + lx) * p.c + (oz + lz) * p.s; }
    function mz(lx, lz) { return p.z - (ox + lx) * p.s + (oz + lz) * p.c; }
    function por(cam, g, lx, y, lz, q, op, ex, ey, ez) { Cenario.por(obra, cam, g, mx(lx, lz), y0 + y, mz(lx, lz), p.rumo + q * MEIA, ex || 1, ey || 1, ez || 1, op); }
    function caixa(lx, lz, hx, hz, y, alt, tipo, sobe, meia, giro) { // caixa de colisão no espaço do prédio
      obra.ids.push(Colisao.inserirCaixa({ x: mx(lx, lz), z: mz(lx, lz), lx: hx, lz: hz, y: y0 + y, altura: alt, rumo: p.rumo + (meia ? Math.PI : 0) + (giro || 0), tipo: tipo, sobe: sobe || 0 }));
    }
    // uma aresta: (lx, lz) = começo; aoLongoDeZ; (dx, dz) = lado de dentro, só nas paredes de fora
    function aresta(t, lx, lz, deZ, y, fora, dx, dz, nivel, inteira) {
      var q = deZ ? -1 : 0, op = opDentro, w = GP.portaLargura, px = GP.portaX, M = molhada(nivel), pl2 = M[0], nome = M[1];
      if (fora) { op = opFora[dx + '|' + dz + '|' + nivel]; if (!op) op = opFora[dx + '|' + dz + '|' + nivel] = { dx: dx * p.c + dz * p.s, dz: -dx * p.s + dz * p.c, dentro: 0.6, luz: L, agua: null, pe: nivel ? null : y0, pele: PELE }; }
      var cam = fora ? 0 : 1, id = t === '#' ? 'parede' : t === 'J' ? 'parede-janela' : t === 'M' ? 'meia-parede' : 'parede-porta', tab = fora && t === 'J' && tampada(p, nivel, lx, lz, deZ);
      var sp = t === 'P' ? sorte() : 0, escancarada = t === 'P' && !CENARIOS[p.id] && sp < 0.22 || t === 'P' && p.id === 'casa-do-sitio' && lz === 0; // de longe, porta aberta é vão escuro
      if (fora) op = Object.assign({ longe: paredeLonge(escancarada ? 'V' : t, pl2, nome, deZ ? (dx > 0 ? 1 : -1) : (dz > 0 ? -1 : 1), tab) }, op);
      var gasta = fora && t === '#' && !A.pe && pal.tipo !== 'tabua' && nivel === 0 && acaso(p.i, lx * 5 + 3, lz * 11) < 0.26 ? 1 + Math.floor(acaso(p.i + 9, lx, lz) * 3) : 0; // reboco caído num pano ou noutro, nunca na parede de tábua
      if (t === 'G') por(cam, bloco(deZ ? 0.2 : 2, 0.4, deZ ? 0.2 : 0.2, pal.detalhe), lx + (deZ ? 0 : 1), 2.6 + y, lz + (deZ ? 1 : 0), 0, Object.assign({}, op, { longe: null }), 1, 1, deZ ? 10 : 1);
      if (t === 'G') por(0, bloco(0.001, 0.001, 0.001, 0), lx, y, lz, q, { longe: op.longe }); // de longe, o vão é uma mancha escura
      else por(cam, inteira || t === 'M' ? peca(id, pl2, nome, 0, gasta) : semPontas(id, pl2, nome, gasta), lx, y, lz, q, op);
      if (fora && F.barrado && nivel === 0 && (t === '#' || t === 'J')) por(0, faixa(F.barrado), lx + (deZ ? (dx > 0 ? -0.104 : 0.104) : (dz > 0 ? 2 : 0)), y, lz + (deZ ? (dx > 0 ? 0 : 2) : (dz > 0 ? -0.104 : 0.104)), deZ ? (dx > 0 ? -1 : 1) : (dz > 0 ? 2 : 0), { pele: 5.5 });
      function parte(d0, d1, yb, alt, tipo) { var m = (d0 + d1) / 2, h = (d1 - d0) / 2; caixa(lx + (deZ ? 0 : m), lz + (deZ ? m : 0), deZ ? ESP : h, deZ ? h : ESP, y + yb, alt, tipo || 'parede'); }
      if (t === 'J') {
        parte(0, 2, 0, 1); parte(0, 2, 2.1, 0.9); parte(0, 0.5, 1, 1.1); parte(1.5, 2, 1, 1.1);
        if (tab) for (var k = 0; k < 3; k++) { // janela tampada com tábua: sinal de quem passou por aqui
          var tt = bloco(1.35, 0.17, 0.04, k % 2 ? 0x6b5236 : 0x7a6247), fo = 0.17; por(0, tt, lx + (deZ ? -dx * fo : 1), y + 1.08 + k * 0.33 + (sorte() - 0.5) * 0.05, lz + (deZ ? 1 : -dz * fo), q, { longe: null, laje: 9.5 });
        }
      } else if (t === 'P' || t === 'V') {
        // o vão livre da colisão é 8 cm mais largo de cada lado que o desenho: passar é fácil
        parte(0, px - 0.08, 0, 3); parte(px + w + 0.08, 2, 0, 3); parte(0, 2, GP.portaAltura, 3 - GP.portaAltura);
        if (t === 'P') porta(obra, p, mx(lx + (deZ ? 0 : px), lz + (deZ ? px : 0)), y0 + y, mz(lx + (deZ ? 0 : px), lz + (deZ ? px : 0)), p.rumo + q * MEIA, w, fora, sp);
      } else if (t === 'G') parte(0, 2, 2.6, 0.4);
      else if (t === 'M') parte(0, 2, 0, 1.07);
      return id;
    }
    function solta(v) { return v === ' ' || v === 'G' || v === 'M'; } // a vizinha deixa a ponta à vista
    // paredes cegas seguidas viram uma caixa só
    function corrida(pl, deZ, i0, j0, quantos, y) {
      var ini = -1;
      for (var k = 0; k <= quantos; k++) {
        var t = k < quantos ? (deZ ? arestaZ(pl, i0, k) : arestaX(pl, k, j0)) : ' ';
        if (t === '#') { if (ini < 0) ini = k; continue; }
        if (ini < 0) continue;
        var c0 = ini * CEL - ESP, c1 = k * CEL + ESP, m = (c0 + c1) / 2, h = (c1 - c0) / 2;
        if (deZ) caixa(i0 * CEL, m, ESP, h, y, 3, 'parede'); else caixa(m, j0 * CEL, h, ESP, y, 3, 'parede');
        ini = -1;
      }
    }
    function paredes(a, n, deZ) {
      var pl = planta(p, a), y = (a * pe + n) * ANDAR, i, j, t, f;
      if (!deZ) for (j = 0; j <= nz; j++) for (i = 0; i < nx; i++) {
        t = arestaX(pl, i, j); f = j === 0 || j === nz;
        if (n && f) t = '#'; // o segundo nível do galpão é parede cega
        if (t === ' ' || (n && !f)) continue;
        aresta(t, i * CEL, j * CEL, false, y, f, 0, j === 0 ? 1 : -1, a + n, solta(arestaX(pl, i - 1, j)) || solta(arestaX(pl, i + 1, j)));
        if (n) caixa(i * CEL + 1, j * CEL, 1 + ESP, ESP, y, 3, 'parede');
      } else for (i = 0; i <= nx; i++) for (j = 0; j < nz; j++) {
        t = arestaZ(pl, i, j); f = i === 0 || i === nx;
        if (n && f) t = '#';
        if (t === ' ' || (n && !f)) continue;
        aresta(t, i * CEL, j * CEL, true, y, f, i === 0 ? 1 : -1, 0, a + n, solta(j ? arestaZ(pl, i, j - 1) : '#') || solta(j < nz - 1 ? arestaZ(pl, i, j + 1) : '#'));
        if (n) caixa(i * CEL, j * CEL + 1, ESP, 1 + ESP, y, 3, 'parede');
      }
    }
    function miolo(a, n) {
      var pl = planta(p, a), y = (a * pe + n) * ANDAR, i, j;
      if (!n) { for (j = 0; j <= nz; j++) corrida(pl, false, 0, j, nx, y); for (i = 0; i <= nx; i++) corrida(pl, true, i, 0, nz, y); }
      // cantos: de longe, o pilar vira as duas faces de fora, que fecham a quina entre as paredes
      var mad = p.arq === 'galpao', pp = mad ? 'madeira' : F.barrado && !y ? Object.assign({}, pal, { escuro: F.barrado }) : pal, np = mad ? '' : base + (F.barrado && !y ? 'b' + F.barrado : '');
      for (i = 0; i < 4; i++) por(0, peca('pilar', pp, np), i & 1 ? LX : 0, y, i & 2 ? LZ : 0, 0, { tom: 0.92, luz: L, canto: 1, pele: mad ? 0 : 5.5, dentro: 0.6, dx: ((i & 1 ? -1 : 1) * p.c + (i & 2 ? -1 : 1) * p.s) * 0.7071, dz: (-(i & 1 ? -1 : 1) * p.s + (i & 2 ? -1 : 1) * p.c) * 0.7071, pe: y ? null : y0, longe: pilarLonge(pp, np, i) });
      if (n) return;
      if (!a) por(1, assoalho(LX, LZ, A.piso, H > 0.1), 0, 0, 0, 0, { luz: L, agua: null });
      else for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) if (!escadaEm(A, a, i, j)) por(1, peca('piso', A.piso), i * CEL, y, j * CEL, 0, opPiso);
      if (pe === 1 && a === andares - 1) for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) por(1, forro(A.teto === 'laje'), i * CEL, y + 2.86, j * CEL, 0, opDentro);
      if (a) for (j = 0; j < nz; j++) { // laje do andar de cima, com o buraco da escada
        var ini = -1;
        for (i = 0; i <= nx; i++) {
          var tem = i < nx && !escadaEm(A, a, i, j);
          if (tem) { if (ini < 0) ini = i; continue; }
          if (ini >= 0) { caixa((ini + i) * CEL / 2, j * CEL + 1, (i - ini) * CEL / 2, 1, y - 0.14, 0.14, 'piso'); ini = -1; }
        }
      }
    }
    function cobrir() {
      var i, ms = manchasDeSol(p, L);
      por(0, bloco(LX + 0.24, 1.4, LZ + 0.24, 0x6e6f6b), LX / 2, -1.42, LZ / 2, 0, { tom: 0.8 }); // baldrame
      caixa(LX / 2, LZ / 2, LX / 2 + ESP, LZ / 2 + ESP, -1.4, 1.4, 'piso');
      if (ms) por(1, ms, 0, 0, 0, 0, { agua: null }); // estas, sim, com a normal de verdade: o sol da cena acende
      if (A.escada) {
        var ex = A.escada[0] * CEL, ez = A.escada[1] * CEL;
        por(1, peca('escada', 'madeira'), ex, 0, ez, 0, opDentro);
        caixa(ex + 1, ez + 2, 0.94, 2, 0, 3, 'madeira', 3);
      }
      if (A.teto === 'telhado') {
        var alt = LZ * 0.25;
        for (i = 0; i < nx; i++) por(0, peca('telhado', pal, base, nz), i * CEL, topo, 0, 0, { tom: 0.94 + sorte() * 0.1, luz: pe > 1 ? L : null, teto: 1, dentro: 0.99, longe: i ? null : telhadoLonge(LX, LZ, pal, base) });
        por(0, peca('empena', pal, base, nz), 0, topo, 0, 0, REBOCADA); por(0, peca('empena', pal, base, nz), LX, topo, 0, 0, REBOCADA);
        caixa(LX / 2, LZ / 4 - 0.15, LX / 2 + 0.1, LZ / 4 + 0.15, topo - 0.12, alt + 0.24, 'telhado', alt + 0.15);
        caixa(LX / 2, LZ * 0.75 + 0.15, LX / 2 + 0.1, LZ / 4 + 0.15, topo - 0.12, alt + 0.24, 'telhado', alt + 0.15, true);
      } else {
        caixa(LX / 2, LZ / 2, LX / 2 + ESP, LZ / 2 + ESP, topo - 0.14, 0.2, 'laje');
        por(0, bloco(LX, 0.08, LZ, 0x77756c), LX / 2, topo - 0.02, LZ / 2, 0, { tom: 0.9 });
        for (i = 0; i < 4; i++) { // platibanda
          var h2 = i === 0 ? 0.85 : 0.5, eX = i < 2;
          por(0, bloco(1, 1, 1, pal.base), eX ? LX / 2 : (i === 2 ? 0 : LX), topo, eX ? (i ? LZ : 0) : LZ / 2, 0, { tom: 0.95, pele: 5.5 }, eX ? LX + 0.24 : 0.22, h2, eX ? 0.22 : LZ + 0.2);
          por(0, bloco(1, 1, 1, pal.claro), eX ? LX / 2 : (i === 2 ? 0 : LX), topo + h2, eX ? (i ? LZ : 0) : LZ / 2, 0, { tom: 0.85 }, eX ? LX + 0.34 : 0.32, 0.07, eX ? 0.32 : LZ + 0.3);
          caixa(eX ? LX / 2 : (i === 2 ? 0 : LX), eX ? (i ? LZ : 0) : LZ / 2, eX ? LX / 2 + 0.12 : 0.12, eX ? 0.12 : LZ / 2, topo, h2, 'parede');
        }
        por(0, tanque(), LX - 1.6, topo + 0.06, LZ - 1.6, 0, { longe: tanqueLonge() });
      }
    }
    function fachada() {
      var i;
      if (A.letreiro) { // a tábua do letreiro; o nome é de 51-letreiros.js
        var lt = letreiroDe(p); por(0, bloco(1, 1, 1, F.nome ? lt.cor : 0x6a6558), lt.x, lt.y - lt.h / 2, -0.2, 0, null, lt.w, lt.h, 0.1);
        por(0, bloco(1, 1, 1, pal.detalhe), lt.x, lt.y + lt.h / 2, -0.2, 0, SO_PERTO, lt.w + 0.12, 0.05, 0.16);
      }
      if (F.toldo) { inclinado(obra, toldo(F.toldo[1], F.toldo[2], F.toldo[3]), p, mx(F.toldo[0], -0.72), y0 + 2.42, mz(F.toldo[0], -0.72), -0.42, 1); for (i = 0; i < 2; i++) por(0, bloco(0.05, 2.15, 0.05, 0x4b4f51), F.toldo[0] + (i ? 1 : -1) * (F.toldo[1] / 2 - 0.1), 0, -1.32, 0, { pe: y0 }); }
      if (F.cruz) for (i = 0; i < 2; i++) por(0, bloco(1, 1, 1, 0x3f7a55), LX - 0.55, 2.35 + (i ? 0.2 : 0), -0.75, 0, null, i ? 0.62 : 0.2, i ? 0.2 : 0.6, 0.12);
      if (F.cruz) por(0, bloco(0.05, 0.05, 0.6, 0x4b4f51), LX - 0.55, 2.62, -0.42, 0, SO_PERTO);
      if (A.varanda) { // alpendre: laje, dois esteios e um pano de telha
        var v0 = A.varanda[0], v1 = A.varanda[1], vm = (v0 + v1) / 2, vl = v1 - v0;
        por(0, bloco(1, 1, 1, 0x8d8a80), vm, -0.5, -1.1, 0, { tom: 0.74, laje: 5 }, vl, 0.48, 2.1); caixa(vm, -1.1, vl / 2, 1.05, -1, 0.98, 'piso');
        for (i = 0; i < 2; i++) { var vx = i ? v1 - 0.18 : v0 + 0.18; por(0, bloco(0.13, 2.5, 0.13, 0x6b5236), vx, 0, -1.95, 0, { pe: y0, laje: 9 }); obra.ids.push(Colisao.inserirCirculo(mx(vx, -1.95), mz(vx, -1.95), 0.09, y0 - 1, 3.5, 'madeira')); }
        por(0, bloco(1, 1, 1, 0x5f4c36), vm, 2.42, -1.95, 0, { laje: p.rumo % Math.PI > 0.8 && p.rumo % Math.PI < 2.4 ? 9 : 9.5 }, vl, 0.12, 0.12);
        inclinado(obra, bloco(1, 0.09, 2.22, pal.telhado), p, mx(vm, -1.22), y0 + 2.54, mz(vm, -1.22), -0.16, vl + 0.4, { laje: 3.5 }); // encosta na parede e não passa dela
      }
      if (p.arq === 'casa-terrea' && p.cor % 2 === 0) { // caixa-d'água de quintal, em cima de um tablado
        por(0, bloco(1.3, 1.9, 1.3, pal.escuro), LX + 1.1, -0.1, LZ - 1.2, 0, { pe: y0 }); por(0, tanque(), LX + 1.1, 1.8, LZ - 1.2, 0, { longe: tanqueLonge() }); caixa(LX + 1.1, LZ - 1.2, 0.65, 0.65, -1, 3.8, 'parede');
      }
      if (p.arq === 'galpao') for (i = 1; i < 5; i++) for (var j = 0; j < 2; j++) { // esteios do vão
        var gx = i * 4, gz = j ? 11 : 5; por(1, bloco(0.26, 6.6, 0.26, 0x5a4a37), gx, 0, gz, 0, { luz: L, pe: y0 }); obra.ids.push(Colisao.inserirCirculo(mx(gx, gz), mz(gx, gz), 0.17, y0 - 1, 7.5, 'madeira'));
        if (i < 4) por(1, bloco(4, 0.24, 0.16, 0x5a4a37), gx + 2, 5.7, gz, 0, { luz: L });
      }
      if (A.cobertura) cobertura(obra, p, por, caixa, mx, mz, y0);
      if (A.igreja) torre(p, por, caixa, pal);
      if (A.varanda && p.vila) por(0, Cenario.geometria('vasilhas-viradas', p.i % 3), p.i % 2 ? 2.95 : 7.05, -0.02, -0.62, 0, { pe: y0 - 0.1, agua: null }); // toda vasilha de boca para baixo: a mesma mania em cada casa da Vila
      var CF = (CENARIOS[p.id] || SEM_CENA).fora; if (CF) for (i = 0; i < CF.length; i++) por(0, Cenario.geometria(CF[i][0], CF[i][5] || 0), CF[i][1], CF[i][2], CF[i][3], CF[i][4], { pe: y0 + CF[i][2] - 0.1, agua: null });
      if (F.fora && F.fora.length) Cenario.bloco(obra, p.x, p.z, Math.min(p.hx, p.hz), 'solto'); // o que está solto não faz parte da casca
      if (F.fora) for (i = 0; i < F.fora.length; i++) solto(F.fora[i][0], F.fora[i][1], F.fora[i][2], F.fora[i][3], F.fora[i][4]);
    }
    // objeto do lado de fora, no chão do mundo; os da GUARDA são recipientes
    function solto(id, lx, lz, q, v, giro) {
      var x = mx(lx, lz), z = mz(lx, lz), y = Mundo.altura(x, z), g = Cenario.geometria(id, v || 0), b = g.boundingBox, r = p.rumo + q * MEIA + (giro || 0), G = GUARDA[id], guarda = G && !(v >= G[1] && G[1]);
      mt.makeRotationY(r); mt.setPosition(x, y - 0.02, z);
      if (guarda) recipiente(id, G, 0, g, v || 0, mt, { pe: y - 0.1 }, x, y, z, b); else Cenario.porMatriz(obra, 0, g, mt, { pe: y - 0.1, longe: id === 'papeis' || id === 'roupas' ? null : undefined });
      if (SEM_CORPO[id] || id === 'cone' || id === 'fita' || id === 'galoes') return;
      var c = Math.cos(r), s = Math.sin(r), bx = (b.min.x + b.max.x) / 2, bz = (b.min.z + b.max.z) / 2;
      obra.ids.push(Colisao.inserirCaixa({ x: x + bx * c + bz * s, z: z - bx * s + bz * c, lx: (b.max.x - b.min.x) / 2, lz: (b.max.z - b.min.z) / 2, y: y - 0.5, altura: 0.5 + b.max.y, rumo: r, tipo: 'movel' }));
    }
    var contas = Object.create(null);
    function recipiente(id, G, cam, g, v, m, op, x, y, z, b) {
      var n = contas[G[0]] = (contas[G[0]] || 0) + 1, pd = p.saque || PADRAO[p.arq] || 'saque-casa';
      if (!p.saque && (DA_COZINHA[id] || (id === 'armario' && n === 1 && (p.arq === 'casa-terrea' || p.arq === 'sobrado')))) pd = 'saque-cozinha';
      Cenario.recipiente(obra, cam, g, Cenario.geometria(id, v + G[1]), m, op, { id: p.id + ':' + G[0] + ':' + n, tipo: G[0], x: x, y: y, z: z, predio: p.id, zona: Mundo.zona(p.x, p.z), categoria: pd, raio: Math.min(b.max.x - b.min.x, b.max.z - b.min.z) / 2 });
    }
    function mobiliar(M, i0, i1) {
      for (var i = i0; i < i1 && i < M.length; i++) {
        var mo = M[i], id = mo[0], X = mo[5] || NADA_A_MAIS, v = X.v || 0, G = GUARDA[id], guarda = G && !X.vazio, my = (mo[4] || 0) * ANDAR + (X.y || 0);
        if (X.vazio && X.v === undefined && G) v += G[1];
        if (obra.devagar && (nova(id, v) || (guarda && nova(id, v + G[1])))) { obra.resto = mobiliar.bind(null, M, i, i1); return; } // no ensaio aos poucos, uma forma nova por passo
        var g = Cenario.geometria(id, v), b = g.boundingBox, qr = mo[3] * MEIA + (X.g || 0) + (X.g === undefined ? (acaso(p.i, i, 7) - 0.5) * (id === 'mesa' || id === 'caixote' ? 0.3 : id === 'cadeira' ? 0.7 : 0.05) : 0), r = p.rumo + qr;
        var mxx = mx(mo[1], mo[2]), mzz = mz(mo[1], mo[2]), op = { luz: L, sala: L.salaEm(mo[1], (mo[4] || 0) * ANDAR + 0.5, mo[2]), pe: X.y ? null : y0 + my - 0.25, acesa: X.acesa };
        mt.makeRotationY(r); mt.setPosition(mxx, y0 + my, mzz); if (X.l) { mb.makeScale(X.l, 1, 1); mt.multiply(mb); }
        if (guarda) recipiente(id, G, 1, g, v, mt, op, mxx, y0 + my, mzz, b); else Cenario.porMatriz(obra, 1, g, mt, op);
        if ((SEM_CORPO[id] && !(id === 'mala' && v === 0)) || X.y) continue;
        var cq = Math.cos(qr), sq = Math.sin(qr), l = X.l || 1, bx = (b.min.x + b.max.x) / 2 * l, bz = (b.min.z + b.max.z) / 2;
        caixa(mo[1] + bx * cq + bz * sq, mo[2] - bx * sq + bz * cq, (b.max.x - b.min.x) / 2 * l, (b.max.z - b.min.z) / 2, my, b.max.y, 'movel', 0, false, qr);
      }
    }
    function nova(id, v) { var t0 = performance.now(); Cenario.geometria(id, v); return performance.now() - t0 > 2; }
    // fundos da casa: muro dos dois lados e atrás (com uma falha por onde se passa) e o que a família deixou
    function quintal() {
      var f = 7 + acaso(p.i, 1, 2) * 2, W0 = -1.6, W1 = LX + 2.4, i, j, k = p.cena || 0, x, z;
      for (i = 0; i <= 4; i++) for (j = 0; j <= 2; j++) { x = mx(W0 + (W1 - W0) * i / 4, LZ + f * j / 2); z = mz(W0 + (W1 - W0) * i / 4, LZ + f * j / 2); if (Estradas.ocupa(x, z, 1.5)) return; }
      Cenario.bloco(obra, mx(LX / 2, LZ + f / 2), mz(LX / 2, LZ + f / 2), 4, 'quintal');
      var falha = acaso(p.i, 5, 5) < 0.5 ? 0 : 2, P = [[W0, LZ - 0.5, W0, LZ + f], [W1, LZ - 0.5, W1, LZ + f]];
      for (i = 0; i < 3; i++) if (i !== falha) P.push([W0 + (W1 - W0) * i / 3, LZ + f, W0 + (W1 - W0) * (i + 1) / 3, LZ + f]);
      for (i = 0; i < P.length; i++) for (j = 0; j < 2; j++) {
        var a = P[i], xa = a[0] + (a[2] - a[0]) * j / 2, xb = a[0] + (a[2] - a[0]) * (j + 1) / 2, za = a[1] + (a[3] - a[1]) * j / 2, zb = a[1] + (a[3] - a[1]) * (j + 1) / 2;
        Cenario.cerca(obra, { tipo: 'muro', junto: true, x: mx(xa, za), z: mz(xa, za), x2: mx(xb, zb), z2: mz(xb, zb), t: acaso(p.i, i, j), u: acaso(p.i, i + 9, j), fim: false });
      }
      var Q = [[['varal', 4.6, 4.2, 0, 0, 0.1], ['lixeira', 0, 1.2, 0, 1], ['brinquedo', 7.6, 2.6, 0, 1], ['pneus', 10.6, 5.6, 0, 0]], [['varal', 5.4, 5.0, 0, 1, -0.12], ['baldes', 1.0, 0.8, 0, 0], ['cocho', 8.6, 5.4, 1, 0], ['galoes', 9.6, 1.0, 0, 0]], [['carrinho', 2.0, 3.2, 1, 0, 0.4], ['varal', 6.0, 3.6, 0, 0, -0.2], ['barril', 0, 5.0, 0, 1], ['caixote', 9.8, 5.2, 0, 1, 0.3]]][k % 3];
      for (i = 0; i < Q.length; i++) solto(Q[i][0], Q[i][1], LZ + Q[i][2], Q[i][3], Q[i][4], Q[i][5]);
    }
    function mais(fn) { passos.push(fn); }
    if (A.casca) { // prédio de cidade: a casca é de 73-predios-urbanos.js; a luz, a porta e o móvel são os mesmos daqui
      A.casca({ p: p, A: A, F: F, obra: obra, pal: pal, nome: base, L: L, LX: LX, LZ: LZ, y0: y0, nx: nx, nz: nz, andares: andares, alto: pe * ANDAR, topo: topo, sorte: sorte, mx: mx, mz: mz, por: por, caixa: caixa, mais: mais, mobiliar: mobiliar, solto: solto,
        porta: function (lx, y, lz, q, fora) { porta(obra, p, mx(lx, lz), y0 + y, mz(lx, lz), p.rumo + q * MEIA, GP.portaLargura, fora, sorte()); } });
      return passos;
    }
    function etapaMoveis(M, i) { mais(function () { mobiliar(M, i, i + 2); }); }
    for (var a = 0; a < andares; a++) for (var n = 0; n < pe; n++) (function (a2, n2) { mais(function () { paredes(a2, n2, false); }); mais(function () { paredes(a2, n2, true); }); mais(function () { miolo(a2, n2); }); })(a, n);
    mais(cobrir); mais(fachada);
    // o que o tempo e quem morou deixaram na parede de fora: 93-pele-antiga.js
    var CP = { p: p, pal: pal, F: F, LX: LX, LZ: LZ, topo: topo, andares: andares * pe, telhado: A.teto === 'telhado', varanda: A.varanda, tabua: pal.tipo === 'tabua', molhado: H > 0.1, agua: H > 0.1 ? H : -1,
      chao: function (lx, lz) { return Mundo.altura(mx(lx, lz), mz(lx, lz)) - y0; }, corpo: function (lx, lz, hx, hz, y, alt) { caixa(lx, lz, hx, hz, y, alt, 'madeira'); },
      arestas: function (a2, s) {
        var R = [], n2 = s < 2 ? nx : nz, k, j, t, pl = planta(p, Math.floor(a2 / pe));
        for (k = 0; k < n2; k++) { j = s === 1 || s === 2 ? n2 - 1 - k : k; t = a2 % pe ? '#' : s < 2 ? arestaX(pl, j, s ? nz : 0) : arestaZ(pl, s === 2 ? 0 : nx, j); R.push([t, t === 'J' && tampada(p, a2, s < 2 ? j * CEL : s === 2 ? 0 : LX, s < 2 ? (s ? LZ : 0) : j * CEL, s > 1)]); }
        return R;
      } };
    [0, 1, 2, 3].forEach(function (s) { mais(function () { var g = Pele.lado(CP, s); if (g) por(0, g, 0, 0, 0, 0, SO_PERTO); }); });
    var M = (F.mobilia && MOBILIA[F.mobilia]) || A.moveis, C = CENAS[p.id] || CENAS[p.arq];
    if (C) M = M.concat(C[(p.cena || 0) % C.length]);
    M = moveisEm(p, M);
    for (a = 0; a < M.length; a += 2) etapaMoveis(M, a);
    if (p.vila && (p.arq === 'casa-terrea' || p.arq === 'sobrado')) mais(quintal);
    return passos;
  }
  var NADA_A_MAIS = {};
  // Faixa pintada no pé da parede: 2 m por 0,95 m, uma face só (olha para +Z).
  function faixa(hex) {
    var k = 'faixa' + hex; if (B.pecas[k]) return B.pecas[k];
    var c = new THREE.Color(hex), q = [c.r, c.g, c.b], g = chapa([[0, 0, 2, 0.95, 0, q]]); g.rotateY(Math.PI); g.translate(2, 0, 0); return (B.pecas[k] = g);
  }
  function toldo(w, c1, c2) { // lona listrada de 1 m, com a barra caída; uma tira ou outra rasgou
    var k = 'toldo' + w + c1; if (B.pecas[k]) return B.pecas[k];
    var K = Malhas.kit, o = new K.Obra(), n = Math.round(w / 0.55), i; o.variacao = 0.08;
    for (i = 0; i < n; i++) { var x0 = -w / 2 + w * i / n, x1 = x0 + w / n, c = i % 2 ? c1 : c2, z0 = -0.72, falta = acaso(i, w, 3) < 0.12; if (falta) z0 = -0.05; K.folhaDupla(o, [x0, 0, z0, x1, 0, z0, x1, 0, 0.72, x0, 0, 0.72], c, 0, 1, 0); if (!falta) K.folhaDupla(o, [x0, 0, z0, x1, 0, z0, x1 - 0.03, -0.24, z0 - 0.02, x0 + 0.03, -0.24, z0 - 0.02], c, 0, 0, -1); }
    return (B.pecas[k] = K.geometria(o));
  }
  // Uma célula de forro: tábuas claras (ou laje) e a viga na beirada em x = 0. Só por baixo.
  function forro(laje) {
    var k = 'forro' + laje; if (B.pecas[k]) return B.pecas[k];
    var K = Malhas.kit, o = new K.Obra(), i, n = laje ? 1 : 4; o.variacao = 0.06;
    for (i = 0; i < n; i++) K.folha(o, [i * 2 / n + (laje ? 0 : 0.008), 0, 0, (i + 1) * 2 / n - (laje ? 0 : 0.008), 0, 0, (i + 1) * 2 / n - (laje ? 0 : 0.008), 0, 2, i * 2 / n + (laje ? 0 : 0.008), 0, 2], laje ? 0xa5a196 : [0xa08562, 0x937857, 0xa98d69, 0x8d7352][i], 0, -1, 0);
    if (!laje) K.folha(o, [0, 0.03, 0, 2, 0.03, 0, 2, 0.03, 2, 0, 0.03, 2], 0x2a2118, 0, -1, 0);
    K.cl(o, -0.06, -0.11, 0, 0.06, 0.0, 2, laje ? 0x8a867b : 0x6f5a41, 1 + 2 + 8);
    if (!laje) K.madeirar(o, 0);
    return (B.pecas[k] = K.geometria(o));
  }
  // Torre, cruz e degraus da igreja (a nave é um prédio como os outros).
  function torre(p, por, caixa, pal) {
    var b = pal.base, i, T = -1.4;
    por(0, bloco(2.6, 8.6, 2.6, b), 1.3, -0.6, T, 0, { pe: p.y, pele: 5.5 }); caixa(1.3, T, 1.3, 1.3, -1, 9.2, 'parede');
    por(0, bloco(2.9, 0.18, 2.9, pal.claro), 1.3, 5.6, T, 0, null); por(0, bloco(2.95, 0.22, 2.95, pal.claro), 1.3, 7.95, T, 0, null);
    for (i = 0; i < 4; i++) por(0, bloco(1, 1, 1, 0x1a1916), 1.3 + (i === 0 ? -1.3 : i === 1 ? 1.3 : 0), 6.15, T + (i === 2 ? -1.3 : i === 3 ? 1.3 : 0), 0, null, i < 2 ? 0.02 : 0.9, 1.35, i < 2 ? 0.9 : 0.02);
    por(0, B.pecas.ponta || (B.pecas.ponta = Malhas.colocada(Malhas.cilindro(2.05, 0.04, 2.4, 4, 0x8a4f38), 0, 0, 0, 0).rotateY(Math.PI / 4)), 1.3, 8.15, T, 0, null);
    por(0, bloco(0.09, 1.3, 0.09, 0x3c4043), 1.3, 10.4, T, 0, null); por(0, bloco(0.09, 0.09, 0.75, 0x3c4043), 1.3, 11.2, T, 0, null);
    por(0, bloco(0.12, 1.5, 0.12, 0x6b5236), -0.16, 6.4, 5, 0, null); por(0, bloco(0.12, 0.12, 0.9, 0x6b5236), -0.16, 7.35, 5, 0, null); // cruz de madeira na empena
    for (i = 0; i < 2; i++) { por(0, bloco(0.5, 0.18, 3.2 - i * 0.6, 0x8d8a80), -0.85 + i * 0.5, -0.28 + i * 0.14, 5, 0, null); caixa(-0.85 + i * 0.5, 5, 0.25, 1.6 - i * 0.3, -1, 0.9 + i * 0.14, 'piso'); }
    por(0, bloco(0.14, 0.2, 2.2, pal.claro), -0.1, 2.35, 5, 0, null);
  }
  /** Onde fica o letreiro de um prédio, no espaço dele: { x, y, w, h, cor }. */
  function letreiroDe(p) {
    var A = p.A, LX = A.nx * CEL, meio = A.letreiro > 1, tel = A.teto === 'telhado', F = p.F || {};
    if (A.letreiroEm) { var E = A.letreiroEm; return { x: E[0], y: E[1], w: E[2], h: E[3], cor: F.tabua || 0x5e6b52 }; }
    return { x: meio ? LX - 2.6 : LX / 2, y: tel ? 2.62 : 3.42, w: meio ? 3.6 : Math.min(LX - 1.2, 6.4), h: tel ? 0.62 : 0.8, cor: { mercado: 0x7a4038, farmacia: 0x4f6b50, policia: 0x3f5468, escola: 0x4f6a72, padaria: 0x6a5238, borracharia: 0x33383a, oficina: 0x4b5557, posto: 0x7a4038 }[F.nome] || 0x5e6b52 };
  }
  function tanqueLonge() { return B.pecas.tanqueLonge || (B.pecas.tanqueLonge = Malhas.cilindro(0.56, 0.71, 0.85, 6, 0x648597)); }
  function tanque() { return B.pecas.tanque || (B.pecas.tanque = Malhas.fundir([Malhas.cilindro(0.55, 0.68, 0.72, 9, 0x5f7f92), Malhas.colocada(Malhas.cilindro(0.72, 0.5, 0.14, 9, 0x6d8c9c), 0, 0.72, 0, 0)])); }
  var mt = new THREE.Matrix4(), mb = new THREE.Matrix4();
  function inclinado(obra, g, p, x, y, z, angulo, larg, op) {
    mt.makeRotationY(p.rumo); mt.setPosition(x, y, z); mb.makeRotationX(angulo); mt.multiply(mb); mb.makeScale(larg, 1, 1); mt.multiply(mb);
    Cenario.porMatriz(obra, 0, g, mt, op || null);
  }

  // A cobertura do posto: laje alta com testeira vermelha, pilares, ilhas e bombas.
  function cobertura(obra, p, por, caixa, mx, mz, y0) {
    var dx = p.A.ox, dz = p.A.oz, i, U = bloco(1, 1, 1, 0xb7b2a3), V = bloco(1, 1, 1, 0x8e4a40), K = bloco(1, 1, 1, 0x8d8a80);
    por(0, U, 8 - dx, 4.75, 4.6 - dz, 0, { tom: 0.8 }, 15.6, 0.3, 9); por(0, V, 8 - dx, 4.62, 4.6 - dz, 0, null, 16, 0.62, 0.12, 0);
    for (i = 0; i < 2; i++) { por(0, V, 8 - dx, 4.62, (i ? 9.15 : 0.05) - dz, 0, null, 16.1, 0.7, 0.14); por(0, V, (i ? 15.95 : 0.05) - dx, 4.62, 4.6 - dz, 0, null, 0.14, 0.7, 9.2); por(0, U, 8 - dx, 4.86, (i ? 9.24 : -0.04) - dz, 0, { tom: 0.95 }, 16.1, 0.14, 0.06); }
    caixa(8 - dx, 4.6 - dz, 8, 4.6, 4.62, 0.7, 'laje');
    por(0, K, 8 - dx, -0.25, 4.6 - dz, 0, { tom: 0.8 }, 16.6, 0.2, 9.8); caixa(8 - dx, 4.6 - dz, 8.3, 4.9, -1.2, 1.15, 'piso'); // pátio de concreto
    for (i = 0; i < 4; i++) {
      var lx = (i & 1 ? 12.6 : 3.4) - dx, lz = (i & 2 ? 6.7 : 2.4) - dz;
      if (i < 2) { por(0, K, lx, -0.06, 4.55 - dz, 0, { tom: 1.05 }, 1.3, 0.16, 6.4); caixa(lx, 4.55 - dz, 0.65, 3.2, -1, 1.1, 'piso'); por(0, bloco(1, 1, 1, 0xa8842f), lx, 0.1, 1.42 - dz, 0, null, 1.3, 0.03, 0.12); }
      var g = Cenario.geometria('pilar-posto'); por(0, g, lx, -0.05, (i & 2 ? 4.9 : 4.2) - dz + (i & 2 ? 2.7 : -2.7), 0, null, 1, 1.02, 1); obra.ids.push(Colisao.inserirCirculo(mx(lx, (i & 2 ? 7.6 : 1.5) - dz), mz(lx, (i & 2 ? 7.6 : 1.5) - dz), 0.42, y0 - 1, 5.7, 'metal'));
      var bo = Cenario.geometria('bomba'); por(0, bo, lx, 0.08, (i & 2 ? 5.7 : 3.4) - dz, i & 1 ? 1 : -1, { pe: y0 - 0.1 }); caixa(lx, (i & 2 ? 5.7 : 3.4) - dz, 0.36, 0.52, 0, 1.9, 'metal');
    }
  }

  // ── portas ─────────────────────────────────────────────────────────────────────────────────
  var CLARO_DA_PORTA = 3.3, MAX_PORTAS = 48, PERTO = 52, PERTO_DENTRO = 18, ABRE = 1.75, NADA = new THREE.Matrix4().makeScale(0, 0, 0), corI = new THREE.Color();
  function porta(obra, p, x, y, z, rumo, w, fora, s) {
    var n = obra.portas ? obra.portas.length : 0;
    if (!obra.portas) { obra.portas = []; obra.aoSair = tirarPortas; }
    p.nPortas = (p.nPortas || 0); if (obra.predio !== p) { obra.predio = p; p.nPortas = 0; }
    var presa = !!((CENARIOS[p.id] || SEM_CENA).presas || SEM_CENA)[p.nPortas], id = p.id + ':' + p.nPortas++;
    // aberta de saída: a primeira casa convida a entrar; nas outras, uma parte ficou aberta na fuga
    var ab = p.id === 'casa-do-sitio' && id === 'casa-do-sitio:0' ? 1 : (s < (fora ? 0.22 : 0.45) ? 1 : 0), de = B.trocadas[id];
    var q = { id: id, x: x + Math.cos(rumo) * w / 2, y: y, z: z - Math.sin(rumo) * w / 2, hx: x, hz: z, rumo: rumo, larg: w, aberta: false, padrao: !!ab, sentido: s * 97 % 1 < 0.5 ? 1 : -1, ang: 0, alvo: 0, forma: 0, tom: (p.A.hall ? 0.12 : fora ? 0.75 : 0.3) + (s * 31 % 1) * (fora ? 0.35 : 0.1), fria: fora ? 1 : 1.35, d2: 0, viva: true, vez: n, casa: p, fora: fora };
    if (de !== undefined) { ab = de ? 1 : 0; if (de) q.sentido = de === 2 ? 1 : de; }
    q.vida = fora ? 180 : 110; q.porta = true; q.treme = 0; q.quebrada = de === 2;
    q.presa = presa; if (presa || B.trancas[id]) ab = 0;
    q.aberta = !!ab; q.ang = q.alvo = ab ? ABRE * q.sentido : 0;
    if (!ab) fechar(q);
    obra.portas.push(q); B.portas.push(q); B.relogio = 0;
  }
  function fechar(q) { if (!q.forma) q.forma = Colisao.inserirCaixa({ x: q.x, z: q.z, lx: q.larg / 2 + 0.09, lz: 0.05, y: q.y, altura: GP.portaAltura, rumo: q.rumo, tipo: 'porta' }); }
  function tirarPortas(obra) {
    for (var i = 0; i < obra.portas.length; i++) { var q = obra.portas[i], k = B.portas.indexOf(q); if (q.forma) Colisao.remover(q.forma); q.forma = 0; q.viva = false; if (k >= 0) B.portas.splice(k, 1); }
    obra.portas.length = 0; B.relogio = 0;
  }
  /** A porta mais próxima de (x, y, z) dentro de `alcance` metros, ou null. Porta: { id, x, y, z, aberta }. */
  function portaPerto(x, y, z, alcance) {
    var m = alcance * alcance, r = null;
    for (var i = 0; i < B.portas.length; i++) {
      var q = B.portas[i], dx = q.x - x, dz = q.z - z, d = dx * dx + dz * dz;
      if (d < m && !q.presa && !q.quebrada && Math.abs(q.y - y) < 1.6) { m = d; r = q; }
    }
    return r;
  }
  /** Abre ou fecha. Abre para longe de quem usa; não fecha em cima de quem está no vão (false). */
  function usarPorta(q) {
    if (!q || !q.viva || q.quebrada) return false;
    if (!q.aberta && B.trancas[q.id] && !B.trancas[q.id](q)) return false;     // quem trancou diz se passa (e avisa por quê)
    var p = Jogador.pos, nx = Math.sin(q.rumo), nz = Math.cos(q.rumo), lado = (p.x - q.x) * nx + (p.z - q.z) * nz;
    if (q.aberta) {
      var longe = Math.abs((p.x - q.x) * nz - (p.z - q.z) * nx);
      if (Math.abs(lado) < 0.5 && longe < q.larg / 2 + 0.3 && Math.abs(p.y - q.y) < 2) return false;
      q.aberta = false; q.alvo = 0; fechar(q);
    } else {
      q.aberta = true; q.sentido = lado >= 0 ? 1 : -1; q.alvo = ABRE * q.sentido;
      if (q.forma) { Colisao.remover(q.forma); q.forma = 0; }
    }
    if (q.aberta === q.padrao) delete B.trocadas[q.id]; else B.trocadas[q.id] = q.aberta ? q.sentido : 0;
    B.mexendo = true;
    if (typeof Som !== 'undefined') { if (Som.porta) Som.porta(q.aberta, q.x, q.z); else if (Som.tocar) Som.tocar('porta', 0.6, q.x, q.z); else if (Som.pouso) Som.pouso(); }
    Eventos.emitir('barulho', q.x, q.z, Inventario.conta('gazua') > 0 ? 3 : q.aberta ? 7 : 9, 'porta');
    return true;
  }
  // ── porta arrombada ──
  /** Pancada na porta fechada. Devolve o que resta de vida; em 0 ela cai para dentro e não fecha mais até ser consertada. */
  function ferirPorta(q, dano) {
    if (!q.viva || q.aberta || q.presa) return 0;
    q.vida -= dano; q.treme = 0.28; B.mexendo = true;
    if (q.vida > 0) return q.vida;
    q.vida = 0; q.quebrada = q.aberta = true; q.treme = 0; if (q.forma) { Colisao.remover(q.forma); q.forma = 0; }
    B.trocadas[q.id] = 2; B.relogio = 0;
    return 0;
  }
  var REFORMA = 3; // tábuas para pôr a porta de volta
  function consertarPorta(q) {
    var p = Jogador.pos; if (!q.quebrada || (p.x - q.x) * (p.x - q.x) + (p.z - q.z) * (p.z - q.z) < 0.5) return false;
    q.quebrada = q.aberta = false; q.ang = q.alvo = 0; q.vida = q.fora ? 180 : 110; fechar(q); if (q.padrao) B.trocadas[q.id] = 0; else delete B.trocadas[q.id];
    B.relogio = 0; return true;
  }
  var ofertaPorta = { rotulo: '', dist: 0, usar: function () {
    var q = ofertaPorta.alvo, tem = Inventario.conta('madeira');
    if (tem < REFORMA) { Hud.aviso(PORTA_TX[0].replace('{n}', REFORMA), 3); return; }
    if (consertarPorta(q)) { Inventario.remover('madeira', REFORMA); Som.tocar('obra-conserta', 1, q.x, q.z); Eventos.emitir('barulho', q.x, q.z, 18, 'porta'); } else Hud.aviso(PORTA_TX[2], 2.5);
  }, alvo: null };
  var PORTA_TX = { en: ['Needs {n} planks to fix the door', 'Fix door', 'Step out of the doorway'], es: ['Faltan tablas: la puerta pide {n}', 'Arreglar puerta', 'Sal del vano de la puerta'] }[IDIOMA] || ['Faltam tábuas: a porta pede {n}', 'Consertar porta', 'Saia do vão da porta'];
  function portaCaida(x, y, z) {
    for (var i = 0; i < B.portas.length; i++) { var q = B.portas[i], dx = q.x - x, dz = q.z - z; if (q.quebrada && Math.abs(q.y - y) < 1.6 && dx * dx + dz * dz < 2.6) { ofertaPorta.alvo = q; ofertaPorta.rotulo = PORTA_TX[1]; ofertaPorta.dist = 1.6; return ofertaPorta; } }
    return null;
  }

  // ── por onde se chega a quem está dentro de um prédio ──
  /** O segmento (ax, az)→(bx, bz) corta o retângulo [0..LX, 0..LZ] alargado de `m`? */
  function corta(ax, az, bx, bz, LX, LZ, m) {
    var t0 = 0, t1 = 1, dx = bx - ax, dz = bz - az, k, p, q, r;
    for (k = 0; k < 4; k++) { p = k === 0 ? -dx : k === 1 ? dx : k === 2 ? -dz : dz; q = k === 0 ? ax + m : k === 1 ? LX + m - ax : k === 2 ? az + m : LZ + m - az; if (Math.abs(p) < 1e-6) { if (q <= 0) return false; continue; } r = q / p; if (p < 0) { if (r > t0) t0 = r; } else if (r < t1) t1 = r; }
    return t1 - t0 > 0.001;
  }
  var CANTO = [[0, 0], [1, 0], [1, 1], [0, 1]];
  /**
   * Alguém em (x, y, z) quer chegar a (px, py, pz), que está dentro de um prédio. Preenche r = { x, z: aonde ir agora; porta: a porta
   * fechada que barra, se já está diante dela; x2, z2: o ponto do outro lado, se está aberta }. false: não é caso de porta.
   */
  function caminhoAte(x, y, z, px, py, pz, r) {
    var E = predioEm(px, py, pz); if (!E || E.debaixo) return false;
    var p = E.p, A = p.A, eu = predioEm(x, y, z), igual = eu && !eu.debaixo && eu.p === p, i, q, melhor = 1e9, alvo = null, LX = A.nx * CEL, LZ = A.nz * CEL, ox = (A.ox || 0) - p.hx, oz = (A.oz || 0) - p.hz;
    function lx(X, Z) { return (X - p.x) * p.c - (Z - p.z) * p.s - ox; } function lz(X, Z) { return (X - p.x) * p.s + (Z - p.z) * p.c - oz; }
    var ax = lx(x, z), az = lz(x, z), bx = lx(px, pz), bz = lz(px, pz), ux = 0, uz = 0, cx, cz, d, k, n, passo2;
    r.porta = null; r.x2 = r.z2 = NaN;
    if (igual) { // já entrou: a porta de dentro mais perto, entre ele e quem ele procura
      d = Math.sqrt((bx - ax) * (bx - ax) + (bz - az) * (bz - az)) || 1;
      for (i = 0; i < B.portas.length; i++) { q = B.portas[i]; if (q.casa !== p || q.fora || q.presa || q.aberta || B.trancas[q.id] || Math.abs(q.y - y) > 1.6) continue; cx = lx(q.x, q.z) - ax; cz = lz(q.x, q.z) - az; k = Math.sqrt(cx * cx + cz * cz); n = k + Math.sqrt((q.x - px) * (q.x - px) + (q.z - pz) * (q.z - pz)); if (k < 7 && n < d + 6 && n < melhor) { melhor = n; alvo = q; } }
      if (!alvo) return false;
      r.x = alvo.x; r.z = alvo.z; r.porta = alvo; return true;
    }
    for (i = 0; i < B.portas.length; i++) {
      q = B.portas[i]; if (q.casa !== p || !q.fora || q.presa || (B.trancas[q.id] && !q.aberta) || Math.abs(q.y - y) > 2.6) continue;
      cx = lx(q.x, q.z); cz = lz(q.x, q.z);
      var sx = cx < 0.3 ? -1 : cx > LX - 0.3 ? 1 : 0, sz = sx ? 0 : cz < LZ / 2 ? -1 : 1, fx = cx + sx * 0.95, fz = cz + sz * 0.95, t, melhorT = 1e9, tx = 0, tz = 0;
      if (!corta(ax, az, fx, fz, LX, LZ, 0.25)) { melhorT = Math.sqrt((fx - ax) * (fx - ax) + (fz - az) * (fz - az)); tx = fx; tz = fz; }
      else for (k = 0; k < 4; k++) { // pelos cantos do prédio, para um lado ou para o outro
        var kx = CANTO[k][0] ? LX + 0.8 : -0.8, kz = CANTO[k][1] ? LZ + 0.8 : -0.8; d = Math.sqrt((kx - ax) * (kx - ax) + (kz - az) * (kz - az)); if (d < 0.5 || corta(ax, az, kx, kz, LX, LZ, 0.25)) continue;
        for (n = -1; n <= 1; n += 2) { t = d; var mxx = kx, mzz = kz, kk = k; for (passo2 = 0; passo2 < 3; passo2++) { if (!corta(mxx, mzz, fx, fz, LX, LZ, 0.25)) break; kk = (kk + n + 4) % 4; cx = CANTO[kk][0] ? LX + 0.8 : -0.8; cz = CANTO[kk][1] ? LZ + 0.8 : -0.8; t += Math.sqrt((cx - mxx) * (cx - mxx) + (cz - mzz) * (cz - mzz)); mxx = cx; mzz = cz; } t += Math.sqrt((fx - mxx) * (fx - mxx) + (fz - mzz) * (fz - mzz)); if (t < melhorT) { melhorT = t; tx = kx; tz = kz; } }
      }
      if (melhorT + (q.aberta ? 0 : 6) < melhor) { melhor = melhorT + (q.aberta ? 0 : 6); alvo = q; ux = tx; uz = tz; r.junto = melhorT < 0.7; }
    }
    if (!alvo) return false;
    if (r.junto && !alvo.aberta) { r.porta = alvo; r.x = alvo.x; r.z = alvo.z; return true; }
    r.x = p.x + (ux + ox) * p.c + (uz + oz) * p.s; r.z = p.z - (ux + ox) * p.s + (uz + oz) * p.c;
    if (alvo.aberta && !corta(ax, az, ux, uz, LX, LZ, 0.25) && Math.abs(r.x - alvo.x) + Math.abs(r.z - alvo.z) < 1.5) { r.x2 = 2 * alvo.x - r.x; r.z2 = 2 * alvo.z - r.z; }
    return true;
  }
  /** Tranca a porta `id`: enquanto `podeAbrir(porta)` devolver falso, ela não abre. null destranca. */
  function trancar(id, podeAbrir) {
    if (!podeAbrir) { delete B.trancas[id]; return; }
    B.trancas[id] = podeAbrir;
    for (var i = 0; i < B.portas.length; i++) { var q = B.portas[i]; if (q.id === id && q.aberta) { q.aberta = false; q.ang = q.alvo = 0; fechar(q); B.mexendo = true; B.relogio = 0; } }
  }
  function criarPortas() {
    B.geoPorta = Malhas.peca('porta', 'madeira');
    var m = B.malhaPortas = new THREE.InstancedMesh(B.geoPorta, Malhas.material('cenario'), MAX_PORTAS);
    m.name = 'portas'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true;
    corI.setRGB(1, 1, 1);
    // As de dentro têm a sua: a normal de todas aponta para baixo, onde o sol da cena não chega, e a luz é a do cômodo. Com a
    // normal de verdade, a que dava as costas para o sol ficava preta ao meio-dia.
    var gd = B.geoPorta.clone(), n = gd.attributes.normal.array, k, l;
    for (k = 0; k < n.length; k += 3) { l = Math.sqrt(n[k] * n[k] + n[k + 1] * n[k + 1] + n[k + 2] * n[k + 2]); n[k] = n[k + 2] = 0; n[k + 1] = -l; }
    var tc = gd.attributes.color.array, clara = new THREE.Color(0x634c32); for (k = 0; k < tc.length; k += 3) if (tc[k] < clara.r) { tc[k] += (clara.r - tc[k]) * 0.7; tc[k + 1] += (clara.g - tc[k + 1]) * 0.7; tc[k + 2] += (clara.b - tc[k + 2]) * 0.7; } // a almofada, escura demais para a luz de dentro
    var d = B.portasDentro = new THREE.InstancedMesh(gd, Malhas.material('cenario'), MAX_PORTAS);
    d.name = 'portas-dentro'; d.frustumCulled = false; d.matrixAutoUpdate = false; d.receiveShadow = false;
    for (var i = 0; i < MAX_PORTAS; i++) { m.setMatrixAt(i, NADA); m.setColorAt(i, corI); d.setMatrixAt(i, NADA); d.setColorAt(i, corI); }
    m.count = d.count = 0;
    Palco.cena.add(m); Palco.cena.add(d);
  }
  function porD(a, b) { return a.d2 - b.d2; }
  function desenharPortas() {
    if (!B.malhaPortas) criarPortas();
    var m = B.malhaPortas, d = B.portasDentro, n = 0, nd = 0;
    // A luz que vem do chão cai mais que a das paredes ao anoitecer, e a madeira escura sumia no preto: compensa pela hora.
    if (!B.luzChao) B.luzChao = Palco.uniformes({}).luzChao.value;
    var lc = B.luzChao, hora = limitar(1.3 * Math.sqrt(0.161 / Math.max(0.004, lc[0] * 0.3 + lc[1] * 0.59 + lc[2] * 0.11)), 1.3, 2.4);
    for (var i = 0; i < B.portas.length && n < MAX_PORTAS && nd < MAX_PORTAS; i++) {
      var q = B.portas[i];
      if (q.d2 > PERTO * PERTO) break; // a lista está em ordem de distância
      if (q.casa.urbano && (q.fora ? q.casa.fx && !q.casa.fx.some : q.d2 > PERTO_DENTRO * PERTO_DENTRO)) continue; // na cidade, enquanto se vê a fachada pintada, a porta é a dela
      if (q.quebrada) { mt.makeRotationY(q.rumo + 0.22); mb.makeRotationX(-Math.PI / 2 * 0.985); mt.multiply(mb); mt.setPosition(q.hx + Math.sin(q.rumo) * 0.25, q.y + 0.07, q.hz + Math.cos(q.rumo) * 0.25); } // no chão, para dentro do cômodo
      else { mt.makeRotationY(q.rumo + q.ang + (q.treme > 0 ? Math.sin(q.treme * 70) * q.treme * 0.22 : 0)); mt.setPosition(q.hx, q.y, q.hz); }
      if (q.fora || q.casa.A.hall) { m.setMatrixAt(n, mt); corI.setRGB(q.tom, q.tom * q.fria, q.tom * q.fria * q.fria); m.setColorAt(n, corI); n++; continue; }
      if (!q.luz) q.luz = luzEm(q.x, q.y + 1.2, q.z) * CLARO_DA_PORTA * (0.85 + q.tom * 0.5);
      var qz = q.luz * hora; d.setMatrixAt(nd, mt); corI.setRGB(qz * 0.8, qz, qz * 1.3); d.setColorAt(nd, corI); nd++;
    }
    d.count = nd; d.visible = nd > 0; if (nd) { d.instanceMatrix.needsUpdate = true; d.instanceColor.needsUpdate = true; }
    m.count = n; m.visible = n > 0;
    m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
  }

  // ── recipientes ────────────────────────────────────────────────────────────────────────────
  var batida = {};
  /** O recipiente à frente (fx, fz) e à mão de quem está em (x, y, z), ou null. Parede e porta barram. Não aloca. */
  function recipientePerto(x, y, z, fx, fz, alcance) {
    var L = Cenario.recipientes, melhor = 1e9, achado = null;
    for (var i = 0; i < L.length; i++) {
      var r = L[i], dx = r.x - x, dz = r.z - z, d = Math.sqrt(dx * dx + dz * dz), livre = d - r.raio, dy = r.y - y;
      if (livre > alcance || dy > 1.7 || dy < -1.1) continue;
      var frente = d > 0.05 ? (dx * fx + dz * fz) / d : 1;
      if (frente < (livre < 0.5 ? 0.1 : 0.45)) continue;
      var nota = livre + (1 - frente) * 0.9;
      if (nota >= melhor) continue;
      if (d > 0.4 && Colisao.raio(x, y + 1.2, z, dx / d, 0, dz / d, Math.max(0.05, livre - 0.12), batida) && (batida.tipo === 'parede' || batida.tipo === 'porta')) continue;
      melhor = nota; achado = r;
    }
    return achado;
  }

  Cenario.fornecer(function (cx, cz, obra) {
    if (!B.lista) listar(Estradas.mapa());
    var l = B.porPedaco.get(chave(cx, cz));
    if (l) for (var i = 0; i < l.length; i++) if (!l[i].urbano) obra.passos.push(passo(l[i]));
  });
  // Na cidade o prédio só é montado com o jogador por perto; até lá, a fachada texturada o mostra e uma caixa
  // de colisão o fecha. Vizinhos de parede saem juntos numa obra (até 3 pequenos), para poupar chamadas.
  Cenario.fornecerTarde(function (cx, cz) {
    if (!B.lista) listar(Estradas.mapa());
    var l = B.porPedaco.get(chave(cx, cz)), G = [], i, j;
    if (!l) return G;
    for (i = 0; i < l.length; i++) {
      var p = l[i]; if (!p.urbano) continue;
      var peso = p.hx * p.hz * p.A.plantas.length > 110 ? 3 : p.A.plantas.length > 1 ? 1.4 : 1, g = null;
      if (p.casca) { G.push({ l: [p], peso: 9, casca: true, x: p.x, z: p.z, r: Math.hypot(p.hx, p.hz) }); continue; }
      for (j = 0; j < G.length && !g; j++) if (G[j].peso + peso <= 3 && Math.hypot(G[j].x - p.x, G[j].z - p.z) < 17) g = G[j];
      if (!g) G.push(g = { l: [], peso: 0, casca: false, x: 0, z: 0, r: 0 });
      g.l.push(p); g.peso += peso; g.x = g.z = g.r = 0;
      g.l.forEach(function (q) { g.x += q.x / g.l.length; g.z += q.z / g.l.length; }); g.l.forEach(function (q) { g.r = Math.max(g.r, Math.hypot(q.x - g.x, q.z - g.z) + Math.min(q.hx, q.hz)); });
    }
    return G;
  });
  /** Os passos de montagem de um grupo de prédios da cidade. */
  function passosDe(g) { return g.l.map(passo); }
  /** Fecha o prédio que ainda não foi montado (ou que nunca será): uma caixa. Devolve a forma. */
  function fechar1(p) {
    var A = p.A, LX = A.nx * CEL, LZ = A.nz * CEL, ox = (A.ox || 0) + LX / 2 - p.hx, oz = (A.oz || 0) + LZ / 2 - p.hz, y = Mundo.altura(p.x, p.z);
    return Colisao.inserirCaixa({ x: p.x + ox * p.c + oz * p.s, z: p.z - ox * p.s + oz * p.c, lx: LX / 2 + ESP, lz: LZ / 2 + ESP, y: y - 1.5, altura: 1.5 + ANDAR * A.plantas.length * (A.pe || 1) + (A.teto === 'laje' ? 0.9 : 0.4), rumo: p.rumo, tipo: 'parede' });
  }
  function passo(p) { return function (obra) { obra.passos = planejar(obra, p).concat(obra.passos); }; }

  Sistemas.registrar({
    nome: 'construcoes', ordem: 46,
    novaPartida: function () { aplicar(null); },
    atualizar: function (dt) {
      var p = Jogador.pos, i, q;
      if (B.mexendo) {
        B.mexendo = false;
        for (i = 0; i < B.portas.length; i++) { q = B.portas[i]; if (q.treme > 0) { q.treme -= dt; B.mexendo = true; } if (q.ang === q.alvo) continue; var d = q.alvo - q.ang, v = 6.5 * dt; if (Math.abs(d) <= v) q.ang = q.alvo; else { q.ang += d > 0 ? v : -v; B.mexendo = true; } }
        desenharPortas();
      }
      B.relogio -= dt;
      if (B.relogio > 0) return;
      B.relogio = 0.5;
      for (i = 0; i < B.portas.length; i++) { q = B.portas[i]; q.d2 = (q.x - p.x) * (q.x - p.x) + (q.z - p.z) * (q.z - p.z); }
      if (B.portas.length > 1) B.portas.sort(porD);
      desenharPortas();
    },
    salvar: function () { return { p: B.trocadas }; }, // só as portas que saíram do estado de origem
    carregar: function (d) { aplicar(d && d.p && typeof d.p === 'object' ? d.p : null); },
    descartar: function () {
      for (var k in B.pecas) if (B.pecas[k] && B.pecas[k].dispose) B.pecas[k].dispose();
      B.pecas = Object.create(null); B.molhadas = Object.create(null);
      if (B.malhaPortas) { Palco.cena.remove(B.malhaPortas); Palco.cena.remove(B.portasDentro); B.malhaPortas.dispose(); B.portasDentro.geometry.dispose(); B.portasDentro.dispose(); B.malhaPortas = B.portasDentro = null; }
    },
  });
  // Troca o estado de todas as portas, inclusive as que já estão de pé (retomar com o mundo carregado).
  function aplicar(t) {
    B.trocadas = Object.create(null);
    if (t) for (var k in t) if (t[k] === 0 || t[k] === 1 || t[k] === -1 || t[k] === 2) B.trocadas[k] = t[k];
    for (var i = 0; i < B.portas.length; i++) {
      var q = B.portas[i], de = B.trocadas[q.id], ab = de === undefined ? q.padrao : de !== 0;
      q.quebrada = de === 2; q.vida = q.fora ? 180 : 110; q.treme = 0; if (de) q.sentido = de === 2 ? 1 : de;
      q.aberta = ab; q.ang = q.alvo = ab ? ABRE * q.sentido : 0;
      if (ab) { if (q.forma) Colisao.remover(q.forma); q.forma = 0; } else fechar(q);
    }
    B.relogio = 0;
  }

  // Monta o prédio numa obra de mentira e desfaz: deixa todas as peças prontas no cache.
  function obraFalsa() { return { itens: [[], [], []], conta: [0, 0, 0], ids: [], blocos: [], trocas: [], recips: [], agua: null, portas: null, predio: null }; }
  function desfazer(falsa) {
    Cenario.desistir(falsa);
    for (var i = 0; i < falsa.ids.length; i++) Colisao.remover(falsa.ids[i]);
    if (falsa.portas) tirarPortas(falsa);
  }
  function ensaiar(p) {
    var falsa = obraFalsa(), L = planejar(falsa, p), j;
    for (j = 0; j < L.length; j++) L[j]();
    desfazer(falsa);
    return falsa;
  }
  /** O mesmo ensaio em pedaços de uns 5 ms, para depois do título: inteiro, um prédio levava até 174 ms no S10+. */
  function ensaioAosPoucos(p) {
    var falsa = null, L = null, j = 0;
    function f() {
      var t0 = performance.now();
      if (!L) { falsa = obraFalsa(); falsa.devagar = true; L = planejar(falsa, p); j = 0; }
      while ((falsa.resto || j < L.length) && performance.now() - t0 < 5) { var g = falsa.resto || L[j++]; falsa.resto = null; g(); }
      if (falsa.resto || j < L.length) return true;
      f.parar(); return false;
    }
    f.parar = function () { if (falsa) desfazer(falsa); falsa = L = null; }; // o que já foi feito está guardado: recomeçar é rápido
    return f;
  }
  /** No carregamento: um ensaio de cada tipo de prédio em cada cor que o mapa usa. Com `lista`, só anota as tarefas nela. */
  function aquecer(lista) {
    if (!B.lista) listar(Estradas.mapa());
    var feitos = Object.create(null);
    // primeiro os da volta do sítio; o que só existe longe dele se ensaia depois do título (Sistemas.deixar)
    for (var volta = 0; volta < 2; volta++) for (var i = 0; i < B.lista.length; i++) {
      var p = B.lista[i], longe = lista && Math.hypot(p.x + 720, p.z - 520) > 600; if (p.casca || (longe && !volta)) continue;
      var k = p.arq + '|' + (p.A.paleta ? 0 : p.cor) + '|' + (p.urbano ? p.uso + (p.A.casca ? p.feitio % 6 : '') + (CENARIOS[p.id] ? p.id : '') : p.id); if (feitos[k]) continue;
      feitos[k] = true; if (longe) Sistemas.deixar(ensaioAosPoucos(p)); else if (lista) lista.push(ensaiar.bind(null, p)); else ensaiar(p);
    }
  }

  /** Resumo da casa do sítio (ou do prédio `id`) para os testes. */
  function diagnostico(id, versoes) {
    if (!B.lista) listar(Estradas.mapa());
    var r = { ativas: 0, triangulos: 0, y: null, chao: null, noPedaco: true }, p = null, i;
    for (i = 0; i < B.lista.length; i++) if (B.lista[i].id === (id || 'casa-do-sitio')) p = B.lista[i];
    if (!p || !Pedacos.pronto(Math.floor(p.x / 64), Math.floor(p.z / 64))) return r;
    r.ativas = 1; r.y = p.y; r.chao = Mundo.altura(p.x, p.z); r.x = p.x; r.z = p.z;
    var falsa = ensaiar(p); r.triangulos = (falsa.conta[0] + falsa.conta[1]) / 3; r.fora = falsa.conta[0] / 3; r.dentro = dentroDeUmaVez(falsa, p); r.longe = falsa.conta[2] / 3;
    if (versoes) r.versoes = comparar(p, falsa);
    return r;
  }
  // O máximo de interior que alguém dentro do prédio tem na tela com a qualidade média (8 m, como em
  // 45-cenario.js), com cada recipiente numa forma só: a fechada ou a vasculhada.
  function dentroDeUmaVez(obra, p) {
    var B = obra.blocos, maior = 0, peso = B.map(function (b, i) {
      var prox = B[i + 1], k, n = (prox ? prox.ini[1] : obra.conta[1]) - b.ini[1];
      for (k = b.t0; k < (prox ? prox.t0 : obra.trocas.length); k++) { var t = obra.trocas[k]; if (t.cam === 1) n -= Math.min(t.b - t.a, t.c - t.b); }
      return n / 3;
    });
    for (var a = 0; a < p.A.plantas.length; a++) for (var u = -p.hx + 1; u < p.hx; u += 1) for (var v = -p.hz + 1; v < p.hz; v += 1) {
      var x = p.x + u * p.c + v * p.s, z = p.z - u * p.s + v * p.c, y = p.y + a * ANDAR + 0.1, n = 0;
      for (var i = 0; i < B.length; i++) { var b = B[i]; if (y > b.y0 && y < b.y1 && Math.sqrt((x - b.x) * (x - b.x) + (z - b.z) * (z - b.z)) - b.r < 8) n += peso[i]; }
      maior = Math.max(maior, n);
    }
    return Math.round(maior);
  }
  // Compara as duas versões da casca para os testes: diferença das caixas, raios que só a de longe deixa
  // passar (`frestas`) e quanto das duas silhuetas coincide (0 a 1), vistas de 16 direções.
  function comparar(p, obra) {
    function pontos(lista) {
      var P = [], cx = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      lista.forEach(function (t) { var a = t.g.attributes.position.array; for (var i = 0; i < a.length; i += 3) { var x = t.a * a[i] + t.b * a[i + 1] + t.c * a[i + 2] + t.x - p.x, y = t.d * a[i] + t.e * a[i + 1] + t.f * a[i + 2] + t.y - p.y, z = t.h * a[i] + t.i * a[i + 1] + t.j * a[i + 2] + t.z - p.z; P.push(x, y, z); cx[0] = Math.min(cx[0], x); cx[1] = Math.min(cx[1], y); cx[2] = Math.min(cx[2], z); cx[3] = Math.max(cx[3], x); cx[4] = Math.max(cx[4], y); cx[5] = Math.max(cx[5], z); } });
      return { P: P, cx: cx };
    }
    function casca(cam) { var n = 0, fim = obra.blocos[1] ? obra.blocos[1].ini[cam] : 1e9; return obra.itens[cam].filter(function (t) { n += t.g.attributes.position.count; return n <= fim; }); } // sem o quintal
    var A = pontos(casca(0)), Z = pontos(casca(2)), r = { caixa: 0, frestas: 0, silhueta: 1, onde: [] }, i, d;
    for (i = 0; i < 6; i++) r.caixa = Math.max(r.caixa, Math.abs(A.cx[i] - Z.cx[i]));
    var W = 180, H = 90, E = 7.5; // quadros por metro
    function mascara(P, ang, sobe) { // projeção paralela, pintando só o que olha para a câmera (como a placa de vídeo)
      var m = new Uint8Array(W * H), c = Math.cos(ang), s = Math.sin(ang), cs = Math.cos(sobe), ss = Math.sin(sobe), q = [0, 0, 0, 0, 0, 0];
      for (var t = 0; t < P.length; t += 9) {
        for (var k = 0; k < 3; k++) { var x = P[t + k * 3], y = P[t + k * 3 + 1], z = P[t + k * 3 + 2]; q[k * 2] = W / 2 + (x * c - z * s) * E; q[k * 2 + 1] = 14 + (y * cs - (x * s + z * c) * ss) * E; }
        var ar = (q[2] - q[0]) * (q[5] - q[1]) - (q[4] - q[0]) * (q[3] - q[1]); if (ar <= 0) continue;
        var x0 = Math.max(0, Math.floor(Math.min(q[0], q[2], q[4]))), x1 = Math.min(W - 1, Math.ceil(Math.max(q[0], q[2], q[4]))), y0 = Math.max(0, Math.floor(Math.min(q[1], q[3], q[5]))), y1 = Math.min(H - 1, Math.ceil(Math.max(q[1], q[3], q[5])));
        for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) { var X = x + 0.5, Y = y + 0.5; if ((q[2] - q[0]) * (Y - q[1]) - (X - q[0]) * (q[3] - q[1]) >= -1e-6 && (q[4] - q[2]) * (Y - q[3]) - (X - q[2]) * (q[5] - q[3]) >= -1e-6 && (q[0] - q[4]) * (Y - q[5]) - (X - q[4]) * (q[1] - q[5]) >= -1e-6) m[y * W + x] = 1; }
      }
      return m;
    }
    for (d = 0; d < 16; d++) {
      var ma = mascara(A.P, d * Math.PI / 8 + 0.2, d % 2 ? 0.25 : -0.06), mz = mascara(Z.P, d * Math.PI / 8 + 0.2, d % 2 ? 0.25 : -0.06), e = 0, ou = 0;
      for (i = W + 1; i < W * H - W - 1; i++) {
        if (ma[i] || mz[i]) ou++; if (ma[i] && mz[i]) e++;
        // (a linha do piso, em que a de perto tem rodapé saliente, não conta)
        // fresta: buraco na de longe cercado de casa por todos os lados, onde a de perto é maciça
        if (i > 19 * W && ma[i] && !mz[i] && ma[i - 1] && ma[i + 1] && ma[i - W] && ma[i + W] && ((mz[i - 1] || mz[i - 2]) && (mz[i + 1] || mz[i + 2]) && (mz[i - W] || mz[i - 2 * W]) && (mz[i + W] || mz[i + 2 * W]))) { r.frestas++; if (r.onde.length < 40) r.onde.push([d, i % W, Math.floor(i / W)].join(' ')); }
      }
      r.silhueta = Math.min(r.silhueta, e / ou);
    }
    r.caixa = Math.round(r.caixa * 1000) / 1000; r.silhueta = Math.round(r.silhueta * 1000) / 1000;
    return r;
  }
  if (window.__PULSY_TEST__) {
    window.__PULSY_TEST__.recipientes = { lista: function () { return Cenario.recipientes.map(function (q) { return { id: q.id, tipo: q.tipo, x: q.x, y: q.y, z: q.z, predio: q.predio, zona: q.zona, categoria: q.categoria }; }); }, perto: function (x, y, z, fx, fz, a) { var q = recipientePerto(x, y, z, fx, fz, a); return q ? q.id : null; }, marcar: Cenario.marcar, aberto: Cenario.aberto };
    window.__PULSY_TEST__.construcoes = diagnostico;
    window.__PULSY_TEST__.predios = {
      lista: function () { listar(Estradas.mapa()); return B.lista.filter(function (p) { return !p.casca; }).map(function (p) { return { id: p.id, arq: p.arq, x: p.x, z: p.z, hx: p.hx, hz: p.hz, rumo: p.rumo, y: p.y, piso: piso(p) }; }); },
      portas: function () { return B.portas.map(function (q) { return { id: q.id, x: q.x, y: q.y, z: q.z, rumo: q.rumo, aberta: q.aberta, padrao: q.padrao, vida: q.vida, quebrada: q.quebrada, fora: q.fora, casa: q.casa.id }; }); },
      caminho: caminhoAte, ferir: function (id, n) { for (var i = 0; i < B.portas.length; i++) if (B.portas[i].id === id) return ferirPorta(B.portas[i], n); return null; },
      usar: function (id) { for (var i = 0; i < B.portas.length; i++) if (B.portas[i].id === id) return usarPorta(B.portas[i]); return null; },
      perto: function (x, y, z, a) { var q = portaPerto(x, y, z, a); return q ? q.id : null; },
      ocupa: ocupa, dentro: dentro, trocadas: function () { return JSON.parse(JSON.stringify(B.trocadas)); },
    };
  }

  return {
    registrar: registrar, uso: uso, passosDe: passosDe, fecharCaixa: fechar1, reboco: function (i) { return REBOCO[i % REBOCO.length]; },
    movel: movel, arrumar: arrumar, moveisEm: moveisEm,
    // para 73-predios-urbanos.js: as mesmas ferramentas da montagem da Vila
    oficina: { iluminar: iluminar, arestaX: arestaX, arestaZ: arestaZ, acaso: acaso, tampada: tampada, rolo: rolo, manchas: manchasDeSol, bloco: bloco, toldo: toldo, tanque: tanque, pecas: function () { return B.pecas; }, tons: REBOCO, inclinado: inclinado, letreiroDe: letreiroDe, espalhar: espalhar, arquetipo: function (id) { return ARQ[id]; } },
    recipientePerto: recipientePerto, recipientes: function () { return Cenario.recipientes; }, marcarVasculhado: Cenario.marcar, luzEm: luzEm, escuridao: escuridao, predios: function () { if (!B.lista) listar(Estradas.mapa()); return B.lista; }, letreiroDe: letreiroDe, piso: piso,
    aquecer: aquecer, vultos: vultos, patamares: patamares, sombras: sombras, pisosEm: pisosEm, ocupa: ocupa, dentro: dentro, portaPerto: portaPerto, usarPorta: usarPorta, ferirPorta: ferirPorta, portaCaida: portaCaida, caminhoAte: caminhoAte, trancar: trancar, diagnostico: diagnostico,
    get portas() { return B.portas.length; },
    todos: function () { listar(Estradas.mapa()); return B.lista; },
    /** O arquétipo do prédio em volta de (x, y, z), ou null fora dele e debaixo de marquise: tamanho e piso, para o som. */
    casaEm: function (x, y, z) { var a = predioEm(x, y, z); return a && !a.debaixo ? a.p.A : null; },
  };
})();
