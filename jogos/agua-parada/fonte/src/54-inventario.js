// Inventário: o que se carrega. Peso, pilhas, usar, largar, vestir, equipar e a mochila caída na morte.
// Números: plano/30-sistemas.md §5 e §6. Quem desenha é a Mochila (74); quem acha no mundo é o Saque (68).
//
// Uma fonte só da verdade para cada coisa:
//   munição         a reserva de `Armas`: o que está na mochila É a reserva. Aqui só se lê (darMunicao(id, 0))
//   arma nos 4 atalhos   `Armas.atalho(i)`; o pente de cada arma também é de lá, mesmo com ela guardada
//   o resto, e as armas fora dos atalhos   `I.n`, contado por id (as pilhas são só desenho: conta ÷ tamanho da pilha)
var Inventario = (function () {
  var LIMITE = 20, ESPACOS = 30, TETO = 1.2, PERTO = 25;   // kg, pilhas, vezes o limite, metros de um Afogado
  var LUGARES = ['mochila', 'tronco', 'cabeca', 'pes', 'capa'];
  var MUNICOES = ['municao-9mm', 'municao-38', 'cartucho-12', 'municao-556', 'municao-762', 'virote', 'combustivel-de-lanca', 'granada-40'];
  var ORDEM = ['arma', 'municao', 'comida', 'agua', 'remedio', 'roupa', 'ferramenta', 'chave', 'peca', 'material'];
  var DURA = { leve: 0, normal: 3, dura: 1 };              // dias que a mochila caída espera (30 §12.2); 0 = não cai
  var SOA = { comer: 1, beber: 1, curar: 1, juntar: 1 };

  var I = { n: Object.create(null), ordem: [], vestido: {}, caida: null, peso: 0, limite: LIMITE, dano: 1, relogio: 0, motivo: '', pesado: false, conferir: false };
  var U = { id: '', t: 0, dura: 0 };                       // item sendo usado com o mundo andando (Afogado por perto)

  function som(nome, v) { if (typeof Som !== 'undefined') Som.tocar(nome, v === undefined ? 1 : v); }
  function item(id) { return Dados.item(id); }
  function ehMunicao(id) { return MUNICOES.indexOf(id) >= 0; }
  function ehArma(id) { var D = Dados.arma(id); return !!D && D.tipo !== 'arremesso'; }
  function categoria(id) { return Dados.arma(id) ? 'arma' : ehMunicao(id) ? 'municao' : (item(id) || { cat: 'material' }).cat; }
  function pilhaDe(D) { return D.pilha > 0 ? D.pilha : D.tipo === 'arremesso' ? 5 : 1; }
  function deJogar(id) { var D = Dados.arma(id); return !!D && D.tipo === 'arremesso'; }   // no atalho é só um apontador: a quantidade fica em `I.n`
  function atalhoDe(id) { for (var i = 0; i < 4; i++) if (Armas.atalho(i) === id) return i; return -1; }
  function conta(id) {
    if (ehMunicao(id)) return Armas.darMunicao(id, 0);
    return (I.n[id] || 0) + (ehArma(id) && atalhoDe(id) >= 0 ? 1 : 0);
  }

  // ── peso e espaço ────────────────────────────────────────────────────────────────────────
  function pesar() {
    var p = 0, i, D, id, n;
    for (i = 0; i < I.ordem.length; i++) { D = item(I.ordem[i]); if (D) p += D.peso * I.n[I.ordem[i]]; }
    for (i = 0; i < MUNICOES.length; i++) { n = Armas.darMunicao(MUNICOES[i], 0); if (n > 0 && (D = item(MUNICOES[i]))) p += D.peso * n; }
    for (i = 0; i < 4; i++) { id = Armas.atalho(i); D = id && !deJogar(id) ? item(id) : null; if (D) p += D.peso; }
    I.limite = LIMITE; I.dano = 1;
    for (i = 0; i < LUGARES.length; i++) {
      id = I.vestido[LUGARES[i]]; D = id ? item(id) : null;
      if (!D) continue;
      p += D.peso * 0.5;                                   // roupa vestida pesa a metade
      if (D.bonus && D.bonus.carga) I.limite += D.bonus.carga;
      if (D.bonus && D.bonus.dano) I.dano *= D.bonus.dano;
    }
    I.peso = Math.round(p * 1000) / 1000;
    return I.peso;
  }
  function espacosUsados() {
    var n = 0, i, D, q;
    for (i = 0; i < I.ordem.length; i++) { D = item(I.ordem[i]); if (D && D.peso > 0) n += Math.ceil(I.n[I.ordem[i]] / pilhaDe(D)); }
    for (i = 0; i < MUNICOES.length; i++) { q = Armas.darMunicao(MUNICOES[i], 0); if (q > 0 && (D = item(MUNICOES[i]))) n += Math.ceil(q / pilhaDe(D)); }
    return n;
  }
  /** Quantos de `id` ainda cabem. Diz em `motivo` o que falta: 'peso' ou 'espaco'. */
  function cabe(id) {
    var D = item(id);
    I.motivo = '';
    if (!D) return 0;
    if (!(D.peso > 0)) return 9999;
    var porPeso = Math.max(0, Math.floor((I.limite * TETO - pesar()) / D.peso + 1e-6));
    var P = pilhaDe(D), tem = ehMunicao(id) ? conta(id) : I.n[id] || 0, sobra = Math.ceil(tem / P) * P - tem;
    var porEspaco = Math.max(0, sobra + (ESPACOS - espacosUsados()) * P);
    if (ehArma(id) && atalhoDe(null) >= 0) porEspaco = Math.max(1, porEspaco);
    I.motivo = porPeso <= porEspaco ? 'peso' : 'espaco';
    return Math.min(porPeso, porEspaco);
  }

  // ── entrar e sair ────────────────────────────────────────────────────────────────────────
  function por(id, n) { if (!I.n[id]) { I.n[id] = 0; I.ordem.push(id); } I.n[id] += n; }
  function tirar(id, n) {
    I.n[id] -= n;
    if (I.n[id] <= 0) { delete I.n[id]; I.ordem.splice(I.ordem.indexOf(id), 1); }
  }
  /** Atalho que aponta para algo que se joga e já não há: esvazia. */
  function soltos() { for (var i = 0; i < 4; i++) { var id = Armas.atalho(i); if (id && deJogar(id) && !(I.n[id] > 0)) Armas.acabou(id); } }
  /** O primeiro de cada um vai para o último atalho livre fora da mão; dois tipos no máximo, que arma também precisa de lugar. */
  function apontarAtalho(id) {
    var n = 0, i; if (atalhoDe(id) >= 0) return;
    for (i = 0; i < 4; i++) if (Armas.atalho(i) && deJogar(Armas.atalho(i))) n++;
    for (i = 3; i >= 0 && n < 2; i--) if (Armas.apontar(i, id)) return;
  }
  /**
   * Guarda `qtd` de `id` e devolve quanto coube. Arma vai para um atalho livre, senão para a mochila; `balas`
   * é o que veio no pente. `origem` 'silencio' não avisa o HUD. O que não coube fica com quem chamou.
   */
  function adicionar(id, qtd, origem, balas) {
    var D = item(id), n = Number.isFinite(qtd) ? Math.floor(qtd) : 0;
    if (!D || n <= 0) return 0;
    if (ehArma(id)) {
      if (conta(id) > 0) { I.motivo = 'ja-tem'; return 0; }
      if (cabe(id) < 1) return 0;
      n = 1;
      var b = Number.isFinite(balas) ? Math.floor(balas) : 0;
      if (atalhoDe(null) >= 0) Armas.dar(id, b);
      else { b -= noPenteDe(id); por(id, 1); if (b > 0) Armas.darMunicao(id, b); }   // guardada, não tem pente à mão: as balas vão para a reserva (menos as que o pente dela ainda conta)
    } else {
      n = Math.min(n, cabe(id));
      if (n <= 0) return 0;
      if (ehMunicao(id)) Armas.darMunicao(id, n); else { por(id, n); if (deJogar(id)) apontarAtalho(id); }
    }
    pesar();
    if (origem !== 'silencio') Eventos.emitir('item-pego', id, n, 0, origem || '');
    return n;
  }
  function remover(id, qtd) {
    var n = Number.isFinite(qtd) ? Math.floor(qtd) : 1;
    if (n <= 0) return true;
    if (ehMunicao(id)) { if (conta(id) < n) return false; Armas.darMunicao(id, -n); pesar(); return true; }
    if (!(I.n[id] >= n)) return false;
    tirar(id, n); soltos(); pesar();
    return true;
  }

  // ── trocar uma coisa por outra (fabricar, baú) ───────────────────────────────────────────
  /** Quantos de `id` caberiam se os pares `saem` ([[id, n], …]) já tivessem saído. Não mexe em nada; `motivo` como em `cabe`. */
  function cabeTrocando(id, saem) {
    var antes = I.ordem.slice(), i, q, m;
    for (i = 0; i < saem.length; i++) if (saem[i][1] > 0) tirar(saem[i][0], saem[i][1]);
    q = cabe(id); m = I.motivo;
    for (i = 0; i < saem.length; i++) if (saem[i][1] > 0) por(saem[i][0], saem[i][1]);
    I.ordem = antes; pesar(); I.motivo = m;
    return q;
  }
  /** Desfaz um `remover`: volta sem perguntar se cabe, porque estava aqui. */
  function devolver(id, n) { if (ehMunicao(id)) Armas.darMunicao(id, n); else por(id, n); pesar(); }
  function noPenteDe(id) { var D = Dados.arma(id); return ehArma(id) && D.tipo === 'fogo' ? Math.max(0, Armas.balas(id) - (D.municao ? conta(D.municao) : 0)) : 0; }
  /** Tira `q` da mochila ou do atalho, sem pôr em lugar nenhum. */
  function sair(id, q) {
    var a = ehArma(id) ? atalhoDe(id) : -1;
    if (a >= 0) { if (!Armas.porAtalho(a, null)) return false; } else if (ehMunicao(id)) Armas.darMunicao(id, -q); else { tirar(id, q); soltos(); }
    pesar();
    return true;
  }
  /**
   * Entrega `n` de `id` a quem chamou (o baú). Devolve null ou o par pronto para guardar: [id, n] e, em arma de fogo
   * com bala no pente, [id, 1, balas]. `Armas.porBalas` esvazia o pente que ficou com o nome dela.
   */
  function entregar(id, n) {
    if (!podeLargar(id)) return null;
    var q = limitar(Number.isFinite(n) ? Math.floor(n) : 1, 1, conta(id)), b = noPenteDe(id);
    if (!sair(id, q)) return null;
    if (b > 0 && typeof Armas.porBalas === 'function') Armas.porBalas(id, 0);
    return b > 0 ? [id, 1, b] : [id, q];
  }

  // ── usar ─────────────────────────────────────────────────────────────────────────────────
  function emPerigo() { return typeof Afogados !== 'undefined' && Afogados.perto(Jogador.pos.x, Jogador.pos.z, PERTO) > 0; }
  /** '' = pode usar; senão o motivo: 'sem-uso', 'nao-tem', 'nao-precisa', 'falta-suja'. */
  function impedimento(id) {
    var D = item(id), u = D && D.uso;
    if (!u || u.tipo === 'encaixar') return 'sem-uso';
    if (!(I.n[id] > 0)) return 'nao-tem';
    if (u.tipo === 'vestir') return '';
    if (u.tipo === 'juntar') return I.n[u.com] > 0 ? '' : 'falta-suja';
    return Sobrevivencia.ajudaria(u) ? '' : 'nao-precisa';
  }
  /** Segundos que o uso toma do jogador agora: 0 em calma (a mochila para o mundo), o tempo da tabela com Afogado por perto. */
  function demora(id) { var u = (item(id) || {}).uso; return u && u.tipo === 'curar' && u.tempo > 0 && emPerigo() ? u.tempo : 0; }
  function aplicar(id, jaSoou) {
    var u = item(id).uso;
    if (u.tipo === 'juntar') { tirar(u.com, 1); por(u.vira, 1); } else Sobrevivencia.consumir(u);
    tirar(id, 1);
    if (u.devolve) por(u.devolve, 1);
    pesar();
    if (!SOA[u.tipo]) som('pegar'); else if (u.tipo === 'juntar') som('despejar'); else if (!jaSoou && !Jogador.vaiMostrar()) som(SonsDeUso.curto(id, u.tipo));   // quem mostra o gesto soa com ele
    Eventos.emitir('item-usado', id, 1, 0, u.tipo);
  }
  /** Usa 1. Devolve 'feito', 'andamento' (vai levar tempo, com o mundo andando) ou o impedimento. */
  function usar(id) {
    var m = impedimento(id), d;
    if (m) return m;
    if (item(id).uso.tipo === 'vestir') return vestir(id) ? 'feito' : 'nao-tem';
    d = demora(id);
    if (d > 0) { U.id = id; U.t = 0; U.dura = d; if (!Jogador.vaiMostrar()) som('curativo', 0.8); return 'andamento'; }
    aplicar(id);
    return 'feito';
  }
  function cancelarUso() {
    if (!U.id) return;
    U.id = ''; Hud.progresso(-1);
    som('cancelar', 0.7); Hud.aviso(t('cancelado'), 1.4);
  }
  Eventos.ouvir('dano-jogador', function (q, x, z, tipo) { if (U.id && tipo !== 'queda') cancelarUso(); });

  // ── vestir ───────────────────────────────────────────────────────────────────────────────
  function vestir(id) {
    var D = item(id);
    if (!D || !D.lugar || !(I.n[id] > 0)) return false;
    var velho = I.vestido[D.lugar];
    tirar(id, 1);
    if (velho) por(velho, 1);
    I.vestido[D.lugar] = id;
    pesar(); som('pegar');
    return true;
  }
  function despir(lugar) {
    var id = I.vestido[lugar];
    if (!id) return false;
    delete I.vestido[lugar]; por(id, 1);
    pesar(); som('largar');
    return true;
  }
  function vestido(id) { var D = item(id); return !!D && !!D.lugar && I.vestido[D.lugar] === id; }

  // ── armas nos atalhos ────────────────────────────────────────────────────────────────────
  // `Armas.porAtalho(i, id | null)` escolhe o atalho. Sem ela vale `Armas.dar`: vai para um atalho livre ou para o da mão.
  function escolhe() { return typeof Armas.porAtalho === 'function'; }
  function naMao() { return Armas.equipada; }
  /** Põe a arma na mão ou no atalho `vaga` (0 a 3). A que estava ali volta para a mochila. */
  function equipar(id, vaga) {
    if (!Dados.arma(id) || conta(id) < 1) return false;
    var de = atalhoDe(id), i, sai = null, antes;
    if (de >= 0 && !(vaga >= 0 && escolhe())) return Armas.equipar(id);
    if (escolhe()) {
      if (!(vaga >= 0 && vaga < 4)) { vaga = atalhoDe(null); if (vaga < 0) vaga = Math.max(0, atalhoDe(naMao())); }
      if (vaga === de) return true;
      sai = Armas.atalho(vaga);
      if (!Armas.porAtalho(vaga, id)) return false;
      if (de >= 0) sai = null;                              // trocaram de lugar entre si
    } else {
      antes = [Armas.atalho(0), Armas.atalho(1), Armas.atalho(2), Armas.atalho(3)];
      if (!Armas.dar(id, 0)) return false;
      for (i = 0; i < 4; i++) if (antes[i] && atalhoDe(antes[i]) < 0) sai = antes[i];
    }
    if (de < 0 && !deJogar(id)) tirar(id, 1);
    if (sai && !deJogar(sai)) por(sai, 1);
    pesar(); som('pegar');
    return true;
  }
  /** Tira a arma do atalho e guarda na mochila. */
  function guardar(i) {
    var id = Armas.atalho(i);
    if (id && deJogar(id)) { Armas.porAtalho(i, null); som('largar'); return true; }
    if (!id || !escolhe() || espacosUsados() >= ESPACOS || !Armas.porAtalho(i, null)) return false;
    por(id, 1); pesar(); som('largar');
    return true;
  }

  // ── largar e morrer ──────────────────────────────────────────────────────────────────────
  function podeLargar(id) { var D = item(id); return !!D && !D.fixo && conta(id) > 0 && !(ehArma(id) && atalhoDe(id) >= 0 && !escolhe()); }
  /** Larga `n` aos pés, num saco que se pega de volta. Devolve quantos foram. */
  function largar(id, n) {
    if (!podeLargar(id)) return 0;
    var q = limitar(Number.isFinite(n) ? Math.floor(n) : 1, 1, conta(id));
    if (!sair(id, q)) return 0;
    Saque.soltar(Jogador.pos.x, Jogador.pos.z, id, q);
    som('largar');
    return q;
  }
  /** Na morte (normal e dura) cai tudo menos o vestido, os atalhos e o que não se perde. Morrer de novo apaga a anterior. */
  Eventos.ouvir('jogador-morto', function (x, z) {
    U.id = ''; Hud.progresso(-1);
    if (!DURA[Sobrevivencia.dificuldade.nome]) return;
    var L = [], i, id, n;
    for (i = I.ordem.length - 1; i >= 0; i--) { id = I.ordem[i]; if (item(id) && item(id).fixo) continue; L.push([id, I.n[id]]); tirar(id, I.n[id]); }
    for (i = 0; i < MUNICOES.length; i++) { n = conta(MUNICOES[i]); if (n > 0) { L.push([MUNICOES[i], n]); Armas.darMunicao(MUNICOES[i], -n); } }
    soltos();
    if (L.length) I.caida = { x: Math.round(x * 10) / 10, y: Math.round(Colisao.pisoEm(x, z, Jogador.pos.y + 0.5) * 10) / 10, z: Math.round(z * 10) / 10, dia: Jogo.relogio.dia, itens: L };
    pesar();
  });
  function venceuCaida() { return !!I.caida && Jogo.relogio.dia > I.caida.dia + (DURA[Sobrevivencia.dificuldade.nome] || 3) + 1; }   // +1: a morte já pula um dia

  // ── a lista que a tela mostra ────────────────────────────────────────────────────────────
  /** Uma entrada por pilha: { id, n, cat, atalho (0-3 ou -1), vestido }. Só para telas: aloca. */
  function pilhas() {
    var L = [], i, id, q, P, D;
    function empilhar(id, q) { D = item(id); if (!D) return; P = pilhaDe(D); var a = deJogar(id) ? atalhoDe(id) : -1; while (q > 0) { L.push({ id: id, n: Math.min(q, P), cat: categoria(id), atalho: a, vestido: false }); q -= P; } }
    for (i = 0; i < 4; i++) if ((id = Armas.atalho(i)) && !deJogar(id)) L.push({ id: id, n: 1, cat: 'arma', atalho: i, vestido: false });
    for (i = 0; i < I.ordem.length; i++) empilhar(I.ordem[i], I.n[I.ordem[i]]);
    for (i = 0; i < MUNICOES.length; i++) if ((q = conta(MUNICOES[i])) > 0) empilhar(MUNICOES[i], q);
    for (i = 0; i < LUGARES.length; i++) if ((id = I.vestido[LUGARES[i]])) L.push({ id: id, n: 1, cat: 'roupa', atalho: -1, vestido: true });
    L.forEach(function (e, k) { e.k = ORDEM.indexOf(e.cat) * 100 + k; });
    return L.sort(function (a, b) { return a.k - b.k; });
  }

  // ── sistema ──────────────────────────────────────────────────────────────────────────────
  function zerar() {
    I.n = Object.create(null); I.ordem = []; I.vestido = {}; I.caida = null; I.relogio = 0; I.pesado = false; U.id = '';
  }
  function limpo(L) {   // [[id, n], ...] de um save: só o que tem cara de item e de número
    var r = [];
    if (Array.isArray(L)) L.forEach(function (e) { if (Array.isArray(e) && typeof e[0] === 'string' && /^[a-z0-9-]{2,32}$/.test(e[0]) && Number.isFinite(e[1]) && e[1] >= 1 && r.length < 140) r.push([e[0], limitar(Math.floor(e[1]), 1, 9999)]); });
    return r;
  }
  Sistemas.registrar({
    nome: 'inventario', ordem: 54,
    novaPartida: zerar,
    atualizar: function (dt) {
      if (U.id) {
        U.t += dt;
        Hud.progresso(Math.min(1, U.t / U.dura), t('usandoItem'), U.id);
        if (U.t >= U.dura) { var id = U.id; U.id = ''; Hud.progresso(-1); if (!impedimento(id)) aplicar(id, true); }
      }
      I.relogio -= dt;
      if (I.relogio > 0) return;
      I.relogio = 0.5;
      if (I.conferir) { I.conferir = false; for (var k = I.ordem.length - 1; k >= 0; k--) if (ehArma(I.ordem[k]) && atalhoDe(I.ordem[k]) >= 0) tirar(I.ordem[k], I.n[I.ordem[k]]); }
      soltos();
      pesar();
      if (I.peso > I.limite && !I.pesado) { I.pesado = true; Hud.aviso(t('pesado'), 3); } else if (I.peso <= I.limite) I.pesado = false;
      if (venceuCaida()) I.caida = null;
    },
    salvar: function () {
      var d = { i: I.ordem.map(function (id) { return [id, I.n[id]]; }), r: I.vestido };
      if (I.caida) d.c = I.caida;
      return d;
    },
    carregar: function (d) {
      zerar();
      if (d && typeof d === 'object') {
        limpo(d.i).forEach(function (e) { if (!ehMunicao(e[0])) por(e[0], ehArma(e[0]) ? 1 : e[1]); });
        if (d.r && typeof d.r === 'object') LUGARES.forEach(function (l) { var id = d.r[l], D = typeof id === 'string' ? item(id) : null; if (D && D.lugar === l) I.vestido[l] = id; });
        var c = d.c;
        if (c && Number.isFinite(c.x) && Number.isFinite(c.z) && Number.isFinite(c.dia)) { c.itens = limpo(c.itens); if (!Number.isFinite(c.y)) c.y = Mundo.altura(c.x, c.z); if (c.itens.length) I.caida = c; }
      }
      I.conferir = true;     // as Armas carregam depois: arma repetida (na mochila e no atalho) sai no 1º passo
    },
  });
  Eventos.ouvir('dados-prontos', function () { pesar(); });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.inventario = {
    dar: function (id, n, balas) { return adicionar(id, n === undefined ? 1 : n, 'teste', balas); }, remover: remover, conta: conta, cabe: cabe, usar: usar, largar: largar, equipar: equipar, guardar: guardar, vestir: vestir, despir: despir,
    esvaziar: function () { zerar(); MUNICOES.forEach(function (m) { Armas.darMunicao(m, -conta(m)); }); pesar(); },
    estado: function () { pesar(); return JSON.parse(JSON.stringify({ peso: I.peso, limite: I.limite, espacos: espacosUsados(), n: I.n, vestido: I.vestido, caida: I.caida, motivo: I.motivo, usando: U.id, escolheAtalho: escolhe(), dano: I.dano })); },
    pilhas: pilhas, balas: function (id) { return Armas.balas(id); }, temPorBalas: function () { return typeof Armas.porBalas === 'function'; },
  };

  return {
    adicionar: adicionar, remover: remover, devolver: devolver, entregar: entregar, cabeTrocando: cabeTrocando, pilhaDe: function (id) { var D = item(id); return D ? pilhaDe(D) : 1; }, ORDEM: ORDEM, conta: conta, cabe: cabe, usar: usar, impedimento: impedimento, demora: demora, largar: largar, podeLargar: podeLargar,
    equipar: equipar, guardar: guardar, vestir: vestir, despir: despir, vestido: vestido, pilhas: pilhas, categoria: categoria, atalhoDe: atalhoDe, ehArma: ehArma, /** Arma ou coisa de jogar: o que cabe num atalho. */ vaiNaMao: function (id) { return !!Dados.arma(id); }, pesar: pesar,
    LUGARES: LUGARES, ESPACOS: ESPACOS, cancelarUso: cancelarUso,
    /** true se dá para escolher o atalho e guardar arma na mochila (precisa de `Armas.porAtalho`). */
    get escolheAtalho() { return escolhe(); },
    get peso() { return I.peso; }, get limite() { return I.limite; }, get espacos() { return espacosUsados(); }, get motivo() { return I.motivo; },
    /** Acima do limite: não corre e anda a 0,7 (o Jogador lê isto em `Sobrevivencia.passo`). */
    get sobrepeso() { return I.peso > I.limite; },
    get fatorDano() { return I.dano; }, get usando() { return U.id; }, get usandoDura() { return U.dura; },
    /** A mochila caída na morte, ou null: { x, y, z, dia, itens: [[id, n]] }. */
    get caida() { return I.caida; }, esquecerCaida: function () { I.caida = null; },
  };
})();
