// Estruturas: o que cada estrutura da base FAZ. Quem põe, tira, desenha parada e grava é a Base (66); aqui mora o que
// acontece com ela: baú, cama, fogueira, bancadas, coletor, purificador, gerador, holofote e armadilha.
// Números: `funcao` em pecas.json e plano/30-sistemas.md §1.6 e §9.2.
//
//   Estruturas.bancadas(x, z) → { fogueira, bancada, 'bancada-mecanica', gerador }    o que está a até 3 m e funciona agora;
//                               gerador = há um ligado no mesmo terreno (a bancada mecânica trabalha em dobro)
//   Estruturas.energia(x, z)  → há gerador ligado a até 16 m (é o que acende o holofote)
//   Estruturas.baus(lote) → [peca]     Estruturas.fachos → [{ x, y, z, rumo, alcance }] acesos agora
//   Estruturas.cama → { x, y, z, rumo } | null   ponto de retorno: ao lado da última cama em que se dormiu; se ela não
//                               existe mais (ou nunca se dormiu), da cama mais nova com telhado em cima
//   Estruturas.acordar(motivo)   'ataque' | 'barulho' | 'dano' | 'levantou'     Estruturas.dormindo
//   Estruturas.variacao(peca) → variação da malha que mostra o estado (armadilha gasta = 9)
//   Estruturas.mudou(peca)    alguém de fora mexeu em `peca.dados` (o espinho que furou)
//   Estruturas.coberto(x, y, z) / .tetoEm(x, y, z, saida)   telhado do jogador, para a chuva do Clima
//
// O QUE FICA GUARDADO em `peca.dados` (objeto simples, salvo junto da peça; campo ausente = valor de peça nova):
//   bau { i: [[idItem, n]] }   fogueira { l: lenha (nova: 2), q: s que faltam da que queima, a: 1 acesa }   coletor { n, r: 0..1 }
//   purificador { s: sujas, l: limpas, f: garrafas que o filtro aguenta, r: 0..1 }   gerador { g: litros, q, a }
//   holofote { d: 1 = desligado à mão }   armadilha { usos }
//
// O TEMPO é o do relógio do jogo, não o do quadro: dormir e fabricar (`Clima.avancar`) rendem em lote. LONGE da base
// (mais de 90 m do terreno) o coletor continua enchendo e o purificador continua a fila; fogueira e gerador esperam: não
// gastam, não fazem barulho e não iluminam. Ninguém volta para casa e acha tudo queimado.
//
// DESENHO: chama, facho e halo são da malha 'luzes' do Clima; a água, as réguas de nível e a hélice do gerador são UMA
// malha só ('base-viva') para todas as bases.
var Estruturas = (function () {
  var TEXTOS = {
    'pt-BR': {
      bau: 'Abrir baú', bauNome: 'Baú', dormir: 'Dormir', fabricar: 'Fabricar', oficina: 'Usar oficina', acender: 'Acender fogueira', apagar: 'Apagar', cozinhar: 'Cozinhar e ferver', porLenha: 'Pôr lenha ({n})', fogueira: 'Fogueira',
      semLenha: 'Sem lenha', faltaLenha: 'Falta lenha. Corte galho seco ou desmanche tábua', molhada: 'Chovendo aqui não pega: ela precisa de telhado', apagou: 'A chuva apagou a fogueira', acabou: 'A lenha da fogueira acabou',
      pegarSuja: 'Pegar água suja ({n})', coletorVazio: 'Coletor vazio', coletorTeto: 'O coletor precisa de céu aberto', coletorEspera: 'Enche quando chover', cheia: 'Mochila cheia',
      pegarLimpa: 'Pegar água limpa ({n})', porSuja: 'Pôr água suja ({n})', trocarFiltro: 'Trocar o filtro', semFiltro: 'Filtro gasto', semFiltroDica: 'O filtro acabou. Falta um filtro de carvão', purificando: 'Purificando ({n} s)', purificador: 'Purificador vazio', purificadorDica: 'Ponha água suja, ou construa ao lado de um coletor',
      gerador: 'Gerador ({n} L)', ligar: 'Ligar', desligar: 'Desligar', ligarGerador: 'Ligar gerador ({n} L)', abastecer: 'Pôr gasolina ({n})', semGasolina: 'Gerador sem gasolina', faltaGasolina: 'Falta gasolina', secou: 'O gerador parou: acabou a gasolina', litros: '{n} L no tanque', lenhas: '{n} no fogo',
      acenderLuz: 'Acender holofote', apagarLuz: 'Apagar holofote', semEnergia: 'Holofote apagado', semEnergiaDica: 'Falta um gerador ligado a menos de 16 m', rearmar: 'Rearmar (2 tábuas)', faltaTabua: 'Faltam 2 tábuas para rearmar',
      semTeto: 'A cama precisa de telhado em cima', hora: 'Só dá para dormir das 20h às 6h, ou com chuva', perto: 'Tem Afogado por perto. Assim ninguém dorme', fome: 'Com esta fome você não dorme. Coma alguma coisa', sede: 'Com esta sede você não dorme. Beba alguma coisa',
      dormindo: 'Dormindo', levantar: 'Toque para levantar', acordou: 'Amanheceu. Você dormiu bem', levantou: 'Você se levantou', barulho: 'Um barulho te acordou', ataque: 'Acorde! Estão em cima da base', dano: 'Você foi atacado dormindo', chuvaFoi: 'A chuva passou',
    },
    en: {
      bau: 'Open chest', bauNome: 'Chest', dormir: 'Sleep', fabricar: 'Craft', oficina: 'Use workshop', acender: 'Light campfire', apagar: 'Put out', cozinhar: 'Cook and boil', porLenha: 'Add firewood ({n})', fogueira: 'Campfire',
      semLenha: 'No firewood', faltaLenha: 'You need firewood', molhada: 'It will not light in the rain: it needs a roof', apagou: 'The rain put out the campfire', acabou: 'The campfire ran out of wood',
      pegarSuja: 'Take dirty water ({n})', coletorVazio: 'Collector empty', coletorTeto: 'The collector needs open sky', coletorEspera: 'It fills when it rains', cheia: 'Backpack full',
      pegarLimpa: 'Take clean water ({n})', porSuja: 'Add dirty water ({n})', trocarFiltro: 'Replace filter', semFiltro: 'Filter spent', semFiltroDica: 'The filter is spent. You need a charcoal filter', purificando: 'Purifying ({n} s)', purificador: 'Purifier empty', purificadorDica: 'Add dirty water, or build it next to a collector',
      gerador: 'Generator ({n} L)', ligar: 'Turn on', desligar: 'Turn off', ligarGerador: 'Start generator ({n} L)', abastecer: 'Add fuel ({n})', semGasolina: 'Generator out of fuel', faltaGasolina: 'You need gasoline', secou: 'The generator stopped: no fuel', litros: '{n} L in the tank', lenhas: '{n} burning',
      acenderLuz: 'Turn on floodlight', apagarLuz: 'Turn off floodlight', semEnergia: 'Floodlight off', semEnergiaDica: 'It needs a running generator within 16 m', rearmar: 'Reset trap (2 planks)', faltaTabua: 'You need 2 planks to reset it',
      semTeto: 'The bed needs a roof above it', hora: 'You can only sleep from 8 pm to 6 am, or while it rains', perto: 'There is a Drowned nearby. No one could sleep', fome: 'You are too hungry to sleep. Eat something', sede: 'You are too thirsty to sleep. Drink something',
      dormindo: 'Sleeping', levantar: 'Tap to get up', acordou: 'Morning. You slept well', levantou: 'You got up', barulho: 'A noise woke you up', ataque: 'Wake up! They are at the base', dano: 'You were attacked in your sleep', chuvaFoi: 'The rain is over',
    },
    es: {
      bau: 'Abrir baúl', bauNome: 'Baúl', dormir: 'Dormir', fabricar: 'Fabricar', oficina: 'Usar taller', acender: 'Encender fogata', apagar: 'Apagar', cozinhar: 'Cocinar y hervir', porLenha: 'Echar leña ({n})', fogueira: 'Fogata',
      semLenha: 'Sin leña', faltaLenha: 'Falta leña', molhada: 'Con lluvia no prende: necesita techo', apagou: 'La lluvia apagó la fogata', acabou: 'Se acabó la leña de la fogata',
      pegarSuja: 'Tomar agua sucia ({n})', coletorVazio: 'Colector vacío', coletorTeto: 'El colector necesita cielo abierto', coletorEspera: 'Se llena cuando llueve', cheia: 'Mochila llena',
      pegarLimpa: 'Tomar agua limpia ({n})', porSuja: 'Poner agua sucia ({n})', trocarFiltro: 'Cambiar el filtro', semFiltro: 'Filtro gastado', semFiltroDica: 'El filtro se acabó. Falta un filtro de carbón', purificando: 'Purificando ({n} s)', purificador: 'Purificador vacío', purificadorDica: 'Pon agua sucia, o constrúyelo junto a un colector',
      gerador: 'Generador ({n} L)', ligar: 'Encender', desligar: 'Apagar', ligarGerador: 'Encender generador ({n} L)', abastecer: 'Echar gasolina ({n})', semGasolina: 'Generador sin gasolina', faltaGasolina: 'Falta gasolina', secou: 'El generador paró: sin gasolina', litros: '{n} L en el tanque', lenhas: '{n} en el fuego',
      acenderLuz: 'Encender reflector', apagarLuz: 'Apagar reflector', semEnergia: 'Reflector apagado', semEnergiaDica: 'Falta un generador encendido a menos de 16 m', rearmar: 'Rearmar (2 tablas)', faltaTabua: 'Faltan 2 tablas para rearmar',
      semTeto: 'La cama necesita un techo encima', hora: 'Solo se puede dormir de 20 h a 6 h, o con lluvia', perto: 'Hay un Ahogado cerca. Así nadie duerme', fome: 'Con esta hambre no duermes. Come algo', sede: 'Con esta sed no duermes. Bebe algo',
      dormindo: 'Durmiendo', levantar: 'Toca para levantarte', acordou: 'Amaneció. Dormiste bien', levantou: 'Te levantaste', barulho: 'Un ruido te despertó', ataque: '¡Despierta! Están sobre la base', dano: 'Te atacaron dormido', chuvaFoi: 'La lluvia pasó',
    },
  };
  var T = TEXTOS[IDIOMA] || TEXTOS['pt-BR'];
  function tx(k, n) { return n === undefined ? T[k] : T[k].replace('{n}', String(n)); }

  var PERTO = 90, ALCANCE = 2.3, BANCADA = 3, LENHA_MAX = 8, TANQUE = 10, LIMPAS_MAX = 10, HORAS_POR_S = 0.5, SILENCIO = 30;
  // Reserva dos números de pecas.json, para o caso de a tabela não ter chegado.
  var PADRAO = {
    bau: { carga: 60 }, cama: {}, fogueira: { luz: 8, lenhaMin: 4 }, bancada: {}, 'bancada-mecanica': {}, 'coletor-de-chuva': { cada: 30, cadaTempestade: 15, guarda: 10 }, purificador: { cada: 60, fila: 5, filtro: 20 },
    gerador: { gasolinaMin: 6, alcance: 16, barulho: 35 }, holofote: { alcance: 30, lento: 0.8 }, 'armadilha-de-espinhos': { usos: 12 },
  };
  function F(id) { var p = Dados.peca(id); return p && p.funcao ? p.funcao : PADRAO[id]; }

  // V = o que se sabe de cada estrutura viva: { p: peca, id, x, y, z (meio da célula, no chão dela), rumo, teto, luz, facho }
  var E = { vivas: [], relogio: -1, passo: 0, sujo: false, malha: null, nivel: -1, perto: false, conferir: 0, cama: null, duble: null, som: 0, giro: 0, helice: 0, painel: false, montado: false };
  var fachos = [], perto = { fogueira: false, bancada: false, 'bancada-mecanica': false, gerador: false };
  function B() { return E.duble || (typeof Base !== 'undefined' ? Base : null); }
  function num(v, padrao) { return Number.isFinite(v) ? v : padrao; }
  function D(V) { return V.p.dados || (V.p.dados = {}); }
  function som(nome, vol, V, reserva) { if (Som.tocar(nome, vol, V ? V.x : undefined, V ? V.z : undefined) === false && reserva) Som.tocar(reserva, vol, V ? V.x : undefined, V ? V.z : undefined); }

  // ── que estruturas existem ───────────────────────────────────────────────────────────────
  var DUAS = { cama: 1, 'bancada-mecanica': 1 };
  function rumoDe(p) { return Number.isFinite(p.rumo) ? p.rumo : (p.giro || 0) * Math.PI / 2; }
  /** (x, y, z) da peça já é o meio do que ela ocupa, no piso; ela olha para o +Z do seu rumo. */
  function criar(p) {
    var r = rumoDe(p); return { p: p, id: p.id, x: p.x, y: p.y, z: p.z, rumo: r, s: Math.sin(r), c: Math.cos(r), teto: false, luz: null, facho: null, vizinho: null, d2: 1e9 };
  }
  function refazer() {
    E.refaz = false; var i, k, b = B(), P, velhas = E.vivas, V; E.vivas = []; E.sujo = true; E.conferir = 0; if (!b || !b.pecas) { velhas.forEach(apagarLuz); return; }
    for (i = 0; i < b.lotes.length; i++) { P = b.pecas(i) || []; for (k = 0; k < P.length; k++) if (PADRAO[P[k].id]) { V = null; for (var j = 0; j < velhas.length; j++) if (velhas[j].p === P[k]) { V = velhas[j]; velhas.splice(j, 1); break; } E.vivas.push(V || criar(P[k])); } }
    velhas.forEach(apagarLuz);
    E.vivas.forEach(function (v) { v.vizinho = null; if (v.id !== 'purificador') return; E.vivas.forEach(function (c) { if (c.id === 'coletor-de-chuva' && c.p.lote === v.p.lote && dist2(c, v.x, v.z) < 8.5 && Math.abs(c.y - v.y) < 1.2) v.vizinho = c; }); });
  }
  function dist2(o, x, z) { var dx = o.x - x, dz = o.z - z; return dx * dx + dz * dz; }
  function apagarLuz(V) { if (V.luz) { Clima.tirarLuz(V.luz); V.luz = null; } if (V.facho) { var i = fachos.indexOf(V.facho); if (i >= 0) fachos.splice(i, 1); V.facho = null; } }
  function mudou(p) { var b = B(); E.sujo = true; if (p && b && typeof b.redesenhar === 'function' && p.id === 'armadilha-de-espinhos' && (p.dados.usos <= 0 || p.dados.usos >= F(p.id).usos)) b.redesenhar(p); }
  function aoMudar(lote, peca, que) {
    if (que === 'ferir') return; E.conferir = 0; E.passo = 0;                     // o telhado pode ter mudado
    if (!peca || !PADRAO[peca.id]) return;
    if (que === 'tirar') largarTudo(peca); if (que === 'carregar') E.refaz = true; else refazer();
  }
  /** Desmontada ou destruída: o que havia dentro fica no chão, num saco. */
  function largarTudo(p) {
    var d = p.dados || {}, V = criar(p), L = [], i;
    if (p.id === 'bau' && Array.isArray(d.i)) L = d.i.slice(); else if (p.id === 'fogueira') L = [['lenha', num(d.l, 0)]];            // a lenha que veio com ela volta pelo desmonte
    else if (p.id === 'coletor-de-chuva') L = [['agua-suja', num(d.n, 0)]];
    else if (p.id === 'purificador') L = [['agua-suja', num(d.s, 0)], ['agua-limpa', num(d.l, 0)]]; else if (p.id === 'gerador') L = [['gasolina', num(d.g, 0)]];
    if (E.cama && E.cama.n === p.n) E.cama = null;
    if (S.V && S.V.p === p) acordar('ataque');
    if (typeof Saque === 'undefined' || typeof Saque.soltar !== 'function') return;
    for (i = 0; i < L.length; i++) if (L[i] && L[i][1] > 0) Saque.soltar(V.x, V.z, L[i][0], L[i][1]);
    p.dados = {};
  }

  // ── telhado do jogador ───────────────────────────────────────────────────────────────────
  function coberto(x, y, z) { var b = B(); return !!(b && typeof b.coberto === 'function' && b.coberto(x, y, z)); }
  /** O retângulo de células cobertas em volta do ponto, para a chuva não cair dentro: { x, z, hx, hz, y }. false = céu. */
  function tetoEm(x, y, z, o) {
    var b = B(), L, i; if (!b || !coberto(x, y, z)) return false; i = b.loteEm(x, z); L = i >= 0 ? b.lotes[i] : null; if (!L) return false;
    var a = Math.floor((x - L.x0) / 2), c = a, d = Math.floor((z - L.z0) / 2), e = d, vai = 15, q;
    function fila(x0, x1, z0, z1) { for (var i2 = x0; i2 <= x1; i2++) for (var k = z0; k <= z1; k++) if (!coberto(L.x0 + i2 * 2 + 1, y, L.z0 + k * 2 + 1)) return false; return true; }
    for (q = 0; vai && q < 8; q++) {
      if (vai & 1) { if (fila(c + 1, c + 1, d, e)) c++; else vai &= 14; } if (vai & 2) { if (fila(a - 1, a - 1, d, e)) a--; else vai &= 13; }
      if (vai & 4) { if (fila(a, c, e + 1, e + 1)) e++; else vai &= 11; } if (vai & 8) { if (fila(a, c, d - 1, d - 1)) d--; else vai &= 7; }
    }
    o.x = L.x0 + a + c + 1; o.z = L.z0 + d + e + 1; o.hx = c - a + 1; o.hz = e - d + 1; o.y = y + 2.35; return true;
  }

  // ── o tempo passa ────────────────────────────────────────────────────────────────────────
  /** `s` segundos de jogo para a estrutura V. `aqui`: o jogador está na base (fogo e motor só gastam assim). */
  function render(V, s, aqui) {
    var d = D(V), f = F(V.id), q, n, passo, guarda;
    if (V.id === 'coletor-de-chuva') {
      if (!(Clima.chuva > 0.05) || V.teto) return; guarda = f.guarda; if (num(d.n, 0) >= guarda) return;
      q = num(d.r, 0) + s / (Clima.estado === 'tempestade' ? f.cadaTempestade : f.cada); n = Math.min(Math.floor(q), guarda - num(d.n, 0));
      d.n = num(d.n, 0) + n; d.r = d.n >= guarda ? 0 : q - n; if (n || Math.floor(q * 6) !== V.oitavo) { V.oitavo = Math.floor(q * 6); E.sujo = true; }
    } else if (V.id === 'purificador') {
      for (n = 0; s > 0 && n < 40; n++) {
        if (num(d.s, 0) < f.fila && V.vizinho) { var c = D(V.vizinho), leva = Math.min(f.fila - num(d.s, 0), num(c.n, 0)); if (leva > 0) { c.n -= leva; d.s = num(d.s, 0) + leva; E.sujo = true; } }
        if (!(num(d.s, 0) > 0) || !(num(d.f, f.filtro) > 0) || num(d.l, 0) >= LIMPAS_MAX) return;
        passo = Math.min(s, (1 - num(d.r, 0)) * f.cada); d.r = num(d.r, 0) + passo / f.cada; s -= passo;
        if (d.r >= 0.9999) { d.r = 0; d.s--; d.l = num(d.l, 0) + 1; d.f = num(d.f, f.filtro) - 1; E.sujo = true; }
      }
    } else if (V.id === 'fogueira') {
      if (!d.a || !aqui) return; if (Clima.chuva > 0.05 && !V.teto) { d.a = 0; E.sujo = true; som('fogo-apaga', 0.9, V, 'despejar'); if (V.d2 < 900) Hud.aviso(tx('apagou'), 3); return; }
      d.q = num(d.q, 0) - s; while (d.q <= 0 && num(d.l, 2) > 0) { d.l = num(d.l, 2) - 1; d.q += f.lenhaMin * 60; } if (d.q <= 0) { d.a = 0; d.q = 0; d.l = 0; if (V.d2 < 900) Hud.aviso(tx('acabou'), 3); }
    } else if (V.id === 'gerador') {
      if (!d.a || !aqui) return; d.q = num(d.q, 0) - s; while (d.q <= 0 && num(d.g, 0) > 0) { d.g--; d.q += f.gasolinaMin * 60; } if (d.q <= 0) { d.a = 0; d.q = 0; d.g = 0; som('motor-morre', 0.9, V); if (V.d2 < 1600) Hud.aviso(tx('secou'), 3); }
    }
  }
  function atualizar(dt) {
    if (S.V) dormirUmPouco(dt);
    if (E.refaz) refazer();
    if (!E.vivas.length) { if (E.nivel >= 0) { E.nivel = -1; E.sujo = true; } return; }
    E.passo -= dt; if (E.passo > 0) return; E.passo = 0.25;
    var r = Jogo.relogio, a = r.dia * 24 + r.hora, s = E.relogio < 0 || a < E.relogio ? 0 : Math.min(48, a - E.relogio) * 60, i, V, x = Jogador.pos.x, z = Jogador.pos.z; E.relogio = a;
    E.conferir -= 0.25; var olhar = E.conferir <= 0; if (olhar) E.conferir = 2;
    for (i = 0; i < E.vivas.length; i++) {
      V = E.vivas[i]; V.d2 = dist2(V, x, z);
      if (olhar && (V.id === 'coletor-de-chuva' || V.id === 'fogueira' || V.id === 'cama')) V.teto = coberto(V.x, V.y + 1, V.z);
      if (s > 0) render(V, s, V.d2 < PERTO * PERTO);
      iluminar(V);
    }
    if (olhar) E.sujo = true;                                  // quem andou muda o que é desenhado
    E.som -= 0.25; if (E.som <= 0) { E.som = 2.3; soar(); }
  }
  /** Acende e apaga de verdade o que devia estar aceso. */
  function iluminar(V) {
    var d = D(V), f, aceso, y;
    if (V.id === 'fogueira') {
      aceso = !!d.a && V.d2 < PERTO * PERTO; f = F(V.id);
      if (aceso && !V.luz) V.luz = Clima.porLuz(V.x, V.y + 0.42, V.z, 'fogo', 5.5, f.luz * 1.4); else if (!aceso && V.luz) apagarLuz(V);
      if (V.luz) V.luz.forca = 5.5 * (num(d.l, 2) > 0 ? 1 : 0.45 + 0.55 * limitar(num(d.q, 0) / 60, 0, 1));      // a última lenha vai baixando
    } else if (V.id === 'cama') { // a vela da cabeceira, de noite, para quem está no quarto
      aceso = V.teto && V.d2 < 100 && Clima.escuro > 0.35; if (aceso && !V.luz) V.luz = Clima.porLuz(V.x + 0.78 * V.c - 1.42 * V.s, V.y + 0.65, V.z - 0.78 * V.s - 1.42 * V.c, 'vela', 1.7, 5.5); else if (!aceso && V.luz) apagarLuz(V);
    } else if (V.id === 'holofote') {
      aceso = !d.d && V.d2 < 130 * 130 && energia(V.x, V.z); f = F(V.id); y = V.y + Malhas.PONTOS.holofote.y;
      if (aceso && !V.facho) { V.facho = { x: V.x, y: y, z: V.z, rumo: V.rumo, alcance: f.alcance }; fachos.push(V.facho); V.luz = Clima.porLuz(V.x + V.s * 0.24, y, V.z + V.c * 0.24, 'holofote', 5.2, f.alcance, V.rumo, 0.24); som('interruptor', 0.7, V, 'menu'); } else if (!aceso && V.facho) { apagarLuz(V); som('interruptor', 0.7, V, 'menu'); }
    }
  }
  function energia(x, z) { for (var i = 0; i < E.vivas.length; i++) { var V = E.vivas[i]; if (V.id === 'gerador' && D(V).a) { var a = F('gerador').alcance; if (dist2(V, x, z) <= a * a) return true; } } return false; }
  function soar() {
    for (var i = 0; i < E.vivas.length; i++) { var V = E.vivas[i]; if (V.d2 > 2500 || !D(V).a) continue;
      if (V.id === 'gerador') { Som.tocar('gerador', 0.9, V.x, V.z, ajuste()); Eventos.emitir('barulho', V.x, V.z, F('gerador').barulho, 'gerador'); } else if (V.id === 'fogueira') Som.tocar('fogueira', 0.9, V.x, V.z, ajuste()); }
  }
  var AJ = { tom: 1 }; function ajuste() { AJ.tom = 0.96 + Math.random() * 0.08; return AJ; }

  // ── o que se move: água, réguas e hélice, numa malha só ──────────────────────────────────
  var TRI = 420, vp, vn, vc, vk = 0, vf = { start: 0, count: 0 };
  function malhaViva() {
    var g = new THREE.BufferGeometry(); vp = new Float32Array(TRI * 9); vn = new Float32Array(TRI * 9); vc = new Float32Array(TRI * 9);
    g.setAttribute('position', new THREE.BufferAttribute(vp, 3)); g.setAttribute('normal', new THREE.BufferAttribute(vn, 3)); g.setAttribute('color', new THREE.BufferAttribute(vc, 3)); g.attributes.position.setUsage(THREE.DynamicDrawUsage);
    E.malha = new THREE.Mesh(g, Malhas.material('cenario')); E.malha.name = 'base-viva'; E.malha.frustumCulled = false; E.malha.matrixAutoUpdate = false; E.malha.visible = false; g.setDrawRange(0, 0); Palco.cena.add(E.malha);
  }
  /** Vértice no lugar (a, y, b) da estrutura (a partir do meio dela), com normal e tom. */
  function vv(V, a, y, b, nx, ny, nz, C, f) { if (vk >= TRI * 3) return; var o = vk * 3; vp[o] = V.x + a * V.c + b * V.s; vp[o + 1] = V.y + y; vp[o + 2] = V.z - a * V.s + b * V.c; vn[o] = nx * V.c + nz * V.s; vn[o + 1] = ny; vn[o + 2] = -nx * V.s + nz * V.c; vc[o] = C[0] * f; vc[o + 1] = C[1] * f; vc[o + 2] = C[2] * f; vk++; }
  function placa(V, x0, y0, x1, y1, z, C, f) { vv(V, x0, y0, z, 0, 0.3, 0.95, C, f * 0.8); vv(V, x1, y0, z, 0, 0.3, 0.95, C, f * 0.8); vv(V, x1, y1, z, 0, 0.3, 0.95, C, f); vv(V, x0, y0, z, 0, 0.3, 0.95, C, f * 0.8); vv(V, x1, y1, z, 0, 0.3, 0.95, C, f); vv(V, x0, y1, z, 0, 0.3, 0.95, C, f); }
  var SUJA = null, LIMPA = null, CLARA = null, GELO = null;
  function redesenhar() {
    E.sujo = false; if (!E.malha) return; if (!SUJA) { SUJA = Malhas.kit.rgb(0x5d6a4c); LIMPA = Malhas.kit.rgb(0x6fa9b8); CLARA = Malhas.kit.rgb(0xb7c4bd); GELO = Malhas.kit.rgb(0x9aa3a0); }
    vk = 0; var i, k, V, d, R = Malhas.PONTOS.coletor.raio - 0.03, H = Malhas.PONTOS.coletor.alto, q, h, n; E.helice = -1;
    for (i = 0; i < E.vivas.length; i++) {
      V = E.vivas[i]; if (V.d2 > 3600) continue; d = D(V);
      if (V.id === 'coletor-de-chuva') {
        q = limitar((num(d.n, 0) + num(d.r, 0)) / F(V.id).guarda, 0, 1); h = 0.06 + (H - 0.14) * q; n = 10;
        if (q > 0.005) for (k = 0; k < n; k++) { var a = k / n * 6.2832, b = (k + 1) / n * 6.2832; vv(V, 0, h, 0, 0, 1, 0, SUJA, 1.05); vv(V, Math.cos(b) * R, h, Math.sin(b) * R, 0, 1, 0, k % 5 < 2 ? CLARA : SUJA, 0.8); vv(V, Math.cos(a) * R, h, Math.sin(a) * R, 0, 1, 0, k % 5 < 2 && k % 5 > 0 ? CLARA : SUJA, 0.8); }
        q = 0.1 + (H - 0.18) * q; placa(V, Malhas.PONTOS.coletor.raio * 0.72 - 0.028, 0.1, Malhas.PONTOS.coletor.raio * 0.72 + 0.028, q, Malhas.PONTOS.coletor.raio * 0.72 + 0.042, SUJA, 0.6);       // a régua do nível
      } else if (V.id === 'purificador') {
        q = num(d.s, 0) / F(V.id).fila; if (q > 0) placa(V, -0.19, 1.25, 0.09, 1.25 + 0.16 * q, 0.268, SUJA, 0.6);
        q = Math.min(1, num(d.l, 0) / 5); if (q > 0) placa(V, 0.1, 0.36, 0.22, 0.36 + 0.2 * q, 0.262, LIMPA, 1.3);
      } else if (V.id === 'gerador') { placa(V, -0.44, 0.38, -0.44 + 0.12 * limitar((num(d.g, 0) + (d.q > 0 ? 1 : 0)) / TANQUE, 0.05, 1), 0.44, 0.27, d.a ? LIMPA : GELO, d.a ? 1.6 : 0.9); if (d.a && V.d2 < 700) { E.helice = vk; E.motor = V; for (k = 0; k < 18; k++) vv(V, 0, 0, 0, -1, 0, 0, GELO, 1); } }
    }
    if (E.helice >= 0) girar();
    var g = E.malha.geometry; g.setDrawRange(0, vk); E.malha.visible = vk > 0; g.attributes.position.updateRanges.length = 0; g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.color.needsUpdate = true;
  }
  /** Três pás na ponta do alternador do gerador ligado mais perto. */
  function girar() {
    var V = E.motor, k = vk, q; vk = E.helice;
    for (q = 0; q < 3; q++) { var a = E.giro + q * 2.0944, c = Math.cos(a), s = Math.sin(a), l = 0.04, r = 0.15, y = 0.33, x = -0.475; vv(V, x, y + s * 0.03 - c * l, c * 0.03 + s * l, -1, 0, 0, GELO, 0.7); vv(V, x - 0.02, y + s * r - c * l, c * r + s * l, -1, 0, 0, GELO, 1.2); vv(V, x, y + s * r + c * l, c * r - s * l, -1, 0, 0, GELO, 1);
      vv(V, x, y + s * 0.03 - c * l, c * 0.03 + s * l, -1, 0, 0, GELO, 0.7); vv(V, x, y + s * r + c * l, c * r - s * l, -1, 0, 0, GELO, 1); vv(V, x, y + s * 0.03 + c * l, c * 0.03 - s * l, -1, 0, 0, GELO, 0.6); }
    vk = k;
  }
  function aoDesenhar() {
    if (E.sujo) { redesenhar(); return; }                      // vai inteira neste quadro
    if (E.helice < 0 || !E.malha.visible || Jogo.estado !== 'jogando') return;
    E.giro = (E.giro + 0.55) % 6.2832; girar(); var P = E.malha.geometry.attributes.position; vf.start = E.helice * 3; vf.count = 54; P.updateRanges.length = 0; P.updateRanges.push(vf); P.needsUpdate = true;
  }

  // ── o que dá para fazer: uma lista curta de ações; com mais de uma, abre um cartão ────────
  var A = [], na = 0, C = { rotulo: '', dist: 0, usar: usar, alvo: null, que: '' };
  function acao(rotulo, faz, extra) { var a = A[na] || (A[na] = {}); a.rotulo = rotulo; a.faz = faz; a.extra = extra === undefined ? '' : extra; na++; }
  function tem(id) { return Inventario.conta(id); }
  /** Preenche `A` com o que dá para fazer agora em V e devolve o nome para quando há mais de uma coisa. */
  function oQueDa(V) {
    var d = D(V), f = F(V.id), n, g; na = 0;
    switch (V.id) {
      case 'bau': acao(T.bau, abrirBau); return T.bau;
      case 'cama': acao(T.dormir, deitar); return T.dormir;
      case 'bancada': acao(T.fabricar, fabricar); return T.fabricar;
      case 'bancada-mecanica': acao(T.oficina, fabricar); return T.oficina;
      case 'fogueira':
        n = Math.min(tem('lenha'), LENHA_MAX - num(d.l, 2));
        if (d.a) { acao(T.cozinhar, fabricar); if (n > 0) acao(tx('porLenha', n), porLenha, tx('lenhas', num(d.l, 2) + 1)); acao(T.apagar, apagarFogo); } else if (num(d.l, 2) > 0 || num(d.q, 0) > 0 || n > 0) acao(T.acender, acenderFogo); else acao(T.semLenha, dica, T.faltaLenha);
        return T.fogueira;
      case 'coletor-de-chuva': n = num(d.n, 0); if (n > 0) acao(tx('pegarSuja', n), pegarSuja); else acao(T.coletorVazio, dica, V.teto ? T.coletorTeto : T.coletorEspera); return T.coletorVazio;
      case 'purificador':
        n = Math.min(tem('agua-suja'), f.fila - num(d.s, 0));
        if (num(d.l, 0) > 0) acao(tx('pegarLimpa', d.l), pegarLimpa); if (n > 0) acao(tx('porSuja', n), porSuja, num(d.s, 0) + '/' + f.fila);
        if (num(d.f, f.filtro) <= 0) { if (tem('filtro-de-carvao') > 0) acao(T.trocarFiltro, trocarFiltro); else if (!na) acao(T.semFiltro, dica, T.semFiltroDica); } else if (!na) { if (num(d.s, 0) > 0) acao(tx('purificando', Math.ceil((1 - num(d.r, 0)) * f.cada)), dica, tx('purificando', Math.ceil((1 - num(d.r, 0)) * f.cada))); else acao(T.purificador, dica, T.purificadorDica); }
        return T.purificador;
      case 'gerador':
        g = num(d.g, 0) + (d.q > 0 ? 1 : 0); n = Math.min(tem('gasolina'), TANQUE - g);
        if (d.a) { acao(T.desligar, ligarMotor, tx('litros', g)); if (n > 0) acao(tx('abastecer', n), abastecer); } else if (g > 0) { acao(n > 0 ? T.ligar : tx('ligarGerador', g), ligarMotor, tx('litros', g)); if (n > 0) acao(tx('abastecer', n), abastecer); } else if (n > 0) acao(tx('abastecer', n), abastecer); else acao(T.semGasolina, dica, T.faltaGasolina);
        return tx('gerador', g);
      case 'holofote': if (!energia(V.x, V.z)) acao(T.semEnergia, dica, T.semEnergiaDica); else acao(d.d ? T.acenderLuz : T.apagarLuz, trocarLuz); return '';
      case 'armadilha-de-espinhos': if (num(d.usos, f.usos) < f.usos) acao(T.rearmar, rearmar); return '';
    }
    return '';
  }
  function oQueHa(x, y, z, fx, fz) {
    var i, V, m = null, md = ALCANCE + 1, d, dx, dz; if (S.V || !E.vivas.length) return null;
    for (i = 0; i < E.vivas.length; i++) {
      V = E.vivas[i]; if (Math.abs(V.y - y) > 1.7) continue; dx = V.x - x; dz = V.z - z;
      if (DUAS[V.id]) { var k = limitar(-(dx * V.s + dz * V.c), -1.2, 1.2); dx += V.s * k; dz += V.c * k; }        // comprida: conta o pedaço dela mais perto
      d = Math.sqrt(dx * dx + dz * dz); if (d > ALCANCE || d >= md || (d > 0.8 && (dx * fx + dz * fz) / d < 0.45)) continue;
      if (V.id === 'armadilha-de-espinhos' && num(D(V).usos, F(V.id).usos) >= F(V.id).usos) continue;
      m = V; md = d;
    }
    if (!m) return null;
    var nome = oQueDa(m); if (!na) return null; C.alvo = m; C.rotulo = na > 1 && m.id !== 'purificador' ? nome : A[0].rotulo; C.dist = Math.min(1.35, md * 0.6); return C;
  }
  function usar() { var V = C.alvo; if (!V) return; oQueDa(V); if (na > 1) abrirCartao(V); else if (na) A[0].faz(V, A[0].extra); E.sujo = true; }
  function dica(V, texto) { Hud.aviso(texto, 2.8); }
  function abrirCartao(V) {
    var nome = oQueDa(V), L = [], i; Entrada.soltarTudo(); E.painel = true;
    for (i = 0; i < na; i++) L.push(item(V, A[i]));
    L.push({ rotulo: t('voltar'), acao: fecharCartao });
    Telas.mostrar({ classe: 'cartao', titulo: V.id === 'purificador' ? (Dados.peca(V.id) || { nome: '' }).nome : nome, itens: L, voltar: fecharCartao, aoMais: fecharCartao });
  }
  function item(V, a) { var faz = a.faz, extra = a.extra, o = { rotulo: a.rotulo, acao: function () { fecharCartao(); faz(V, extra); E.sujo = true; } }; if (extra) o.valor = function () { return extra; }; return o; }
  function fecharCartao() { if (!E.painel) return; E.painel = false; Telas.esconder(); Entrada.exigirSoltar(); }

  function abrir(fonte) { if (E.aoAbrir) E.aoAbrir(fonte); else Jogo.abrirMochila(fonte); }
  function abrirBau(V) {
    var d = D(V); if (!Array.isArray(d.i)) d.i = []; som('bau-abre', 0.9, V, 'mochila-abre');
    abrir({ bau: { titulo: T.bauNome, carga: F('bau').carga, itens: d.i, mudou: function () { for (var i = d.i.length - 1; i >= 0; i--) if (!(d.i[i][1] > 0)) d.i.splice(i, 1); }, fim: function () { som('bau-fecha', 0.9, V); } } });
  }
  function fabricar(V) { abrir({ fabricar: V.id }); }
  function acenderFogo(V) {
    var d = D(V); if (Clima.chuva > 0.05 && !coberto(V.x, V.y + 1, V.z)) { Hud.aviso(tx('molhada'), 3); return; }
    if (!(num(d.l, 2) > 0) && !(num(d.q, 0) > 0)) porLenha(V); if (!(num(d.l, 2) > 0) && !(num(d.q, 0) > 0)) return;
    d.a = 1; if (!(d.q > 0)) { d.l = num(d.l, 2) - 1; d.q = F('fogueira').lenhaMin * 60; } V.teto = coberto(V.x, V.y + 1, V.z); som('fogo-acende', 1, V, 'ferramenta'); iluminar(V);
  }
  function apagarFogo(V) { D(V).a = 0; som('fogo-apaga', 0.8, V, 'despejar'); iluminar(V); }
  function porLenha(V) { var d = D(V), n = Math.min(tem('lenha'), LENHA_MAX - num(d.l, 2)); if (n > 0 && Inventario.remover('lenha', n)) { d.l = num(d.l, 2) + n; som('madeira-solta', 0.8, V, 'largar'); } }
  /** Passa até `n` de `id` para a mochila; devolve quantos couberam. */
  function levar(V, id, n) { var q = Inventario.adicionar(id, n, 'base'); if (q > 0) som('agua-enche', 0.9, V, 'pegar'); if (q < n) Hud.aviso(tx('cheia'), 2); return q; }
  function pegarSuja(V) { var d = D(V); d.n = num(d.n, 0) - levar(V, 'agua-suja', d.n); }
  function pegarLimpa(V) { var d = D(V); d.l = num(d.l, 0) - levar(V, 'agua-limpa', d.l); }
  function porSuja(V) { var d = D(V), n = Math.min(tem('agua-suja'), F(V.id).fila - num(d.s, 0)); if (n > 0 && Inventario.remover('agua-suja', n)) { d.s = num(d.s, 0) + n; som('agua-enche', 0.9, V, 'despejar'); } }
  function trocarFiltro(V) { if (Inventario.remover('filtro-de-carvao', 1)) { D(V).f = F(V.id).filtro; som('ferramenta', 0.8, V); } }
  function ligarMotor(V) { var d = D(V); d.a = d.a ? 0 : 1; if (d.a && !(d.q > 0)) { if (!(num(d.g, 0) > 0)) { d.a = 0; return; } d.g--; d.q = F('gerador').gasolinaMin * 60; } som(d.a ? 'partida' : 'motor-morre', 1, V); E.som = d.a ? 0.8 : 2; if (d.a) Eventos.emitir('barulho', V.x, V.z, F('gerador').barulho, 'gerador'); for (var i = 0; i < E.vivas.length; i++) if (E.vivas[i].id === 'holofote') iluminar(E.vivas[i]); }
  function abastecer(V) { var d = D(V), n = Math.min(tem('gasolina'), TANQUE - num(d.g, 0) - (d.q > 0 ? 1 : 0)); if (n > 0 && Inventario.remover('gasolina', n)) { d.g = num(d.g, 0) + n; som('despejar', 0.9, V); } }
  function trocarLuz(V) { var d = D(V); d.d = d.d ? 0 : 1; iluminar(V); }
  function rearmar(V) { if (tem('madeira') < 2) { Hud.aviso(tx('faltaTabua'), 2.4); return; } Inventario.remover('madeira', 2); D(V).usos = F(V.id).usos; som('martelo', 0.9, V, 'ferramenta'); Eventos.emitir('barulho', V.x, V.z, 15, 'martelo'); mudou(V.p); }

  // ── dormir ───────────────────────────────────────────────────────────────────────────────
  // A tela fecha em 1 s e a hora corre: 1 hora de jogo a cada 2 s, em passos de 6 minutos. Ruído a menos de 30 m, dano,
  // ataque à base ou um toque na tela acordam na hora. O mundo não para: quem estava longe pode chegar.
  var S = { V: null, t: 0, horas: 0, junta: 0, alvo: 0, chovia: false, cam: 3, yaw: 0, el: null, relogio: null, visto: -1, olho: new THREE.Vector3(), mira: new THREE.Vector3(), lado: { x: 0, y: 0, z: 0, rumo: 0 } };
  var dono = {
    modo: 'dormindo', passo: function (dt) { Jogador.boneco.andar(dt); dono.corpo(); dono.camera(); }, definirCamera: function (c) { S.cam = c === 1 ? 1 : 3; },
    corpo: function () { var V = S.V, b = Jogador.boneco; if (!V || !b) return; Jogador.semSombra(); b.por(0, 'caido', 9, V.x - 0.22 * V.c + 0.05 * V.s, V.y + 0.5, V.z + 0.22 * V.s + 0.05 * V.c, V.rumo, 1); b.mostrar(true); b.visivel = false; },
    camera: function () { var c = Palco.camera; c.position.copy(S.olho); c.lookAt(S.mira); },
    largar: function () { S.V = null; sumirTela(); Sobrevivencia.dormindo = false; },
  };
  function impedimento(V) { var m = !V.p || coberto(V.x, V.y + 1, V.z) ? Sobrevivencia.semSono() : 'semTeto'; return m === 'hora' && V.sempre ? '' : m; }
  function deitar(V) {
    var m = impedimento(V), h = Clima.hora; if (m) { Hud.aviso(tx(m), 3.2); som('negado', 0.8, null, 'cancelar'); return m; }
    aoLado(V, S.lado); if (V.p) E.cama = { n: V.p.n, x: S.lado.x, y: S.lado.y, z: S.lado.z, rumo: S.lado.rumo };
    S.V = V; S.t = 0; S.horas = 0; S.junta = 0; S.alvo = V.sempre && h >= 6 && h < 12 ? 8 : h >= 6 ? 30 - h : 6 - h; S.chovia = !V.sempre && h >= 6 && h < 20; S.cam = Jogador.cam; S.yaw = Jogador.yaw; S.visto = -1;
    S.olho.set(V.x + V.s * 1.62 + V.c * 0.42, V.y + 1.85, V.z + V.c * 1.62 - V.s * 0.42); S.mira.set(V.x - V.s * 0.9 - V.c * 0.2, V.y + 0.55, V.z - V.c * 0.9 + V.s * 0.2);
    Entrada.soltarTudo(); Inventario.cancelarUso(); Jogador.pos.set(S.lado.x, S.lado.y, S.lado.z); Sobrevivencia.dormindo = true; Jogador.entregar(dono); Jogador.boneco.saltar(0); dono.corpo(); dono.camera(); mostrarTela(); som('dormir', 0.9, null, 'largar'); return '';
  }
  /** Um lugar livre em pé junto da cama, no mesmo piso e debaixo do mesmo teto: o lado da vela, o outro, os pés. */
  var LADOS = [[0.95, 0.2], [0.85, 1.2], [-0.95, 0.2], [-0.85, 1.2], [0.95, -0.9], [-0.95, -0.9], [0, 1.6], [0, -2.1]];
  function aoLado(V, o) {
    var i, r, x, z, y, achou = false;
    for (r = 0.3; r > 0.15 && !achou; r -= 0.1) for (i = 0; i < LADOS.length && !achou; i++) {
      x = V.x + LADOS[i][0] * V.c + LADOS[i][1] * V.s; z = V.z - LADOS[i][0] * V.s + LADOS[i][1] * V.c; y = Colisao.pisoEm(x, z, V.y + 0.6);
      achou = Math.abs(y - V.y) < 0.25 && Colisao.livre(x, z, r, V.y) && (!V.p || coberto(x, V.y + 1, z));   // cama do mapa: o telhado da casa não é peça da base
    }
    if (!achou) { x = V.x; z = V.z; y = V.y; }           // cercada de móveis: levanta em cima dela mesma, nunca do lado de fora
    o.x = x; o.z = z; o.y = y; o.rumo = Math.atan2(V.x - x, V.z - z) + Math.PI;
  }
  function dormirUmPouco(dt) {
    S.t += dt; pintarTela();
    if (S.t < 1) return;
    if (Entrada.apertou('interagir') || Entrada.apertou('pular')) { acordar('levantou'); return; }   // teclado e controle
    S.junta += dt * HORAS_POR_S; if (S.junta < 0.1 && S.horas + S.junta < S.alvo) return;
    var h = Math.min(S.junta, S.alvo - S.horas); S.junta = 0; S.horas += h; Clima.avancar(h); Sobrevivencia.dormir(h);
    if (S.horas >= S.alvo - 1e-6) acordar('acordou'); else if (S.chovia && !(Clima.chuva > 0.02) && Clima.hora < 20 && Clima.hora >= 6) acordar('chuvaFoi');
    else if (typeof Afogados !== 'undefined' && Afogados.perto(S.V.x, S.V.z, 3) > 0) acordar('barulho');
  }
  function acordar(motivo) {
    if (!S.V) return false; var m = T[motivo] && motivo !== 'levantar' ? motivo : 'barulho', L = S.lado; som(m === 'acordou' ? 'dormir' : 'cancelar', 0.6);
    S.V = null; Sobrevivencia.dormindo = false; Jogador.receber(L.x, L.z, L.rumo, L.y, S.yaw, S.cam); sumirTela(); Hud.aviso(tx(m), 3.5);
    E.passo = 0; Eventos.emitir('acordou', S.horas, 0, 0, m); if (Jogo.gravarAoSair) Jogo.gravarAoSair(); return true;
  }
  Eventos.ouvir('barulho', function (x, z, raio, origem) { if (!S.V || S.t < 1.2 || origem === 'gerador') return; var d = dist2(S.V, x, z); if (d < SILENCIO * SILENCIO && d <= raio * raio) acordar('barulho'); });
  Eventos.ouvir('dano-jogador', function (q, x, z, tipo) { if (S.V && tipo !== 'chuva') acordar('dano'); });
  Eventos.ouvir('jogador-morto', function () { if (S.V) { S.V = null; Sobrevivencia.dormindo = false; Jogador.receber(S.lado.x, S.lado.z, S.lado.rumo, S.lado.y, S.yaw, S.cam); sumirTela(); } });

  function montarTela() {
    if (S.el) return; var s = document.createElement('style');
    s.textContent = '#hud,#toque{transition:opacity .4s}body.dormindo #hud,body.dormindo #toque{opacity:0}#sono{display:none;pointer-events:auto;align-items:center;justify-content:center;flex-direction:column;color:#e9e2cc;font-family:var(--letra);background:radial-gradient(ellipse at 50% 60%,rgba(6,11,20,.86),#04070d 78%);opacity:0;transition:opacity .9s ease}'
      + '#sono.on{display:flex}#sono.cheia{opacity:1}#sono b{font-size:64px;line-height:1;font-weight:700;letter-spacing:.04em;font-variant-numeric:tabular-nums}#sono i{display:block;width:220px;height:3px;margin:16px 0 14px;background:rgba(233,226,204,.18);border-radius:2px;overflow:hidden}'
      + '#sono i u{display:block;height:100%;background:#d9b36a;transform-origin:0 50%;transform:scaleX(0)}#sono span{font-size:16px;opacity:.85}#sono small{position:absolute;bottom:22px;font-size:14px;opacity:.6}';
    document.head.appendChild(s); S.el = document.createElement('div'); S.el.id = 'sono'; S.el.className = 'camada'; S.el.innerHTML = '<b></b><i><u></u></i><span></span><small></small>';
    var antes = $('seguir'); antes.parentNode.insertBefore(S.el, antes); S.relogio = S.el.querySelector('b'); S.barra = S.el.querySelector('u'); S.el.querySelector('span').textContent = T.dormindo; S.el.querySelector('small').textContent = T.levantar;
    S.el.addEventListener('pointerup', protegido(function (ev) { ev.stopPropagation(); if (S.V && S.t > 0.8) acordar('levantou'); }, 'sono'));
  }
  function mostrarTela() { montarTela(); document.body.classList.add('dormindo'); S.el.className = 'camada on'; pintarTela(); }
  function sumirTela() { document.body.classList.remove('dormindo'); if (S.el) S.el.className = 'camada'; }
  function pintarTela() {
    if (S.t > 0.02 && S.el.className !== 'camada on cheia') S.el.className = 'camada on cheia';
    var h = Clima.hora, m = Math.floor(h * 60 / 10) * 10; if (m === S.visto) return; S.visto = m; var hh = Math.floor(m / 60) % 24, mm = m % 60; S.relogio.textContent = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm; S.barra.style.transform = 'scaleX(' + limitar(S.horas / S.alvo, 0, 1).toFixed(3) + ')';
  }

  // ── para os outros módulos ───────────────────────────────────────────────────────────────
  function bancadas(x, z) {
    perto.fogueira = perto.bancada = perto['bancada-mecanica'] = perto.gerador = false; var i, V, r, b = B(), lote = b && E.vivas.length ? b.loteEm(x, z) : -1;
    for (i = 0; i < E.vivas.length; i++) { V = E.vivas[i]; r = DUAS[V.id] ? BANCADA + 1 : BANCADA; if (V.id === 'gerador' || perto[V.id] === undefined || dist2(V, x, z) > r * r) continue; if (V.id !== 'fogueira' || D(V).a) { perto[V.id] = true; if (lote < 0) lote = V.p.lote; } }
    for (i = 0; i < E.vivas.length; i++) { V = E.vivas[i]; if (V.id === 'gerador' && V.p.lote === lote && D(V).a) perto.gerador = true; }
    if (typeof Historia !== 'undefined' && Historia.bancadaPerto && Historia.bancadaPerto(x, z)) perto['bancada-mecanica'] = true;
    return perto;
  }
  function baus(lote) { return E.vivas.filter(function (V) { return V.id === 'bau' && V.p.lote === lote; }).map(function (V) { if (!Array.isArray(D(V).i)) D(V).i = []; return V.p; }); }
  function dormida() { var c = E.cama, i; if (c) for (i = 0; i < E.vivas.length; i++) if (E.vivas[i].id === 'cama' && E.vivas[i].p.n === c.n) return c; return null; }
  var nova = { n: 0, x: 0, y: 0, z: 0, rumo: 0 };
  function camaDeVolta() {
    var c = dormida(), i, V, m = null; if (c) return c;
    for (i = 0; i < E.vivas.length; i++) { V = E.vivas[i]; if (V.id === 'cama' && (!m || V.p.n > m.p.n) && coberto(V.x, V.y + 1, V.z)) m = V; }
    if (!m) return null; nova.n = m.p.n; aoLado(m, nova); return nova;
  }

  Jogador.registrarInteracao(oQueHa);
  function ligar() { var b = B(); if (b && !E.montado && typeof b.aoMudar === 'function') { E.montado = true; b.aoMudar(aoMudar); } refazer(); }
  function zerar() { E.vivas.forEach(apagarLuz); E.vivas = []; E.cama = null; E.relogio = -1; E.passo = 0; S.V = null; sumirTela(); E.painel = false; }
  function guardar() { var c = dormida(), r = function (v) { return Math.round(v * 100) / 100; }; return c ? { c: [c.n, r(c.x), r(c.y), r(c.z), r(c.rumo)] } : {}; }
  function recuperar(d) { var c = d && d.c; E.cama = Array.isArray(c) && c.length === 5 && c.every(function (v) { return Number.isFinite(v); }) ? { n: c[0], x: c[1], y: c[2], z: c[3], rumo: c[4] } : null; E.relogio = -1; refazer(); }
  Sistemas.registrar({
    nome: 'estruturas', ordem: 67,
    iniciar: function () { malhaViva(); Palco.aoDesenhar(aoDesenhar); ligar(); },
    novaPartida: function () { zerar(); refazer(); },
    atualizar: atualizar,
    aoPausar: function (p) { if (p && E.painel) fecharCartao(); },
    salvar: guardar, carregar: recuperar,
    descartar: function () { zerar(); },
  });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.estruturas = {
    /** Troca a Base por um dublê (o teste não depende da 66). */
    usarBase: function (b) { E.duble = b; E.montado = false; ligar(); return E.vivas.length; },
    aoAbrir: function (fn) { E.aoAbrir = fn; }, refazer: refazer, textos: function () { return T; },
    lista: function () { return E.vivas.map(function (V) { return { id: V.id, n: V.p.n, x: V.x, y: V.y, z: V.z, rumo: V.rumo, teto: V.teto, luz: V.luz ? V.luz.forca : 0, dados: JSON.parse(JSON.stringify(D(V))) }; }); },
    contato: function () { var y = Jogador.yaw, c = oQueHa(Jogador.pos.x, Jogador.pos.y, Jogador.pos.z, -Math.sin(y), -Math.cos(y)); return c ? { rotulo: c.rotulo, id: c.alvo.id, acoes: A.slice(0, na).map(function (a) { return a.rotulo; }) } : null; },
    usar: function (qual) { if (!this.contato()) return false; var V = C.alvo; if (qual === undefined) usar(); else { oQueDa(V); A[qual].faz(V, A[qual].extra); E.sujo = true; } return true; },
    bancadas: function () { return Object.assign({}, bancadas(Jogador.pos.x, Jogador.pos.z)); }, energia: function () { return energia(Jogador.pos.x, Jogador.pos.z); }, fachos: function () { return fachos.map(function (f) { return Object.assign({}, f); }); },
    motivo: function () { for (var i = 0; i < E.vivas.length; i++) if (E.vivas[i].id === 'cama') return impedimento(E.vivas[i]); return null; }, acordar: acordar, cama: camaDeVolta, mudou: mudou, variacao: function (p) { return Estruturas.variacao(p); },
    salvar: function () { return guardar(); }, carregar: function (d) { recuperar(d); },
    sono: function () { return S.V ? { horas: S.horas, alvo: S.alvo, t: S.t } : null; }, malha: function () { return { tri: vk / 3, visivel: E.malha.visible, helice: E.helice }; },
  };
  /** Dorme numa cama do mapa: { x, y, z, rumo }. Não vira ponto de retorno. `aQualquerHora`: a primeira noite da história. '' = deitou. */
  function deitarEm(L, aQualquerHora) { return deitar({ x: L.x, y: L.y, z: L.z, rumo: L.rumo, s: Math.sin(L.rumo), c: Math.cos(L.rumo), sempre: !!aQualquerHora, id: 'cama-do-mapa' }); }
  return {
    deitarEm: deitarEm, bancadas: bancadas, energia: energia, baus: baus, mudou: mudou, fachos: fachos, acordar: acordar, coberto: coberto, tetoEm: tetoEm,
    variacao: function (p) { return p && p.id === 'armadilha-de-espinhos' && p.dados && p.dados.usos <= 0 ? 9 : 0; },
    get cama() { return camaDeVolta(); }, get dormindo() { return !!S.V; },
  };
})();
