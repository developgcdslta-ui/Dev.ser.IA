// Dados: as tabelas de ativos/dados/*.json (plano/30-sistemas.md §13), lidas e conferidas uma vez.
//
// O jogo nunca espera por elas: há um padrão embutido (pistola, pé de cabra, andarilho) que vale desde
// o primeiro instante, e a tabela completa entra POR CIMA dos mesmos objetos quando chega (quem guardou
// a referência de uma arma vê os números novos). Leitura que falha vira aviso, nunca tela de erro.
var Dados = (function () {
  // Só as chaves obrigatórias de cada tabela. O que não está aqui é opcional ou tem padrão em quem usa.
  var ESQUEMAS = {
    armas: { txt: ['nome', 'tipo'], num: ['peso', 'dano', 'barulho'], livres: [] },
    afogados: { txt: ['nome'], num: ['vida', 'velVagar', 'velPerseguir', 'dano', 'intervalo', 'alcance', 'visaoDia', 'visaoNoite', 'ouvido', 'tetoOuvido', 'cap'], livres: ['horda'] },
    itens: { txt: ['nome', 'cat'], num: ['peso', 'pilha'], livres: [] },
    receitas: { txt: ['bancada', 'aba'], num: ['tempo', 'cap'], livres: [] }, veiculos: { txt: ['nome'], num: ['velMax', 're', 'acel', 'terra', 'foraDaEstrada', 'tanque', 'consumo', 'barulhoParado', 'barulhoAndando', 'carga', 'vida', 'lugares'], livres: [] },
    pecas: { txt: ['nome', 'classe', 'grupo', 'encaixe', 'material', 'malha'], num: ['vida'], livres: [] }, saque: { txt: [], num: [], livres: [] },
  };
  var NUM_ARMA = {
    corpo: ['golpe', 'alcance', 'arco', 'folego'],
    fogo: ['cadencia', 'pente', 'recarga', 'alcance', 'disp', 'dispMira', 'recuo'],
    arremesso: ['arremesso'],
  };
  var PADRAO = {
    armas: [
      { id: 'pistola', nome: 'Pistola', tipo: 'fogo', peso: 0.9, dano: 28, cadencia: 240, auto: false, pente: 12, recarga: 1.6, alcance: 30, dispMira: 1.2, disp: 3.5, recuo: 1.5, barulho: 60, durab: 600, municao: 'municao-9mm', deck: 'pistol', cap: 1 },
      { id: 'pe-de-cabra', nome: 'Pé de cabra', tipo: 'corpo', peso: 2, dano: 30, golpe: 0.6, alcance: 1.8, arco: 60, folego: 8, barulho: 8, durab: 400, cap: 1 },
    ],
    afogados: [
      { id: 'andarilho', nome: 'Andarilho', vida: 60, velVagar: 0.8, velPerseguir: 2.6, dano: 10, intervalo: 1.4, alcance: 1.3, visaoDia: 24, visaoNoite: 12, ouvido: 1, tetoOuvido: 100, cap: 1, escala: [1, 1, 1], cor: '#9fb09a' },
    ],
    // Os quatro inteiros: a frota nasce ao iniciar, antes de a tabela chegar.
    veiculos: [
      {id: "bicicleta", nome: "Bicicleta", velMax: 7, velForte: 9, re: 0, acel: 3, terra: 0.9, foraDaEstrada: 0.7, tanque: 0, consumo: 0, barulhoParado: 0, barulhoAndando: 4, carga: 8, vida: 60, lugares: 1, atropela: {dano: 0, perdeVida: 0, perdeVel: 1}, protege: false, atiraDentro: false},
      {id: "moto", nome: "Moto", velMax: 26, re: 0, acel: 5, terra: 0.9, foraDaEstrada: 0.75, tanque: 12, consumo: 0.5, barulhoParado: 25, barulhoAndando: 55, carga: 15, vida: 120, lugares: 1, atropela: {dano: 8, perdeVida: 12, perdeVel: 0.4}, protege: false, atiraDentro: false},
      {id: "sedan", nome: "Sedã", velMax: 24, re: 6, acel: 8, terra: 0.8, foraDaEstrada: 0.5, tanque: 40, consumo: 1, barulhoParado: 18, barulhoAndando: 40, carga: 80, vida: 300, lugares: 4, atropela: {dano: 12, perdeVida: 6, perdeVel: 0.15}, protege: true, atiraDentro: false},
      {id: "picape", nome: "Picape", velMax: 20, re: 5, acel: 10, terra: 0.95, foraDaEstrada: 0.85, tanque: 60, consumo: 1.6, barulhoParado: 22, barulhoAndando: 50, carga: 250, vida: 450, lugares: 2, atropela: {dano: 12, perdeVida: 6, perdeVel: 0.15}, protege: true, atiraDentro: false},
    ],
  };
  var tabelas = Object.create(null);   // nome → { lista: [], ids: { id: objeto } }
  var avisos = [];
  var promessa = null, carregadas = 0;

  function avisar(s) { avisos.push(s); if (window.console && console.warn) console.warn('[dados]', s); }
  function tabela(nome) { return tabelas[nome] || (tabelas[nome] = { lista: [], ids: Object.create(null) }); }

  var USOS = ['comer', 'beber', 'curar', 'vestir', 'juntar', 'encaixar'];
  /** Categoria de saque: sorteios [mín, máx] e tabela de [item, peso, mín, máx] cujos pesos somam 100 (ou só `partes` garantidas). */
  function defeitoDoSaque(o) {
    var s = o.sorteios, T = o.tabela, soma = 0, i;
    if (!Array.isArray(s) || !Number.isFinite(s[0]) || !Number.isFinite(s[1]) || s[1] < s[0]) return o.id + ': sorteios';
    if (!Array.isArray(T)) return o.id + ': sem tabela';
    for (i = 0; i < T.length; i++) {
      if (typeof T[i][0] !== 'string' || !(T[i][1] > 0) || !(T[i][2] > 0) || !(T[i][3] >= T[i][2])) return o.id + ': linha ' + i;
      soma += T[i][1];
    }
    return soma === 100 || (!T.length && Array.isArray(o.partes)) ? '' : o.id + ': os pesos somam ' + soma + ', não 100';
  }

  /** Lista de pares [item, quantidade > 0]? */
  function saoPares(L) { return Array.isArray(L) && L.length > 0 && L.every(function (p) { return Array.isArray(p) && typeof p[0] === 'string' && p[1] > 0; }); }

  /** O que falta ou está torto num registro ('' = bom). */
  function defeito(nome, o) {
    if (!o || typeof o !== 'object' || typeof o.id !== 'string' || !o.id) return 'registro sem id';
    var E = ESQUEMAS[nome], i, k;
    if (E.livres.indexOf(o.id) >= 0) return '';
    for (i = 0; i < E.txt.length; i++) if (typeof o[E.txt[i]] !== 'string' || !o[E.txt[i]]) return o.id + ': falta ' + E.txt[i];
    for (i = 0; i < E.num.length; i++) if (!Number.isFinite(o[E.num[i]])) return o.id + ': ' + E.num[i] + ' não é número';
    if (nome === 'armas') {
      var L = NUM_ARMA[o.tipo];
      if (!L) return o.id + ': tipo desconhecido';
      for (i = 0; i < L.length; i++) if (!Number.isFinite(o[L[i]])) return o.id + ': ' + L[i] + ' não é número';
    }
    if (nome === 'saque') return defeitoDoSaque(o);
    if (nome === 'receitas' && !(saoPares(o.usa) && saoPares([o.da]))) return o.id + ': ingredientes ou resultado tortos';
    if (nome === 'pecas' && !(saoPares(o.custo) && o.vida > 0 && o.bloqueia)) return o.id + ': custo, vida ou bloqueio torto';
    if (nome === 'veiculos' && !(o.velMax > 0 && o.vida > 0 && o.acel > 0 && o.atropela && Number.isFinite(o.atropela.dano))) return o.id + ': velocidade, vida ou atropelamento torto';
    if (nome === 'itens' && (o.peso < 0 || o.pilha < 1 || (o.uso && USOS.indexOf(o.uso.tipo) < 0))) return o.id + ': peso, pilha ou uso torto';
    // número escondido em campo opcional: NaN e infinito não existem em JSON, mas texto no lugar de número sim
    for (k in o) if (typeof o[k] === 'number' && !Number.isFinite(o[k])) return o.id + ': ' + k + ' não é número';
    return '';
  }

  /** Põe uma lista na tabela, por cima do que já houver com o mesmo id. Devolve quantos entraram. */
  function por(nome, lista) {
    if (!Array.isArray(lista)) { avisar(nome + ': não é uma lista'); return 0; }
    var T = tabela(nome), vistos = Object.create(null), n = 0;
    for (var i = 0; i < lista.length; i++) {
      var o = lista[i], d = defeito(nome, o);
      if (!d && vistos[o.id]) d = o.id + ': id repetido';
      if (d) { avisar(nome + ': ' + d); continue; }
      vistos[o.id] = 1; n++;
      var velho = T.ids[o.id];
      if (velho) for (var k in o) velho[k] = o[k];
      else { T.ids[o.id] = o; T.lista.push(o); }
    }
    return n;
  }

  /** Referências entre tabelas: munição das armas, itens do saque e o que um item devolve ou vira. */
  function conferirReferencias() {
    if (!tabelas.itens || !tabelas.armas) return;
    function existe(id) { return !!(tabelas.itens.ids[id] || tabelas.armas.ids[id]); }
    (tabelas.saque ? tabelas.saque.lista : []).forEach(function (s) {
      s.tabela.forEach(function (l) { if (!existe(l[0])) avisar('saque: ' + s.id + ' sorteia o item desconhecido ' + l[0]); });
      (s.partes || []).forEach(function (p) { p.forEach(function (l) { if (!existe(l[0])) avisar('saque: ' + s.id + ' garante o item desconhecido ' + l[0]); }); });
    });
    tabelas.itens.lista.forEach(function (o) {
      var u = o.uso || {};
      ['devolve', 'com', 'vira'].forEach(function (k) { if (u[k] && !existe(u[k])) avisar('itens: ' + o.id + ' cita o item desconhecido ' + u[k]); });
    });
    (tabelas.receitas ? tabelas.receitas.lista : []).forEach(function (r) {
      r.usa.concat([r.da], r.ferramenta ? [[r.ferramenta, 1]] : []).forEach(function (p) { if (!existe(p[0])) avisar('receitas: ' + r.id + ' cita o item desconhecido ' + p[0]); });
    });
    (tabelas.pecas ? tabelas.pecas.lista : []).forEach(function (q) { q.custo.forEach(function (p) { if (!existe(p[0])) avisar('pecas: ' + q.id + ' cita o item desconhecido ' + p[0]); }); });
    for (var i = 0; i < tabelas.armas.lista.length; i++) {
      var m = tabelas.armas.lista[i].municao;
      if (m && !tabelas.itens.ids[m]) avisar('armas: ' + tabelas.armas.lista[i].id + ' usa a munição desconhecida ' + m);
    }
  }

  /** Lê todas as tabelas embutidas. A promessa SEMPRE cumpre (com false se alguma falhou). */
  function carregar() {
    if (promessa) return promessa;
    var embutidos = Ativos.lista(), fila = [];
    Object.keys(ESQUEMAS).forEach(function (nome) {
      var arquivo = 'dados/' + nome + '.json';
      if (embutidos.indexOf(arquivo) < 0) return;
      fila.push(Ativos.json(arquivo).then(function (l) { por(nome, l); carregadas++; return true; })
        .catch(function (e) { avisar(nome + ': ' + (e && e.message ? e.message : e)); return false; }));
    });
    promessa = Promise.all(fila).then(function (r) {
      conferirReferencias();
      Eventos.emitir('dados-prontos', carregadas, 0, 0, '');
      return r.indexOf(false) < 0;
    }).catch(function () { return false; });
    return promessa;
  }

  por('armas', PADRAO.armas);
  por('afogados', PADRAO.afogados);
  por('veiculos', PADRAO.veiculos);
  // Começa sozinho assim que o script inteiro rodou (Ativos vem depois deste arquivo).
  Promise.resolve().then(carregar).catch(function (e) { avisar(e && e.message ? e.message : String(e)); });

  function um(nome, id) { var T = tabelas[nome]; return (T && T.ids[id]) || null; }
  return {
    carregar: carregar,
    arma: function (id) { return um('armas', id); },
    afogado: function (id) { return um('afogados', id); },
    /** A arma também é item: sem linha própria em itens.json, devolve a da tabela de armas. */
    item: function (id) { return um('itens', id) || um('armas', id); },
    receita: function (id) { return um('receitas', id); },
    veiculo: function (id) { return um('veiculos', id); },
    peca: function (id) { return um('pecas', id); },
    saque: function (id) { return um('saque', id); },
    lista: function (nome) { return tabelas[nome] ? tabelas[nome].lista : []; },
    get prontas() { return carregadas; }, get avisos() { return avisos; },
  };
})();
