// A tela da mochila, a do saque e a do baú: uma folha de papel da mineradora por cima do jogo parado. Feita para o
// polegar: tocar escolhe, os botões grandes agem, arrastar a arma até um atalho a põe lá. Plano 40 §5 (só tela cheia).
//   Fabricar   uma aba da folha: categoria, receita, ingredientes e o botão (segurar repete). A conta é da Fabricacao (59).
//   Baú        { bau: { titulo, carga, itens: [[id, qtd, balas?], …], mudou() } }: mochila de um lado, baú do outro.
// As listas longas rolam com o dedo pelo próprio navegador (touch-action: pan-y): quando ele começa a rolar, manda
// `pointercancel` e o toque deixa de ser escolha.
//
// O DOM nasce uma vez, ao carregar; abrir só preenche o que mudou. Os desenhos dos itens são símbolos SVG feitos
// por código (`Icones`), um por item ou por família com a cor trocada, e servem também ao HUD.
var Icones = (function () {
  // Quadro de 40 × 40 (armas: 64 × 32), contorno de tinta. Cada função devolve o miolo do símbolo.
  function p(d, cor, mais) { return '<path d="' + d + '" fill="' + (cor || 'none') + '"' + (mais || '') + '/>'; }
  function c(x, y, r, cor, mais) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (cor || 'none') + '"' + (mais || '') + '/>'; }
  function r(x, y, w, h, cor, canto, mais) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (canto || 0) + '" fill="' + (cor || 'none') + '"' + (mais || '') + '/>'; }
  function g(giro, s) { return '<g transform="rotate(' + giro + ' 20 20)">' + s + '</g>'; }
  var SEM = ' stroke="none"', FINO = ' stroke-width="1.1"', GROSSO = ' stroke-width="3.4"';
  var LUZ = 'rgba(255,255,255,.38)', CRUZ = 'M17.500 19h-4v5h4v4h5v-4h4v-5h-4v-4h-5z';

  function lata(rotulo, motivo) {
    return p('M8.500 9v22c0 2.600 5.200 4.500 11.500 4.500s11.500-1.900 11.500-4.500V9z', '#b4b7a9') + p('M8.500 14.500v13c0 2.600 5.200 4.500 11.500 4.500s11.500-1.900 11.500-4.500v-13c0 2.600-5.200 4.500-11.500 4.500S8.500 17.100 8.500 14.500z', rotulo)
      + '<ellipse cx="20" cy="9" rx="11.500" ry="4" fill="#dadccd"/><ellipse cx="20" cy="9" rx="7.500" ry="2.300" fill="none" stroke-width="1"/>' + (motivo || '') + p('M11.500 14v17', '', ' stroke="' + LUZ + '" stroke-width="2.200"');
  }
  function garrafa(liquido, tampa, ate, rotulo) {
    return p('M15.500 6.500h9v4c0 3.500 5 5 5 10.500v12c0 2-1.200 3.200-3.200 3.200H13.700c-2 0-3.200-1.200-3.200-3.200V21c0-5.500 5-7 5-10.500z', '#e6eadb')
      + (liquido ? p(ate ? 'M10.500 23c3-1.200 6 1.200 9.500 0s6.500-1.200 9.500 0v10c0 2-1.200 3.200-3.200 3.200H13.700c-2 0-3.200-1.200-3.200-3.200z' : 'M12 17.500c3-1 5 1 8 0s5-1 8 0c1 1.200 1.500 2.300 1.500 3.500v12c0 2-1.200 3.200-3.200 3.200H13.700c-2 0-3.200-1.200-3.200-3.200V21c0-1.200.5-2.300 1.500-3.500z', liquido) : '')
      + r(14.5, 3, 11, 4.5, tampa, 1.2) + (rotulo || '') + p('M14 21v10', '', ' stroke="' + LUZ + '" stroke-width="2.200"');
  }
  function saco(cor, motivo) { return p('M10 13.500C6.500 21 7 30 8.500 35.500h23C33 30 33.500 21 30 13.500z', cor) + p('M12.500 7.500c-1 2-1 4-2.500 6h20c-1.500-2-1.500-4-2.500-6-2 1.200-3.500-.8-5 0s-3 .8-5 0-3 1.200-5 0z', cor) + p('M10.500 13.500h19', '', ' stroke-width="2.600"') + (motivo || ''); }
  function caixa(cor, motivo) { return p('M6 13l5-6h23l-4.500 6z', cor) + p('M29.500 13L34 7v20l-4.500 7z', cor) + p('M29.500 13L34 7v20l-4.500 7z', 'rgba(0,0,0,.22)', SEM) + r(6, 13, 23.5, 21, cor, 1) + p('M7 14h21.500', '', ' stroke="' + LUZ + '" stroke-width="1.600"') + (motivo || ''); }
  function cartela(cor) { var s = p('M9 5h22v30H9z', '#cfd3c8') + r(9, 5, 22, 6.5, cor), i; for (i = 0; i < 6; i++) s += '<ellipse cx="' + (15 + (i % 2) * 10) + '" cy="' + (16.5 + Math.floor(i / 2) * 6.600) + '" rx="3.400" ry="2.300" fill="' + cor + '" stroke-width="1.200"/>'; return s; }
  function balas(corpo, ponta, larga) {
    var s = '', x, i;
    for (i = 0; i < 3; i++) { x = 6 + i * 10; s += p('M' + x + ' ' + (larga ? 15 : 17) + 'c0-5 2-9 4-11 2 2 4 6 4 11z', ponta) + r(x, larga ? 15 : 17, 8, larga ? 16 : 14, corpo) + r(x - 0.8, 31, 9.6, 3.6, corpo, 0.8) + p('M' + (x + 2.2) + ' 19v10', '', ' stroke="' + LUZ + '" stroke-width="1.500"'); }
    return s;
  }
  function tigela(dentro, vapor) { return (vapor ? p('M14 11c-2-2 2-3 0-6M20 11c-2-2 2-3 0-6M26 11c-2-2 2-3 0-6', '', ' stroke-width="1.500"') : '') + p('M6 20c3-7 25-7 28 0z', dentro) + p('M4.500 20h31c0 7-5 12-9.500 13.500v2H14v-2C9.500 32 4.500 27 4.500 20z', '#c9c2aa') + p('M9 23.500c1.500 4 4 6 6.500 7', '', ' stroke="' + LUZ + '" stroke-width="2"'); }
  function rolo(cor, meio) { return '<ellipse cx="20" cy="26" rx="14" ry="7.500" fill="' + cor + '"/>' + p('M6 15v11c0 4 6 7.500 14 7.500S34 30 34 26V15z', cor) + '<ellipse cx="20" cy="15" rx="14" ry="7.500" fill="' + cor + '"/><ellipse cx="20" cy="15" rx="5.500" ry="2.800" fill="' + (meio || '#1b211c') + '"/>'; }
  function mochila(cor, bolso, mais) { return p('M14 9V5.500h12V9', '', ' stroke-width="2.600"') + p('M8.500 18C8.500 12 13 8.500 20 8.500S31.500 12 31.500 18v17h-23z', cor) + r(4.5, 20, 4.5, 11, bolso, 1.5) + r(31, 20, 4.500, 11, bolso, 1.5) + p('M12 22h16v9.500H12z', bolso) + p('M12 22h16M17.500 22v3h5v-3M8.500 17.500h23', '') + (mais || ''); }
  function chave(cor, dentes) { return g(-38, c(11, 20, 6.5, cor) + c(9.5, 20, 2.2, '#1b211c', SEM) + p('M17.500 18.200H36v3.600h-2.500v3.600h-3.200v-3.600h-2.500' + (dentes ? 'v2.600h-3v-2.600' : '') + 'h-7.300z', cor)); }
  function cartao(cor, foto) { return p('M17 8V4h6v4', '#8c9088') + r(5.5, 8, 29, 24, '#e8e6d6', 2.5) + r(5.5, 8, 29, 6.5, cor, 2.5) + (foto ? r(9, 17.5, 9.5, 11, '#a9b8b0') + c(13.75, 21.5, 2.3, '#5c6b62', SEM) + p('M10 28.500c0-4 7.500-4 7.500 0z', '#5c6b62', SEM) : p('M9 19h9v7H9z', '#c9a640', FINO)) + p('M22 19h9M22 23h9M22 27h6', '', ' stroke-width="1.700"'); }
  function colete(cor, placas) { return p('M12 5.500l3 3.500c1.500 3 8.500 3 10 0l3-3.500 5 3.500c-1.500 5-.5 8 0 10v14.500H7V19c.5-2 1.500-5 0-10z', cor) + (placas ? r(11, 17, 18, 8, placas, 1) + p('M11 29h5v4M24 29h5v4', '', FINO) : p('M20 12v21.500M7 21h26M7 27.500h26', '', FINO)); }
  function arma(s) { return s; }
  var ACO = '#59636a', ACO2 = '#7c888d', CABO = '#8a5c34', PRETO = '#343b3e', LATAO = '#c99a3a';

  var D = {
    'lata-de-feijao': function () { return lata('#a4472f', '<ellipse cx="17" cy="25" rx="2.800" ry="1.900" fill="#e8c9a0" stroke-width="1"/><ellipse cx="23.500" cy="26.500" rx="2.800" ry="1.900" fill="#e8c9a0" stroke-width="1"/>'); },
    'lata-de-milho': function () { return lata('#5f8a45', p('M20 20c3.500 1.500 3.500 7.500 0 10-3.500-2.500-3.500-8.500 0-10z', '#ecc44c', FINO)); },
    'lata-de-sardinha': function () { return p('M4.500 17v9c0 3 2 4.500 5 4.500h21c3 0 5-1.500 5-4.500v-9z', '#4e7d92') + r(4.5, 9.5, 31, 14, '#ccd0c4', 6.5) + p('M10 16.500c4-4.500 11-4 14 0l4.500-3v6l-4.500-3c-3 4-10 4.500-14 0z', '#8fa9b0', FINO) + c(14, 15.8, 0.9, '#1b211c', SEM); },
    biscoito: function () { return p('M6 10l2.300-2 2.300 2 2.300-2 2.300 2 2.300-2 2.300 2 2.300-2 2.300 2 2.300-2 2.300 2 2.300-2 2.300 2v20l-2.300 2-2.300-2-2.300 2-2.300-2-2.300 2-2.300-2-2.300 2-2.300-2-2.300 2-2.300-2-2.300 2-2.300-2z', '#d08a34') + c(20, 20, 7, '#ecd09a') + c(17.5, 18, 1, '#7a4c22', SEM) + c(22.5, 18, 1, '#7a4c22', SEM) + c(20, 22.8, 1, '#7a4c22', SEM); },
    rapadura: function () { return p('M5 18l8-7h22l-7 7z', '#b8763a') + p('M28 18l7-7v11l-7 8z', '#7d4a20') + p('M5 18h23v12H5z', '#9a5f2c') + p('M12.500 18v12M20.500 18v12', '', FINO); },
    'carne-seca': function () { return p('M7 9c6-4 9 1 14-1s10 0 12 4c1 4-2 6-1 10s-2 9-7 9-6-3-10-2-9-1-9-6 3-5 2-8-2-4-1-6z', '#8c3b28') + p('M12 12c4 0 7 2 11 1M13 18c5 1 9-1 14 1M12 24c4 1 8-1 13 1', '', ' stroke="#d9a184" stroke-width="1.900"'); },
    manga: function () { return p('M20 10c8-1 14 5 13 13S25 35 18 34 6 27 8 20s6-9 12-10z', '#e0a032') + p('M20 10c8-1 14 5 13 13-1 5-4 8-7 10 2-8-1-18-6-23z', '#c9592f', SEM) + p('M20 10c8-1 14 5 13 13S25 35 18 34 6 27 8 20s6-9 12-10z', '') + p('M20 10c0-3 1-5 3-6', '') + p('M22 7c4-4 9-3 11-1-3 3-7 4-11 1z', '#6d8a3c'); },
    'arroz-cru': function () { return saco('#e3dcc2', p('M20 18v13M20 21c-4 0-5-2-5-4 3 0 5 1 5 4zM20 21c4 0 5-2 5-4-3 0-5 1-5 4zM20 26c-4 0-5-2-5-4 3 0 5 1 5 4zM20 26c4 0 5-2 5-4-3 0-5 1-5 4z', '#c9a544', FINO)); },
    mandioca: function () { return g(-32, p('M4 20c1-5 7-6 14-6s14 1 19 6c-5 4-12 6-19 6S5 25 4 20z', '#7d5535') + p('M4 20c1-5 6-6 9-6-2 4-2 8 0 12-4 0-8-1-9-6z', '#efe6cf') + p('M19 15c1 3 1 7 0 10M25 16c1 3 1 6 0 8M31 17v5', '', FINO)); },
    'mandioca-cozida': function () { return tigela('#f0e3b4', 1); }, 'sopa-quente': function () { return tigela('#c9702f', 1); },
    'prato-de-arroz-e-feijao': function () { return p('M8 21c1-9 11-9 12-3 2-5 11-4 12 3z', '#f2ecd8') + p('M19 21c0-6 11-6 13 0z', '#6b3424') + '<ellipse cx="20" cy="24" rx="16" ry="6" fill="#d8d3bf"/>' + p('M9 23.500c0-7 10-8 11-2 2-4 10-3 11 2-5 3-17 3-22 0z', '#f4efdd') + p('M20 21.500c2-4 10-3 11 2-3 1.500-7 2-11 2z', '#6b3424'); },
    'garrafa-vazia': function () { return garrafa('', '#8c9088'); }, 'agua-suja': function () { return garrafa('#7d6a34', '#5c5a3a', 0, p('M16 26h.1M23 29h.1M20 23h.1M25 24h.1', '', ' stroke="#3f3616" stroke-width="2.400"')); },
    'agua-limpa': function () { return garrafa('#5aa3c4', '#2f6f95', 0, p('M20 21c2.500 3.300 4 5 4 7a4 4 0 0 1-8 0c0-2 1.500-3.700 4-7z', '#e9f6fb', FINO)); },
    'agua-de-coco': function () { return c(20, 22, 13.5, '#6f9a45') + '<ellipse cx="20" cy="13.500" rx="8.500" ry="4.200" fill="#f1ead2"/><ellipse cx="20" cy="13.500" rx="5" ry="2.200" fill="#b9d2cf"/>' + p('M21.500 13.500L26 3l4-1', '', ' stroke="#c9483a" stroke-width="2.600"') + p('M10 21c0 5 3 9 6 10.500', '', ' stroke="' + LUZ + '" stroke-width="2.400"'); },
    'soro-caseiro': function () { return garrafa('#cfdccf', '#b8573f', 0, g(0, p('M18 22.500h4v3h3v4h-3v3h-4v-3h-3v-4h3z', '#b8573f', FINO))); },
    'pastilha-purificadora': function () { return p('M8 9h24v23H8z', '#5d8fa3') + p('M8 9h24v5H8z', '#dfe5da') + c(15, 21, 4, '#f3f3ea') + c(24.5, 21, 4, '#f3f3ea') + c(20, 27.5, 4, '#f3f3ea') + p('M12.500 21h5M22 21h5M17.500 27.500h5', '', FINO); },
    atadura: function () { return p('M23 27h12v7H20z', '#f1ead6') + c(18, 19, 13.5, '#f1ead6') + c(18, 19, 8.5, '#e2d9bf') + c(18, 19, 3.6, '#8d8468') + p('M18 5.500c5 1 9 4 11 8M23 27c2 2 6 2.500 12 2', '', FINO); },
    // Verde com cruz branca, o sinal comum de primeiros socorros: cruz vermelha é emblema protegido por lei.
    'kit-medico': function () { return p('M14 11V7h12v4', '', ' stroke-width="2.600"') + r(4.5, 11, 31, 23, '#3f7a4f', 3) + p('M18 17.500h4v3h3v4h-3v3h-4v-3h-3v-4h3z', '#f3eedd', FINO) + p('M7.500 14.500v15', '', ' stroke="' + LUZ + '" stroke-width="2"'); },
    analgesico: function () { return cartela('#d9d2bb') + r(9, 5, 22, 6.5, '#5d7fa3'); }, antibiotico: function () { return cartela('#b8573f'); },
    'remedio-estomago': function () { return p('M13 9h14v4l3 4v16c0 2-1 3-3 3H13c-2 0-3-1-3-3V17l3-4z', '#8a5a2c') + r(12, 4, 16, 6, '#e8e4d3', 1.5) + r(10, 20, 20, 10, '#e6d9b5') + p('M14 25c2-3 4 3 6 0s4 3 6 0', '', ' stroke-width="1.700"'); },
    tala: function () { return g(-35, r(3, 12, 34, 5.5, '#b98a55', 1) + r(3, 22.5, 34, 5.5, '#a87a48', 1) + r(9, 10.5, 6, 19, '#f1ead6', 1) + r(25, 10.5, 6, 19, '#f1ead6', 1)); },
    'ervas-medicinais': function () { return p('M20 36C19 26 20 16 24 7', '', ' stroke-width="2.200"') + p('M23 11c-1-5 2-8 6-9 1 5-1 8-6 9zM21 18c-6 0-9-3-10-8 6 0 9 3 10 8zM21 20c5 1 9-1 11-6-6-1-9 1-11 6zM20 27c-6 1-10-1-12-6 6-1 10 1 12 6zM20 29c5 1 9-1 11-6-6-1-9 1-11 6z', '#6f9148'); },
    'pomada-de-ervas': function () { return p('M8 17h24v14c0 3-2 4.500-4 4.500H12c-2 0-4-1.500-4-4.500z', '#8a9a5a') + r(6.5, 9, 27, 8.5, '#d8d3bf', 2) + r(8, 21, 24, 8, '#efe9d2') + p('M15 26c4 1 8-1 10-4-5-1-9 1-10 4z', '#6f9148', FINO); },
    adrenalina: function () { return g(-45, p('M2 20h7', '', ' stroke-width="1.600"') + p('M9 17.500h3v5H9z', '#8c9088') + r(12, 15, 16, 10, '#e9ede2', 1.5) + r(12, 15, 9, 10, '#d9861f', 1.5) + p('M28 20h7M35 15.500v9M15 15v3M18.500 15v3M22 15v3', '', ' stroke-width="1.900"')); },
    'municao-9mm': function () { return balas(LATAO, '#b0653a'); }, 'municao-38': function () { return balas(LATAO, '#8d9294', 1); }, 'municao-556': function () { return balas('#b98f3c', '#6f8a55', 1); }, 'municao-762': function () { return balas('#a8823a', '#9a4a30', 1); },
    'cartucho-12': function () { var s = '', i; for (i = 0; i < 2; i++) s += r(7 + i * 14.5, 6, 11.5, 21, '#b2402c', 1.5) + r(6.2 + i * 14.5, 25, 13, 9.5, LATAO, 1) + p('M' + (9.7 + i * 14.5) + ' 9v14', '', ' stroke="' + LUZ + '" stroke-width="2"') + p('M' + (7 + i * 14.5) + ' 10.500h11.500', '', FINO); return s; },
    virote: function () { return g(-45, p('M3 20h28', '', ' stroke-width="2.600"') + p('M30 15.500l8 4.500-8 4.500z', '#8d9599') + p('M3 20l3-5h6l-2 5 2 5H6z', '#b8573f')); },
    'combustivel-de-lanca': function () { return r(16, 3, 8, 5, '#8c9088', 1) + p('M9 15c0-5 5-7 11-7s11 2 11 7v18c0 2-1 3-3 3H12c-2 0-3-1-3-3z', '#a83f26') + p('M20 16c4 4 5 6 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 1 1 1 2 2 2 1-2 1-4 1-7z', '#ecc44c', FINO); },
    'granada-40': function () { return p('M11 18c0-8 4-12 9-13 5 1 9 5 9 13z', '#d9a441') + r(11, 18, 18, 9, '#5f6b45') + r(9.5, 27, 21, 8, LATAO, 1) + p('M14 20v5', '', ' stroke="' + LUZ + '" stroke-width="2"'); },
    madeira: function () { return g(-18, r(3, 9, 34, 9, '#b98a55', 1) + r(3, 21, 34, 9, '#a5743f', 1) + p('M8 12.500h12M24 14.500h9M7 25h9M20 26.500h13', '', FINO) + c(6.5, 15.5, 0.9, '#1b211c', SEM) + c(33.5, 12, 0.9, '#1b211c', SEM)); },
    lenha: function () { function t(x, y) { return p('M' + x + ' ' + (y - 5.5) + 'h17v11h-17z', '#7a5233') + c(x, y, 5.5, '#d3a972') + c(x, y, 2.4, '', FINO); } return t(13, 13) + t(9, 27) + t(20, 27); },
    sucata: function () { return p('M6 30l3-14 8 3 2-10 9 2 5 9-3 13-14 2z', '#8a5136') + p('M9 16l8 3-2 11-9 0z', '#a86a45') + p('M19 9l9 2-3 9-8-1z', '#7f8a8c') + c(27.5, 25.5, 3.4, '#59636a') + p('M11 24l3 1M21 13l3 1', '', FINO); },
    'chapa-de-metal': function () { return p('M5 14l20-8 10 17-20 9z', '#8b979b') + p('M5 14v3l10 18v-3zM15 32v3l20-9v-3z', '#566064') + p('M12 17l14-6M16 24l14-6', '', ' stroke="' + LUZ + '" stroke-width="2"') + c(9.5, 15, 0.9, '#1b211c', SEM) + c(30.500, 22, 0.9, '#1b211c', SEM); },
    tijolo: function () { return p('M4 17l8-6h24l-7 6z', '#c9714c') + p('M29 17l7-6v12l-7 7z', '#87402a') + r(4, 17, 25, 13, '#ad5638') + c(10.5, 23.5, 2.4, '#5e2a1a') + c(16.5, 23.5, 2.4, '#5e2a1a') + c(22.5, 23.5, 2.4, '#5e2a1a'); },
    cimento: function () { return p('M8 7c8 1.500 16 1.500 24 0-1 9-1 18 0 27-8 1.500-16 1.500-24 0 1-9 1-18 0-27z', '#b7b3a5') + r(12, 14, 16, 12, '#4e5a5a') + p('M15 23l5-6 5 6z', '#d8d3bf', FINO); },
    vidro: function () { return r(7, 5, 26, 30, '#a9ccd0', 1) + p('M12 21L23 9M14 28L29 12', '', ' stroke="rgba(255,255,255,.75)" stroke-width="2.600"'); },
    prego: function () { function t(a, x) { return '<g transform="translate(' + x + ' 0) rotate(' + a + ' 20 20)">' + p('M15 6h10v3h-3.200v20L20 34l-1.800-5V9H15z', '#98a2a4') + '</g>'; } return t(-24, -5) + t(20, 5); },
    parafuso: function () { return g(35, p('M13 5h14v6H13z', '#98a2a4') + p('M20 5v3', '') + p('M16.500 11h7v20l-3.500 5-3.500-5z', '#7f8a8c') + p('M16.500 15l7 2.500M16.500 20l7 2.500M16.500 25l7 2.500', '', FINO)); },
    pano: function () { return p('M6 12c8-4 14 2 28-3-1 8 1 14-1 22-9 3-17-1-27 2 1-8-1-14 0-21z', '#8e6f7a') + p('M6 17c8-3 15 2 27.500-2M6 26c8-3 16 1 27-2', '', ' stroke="#cdb3b4" stroke-width="2"'); },
    corda: function () { return c(20, 20, 13.5, '#b98f55') + c(20, 20, 6, '#1b211c') + c(20, 20, 9.7, '', FINO) + p('M9 13l5 2M8 20h5M10 28l4-4M20 6.500v5M20 28.500v5M31 13l-5 2M32 20h-5M30 28l-4-4', '', FINO) + p('M27 31c4 1 6 3 8 5', '', GROSSO + ' stroke="#b98f55"'); },
    'fita-adesiva': function () { return rolo('#8d979a'); }, 'fio-eletrico': function () { return rolo('#b8573f') + p('M6.500 19c3 4 8 6 13.500 6s10.500-2 13.500-6M6.500 23.500c3 4 8 6 13.500 6s10.500-2 13.500-6', '', FINO) + p('M33 27c2 3 0 6 3 8', '', ' stroke="#c9782f" stroke-width="2.800"'); },
    arame: function () { return c(20, 20, 13, '', ' stroke="#6f7a7c" stroke-width="7"') + c(20, 20, 16.2, '') + c(20, 20, 9.6, '') + c(20, 20, 13, '', FINO); },
    'arame-farpado': function () { return p('M3 14c6-5 11 5 17 0s11-5 17 0M3 27c6-5 11 5 17 0s11-5 17 0', '', ' stroke-width="2.200"') + p('M8 8l5 8M13 8l-5 8M25 8l5 8M30 8l-5 8M17 21l5 9M22 21l-5 9', '', ' stroke="#8a4b2c" stroke-width="2.200"'); },
    plastico: function () { return p('M8 15c4-2 5-6 5-9 3 2 11 2 14 0 0 3 1 7 5 9-1 7 0 13 1 19-8 2-18 2-26 0 1-6 2-12 1-19z', '#b9cdd0') + p('M13 18c-1 5-1 9-2 13M20 12c1 7 0 13 1 20M27 18c1 5 1 9 2 13', '', ' stroke="rgba(255,255,255,.7)" stroke-width="1.800"'); },
    cano: function () { return g(-40, r(2, 15, 32, 9.5, '#7f8a8c') + '<ellipse cx="34" cy="19.750" rx="3" ry="4.750" fill="#2c3335"/>' + r(5, 13.2, 5.5, 13, '#9aa5a7', 1) + p('M13 17.500h18', '', ' stroke="' + LUZ + '" stroke-width="2"')); },
    carvao: function () { return p('M6 26l4-9 8-2 4 6-2 10-9 2z', '#2b302e') + p('M19 20l5-10 9 3 2 11-7 8-8-2z', '#3b423f') + p('M10 17l5 5-1 9M24 10l2 8 9 5M26 18l-6 6', '', ' stroke="#78827d" stroke-width="1.200"'); },
    adubo: function () { return saco('#6f8a4a', p('M20 32v-9M20 24c-5 0-7-2-7-6 5 0 7 2 7 6zM20 22c4 0 6-2 6-5-4 0-6 1-6 5z', '#e9e6c8', FINO)); },
    polvora: function () { return p('M12 12h16l2 4v17c0 2-1 3-3 3H13c-2 0-3-1-3-3V16z', '#4a4f4b') + r(12, 5, 16, 7.5, '#8a5a2c', 1) + p('M20 17l6.500 11h-13z', '#e4b130') + p('M20 21v3.500M20 26.500v.1', '', ' stroke-width="2"'); },
    alcool: function () { return garrafa('#d6dfe6', '#a83f26', 0, r(10.5, 20, 19, 10, '#c9d8b8') + p('M13 25h14M15.500 22.500h9M15.500 27.500h9', '', FINO)); },
    oleo: function () { return p('M9 12h9l3-4h6v5l4 4v18H9z', '#d0902c') + r(19.5, 4, 8.5, 5, '#2f3533', 1) + p('M13 6.500h-4v5', '', '') + p('M20 18c3 4 4.500 5.500 4.500 8a4.500 4.500 0 0 1-9 0c0-2.500 1.500-4 4.500-8z', '#2b2f2a'); },
    gasolina: function () { return p('M7 12h7V8h12l7 7v20H7z', '#b2402c') + p('M14 12h10v-1h-7v-3', '#7d2a1b', FINO) + r(25.500, 6, 7, 5.500, '#2f3533', 1, ' transform="rotate(42 29 9)"') + p('M12 19l16 12M28 19L12 31', '', ' stroke-width="2.200"'); },
    mola: function () { return p('M11 6c12-2 18 1 18 3S11 11 11 14s18 1 18 4-18 1-18 4 18 1 18 4-18 1-18 4 8 4 18 3', '', ' stroke-width="3.600"') + p('M11 6c12-2 18 1 18 3S11 11 11 14s18 1 18 4-18 1-18 4 18 1 18 4-18 1-18 4 8 4 18 3', '', ' stroke="#a9b3b4" stroke-width="1.500"'); },
    engrenagem: function () { var s = '', i; for (i = 0; i < 8; i++) s += '<rect x="16.500" y="3.500" width="7" height="8" rx="1" fill="#8b979b" transform="rotate(' + i * 45 + ' 20 20)"/>'; return s + c(20, 20, 12, '#8b979b', SEM) + c(20, 20, 11, '#8b979b', FINO) + c(20, 20, 4.5, '#1b211c'); },
    circuito: function () { return r(6, 7, 28, 26, '#3f7a55', 1.5) + r(14, 14, 12, 11, '#2b302e', 1) + p('M10 11h4v3M26 11h5M31 28h-6v-3M9.500 29h7v-4M9.500 20H14M26 18h5', '', ' stroke="#d9c25a" stroke-width="1.600"'); },
    pilha: function () { return g(25, r(16.5, 3, 7, 4, '#8c9088', 1) + r(12.5, 6.5, 15, 29, '#2f3533', 2) + r(12.500, 6.5, 15, 10, '#d9861f', 2) + p('M20 9v5M17.500 11.500h5', '', ' stroke-width="1.700"') + p('M15.500 19v13', '', ' stroke="' + LUZ + '" stroke-width="2"')); },
    lampada: function () { return p('M20 4c7 0 11 5 11 10.500 0 6-5 7.500-5.500 13h-11C14 22 9 20.500 9 14.500 9 9 13 4 20 4z', '#f0e3a0') + p('M15 28h10v3l-2 4h-6l-2-4z', '#8c9088') + p('M16.500 27l-1.500-9 3 2 2-3 2 3 3-2-1.500 9', '', FINO); },
    bateria: function () { return r(8, 8, 6, 5, '#b2402c', 1) + r(26, 8, 6, 5, '#59636a', 1) + r(4.5, 12.5, 31, 22, '#2f3533', 2) + r(4.5, 12.5, 31, 7, '#8b979b', 2) + p('M9 26h6M12 23v6M25 26h6', '', ' stroke="#f0e9d4" stroke-width="2.400"'); },
    'motor-pequeno': function () { return r(7, 13, 22, 20, '#a83f26', 2) + p('M10 13V8h14v5', '#8c9088') + p('M11 18h14M11 22.500h14M11 27h14', '', ' stroke-width="2"') + c(31, 23, 5.5, '#59636a') + c(31, 23, 1.6, '#1b211c', SEM); },
    pneu: function () { return c(20, 20, 16, '#2f3533') + c(20, 20, 9, '#8b979b') + c(20, 20, 3, '#1b211c') + p('M20 4v4M20 32v4M4 20h4M32 20h4M8.700 8.700l3 3M28.300 28.300l3 3M31.300 8.700l-3 3M8.700 31.300l3-3', '', ' stroke="#5d6666" stroke-width="1.800"'); },
    'botijao-pequeno': function () { return p('M14 10V5h12v5', '', ' stroke-width="2.400"') + p('M7 19c0-6 5-9 13-9s13 3 13 9v9c0 5-5 7-13 7S7 33 7 28z', '#5d7fa3') + p('M7 23.500h26', '', FINO) + p('M12 17v11', '', ' stroke="' + LUZ + '" stroke-width="2.600"'); },
    despertador: function () { return p('M9 12a5 5 0 0 1 7-6M31 12a5 5 0 0 0-7-6M12 33l-3 3M28 33l3 3', '', ' stroke-width="3"') + c(20, 21, 13.5, '#b2402c') + c(20, 21, 9.5, '#f0e9d4') + p('M20 14.500V21l4.500 3', '', ' stroke-width="2.200"'); },
    'filtro-de-carvao': function () { return r(10, 9, 20, 25, '#e2dcc6', 2) + r(8, 5, 24, 6, '#5d8fa3', 1.5) + r(8, 31, 24, 5, '#5d8fa3', 1.5) + r(13, 14, 14, 14, '#2b302e') + p('M16 18h.1M21 17h.1M24 21h.1M17 23h.1M21 25h.1', '', ' stroke="#8b938d" stroke-width="2.200"'); },
    'silenciador-improvisado': function () { return g(-35, r(5, 13.5, 26, 13, '#3b423f', 2) + r(31, 17, 5, 6, '#8b979b', 1) + p('M11 13.500v13M17 13.500v13M23 13.500v13', '', ' stroke="#8b979b" stroke-width="1.400"')); },
    'kit-de-reparo-de-arma': function () { return caixa('#5f6b45', g(0, p('M11 28l9-9M20 19c-1-3 2-5 4-4l-2 2 2 2 2-2c1 2-1 5-4 4', '', ' stroke="#f0e9d4" stroke-width="2.200"'))); },
    martelo: function () { return g(40, p('M18 12h4.500v24H18z', '#b98a55') + p('M8 5h17l5 4-5 3.500H8z', '#7f8a8c')); },
    serrote: function () { return g(-28, p('M12 14l26 3v5l-2 1.500-2-1.500-2 1.500-2-1.500-2 1.500-2-1.500-2 1.500-2-1.500-2 1.500-2-1.500-2 1.500-2-1.500-2 2z', '#a9b3b4') + p('M2 15c0-3 3-4 6-4h6v15H8c-4 0-6-2-6-5z', '#a5743f') + r(5.5, 15.5, 5, 6, '#1b211c', 2)); },
    'chave-inglesa': function () { return g(45, p('M16.500 16h7v19c0 2-7 2-7 0z', '#98a2a4') + p('M12 4c-4 4-3 11 4.500 13h7C31 15 32 8 28 4l-1 7-4.500 2h-5L13 11z', '#98a2a4') + c(20, 32, 1.4, '#1b211c', SEM)); },
    alicate: function () { return p('M17 18c-7 5-9 10-9 17M23 18c7 5 9 10 9 17', '', ' stroke-width="6.500"') + p('M17 18c-7 5-9 10-9 17M23 18c7 5 9 10 9 17', '', ' stroke="#b2402c" stroke-width="3.400"') + p('M14 19c-2-6 0-12 5-15v12zM26 19c2-6 0-12-5-15v12z', '#98a2a4') + c(20, 18.5, 3.2, '#7f8a8c'); },
    mangueira: function () { return c(18, 21, 11.5, '', ' stroke-width="7.500"') + c(18, 21, 11.5, '', ' stroke="#5f8a45" stroke-width="4.500"') + p('M29 21c0-8 2-12 7-15', '', ' stroke-width="7.500"') + p('M29 21c0-8 2-12 6-14.500', '', ' stroke="#5f8a45" stroke-width="4.500"') + r(31, 3, 6, 5, LATAO, 1); },
    panela: function () { return p('M28 18l9-3', '', ' stroke-width="5"') + p('M4 16h26v11c0 5-4 7-13 7S4 32 4 27z', '#7f8a8c') + '<ellipse cx="17" cy="16" rx="13" ry="4" fill="#3b423f"/>' + p('M8 21v7', '', ' stroke="' + LUZ + '" stroke-width="2.400"'); },
    isqueiro: function () { return p('M20 3c3 3 4 5 4 7a4 4 0 0 1-8 0c0-2 2-4 4-7z', '#ecb23c') + r(13, 14, 14, 5, '#98a2a4', 1) + r(12, 19, 16, 17, '#b8573f', 1.5) + p('M15.500 22v10', '', ' stroke="' + LUZ + '" stroke-width="2.200"'); },
    lanterna: function () { return g(-35, r(3, 15.5, 22, 9, '#3b423f', 2) + p('M25 15.500l7-4v17l-7-4z', '#59636a') + p('M32 11.500c4 3 4 14 0 17z', '#f3e39a') + r(11, 13.5, 5, 3, '#d9861f', 1)); },
    'radio-de-pilha': function () { return p('M10 12L27 3', '', ' stroke-width="1.900"') + r(4.5, 12, 31, 22, '#a5743f', 2.5) + c(13.5, 23, 6, '#3b2a1a') + p('M10 21h7M10 25h7', '', ' stroke="#8d7550" stroke-width="1.200"') + r(22, 16, 10.5, 6, '#e6d9b5', 0.5) + p('M28 16v6', '', ' stroke="#b2402c" stroke-width="1.700"') + c(25, 28, 2.4, '#d8d3bf', FINO) + c(31, 28, 1.8, '#d8d3bf', FINO); },
    gazua: function () { return p('M8 34L28 8c2-3 6 0 4 3l-3 2M17 36L33 18l1 4', '', ' stroke-width="4"') + p('M8 34L28 8c2-3 6 0 4 3l-3 2M17 36L33 18l1 4', '', ' stroke="#a9b3b4" stroke-width="1.700"'); },
    'kit-de-reparo-de-veiculo': function () { return p('M14 13V8h12v5', '', ' stroke-width="2.600"') + r(4.5, 13, 31, 21, '#d0902c', 2) + r(4.5, 13, 31, 6.5, '#b57718', 2) + r(17, 17, 6, 5, '#d8d3bf', 0.5) + p('M12 29l6-5M28 29l-4-4', '', ' stroke-width="2"'); },
    binoculo: function () { return p('M6 14c0-6 4-8 9-7v6h10V7c5-1 9 1 9 7l3 12H3z', '#4e5a48') + c(10.5, 27, 7.2, '#2f3533') + c(29.5, 27, 7.2, '#2f3533') + c(10.5, 27, 4, '#8fb4bd', FINO) + c(29.5, 27, 4, '#8fb4bd', FINO); },
    'chave-da-igreja': function () { return chave('#7f8a8c', 1); }, 'chave-da-ponte': function () { return chave('#a86a45', 1); }, 'chave-do-sedan': function () { return chave('#a9b3b4') + c(9, 31, 3, '#4e7d92'); }, 'chave-da-picape': function () { return chave(LATAO) + c(9, 31, 3, '#b2402c'); }, 'chave-do-paiol': function () { return chave('#59636a', 1); },
    'chaveiro-da-usina': function () { return c(20, 11, 7, '', ' stroke-width="2.600"') + p('M14 17l-5 17h4l4-16zM20 18v18h4V18zM26 17l5 16h4l-6-17z', LATAO); },
    'cracha-cmc': function () { return cartao('#e4b130', 1); }, 'cartao-da-quarentena': function () { return cartao('#a83f26'); },
    macarico: function () { return p('M8 30l14-14', '', ' stroke-width="6"') + p('M8 30l14-14', '', ' stroke="#b98a55" stroke-width="3"') + p('M22 16l5-1 4-6', '', ' stroke-width="3.400"') + p('M31 9c1-4 4-5 6-6 0 4-1 7-6 6z', '#5aa3c4') + p('M8 30c-3 1-4 3-4 6', '', ' stroke="#b2402c" stroke-width="2.600"'); },
    'cilindro-de-gas': function () { return r(16, 3, 8, 5, LATAO, 1) + p('M11 14c0-4 4-6 9-6s9 2 9 6v21H11z', '#4e7d92') + p('M11 18h18M11 30h18', '', FINO) + p('M15 15v16', '', ' stroke="' + LUZ + '" stroke-width="2.400"'); },
    'carga-de-demolicao': function () { var s = '', i; for (i = 0; i < 3; i++) s += r(6 + i * 9.5, 9, 9, 25, '#a83f26', 1.5); return s + r(4.5, 17, 31, 8, '#2f3533', 1) + r(15, 18.5, 10, 5, '#8fc06a') + p('M20 9V4h8', '', ' stroke-width="1.900"'); },
    detonador: function () { return r(8, 15, 24, 20, '#4a4f4b', 2) + p('M20 15V8', '', ' stroke-width="3"') + r(11, 4, 18, 5.500, '#b2402c', 2) + p('M12 20h16', '', ' stroke="#e4b130" stroke-width="2.600"') + c(20, 28, 3, '#1b211c'); },
    'mochila-escolar': function () { return mochila('#4e7d92', '#3d6476', c(20, 15.5, 1.8, '#e4b130', FINO)); }, 'mochila-de-trilha': function () { return mochila('#c46a2c', '#95501f') + r(9, 3.5, 22, 5.5, '#5f6b45', 2.5); }, 'mochila-militar': function () { return mochila('#5f6b45', '#4a5437') + p('M12 14h.1M27 13h.1M17 12h3M23 16h3', '', ' stroke="#3a432b" stroke-width="3"'); },
    'capa-de-chuva': function () { return p('M14 6c1-3 11-3 12 0l9 7-4 7-3-2v18H12V18l-3 2-4-7z', '#e0b23a') + p('M14 6c1 5 11 5 12 0M20 10v26', '') + p('M22.500 18h.1M22.500 25h.1', '', ' stroke-width="2.600"'); },
    'colete-acolchoado': function () { return colete('#8a5136'); }, 'colete-balistico': function () { return colete('#4a5547', '#39423a'); },
    'capacete-de-obra': function () { return p('M6 26c0-10 6-16 14-16s14 6 14 16z', '#e4b130') + p('M3 26h34c0 3-2 4-5 4H8c-3 0-5-1-5-4z', '#c99522') + p('M16 11c0-3 8-3 8 0v13h-8z', '#efc452'); },
    'botas-de-borracha': function () { return p('M8 5h10v18l6 4c3 1 4 3 4 6H8z', '#3f6b4c') + p('M8 33h20v3H8z', '#2b302e') + p('M8 9h10', '', ' stroke="#e4b130" stroke-width="2.600"') + p('M24 8h8v16l3 3v6h-5', '', '') + p('M22 8h10v17c3 1 4 3 4 5h-9c-2-3-5-4-5-6z', '#35593f') + p('M22 12h10', '', ' stroke="#e4b130" stroke-width="2.600"'); },
  };
  // Armas: de lado, cano para a direita, num quadro de 64 × 32.
  var ARMAS = {
    pistola: function () { return arma(p('M10 8h44v9H34l-2 3h-6l-3 10H12l3-12-5-2z', PRETO) + p('M10 8h44v5H10z', ACO) + p('M27 17h6v3h-7z', '#1b211c') + p('M16 19l5 1-2 8h-5z', CABO, FINO)); },
    revolver: function () { return arma(p('M26 8h32v6H40v5H27l-3 4-2 7H10l3-11 5-5z', ACO) + r(27, 7, 12, 11, ACO2, 2) + p('M31 7v11M35 7v11', '', FINO) + p('M13 17l8 3-3 10h-9z', CABO)); },
    submetralhadora: function () { return arma(p('M4 10h8v-2h34v3h12v4H46v3H12l-2 3H4z', PRETO) + r(26, 18, 6, 12, ACO, 0.5) + p('M16 18h7l-3 10h-6z', CABO) + p('M14 11h28', '', ' stroke="' + ACO2 + '" stroke-width="2"')); },
    escopeta: function () { return arma(p('M22 9h40v3H22zM30 13h28v3H30z', ACO) + p('M20 8h12v9H22l-4 3L3 25v-9z', CABO) + r(38, 12, 14, 6, '#a5743f', 1) + p('M22 17h7l-2 4h-5z', '', '')); },
    'arma-de-cano': function () { return arma(r(20, 9, 40, 5, '#7f8a8c', 1) + p('M4 14l18-5h12v7H22L8 24z', CABO) + p('M26 7v10M31 7v10', '', ' stroke="#d8d3bf" stroke-width="3"') + p('M24 17v4h4', '', '')); },
    'rifle-de-caca': function () { return arma(p('M26 12h37v3H26z', ACO) + p('M3 15l19-4h24v5H28l-5 3L4 26z', CABO) + r(22, 4, 20, 5, PRETO, 2) + p('M27 9v3M37 9v3', '', ' stroke-width="2.400"') + p('M25 17v4h5', '', '')); },
    fuzil: function () { return arma(p('M46 11h16v3H46z', ACO) + p('M2 11l14-1h30v7H32l-5 1H16L3 21z', PRETO) + p('M32 17l3 12h-7l-2-11z', ACO) + p('M20 18h6l-3 9h-5z', CABO) + p('M22 10V6h8v4', '', ' stroke-width="2.200"') + r(38, 9.5, 11, 7, '#4e5a48', 1)); },
    besta: function () { return arma(p('M4 14h46v5H20l-3 6H8l3-6H4z', CABO) + p('M46 3c10 4 10 22 0 26', '', ' stroke-width="4"') + p('M46 3L30 16l16 13', '', FINO) + p('M22 13h34', '', ' stroke="#d9861f" stroke-width="2.200"')); },
    'lanca-chamas': function () { return arma(r(3, 6, 14, 20, '#a83f26', 4) + p('M20 11h26v6H26l-2 8h-6l2-8z', PRETO) + r(44, 12, 8, 4, ACO2) + p('M52 14c4-6 8-5 11-8-1 6 0 9-2 11-3 2-7 1-9-3z', '#ecb23c')); },
    'lanca-granadas': function () { return arma(r(26, 7, 34, 10, '#5f6b45', 2) + p('M3 12l20-2h14v8H26l-4 8h-6l2-8L4 22z', PRETO) + c(33, 18, 6, ACO)); },
    'pe-de-cabra': function () { return arma('<g transform="rotate(-12 32 16)">' + p('M6 19h44c5 0 6-4 5-8l5-2c3 7-1 15-9 15H6l-3-2z', '#a83f26') + p('M8 20.500h40', '', ' stroke="' + LUZ + '" stroke-width="1.500"') + '</g>'); },
    bastao: function () { return arma('<g transform="rotate(-14 32 16)">' + p('M4 14h4v1l24-3c12-2 26-3 28 4s-16 6-28 4L8 17.500v1H4z', '#b98a55') + p('M10 15v2.500M14 14.500v3.500M18 14v4.500', '', FINO) + '</g>'); },
    facao: function () { return arma('<g transform="rotate(-10 32 16)">' + p('M20 11h34c5 0 7 4 6 8-10 2-26 2-40 1z', '#a9b3b4') + p('M4 12h14v8H6c-2 0-3-6-2-8z', CABO) + r(17.500, 9.5, 3.5, 13, PRETO, 1) + p('M23 17.500h32', '', ' stroke="rgba(255,255,255,.6)" stroke-width="1.500"') + '</g>'); },
    machado: function () { return arma('<g transform="rotate(-10 32 16)">' + p('M3 15h50v5H3z', CABO) + p('M44 12c-2-6 0-9 2-10 4 3 10 3 14 1 2 8 2 16 0 24-5-4-10-5-14-5z', ACO2) + p('M59 5c1.500 7 1.500 14 0 20', '', ' stroke="rgba(255,255,255,.6)" stroke-width="1.800"') + '</g>'); },
    maos: function () { return p('M20 12h6V6h4v7h2V4h4v9h2V6h4v8h2V9h4v13c0 5-5 8-12 8-6 0-9-3-12-7l-6-8 3-2z', '#c08a62'); },
  };
  // Onde se fabrica: a fogueira, a mesa de madeira com morsa e a mesa de aço com a engrenagem.
  D.fogueira = function () { return p('M5 30l27 5M35 30L8 35', '', ' stroke-width="6.500"') + p('M5 30l27 5M35 30L8 35', '', ' stroke="#8a5c34" stroke-width="3.400"') + p('M20 3c1 6 9 9 9 18 0 6-4 9.500-9 9.500S11 27 11 21c0-4 2-6 3.500-8.500 1 1.500 1.500 2.500 2.500 3C18.500 12 18 7 20 3z', '#d9661f') + p('M20.500 15c0 4 4 5 4 9.500 0 3-2 4.500-4.500 4.500s-4.500-1.500-4.500-4.500c0-2 1-3 2-4 .5 1 1 1.500 1.500 1.500 1-2 .5-4.500 1.500-7z', '#f0c44c', FINO); };
  D.bancada = function () { return p('M7 21h5v15H7zM28 21h5v15h-5z', '#8a5c34') + p('M12 29h16', '', ' stroke-width="2.600"') + r(3, 16, 34, 6, '#b98a55', 1) + p('M7 19h10M21 19.500h12', '', FINO) + p('M8 16v-4h4V8h5v8zM19 16V8h4v8z', '#7f8a8c') + p('M23 11.500h8M31 8.500v6', '', ' stroke-width="2.200"'); };
  D['bancada-mecanica'] = function () { var s = '', i; for (i = 0; i < 8; i++) s += '<rect x="12" y="1.500" width="4" height="5" rx=".6" fill="#d0902c" stroke-width="1.300" transform="rotate(' + i * 45 + ' 14 9)"/>'; return s + c(14, 9, 5.6, '#d0902c') + c(14, 9, 2, '#1b211c', SEM) + p('M27 16V6h4V3h4v13z', '#a83f26') + p('M5 22h6v14H5zM29 22h6v14h-6z', '#59636a') + r(11, 24, 18, 8, '#7c888d') + p('M17 28h6', '', ' stroke-width="2"') + r(2.5, 16, 35, 6, '#98a2a4', 1); };
  D['garrafa-incendiaria'] = function () { return garrafa('#d0902c', '#e2dcc6', 0) + p('M20 3c3-3 1-4 4-6', '#ecb23c'); };
  D.granada = function () { return p('M16 9h8v4h-8z', '#8c9088') + p('M24 9c5 0 7 4 7 9', '', ' stroke-width="2.400"') + p('M9 23c0-6 5-10 11-10s11 4 11 10-5 13-11 13S9 29 9 23z', '#5f6b45') + p('M9.500 21h21M10 28h20M16 14c-1 7-1 15 0 21M24 14c1 7 1 15 0 21', '', FINO); };
  D['isca-sonora'] = function () { return D.despertador() + p('M3 12c-2 5-2 13 0 18M37 12c2 5 2 13 0 18', '', ' stroke="#d9861f" stroke-width="2.400"'); };

  var pronto = false;
  /** Põe os símbolos na página (uma vez, ao carregar). */
  function montar() {
    if (pronto) return;
    pronto = true;
    var h = '', k, FIM = '</symbol>', TINTA = ' stroke="#1b211c" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round">';
    for (k in D) h += '<symbol id="it-' + k + '" viewBox="0 0 40 40"><g' + TINTA + D[k]() + '</g>' + FIM;
    for (k in ARMAS) h += '<symbol id="it-' + k + '" viewBox="0 0 64 32"><g' + TINTA + ARMAS[k]() + '</g>' + FIM;
    h += '<symbol id="it-desconhecido" viewBox="0 0 40 40"><g' + TINTA + caixa('#b7a57a') + '</g>' + FIM;
    var s = document.createElement('div');
    s.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + h + '</defs></svg>';
    document.body.insertBefore(s.firstChild, document.body.firstChild);
  }
  function nome(id) { return D[id] || ARMAS[id] ? id : 'desconhecido'; }
  return {
    montar: montar, lista: function () { return Object.keys(D).concat(Object.keys(ARMAS)); },
    /** <svg> do item, para pôr na página. */
    html: function (id) { return '<svg class="it" aria-hidden="true"><use href="#it-' + nome(id) + '"/></svg>'; }, ref: function (id) { return '#it-' + nome(id); },
  };
})();

