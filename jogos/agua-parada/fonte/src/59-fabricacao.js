// Fabricação: as receitas de receitas.json e a conta de fazer cada uma. Números: plano/30-sistemas.md §10.
// Quem desenha é a Mochila (74, aba Fabricar). A mochila aberta para o mundo, então fazer é na hora: o que passa é o
// relógio do jogo (1 s da receita = 1 min no vale), com a fome e a sede desse tempo.
//
// Nada se perde: antes de gastar, confere-se que o resultado cabe com os ingredientes já fora da mochila.
// A base entra pelo contrato (50 §4.3.1): `Base` conta e gasta o que está nos baús do terreno, `Estruturas` diz que
// bancada está a até 3 m. Sem elas só há as receitas de mão.
var Fabricacao = (function () {
  var ABAS = ['agua-e-comida', 'remedio', 'material', 'equipamento', 'arma', 'municao'];
  var PERSEGUE = 15, FOME = 1.5, SEDE = 2.5;     // metros; pontos por minuto parado, os mesmos do 52-sobrevivencia
  var perto = { maos: true, fogueira: false, bancada: false, 'bancada-mecanica': false, gerador: false };
  var lote = -1, falso = null;                   // `falso`: base e estruturas de mentira, só nos testes
  var faltam = [], saem = [], doBau = [];        // rascunhos

  function base() { return falso ? falso.Base : typeof Base !== 'undefined' ? Base : null; }
  function estruturas() { return falso ? falso.Estruturas : typeof Estruturas !== 'undefined' ? Estruturas : null; }
  /** Quem chegou ao fim da história que já existe tem todas as receitas: nada espera por um capítulo que ainda não se joga. */
  function capitulo() { return typeof Historia !== 'undefined' && Number.isFinite(Historia.capitulo) && !Historia.tem('fim-por-ora') ? Historia.capitulo : 6; }

  /** Vê onde se está: terreno e bancadas em volta. A tela chama ao abrir; `falta` e `fazer`, sempre. */
  function olhar() {
    var p = Jogador.pos, B = base(), E = estruturas(), q = E && E.bancadas ? E.bancadas(p.x, p.z) : null;
    lote = B && B.loteEm ? B.loteEm(p.x, p.z) : -1;
    perto.fogueira = !!(q && q.fogueira); perto.bancada = !!(q && q.bancada); perto['bancada-mecanica'] = !!(q && q['bancada-mecanica']); perto.gerador = !!(q && q.gerador);
    return perto;
  }
  /** Quantos há para usar: na mochila e, dentro de um terreno, nos baús dele. */
  function tem(id) { return lote >= 0 ? Math.max(base().conta(id), Inventario.conta(id)) : Inventario.conta(id); }
  function emPerigo() { return typeof Afogados !== 'undefined' && Afogados.perseguindo > 0 && Afogados.perto(Jogador.pos.x, Jogador.pos.z, PERSEGUE) > 0; }

  /** Arremessável ainda não se joga (56-armas): a receita só aparece quando houver `Armas.arremessar`. */
  function semUso(id) { var A = Dados.arma(id); return !!A && A.tipo === 'arremesso' && typeof Armas.arremessar !== 'function'; }
  function lista(aba) {
    var c = capitulo();
    return Dados.lista('receitas').filter(function (r) { return (!aba || r.aba === aba) && r.cap <= c && !semUso(r.da[0]); });
  }
  /** Quantas vezes os ingredientes dão, sem olhar bancada nem ferramenta. */
  function quantas(R) {
    var n = 9999, i;
    for (i = 0; i < R.usa.length; i++) n = Math.min(n, Math.floor(tem(R.usa[i][0]) / R.usa[i][1]));
    return Inventario.ehArma(R.da[0]) ? Math.min(n, 1) : n;      // só se carrega uma arma de cada
  }
  /** O que sai da mochila (`saem`) e o que sai dos baús (`doBau`): primeiro o que se carrega, que assim sobra lugar. */
  function repartir(R) {
    saem.length = 0; doBau.length = 0;
    for (var i = 0; i < R.usa.length; i++) {
      var id = R.usa[i][0], q = R.usa[i][1], m = Math.min(q, Inventario.conta(id));
      if (m > 0) saem.push([id, m]);
      if (q > m) doBau.push([id, q - m]);
    }
  }
  /** '' = dá para fazer agora. Senão: 'desconhecida', 'perigo', 'bancada', 'ferramenta', 'vestido', 'itens', 'ja-tem', 'peso', 'espaco'. */
  function motivo(R) {
    var i, p;
    if (!R || R.cap > capitulo()) return 'desconhecida';
    if (emPerigo()) return 'perigo';
    if (!perto[R.bancada]) return 'bancada';
    if (R.ferramenta && tem(R.ferramenta) < 1) return 'ferramenta';
    faltam.length = 0; p = '';
    for (i = 0; i < R.usa.length; i++) if (tem(R.usa[i][0]) < R.usa[i][1]) { faltam.push(R.usa[i]); if (R.usa[i][1] === 1 && Inventario.vestido(R.usa[i][0])) p = 'vestido'; }
    if (faltam.length) return p && faltam.length === 1 ? p : 'itens';
    if (Inventario.ehArma(R.da[0]) && Inventario.conta(R.da[0]) > 0) return 'ja-tem';
    repartir(R);
    return Inventario.cabeTrocando(R.da[0], saem) < R.da[1] ? Inventario.motivo || 'peso' : '';
  }
  function falta(id) { olhar(); return motivo(Dados.receita(id)); }
  /** Segundos da receita (= minutos no relógio do vale). O gerador ligado dobra a bancada mecânica. */
  function tempo(R) { return R.bancada === 'bancada-mecanica' && perto.gerador ? R.tempo / 2 : R.tempo; }

  /** Faz 1. Devolve 'feito' ou o motivo de não ter feito (e aí nada mudou). */
  function fazer(id) {
    olhar();
    var R = Dados.receita(id), m = motivo(R), i, n, s;
    if (m) return m;
    // a mochila primeiro: assim o que a Base gastar depois só pode vir dos baús
    for (i = 0; i < saem.length; i++) Inventario.remover(saem[i][0], saem[i][1]);
    if (doBau.length && !base().gastar(doBau)) { for (i = 0; i < saem.length; i++) Inventario.devolver(saem[i][0], saem[i][1]); return 'itens'; }
    n = Inventario.adicionar(R.da[0], R.da[1], 'fabricar', 0);      // arma sai inteira e descarregada
    if (n < R.da[1]) Saque.soltar(Jogador.pos.x, Jogador.pos.z, R.da[0], R.da[1] - n);   // não deve acontecer: se acontecer, está no chão
    s = tempo(R);
    if (typeof Clima !== 'undefined') Clima.avancar(s / 60);
    var k = Sobrevivencia.dificuldade.fome * s / 60;
    Sobrevivencia.consumir({ fome: -FOME * k, sede: -SEDE * k * (Sobrevivencia.tem('enjoo') > 0 ? 2 : 1) });
    return 'feito';
  }

  /** O modo construção daqui: '' fora de terreno, 'pode' ou 'martelo' (falta o martelo na mochila). */
  function obra() { var B = base(); return !B || !B.entrar || lote < 0 ? '' : Inventario.conta('martelo') > 0 ? 'pode' : 'martelo'; }

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.fabricacao = {
    /** Base e Estruturas de mentira ({ Base, Estruturas }); null volta às de verdade. */
    dubles: function (d) { falso = d; olhar(); }, falta: falta, fazer: fazer, obra: function () { olhar(); return obra(); },
    lista: function (aba) { return JSON.parse(JSON.stringify(lista(aba))); }, tempo: function (id) { olhar(); return tempo(Dados.receita(id)); }, quantas: function (id) { olhar(); return quantas(Dados.receita(id)); },
    item: function (id) { return Dados.item(id); },
  };

  return {
    ABAS: ABAS, lista: lista, falta: falta, fazer: fazer, olhar: olhar, motivo: motivo, quantas: quantas, tem: tem, tempo: tempo, obra: obra,
    entrarNaObra: function () { base().entrar(); },
    /** true dentro de um terreno: os baús dele entram na conta. */
    get comBaus() { return lote >= 0; },
  };
})();