var Mochila = (function () {
  var COLUNAS = 6, CELAS = 36, ARRASTAR = 12;              // 30 pilhas na mochila + 4 atalhos + folga para a roupa
  var ABAS = [null, { comida: 1, agua: 1 }, { remedio: 1 }, { arma: 1, municao: 1 }, { material: 1, peca: 1, ferramenta: 1, chave: 1, roupa: 1 }];
  var BARRAS = ['vida', 'fome', 'sede', 'folego'], ICONE_ESTADO = { sangramento: 'ferida', enjoo: 'enjoo', fratura: 'perna', peso: 'mochila', fome: 'fome', sede: 'sede' };
  var FAB = 5, ABA_ICONE = ['agua-limpa', 'atadura', 'madeira', 'martelo', 'besta', 'municao-9mm'];   // a aba Fabricar e o desenho de cada categoria
  var SEGURA = 380, RITMO = [620, 460, 340, 260];          // ms: segurar no baú abre o "quantos"; a 1ª, 2ª, … vez de quem segura Fabricar
  var VOLTA = 125.7;                                       // comprimento do anel (raio 20)
  var ROT = {
    'pt-BR': {
      fabricar: 'Fabricar', abas: ['Comida', 'Remédio', 'Material', 'Equipamento', 'Armas', 'Munição'], inteiro: ['Água e comida', 'Remédio', 'Material', 'Equipamento', 'Arma', 'Munição'],
      soDa: 'Só o que dá para fazer', nada: 'Nada daqui dá para fazer agora', nadaTexto: 'Desmarque o filtro para ver o que falta em cada receita.',
      obra: 'Modo construção', obraTexto: 'Parede, porta, telhado, baú', obraMartelo: 'Precisa de martelo na mochila',
      da: 'Dá para fazer', falta: 'Falta', faltaN: 'falta {n}', rende: 'Rende {n}', tenho: 'você tem {n}', leva: 'Leva {n} min', sao: 'agora: {n}',
      postos: { maos: 'Mãos', fogueira: 'Fogueira', bancada: 'Bancada', 'bancada-mecanica': 'Bancada mecânica' }, perto: 'aqui perto', longe: 'longe daqui', acesa: 'acesa, aqui perto', apagada: 'nenhuma acesa aqui', qualquer: 'em qualquer lugar', gerador: 'com gerador: metade do tempo',
      temF: 'não se gasta', faltaF: 'falta', pede: 'Pede {n}', com: 'Com {n}', feito: 'Feito: {n}', segure: 'Segure para fazer mais', baus: 'Os baús do terreno entram na conta',
      motivos: { perigo: 'Tem Afogado atrás de você', bancada: 'Precisa de {n} por perto', ferramenta: 'Falta a ferramenta: {n}', vestido: 'Está no seu corpo: tire para usar', itens: 'Falta {n}', 'ja-tem': 'Só se leva uma arma de cada', peso: 'Não cabe: peso demais', espaco: 'Não cabe: mochila cheia', desconhecida: 'Ainda não' },
      diario: 'Diário', mochila: 'Mochila', bau: 'Baú', materiais: 'Guardar materiais', quantos: 'Escolher quantos', bauVazio: 'Vazio. Toque numa coisa da mochila para guardar aqui.', mochilaVazia: 'Não sobrou nada na mochila.', dica: 'Toque passa a pilha. Segure para escolher quantos.', dicaQ: 'Toque no que quer dividir',
      cheio: 'Aqui não cabe mais', semMaterial: 'Nenhum material na mochila', fixo: 'Isso fica com você', paraBau: 'Guardado: {n}', paraMochila: 'Na mochila: {n}', guarda: 'Guardar {n}', pega: 'Pegar {n}', de: 'de {n}', metade: 'Metade', tudo: 'Tudo', menos: 'Menos', mais: 'Mais',
    },
    en: {
      fabricar: 'Craft', abas: ['Food', 'Medicine', 'Material', 'Gear', 'Weapons', 'Ammo'], inteiro: ['Water and food', 'Medicine', 'Material', 'Gear', 'Weapon', 'Ammo'],
      soDa: 'Only what I can make', nada: 'Nothing here can be made right now', nadaTexto: 'Untick the filter to see what each recipe is missing.',
      obra: 'Build mode', obraTexto: 'Walls, doors, roof, chest', obraMartelo: 'Needs a hammer in the backpack',
      da: 'Ready to make', falta: 'Missing', faltaN: '{n} short', rende: 'Makes {n}', tenho: 'you have {n}', leva: 'Takes {n} min', sao: 'it is {n}',
      postos: { maos: 'Bare hands', fogueira: 'Campfire', bancada: 'Workbench', 'bancada-mecanica': 'Machine bench' }, perto: 'right here', longe: 'not nearby', acesa: 'lit, right here', apagada: 'none lit here', qualquer: 'anywhere', gerador: 'generator on: half the time',
      temF: 'not used up', faltaF: 'missing', pede: 'Needs {n}', com: 'With {n}', feito: 'Made: {n}', segure: 'Hold to keep making', baus: 'Chests on this lot count too',
      motivos: { perigo: 'A Drowned is after you', bancada: 'Needs nearby: {n}', ferramenta: 'Missing tool: {n}', vestido: 'You are wearing it: take it off first', itens: 'Missing {n}', 'ja-tem': 'You can carry one of each weapon', peso: 'No room: too heavy', espaco: 'No room: backpack full', desconhecida: 'Not yet' },
      diario: 'Journal', mochila: 'Backpack', bau: 'Chest', materiais: 'Store materials', quantos: 'Choose how many', bauVazio: 'Empty. Tap something in the backpack to store it here.', mochilaVazia: 'Nothing left in the backpack.', dica: 'Tap moves the stack. Hold to choose how many.', dicaQ: 'Tap what you want to split',
      cheio: 'No more room here', semMaterial: 'No materials in the backpack', fixo: 'That stays with you', paraBau: 'Stored: {n}', paraMochila: 'In the backpack: {n}', guarda: 'Store {n}', pega: 'Take {n}', de: 'of {n}', metade: 'Half', tudo: 'All', menos: 'Less', mais: 'More',
    },
    es: {
      fabricar: 'Fabricar', abas: ['Comida', 'Remedio', 'Material', 'Equipo', 'Armas', 'Munición'], inteiro: ['Agua y comida', 'Remedio', 'Material', 'Equipo', 'Arma', 'Munición'],
      soDa: 'Solo lo que puedo hacer', nada: 'Nada de aquí se puede hacer ahora', nadaTexto: 'Desmarca el filtro para ver qué falta en cada receta.',
      obra: 'Modo construcción', obraTexto: 'Pared, puerta, techo, baúl', obraMartelo: 'Necesita un martillo en la mochila',
      da: 'Se puede hacer', falta: 'Falta', faltaN: 'falta {n}', rende: 'Rinde {n}', tenho: 'tienes {n}', leva: 'Tarda {n} min', sao: 'son las {n}',
      postos: { maos: 'Manos', fogueira: 'Fogata', bancada: 'Banco', 'bancada-mecanica': 'Banco mecánico' }, perto: 'aquí cerca', longe: 'lejos de aquí', acesa: 'encendida, aquí cerca', apagada: 'ninguna encendida', qualquer: 'en cualquier lugar', gerador: 'con generador: mitad del tiempo',
      temF: 'no se gasta', faltaF: 'falta', pede: 'Pide {n}', com: 'Con {n}', feito: 'Hecho: {n}', segure: 'Mantén pulsado para hacer más', baus: 'Los baúles del terreno también cuentan',
      motivos: { perigo: 'Un Ahogado te persigue', bancada: 'Necesita cerca: {n}', ferramenta: 'Falta la herramienta: {n}', vestido: 'Lo llevas puesto: quítatelo primero', itens: 'Falta {n}', 'ja-tem': 'Solo se lleva un arma de cada', peso: 'No cabe: demasiado peso', espaco: 'No cabe: mochila llena', desconhecida: 'Todavía no' },
      diario: 'Diario', mochila: 'Mochila', bau: 'Baúl', materiais: 'Guardar materiales', quantos: 'Elegir cuántos', bauVazio: 'Vacío. Toca algo de la mochila para guardarlo aquí.', mochilaVazia: 'No quedó nada en la mochila.', dica: 'Tocar pasa la pila. Mantén para elegir cuántos.', dicaQ: 'Toca lo que quieres dividir',
      cheio: 'Aquí no cabe más', semMaterial: 'Ningún material en la mochila', fixo: 'Eso se queda contigo', paraBau: 'Guardado: {n}', paraMochila: 'En la mochila: {n}', guarda: 'Guardar {n}', pega: 'Tomar {n}', de: 'de {n}', metade: 'Mitad', tudo: 'Todo', menos: 'Menos', mais: 'Más',
    },
  };
  // `12k` = 12 px na tela de 411 de altura, crescendo com ela (a casca chama isso de calc(12px*var(--k))).
  // Com história, o Diário divide o canto com o Fechar.
  var CSS = ('#mochila .m-diario{display:none}#mochila .m-folha.com-diario .m-diario{grid-column:3;grid-row:1;justify-self:start;display:flex;align-items:center;justify-content:center;width:calc(44% - 3px);height:44k;min-height:44px;border:2px solid var(--tinta);border-radius:4px;font-size:max(13px,17k)}#mochila .com-diario .m-fechar{grid-column:3;grid-row:1;width:calc(56% - 3px);gap:3px}#mochila .com-diario .m-fechar .ic{font-size:17k}'
    + '#mochila.mochila .m-folha.fabricar>.m-grade,.m-folha.fabricar>.m-detalhe,.m-folha.fabricar>.m-lado,.m-fab{display:none}#mochila.mochila .m-folha.fabricar>.m-fab{display:grid}'
    + '.m-abas button.fab{flex:1.62;margin-left:4k;display:flex;align-items:center;justify-content:center;gap:5k}.m-abas .fab .it{width:26k;height:26k}'
    // fabricar: categorias, lista, detalhe
    + '.m-fab{grid-column:1/4;min-height:0;grid-template-columns:max(84px,86k) minmax(0,1fr) minmax(0,1.26fr);grid-template-rows:minmax(0,1fr);gap:0 12k}'
    + '.f-cats{display:flex;flex-direction:column;gap:4k;min-height:0}'
    + '#mochila .f-cats button{position:relative;flex:1;min-height:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-size:max(12px,12k);line-height:1.05;border-radius:3px;background:rgba(255,250,232,.34);box-shadow:inset 0 0 0 1px rgba(27,33,28,.28);color:#4d4a35}'
    + '.f-cats .it{width:46k;height:27k}#mochila .f-cats .atual{background:var(--tinta);color:var(--papel);box-shadow:0 0 0 2px var(--placa)}.f-cats .atual .it{filter:drop-shadow(0 0 .8px #efe6cc) drop-shadow(0 0 .8px #efe6cc)}'
    + '.f-cats b{position:absolute;right:2px;top:2px;min-width:1.45em;padding:0 3px;text-align:center;font-size:max(12px,12k);line-height:1.3;background:var(--placa);color:var(--tinta);border-radius:2px}.f-cats b:empty{display:none}'
    + '.f-meio{display:flex;flex-direction:column;min-height:0;min-width:0}'
    + '#mochila .f-filtro{flex:none;display:flex;align-items:center;gap:9k;height:44px;font-size:max(12px,15k);text-align:left;padding:0 4px 0 2px}'
    + '.f-filtro s{flex:none;width:24k;height:24k;border:2.5px solid currentColor;border-radius:3px;position:relative}.f-filtro.liga s::after{content:"";position:absolute;left:28%;top:2%;width:30%;height:64%;border:solid var(--alerta);border-width:0 4px 4px 0;transform:rotate(40deg)}'
    + '.f-lista,.b-grade{touch-action:pan-y;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;scroll-padding:3px 0 16px}.f-lista::-webkit-scrollbar,.b-grade::-webkit-scrollbar{display:none}#mochila .f-lista button,#mochila .b-grade button{touch-action:pan-y}'
    + '.f-lista{flex:1;min-height:0;display:flex;flex-direction:column;gap:4k;padding:2px 2px 12k;-webkit-mask-image:linear-gradient(#000 calc(100% - 20px),transparent);mask-image:linear-gradient(#000 calc(100% - 20px),transparent)}'
    + '#mochila .f-linha{position:relative;flex:none;min-height:54k;display:grid;grid-template-columns:48k minmax(0,1fr) auto;gap:0 9k;align-items:center;padding:3k 8k 3k 6k;text-align:left;background:rgba(255,250,232,.42);box-shadow:inset 0 0 0 1px rgba(27,33,28,.32);border-radius:2px}'
    + '.f-linha .it{width:100%;height:40k}.f-linha span{display:block;font-size:16k;line-height:1.08;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.f-linha small{display:block;margin-top:2px;font-size:max(12px,12.5k);line-height:1.15;font-weight:700;color:var(--alerta);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.f-linha.pode small{color:#2f5a3c}.f-linha b{min-width:1.7em;padding:2px 5px;background:var(--tinta);color:var(--papel);font-size:max(12px,15k);line-height:1.2;text-align:center}#mochila .f-linha.nao{background:rgba(255,250,232,.16);box-shadow:inset 0 0 0 1px rgba(27,33,28,.2)}.f-linha.nao .it,.f-linha.nao span{opacity:.62}'
    + '#mochila .f-linha.sel{background:#fffaea;box-shadow:inset 0 0 0 3px var(--tinta),0 0 0 2px var(--placa)}.f-linha.sel .it,.f-linha.sel span{opacity:1}'
    + '#mochila .f-obra{background:var(--tinta);color:var(--papel);box-shadow:none;overflow:hidden}.f-obra::after{content:"";position:absolute;right:0;top:0;bottom:0;width:30k;background:repeating-linear-gradient(-55deg,var(--tinta) 0 9px,var(--placa) 9px 18px)}.f-obra .it{filter:drop-shadow(0 0 .8px #efe6cc) drop-shadow(0 0 .8px #efe6cc)}#mochila .f-obra small{color:var(--placa)}#mochila .f-obra.apagado{opacity:.62}#mochila .f-obra.apagado small{color:#f0b7a6}.f-obra.apagado::after{filter:grayscale(1)}'
    + '.f-nada{margin:auto 0;padding:0 10k}#mochila .f-nada p{margin-top:6k;font:500 max(12px,14k)/1.35 system-ui,Roboto,sans-serif}'
    + '.f-det{display:flex;flex-direction:column;min-height:0;min-width:0;border-left:1px dotted rgba(27,33,28,.5);padding:2px 0 0 13k}.f-det .m-ficha{align-items:flex-start}.f-det .m-efeitos{margin-top:5k;flex-wrap:nowrap;overflow:hidden}.f-det .m-efeitos li{white-space:nowrap}.f-det .m-foto{position:relative}'
    + '.f-usa{display:grid;gap:5k;margin-top:10k}.f-ing{position:relative;min-width:0;display:flex;flex-direction:column;align-items:center;padding:6k 2px 4k;background:rgba(255,250,232,.5);box-shadow:inset 0 0 0 1px rgba(27,33,28,.32);border-radius:2px;text-align:center}'
    + '.f-ing .it{width:38k;height:34k}.f-ing b{margin-top:2px;font-size:16k;line-height:1.15;font-variant-numeric:tabular-nums}.f-ing b s{text-decoration:none;opacity:.6;font-weight:700}.f-ing span{font-size:max(12px,12k);line-height:1.05;min-height:2.1em;display:flex;align-items:center}'
    + '.f-ing.nao{background:rgba(168,63,38,.1);box-shadow:inset 0 0 0 2px var(--alerta)}.f-ing.nao b{color:var(--alerta)}.f-ing em{position:absolute;right:0;top:0;padding:1px 5px;background:var(--alerta);color:#fff;font-style:normal;font-size:max(12px,12k);line-height:1.25;border-radius:0 2px 0 2px}'
    + '.f-usa.falta .f-ing{padding-top:max(19px,19k)}.f-usa.falta .it{height:28k}.f-ing em{left:0;text-align:center;border-radius:2px 2px 0 0!important}'
    + '.f-pede{display:flex;gap:12k;margin-top:9k;min-height:36k}.f-pede div{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:6k;font-size:max(12px,13k);line-height:1.1}.f-pede .it{flex:none;width:32k;height:32k}.f-pede .ic{flex:none;font-size:24k}'
    + '.f-pede small{display:block;font-size:max(12px,12k);line-height:1.1;font-weight:600;color:#4d4a35}.f-pede .ok small{color:#2f5a3c}.f-pede .nao{color:var(--alerta)}.f-pede .nao small{color:inherit}.f-pede .nao .it{opacity:.6}'
    + '.f-corpo{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column}.f-corpo>*{flex:none}#mochila .f-fala{margin-top:10k;font:italic 500 max(12px,13k)/1.3 system-ui,Roboto,sans-serif;color:#4d4a35}#mochila .m-nota.bem{color:#2f5a3c}.m-abas .fab i{margin-left:0;top:-.35em}#mochila .f-det .m-nota{margin-top:0}'
    + '.f-pe{display:grid;grid-template-columns:minmax(0,1fr) 196k;gap:16k;align-items:center}.f-pe .m-peso{margin:0}'
    + '#mochila .f-fazer{position:relative;height:56k;min-height:46px;border:3px solid var(--tinta);border-radius:6px;background:var(--placa);font-size:20k;display:flex;align-items:center;justify-content:center;gap:9k}#mochila .f-fazer.apagado{background:none;opacity:.45}#mochila .f-fazer.apertado{background:var(--tinta)!important}'
    + '.f-anel{position:relative;width:38k;height:38k;flex:none}.f-anel .roda{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg);fill:none;stroke-width:5}.f-anel circle{stroke:rgba(27,33,28,.22)}.f-anel circle+circle{stroke:var(--placa);stroke-dasharray:125.7;stroke-dashoffset:125.7}.f-fazer.apertado .f-anel circle{stroke:rgba(240,233,212,.25)}.f-fazer.apertado .f-anel circle+circle{stroke:var(--placa)}.f-anel .it{position:absolute;left:21%;top:21%;width:58%;height:58%}'
    + '.f-mais{position:absolute;left:50%;top:-6px;transform:translateX(-50%);padding:1px 7px;background:#2f5a3c;color:#fff;font-size:17k;line-height:1.2;border-radius:3px;opacity:0;pointer-events:none}.f-mais.a{animation:f-sobe-a .9s ease-out}.f-mais.b{animation:f-sobe-b .9s ease-out}@keyframes f-sobe-a{0%{opacity:0;top:24px}25%,60%{opacity:1}100%{opacity:0;top:-14px}}@keyframes f-sobe-b{0%{opacity:0;top:24px}25%,60%{opacity:1}100%{opacity:0;top:-14px}}'
    // baú: dois lados
    + '.m-bau{position:absolute;inset:0;display:none;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;gap:8k 27k;padding:15k calc(12k + env(safe-area-inset-right)) 10k calc(12k + env(safe-area-inset-left));background-color:var(--papel);background-image:var(--fibra),radial-gradient(ellipse 260px 170px at 97% 98%,rgba(92,70,30,.32),transparent 72%),radial-gradient(ellipse 360px 110px at 6% 103%,rgba(60,80,62,.4),transparent 74%),linear-gradient(rgba(255,250,230,.25),rgba(120,98,54,.16))}'
    + '.m-bau::before{content:"";position:absolute;left:0;right:0;top:0;height:8px;background:repeating-linear-gradient(-55deg,var(--tinta) 0 13px,var(--placa) 13px 26px);opacity:.92}.m-bau::after{content:"";position:absolute;left:50%;top:20k;bottom:12k;border-left:1px dotted rgba(27,33,28,.55)}'
    + '#mochila.bau .m-bau{display:grid;animation:m-entrar .14s ease-out}.b-topo{display:flex;align-items:center;gap:14k;min-width:0;min-height:44px}.b-topo>div{flex:1;min-width:0;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between}#mochila .b-topo h2{font-size:21k;margin-right:8k;white-space:nowrap}.b-topo b{font-size:max(12px,15k)}'
    + '#mochila .b-topo .trilho{flex:none;width:100%;height:10k;margin-top:4px}.b-topo u{position:absolute;left:83.33%;top:0;bottom:0;width:2px;background:var(--alerta)}.b-topo .cheio b{color:var(--alerta)}.b-topo .cheio .trilho i{--c:repeating-linear-gradient(-55deg,var(--alerta) 0 6px,#6e2415 6px 12px)}#mochila .b-topo .m-fechar{flex:none;width:118k}'
    + '.b-grade{position:relative;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:max(48px,(100% - 12k)/4);align-content:start;gap:4k;min-height:0;padding:3px;margin:0 -3px}.b-grade.muito{grid-auto-rows:max(48px,(100% - 12k)/4.4);-webkit-mask-image:linear-gradient(#000 calc(100% - 16px),transparent);mask-image:linear-gradient(#000 calc(100% - 16px),transparent)}#mochila .b-grade .m-cela{min-height:0}.b-grade .m-cela.fixo .it{opacity:.4}.b-grade .m-cela.chegou{animation:b-chegou .5s ease-out}@keyframes b-chegou{0%{background:var(--placa)}100%{background:rgba(255,250,232,.42)}}'
    + '#mochila .b-vazio{position:absolute;left:8%;right:8%;top:76k;padding:8k 12k;background:var(--papel);text-align:center;font:600 max(12px,14k)/1.35 system-ui,Roboto,sans-serif}'
    + '.b-pe{display:flex;align-items:center;gap:8k;min-width:0}#mochila .b-pe button{flex:none;height:50k;min-height:44px;padding:0 14k;border:2px solid var(--tinta);border-radius:4px;font-size:16k;line-height:1.05}#mochila .b-pe .forte{background:var(--placa)}#mochila .b-pe .liga{background:var(--tinta);color:var(--papel);box-shadow:0 0 0 3px var(--placa)}#mochila .b-pe .m-nota{flex:1;min-width:0;margin:0;padding:0}#mochila .b-pe .m-nota.viva{font-size:max(12px,14k)}'
    // quantos
    + '.m-quantos{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(6,12,10,.5);z-index:3}.m-quantos.aberto{display:flex}.q-caixa{width:min(92vw,470k);padding:16k 18k;background-color:var(--papel);background-image:var(--fibra),linear-gradient(rgba(255,250,230,.35),rgba(120,98,54,.12));box-shadow:0 0 0 3px var(--tinta),0 10px 30px rgba(0,0,0,.5);animation:m-entrar .12s ease-out}'
    + '.q-caixa .m-ficha{justify-content:flex-start}.q-caixa .m-ficha>div{flex:1}.q-n{flex:none;font-size:38k;line-height:1;font-variant-numeric:tabular-nums;text-align:right}.q-n small{display:block;font-size:max(12px,13k);color:#4d4a35}'
    + '.q-regua{display:grid;grid-template-columns:52k minmax(0,1fr) 52k;gap:12k;align-items:center;margin:12k 0}#mochila .q-regua>button{height:48k;min-width:44px;min-height:44px;border:2px solid var(--tinta);border-radius:4px;font-size:28k;line-height:1}#mochila .q-regua .q-corre{position:relative;width:100%;border:0;height:48k;min-height:44px}#mochila .q-corre.apertado{background:none!important}#mochila .q-corre .trilho{position:absolute!important;left:0;right:0;top:50%;margin-top:-7px;height:14px!important}.q-corre u{position:absolute;top:50%;width:26px;height:34px;margin:-17px 0 0 -13px;background:var(--placa);border:3px solid var(--tinta);border-radius:4px}'
    + '.q-acoes{display:grid;grid-template-columns:1fr 1fr 1.7fr;gap:8k}#mochila .q-acoes button{height:50k;min-height:44px;border:2px solid var(--tinta);border-radius:4px;font-size:17k}#mochila .q-acoes .forte{background:var(--placa)}'
    + '.m-fantasma.voa .it{left:-24px;top:-22px;width:48px;height:44px}.m-fantasma.voa{transition:transform .19s cubic-bezier(.3,.1,.3,1)}').replace(/(-?[\d.]+)k\b/g, 'calc($1px*var(--k))');
  var el = null, e = {}, celas = [], vagas = [];
  var M = { aberta: false, modo: '', aba: 0, sel: '', selVestido: false, lista: [], foco: 0, quanto: false, confirmar: 0, fonte: null, aoFechar: null, nota: '', notaAte: 0, abriu: 0, ms: 0 };
  var F = { cat: 2, sel: '', soDa: false, ordem: [], posto: '', vezes: 0, relogio: 0, gira: false };   // a aba Fabricar
  var B = { b: null, lados: [[], []], lado: 0, foco: 0, divide: false, q: null, relogio: 0, chegou: '' };    // o baú; q = { id, lado, k, n, total }
  var dedo = { id: null, x: 0, y: 0, alvo: null, item: '', arrastando: false, segurou: false };

  function rot(k, n) { var s = (ROT[IDIOMA] || ROT['pt-BR'])[k]; return n === undefined ? s : String(s).replace('{n}', n); }

  function esc(s) { return Telas.escapar(s); }
  function som(nome, v) { if (typeof Som !== 'undefined') Som.tocar(nome, v === undefined ? 1 : v); }
  function ic(nome) { return Telas.icone(nome); }
  function virgula(n, casas) { return n.toFixed(casas === undefined ? 1 : casas).replace('.', IDIOMA === 'en' ? '.' : ','); }
  function nomeDe(id) { var D = Dados.item(id); return D ? D.nome.replace(/(\d) /g, '$1\u00a0') : id; }   // "9 mm" não quebra no meio
  function novo(tag, classe, pai, html) { var n = document.createElement(tag); n.className = classe; if (html) n.innerHTML = html; if (pai) pai.appendChild(n); return n; }

  // ── a página, uma vez ────────────────────────────────────────────────────────────────────
  // O boneco é a silhueta de quem joga, cheia de água até a altura da vida: a água é o que conta no vale.
  var CORPO = 'M50 6c9 0 14 7 14 15 0 7-3 12-7 15l1 6c12 3 19 7 21 18l7 44c1 5-6 8-9 3L66 76l-1 30 5 56c0 9-13 9-15 1l-5-48-5 48c-2 8-15 8-15-1l5-56-1-30-11 31c-3 5-10 2-9-3l7-44c2-11 9-15 21-18l1-6c-4-3-7-8-7-15 0-8 5-15 14-15z';
  function montar() {
    el = $('mochila');
    if (!el || e.grade) return;
    Icones.montar();
    var i, h, estilo = document.createElement('style');
    estilo.textContent = CSS; document.head.appendChild(estilo);
    el.innerHTML = '<div class="m-folha"><nav class="m-abas"></nav><button class="m-fechar" data-m="fechar">' + ic('fechar') + '<span></span></button>'
      + '<div class="m-grade"></div><section class="m-detalhe"></section>'
      + '<aside class="m-lado"><div class="m-corpo"><svg class="m-boneco" viewBox="0 0 100 172" aria-hidden="true"><defs><clipPath id="m-recorte"><path d="' + CORPO + '"/></clipPath></defs>'
      + '<path class="fundo" d="' + CORPO + '"/><g clip-path="url(#m-recorte)"><g class="agua-corpo"><path d="M-60 4q15-8 30 0t30 0 30 0 30 0 30 0 30 0V190H-60z"/></g></g><path class="borda" d="' + CORPO + '"/>'
      + '<g class="mk mk-sangramento"><path d="M20 62l15 5-3 11-15-5z"/><path d="M19 68l13 4"/></g><g class="mk mk-fratura"><path d="M57 118l13-2 2 26-12 2z"/><path d="M58 126l13-2M59 135l12-2"/></g><g class="mk mk-enjoo"><path d="M42 21c0-6 9-7 12-2s-2 9-6 7 0-6 3-5"/></g></svg>'
      + '<div class="m-barras"></div></div><div class="m-estados"></div><h4 class="m-t-mao"></h4><div class="m-vagas"></div>'
      + '<div class="m-peso"><span class="rot"></span><b></b><div class="trilho"><i></i><u></u></div></div></aside>'
      + '<section class="m-fab"><div class="f-cats"></div><div class="f-meio"><button class="f-filtro" data-m="filtro"><s></s><span></span></button><div class="f-lista"></div></div><div class="f-det"><div class="f-corpo"></div><p class="m-nota"></p>'
      + '<div class="f-pe"><div class="m-peso"><span class="rot"></span><b></b><div class="trilho"><i></i><u></u></div></div><button class="f-fazer" data-m="fazer"><span class="f-anel"><svg class="roda" viewBox="0 0 50 50"><circle cx="25" cy="25" r="20"/><circle cx="25" cy="25" r="20"/></svg>' + Icones.html('martelo') + '</span><span class="f-rot"></span></button></div></div></section></div>'
      + '<div class="m-bau"><div class="b-topo"><div><h2></h2><b></b><div class="trilho"><i></i><u></u></div></div></div><div class="b-topo"><div><h2></h2><b></b><div class="trilho"><i></i></div></div><button class="m-fechar" data-m="fechar">' + ic('fechar') + '<span></span></button></div>'
      + '<div class="b-grade" data-lado="0"></div><div class="b-grade" data-lado="1"></div><div class="b-pe"><button class="forte" data-m="materiais"></button><button data-m="dividir"></button></div><div class="b-pe"><p class="m-nota"></p><button class="forte" data-m="tirar-tudo"></button></div><div class="m-quantos" data-m="q-fora"><div class="q-caixa" data-m="q-nada"></div></div></div>'
      + '<div class="m-saque"><header><h2></h2><button class="m-fechar" data-m="deixar">' + ic('fechar') + '<span></span></button></header><div class="m-achados"></div><footer><div class="m-peso"><span class="rot"></span><b></b><div class="trilho"><i></i><u></u></div></div><p class="m-nota"></p><button class="m-tudo" data-m="tudo"></button></footer></div>'
      + '<div class="m-fantasma"></div>';
    e.folha = el.querySelector('.m-folha'); e.saque = el.querySelector('.m-saque'); e.abas = el.querySelector('.m-abas'); e.grade = el.querySelector('.m-grade'); e.det = el.querySelector('.m-detalhe');
    e.vagas = el.querySelector('.m-vagas'); e.agua = el.querySelector('.agua-corpo'); e.estados = el.querySelector('.m-estados'); e.fantasma = el.querySelector('.m-fantasma'); e.achados = el.querySelector('.m-achados');
    e.pesos = el.querySelectorAll('.m-peso'); e.boneco = el.querySelector('.m-boneco'); e.titulo = e.saque.querySelector('h2'); e.nota = e.saque.querySelector('.m-nota'); e.tudo = e.saque.querySelector('.m-tudo');
    h = ''; t('mAbas').forEach(function (n, k) { h += '<button data-m="aba" data-k="' + k + '"><span>' + esc(n) + '</span><i></i></button>'; }); e.abas.innerHTML = h;
    var fab = novo('button', 'fab', e.abas, Icones.html('martelo') + '<span>' + esc(rot('fabricar')) + '</span><i></i>'); fab.setAttribute('data-m', 'aba'); fab.setAttribute('data-k', FAB);
    novo('button', 'm-diario', e.folha, esc(rot('diario'))).setAttribute('data-m', 'diario');
    e.botoesAba = e.abas.querySelectorAll('button');
    e.fCats = el.querySelector('.f-cats'); e.fFiltro = el.querySelector('.f-filtro'); e.fLista = el.querySelector('.f-lista'); e.fCorpo = el.querySelector('.f-corpo'); e.fNota = el.querySelector('.f-det .m-nota'); e.fFazer = el.querySelector('.f-fazer'); e.fAnel = el.querySelectorAll('.f-anel circle')[1];
    h = ''; rot('abas').forEach(function (n, k) { h += '<button data-m="fcat" data-k="' + k + '" aria-label="' + esc(rot('inteiro')[k]) + '">' + Icones.html(ABA_ICONE[k]) + '<span>' + esc(n) + '</span><b></b></button>'; }); e.fCats.innerHTML = h;
    e.fFiltro.querySelector('span').textContent = rot('soDa'); el.querySelector('.f-rot').textContent = rot('fabricar');
    e.bTopo = el.querySelectorAll('.b-topo>div'); e.bGrade = el.querySelectorAll('.b-grade'); e.bNota = el.querySelector('.b-pe .m-nota'); e.quantos = el.querySelector('.m-quantos'); e.qCaixa = el.querySelector('.q-caixa'); e.bDivide = el.querySelector('[data-m="dividir"]');
    el.querySelector('.m-bau .m-fechar span').textContent = t('mFechar'); el.querySelector('[data-m="materiais"]').textContent = rot('materiais'); e.bDivide.textContent = rot('quantos'); el.querySelector('[data-m="tirar-tudo"]').textContent = t('pegarTudo');
    el.querySelectorAll('.m-folha .m-fechar span')[0].textContent = t('mFechar'); e.saque.querySelector('.m-fechar span').textContent = t('deixar'); e.tudo.textContent = t('pegarTudo');
    el.querySelector('.m-t-mao').textContent = t('mAMao');
    for (i = 0; i < CELAS; i++) celas.push({ el: novo('button', 'm-cela', e.grade, '<svg class="it" aria-hidden="true"><use/></svg><b></b><u></u>'), visto: null });
    celas.forEach(function (c, k) { c.el.setAttribute('data-m', 'cela'); c.el.setAttribute('data-k', k); c.use = c.el.querySelector('use'); c.n = c.el.querySelector('b'); c.marca = c.el.querySelector('u'); });
    for (i = 0; i < 4; i++) { var v = novo('button', 'm-vaga', e.vagas, '<s>' + (i + 1) + '</s><svg class="it" aria-hidden="true"><use/></svg><b></b>'); v.setAttribute('data-m', 'vaga'); v.setAttribute('data-k', i); vagas.push({ el: v, use: v.querySelector('use'), n: v.querySelector('b'), id: '?' }); }
    h = ''; BARRAS.forEach(function (b) { h += '<div class="m-barra ' + b + '">' + ic(b) + '<span class="trilho"><i></i></span><b></b></div>'; }); el.querySelector('.m-barras').innerHTML = h;
    e.barras = BARRAS.map(function (b) { var q = el.querySelector('.m-barra.' + b); return { el: q, i: q.querySelector('i'), n: q.querySelector('b') }; });
    el.addEventListener('pointerdown', protegido(encostar, 'mochila')); el.addEventListener('pointermove', protegido(arrastar, 'mochila'));
    el.addEventListener('pointerup', protegido(soltar, 'mochila')); el.addEventListener('pointercancel', protegido(largarDedo, 'mochila'));
    el.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    medir();
  }
  function medir() { if (el) el.style.setProperty('--k', String(limitar(window.innerHeight / 411, 0.85, 1.6))); }
  window.addEventListener('resize', protegido(medir, 'mochila'));

  // ── preencher ────────────────────────────────────────────────────────────────────────────
  function pintarAbas(conta) {
    for (var i = 0; i < 6; i++) { var b = e.botoesAba[i]; b.classList.toggle('atual', i === M.aba); if (i < FAB) { b.classList.toggle('nada', !conta[i]); b.querySelector('i').textContent = i && conta[i] ? conta[i] : ''; } }
    e.folha.classList.toggle('fabricar', M.aba === FAB);
  }
  function preencherGrade() {
    var f = ABAS[M.aba], todas = Inventario.pilhas(), n = 0, i, c, x, chave, conta = [0, 0, 0, 0, 0];
    M.lista = [];
    todas.forEach(function (x) { conta[0]++; for (i = 1; i < 5; i++) if (ABAS[i][x.cat]) conta[i]++; if ((!f || f[x.cat]) && n < CELAS) { M.lista.push(x); n++; } });
    pintarAbas(conta);
    var achou = false;
    for (i = 0; i < n; i++) if (M.lista[i].id === M.sel && M.lista[i].vestido === M.selVestido) achou = true;
    if (!achou) { M.sel = n ? M.lista[Math.min(M.foco, n - 1)].id : ''; M.selVestido = n ? M.lista[Math.min(M.foco, n - 1)].vestido : false; M.quanto = false; M.confirmar = 0; }
    var marcou = false, usadas = Math.max(30, Math.ceil(n / COLUNAS) * COLUNAS);
    for (i = 0; i < CELAS; i++) {
      c = celas[i]; x = M.lista[i];
      var sel = !!x && !marcou && x.id === M.sel && x.vestido === M.selVestido && (i === M.foco || !mesmoAdiante(i));
      if (sel) { marcou = true; M.foco = i; }
      chave = x ? x.id + '|' + x.n + '|' + x.atalho + '|' + x.vestido + '|' + sel : i < usadas ? '-' : '';
      if (chave === c.visto) continue;
      c.visto = chave;
      c.el.className = 'm-cela' + (x ? ' c-' + x.cat : ' vaga') + (sel ? ' sel' : '') + (i < usadas ? '' : ' fora');
      if (!x) { c.use.removeAttribute('href'); c.n.textContent = ''; c.marca.textContent = ''; c.marca.className = ''; c.el.removeAttribute('aria-label'); continue; }
      c.use.setAttribute('href', Icones.ref(x.id));
      c.n.textContent = x.n > 1 ? x.n : '';
      c.marca.textContent = x.atalho >= 0 ? String(x.atalho + 1) : ''; c.marca.className = x.vestido ? 'veste' : x.atalho >= 0 ? 'num' : '';
      c.el.setAttribute('aria-label', nomeDe(x.id) + (x.n > 1 ? ' × ' + x.n : ''));
    }
  }
  // duas pilhas do mesmo item: o foco fica na que o dedo tocou
  function mesmoAdiante(i) { var f = M.lista[M.foco]; return !!f && f.id === M.sel && f.vestido === M.selVestido && M.foco !== i; }

  function efeitos(D) {
    var u = D.uso || {}, E = t('ef'), L = [], b = D.bonus || {}, A = Dados.arma(D.id);
    function mais(v, nome, extra) { if (v) L.push([(v > 0 ? '+' : '−') + Math.abs(v), nome + (extra ? ' ' + extra : ''), v > 0 ? 'bom' : 'ruim']); }
    mais(u.fome, E.fome); mais(u.sede, E.sede); mais(u.vida, E.vida, u.vidaEm ? E.aosPoucos : '');
    (u.tira || []).forEach(function (s) { L.push(['', E.tira[s] || s, 'bom']); });
    if (u.da) L.push(['', u.chance < 1 ? E.enjoo : E.enjoo1, 'ruim']);
    if (u.folegoEm) L.push(['', E.recupera, 'bom']); if (u.folegoLivre) L.push(['', E.livre, 'bom']); if (u.alivia) L.push(['', E.dorme, 'bom']);
    if (b.carga) L.push(['+' + b.carga, E.carga, 'bom']); if (b.dano) L.push(['−' + Math.round((1 - b.dano) * 100) + '%', E.dano, 'bom']); if (b.chuva === 0) L.push(['', E.chuva, 'bom']); if (b.passo) L.push(['', E.passo, 'bom']);
    if (A) {
      if (A.dano > 0) L.push([String(A.dano * (A.chumbos || 1)) + (A.tipo === 'arremesso' && A.duracao ? '/s' : ''), E.dano, 'bom']);
      if (A.tipo === 'arremesso') { if (A.raio) L.push([A.raio + ' m', E.deRaio, 'bom']); else L.push([A.barulho + ' m', E.deSom, 'bom']); if (A.duracao) L.push([A.duracao + ' s', E.deTempo, 'bom']); }
      if (A.municao) L.push([String(Inventario.conta(A.municao)), nomeDe(A.municao), Inventario.conta(A.municao) ? 'bom' : 'ruim']);
    }
    return L;
  }
  var SOBRE_ARMA = {
    pistola: 'Doze balas e nenhum documento. Chama gente de longe.', revolver: 'Seis tiros, sem pressa e sem perdão.', submetralhadora: 'Gasta munição como a Companhia gastava água.', escopeta: 'De perto resolve. De longe, avisa.',
    'arma-de-cano': 'Um cano, um prego, muita fé.', 'rifle-de-caca': 'Era para capivara.', fuzil: 'Pesa menos do que devia pesar.', besta: 'Quase não faz barulho. Quase.', 'lanca-chamas': 'Eles não gostam. Você também não vai.', 'lanca-granadas': 'Para problemas do tamanho de um ônibus.',
    'pe-de-cabra': 'Abre porta, caixa e discussão.', bastao: 'Campeonato da Vila, 1998. Segundo lugar.', facao: 'Da roça. Conhece o mato melhor que você.', machado: 'Lento, pesado e definitivo.',
    'garrafa-incendiaria': 'Acenda, jogue, saia de perto. Nessa ordem.', 'isca-sonora': 'Toca longe de você. É a ideia.', granada: 'Puxe, jogue e não conte devagar.',
  };
  /** Os botões de um item: [{ m: ação, rotulo, forte, k }]. */
  function acoes(x) {
    var D = Dados.item(x.id), L = [], A = Inventario.vaiNaMao(x.id);
    if (M.quanto) return [{ m: 'larga-1', rotulo: t('mUm') }, { m: 'larga-metade', rotulo: t('mMetade') + ' (' + Math.floor(M.total / 2) + ')' }, { m: 'larga-tudo', rotulo: t('mTudo') + ' (' + M.total + ')' }];
    if (x.vestido) return [{ m: 'despir', rotulo: t('mTirar'), forte: true }];
    if (A) {
      if (Armas.equipada !== x.id) L.push({ m: 'equipar', rotulo: t('mEquipar'), forte: true });
      if (x.atalho >= 0 && Inventario.escolheAtalho) L.push({ m: 'guardar', rotulo: t('mGuardar') });
    } else if (D && D.uso && D.uso.tipo !== 'encaixar') L.push({ m: 'usar', rotulo: t('mUsar')[D.uso.tipo], forte: true, apagado: !!Inventario.impedimento(x.id) });
    if (Inventario.podeLargar(x.id)) L.push({ m: 'largar', rotulo: M.confirmar > agora() ? t('mConfirma') : t('mLargar'), alerta: M.confirmar > agora() });
    return L;
  }
  function selecionado() { var x = M.lista[M.foco]; return x && x.id === M.sel ? x : null; }
  function preencherDetalhe() {
    var x = selecionado(), D = x ? Dados.item(x.id) : null, h, A, est = '', imp;
    vagas.forEach(function (v, k) { v.el.classList.toggle('chama', !!x && Inventario.escolheAtalho && Inventario.vaiNaMao(x.id) && x.atalho !== k); });
    if (!D) { e.det.innerHTML = '<div class="m-vazio">' + ic('mochila') + '<h3>' + esc(t('mVazia')) + '</h3><p>' + esc(t('mVaziaTexto')) + '</p></div>'; return; }
    A = Inventario.vaiNaMao(x.id);
    M.total = Inventario.ehArma(x.id) || x.vestido ? 1 : Inventario.conta(x.id);
    if (x.vestido) est = t('mVestido'); else if (A && Armas.equipada === x.id) est = t('mNaMao'); else if (x.atalho >= 0) est = tn('mNoAtalho', x.atalho + 1);
    h = '<div class="m-ficha"><span class="m-foto c-' + x.cat + '">' + Icones.html(x.id) + '</span><div><h3>' + esc(nomeDe(x.id)) + '</h3><p class="m-tipo">' + esc(t('cats')[x.cat] || '') + (est ? ' · <em>' + esc(est) + '</em>' : '') + '</p>'
      + '<p class="m-tipo">' + (M.total > 1 ? '× ' + M.total + ' · ' : '') + (D.peso > 0 ? virgula(D.peso * M.total, D.peso * M.total < 0.1 ? 2 : 1) + ' kg' : '') + '</p></div></div>';
    h += '<p class="m-texto">' + esc(D.txt || SOBRE_ARMA[x.id] || '') + '</p><ul class="m-efeitos">';
    efeitos(D).slice(0, 4).forEach(function (f) { h += '<li class="' + f[2] + '">' + (f[0] ? '<b>' + esc(f[0]) + '</b> ' : '') + esc(f[1]) + '</li>'; });
    h += '</ul>';
    var nota = agora() < M.notaAte ? M.nota : '';
    if (!nota && M.quanto) nota = t('mQuanto');
    if (!nota && D.fixo) nota = t('mFixo');
    if (!nota && D.uso && D.uso.tipo === 'curar' && Inventario.demora(x.id)) nota = tn('mPerigo', Inventario.demora(x.id));
    if (!nota && D.uso && !x.vestido) { imp = Inventario.impedimento(x.id); if (imp === 'nao-precisa') nota = t('mNaoPrecisa'); else if (imp === 'falta-suja') nota = t('mFaltaSuja'); }
    if (!nota && A && Inventario.escolheAtalho) nota = t('mPorAqui');
    h += '<p class="m-nota' + (agora() < M.notaAte ? ' viva' : '') + '">' + esc(nota) + '</p><div class="m-acoes n' + acoes(x).length + '">';
    acoes(x).forEach(function (a) { h += '<button data-m="' + a.m + '" class="' + (a.forte ? 'forte' : '') + (a.apagado ? ' apagado' : '') + (a.alerta ? ' alerta' : '') + '">' + esc(a.rotulo) + '</button>'; });
    e.det.innerHTML = h + '</div>';
  }
  function preencherLado() {
    var S = Sobrevivencia, i, v, id, b, L = [];
    BARRAS.forEach(function (n, k) { v = Math.ceil(S[n]); b = e.barras[k]; b.i.style.transform = 'scaleX(' + v / 100 + ')'; b.n.textContent = v; b.el.classList.toggle('critica', v < 25); });
    e.agua.setAttribute('transform', 'translate(0 ' + (168 - S.vida * 1.64).toFixed(1) + ')');
    ['sangramento', 'fratura', 'enjoo'].forEach(function (s) { var tem = S.tem(s) > 0; e.boneco.classList.toggle('tem-' + s, tem); if (tem) L.push(s); });
    if (Inventario.sobrepeso) L.push('peso');
    if (S.fome < 25) L.push('fome'); if (S.sede < 25) L.push('sede');
    e.estados.innerHTML = L.length ? L.slice(0, 3).map(function (s) { return '<span>' + ic(ICONE_ESTADO[s]) + esc(t('estados')[s]) + '</span>'; }).join('') : '<span class="bem">' + esc(t('estados').bem) + '</span>';
    for (i = 0; i < 4; i++) {
      id = Armas.atalho(i) || ''; v = vagas[i];
      b = id ? Armas.balas(id) : -1;
      v.n.textContent = b >= 0 ? b : '';
      v.el.classList.toggle('na-mao', !!id && Armas.equipada === id);
      if (v.id === id) continue;
      v.id = id;
      if (id) v.use.setAttribute('href', Icones.ref(id)); else v.use.removeAttribute('href');
      v.el.classList.toggle('vazia', !id); v.el.setAttribute('aria-label', (i + 1) + (id ? ': ' + nomeDe(id) : ''));
    }
    preencherPeso();
  }
  function preencherPeso() {
    var P = Inventario.pesar(), L = Inventario.limite, k = P / (L * 1.2);
    for (var i = 0; i < e.pesos.length; i++) {
      var q = e.pesos[i];
      q.querySelector('.rot').textContent = t('mPeso'); q.querySelector('b').textContent = virgula(P) + ' / ' + L + ' kg';
      q.querySelector('i').style.transform = 'scaleX(' + Math.min(1, k).toFixed(3) + ')'; q.classList.toggle('demais', P > L);
    }
  }
  function preencher() { preencherGrade(); if (M.aba === FAB) preencherFab(true); else preencherDetalhe(); preencherLado(); }

  // ── a tela do saque ──────────────────────────────────────────────────────────────────────
  function preencherSaque() {
    var F = M.fonte, h = '';
    e.titulo.textContent = t('moveis')[F.tipo] || t('moveis').armario;
    F.itens.forEach(function (x, i) {
      h += '<button class="m-achado c-' + Inventario.categoria(x[0]) + (i === M.foco ? ' sel' : '') + '" data-m="achado" data-k="' + i + '">' + Icones.html(x[0]) + '<span>' + esc(nomeDe(x[0])) + '</span>' + (x[1] > 1 ? '<b>' + x[1] + '</b>' : '') + '</button>';
    });
    e.achados.innerHTML = h; e.achados.className = 'm-achados n' + Math.min(9, F.itens.length);
    e.nota.textContent = agora() < M.notaAte ? M.nota : ''; e.nota.classList.toggle('viva', agora() < M.notaAte);
    preencherPeso();
  }
  function avisarFonte(m) {
    if (!m) return;
    if (m !== 'balas') som('mochila-cheia', 0.9);
    anotar(t(m === 'balas' ? 'jaTemBalas' : m === 'ja-tem' ? 'jaTem' : m === 'peso' ? 'pesoDemais' : 'mochilaCheia'));
  }
  function pegarUm(i) {
    var n = Saque.pegar(M.fonte, i);
    if (n > 0) som('pegar');
    avisarFonte(M.fonte.motivo);
    if (!M.fonte.itens.length) { fechar(); return; }
    M.foco = Math.min(M.foco, M.fonte.itens.length - 1);
    preencherSaque();
  }
  function pegarTudo() {
    var n = Saque.pegarTudo(M.fonte);
    if (n > 0) som('pegar');
    avisarFonte(M.fonte.motivo);
    if (!M.fonte.itens.length) fechar(); else preencherSaque();
  }

  // ── fabricar ─────────────────────────────────────────────────────────────────────────────
  function item(id) { return Dados.item(id) || { peso: 0 }; }
  function receitasDa(k) { return Fabricacao.lista(Fabricacao.ABAS[k]); }
  /** O número na aba e em cada categoria: quantas receitas dão agora. */
  function contarFab() {
    var total = 0, i, j, L, n;
    Fabricacao.olhar();
    for (i = 0; i < 6; i++) { L = receitasDa(i); n = 0; for (j = 0; j < L.length; j++) if (!Fabricacao.motivo(L[j])) n++; total += n; e.fCats.children[i].querySelector('b').textContent = n || ''; e.fCats.children[i].classList.toggle('atual', i === F.cat); }
    e.botoesAba[FAB].querySelector('i').textContent = total || '';
    return total;
  }
  // O que dá vem primeiro, depois o que é desta bancada. A ordem só muda ao trocar de categoria ou de filtro:
  // com o dedo segurando o botão, nada pula de lugar.
  function ordenarFab() {
    var L = receitasDa(F.cat).map(function (R, i) { var m = Fabricacao.motivo(R); return { R: R, k: (m ? m === 'itens' || m === 'ja-tem' || m === 'peso' || m === 'espaco' ? 200 : m === 'ferramenta' ? 300 : 400 : 100) - (F.posto && R.bancada === F.posto ? 50 : 0) + i, da: !m }; });
    if (F.soDa) L = L.filter(function (x) { return x.da; });
    F.ordem = L.sort(function (a, b) { return a.k - b.k; }).map(function (x) { return x.R; });
    if (!F.ordem.some(function (R) { return R.id === F.sel; })) F.sel = F.ordem.length ? F.ordem[0].id : '';
  }
  /** Entra na aba. `posto` = a bancada em que se tocou: começa na categoria em que ela rende mais. */
  function entrarFab(posto) {
    var i, melhor = -1, k = F.cat;
    F.posto = typeof posto === 'string' ? posto : ''; F.sel = '';
    contarFab();
    for (i = 0; i < 6; i++) {
      var v = 0, L = receitasDa(i);
      L.forEach(function (R) { var m = Fabricacao.motivo(R); if (F.posto ? R.bancada === F.posto : !m) v += m ? 1 : 100; });
      if (F.posto ? v > melhor : (v > 0 && (melhor < 0 || i === F.cat))) { melhor = v; k = i; }
    }
    F.cat = k;
    ordenarFab(); preencherFab(); e.fLista.scrollTop = 0;
  }
  function trocarCat(k) { F.cat = k; F.sel = ''; M.notaAte = 0; som('menu', 0.8); ordenarFab(); preencherFab(); e.fLista.scrollTop = 0; }
  function escolherReceita(id) { F.sel = id; M.notaAte = 0; som('menu', 0.7); preencherFab(); }
  function andarReceita(d) {
    var i, n = F.ordem.length, k = -1;
    for (i = 0; i < n; i++) if (F.ordem[i].id === F.sel) k = i;
    if (!n || k + d < 0 || k + d >= n) return;
    escolherReceita(F.ordem[k + d].id);
    var s = e.fLista.querySelector('.sel'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' });
  }
  /** O que falta, em poucas palavras, para a linha da lista. */
  function faltaCurta(R, m) {
    if (m === 'bancada') return rot('pede', rot('postos')[R.bancada].toLowerCase());
    if (m === 'ferramenta') return rot('falta') + ' ' + nomeDe(R.ferramenta).toLowerCase();
    if (m === 'itens') return rot('falta') + ' ' + R.usa.filter(function (u) { return Fabricacao.tem(u[0]) < u[1]; }).map(function (u) { return nomeDe(u[0]).toLowerCase(); }).join(', ');
    return rot('motivos')[m];
  }
  /** Duas receitas para a mesma coisa: diz com que esta se faz (a garrafa de gasolina e a de álcool). */
  function comQue(R) {
    var outra = F.ordem.filter(function (Q) { return Q !== R && Q.da[0] === R.da[0]; })[0];
    if (!outra) return '';
    var u = R.usa.filter(function (x) { return !outra.usa.some(function (y) { return y[0] === x[0]; }); })[0];
    return u ? rot('com', nomeDe(u[0]).toLowerCase()) : '';
  }
  function motivoInteiro(R, m) {
    var s = rot('motivos')[m] || '';
    if (m === 'bancada') return s.replace('{n}', rot('postos')[R.bancada].toLowerCase());
    if (m === 'ferramenta') return s.replace('{n}', nomeDe(R.ferramenta).toLowerCase());
    if (m === 'itens') return s.replace('{n}', R.usa.filter(function (u) { return Fabricacao.tem(u[0]) < u[1]; }).map(function (u) { return (u[1] - Fabricacao.tem(u[0])) + ' × ' + nomeDe(u[0]).toLowerCase(); }).join(', '));
    return s;
  }
  function preencherFab(tudo) {
    if (tudo) contarFab(); else for (var c = 0; c < 6; c++) e.fCats.children[c].classList.toggle('atual', c === F.cat);
    e.fFiltro.classList.toggle('liga', F.soDa); e.fFiltro.setAttribute('aria-pressed', F.soDa);
    var h = '', obra = Fabricacao.obra(), rola = e.fLista.scrollTop;
    if (obra) h += '<button class="f-linha f-obra' + (obra === 'pode' ? '' : ' apagado') + '" data-m="obra">' + Icones.html('martelo') + '<div><span>' + esc(rot('obra')) + '</span><small>' + esc(rot(obra === 'pode' ? 'obraTexto' : 'obraMartelo')) + '</small></div></button>';
    F.ordem.forEach(function (R) {
      var m = Fabricacao.motivo(R), n = m ? 0 : Fabricacao.quantas(R), q = R.da[1];
      h += '<button class="f-linha ' + (m ? 'nao' : 'pode') + (R.id === F.sel ? ' sel' : '') + '" data-m="frec" data-id="' + R.id + '">' + Icones.html(R.da[0]) + '<div><span>' + esc(nomeDe(R.da[0])) + (q > 1 ? ' × ' + q : '') + '</span><small>' + esc(comQue(R) || (m ? faltaCurta(R, m) : rot('da'))) + '</small></div>' + (n ? '<b>' + n + '</b>' : '') + '</button>';
    });
    if (!F.ordem.length) h += '<div class="f-nada"><h3>' + esc(rot('nada')) + '</h3><p>' + esc(rot('nadaTexto')) + '</p></div>';
    e.fLista.innerHTML = h; e.fLista.scrollTop = rola;
    preencherReceita();
    preencherPeso();
  }
  function relogio() { var H = Jogo.relogio.hora, h = Math.floor(H), m = Math.floor((H - h) * 60); return h + ':' + (m < 10 ? '0' : '') + m; }
  function preencherReceita() {
    var R = F.sel ? Dados.receita(F.sel) : null, h, m, id, P, perto, T, D;
    e.fFazer.style.visibility = R ? '' : 'hidden';
    if (!R) { e.fCorpo.innerHTML = ''; e.fNota.textContent = agora() < M.notaAte ? M.nota : ''; return; }
    m = Fabricacao.motivo(R); id = R.da[0]; D = item(id); T = Math.max(1, Math.round(Fabricacao.tempo(R))); P = Fabricacao.olhar(); perto = P[R.bancada];
    h = '<div class="m-ficha"><span class="m-foto c-' + Inventario.categoria(id) + '">' + Icones.html(id) + '<b class="f-mais"></b></span><div><h3>' + esc(nomeDe(id)) + '</h3><p class="m-tipo">' + esc(rot('inteiro')[Fabricacao.ABAS.indexOf(R.aba)]) + ' · ' + esc(rot('tenho', Inventario.conta(id))) + '</p>';
    var E = efeitos(D).filter(function (f) { return !Dados.arma(id) || f[2] === 'bom'; }).slice(0, 3);
    if (E.length) { h += '<ul class="m-efeitos">'; E.forEach(function (f) { h += '<li class="' + f[2] + '">' + (f[0] ? '<b>' + esc(f[0]) + '</b> ' : '') + esc(f[1]) + '</li>'; }); h += '</ul>'; } else if (R.da[1] > 1) h += '<ul class="m-efeitos"><li class="bom">' + esc(rot('rende', R.da[1])) + '</li></ul>';
    h += '</div></div><div class="f-usa' + (R.usa.some(function (u) { return Fabricacao.tem(u[0]) < u[1]; }) ? ' falta' : '') + '" style="grid-template-columns:repeat(' + Math.max(3, R.usa.length) + ',minmax(0,1fr))">';
    R.usa.forEach(function (u) { var n = Fabricacao.tem(u[0]), f = u[1] - n; h += '<div class="f-ing' + (f > 0 ? ' nao' : '') + '">' + Icones.html(u[0]) + '<b>' + n + ' <s>/ ' + u[1] + '</s></b><span>' + esc(nomeDe(u[0])) + '</span>' + (f > 0 ? '<em>' + esc(rot('faltaN', f)) + '</em>' : '') + '</div>'; });
    h += '</div><div class="f-pede"><div class="' + (perto ? 'ok' : 'nao') + '">' + Icones.html(R.bancada) + '<p>' + esc(rot('postos')[R.bancada]) + '<small>' + esc(rot(R.bancada === 'maos' ? 'qualquer' : R.bancada === 'fogueira' ? (perto ? 'acesa' : 'apagada') : perto ? 'perto' : 'longe')) + '</small></p></div>';
    if (R.ferramenta) { var tem = Fabricacao.tem(R.ferramenta) > 0; h += '<div class="' + (tem ? 'ok' : 'nao') + '">' + Icones.html(R.ferramenta) + '<p>' + esc(nomeDe(R.ferramenta)) + '<small>' + esc(rot(tem ? 'temF' : 'faltaF')) + '</small></p></div>'; }
    h += '<div>' + ic(Jogo.relogio.hora >= 18.5 || Jogo.relogio.hora < 5.5 ? 'lua' : 'sol') + '<p>' + esc(rot('leva', T)) + '<small>' + esc(R.bancada === 'bancada-mecanica' && P.gerador ? rot('gerador') : rot('sao', relogio())) + '</small></p></div></div>' + (D.txt || SOBRE_ARMA[id] ? '<p class="f-fala">' + esc(D.txt || SOBRE_ARMA[id]) + '</p>' : '');
    e.fCorpo.innerHTML = h;
    if (e.fCorpo.scrollHeight > e.fCorpo.clientHeight) { var fala = e.fCorpo.querySelector('.f-fala'); if (fala) e.fCorpo.removeChild(fala); }   // sobrou pouco: a frase é a primeira a sair
    var viva = agora() < M.notaAte;
    e.fNota.textContent = viva ? M.nota : m ? motivoInteiro(R, m) : Fabricacao.quantas(R) > 1 ? rot('segure') : Fabricacao.comBaus ? rot('baus') : '';
    e.fNota.classList.toggle('viva', viva || (!!m && m !== 'itens' && m !== 'bancada' && m !== 'ferramenta'));
    e.fNota.classList.toggle('bem', viva && M.notaBem);
    e.fFazer.classList.toggle('apagado', !!m);
  }
  var SOM_DE_FAZER = { 'agua-e-comida': 'beber', remedio: 'curativo', material: 'golpe-madeira', equipamento: 'golpe-madeira', arma: 'golpe-madeira', municao: 'pente-entra' };
  /** Faz uma. Devolve se deu. */
  function fazerUma() {
    var R = F.sel ? Dados.receita(F.sel) : null, r;
    if (!R) return false;
    r = Fabricacao.fazer(R.id);
    if (r !== 'feito') { som('mochila-cheia', 0.8); anotar(motivoInteiro(R, r)); preencherReceita(); return false; }
    som('pegar');
    anotar(rot('feito', (R.da[1] > 1 ? R.da[1] + ' × ' : '') + nomeDe(R.da[0])), true);
    preencherFab(true);
    var s = e.fCorpo.querySelector('.f-mais'); s.textContent = '+' + R.da[1]; F.pisca = F.pisca === 'a' ? 'b' : 'a'; s.classList.add(F.pisca);
    return true;
  }
  // Segurar o botão: o anel fecha, sai uma, e a próxima vem mais depressa. Soltar antes da primeira faz uma só.
  function comecarFazer() {
    F.vezes = 0;
    if (e.fFazer.classList.contains('apagado')) return;
    F.gira = true;
    girarAnel();
  }
  function girarAnel() {
    var ms = RITMO[Math.min(F.vezes, RITMO.length - 1)], R = Dados.receita(F.sel);
    if (R) som(SOM_DE_FAZER[R.aba], 0.5);
    e.fAnel.style.transition = 'none'; e.fAnel.style.strokeDashoffset = VOLTA; e.fAnel.getBoundingClientRect();
    e.fAnel.style.transition = 'stroke-dashoffset ' + ms + 'ms linear'; e.fAnel.style.strokeDashoffset = '0';
    F.relogio = setTimeout(protegido(function () {
      if (!F.gira || !M.aberta) return;
      F.vezes++;
      if (fazerUma() && !e.fFazer.classList.contains('apagado')) girarAnel(); else pararFazer();
    }, 'mochila'), ms);
  }
  function pararFazer() {
    if (!F.gira) return;
    F.gira = false; clearTimeout(F.relogio);
    e.fAnel.style.transition = 'none'; e.fAnel.style.strokeDashoffset = VOLTA;
  }
  function irParaObra() {
    if (Fabricacao.obra() !== 'pode') { som('cancelar', 0.7); anotar(rot('obraMartelo')); preencherReceita(); return; }
    fechar();
    Fabricacao.entrarNaObra();          // com o jogo já andando: o modo construção não para o mundo
  }

  // ── o baú: mochila de um lado, ele do outro ──────────────────────────────────────────────
  function pesoDoBau() { var p = 0; B.b.itens.forEach(function (x) { p += item(x[0]).peso * x[1]; }); return Math.round(p * 1000) / 1000; }
  function cabeNoBau(id) { var p = item(id).peso; return p > 0 ? Math.max(0, Math.floor((B.b.carga - pesoDoBau()) / p + 1e-6)) : 9999; }
  function abrirBau(b) {
    B.b = b; B.divide = false; M.teclas = false; B.lado = 0; B.foco = 0; B.chegou = '';
    if (!(b.carga > 0)) b.carga = 60;
    e.bTopo[0].querySelector('h2').textContent = rot('mochila'); e.bTopo[1].querySelector('h2').textContent = b.titulo || rot('bau');
    preencherBau(); e.bGrade[0].scrollTop = e.bGrade[1].scrollTop = 0;
  }
  /** O que há de cada lado, em pilhas: { id, n, cat, atalho, k (linha em `itens`; -1 na mochila) }. */
  function pilhasDoBau() {
    var L = [];
    B.b.itens.forEach(function (x, k) { var P = Inventario.pilhaDe(x[0]), q = x[1], cat = Inventario.categoria(x[0]); while (q > 0) { L.push({ id: x[0], n: Math.min(P, q), cat: cat, atalho: -1, k: k, o: Inventario.ORDEM.indexOf(cat) * 1000 + L.length }); q -= P; } });
    return L.sort(function (a, b) { return a.o - b.o; });
  }
  function preencherBau() {
    B.lados[0] = Inventario.pilhas().filter(function (x) { return !x.vestido; }); B.lados[1] = pilhasDoBau();
    for (var s = 0; s < 2; s++) {
      var L = B.lados[s], h = '', i, rola = e.bGrade[s].scrollTop, n = Math.max(24, Math.ceil(L.length / COLUNAS) * COLUNAS);
      for (i = 0; i < n; i++) {
        var x = L[i];
        if (!x) { h += '<div class="m-cela vaga"></div>'; continue; }
        h += '<button class="m-cela c-' + x.cat + (s === 0 && !Inventario.podeLargar(x.id) ? ' fixo' : '') + (B.chegou === s + x.id ? ' chegou' : '') + (M.teclas && s === B.lado && i === B.foco ? ' sel' : '') + '" data-m="mover" data-lado="' + s + '" data-k="' + i + '" aria-label="' + esc(nomeDe(x.id) + (x.n > 1 ? ' × ' + x.n : '')) + '">' + Icones.html(x.id) + (x.n > 1 ? '<b>' + x.n + '</b>' : '') + (x.atalho >= 0 ? '<u class="num">' + (x.atalho + 1) + '</u>' : '') + '</button>';
      }
      if (!L.length) h += '<p class="b-vazio">' + esc(rot(s ? 'bauVazio' : 'mochilaVazia')) + '</p>';
      e.bGrade[s].innerHTML = h; e.bGrade[s].classList.toggle('muito', n > 24); e.bGrade[s].scrollTop = rola;
    }
    B.chegou = '';
    lotacao(e.bTopo[0], Inventario.pesar(), Inventario.limite, 1.2); lotacao(e.bTopo[1], pesoDoBau(), B.b.carga, 1);
    var viva = agora() < M.notaAte;
    e.bNota.textContent = viva ? M.nota : rot(B.divide ? 'dicaQ' : 'dica'); e.bNota.classList.toggle('viva', viva); e.bNota.classList.toggle('bem', viva && M.notaBem);
    e.bDivide.classList.toggle('liga', B.divide); e.bDivide.setAttribute('aria-pressed', B.divide);
  }
  function lotacao(q, p, L, teto) {
    q.querySelector('b').textContent = virgula(p) + ' / ' + L + ' kg'; q.querySelector('i').style.transform = 'scaleX(' + Math.min(1, p / (L * teto)).toFixed(3) + ')';
    q.classList.toggle('cheio', teto > 1 ? p > L : p >= L - 0.05);
  }
  function mexeu() { if (B.b.mudou) B.b.mudou(); }
  /** Mochila → baú. Devolve quantos foram. */
  function guardarNoBau(id, n) {
    var q = Math.min(n, cabeNoBau(id)), i, L = B.b.itens, par;
    if (!(q > 0) || !(par = Inventario.entregar(id, q))) return 0;
    if (!Inventario.ehArma(id)) for (i = 0; i < L.length; i++) if (L[i][0] === id && L[i].length < 3) { L[i][1] += par[1]; return par[1]; }
    L.push(par);
    return par[1];
  }
  /** Baú → mochila, da linha `k`. Devolve quantos foram; `Inventario.motivo` diz o que faltou. */
  function tirarDoBau(k, n) {
    var x = B.b.itens[k], q = Inventario.adicionar(x[0], Math.min(n, x[1]), 'silencio', x[2]);
    x[1] -= q;
    if (x[1] <= 0) B.b.itens.splice(k, 1);
    return q;
  }
  function totalDe(lado, x) { return lado ? B.b.itens[x.k][1] : Inventario.ehArma(x.id) ? 1 : Inventario.conta(x.id); }
  /** Passa `n` (0 = a pilha) da casa `i` para o outro lado. */
  function mover(lado, i, n, botao) {
    var x = B.lados[lado][i], q, r, quer;
    if (!x) return;
    quer = n || x.n; r = botao ? botao.getBoundingClientRect() : null;
    if (!lado && !Inventario.podeLargar(x.id)) { som('cancelar', 0.7); anotar(rot('fixo')); preencherBau(); return; }
    q = lado ? tirarDoBau(x.k, quer) : guardarNoBau(x.id, quer);
    if (q > 0) { som(lado ? 'pegar' : 'largar'); B.chegou = (1 - lado) + x.id; mexeu(); if (r) voar(x.id, r, 1 - lado); }
    if (q < quer) { if (!q) som('mochila-cheia', 0.9); anotar(lado ? t(Inventario.motivo === 'ja-tem' ? 'jaTem' : Inventario.motivo === 'peso' ? 'pesoDemais' : 'mochilaCheia') : rot('cheio')); }
    else anotar(rot(lado ? 'paraMochila' : 'paraBau', (q > 1 ? q + ' × ' : '') + nomeDe(x.id)), true);
    preencherBau();
  }
  /** O desenho atravessa a folha: o olho vê para onde foi. */
  function voar(id, r, para) {
    var g = e.bGrade[para].getBoundingClientRect(), f = e.fantasma;
    f.className = 'm-fantasma'; f.innerHTML = Icones.html(id);
    f.style.transform = 'translate(' + (r.left + r.width / 2) + 'px,' + (r.top + r.height / 2) + 'px)'; f.getBoundingClientRect();
    f.className = 'm-fantasma voa'; f.style.transform = 'translate(' + (g.left + g.width / 2) + 'px,' + (g.top + Math.min(g.height / 2, 90)) + 'px) scale(.7)';
    clearTimeout(B.voo); B.voo = setTimeout(function () { f.innerHTML = ''; f.className = 'm-fantasma'; }, 190);
  }
  function guardarMateriais() {
    var L = {}, foi = 0, sobrou = 0, q;
    B.lados[0].forEach(function (x) { if ((x.cat === 'material' || x.cat === 'peca') && Inventario.podeLargar(x.id)) L[x.id] = 1; });
    Object.keys(L).forEach(function (id) { var n = Inventario.conta(id); q = guardarNoBau(id, n); foi += q; sobrou += n - q; });
    if (foi) { som('largar'); mexeu(); } else som('mochila-cheia', 0.8);
    anotar(sobrou ? rot('cheio') : foi ? rot('paraBau', foi + ' × ' + rot('inteiro')[2].toLowerCase()) : rot('semMaterial'), foi && !sobrou);
    preencherBau();
  }
  function tirarTudo() {
    var i = 0, foi = 0, n, q, falta = '', L = B.b.itens;
    while (i < L.length) { n = L[i][1]; q = tirarDoBau(i, n); foi += q; if (q < n) { falta = Inventario.motivo; i++; } }
    if (foi) { som('pegar'); mexeu(); }
    if (falta) { if (!foi) som('mochila-cheia', 0.9); anotar(t(falta === 'ja-tem' ? 'jaTem' : falta === 'peso' ? 'pesoDemais' : 'mochilaCheia')); } else if (foi) anotar(rot('paraMochila', foi), true);
    preencherBau();
  }

  // ── quantos ──────────────────────────────────────────────────────────────────────────────
  function abrirQuantos(lado, i) {
    var x = B.lados[lado][i], total;
    if (!x) return;
    total = totalDe(lado, x);
    if (total < 2) { mover(lado, i, 0, null); return; }
    B.q = { id: x.id, lado: lado, i: i, total: total, n: Math.max(1, Math.floor(total / 2)) };
    som('menu', 0.8);
    e.qCaixa.innerHTML = '<div class="m-ficha"><span class="m-foto c-' + x.cat + '">' + Icones.html(x.id) + '</span><div><h3>' + esc(nomeDe(x.id)) + '</h3><p class="m-tipo"></p></div><b class="q-n"><span></span><small>' + esc(rot('de', total)) + '</small></b></div>'
      + '<div class="q-regua"><button data-m="q-menos" aria-label="' + esc(rot('menos')) + '">−</button><button class="q-corre" data-m="q-corre" aria-label="' + esc(rot('quantos')) + '"><span class="trilho"><i></i></span><u></u></button><button data-m="q-mais" aria-label="' + esc(rot('mais')) + '">+</button></div>'
      + '<div class="q-acoes"><button data-m="q-metade">' + esc(rot('metade')) + '</button><button data-m="q-tudo">' + esc(rot('tudo')) + '</button><button class="forte" data-m="q-vai"></button></div>';
    e.quantos.classList.add('aberto');
    pintarQuantos();
  }
  function pintarQuantos() {
    var q = B.q, k = q.total > 1 ? (q.n - 1) / (q.total - 1) : 1;
    e.qCaixa.querySelector('.q-n span').textContent = q.n; e.qCaixa.querySelector('.m-tipo').textContent = virgula(item(q.id).peso * q.n, item(q.id).peso * q.n < 0.1 ? 2 : 1) + ' kg';
    e.qCaixa.querySelector('i').style.transform = 'scaleX(' + k.toFixed(3) + ')'; e.qCaixa.querySelector('u').style.left = (k * 100).toFixed(1) + '%';
    e.qCaixa.querySelector('.forte').textContent = rot(q.lado ? 'pega' : 'guarda', q.n);
  }
  function correrQuantos(x) { var r = e.qCaixa.querySelector('.q-corre').getBoundingClientRect(); B.q.n = 1 + Math.round(limitar((x - r.left) / r.width, 0, 1) * (B.q.total - 1)); pintarQuantos(); }
  function fecharQuantos() { B.q = null; if (e.quantos) e.quantos.classList.remove('aberto'); }
  function quantosAgir(m) {
    var q = B.q;
    if (m === 'q-fora') { som('cancelar', 0.6); fecharQuantos(); return; }
    if (m === 'q-vai') { fecharQuantos(); B.divide = false; mover(q.lado, q.i, q.n, null); return; }
    if (m === 'q-menos') q.n = Math.max(1, q.n - 1); else if (m === 'q-mais') q.n = Math.min(q.total, q.n + 1); else if (m === 'q-metade') q.n = Math.max(1, Math.floor(q.total / 2)); else if (m === 'q-tudo') q.n = q.total; else return;
    som('menu', 0.6); pintarQuantos();
  }
  function botaoBau(b, dx, dy) {
    var L = B.lados[B.lado];
    if (B.q) { if (dx || dy) quantosAgir(dx > 0 || dy < 0 ? 'q-mais' : 'q-menos'); else if (b === 'a') quantosAgir('q-vai'); return; }
    M.teclas = true;
    if (b === 'l' || b === 'r') { B.lado = b === 'l' ? 0 : 1; B.foco = 0; }
    else if (dx || dy) { var i = B.foco + dx + dy * COLUNAS; if (i >= 0 && i < L.length) B.foco = i; }
    else if (b === 'a') mover(B.lado, Math.min(B.foco, L.length - 1), 0, null); else if (b === 'x') abrirQuantos(B.lado, B.foco); else if (b === 'y') guardarMateriais();
    B.foco = Math.max(0, Math.min(B.foco, B.lados[B.lado].length - 1));
    preencherBau();
  }

  // ── agir ─────────────────────────────────────────────────────────────────────────────────
  function anotar(texto, bem) { M.nota = texto; M.notaAte = agora() + 2200; M.notaBem = !!bem; }
  function escolher(i) {
    var x = M.lista[i];
    if (!x) return;
    if (i !== M.foco || x.id !== M.sel) { M.quanto = false; M.confirmar = 0; M.notaAte = 0; }
    M.foco = i; M.sel = x.id; M.selVestido = x.vestido;
    preencherGrade(); preencherDetalhe();
  }
  function usar(id) {
    var S = Sobrevivencia, a = [S.fome, S.sede, S.vida], enjoado = S.tem('enjoo') > 0, r = Inventario.usar(id), D = Dados.item(id), partes = [], E = t('ef');
    if (r === 'andamento') { fechar(); return; }
    if (r !== 'feito') { som('cancelar', 0.7); anotar(t(r === 'falta-suja' ? 'mFaltaSuja' : 'mNaoPrecisa')); preencherDetalhe(); return; }
    [[S.fome - a[0], E.fome], [S.sede - a[1], E.sede], [S.vida - a[2], E.vida]].forEach(function (d) { var v = Math.round(d[0]); if (v) partes.push((v > 0 ? '+' : '−') + Math.abs(v) + ' ' + d[1]); });
    if (!enjoado && S.tem('enjoo') > 0) partes.push(t('ganhouEnjoo'));
    if (partes.length) anotar(partes.join(' · ')); else if (D.uso.tipo === 'vestir') M.selVestido = true;
    preencher();
    // a barra que subiu pisca uma vez
    [[1, D.uso.fome], [2, D.uso.sede], [0, D.uso.vida]].forEach(function (b) { if (b[1] > 0) { var q = e.barras[b[0]].el; q.style.animationName = q.style.animationName === 'm-subiu-a' ? 'm-subiu-b' : 'm-subiu-a'; } });
  }
  function largar(n) {
    var x = selecionado();
    M.quanto = false; M.confirmar = 0;
    if (x && Inventario.largar(x.id, n) > 0) anotar(t('mLargar') + ': ' + (n > 1 ? n + ' × ' : '') + nomeDe(x.id));
    preencher();
  }
  function temDiario() { return typeof Historia !== 'undefined' && !!Historia && typeof Historia.abrirDiario === 'function' && Historia.ligada !== false; }
  function agir(m) {
    var x = selecionado();
    if (m === 'fechar' || m === 'deixar') { fechar(); return; }
    if (m === 'diario') { if (temDiario()) Historia.abrirDiario(); return; }
    if (m === 'tudo') { pegarTudo(); return; }
    if (m === 'filtro') { F.soDa = !F.soDa; som('menu', 0.8); ordenarFab(); preencherFab(); e.fLista.scrollTop = 0; return; }
    if (m === 'obra') { irParaObra(); return; }
    if (m === 'materiais') { guardarMateriais(); return; }
    if (m === 'tirar-tudo') { tirarTudo(); return; }
    if (m === 'dividir') { B.divide = !B.divide; som('menu', 0.8); preencherBau(); return; }
    if (B.q && m.indexOf('q-') === 0) { quantosAgir(m); return; }
    if (!x) return;
    if (m === 'usar') usar(x.id);
    else if (m === 'equipar') { Inventario.equipar(x.id); preencher(); }
    else if (m === 'guardar') { if (!Inventario.guardar(x.atalho)) { som('mochila-cheia'); anotar(t('mochilaCheia')); } preencher(); }
    else if (m === 'despir') { var D = Dados.item(x.id); Inventario.despir(D.lugar); M.selVestido = false; preencher(); }
    else if (m === 'largar') {
      if (M.total > 1) { M.quanto = true; som('menu'); preencherDetalhe(); }
      else if (M.confirmar > agora()) largar(1);
      else { M.confirmar = agora() + 2000; som('menu'); preencherDetalhe(); setTimeout(protegido(function () { if (M.aberta && M.confirmar && M.confirmar <= agora()) { M.confirmar = 0; preencherDetalhe(); } }, 'mochila'), 2050); }
    } else if (m === 'larga-1') largar(1); else if (m === 'larga-metade') largar(Math.max(1, Math.floor(M.total / 2))); else if (m === 'larga-tudo') largar(M.total);
  }
  function tocarVaga(i) {
    var x = selecionado(), id = Armas.atalho(i);
    if (x && Inventario.escolheAtalho && Inventario.vaiNaMao(x.id) && x.id !== id) { Inventario.equipar(x.id, i); preencher(); return; }
    if (!id) return;
    M.aba = 0; preencherGrade();
    for (var k = 0; k < M.lista.length; k++) if (M.lista[k].atalho === i) { escolher(k); som('menu', 0.8); return; }
  }
  function trocarAba(k) {
    M.aba = (k + 6) % 6; M.foco = 0; M.sel = ''; M.notaAte = 0; M.quanto = false; som('menu', 0.8);
    preencherGrade();
    if (M.aba === FAB) entrarFab(''); else { preencherDetalhe(); preencherLado(); }
  }

  // ── dedo: tocar age ao soltar; arrastar uma arma até um atalho a põe lá ──────────────────
  function botaoDe(alvo) { while (alvo && alvo !== el) { if (alvo.getAttribute && alvo.getAttribute('data-m')) return alvo; alvo = alvo.parentNode; } return null; }
  function encostar(ev) {
    ev.preventDefault();
    if (dedo.id !== null) return;
    M.teclas = false;
    var b = botaoDe(ev.target);
    dedo.id = ev.pointerId; dedo.x = ev.clientX; dedo.y = ev.clientY; dedo.alvo = b; dedo.arrastando = false; dedo.item = '';
    try { el.setPointerCapture(ev.pointerId); } catch (er) { /* sem captura: segue */ }
    if (!b) return;
    var m = b.getAttribute('data-m'), k = Number(b.getAttribute('data-k'));
    if (m !== 'q-fora' && m !== 'q-nada') b.classList.add('apertado');
    if (m === 'cela' && M.lista[k] && Inventario.vaiNaMao(M.lista[k].id)) dedo.item = M.lista[k].id;
    if (m === 'vaga' && Armas.atalho(k)) dedo.item = Armas.atalho(k);
    if (m === 'cela' && M.lista[k]) { escolher(k); som('menu', 0.7); }        // escolher responde ao encostar: nada se perde
    if (m === 'fazer') comecarFazer(ev.clientX);
    if (m === 'mover') { clearTimeout(B.relogio); B.relogio = setTimeout(protegido(function () { if (dedo.alvo !== b || !M.aberta) return; dedo.segurou = true; b.classList.remove('apertado'); abrirQuantos(Number(b.getAttribute('data-lado')), k); }, 'mochila'), SEGURA); }
    if (m === 'q-corre') correrQuantos(ev.clientX);
  }
  function arrastar(ev) {
    if (ev.pointerId !== dedo.id) return;
    var dx = ev.clientX - dedo.x, dy = ev.clientY - dedo.y;
    if (B.q && dedo.alvo && dedo.alvo.getAttribute('data-m') === 'q-corre') { correrQuantos(ev.clientX); return; }
    if (F.gira && !sobre(e.fFazer, ev)) { pararFazer(); if (dedo.alvo) dedo.alvo.classList.remove('apertado'); dedo.alvo = null; return; }   // saiu do botão: desistiu
    if (!dedo.arrastando) {
      if (!dedo.item || !Inventario.escolheAtalho || dx * dx + dy * dy < ARRASTAR * ARRASTAR) return;
      dedo.arrastando = true; e.fantasma.innerHTML = Icones.html(dedo.item); el.classList.add('arrasta');
    }
    e.fantasma.style.transform = 'translate(' + ev.clientX + 'px,' + ev.clientY + 'px)';
    var v = vagaEm(ev.clientX, ev.clientY);
    for (var i = 0; i < 4; i++) vagas[i].el.classList.toggle('mira', i === v);
  }
  function vagaEm(x, y) { for (var i = 0; i < 4; i++) { var r = vagas[i].el.getBoundingClientRect(); if (x > r.left - 6 && x < r.right + 6 && y > r.top - 6 && y < r.bottom + 6) return i; } return -1; }
  function sobre(alvo, ev) { var r = alvo.getBoundingClientRect(); return ev.clientX > r.left - 14 && ev.clientX < r.right + 14 && ev.clientY > r.top - 14 && ev.clientY < r.bottom + 14; }
  function largarDedo() {
    clearTimeout(B.relogio); pararFazer();
    if (dedo.alvo) dedo.alvo.classList.remove('apertado');
    if (dedo.arrastando) { el.classList.remove('arrasta'); e.fantasma.innerHTML = ''; vagas.forEach(function (v) { v.el.classList.remove('mira'); }); }
    dedo.id = null; dedo.alvo = null; dedo.arrastando = false; dedo.item = ''; dedo.segurou = false;
  }
  function soltar(ev) {
    if (ev.pointerId !== dedo.id) return;
    var b = dedo.alvo, arrastou = dedo.arrastando, id = dedo.item, segurou = dedo.segurou, fez = F.vezes;
    var dentro = !!b && sobre(b, ev);
    largarDedo();
    if (!M.aberta) return;
    if (arrastou) {
      var v = vagaEm(ev.clientX, ev.clientY), g = e.grade.getBoundingClientRect(), a = Inventario.atalhoDe(id);
      if (v >= 0) Inventario.equipar(id, v); else if (a >= 0 && ev.clientX < g.right && ev.clientX > g.left) Inventario.guardar(a);   // do atalho para a grade: guarda
      M.sel = id; M.selVestido = false; preencher(); return;
    }
    if (!b || !dentro || segurou || agora() - M.abriu < 90) return;
    var m = b.getAttribute('data-m'), k = Number(b.getAttribute('data-k'));
    if (m === 'cela') return;
    if (m === 'aba') trocarAba(k); else if (m === 'fcat') trocarCat(k); else if (m === 'frec') escolherReceita(b.getAttribute('data-id')); else if (m === 'fazer') { if (!fez) fazerUma(); }
    else if (m === 'mover') { if (B.divide) abrirQuantos(Number(b.getAttribute('data-lado')), k); else mover(Number(b.getAttribute('data-lado')), k, 0, b); }
    else if (m === 'vaga') tocarVaga(k); else if (m === 'achado') { M.foco = k; pegarUm(k); } else agir(m);
  }

  // ── abrir e fechar ───────────────────────────────────────────────────────────────────────
  /** Abre a mochila, a lista de uma fonte de saque { tipo, itens, fim() }, o baú { bau } ou a aba Fabricar
   *  { fabricar: 'bancada' } (o lugar onde se está; '' ou true serve). Quem para o jogo é o Jogo. */
  function abrir(fonte, aoFechar) {
    var t0 = agora(), bau = fonte && fonte.bau, posto = fonte && fonte.fabricar;
    if (bau || posto !== undefined) fonte = null;
    if (!posto) posto = posto === undefined || posto === null ? null : '';
    montar();
    M.aberta = true; M.modo = fonte ? 'saque' : 'mochila'; M.fonte = fonte || null; M.aoFechar = aoFechar || null; M.abriu = t0; M.notaAte = 0; M.quanto = false; M.confirmar = 0; M.foco = 0;
    if (bau) M.modo = 'bau';
    if (!fonte) { M.sel = ''; M.aba = posto === null || bau ? 0 : FAB; }      // sempre abre em Tudo: a mão sabe onde está cada coisa
    e.folha.classList.toggle('com-diario', temDiario());
    el.className = 'camada aberta ' + M.modo;
    if (fonte) preencherSaque(); else if (bau) abrirBau(bau); else { if (M.aba === FAB) { preencherGrade(); entrarFab(posto); preencherLado(); } else preencher(); contarFab(); }
    som('mochila-abre', fonte ? 0.6 : 1);
    M.ms = agora() - t0;
  }
  /** Tira da tela sem chamar ninguém (porta, pausa de fora, novo jogo). */
  function esconder() {
    if (!M.aberta) return;
    M.aberta = false; largarDedo(); el.className = 'camada oculta';
    if (Diario.aberto) Diario.fechar();                    // o diário aberto por cima sai junto
    if (B.b) { var fim = B.b.fim; B.b = null; fecharQuantos(); if (fim) fim(); }
    if (M.fonte && M.fonte.fim) M.fonte.fim();
    M.fonte = null;
  }
  function fechar() { if (!M.aberta) return; som('mochila-fecha', M.modo === 'saque' ? 0.6 : 1); var f = M.aoFechar; esconder(); if (f) f(); }

  // ── teclado e controle físico (apoio) ────────────────────────────────────────────────────
  function botao(b) {
    if (!M.aberta) return false;
    if (Diario.aberto) return Diario.botao(b);
    if (agora() - M.abriu < 120) return true;
    if (b === 'b' && B.q) { fecharQuantos(); return true; }
    if (b === 'b' || b === 'start' || b === 'select') { fechar(); return true; }
    var dx = b === 'right' ? 1 : b === 'left' ? -1 : 0, dy = b === 'down' ? 1 : b === 'up' ? -1 : 0;
    if (M.modo === 'bau') { botaoBau(b, dx, dy); return true; }
    if (M.modo === 'saque') {
      if (dx || dy) { M.foco = (M.foco + dx + dy + M.fonte.itens.length) % M.fonte.itens.length; som('menu', 0.7); preencherSaque(); } else if (b === 'a') pegarTudo(); else if (b === 'x') pegarUm(M.foco);
      return true;
    }
    if (M.aba === FAB && b !== 'l' && b !== 'r') { if (dy) andarReceita(dy); else if (dx) trocarCat((F.cat + dx + 6) % 6); else if (b === 'a') fazerUma(); else if (b === 'y') agir('filtro'); return true; }
    if (dx || dy) { var i = M.foco + dx + dy * COLUNAS; if (i >= 0 && i < M.lista.length) { escolher(i); som('menu', 0.7); } return true; }
    if (b === 'l' || b === 'r') { trocarAba(M.aba + (b === 'l' ? -1 : 1)); return true; }
    var x = selecionado(), A = x ? acoes(x) : [];
    if (b === 'a' && A.length) agir(A[0].m); else if (b === 'x' && x && Inventario.podeLargar(x.id)) agir('largar');
    return true;
  }
  window.addEventListener('keydown', protegido(function (ev) { if (M.aberta && !ev.repeat && (ev.code === 'Tab' || ev.code === 'KeyI')) { ev.preventDefault(); fechar(); } }, 'mochila'));

  /** Na carga, as duas folhas passam quase transparentes pela tela: a primeira van aberta não paga estilo, letra e desenho de uma vez. */
  function ensaiar(sim) {
    if (!e.grade || M.aberta) return;
    if (sim) {
      M.fonte = { tipo: 'caixote', itens: [['lata-de-feijao', 1], ['atadura', 2]] }; preencherSaque(); M.fonte = null;
      M.sel = ''; M.aba = 0; M.foco = 0; preencher(); el.className = 'camada aberta mochila saque';
    } else { el.className = 'camada oculta'; e.achados.innerHTML = ''; }
    el.style.opacity = sim ? '.012' : ''; el.style.pointerEvents = sim ? 'none' : ''; el.style.zIndex = sim ? '99' : '';
  }
  Sistemas.registrar({ nome: 'mochila', ordem: 74, iniciar: montar });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.mochila = {
    estado: function () { return { aberta: M.aberta, modo: M.modo, aba: M.aba, sel: M.sel, foco: M.foco, nota: agora() < M.notaAte ? M.nota : '', ms: M.ms, celas: M.lista.length, itens: M.fonte ? JSON.parse(JSON.stringify(M.fonte.itens)) : null }; },
    fab: function () { return { cat: F.cat, sel: F.sel, soDa: F.soDa, posto: F.posto, ordem: F.ordem.map(function (R) { return R.id; }), girando: F.gira }; },
    bau: function () { return B.b ? { itens: JSON.parse(JSON.stringify(B.b.itens)), peso: pesoDoBau(), lados: [B.lados[0].length, B.lados[1].length], divide: B.divide, q: B.q ? { id: B.q.id, n: B.q.n, total: B.q.total } : null } : null; },
    icones: function () { return Icones.lista(); },
    pedir: function (f) { Jogo.abrirMochila(f); }, diario: temDiario,
  };

  return { ensaiar: ensaiar, abrir: abrir, fechar: fechar, esconder: esconder, botao: botao, get aberta() { return M.aberta; } };
})();
