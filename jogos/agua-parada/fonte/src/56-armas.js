// Armas: o que está na mão. Equipar pelos 4 atalhos, atirar, recarregar, bater, e a arma desenhada em
// 1ª pessoa (presa à câmera) e em 3ª (na mão do boneco). Números em ativos/dados/armas.json; regras em
// plano/30-sistemas.md §2 e §3. O tiro sai do raio de `Jogador.mira`: acerta o que está sob o retículo.
//
// Um caminho só para trocar: toque no atalho, teclas, roda do mouse e controle chamam `equipar`.
var Armas = (function () {
  var GRAU = Math.PI / 180, MAX_ALVOS = 40, VEZ = Jeito.ORDEM;
  var MAOS = { id: 'maos', nome: 'Mãos', tipo: 'corpo', dano: 5, golpe: 0.4, alcance: 1.2, arco: 60, folego: 5, barulho: 5 };
  var COMECO = { atalhos: ['pistola', 'pe-de-cabra', null, null], pente: { pistola: 12 }, reserva: { 'municao-9mm': 24 } };
  // a voz de cada arma (16-sons-de-arma.js) e o que muda de nome no mecanismo dela
  var TIRO = { pistola: 'tiro-pistola', revolver: 'tiro-revolver', submetralhadora: 'tiro-smg', escopeta: 'tiro-escopeta', 'arma-de-cano': 'tiro-cano', 'rifle-de-caca': 'tiro-rifle', fuzil: 'tiro-fuzil', besta: 'besta-solta', 'lanca-chamas': 'lanca-chamas', 'lanca-granadas': 'lanca-granada' };
  var CANO = { 'pente-sai': 'cano-abre', ferrolho: 'cano-fecha' }, PECA_DA = { revolver: { 'pente-sai': 'tambor-abre', 'pente-entra': 'tambor-fecha' }, 'arma-de-cano': CANO, 'lanca-granadas': CANO };
  var MANUAL = { escopeta: 'bomba', 'rifle-de-caca': 'ferrolho-rifle' };
  function peca(nome) { var L = PECA_DA[A.arma.id]; return L && L[nome] || nome; }
  var DESCE = 0.12, SOBE = 0.26, TROCA = DESCE + SOBE;     // trocar: a da mão desce, a outra sobe
  var CARREGA_EM = 0.6, PREPARO = 0.13, CONTATO = 0.11;   // golpe: segurar carrega; preparo mínimo; do alto até bater

  var A = {
    atalhos: [null, null, null, null], vaga: 0, arma: MAOS, pente: {}, reserva: {},
    empurra: 0, troca: 0, trocaVaga: -1, trocou: true, espera: 0, fila: 0, disparou: 9, rajada: 0,
    recarga: 0, recargaDe: 0, vazia: false, entrou: false, ciclo: 9, semCiclo: false, bombear: 0, mirando: false, mira: 0, guarda: 0, vazioDito: 0,
  };
  var G = { fase: 0, t: 0, dura: 0.4, carregado: false, bateu: false, trava: 0, lento: 1, lado: 1, mistura: 0, rebate: false, n: -1, qual: 0 };  // golpe: 0 nada, 1 preparo, 2 descida e volta
  // arremesso: 0 nada, 1 braço armado com o arco na tela, 2 soltou e volta. `espera`: cancelou, só recomeça num aperto novo
  var T = { fase: 0, t: 0, solta: false, saiu: false, espera: false, acabou: false }, ARMA = 0.26, SOLTA = 0.12, VOLTA = 0.5, deAntes = -1;
  var sorte = Sorte.de(56, 3, 9), precisao = 1;
  var _o = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Vector3(), _u = new THREE.Vector3(), _v = new THREE.Vector3();
  var parede = { x: 0, y: 0, z: 0, dist: 0, tipo: '', id: 0 }, alvo = { id: -1, dist: 0, parte: '', x: 0, y: 0, z: 0 };
  // soma do tiro por alvo: 8 chumbos no mesmo Afogado são UM golpe de 8 vezes o dano
  var somaDano = new Float32Array(MAX_ALVOS), somaParte = new Uint8Array(MAX_ALVOS), somaX = new Float32Array(MAX_ALVOS), somaY = new Float32Array(MAX_ALVOS), somaZ = new Float32Array(MAX_ALVOS);
  var PARTES = ['pernas', 'tronco', 'cabeca'], noArco = new Int16Array(3);

  /** Nome que o Som não conhece não toca nem quebra: devolve false. */
  function som(nome, v, x, z, op) { return !!nome && typeof Som !== 'undefined' && typeof Som.tocar === 'function' && Som.tocar(nome, v, x, z, op) === true; }
  var TOM = { tom: 1, atraso: 0 }, LAMINA = { facao: 1, machado: 1 }, NO_AR = { facao: 1.3, machado: 0.78, 'pe-de-cabra': 0.95, maos: 1.4 };   // lâmina leve assobia, a pesada ronca
  var NO_CHAO = { tom: 1, atraso: 0.5 };
  /** O latão que cai: só tilinta em chão duro, meio segundo depois. */
  function tilintar(tipo, n) {
    var p = Jogador.pos, chao = Jogador.pisaEm; if (chao !== 'asfalto' && chao !== 'piso' && chao !== 'madeira') return;
    NO_CHAO.atraso = 0.42 + Math.random() * 0.12; NO_CHAO.tom = tipo === 'longa' ? 0.85 : 1; som(tipo === 'cartucho' || tipo === 'granada' ? 'cartucho-cai' : 'capsula-cai', n > 1 ? 1 : 0.75, p.x + 0.5, p.z, NO_CHAO);
  }
  function morto() { return typeof Sobrevivencia !== 'undefined' && !!Sobrevivencia.morto; }
  function dados(id) { return id === 'maos' || !id ? MAOS : Dados.arma(id); }
  function gesto() { return GESTOS[A.arma.id] || (A.arma.tipo === 'fogo' ? GESTOS.fuzil : GESTOS.maos); }
  /** Silenciador improvisado na mochila: vai na ponta da pistola e da submetralhadora, e um dia entope. */
  function abafada(D) { return (D.id === 'pistola' || D.id === 'submetralhadora') && Inventario.conta('silenciador-improvisado') > 0; }
  function fogo() { return A.arma.tipo === 'fogo'; }
  function deJogar() { return A.arma.tipo === 'arremesso'; }
  function ehDeJogar(id) { var D = Dados.arma(id); return !!D && D.tipo === 'arremesso'; }
  function noPente() { var n = A.pente[A.arma.id]; return Number.isFinite(n) ? n : 0; }
  function naReserva(arma) { var n = A.reserva[arma.municao]; return Number.isFinite(n) ? n : 0; }

  // ── equipar e carregar ───────────────────────────────────────────────────────────────────
  function equiparVaga(i) {
    if (i < 0 || i > 3 || !A.atalhos[i] || !dados(A.atalhos[i])) return false;
    var destino = A.troca > 0 && !A.trocou ? A.trocaVaga : A.vaga;
    if (i === destino) return true;
    if (morto() || (G.fase === 2 && G.t < CONTATO) || (T.fase === 2 && !T.saiu)) return false;   // no meio da descida do golpe, não
    if (T.fase === 1) cancelarArremesso();
    if (A.troca > 0 && A.trocou) return false;                      // acabou de trocar: a arma ainda está subindo
    cancelarRecarga(); G.fase = 0; A.fila = 0;
    if (A.troca <= 0) { A.troca = TROCA; A.trocou = false; }
    A.trocaVaga = i; if (!ehDeJogar(A.arma.id) && A.arma !== MAOS) deAntes = A.vaga;   // para onde a mão volta quando acabar o que se joga
    som('trocar-arma', 0.8, Jogador.pos.x, Jogador.pos.z);
    return true;
  }
  function equipar(id) { return equiparVaga(A.atalhos.indexOf(id)); }
  /** Próxima (1) ou anterior (-1) arma nos atalhos, pulando os vazios. */
  function trocar(passo) {
    var de = A.troca > 0 && !A.trocou ? A.trocaVaga : A.vaga;
    for (var k = 1; k <= 4; k++) { var i = (de + passo * k + 8) % 4; if (A.atalhos[i]) return equiparVaga(i); }
    return false;
  }
  function porNaMao(i) {
    A.vaga = i; A.arma = dados(A.atalhos[i]) || MAOS; T.fase = 0; T.acabou = false; T.espera = true;
    if (deJogar() && typeof Arremesso !== 'undefined') Arremesso.ensinar();
    A.espera = 0; A.rajada = 0; vista.id = '';
    A.ciclo = 9; A.semCiclo = false; A.bombear = 0;
    vista.tiroT = 9; vista.k0 = 0; vista.rw = 0; vista.entradaT = 0; vista.gira = 0; vista.giraAlvo = 0;
  }
  /** Ganha a arma `id` num atalho livre (ou no da mão). Vem com `balas` no pente (padrão: cheio). */
  function dar(id, balas) {
    var D = Dados.arma(id);
    if (!D || D.tipo === 'arremesso') return false;
    if (A.atalhos.indexOf(id) < 0) { var i = A.atalhos.indexOf(null); if (i < 0) i = A.vaga; A.atalhos[i] = id; if (i === A.vaga) { cancelarRecarga(); porNaMao(i); } }   // a recarga da arma que saiu não passa para a nova
    if (D.tipo === 'fogo') A.pente[id] = Math.max(A.pente[id] || 0, limitar(Number.isFinite(balas) ? Math.floor(balas) : D.pente, 0, D.pente));
    return true;
  }
  /** Põe a arma `id` no atalho `i` (null esvazia). Se já estava em outro, os dois trocam de lugar. */
  function porAtalho(i, id) {
    if (!(i >= 0 && i < 4) || (id !== null && !Dados.arma(id))) return false;
    var de = id ? A.atalhos.indexOf(id) : -1, sai = A.atalhos[i];
    if (de >= 0) A.atalhos[de] = sai;
    A.atalhos[i] = id;
    cancelarRecarga(); A.troca = 0; A.trocou = true; G.fase = 0; A.fila = 0;
    if (id && Dados.arma(id).tipo === 'fogo' && !Number.isFinite(A.pente[id])) A.pente[id] = 0;
    if (i === A.vaga || de === A.vaga) { porNaMao(A.vaga); animar(0); }
    return true;
  }
  /** Aponta o atalho livre `i` para o que se joga, sem mexer no que a mão está fazendo. A quantidade é a da mochila. */
  function apontar(i, id) { if (A.atalhos[i] || i === A.vaga || !ehDeJogar(id)) return false; A.atalhos[i] = id; return true; }
  /** Acabou o que se joga: o atalho esvazia. No meio do arremesso, o braço termina o gesto antes. */
  function acabou(id) {
    var i = A.atalhos.indexOf(id); if (i < 0) return;
    A.atalhos[i] = null; if (A.arma.id !== id) return;
    if (T.fase === 2) T.acabou = true; else voltarMao();
  }
  /** A mão volta à arma de antes; sem ela, a qualquer outra; sem nenhuma, mãos vazias. */
  function voltarMao() {
    T.fase = 0; T.acabou = false; A.troca = 0; A.trocou = true;
    var i = deAntes >= 0 && A.atalhos[deAntes] ? deAntes : -1, k; for (k = 0; i < 0 && k < 4; k++) if (A.atalhos[k]) i = k;
    porNaMao(i < 0 ? A.vaga : i); if (i >= 0) A.troca = SOBE;
  }
  /** Munição para a reserva. `id` pode ser da arma ou da munição. Devolve o total na reserva. */
  function darMunicao(id, n) {
    var D = Dados.arma(id), m = D && D.municao ? D.municao : id;
    if (typeof m !== 'string' || !m || !Number.isFinite(n)) return 0;
    A.reserva[m] = limitar(Math.floor((A.reserva[m] || 0) + n), 0, 9999);
    return A.reserva[m];
  }
  function recarregar() {
    if (!fogo() || A.recarga > 0 || A.troca > 0 || morto()) return false;
    if (noPente() >= A.arma.pente) return false;
    if (naReserva(A.arma) <= 0) { if (agora() - A.vazioDito > 1500) { A.vazioDito = agora(); som('vazio', 0.5, Jogador.pos.x, Jogador.pos.z); } return false; }
    // a bomba ou o ferrolho do último tiro termina antes: a mão é uma só
    var G2 = gesto();
    if (G2.manual && !A.semCiclo && A.ciclo < G2.manual[1]) { A.autoRecarga = Math.max(0.03, G2.manual[1] - A.ciclo); return true; }
    Entrada.desligar('correr');            // quem recarrega para de correr; correr de novo cancela
    A.vazia = noPente() <= 0; A.entrou = false; A.bombear = 0;
    A.recarga = A.recargaDe = A.arma.recarga * fimDaRecarga();
    vista.rr = 0; vista.rEntra = true;
    return true;
  }
  function planoDaRecarga() { return RECARGAS[A.arma.id] || RECARGAS.fuzil; }
  /** Fração de `recarga` que se usa: com bala na agulha não se puxa o ferrolho, e acaba antes. */
  function fimDaRecarga() { var R = planoDaRecarga(); return A.vazia || !R.cheia ? 1 : R.cheia; }
  /** Para no meio. O que já entrou fica; o braço volta à pose sozinho (veja `animar`). */
  function cancelarRecarga() {
    if (A.recarga > 0 && A.arma.recargaPorTiro && A.vazia && noPente() > 0) bombear();
    A.recarga = 0; A.recargaDe = 0;
  }
  /** Escopeta que estava seca: a bomba põe o primeiro cartucho na agulha antes do próximo tiro. */
  function bombear() { A.bombear = 0.34; A.vazia = false; A.espera = Math.max(A.espera, 0.34); if (A.fila > 0) A.fila = 0.5; }
  // cada encaixe se sente na arma: [x, y, z, rx, ry, rz] de empurrão na mola
  var BATE = { 'pente-sai': [0, -0.12, 0, -0.5, 0, 0.9], 'pente-entra': [0, 0.42, -0.05, 1.5, 0, -0.5], 'cartucho': [0, 0.12, -0.12, 0.45, 0, 0], 'ferrolho': [0, -0.05, -0.4, -1.1, 0.2, 0.3] }; BATE['corda-besta'] = BATE.ferrolho;
  function andarRecarga(dt) {
    if (A.bombear > 0) { var b = A.bombear; A.bombear = Math.max(0, b - dt); if (b > 0.22 && A.bombear <= 0.22) { som('bomba', 0.8, Jogador.pos.x, Jogador.pos.z); largar('capsula'); } }
    if (A.recarga <= 0) return;
    if (Jogador.correndo) { cancelarRecarga(); return; }
    var D = A.arma, R = planoDaRecarga(), antes = 1 - A.recarga / A.recargaDe, agoraR;
    A.recarga -= dt;
    agoraR = Math.min(1, 1 - A.recarga / A.recargaDe);
    var f = fimDaRecarga(), a = antes * f, b2 = agoraR * f, k;
    if (antes <= 0) a = -1;
    vista.rr = b2;
    // cada som e cada coisa que cai está preso à etapa da animação, não a um tempo solto
    for (k = 0; k < R.etapas.length; k++) {
      var E = R.etapas[k], quando = E[0] - (E[2] || 0) / D.recarga;
      if (quando > a && quando <= b2 && !(E[3] && !A.vazia)) { if (E[1].charAt(0) === '*') largar(E[1].slice(1)); else { som(peca(E[1]), 0.8, Jogador.pos.x, Jogador.pos.z); var B = BATE[E[1]]; if (B) for (var j = 0; j < 6; j++) empurrao(j, B[j]); } }
    }
    if (!A.entrou && b2 >= R.entra) {
      A.entrou = true;
      var n = Math.min(D.pente - noPente(), naReserva(D)); if (D.recargaPorTiro) n = Math.min(n, 1);
      A.pente[D.id] = noPente() + n; A.reserva[D.municao] = naReserva(D) - n;
    }
    if (A.recarga > 0) return;
    A.recarga = 0;
    if (D.recargaPorTiro) {
      if (noPente() < D.pente && naReserva(D) > 0) { A.recarga = A.recargaDe = D.recarga; A.entrou = false; vista.rr = 0; }   // o próximo, sem voltar à pose
      else if (A.vazia) bombear();
    }
  }

  // ── tiro ─────────────────────────────────────────────────────────────────────────────────
  /** Abertura TOTAL do cone agora, em graus (a coluna "Dispersão" da tabela, com os ajustes do §3.5). */
  function dispersao() {
    if (!fogo()) return 0;
    var g = misturar(A.arma.disp, A.arma.dispMira, A.mira), v = Math.sqrt(Jogador.vx * Jogador.vx + Jogador.vz * Jogador.vz);
    if (!Jogador.noChao || Jogador.correndo) g *= 1.5; else if (v > 0.5) g *= 1.3; else if (Jogador.agachado) g *= 0.8;
    return g + A.rajada;
  }
  /** Queda do dano: inteiro até o alcance útil, reta até 0,4 no dobro, nada depois. */
  function queda(dist, alcance) { return dist <= alcance ? 1 : dist >= alcance * 2 ? 0 : 1 - 0.6 * (dist - alcance) / alcance; }

  function projetil(o, d, D, traco) {
    var longe = D.alcance * 2, bateu = Colisao.raio(o.x, o.y, o.z, d.x, d.y, d.z, longe, parede), fim = bateu ? parede.dist : longe;
    var pegou = Afogados.raio(o.x, o.y, o.z, d.x, d.y, d.z, fim, alvo);
    if (pegou) fim = alvo.dist;
    if (traco && D.deck !== 'flamer') Efeitos.tracante(vista.boca.x, vista.boca.y, vista.boca.z, o.x + d.x * fim, o.y + d.y * fim, o.z + d.z * fim);
    if (pegou) {
      var i = alvo.id, p = alvo.parte === 'cabeca' ? 2 : alvo.parte === 'tronco' ? 1 : 0;
      if (D.raio) { explodir(alvo.x, alvo.y, alvo.z, D); return; }
      if (somaDano[i] === 0 || p > somaParte[i]) { somaParte[i] = p; somaX[i] = alvo.x; somaY[i] = alvo.y; somaZ[i] = alvo.z; }
      somaDano[i] += D.dano * (p === 2 ? 2.5 : p === 0 ? 0.8 : 1) * queda(alvo.dist, D.alcance);
    } else if (bateu) {
      if (D.raio) { explodir(parede.x, parede.y, parede.z, D); return; }
      if (D.deck === 'flamer') { Efeitos.soltar('fogo', 2, parede.x, parede.y, parede.z, 0, 1, 0, 1, 0.6); return; }
      var m = Efeitos.impacto(parede, d.x, d.y, d.z, true);
      if (traco) som(Mundo.aguaEm(parede.x, parede.z) > parede.y ? 'impacto-agua' : 'impacto-' + m, 0.6, parede.x, parede.z);
    }
  }
  function explodir(x, y, z, D) { Arremesso.explodir(x, y, z, D); }   // a do lança-granadas é a mesma da granada de mão

  function disparar() {
    var D = A.arma, n = D.chumbos || 1, p = Jogador.pos, k, g = gesto();
    A.pente[D.id] = noPente() - 1;
    A.espera = 60 / D.cadencia; A.fila = 0; A.disparou = 0;
    var meia = dispersao() * 0.5 * GRAU * precisao;
    Jogador.mira(_o, _d);
    _u.set(-_d.z, 0, _d.x); if (_u.lengthSq() < 1e-6) _u.set(1, 0, 0); _u.normalize(); _v.crossVectors(_u, _d);
    A.guarda = 1; Jogador.encarar();        // o corpo levanta a arma no mesmo instante: a bala sai da boca, não do quadril
    for (k = 0; k < n; k++) {
      var a = sorte() * 6.2832, r = Math.tan(meia) * Math.sqrt(sorte());
      _q.copy(_d).addScaledVector(_u, Math.cos(a) * r).addScaledVector(_v, Math.sin(a) * r).normalize();
      projetil(_o, _q, D, k < 3);
    }
    for (k = 0; k < MAX_ALVOS; k++) {
      if (somaDano[k] <= 0) continue;
      var dano = somaDano[k], parte = PARTES[somaParte[k]];
      somaDano[k] = 0;
      var derruba = (parte === 'pernas' && sorte() < 0.25) || dano >= 80;
      Efeitos.respingo(somaX[k], somaY[k], somaZ[k], _d.x, _d.z, limitar(dano / 80, 0.25, 1));
      Afogados.ferirEm(k, dano, _d.x, _d.z, parte, derruba, limitar(dano / 28, 0.6, 3), D.fura);
      som('golpe-carne', 0.7, somaX[k], somaZ[k]);
      Eventos.emitir('acerto', somaX[k], somaZ[k], dano, parte);
    }
    // o tranco da arma e o da câmera saem neste mesmo quadro, junto com o clarão
    vista.k0 = limitar(vista.coice, -0.3, 0.6); vista.tiroT = 0; vista.ladoTiro = sorte() * 2 - 1; vista.rw = Math.min(vista.rw, 0.3); vista.entradaT = 9;
    var F = Math.sqrt(vista.peso) * 9; empurrao(2, g.tras * F * 0.9); empurrao(1, g.giro * 0.0009 * F); empurrao(3, g.giro * GRAU * F * 0.3); empurrao(0, vista.ladoTiro * g.giro * 0.0007 * F); empurrao(5, vista.ladoTiro * g.giro * 0.006 * F);
    A.ciclo = 0; A.semCiclo = noPente() <= 0; vista.giraAlvo += Math.PI / 3;
    Jogador.tranco(D.recuo, (sorte() - 0.5) * D.recuo * 0.5, true);
    if (D.auto && D.deck !== 'flamer') { A.seguidos = A.disparou < 0.25 ? Math.min(14, (A.seguidos || 0) + 1) : 0; if (A.seguidos > 2) Jogador.erguerMira(0.3 * (A.mirando ? 1 : 1.35), (Math.sin(A.seguidos * 0.9) + (sorte() - 0.5)) * 0.22); }   // rajada: a mira sobe e passeia de verdade; é preciso segurar
    animar(0.016); arrumar(Palco.camera, Jogador.boneco);
    if (D.deck === 'flamer') Efeitos.soltar('fogo', 7, vista.boca.x, vista.boca.y, vista.boca.z, _d.x, _d.y + 0.05, _d.z, 13, 0.12);
    else if (D.barulho > 10) {
      if (!vista.luneta) Efeitos.clarao(vista.boca.x, vista.boca.y, vista.boca.z, _d.x, _d.y, _d.z, (Jogador.cam === 1 ? 0.1 - 0.05 * A.mira : 0.17) * g.clarao);
      if (!g.manual && !g.soNaRecarga) largar('capsula');
    }
    A.rajada = Math.min(3, A.rajada + 0.3);
    som(abafada(D) ? 'abafado' : TIRO[D.id] || 'tiro-pistola', 1, p.x, p.z);
    if (D.pente > 3 && noPente() > 0 && noPente() <= D.pente / 3) { var fim = 1.2 - noPente() / D.pente * 2; if (!som('pouca-municao', fim, p.x, p.z)) som('vazio', fim * 0.4, p.x, p.z); }   // último terço: estala cada vez mais
    Eventos.emitir('tiro', p.x, p.z, 0, D.id);
    Eventos.emitir('barulho', p.x, p.z, abafada(D) ? D.barulho * 0.35 : D.barulho, D.id);
    if (abafada(D) && sorte() < 0.03) { Inventario.remover('silenciador-improvisado', 1); Hud.aviso(t('silenciadorFoi'), 3); }
    if (noPente() <= 0 && naReserva(D) > 0) A.autoRecarga = g.manual ? 0.5 : 0.35;   // pente no fim: recarrega sozinho depois do tranco
  }
  /** Bomba e ferrolho de mão: andam depois do tiro, soltam a cápsula e cabem na cadência. */
  function andarCiclo(dt) {
    var g = gesto(), a = A.ciclo;
    A.ciclo += dt;
    if (!g.manual || A.semCiclo) return;
    var solta = misturar(g.manual[0], g.manual[1], 0.45);
    if (a < g.manual[0] && A.ciclo >= g.manual[0]) som(MANUAL[A.arma.id] || 'ferrolho', 0.75, Jogador.pos.x, Jogador.pos.z);
    if (a < solta && A.ciclo >= solta) largar('capsula');
  }
  /** Solta no mundo o que sai da arma: 'capsula' (uma), 'capsulas' (o tambor inteiro) ou 'pente' (o vazio). */
  function largar(oque) {
    if (!vista.malha || !vista.info) return;
    var I = vista.info, B = oque === 'pente' ? I.pente : I.ejeta, c = Math.cos(Jogador.yaw), n = Math.sin(Jogador.yaw), g = gesto(), k;
    if (!B) return;
    _q.set(B[0], B[1], B[2]).applyMatrix4(vista.malha.matrix);
    if (oque === 'pente') { Efeitos.capsula(_q.x, _q.y, _q.z, Jogador.vx, -0.6, Jogador.vz, A.arma.id === 'lanca-chamas' ? 'cilindro' : 'pente'); return; }
    if (oque !== 'pente') tilintar(g.capsula, oque === 'capsulas' ? 2 : 1);
    if (oque === 'capsulas') { for (k = 0; k < A.arma.pente - noPente(); k++) Efeitos.capsula(_q.x + (sorte() - 0.5) * 0.03, _q.y - k * 0.006, _q.z + (sorte() - 0.5) * 0.03, Jogador.vx - c * 0.3 + (sorte() - 0.5) * 0.4, -0.4 - sorte() * 0.5, Jogador.vz + n * 0.3 + (sorte() - 0.5) * 0.4, g.capsula); return; }
    var f = (g.lancaCapsula || 1) * (1.5 + sorte() * 0.8);          // para a direita, um pouco para cima e para trás
    Efeitos.capsula(_q.x, _q.y, _q.z, Jogador.vx + c * f + n * 0.4, 1.3 + sorte() * 0.8, Jogador.vz - n * f + c * 0.4, g.capsula);
  }

  // ── golpe ────────────────────────────────────────────────────────────────────────────────
  function comecarGolpe() {
    G.fase = 1; G.t = 0; G.bateu = false; G.carregado = false; G.n++; G.lado = G.n & 1 ? -1 : 1; G.qual = VEZ[G.n % VEZ.length]; G.trava = 0; G.mistura = 0; G.rebate = false;
    Entrada.desligar('mirar');
  }
  function soltarGolpe() {
    G.carregado = G.t >= CARREGA_EM; G.mistura = suaveS((G.t - PREPARO) / (CARREGA_EM - PREPARO));
    var custo = (A.arma.folego || 5) * (G.carregado ? 2 : 1), temFolego = true;
    if (typeof Sobrevivencia !== 'undefined' && typeof Sobrevivencia.gastarFolego === 'function') temFolego = Sobrevivencia.gastarFolego(custo) !== false;
    G.lento = temFolego ? 1 : 1.5;                                // sem fôlego: 50% mais lento (30 §1.1)
    G.fase = 2; G.t = 0; G.dura = Math.max(CONTATO + 0.12, A.arma.golpe - PREPARO);
    TOM.tom = NO_AR[A.arma.id] || 1; som('golpe-ar', G.carregado ? 0.8 : 0.5, Jogador.pos.x, Jogador.pos.z, TOM); if (G.carregado) som('esforco', 0.9);
  }
  function bater() {
    var D = A.arma, p = Jogador.pos, yaw = Jogador.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), oy = p.y + 1.25 - (Jogador.agachado ? 0.45 : 0), k;
    // vira até 20° para o mais perto dentro do alcance: no toque, ninguém acerta o centro exato
    var n = Afogados.noArco(p.x, p.y, p.z, fx, fz, D.alcance, Math.cos((D.arco / 2 + 20) * GRAU), noArco);
    if (n > 0 && Afogados.lugar(noArco[0], _q)) {
      var gx = _q.x - p.x, gz = _q.z - p.z, m = Math.sqrt(gx * gx + gz * gz);
      if (m > 0.05) {
        var c = (gx * fx + gz * fz) / m, dif = Math.acos(limitar(c, -1, 1)), vira = Math.min(dif, 20 * GRAU) * (gx * -fz + gz * fx > 0 ? 1 : -1);
        var cv = Math.cos(vira), sv = Math.sin(vira), nx = fx * cv - fz * sv; fz = fz * cv + fx * sv; fx = nx;
      }
      n = Afogados.noArco(p.x, p.y, p.z, fx, fz, D.alcance, Math.cos(D.arco / 2 * GRAU), noArco);
    }
    // a cabeça vale se é ela que está sob o retículo
    Jogador.mira(_o, _d);
    var naCabeca = Afogados.raio(_o.x, _o.y, _o.z, _d.x, _d.y, _d.z, D.alcance + 0.6, alvo) && alvo.parte === 'cabeca' ? alvo.id : -1, acertos = 0;
    for (k = 0; k < n && acertos < (D.alvos || 9); k++) {        // cada arma alcança tantos de uma vez
      var id = noArco[k];
      if (!Afogados.lugar(id, _q)) continue;
      var dx = _q.x - p.x, dz = _q.z - p.z, d = Math.sqrt(dx * dx + dz * dz) || 0.01;
      if (Colisao.raio(p.x, oy, p.z, dx / d, 0, dz / d, d, parede)) continue;   // há parede no meio
      var dano = D.dano * (G.carregado ? 1.8 : 1) * (id === naCabeca ? 1.5 : 1), furtivo = Afogados.desprevenido(id, p.x, p.z);
      if (furtivo) dano *= 3;
      acertos++;
      var hx = _q.x - dx / d * 0.25, hz = _q.z - dz / d * 0.25, hy = _q.y + (id === naCabeca ? 1.6 : 1.2);
      Efeitos.respingo(hx, hy, hz, dx / d, dz / d, G.carregado || furtivo ? 1 : 0.55);
      Afogados.ferirEm(id, dano, dx, dz, id === naCabeca ? 'cabeca' : 'golpe', G.carregado, D === MAOS ? 4 : G.carregado ? 2.6 : 1.5);
      Eventos.emitir('acerto', _q.x, _q.z, dano, id === naCabeca ? 'cabeca' : 'tronco');
    }
    if (acertos) {
      TOM.tom = D.id === 'machado' ? 0.82 : 1; som(D === MAOS ? 'golpe-soco' : LAMINA[D.id] ? 'golpe-corte' : 'golpe-carne', G.carregado ? 1 : 0.8, p.x, p.z, TOM);
      G.trava = G.carregado ? 0.06 : 0.045;                       // a arma "agarra" um instante: o peso do golpe
      Jogador.tranco(G.carregado ? -2.2 : -1.2, G.lado * 0.8);
    } else {
      _o.set(p.x, p.y + 1.45 - (Jogador.agachado ? 0.45 : 0), p.z); _d.set(fx * Math.cos(Jogador.pitch), -Math.sin(Jogador.pitch), fz * Math.cos(Jogador.pitch));
      if (Colisao.raio(_o.x, _o.y, _o.z, _d.x, _d.y, _d.z, D.alcance + 0.1, parede)) {
        var mat = Efeitos.impacto(parede, _d.x, _d.y, _d.z, false);
        som(mat === 'metal' ? 'golpe-metal' : mat === 'madeira' ? 'golpe-madeira' : mat === 'parede' ? 'impacto-parede' : 'golpe-terra', 0.8, parede.x, parede.z);
        if (mat === 'parede' && D !== MAOS) { Efeitos.soltar('faisca', 5, parede.x - _d.x * 0.05, parede.y, parede.z - _d.z * 0.05, -_d.x, 0.5, -_d.z, 3.4, 0.8); som('golpe-metal', 0.4, parede.x, parede.z); }
        if (typeof Recursos !== 'undefined') Recursos.golpear(parede.id, D.id);   // machado e facão derrubam árvore
        G.trava = 0.04; G.rebate = true; Jogador.tranco(1.4, -G.lado * 1.2);
      }
    }
    Eventos.emitir('barulho', p.x, p.z, D.barulho, D.id);
  }
  // Empurrão (Mirar com arma de mão): gasta fôlego, não fere, afasta quem está colado e derruba quem já armou o bote.
  var EMPURRAO = 0.42;
  function empurrar() {
    if (A.empurra > 0 || A.troca > 0 || (G.fase === 2 && !G.bateu)) return;
    var forte = typeof Sobrevivencia === 'undefined' || Sobrevivencia.gastarFolego(14) !== false, p = Jogador.pos, fx = -Math.sin(Jogador.yaw), fz = -Math.cos(Jogador.yaw), k, n;
    A.empurra = forte ? EMPURRAO : EMPURRAO * 1.7; G.fase = 0; A.fila = 0; Jogador.encarar();
    n = Afogados.noArco(p.x, p.y, p.z, fx, fz, 1.75, Math.cos(62 * GRAU), noArco);
    for (k = 0; k < n && k < (forte ? 3 : 1); k++) { if (!Afogados.lugar(noArco[k], _q)) continue; Afogados.ferirEm(noArco[k], 0, _q.x - p.x, _q.z - p.z, 'empurrao', false, forte ? 3.6 : 2); }
    som('golpe-ar', 0.6, p.x, p.z); if (n) { som('ombrada', 0.8, p.x, p.z) || som('golpe-carne', 0.4, p.x, p.z); Jogador.tranco(-1.6, 0); }
    Eventos.emitir('barulho', p.x, p.z, 6, 'empurrao');
  }
  function andarGolpe(dt, segurando, apertou) {
    if (A.empurra > 0) { A.empurra -= dt; if (apertou) A.fila = 0.3; return; }
    if (apertou) A.fila = 0.25; else if (A.fila > 0) A.fila -= dt;
    if (G.fase === 0) { if (A.fila > 0 && A.troca <= 0) { A.fila = 0; comecarGolpe(); } else return; }
    if (G.trava > 0) { G.trava -= dt; return; }
    G.t += dt / (G.fase === 2 ? G.lento : 1);
    if (G.fase === 1) { if (!segurando && G.t >= PREPARO) soltarGolpe(); return; }
    if (!G.bateu && G.t >= CONTATO) { G.bateu = true; bater(); }
    if (G.t >= G.dura) G.fase = 0;
  }

  // ── arremesso ────────────────────────────────────────────────────────────────────────────
  // Segurar arma o braço e mostra o arco (82-arremesso); soltar joga. Um toque rápido arma e joga em seguida.
  var AO_ARMAR = { granada: 'pino', 'garrafa-incendiaria': 'isqueiro', 'isca-sonora': 'corda-de-relogio' };
  function cancelarArremesso() {
    if (T.fase !== 1) return false;
    T.fase = 0; T.espera = true; A.fila = 0; som('cancelar', 0.6, Jogador.pos.x, Jogador.pos.z);
    return true;
  }
  function andarArremesso(dt, segurando, apertou) {
    G.fase = 0; if (!segurando) T.espera = false;
    if (apertou && !T.espera) A.fila = 0.3; else if (A.fila > 0) A.fila -= dt;
    if (T.fase === 0) {
      if (!(A.fila > 0) || A.troca > 0 || Jogador.modo !== 'ape' || !(Inventario.conta(A.arma.id) > 0)) return;
      A.fila = 0; T.fase = 1; T.t = 0; T.solta = false; T.saiu = false; T.acabou = false; som(AO_ARMAR[A.arma.id], 0.9, Jogador.pos.x, Jogador.pos.z); Jogador.encarar();
      Eventos.emitir('barulho', Jogador.pos.x, Jogador.pos.z, 4, 'mao');
    }
    if (T.fase === 1 && Jogador.modo !== 'ape') { cancelarArremesso(); return; }   // entrou no carro ou abriu a obra com o braço armado
    T.t += dt;
    if (T.fase === 1) {
      if (!segurando) T.solta = true;
      Arremesso.mostrar(A.arma.id);
      if (A.arma.id === 'garrafa-incendiaria' && T.t > 0.2) Efeitos.soltar('pavio', 1, vista.boca.x, vista.boca.y, vista.boca.z, 0, 1, 0, 0.5, 0.2);
      if (T.solta && T.t >= ARMA) { T.fase = 2; T.t = 0; som('golpe-ar', 0.5, Jogador.pos.x, Jogador.pos.z); }
      return;
    }
    if (!T.saiu && T.t >= SOLTA) {
      T.saiu = true; var id = A.arma.id, foi = Arremesso.lancar(id);
      Jogador.tranco(-1.1, 0.5); if (foi) { Inventario.remover(id, 1); Eventos.emitir('arremessou', Jogador.pos.x, Jogador.pos.z, 1, id); }
    }
    if (T.t >= VOLTA) { if (T.acabou) voltarMao(); else { T.fase = 0; A.troca = SOBE; A.trocou = true; vista.entradaT = 0; } }   // a próxima sobe da cintura
  }
  /** Fase 0..1 da pose `arremessando`: 0,4 = braço atrás, 0,55 = soltou. */
  function faseArremesso() { return T.fase === 1 ? 0.4 * suaveS(T.t / ARMA) : T.fase === 2 ? (T.t < SOLTA ? 0.4 + 0.15 * T.t / SOLTA : 0.55 + 0.45 * (T.t - SOLTA) / (VOLTA - SOLTA)) : 0; }

  // ── um passo ─────────────────────────────────────────────────────────────────────────────
  function carregando() { return (typeof Carga !== 'undefined' && Carga.nosBracos) || (typeof Historia !== 'undefined' && Historia.cortando); }   // as mãos no cilindro de gás ou no maçarico
  function atualizar(dt) {
    A.disparou += dt;
    if (A.disparou > 0.4) A.rajada = 0;
    if (A.espera > 0) A.espera -= dt;
    if (A.troca > 0) {
      A.troca -= dt;
      if (!A.trocou && A.troca <= SOBE) { porNaMao(A.trocaVaga); A.trocou = true; }
      if (A.troca <= 0) A.troca = 0;
    }
    if (morto() || carregando()) { T.fase = 0; cancelarRecarga(); G.fase = 0; A.mirando = false; Entrada.desligar('mirar'); A.mira = misturar(A.mira, 0, suave(12, dt)); A.guarda = 0; mostrarMira(); animar(dt); arrumarJa(); return; }
    if (Entrada.apertou('trocar-arma')) trocar(1);
    if (Entrada.apertou('arma-anterior')) trocar(-1);
    if (Entrada.apertou('atalho-1')) equiparVaga(0);
    if (Entrada.apertou('atalho-2')) equiparVaga(1);
    if (Entrada.apertou('atalho-3')) equiparVaga(2);
    if (Entrada.apertou('atalho-4')) equiparVaga(3);
    if (Entrada.apertou('recarregar') && !cancelarArremesso()) { A.autoRecarga = 0; recarregar(); }
    var apertou = Entrada.apertou('atirar'), segurando = Entrada.acao('atirar');

    var queria = A.mirando;
    if (T.fase === 1 && Entrada.acao('mirar')) cancelarArremesso();
    if (!fogo() && A.troca <= 0 && Entrada.acao('mirar')) { Entrada.desligar('mirar'); if (!deJogar() && Jogador.modo === 'ape') empurrar(); } // com arma de mão, Mirar empurra
    A.mirando = Entrada.acao('mirar') && fogo() && Jogador.noChao;
    if (A.mirando && !queria) Jogador.encaixar(false);
    A.mira = A.mirando && A.troca <= 0 ? Math.min(1, A.mira + dt / 0.15) : Math.max(0, A.mira - dt / 0.15);

    if (fogo()) {
      G.fase = 0; andarCiclo(dt);
      if (apertou) { A.fila = 0.2; if (!A.mirando) Jogador.encaixar(true); } else if (A.fila > 0) A.fila -= dt;
      var quer = A.fila > 0 || (segurando && A.arma.auto);
      if (quer && A.recarga > 0 && A.arma.recargaPorTiro && noPente() > 0) cancelarRecarga();   // com cartucho dentro, o gatilho interrompe
      if (quer && A.espera <= 0 && A.troca <= 0 && A.recarga <= 0) {
        if (noPente() > 0) disparar();
        else if (A.fila > 0) {
          A.fila = 0; A.espera = 0.2; vista.seco = 1;
          som('vazio', 0.8, Jogador.pos.x, Jogador.pos.z);
          Eventos.emitir('pente-vazio', 0, 0, naReserva(A.arma), A.arma.id);
          if (naReserva(A.arma) > 0) A.autoRecarga = 0.12;
        }
      }
      if (A.autoRecarga > 0) { A.autoRecarga -= dt; if (A.autoRecarga <= 0) recarregar(); }
      andarRecarga(dt);
    } else if (deJogar()) { A.autoRecarga = 0; andarArremesso(dt, segurando, apertou); } else { A.autoRecarga = 0; T.fase = 0; andarGolpe(dt, segurando, apertou); }
    var emUso = A.mirando || A.disparou < 0.9 || G.fase !== 0 || T.fase !== 0;
    A.guarda = emUso ? Math.min(1, A.guarda + dt / 0.1) : Math.max(0, A.guarda - dt / 0.3);
    mostrarMira(); animar(dt); arrumarJa();
  }

  // ── a arma desenhada ─────────────────────────────────────────────────────────────────────
  // 1ª pessoa, até 4 malhas: a arma com a mão direita, a mão esquerda, a peça que anda (ferrolho, bomba,
  // tambor) e uma avulsa: o pente fora do lugar ou, no rifle, a mão direita puxando o ferrolho.
  // 3ª: uma malha só, mais leve, na mão do boneco.
  // A arma de 1ª é desenhada numa faixa fina do buffer de profundidade, na frente de tudo: nunca entra na
  // parede e não pede outra passada. O tamanho não muda com o zoom (a conta do campo de visão é desfeita).
  var FOV_ARMA = Math.tan(28 * GRAU);
  // Encaixe por família: [x, y, z, rx, ry, rz] no quadril e na mira. Na mira, y sai da altura da massa.
  var ENCAIXES = {
    curta: { quadril: [0.135, -0.135, -0.4, 0.03, 0.06, 0.02], mira: [0, -0.07, -0.42, 0, 0, 0], pose: 'mirando-curta' },
    longa: { quadril: [0.15, -0.15, -0.36, 0.03, 0.07, 0.02], mira: [0, -0.07, -0.36, 0, 0, 0], pose: 'mirando' },
    corpo: { quadril: [0.27, -0.25, -0.5, 0.95, 0.25, -0.18], mira: [0.27, -0.25, -0.5, 0.95, 0.25, -0.18], pose: 'golpeando' },
    arremesso: { quadril: [0.17, -0.2, -0.42, 0.12, 0.2, -0.12], mira: [0.17, -0.2, -0.42, 0.12, 0.2, -0.12], pose: 'arremessando' },
  };
  var PARECE = { 'arma-de-cano': 'escopeta', 'lanca-chamas': 'fuzil', 'lanca-granadas': 'escopeta' };
  var CURTAS = { pistola: 1, revolver: 1 };

  // O jeito de cada arma. giro: graus que ela levanta no tiro · tras: metros · volta: segundos até assentar
  // solta: o ferrolho anda sozinho em (ida, volta) s · manual: [começo, fim] da bomba ou do ferrolho, em s
  // depois do tiro · prende: fica aberto quando seca · parado: o que se recarrega aparece na arma em repouso
  // entrada: o que ela faz ao ser sacada · clarao: tamanho · forma: 0 estrela, 1 cruz com línguas, 2 bola
  var GESTOS = {
    'pistola': { giro: 9, tras: 0.03, volta: 0.22, solta: [0.03, 0.06], prende: true, parado: true, entrada: 'confere', clarao: 1, capsula: 'curta' },
    'revolver': { giro: 15, tras: 0.045, volta: 0.32, soNaRecarga: true, entrada: 'tambor', clarao: 1.45, capsula: 'curta' },
    'submetralhadora': { giro: 3.4, tras: 0.018, volta: 0.16, solta: [0.025, 0.05], prende: true, parado: true, entrada: 'confere', clarao: 0.95, capsula: 'curta' },
    'escopeta': { giro: 15, tras: 0.075, volta: 0.36, manual: [0.25, 0.6], entrada: 'bomba', clarao: 1.75, capsula: 'cartucho' },
    'arma-de-cano': { giro: 18, tras: 0.08, volta: 0.42, soNaRecarga: true, entrada: 'vira', clarao: 1.9, capsula: 'cartucho' },
    'rifle-de-caca': { giro: 13, tras: 0.075, volta: 0.38, manual: [0.25, 1.0], entrada: 'vira', clarao: 1.6, capsula: 'longa' },
    'fuzil': { giro: 6, tras: 0.028, volta: 0.18, solta: [0.028, 0.055], prende: true, parado: true, entrada: 'confere', clarao: 1.3, capsula: 'longa' },
    'besta': { giro: 3, tras: 0.02, volta: 0.24, corda: true, parado: true, soNaRecarga: true, entrada: 'vira', clarao: 0, capsula: 'curta' },
    'lanca-chamas': { giro: 0.8, tras: 0.006, volta: 0.12, parado: true, soNaRecarga: true, entrada: 'vira', clarao: 0, capsula: 'curta' },
    'lanca-granadas': { giro: 11, tras: 0.06, volta: 0.4, soNaRecarga: true, entrada: 'vira', clarao: 1.3, capsula: 'granada' },
    'maos': { giro: 0, tras: 0, volta: 0.2, entrada: 'vira', clarao: 0, capsula: 'curta' },
    'pe-de-cabra': { giro: 0, tras: 0, volta: 0.2, entrada: 'gira', clarao: 0 }, 'bastao': { giro: 0, tras: 0, volta: 0.2, entrada: 'gira', clarao: 0 },
    'facao': { giro: 0, tras: 0, volta: 0.2, entrada: 'gira', clarao: 0 }, 'machado': { giro: 0, tras: 0, volta: 0.2, entrada: 'pesa', clarao: 0 },
    'granada': { giro: 0, tras: 0, volta: 0.2, entrada: 'vira', clarao: 0 }, 'garrafa-incendiaria': { giro: 0, tras: 0, volta: 0.2, entrada: 'vira', clarao: 0 }, 'isca-sonora': { giro: 0, tras: 0, volta: 0.2, entrada: 'vira', clarao: 0 },
  };

  // ── recarga: uma coreografia por arma ────────────────────────────────────────────────────
  // Tempos em fração da `recarga` da tabela. arma: [t, x, y, z, rx, ry, rz] somados à pose do quadril.
  // mao: idem, mas no espaço da arma (a mão em pinça; a origem fica entre os dedos). movel e abre: [t, 0..1].
  // pente: some em `cai`, volta na mão em `traz`, encaixa em `entra` e, se for o caso, some em `some`.
  // etapas: [t, som ou *coisa que cai, adiantamento em s, só com a arma seca]. cheia: onde acaba com bala na agulha.
  var RECARGAS = {
    'pistola': {
      cheia: 0.82, entra: 0.5625, sai: 0.125, cai: 0.235, traz: 0.34, solta: true,
      arma: [0, 0, 0, 0, 0, 0, 0, 0.125, -0.05, 0.1, -0.02, 0.3, 0.12, -0.5, 0.5, -0.05, 0.105, -0.02, 0.34, 0.14, -0.55, 0.5625, -0.05, 0.122, -0.025, 0.43, 0.14, -0.55, 0.63, -0.05, 0.095, 0.01, 0.3, 0.14, -0.4, 0.72, -0.075, 0.04, 0.03, 0.16, 0.2, -0.12, 0.79, -0.075, 0.035, 0.045, 0.2, 0.2, -0.12, 0.83, -0.075, 0.04, 0.015, 0.1, 0.2, -0.08, 1, -0.04, 0.02, 0, 0.05, 0.1, 0],
      mao: [0, -0.03, -0.06, 0.0, 0, 0, 0, 0.12, -0.05, -0.1, 0.02, 0, 0, 0, 0.26, -0.06, -0.36, 0.08, 0, 0, 0, 0.34, -0.05, -0.36, 0.08, 0, 0, 0, 0.5, 0.034, -0.2, 0.05, 0.1, 0, 0.1, 0.5625, 0.03, -0.108, 0.03, 0.1, 0, 0.1, 0.61, 0.03, -0.108, 0.03, 0.1, 0, 0.1, 0.7, -0.012, 0.05, 0.02, -0.28, 0.1, -0.2, 0.725, 0.0, 0.034, 0.02, -0.28, 0.1, -0.2, 0.785, 0.0, 0.034, 0.056, -0.28, 0.1, -0.2, 0.82, -0.02, 0.055, 0.08, -0.28, 0.1, -0.2, 0.92, -0.05, -0.05, 0.03, 0, 0, -0.2, 1, -0.03, -0.06, 0.0, 0, 0, 0],
      movel: [0, 0.72, 0, 0.785, 1, 0.815, 1, 0.826, 0, 1, 0],
      etapas: [[0.13, 'pente-sai'], [0.3, '*pente'], [0.5625, 'pente-entra', 0.075], [0.815, 'ferrolho', 0, true]],
    },
    'fuzil': {
      cheia: 0.8, entra: 0.56, sai: 0.14, cai: 0.3, traz: 0.34, solta: false,
      arma: [0, 0, 0, 0, 0, 0, 0, 0.12, -0.05, 0.03, 0.02, 0.2, 0.18, -0.38, 0.5, -0.05, 0.035, 0.02, 0.23, 0.18, -0.42, 0.56, -0.05, 0.052, 0.012, 0.29, 0.18, -0.42, 0.62, -0.05, 0.035, 0.02, 0.2, 0.18, -0.3, 0.7, -0.07, 0.03, 0.03, 0.1, 0.24, 0.3, 0.77, -0.07, 0.026, 0.055, 0.13, 0.24, 0.32, 0.81, -0.07, 0.03, 0.02, 0.06, 0.24, 0.26, 1, -0.03, 0.01, 0, 0.02, 0.08, 0],
      mao: [0, -0.01, -0.03, -0.36, 0, 0, 0, 0.12, -0.02, -0.14, -0.14, 0.1, 0, 0, 0.17, -0.005, -0.13, -0.15, 0.1, 0, 0, 0.21, -0.02, -0.2, -0.19, -0.2, 0, 0, 0.3, -0.1, -0.44, -0.06, -0.2, 0, 0, 0.34, -0.1, -0.44, -0.06, -0.2, 0, 0, 0.5, -0.02, -0.2, -0.19, -0.2, 0, 0, 0.56, -0.005, -0.13, -0.15, 0.1, 0, 0, 0.61, -0.005, -0.13, -0.15, 0.1, 0, 0, 0.69, 0.05, 0.05, -0.08, -0.45, 0.1, -0.4, 0.715, 0.036, 0.034, -0.075, -0.45, 0.1, -0.4, 0.775, 0.036, 0.034, -0.005, -0.45, 0.1, -0.4, 0.805, 0.05, 0.05, 0.0, -0.45, 0.1, -0.4, 0.92, -0.02, -0.05, -0.2, 0, 0, -0.3, 1, -0.01, -0.03, -0.36, 0, 0, 0],
      movel: [0, 0.715, 0, 0.775, 1, 0.8, 1, 0.812, 0, 1, 0],
      etapas: [[0.15, 'pente-sai'], [0.32, '*pente'], [0.56, 'pente-entra', 0.075], [0.8, 'ferrolho', 0, true]],
    },
    'submetralhadora': {
      cheia: 0.8, entra: 0.56, sai: 0.13, cai: 0.26, traz: 0.34, solta: true,
      arma: [0, 0, 0, 0, 0, 0, 0, 0.12, -0.05, 0.04, 0.02, 0.24, 0.16, -0.36, 0.5, -0.05, 0.045, 0.02, 0.28, 0.16, -0.4, 0.56, -0.05, 0.064, 0.012, 0.34, 0.16, -0.4, 0.62, -0.05, 0.04, 0.02, 0.22, 0.16, -0.3, 0.7, -0.08, 0.035, 0.03, 0.12, 0.24, 0.3, 0.77, -0.08, 0.03, 0.055, 0.15, 0.24, 0.32, 0.81, -0.08, 0.035, 0.02, 0.08, 0.24, 0.26, 1, -0.03, 0.01, 0, 0.02, 0.08, 0],
      mao: [0, -0.01, -0.03, -0.27, 0, 0, 0, 0.12, -0.03, -0.17, -0.12, 0.1, 0, 0, 0.17, -0.02, -0.2, -0.13, 0.1, 0, 0, 0.27, -0.1, -0.44, -0.04, 0.1, 0, 0, 0.34, -0.08, -0.46, -0.06, 0.1, 0, 0, 0.5, 0.0, -0.25, -0.13, 0.1, 0, 0, 0.56, 0.0, -0.155, -0.13, 0.1, 0, 0, 0.61, 0.0, -0.155, -0.13, 0.1, 0, 0, 0.69, 0.05, 0.05, -0.17, -0.45, 0.1, -0.4, 0.715, 0.038, 0.03, -0.16, -0.45, 0.1, -0.4, 0.775, 0.038, 0.03, -0.085, -0.45, 0.1, -0.4, 0.805, 0.05, 0.05, -0.08, -0.45, 0.1, -0.4, 0.92, -0.02, -0.05, -0.18, 0, 0, -0.3, 1, -0.01, -0.03, -0.27, 0, 0, 0],
      movel: [0, 0.715, 0, 0.775, 1, 0.8, 1, 0.812, 0, 1, 0],
      etapas: [[0.14, 'pente-sai'], [0.3, '*pente'], [0.56, 'pente-entra', 0.075], [0.8, 'ferrolho', 0, true]],
    },
    'revolver': {
      entra: 0.6, sai: 0.36, cai: 0.36, traz: 0.4, some: 0.67, solta: true,
      arma: [0, 0, 0, 0, 0, 0, 0, 0.08, -0.05, 0.04, 0.02, 0.1, 0.16, 0.25, 0.17, -0.055, 0.05, 0.02, 0.2, 0.18, 0.42, 0.22, -0.055, 0.075, 0.02, 0.72, 0.16, 0.4, 0.27, -0.055, 0.09, 0.025, 0.86, 0.16, 0.4, 0.31, -0.055, 0.075, 0.02, 0.74, 0.16, 0.4, 0.42, -0.055, 0.045, 0.02, -0.12, 0.22, 0.4, 0.6, -0.055, 0.04, 0.012, -0.16, 0.22, 0.42, 0.76, -0.05, 0.045, 0.02, 0.05, 0.16, 0.4, 0.815, -0.045, 0.04, 0.02, 0.08, 0.14, -0.12, 0.85, -0.04, 0.035, 0.01, 0.05, 0.1, -0.06, 1, 0, 0, 0, 0, 0, 0],
      mao: [0, -0.03, -0.06, 0, 0, 0, 0, 0.1, -0.055, 0.01, -0.02, 0, 0, 0, 0.17, -0.075, -0.01, -0.03, 0, 0, 0, 0.23, -0.06, 0.0, -0.09, 0, 0.3, 0, 0.27, -0.05, 0.0, -0.075, 0, 0.3, 0, 0.36, -0.1, -0.3, 0.08, 0, 0, 0, 0.42, -0.1, -0.3, 0.08, 0, 0, 0, 0.54, -0.035, -0.005, 0.09, -0.1, 0.5, 0, 0.6, -0.03, 0.003, 0.008, -0.1, 0.5, 0, 0.66, -0.03, 0.003, 0.01, -0.1, 0.5, 0.4, 0.72, -0.05, -0.02, 0.08, -0.1, 0.4, 0, 0.77, -0.075, 0.0, -0.03, 0, 0, 0, 0.815, -0.045, 0.01, -0.03, 0, 0, 0, 0.9, -0.04, -0.03, -0.01, 0, 0, 0, 1, -0.03, -0.06, 0, 0, 0, 0],
      abre: [0, 0.09, 0, 0.165, 1, 0.765, 1, 0.815, 0, 1, 0],
      etapas: [[0.1, 'pente-sai'], [0.245, '*capsulas'], [0.6, 'cartucho', 0.075], [0.815, 'pente-entra']],
    },
    'escopeta': {                                        // uma volta destas por cartucho; a pose fica
      entra: 0.75, sai: 0, cai: 0, traz: 0.26, some: 0.8, solta: false, umaUma: true,
      arma: [0, -0.05, 0.045, 0.02, 0.16, 0.2, 0.42, 0.62, -0.05, 0.043, 0.02, 0.15, 0.2, 0.42, 0.76, -0.05, 0.054, 0.004, 0.18, 0.2, 0.42, 1, -0.05, 0.045, 0.02, 0.16, 0.2, 0.42],
      mao: [0, -0.06, -0.19, -0.02, 0.2, 0.2, 0, 0.26, -0.08, -0.3, 0.02, 0.2, 0.2, 0, 0.6, -0.005, -0.055, -0.07, 0.2, 0.2, 0, 0.76, -0.005, -0.03, -0.115, 0.2, 0.2, 0, 0.82, -0.01, -0.045, -0.11, 0.2, 0.2, 0, 1, -0.06, -0.19, -0.02, 0.2, 0.2, 0],
      etapas: [[0.74, 'cartucho', 0.075]],
    },
    'rifle-de-caca': {
      entra: 0.56, sai: 0.22, cai: 0.22, traz: 0.25, some: 0.6, solta: true, direita: [0.05, 0.225, 0.66, 0.85],
      arma: [0, 0, 0, 0, 0, 0, 0, 0.07, -0.09, 0.03, -0.05, 0.08, 0.16, 0.16, 0.14, -0.1, 0.035, -0.07, 0.12, 0.16, 0.24, 0.2, -0.1, 0.03, -0.055, 0.1, 0.16, 0.24, 0.42, -0.07, 0.02, 0.03, 0.02, 0.22, 0.2, 0.47, -0.07, 0.01, 0.03, -0.01, 0.22, 0.2, 0.56, -0.07, -0.004, 0.03, -0.05, 0.22, 0.2, 0.64, -0.065, 0.02, 0.03, 0.04, 0.2, 0.2, 0.76, -0.06, 0.03, 0.01, 0.06, 0.16, 0.22, 0.82, -0.06, 0.025, 0.02, 0.05, 0.14, 0.12, 1, 0, 0, 0, 0, 0, 0],
      mao: [0, -0.01, -0.03, -0.33, 0, 0, 0, 0.2, -0.01, -0.03, -0.33, 0, 0, 0, 0.26, -0.1, -0.32, -0.1, 0, 0, 0, 0.42, -0.012, 0.15, -0.08, -0.15, 0, -0.35, 0.47, -0.006, 0.115, -0.08, -0.15, 0, -0.35, 0.56, -0.006, 0.068, -0.08, -0.15, 0, -0.35, 0.62, -0.03, 0.1, -0.06, -0.1, 0, -0.3, 0.76, -0.01, -0.03, -0.33, 0, 0, 0, 1, -0.01, -0.03, -0.33, 0, 0, 0],
      movel: [0, 0.12, 0, 0.18, 1, 0.7, 1, 0.76, 0, 1, 0], abre: [0, 0.075, 0, 0.12, 1, 0.77, 1, 0.81, 0, 1, 0],
      etapas: [[0.1, 'ferrolho'], [0.165, '*capsula', 0, true], [0.47, 'pente-entra', 0.075], [0.55, 'cartucho'], [0.78, 'ferrolho']],
    },
    'besta': {
      entra: 0.76, sai: 0, cai: 0, traz: 0.5, solta: false,   // a corda começa solta
      arma: [0, 0, 0, 0, 0, 0, 0, 0.1, -0.08, 0.02, 0.03, -0.3, 0.16, 0.1, 0.2, -0.08, 0.02, 0.0, -0.34, 0.16, 0.1, 0.43, -0.08, 0.025, 0.06, -0.22, 0.16, 0.1, 0.48, -0.08, 0.03, 0.03, -0.12, 0.18, 0.1, 0.7, -0.08, 0.02, 0.03, -0.06, 0.2, 0.14, 0.76, -0.08, 0.014, 0.024, -0.08, 0.2, 0.14, 0.84, -0.06, 0.02, 0.02, -0.02, 0.14, 0.08, 1, 0, 0, 0, 0, 0, 0],
      mao: [0, -0.01, -0.03, -0.28, 0, 0, 0, 0.13, -0.01, 0.055, -0.34, -0.2, 0, -0.35, 0.18, -0.006, 0.035, -0.335, -0.2, 0, -0.35, 0.42, -0.006, 0.042, -0.085, -0.2, 0, -0.35, 0.47, -0.03, 0.07, -0.06, -0.15, 0, -0.35, 0.52, -0.12, -0.3, 0.05, 0, 0, 0, 0.68, -0.01, 0.095, -0.1, -0.1, 0.1, -0.3, 0.76, -0.006, 0.044, -0.13, -0.1, 0.1, -0.3, 0.8, -0.006, 0.05, -0.12, -0.1, 0.1, -0.3, 0.92, -0.01, -0.03, -0.24, 0, 0, 0, 1, -0.01, -0.03, -0.28, 0, 0, 0],
      movel: [1, 0.18, 1, 0.42, 0, 1, 0],
      etapas: [[0.42, 'corda-besta', 0.36], [0.76, 'cartucho', 0.075]],
    },
    'arma-de-cano': {
      entra: 0.6, sai: 0.36, cai: 0.36, traz: 0.4, some: 0.8, solta: true,
      arma: [0, 0, 0, 0, 0, 0, 0, 0.08, -0.05, 0.03, 0.02, 0.1, 0.18, 0.1, 0.19, -0.055, 0.045, 0.02, 0.28, 0.22, 0.2, 0.24, -0.055, 0.05, 0.03, 0.36, 0.22, 0.2, 0.45, -0.055, 0.035, -0.06, 0.22, 0.24, 0.24, 0.6, -0.055, 0.03, -0.08, 0.2, 0.24, 0.24, 0.72, -0.05, 0.03, 0.02, 0.2, 0.2, 0.14, 0.77, -0.05, 0.045, 0.01, 0.1, 0.16, 0.05, 1, 0, 0, 0, 0, 0, 0],
      mao: [0, -0.01, -0.03, -0.28, 0, 0, 0, 0.08, -0.01, -0.035, -0.28, 0, 0, 0, 0.19, -0.01, -0.19, -0.22, 0.4, 0, 0, 0.3, -0.03, -0.24, -0.16, 0.2, 0, 0, 0.38, -0.1, -0.34, 0.05, 0, 0, 0, 0.53, -0.02, 0.115, 0.06, -0.2, 0.2, -0.3, 0.6, -0.006, 0.05, -0.04, -0.2, 0.2, -0.3, 0.64, -0.02, 0.09, -0.02, -0.2, 0.2, -0.3, 0.71, -0.01, -0.17, -0.22, 0.4, 0, 0, 0.77, -0.01, -0.035, -0.28, 0, 0, 0, 1, -0.01, -0.03, -0.28, 0, 0, 0],
      abre: [0, 0.09, 0, 0.18, 1, 0.71, 1, 0.77, 0, 1, 0],
      etapas: [[0.1, 'pente-sai'], [0.22, '*capsula'], [0.6, 'cartucho', 0.075], [0.77, 'ferrolho']],
    },
    'lanca-chamas': {
      entra: 0.6, sai: 0.14, cai: 0.34, traz: 0.38, solta: false,
      arma: [0, 0, 0, 0, 0, 0, 0, 0.1, -0.04, 0.06, 0.02, 0.14, 0.2, -0.3, 0.55, -0.04, 0.065, 0.02, 0.16, 0.2, -0.34, 0.6, -0.04, 0.085, 0.01, 0.2, 0.2, -0.34, 0.68, -0.04, 0.06, 0.02, 0.12, 0.18, -0.2, 0.78, -0.05, 0.05, 0.03, 0.08, 0.2, 0.2, 0.86, -0.05, 0.05, 0.03, 0.08, 0.2, 0.22, 1, 0, 0, 0, 0, 0, 0],
      mao: [0, -0.01, -0.03, -0.32, 0, 0, 0, 0.1, -0.03, -0.09, -0.2, 0, 0, 0.2, 0.16, -0.03, -0.085, -0.2, 0, 0, 0.2, 0.22, -0.05, -0.17, -0.17, 0, 0, 0.2, 0.34, -0.12, -0.46, 0.0, 0, 0, 0, 0.4, -0.12, -0.46, 0.0, 0, 0, 0, 0.54, -0.05, -0.17, -0.17, 0, 0, 0.2, 0.6, -0.03, -0.085, -0.2, 0, 0, 0.2, 0.66, -0.03, -0.085, -0.2, 0, 0, 0.2, 0.75, 0.05, 0.05, -0.06, -0.45, 0.1, -0.4, 0.8, 0.05, 0.05, -0.06, -0.45, 0.1, -0.65, 0.86, 0.05, 0.05, -0.06, -0.28, 0.1, -0.2, 1, -0.01, -0.03, -0.32, 0, 0, 0],
      etapas: [[0.15, 'pente-sai'], [0.36, '*pente'], [0.6, 'pente-entra', 0.075], [0.8, 'ferrolho']],
    },
  };
  RECARGAS['lanca-granadas'] = Object.assign({}, RECARGAS['arma-de-cano'], {
    mao: [0, -0.01, -0.03, -0.21, 0, 0, 0, 0.08, -0.01, -0.035, -0.21, 0, 0, 0, 0.19, -0.01, -0.15, -0.19, 0.4, 0, 0, 0.3, -0.03, -0.24, -0.12, 0.2, 0, 0, 0.38, -0.1, -0.34, 0.05, 0, 0, 0, 0.53, -0.02, 0.135, 0.1, -0.2, 0.2, -0.3, 0.6, -0.012, 0.075, -0.03, -0.2, 0.2, -0.3, 0.64, -0.03, 0.11, -0.01, -0.2, 0.2, -0.3, 0.71, -0.01, -0.13, -0.19, 0.4, 0, 0, 0.77, -0.01, -0.035, -0.21, 0, 0, 0, 1, -0.01, -0.03, -0.21, 0, 0, 0] });

  var vista = {
    id: '', malha: null, esquerda: null, movel: null, extra: null, material: null, cache: {}, E: ENCAIXES.curta, info: null, geo: null,
    p: new Float32Array(6), e: new Float32Array(6), o: new Float32Array(6), le: new Float32Array(6), solta: 0, C: null, saca: null, peso: 1, vivo: 1, familia: 'curta', gy: 0, gp: 0, yAntes: 0, vyAntes: 0, chao: true, pe: 0, corre: 0,
    mania: null, mt: 0, mw: 0, quieto: 0, proxima: 6, yaw: 0, pitch: 0, boca: new THREE.Vector3(), primeira: false,
    coice: 0, k0: 0, tiroT: 9, ladoTiro: 0, seco: 0,          // tranco da arma: quanto, o que sobrou do anterior, há quanto tempo
    mu: 0, mg: 0, gira: 0, giraAlvo: 0, puxa: 0,               // peça móvel: anda, abre, gira (tambor); mão direita no ferrolho
    rr: 0, rw: 0, rEntra: false, penteFora: false, penteAqui: true, forma: '', entradaT: 9, tira: 0, luneta: false, ferro: false, mascara: null, luz: 0, sombra: 1, sombraT: 0,
  };
  var _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _w = new THREE.Matrix4(), _e = new THREE.Euler(), P2 = {};
  var _gl = null;
  function perto() { if (_gl) _gl.depthRange(0, 0.05); }
  function longe() { if (_gl) _gl.depthRange(0, 1); }

  // Material das mãos e da arma de perto: o Lambert de sempre mais o brilho do aço (reflete o sol, o céu e
  // o chão só onde a cor é quase cinza: pele, madeira, couro e ferrugem ficam foscos) e o clarão do tiro,
  // que ilumina de verdade a partir da boca do cano. Tudo em uniforms: nenhuma luz a mais na cena.
  var uTiro = { value: new THREE.Vector4(0, 0, -1, 0) }, uTom = { value: 1 }, uFino = { value: 1 }, uDedos = { value: new Float32Array(10) };   // dedo por dedo: 0..4 direita (4 = polegar), 5..9 esquerda
  function materialDePerto() {
    var m = Malhas.material('personagem').clone();
    m.name = 'arma-de-perto';
    m.onBeforeCompile = function (s) {
      s.uniforms.uTiro = uTiro; s.uniforms.uDedos = uDedos; s.uniforms.uTom = uTom; s.uniforms.uso = { value: Malhas.uso() }; s.uniforms.uFino = uFino;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLinha, vLado; flat varying float vFeito;')
        
        // os dedos dobram aqui (malha: `viva` em 34-malhas-armas.js); o desenho da pele continua preso à posição de origem
        .replace('#include <common>', '#include <common>\nattribute vec4 mexe1; attribute vec3 mexe2, normal2; uniform float uDedos[10];')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal; float dobra = 0.0; if (mexe1.w > 1.5) { dobra = uDedos[int(mexe1.w - 1.5)]; objectNormal = normalize(mix(normalize(normal), normalize(normal2), clamp(dobra, 0.0, 1.0))); }')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += (mexe1.xyz + mexe2 * dobra) * dobra; vLinha = position; vLado = normalize(normal); vFeito = floor(length(normal) + 0.5) - 1.0;');
      s.fragmentShader = 'varying vec3 vLinha, vLado; flat varying float vFeito; uniform sampler2D uso; uniform float uFino; uniform vec4 uTiro; uniform float uTom; float espelho = -1.0;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', [
        '#include <normal_fragment_maps>',
        'float alt = 0.0; vec3 an = abs(vLado), dvx = dFdx(vLinha), dvy = dFdy(vLinha); bool lado = an.x > max(an.y, an.z);',
        'vec2 gx = lado ? dvx.zy : vec2(dvx.z - dvx.y, dvx.x), gy = lado ? dvy.zy : vec2(dvy.z - dvy.y, dvy.x);',      // dentro de um desvio a placa não garante a derivada: vai pronta
        'if (vFeito > 0.5) {',                                             // de que é feito: 34-malhas-armas.js
        '  float quina = step(9.5, vFeito), ft = vFeito - quina * 10.0; vec3 cor = diffuseColor.rgb;',
        '  vec2 p = lado ? vLinha.zy : vec2(vLinha.z - vLinha.y, vLinha.x);',   // p.x corre ao longo da arma
        '  vec4 largo = textureGrad(uso, p * 4.3 + 0.31, gx * 4.3, gy * 4.3);',
        '  if (uFino < 0.5) {',                                             // qualidade baixa: só as manchas, o brilho de cada um e a quina clara
        '    cor *= 0.76 + 0.44 * largo.b; cor = mix(cor, cor * 1.5 + 0.02, quina * smoothstep(0.3, 0.7, largo.b)); espelho = ft < 1.5 ? 0.6 : ft < 2.5 ? 1.0 : ft > 7.5 ? 0.34 : 0.06;',
        '  } else if (ft < 2.5) {',                                               // aço: fio escovado, manchas do oxidado, quina comida, arranhão, ferrugem
        '    vec4 ri = textureGrad(uso, p * vec2(3.6, 7.0), gx * vec2(3.6, 7.0), gy * vec2(3.6, 7.0)); float fio = textureGrad(uso, p * vec2(3.0, 19.0) + 0.17, gx * vec2(3.0, 19.0), gy * vec2(3.0, 19.0)).g, fe = smoothstep(0.66, 0.9, textureGrad(uso, p * 7.7 + 0.63, gx * 7.7, gy * 7.7).b) * (1.0 - quina) * step(ft, 1.5);',
        '    float gasto = smoothstep(0.7, 0.92, largo.b * 0.62 + fio * 0.3 + quina * 0.36);',
        '    cor *= (0.76 + 0.42 * largo.b) * (0.9 + 0.2 * fio); cor = mix(cor, vec3(0.3, 0.31, 0.31), gasto * 0.72); cor = mix(cor, vec3(0.42, 0.43, 0.42), ri.r * (0.16 + 0.4 * quina)); cor = mix(cor, vec3(0.105, 0.05, 0.026) * (0.6 + fio), fe * 0.62);',
        '    espelho = (0.45 + 0.75 * gasto + 0.5 * (ft - 1.0)) * (0.86 + 0.2 * fio) * (1.0 - 0.85 * fe) + ri.r * 0.25; alt = fio * 0.00005 - ri.r * 0.0001 + largo.b * 0.0002 + fe * 0.0002;',
        '  } else if (ft < 3.5) {',                                        // madeira: veio que ondula, poro, verniz que saiu nas quinas
        '    vec2 q = p; q.y += (textureGrad(uso, p * vec2(1.1, 2.3) + 0.5, gx * vec2(1.1, 2.3), gy * vec2(1.1, 2.3)).b - 0.5) * 0.016; float v = textureGrad(uso, q * vec2(1.5, 4.6), gx * vec2(1.5, 4.6), gy * vec2(1.5, 4.6)).g, poro = textureGrad(uso, q * vec2(3.4, 13.0) + 0.4, gx * vec2(3.4, 13.0), gy * vec2(3.4, 13.0)).g, ri = textureGrad(uso, p * 2.9 + 0.2, gx * 2.9, gy * 2.9).r;',
        '    cor *= mix(vec3(0.46, 0.38, 0.32), vec3(1.42, 1.34, 1.2), v * 0.72 + poro * 0.28); cor *= 1.0 - 0.45 * smoothstep(0.36, 0.2, poro); cor *= 0.8 + 0.4 * largo.b;',
        '    float seca = smoothstep(0.62, 0.86, largo.b * 0.55 + poro * 0.25 + quina * 0.34); cor = mix(cor, cor * 1.35 + vec3(0.035, 0.026, 0.016), seca * 0.8); cor *= 1.0 - ri * 0.45;',
        '    espelho = 0.2 * (1.0 - seca) * (0.6 + 0.6 * poro); alt = poro * 0.0002 + v * 0.0003 - ri * 0.0003;',
        '  } else if (ft < 4.5) { float g = textureGrad(uso, p * 16.0, gx * 16.0, gy * 16.0).a; cor = cor * (0.8 + 0.5 * largo.b) + vec3(0.012) * quina; cor += textureGrad(uso, p * 4.7, gx * 4.7, gy * 4.7).r * 0.03; espelho = 0.05 + 0.09 * largo.b; alt = g * 0.00008;',
        '  } else if (ft < 5.5) {',                                        // couro: grão, dobra e a ponta clareada pelo uso
        '    float g = textureGrad(uso, p * 27.0, gx * 27.0, gy * 27.0).a, g2 = textureGrad(uso, p * vec2(2.1, 6.0) + 0.2, gx * vec2(2.1, 6.0), gy * vec2(2.1, 6.0)).b; cor *= (0.86 + 0.2 * g) * (0.62 + 0.72 * g2); cor = mix(cor, cor * 1.7 + 0.012, smoothstep(0.52, 0.8, largo.b) * 0.75); espelho = 0.05; alt = g * 0.00008 + g2 * 0.0032;',
        '  } else if (ft < 6.5) {',                                        // pele: poro, vermelho por baixo e a sujeira do dia
        '    float g = textureGrad(uso, p * 34.0, gx * 34.0, gy * 34.0).a, s = textureGrad(uso, p * 9.0 + 0.7, gx * 9.0, gy * 9.0).b; cor *= 0.98 + 0.08 * g; cor *= mix(vec3(1.06), vec3(1.0, 0.84, 0.78), smoothstep(0.35, 0.85, largo.b)); cor *= mix(vec3(1.0), vec3(0.6, 0.55, 0.5), smoothstep(0.66, 0.88, s) * 0.55); espelho = 0.1; alt = g * 0.00006 + s * 0.00025;',
        '  } else if (ft < 7.5) {',                                        // manga: sarja, prega e barro
        '    vec2 pq = vLinha.xy * 2600.0 + vLinha.z * 1500.0; float tr = 0.5 + 0.5 * sin(pq.x + pq.y), lg = clamp(1.0 - length(fwidth(pq)) * 0.22, 0.0, 1.0), pr = textureGrad(uso, vLinha.zy * vec2(2.2, 1.1) + vLinha.x * 1.7, gx * vec2(2.2, 1.1), gy * vec2(2.2, 1.1)).b;',
        '    cor *= (0.93 + (tr - 0.5) * 0.3 * lg) * (0.68 + 0.62 * pr); cor = mix(cor, vec3(0.075, 0.056, 0.038), smoothstep(0.6, 0.9, largo.b) * 0.4); alt = pr * 0.0045 + largo.b * 0.0008; espelho = 0.03;',
        '  } else { float ri = textureGrad(uso, p * vec2(3.6, 6.0), gx * vec2(3.6, 6.0), gy * vec2(3.6, 6.0)).r, g = smoothstep(0.66, 0.76, largo.b * 0.7 + textureGrad(uso, p * 13.0, gx * 13.0, gy * 13.0).b * 0.2 + quina * 0.22); cor *= 0.78 + 0.42 * largo.b; cor = mix(cor, vec3(0.2, 0.19, 0.18), g * 0.6); cor *= 1.0 - ri * 0.4; espelho = 0.34 + 0.4 * g; alt = -ri * 0.0002 - g * 0.0002 + largo.b * 0.0002; }',
        '  diffuseColor.rgb = cor;', '}', 'if (uFino > 0.5) {',
        '  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1);',
        '  vec3 gd = sign(dt) * (dFdx(alt) * r1 + dFdy(alt) * r2); float ld = abs(dt), lg2 = length(gd); if (lg2 > ld * 0.8) gd *= ld * 0.8 / lg2; normal = normalize(ld * normal - gd + 1e-12 * normal);',
        '}'].join('\n')).replace('#include <opaque_fragment>', [
        'float aMax = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), aMin = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));',
        'float aco = espelho >= 0.0 ? espelho : (1.0 - smoothstep(0.34, 0.52, (aMax - aMin) / max(aMax, 0.001))) * smoothstep(0.026, 0.06, aMax);',   // sem marca (86-carga): só o cinza brilha
        'vec3 vista = normalize(vViewPosition), refl = reflect(-vista, normal);',
        'vec3 cima = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);',
        'float alto = dot(refl, cima), borda = pow(1.0 - max(dot(vista, normal), 0.0), 3.0);',
        // o mundo refletido: chão escuro, a faixa clara do horizonte e o céu
        'vec3 ceu = mix(vec3(0.055, 0.047, 0.036), vec3(0.3, 0.36, 0.42), smoothstep(-0.1, 0.3, alto)) + vec3(0.3, 0.3, 0.27) * exp(-alto * alto * 26.0);',
        'outgoingLight += clima[ 1 ].rgb * ceu * aco * (0.2 + 0.75 * borda) * (0.42 + aMax * 1.4);',
        // de noite, o facho bate no que está na frente e volta: o corpo da arma se lê, sem deixar de ser noite
        'if (clima[ 2 ].w > 0.0 && clima[ 3 ].w > -1.0) outgoingLight += vec3(1.0, 0.93, 0.76) * clima[ 2 ].w * ((diffuseColor.rgb + 0.012) * (0.2 + 0.26 * max(normal.y, 0.0) + 0.1 * max(-normal.x, 0.0)) + 0.055 * aco * (0.25 + borda) * smoothstep(-0.2, 0.7, alto));',
        '#if NUM_DIR_LIGHTS > 0',
        'float raia = max(dot(refl, directionalLights[0].direction), 0.0);',
        'outgoingLight += clima[ 1 ].rgb * vec3(1.0, 0.84, 0.62) * aco * (pow(raia, 28.0) * 1.5 + pow(raia, 6.0) * 0.16);',
        '#endif',
        'outgoingLight *= uTom;',
        'if (uTiro.w > 0.0) { vec3 ate = uTiro.xyz + vViewPosition; float d2 = dot(ate, ate); vec3 nl = ate / sqrt(d2 + 1e-5);',
        '  outgoingLight += (diffuseColor.rgb + 0.05) * vec3(1.0, 0.62, 0.26) * uTiro.w * (0.25 + 0.75 * max(dot(normal, nl), 0.0)) / (0.03 + d2); }',
        '#include <opaque_fragment>'].join('\n'));
    };
    m.customProgramCacheKey = function () { return 'arma-de-perto-4'; };
    return m;
  }

  /** Tudo o que a vista precisa saber da malha, em listas simples (vem de Malhas.armaInfo, ou é medido). */
  function informar(id, geo) {
    var i = typeof Malhas.armaInfo === 'function' ? Malhas.armaInfo(id) : null, b;
    function v(q) { return q ? [q.x, q.y, q.z] : null; }
    if (!geo.boundingBox) geo.computeBoundingBox();
    b = geo.boundingBox;
    return {
      boca: i && i.cano ? v(i.cano) : [0, Math.max(0, b.max.y - 0.03), b.min.z], alca: i && Number.isFinite(i.mira) ? i.mira : b.max.y,
      tipo: i && i.tipo, esq: i ? v(i.apoio) : null, maoD: i && i.maoD, maoE: i ? i.maoE : undefined, luneta: !!(i && i.luneta),
      ejeta: i ? v(i.ejeta) : null, pente: i ? v(i.pente) : null, segura: i ? v(i.segura) : null, movel: i && i.movel ? i.movel : null,
    };
  }
  function garantirMalha() {
    if (vista.malha) return true;
    if (typeof Palco === 'undefined' || !Palco.cena) return false;
    vista.maos = Malhas.maos(); vista.material = materialDePerto();
    ['malha', 'esquerda', 'movel', 'extra'].forEach(function (nome, i) {
      var m = vista[nome] = new THREE.Mesh(vista.maos.esquerda, vista.material);
      m.name = ['arma-na-mao', 'mao-esquerda', 'arma-movel', 'arma-pente'][i];
      m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.onBeforeRender = antes; m.onAfterRender = longe; Palco.cena.add(m);
    });
    fazerRastro();
    return true;
  }
  // `sem` = arma e mão direita; `com` = as duas e o pente no lugar (é o que se desenha em repouso);
  // `so` = a arma sozinha, para a mão direita ir ao ferrolho.
  function geometrias(id) {
    var c = vista.cache[id];
    if (c) return c;
    var de = id === 'maos' ? '' : Malhas.arma(id) ? id : Malhas.arma(PARECE[id]) ? PARECE[id] : 'pistola', H = vista.maos, L = de ? Malhas.armaPerto(de) : null, g = de ? Malhas.arma(de) : null, G2 = GESTOS[id];
    c = { mundo: g, info: g ? informar(de, g) : { boca: [0, 0, -0.1], alca: 0.04, esq: [-0.27, 0.0, 0.0], maoE: null, maoD: 'direitaCabo', movel: null } };
    var mao = H[c.info.maoD] || H.direita;
    c.so = L ? L.corpo : null; c.movel = L ? L.movel : null; c.pente = L ? L.pente : null;
    var liso = Malhas.maoSolta.semDedos, corpo = L ? liso(L.corpo) : null, pente = L && L.pente && G2 && G2.parado ? liso(L.pente) : null;
    c.sem = L ? Malhas.fundir([corpo, mao]) : mao.clone();
    if (c.info.tipo === 'arremesso') c.vazia = mao.clone();                          // a mão depois de soltar
    c.com = pente ? Malhas.fundir([corpo, mao, pente]) : c.sem; if (corpo) corpo.dispose(); if (pente) pente.dispose();
    c.esquerda = c.info.maoE ? H[c.info.maoE] : c.info.maoD === 'direitaCabo' ? H.esquerdaCabo : null;
    vista.cache[id] = c;
    return c;
  }
  function vestir() {
    if (vista.id === A.arma.id) return;
    vista.id = A.arma.id;
    var c = geometrias(vista.id);
    vista.info = c.info; vista.geo = c;
    vista.C = Jeito.CORPO[vista.id] || null; vista.saca = Jeito.SACA[vista.id] || Jeito.SACA.maos; vista.peso = Jeito.PESO[vista.id] || 1; vista.vivo = 1 / Math.sqrt(vista.peso);
    vista.familia = vista.C ? vista.id === 'maos' ? 'maos' : vista.C.duas ? 'duas' : 'corpo' : c.info.tipo === 'arremesso' ? 'arremesso' : CURTAS[vista.id] ? 'curta' : 'longa';
    vista.mania = null; vista.mw = 0; vista.quieto = Math.min(vista.quieto, 0);
    vista.E = A.arma.tipo === 'corpo' ? ENCAIXES.corpo : ENCAIXES[c.info.tipo] || (CURTAS[vista.id] ? ENCAIXES.curta : ENCAIXES.longa);
  }

  function suaveS(u) { u = limitar(u, 0, 1); return u * u * (3 - 2 * u); }
  var curva = Jeito.curva, curva1 = Jeito.curva1;
  var LANCE = [0, 0, 0, 0, 0, 0, 0, 0.4, 0.075, 0.075, 0.03, 0.42, 0.1, -0.32, 0.55, -0.08, 0.13, -0.22, -0.42, 0.2, 0.12, 0.72, -0.15, -0.14, -0.16, -0.7, 0.3, 0.25, 0.86, -0.08, -0.45, 0.0, -0.6, 0.2, 0.1, 1, 0, -0.45, 0.05, -0.4, 0, 0];   // o arremesso, no mesmo feitio
  /** Fase 0..1 do golpe: 0,32 = arma no alto (fica ali enquanto carrega), 0,5 = bateu. */
  function faseGolpe() {
    if (G.fase === 0) return 0;
    if (G.fase === 1) return 0.32 * suaveS(G.t / PREPARO);
    return G.t < CONTATO ? 0.32 + 0.18 * (G.t / CONTATO) * (G.t / CONTATO) : 0.5 + 0.5 * (G.t - CONTATO) / Math.max(0.05, G.dura - CONTATO);
  }
  var _c = new Float32Array(6), _c2 = new Float32Array(6), _c3 = new Float32Array(6), _g = new Float32Array(6);
  /** O golpe toma a arma: `p` vai do repouso para o caminho dele. A esquerda (`q`, solta) só tem caminho próprio nas mãos nuas. */
  function golpear(p, q) {
    if (A.empurra > 0) {
      var ue = Math.sin(Math.PI * Math.pow(limitar(1 - A.empurra / EMPURRAO, 0, 1), 0.6)), dois = vista.familia === 'duas';
      p[0] -= (dois ? 0.16 : 0.1) * ue; p[1] += (dois ? 0.14 : 0.1) * ue; p[2] -= 0.22 * ue; p[3] -= (dois ? 0.75 : 0.35) * ue; p[4] += (dois ? 2.5 : 0.35) * ue; p[5] += (dois ? 0 : 0.5) * ue;
      vista.solta = Math.max(vista.solta, dois ? 0 : suaveS(ue * 1.6)); for (var j = 0; j < 6; j++) q[j] = misturar(q[j], Jeito.MAO_EMPURRA[j], dois ? 0 : ue);
    }
    if (G.fase === 0) return;
    var f = faseGolpe(), l = G.fase === 1 ? suaveS((G.t - PREPARO) / (CARREGA_EM - PREPARO)) : G.mistura, k, volta = 0, C = vista.C, um = C.golpes[G.qual];
    if (G.rebate && f > 0.5) { volta = suaveS((f - 0.62) / 0.38); f = 0.5 - 0.17 * suaveS((f - 0.5) / 0.1); }   // bateu na parede: volta por onde veio
    // do repouso ao alto ele parte de onde a arma estiver (correndo, balançando), e no fim devolve a ela
    var peso = (G.fase === 1 ? suaveS(G.t / PREPARO) : 1) * (1 - volta) * (G.fase === 2 ? suaveS((1 - f) / 0.14 + (G.rebate ? 1 : 0)) : 1);
    curva(um.d, 6, f, _c); curva(C.forte.d, 6, f, _c2);
    for (k = 0; k < 6; k++) p[k] = misturar(p[k], misturar(_c[k], _c2[k], l), peso);
    if (um.e) { curva(um.e, 6, f, _c); curva(C.forte.e, 6, f, _c2); for (k = 0; k < 6; k++) q[k] = misturar(q[k], misturar(_c[k], _c2[k], l), peso); }
    if (G.rebate && G.t > CONTATO) { var v = Math.exp(-(G.t - CONTATO) * 14) * Math.sin((G.t - CONTATO) * 75); p[4] += v * 0.09; p[3] += v * 0.06; }                       // e vibra na mão
    if (G.fase === 1) { p[3] += l * 0.12; if (l >= 1) { p[0] += Math.sin(vista.ar * 38) * 0.0025; p[1] += Math.cos(vista.ar * 31) * 0.0025; } }   // tremor: está no ponto
  }

  // ── o rastro: o ar que a arma corta ──────────────────────────────────────────────────────
  // Uma fita clara entre a ponta e o meio da arma, pelo caminho que o golpe acabou de fazer. As posições saem da curva, não
  // dos quadros: a 30 ou a 60 por segundo o arco é o mesmo.
  var TR = 10, rastro = { malha: null, forca: 0 };
  function fazerRastro() {
    var g = new THREE.BufferGeometry(), ix = [], i;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TR * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TR * 8), 4));
    for (i = 0; i + 1 < TR; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(ix);
    var m = rastro.malha = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.name = 'arma-rastro'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = 6; m.onBeforeRender = antes; m.onAfterRender = longe; Palco.cena.add(m);
  }
  function riscarArco() {
    var m = rastro.malha, f = G.fase === 2 && !(G.rebate && G.t > CONTATO) ? faseGolpe() : 0, C = vista.C;
    if (!m) return;
    if (!C || vista.familia === 'maos' || f < 0.36 || f > 0.72 || !vista.primeira || !vista.info) { m.visible = false; return; }
    var P = m.geometry.attributes.position.array, K = m.geometry.attributes.color.array, B = vista.info.boca, um = C.golpes[G.qual].d, forca = 0.6 * suaveS((f - 0.36) / 0.06) * suaveS((0.72 - f) / 0.14) * (1 + 0.5 * G.mistura), i, k;
    for (i = 0; i < TR; i++) {
      var u = Math.max(0.33, f - i * 0.017 * (1 + (f > 0.5 ? (f - 0.5) * 2 : 0)));
      curva(um, 6, u, _c); curva(C.forte.d, 6, u, _c2);
      for (k = 0; k < 6; k++) _c[k] = misturar(_c[k], _c2[k], G.mistura);
      _e.set(_c[3], _c[4], _c[5], 'YXZ'); _w.makeRotationFromEuler(_e); _w.setPosition(_c[0], _c[1], _c[2]);
      _v.set(B[0], B[1], B[2]).applyMatrix4(_w); P[i * 6] = _v.x; P[i * 6 + 1] = _v.y; P[i * 6 + 2] = _v.z;
      _v.set(B[0] * 0.5, B[1] * 0.5, B[2] * 0.52).applyMatrix4(_w); P[i * 6 + 3] = _v.x; P[i * 6 + 4] = _v.y; P[i * 6 + 5] = _v.z;
      var q = 1 - i / (TR - 1), luz = 0.86 * uTom.value;
      for (k = 0; k < 2; k++) { var o = i * 8 + k * 4; K[o] = luz; K[o + 1] = luz; K[o + 2] = luz * 1.03; K[o + 3] = forca * q * q * (k ? 0 : 1); }
    }
    m.geometry.attributes.position.needsUpdate = true; m.geometry.attributes.color.needsUpdate = true; m.visible = true;
  }

  // ── a mola: tudo o que balança a arma sem ela querer ─────────────────────────────────────
  // Virar, andar de lado, frear, pular, cair, pisar, atirar, encaixar o pente: cada coisa empurra uma mola só, e o peso da arma
  // diz quanto ela demora a assentar. Por isso a pistola volta seca e o machado ainda balança.
  var M6 = Jeito.mola();
  function empurrao(k, v) { M6.v[k] += v; }
  function molejar(dt, m) {
    var rumo = Jogador.cam === 1 ? Jogador.yaw : Jogador.rumo - Math.PI, dy = rumo - vista.yaw, dp = Jogador.pitch - vista.pitch, L = M6.alvo, r = Math.sqrt(vista.peso), c = Math.cos(rumo), n = Math.sin(rumo);   // em 3ª pessoa quem balança a arma é o corpo, não a câmera
    if (Jogador.cam !== 1) dp = 0;
    vista.yaw = rumo; vista.pitch = Jogador.pitch;
    if (Math.abs(dy) > 1 || Math.abs(dp) > 1 || dt <= 0) dy = dp = 0; else { dy = limitar(dy / dt, -7, 7); dp = limitar(dp / dt, -5, 5); }
    vista.gy = misturar(vista.gy, dy, suave(30, dt)); vista.gp = misturar(vista.gp, dp, suave(30, dt));
    var lado = Jogador.vx * c - Jogador.vz * n, frente = -Jogador.vx * n - Jogador.vz * c, y = Jogador.pos.y, vy = dt > 0 ? limitar((y - vista.yAntes) / dt, -9, 9) : 0, chao = Jogador.noChao;
    vista.yAntes = y; if (chao) { if (!vista.chao) { var q = limitar(-vista.vyAntes, 0, 9); empurrao(1, -(0.25 + 0.11 * q) * r); empurrao(3, -(0.5 + 0.3 * q)); empurrao(5, 0.3); } vy = 0; } else if (vista.chao && vy > 0) { empurrao(1, -0.35); empurrao(3, 0.7); }
    vista.chao = chao; vista.vyAntes = vy;
    L[0] = limitar(vista.gy * 0.0115 * r, -0.055, 0.055) - lado * 0.0035 * r; L[1] = limitar(vista.gp * 0.01 * r, -0.04, 0.04) - limitar(vy, -5, 5) * 0.006; L[2] = frente * 0.0025;
    L[3] = L[1] * 1.1 - limitar(vy, -5, 5) * 0.012; L[4] = L[0] * 2; L[5] = L[0] * 2.8 - lado * 0.014;
    // cada pé que pousa dá um toque para baixo, um lado de cada vez
    var pe = Math.floor(Jogador.passada / Math.PI), v = Math.sqrt(Jogador.vx * Jogador.vx + Jogador.vz * Jogador.vz);
    if (pe !== vista.pe) { vista.pe = pe; if (chao && v > 0.6) { var f = Math.min(1.6, v / 3.2) * (1 - m); empurrao(1, -0.09 * f * r); empurrao(3, -0.32 * f); empurrao(5, (pe & 1 ? 1 : -1) * 0.26 * f * r); empurrao(0, (pe & 1 ? 1 : -1) * 0.03 * f * r); } }
    Jeito.andarMola(M6, 21 * vista.vivo, 0.42 + 0.06 * vista.vivo, dt);
  }

  // Parado e em paz por uns segundos, cada um mexe na arma do seu jeito (Jeito.MANIAS). Qualquer coisa interrompe.
  function andarMania(dt, m) {
    var v = Math.abs(Jogador.vx) + Math.abs(Jogador.vz), D = Jeito.MANIAS[vista.id], paz = dt > 0 && D && v < 0.15 && Jogador.noChao && Math.abs(vista.gy) + Math.abs(vista.gp) < 0.25 && m < 0.01 && A.troca <= 0 && A.recarga <= 0 && A.bombear <= 0 && A.espera <= 0 && !A.autoRecarga && G.fase === 0 && T.fase === 0 && A.empurra <= 0 && A.disparou > 2 && !morto()
      && !(typeof Afogados !== 'undefined' && Afogados.perseguindo > 0) && !(deFogoVazio());
    if (!paz) { vista.quieto = 0; vista.mw = Math.max(0, vista.mw - dt / 0.14); if (vista.mw <= 0) vista.mania = null; return; }
    vista.quieto += dt;
    if (!vista.mania) { if (vista.quieto < vista.proxima) return; vista.mania = D; vista.mt = 0; vista.mw = 0; vista.voltas = 0; }
    var antes = vista.mt, k; vista.mt += dt / vista.mania.dura; vista.mw = 1;
    for (k = 0; k < vista.mania.etapas.length; k++) { var E = vista.mania.etapas[k]; if (antes < E[0] && vista.mt >= E[0]) { som(E[1], E[2] || 0.35, Jogador.pos.x, Jogador.pos.z); empurrao(3, 0.35); empurrao(1, 0.08); } }
    if (vista.mania.gira && antes < vista.mania.gira[0] && vista.mt >= vista.mania.gira[0]) vista.giraAlvo += Math.PI / 3 * vista.mania.gira[1] * 2;
    if (vista.mt >= 1) { vista.mania = null; vista.mw = 0; vista.quieto = 0; vista.proxima = 13 + sorte() * 9; }
  }
  function deFogoVazio() { return fogo() && noPente() <= 0; }

  /** Quanto a arma está levantada `t` segundos depois do tiro: sobe em 35 ms, volta em `volta`, passa um pouco do ponto e assenta. */
  function tranco(t, volta) {
    if (t < 0.035) return Math.sin(t / 0.035 * 1.5708);
    var u = (t - 0.035) / volta;
    return u > 2.6 ? 0 : Math.exp(-2.4 * u) * Math.cos(3 * u);
  }
  /** Vai e vem do ferrolho sozinho: recua em `ida` s e volta em `volta` s. */
  function vaivem(t, S) { return t < S[0] ? Math.sin(t / S[0] * 1.5708) : t < S[0] + S[1] ? 1 - suaveS((t - S[0]) / S[1]) : 0; }

  function animar(dt) {
    if (!garantirMalha()) return;
    vestir(); uFino.value = Palco.q && Palco.q.nome === 'baixa' ? 0 : 1;
    var E = vista.E, I = vista.info, g = gesto(), p = vista.p, e = vista.e, o = vista.o, k, m = suaveS(A.mira), deFogo = fogo(), G2 = GESTOS[vista.id] || g;
    var C = vista.C, le = vista.le, fam = vista.familia, X = Jeito.CORRE[fam];
    for (k = 0; k < 6; k++) { p[k] = C ? C.repouso[k] : misturar(E.quadril[k], E.mira[k], m); e[k] = 0; le[k] = C && C.esquerda ? C.esquerda[k] : Jeito.MAO_BAIXO[k]; }
    vista.solta = C && C.esquerda ? 1 : 0;
    if (deFogo) p[1] = misturar(E.quadril[1], -I.alca, m);          // o topo da massa fica exatamente no centro da tela
    var solto = 1 - m * 0.96, x = M6.x, r1 = Math.sqrt(vista.peso);
    molejar(dt, m); andarMania(dt, m);
    // o passo: um oito deitado, com os ombros; a respiração quando se para
    var v = Math.sqrt(Jogador.vx * Jogador.vx + Jogador.vz * Jogador.vz), f = Jogador.passada, amp = Jogador.noChao ? Math.min(1, v / 3.2) * solto : 0, corre = vista.corre = misturar(vista.corre || 0, Jogador.correndo && Jogador.noChao ? 1 : 0, suave(Jogador.correndo ? 9 : 13, dt));
    if (corre < 0.002) corre = 0;
    var anda = amp * (1 - corre), sf = Math.sin(f), cf = Math.cos(f), s2 = Math.sin(f * 2);
    p[0] += cf * 0.0115 * anda * r1; p[1] -= (0.5 + 0.5 * Math.cos(f * 2)) * 0.013 * anda * r1; p[2] += s2 * 0.004 * anda; p[3] += s2 * 0.014 * anda; p[4] += cf * 0.014 * anda; p[5] += cf * 0.026 * anda * r1;
    vista.ar = ((vista.ar || 0) + dt) % 62.832;
    var calmo = solto * (1 - 0.5 * amp), sopro = Math.sin(vista.ar * 1.6);
    p[1] += sopro * 0.0045 * calmo; p[0] += Math.sin(vista.ar * 0.9) * 0.003 * calmo; p[3] += Math.sin(vista.ar * 1.6 + 0.7) * 0.012 * calmo; p[5] += Math.sin(vista.ar * 0.7) * 0.012 * calmo; p[4] += Math.sin(vista.ar * 0.5 + 1) * 0.008 * calmo;
    // correr: a arma sai da frente. A curta e a de uma mão bombeiam com o braço; a comprida vai atravessada no peito
    if (corre > 0) {
      var B = X.bomba, Q = X.rola, w1 = suaveS(corre);
      for (k = 0; k < 6; k++) p[k] = misturar(p[k], X.pose[k], w1);
      p[0] += cf * Q[0] * w1; p[1] += (sf * B[0] - Math.cos(f * 2) * Q[1] * 0.5) * w1; p[2] -= sf * B[1] * w1; p[3] += (sf * B[2] + s2 * 0.03) * w1; p[5] += cf * Q[2] * w1; p[4] += cf * Q[2] * 0.5 * w1;
      if (X.esquerda) { vista.solta = Math.max(vista.solta, w1); for (k = 0; k < 6; k++) le[k] = misturar(le[k], X.esquerda[k], w1); le[1] -= (sf * B[0] + Math.cos(f * 2) * Q[1] * 0.5) * w1; le[2] += sf * B[1] * w1; le[3] -= sf * B[2] * w1; le[0] += cf * Q[0] * w1; }
    }
    vista.baixo = misturar(vista.baixo || 0, Jogador.agachado ? 1 : 0, suave(9, dt)); p[5] += vista.baixo * 0.13 * solto * (deFogo ? 1 : 0); p[1] -= vista.baixo * 0.012 * solto;   // agachado, a arma deita um pouco e vem junto do corpo
    for (k = 0; k < 6; k++) p[k] += x[k] * solto;
    if (vista.solta > 0) for (k = 0; k < 3; k++) le[k] += x[k] * 0.8;
    // tranco do tiro: gira em volta do punho, sobe e vem para trás
    vista.tiroT += dt;
    var c = vista.coice = tranco(vista.tiroT, g.volta) + vista.k0 * Math.exp(-vista.tiroT / 0.05);
    if (vista.tiroT > 3) c = vista.coice = 0;
    p[3] += c * g.giro * GRAU * (1 - m * 0.45); p[2] += Math.max(0, c) * g.tras; p[1] += c * g.giro * 0.0011 * (1 - m * 0.7); p[5] += c * vista.ladoTiro * g.giro * 0.0045; p[4] += c * vista.ladoTiro * g.giro * 0.0022 * (1 - m);
    if (vista.seco > 0) { p[3] -= Math.sin(vista.seco * Math.PI) * 0.018; vista.seco = Math.max(0, vista.seco - dt * 9); }

    // peça móvel, da mais fraca para a mais forte: seca e aberta, tiro, bomba de mão, sacar, recarga
    var mu = g.prende && deFogo && noPente() <= 0 ? 1 : 0, mg = 0, ciclo = -1, puxa = 0;
    if (g.solta) mu = Math.max(mu, vaivem(vista.tiroT, g.solta));
    if (g.corda) mu = deFogo && noPente() <= 0 ? Math.min(1, vista.tiroT / 0.03) : 0;            // corda: 1 = solta
    if (g.manual && !A.semCiclo && A.ciclo < g.manual[1]) ciclo = (A.ciclo - g.manual[0]) / (g.manual[1] - g.manual[0]);
    if (A.bombear > 0) ciclo = 1 - A.bombear / 0.34;
    vista.entradaT += dt;
    var tq = sacando(); vista.tira = tq > vista.tira ? Math.min(tq, vista.tira + dt / 0.14) : tq;
    if (ciclo < 0 && g.entrada === 'bomba' && vista.entradaT < 0.62 && A.troca <= SOBE && vista.tiroT > 1) { ciclo = (vista.entradaT - 0.2) / 0.34; if (vista.entradaT >= 0.3 && vista.entradaT - dt < 0.3) som('bomba', 0.5, Jogador.pos.x, Jogador.pos.z); }
    if (ciclo >= 0 && ciclo < 1) {
      if (I.movel && I.movel.giro) {                                                              // ferrolho de mão: levanta, puxa, empurra, baixa
        mg = suaveS((ciclo - 0.14) / 0.14) * (1 - suaveS((ciclo - 0.7) / 0.13)); mu = suaveS((ciclo - 0.28) / 0.2) * (1 - suaveS((ciclo - 0.52) / 0.18)); puxa = suaveS(ciclo / 0.14) * (1 - suaveS((ciclo - 0.84) / 0.16));
      } else mu = suaveS(ciclo / 0.45) * (1 - suaveS((ciclo - 0.5) / 0.42));
      var peso = Math.sin(Math.min(1, ciclo) * Math.PI);
      p[3] += (mu * 0.07 - mg * 0.03) * (1 - m * 0.6) + peso * 0.03; p[2] += mu * 0.018; p[5] += (peso * 0.09 + mg * 0.05) * (1 - m * 0.7); p[1] -= peso * 0.012 * (1 - m);
    }

    // sacar: em 120 ms a da mão vai para o lugar dela; em 260 ms a outra está pronta, e até 620 ms ainda se ajeita
    var chega = 1;
    if (A.troca > SOBE || !A.trocou) { var q = 1 - (A.troca - SOBE) / DESCE, U = Jeito.GUARDA[C ? 'corpo' : fam === 'arremesso' ? fam : fam === 'curta' ? 'curta' : 'longa']; q = limitar(q, 0, 1); q *= q; for (k = 0; k < 6; k++) p[k] += U[k] * q; e[1] -= q * 0.1; le[1] -= q * 0.3; }
    else if (vista.entradaT < 0.62) {
      var s = vista.entradaT, a1 = Math.exp(-Math.pow((s - 0.34) / 0.09, 2)), W = vista.saca;
      curva(W.c, 6, s, _c); for (k = 0; k < 6; k++) p[k] += _c[k] * (1 - m);
      if (W.e) { chega = suaveS((s - W.e + 0.16) / 0.16); e[0] -= (1 - chega) * 0.1; e[1] -= (1 - chega) * 0.26; e[2] += (1 - chega) * 0.08; }
      if (C && C.esquerda) le[1] -= 0.3 * (1 - suaveS(s / 0.28));
      if (g.entrada === 'confere') { mu = Math.max(mu, a1 * 0.42); if (s >= 0.36 && s - dt < 0.36) som('ferrolho', 0.35, Jogador.pos.x, Jogador.pos.z); }
      else if (g.entrada === 'tambor') { if (s < dt + 1e-6) vista.giraAlvo += Math.PI * 2; }
    }
    vista.gira = misturar(vista.gira, vista.giraAlvo, suave(g.entrada === 'tambor' && vista.entradaT < 0.8 ? 7 : 40, dt));

    // recarga: peso `rw` entra em 90 ms e, no fim ou no cancelamento, devolve tudo à pose sem salto
    var R = RECARGAS[vista.id], quer = 0, r = vista.rr, forma = '';
    if (A.recarga > 0 && A.recargaDe > 0) { quer = R && R.umaUma ? 1 : suaveS(((fimDaRecarga()) - r) / 0.17); vista.rw = vista.rEntra && vista.rw < quer ? Math.min(quer, vista.rw + dt / 0.09) : quer; if (vista.rw >= quer) vista.rEntra = vista.rEntra && quer >= 1; }
    else vista.rw = Math.max(0, vista.rw - dt / 0.17);
    var w = suaveS(vista.rw), penteAqui = !g.corda && !!g.parado || !!g.corda && deFogo && noPente() > 0, fora = false;
    for (k = 0; k < 6; k++) o[k] = 0;
    if (R && w > 0) {
      curva(R.arma, 6, A.vazia || !R.cheia ? r : Math.min(r, 0.63), _c);
      for (k = 0; k < 6; k++) p[k] += _c[k] * w;
      p[0] = misturar(p[0], p[0] * 0.8, w);
      curva(R.mao, 6, A.vazia || !R.cheia ? r : Math.min(r, 0.61), _c2);
      forma = 'esquerdaPega';
      if (A.vazia || !R.cheia) { if (R.movel) mu = g.corda ? (noPente() > 0 ? 0 : misturar(mu, curva1(R.movel, r), w)) : r < 0.6 && g.prende && !A.entrou ? 1 : Math.max(mu * (1 - w), curva1(R.movel, r) * w + (g.prende && r < 0.785 ? w : 0)); if (g.prende) mu = Math.min(1, mu); }
      if (R.abre) mg = Math.max(mg * (1 - w), curva1(R.abre, r) * w);
      if (R.direita) { var D4 = R.direita; puxa = Math.max(puxa, Math.max(suaveS((r - D4[0]) / 0.03) * (1 - suaveS((r - D4[1] + 0.03) / 0.03)), suaveS((r - D4[2]) / 0.03) * (1 - suaveS((r - D4[3] + 0.03) / 0.03))) * w); }
      // o pente: no lugar, caindo, na mão ou encaixado
      if (r < R.sai) { /* ainda no lugar */ }
      else if (r < R.cai) { fora = true; if (R.solta) { var cai = (r - R.sai) * A.arma.recarga; o[1] = -4.9 * cai * cai - cai * 0.35; o[2] = cai * 0.12; o[3] = -cai * 1.6; } else naMao(R, o); }
      else if (r < R.traz) { fora = true; penteAqui = false; }
      else if (r < R.entra) { fora = true; penteAqui = true; naMao(R, o); }
      else if (R.some) { penteAqui = r < R.some; fora = true; if (vista.id === 'rifle-de-caca') { penteAqui = r < R.some; } if (penteAqui && vista.id === 'revolver') { o[2] = 0; } }
      if (vista.id === 'rifle-de-caca' && r >= R.traz) naMao(R, o);
      if (vista.id === 'escopeta' && r >= R.traz) naMao(R, o);
      if (A.recarga <= 0 && vista.id !== 'escopeta' && !g.parado) penteAqui = penteAqui && w > 0.5;
      if (A.recarga <= 0 && g.parado && !g.corda) penteAqui = true;                                  // cancelou: o pente volta deslizando
      for (k = 0; k < 6; k++) o[k] *= w;
      fora = fora || (g.parado && (o[1] !== 0 || o[2] !== 0));
    } else if (!g.parado) penteAqui = false;
    var MN = vista.mania;
    if (MN && vista.mw > 0 && w <= 0) {
      var mw = suaveS(vista.mw), mt = vista.mt;
      curva(MN.arma, 6, mt, _c); for (k = 0; k < 6; k++) p[k] += _c[k] * mw;
      if (MN.mao) { curva(MN.mao, 6, mt, _c2); if (mt > 0.1 && mt < 0.93) { forma = 'esquerdaPega'; w = mw; } }
      if (MN.esq) { curva(MN.esq, 6, mt, _c3); for (k = 0; k < 6; k++) le[k] = misturar(le[k], _c3[k], mw); }
      if (MN.movel) mu = Math.max(mu, curva1(MN.movel, mt) * mw); if (MN.abre) mg = Math.max(mg, curva1(MN.abre, mt) * mw);
      if (MN.direita) puxa = Math.max(puxa, suaveS((mt - MN.direita[0]) / 0.07) * (1 - suaveS((mt - MN.direita[1] + 0.07) / 0.07)) * mw);
    }
    // mão esquerda: no apoio (acompanhando a bomba) ou na coreografia
    var es = I.esq || ZERO3;
    e[0] += es[0]; e[1] += es[1]; e[2] += es[2];
    if (vista.id === 'escopeta') e[2] += mu * I.movel.curso;
    if (C && C.duas) e[2] += C.duas;
    if (forma) {
      if (w < 0.22 && !R.umaUma || w < 0.12) { forma = ''; e[1] -= w * 0.06; }
      else for (k = 0; k < 6; k++) e[k] = k < 3 ? misturar(E === ENCAIXES.curta ? PUNHO_E[k] : es[k] + (k === 1 ? -0.03 : 0), _c2[k], w) : _c2[k] * w;
    }
    if (deFogo && corre > 0 && X.esquerda && chega < 1) vista.solta = 0;
    vista.mu = mu; vista.mg = mg; vista.puxa = puxa; vista.forma = forma; vista.penteAqui = penteAqui; vista.penteFora = fora;
    if (C) golpear(p, le); riscarArco(); if (C) { /* já bateu */ } else if (E === ENCAIXES.arremesso && T.fase) { curva(LANCE, 6, faseArremesso(), _c); for (k = 0; k < 6; k++) p[k] += _c[k]; if (T.fase === 1) p[1] += Math.sin(vista.ar * 5) * 0.0018; }
    // sombra do lugar e clarão nas mãos
    vista.sombraT -= dt;
    if (vista.sombraT <= 0) { vista.sombraT = 0.2; var comodo = typeof Construcoes !== 'undefined' && Construcoes.luzEm ? Construcoes.luzEm(Jogador.pos.x, Jogador.pos.y + 1.4, Jogador.pos.z) : 1; vista.sombraAlvo = comodo < 1 ? comodo : 1 - 0.4 * (typeof Pedacos !== 'undefined' && typeof Pedacos.sombraEm === 'function' ? Pedacos.sombraEm(Jogador.pos.x, Jogador.pos.z) : 0); }
    vista.sombra = misturar(vista.sombra, vista.sombraAlvo || 1, suave(8, dt)); uTom.value = vista.sombra;
    vista.luz = G2.clarao > 0 && vista.tiroT < 0.085 ? (1 - vista.tiroT / 0.085) * 0.11 * G2.clarao : 0;
    andarMaos(dt);
    if (morto()) { vista.caiu = Math.min(1, (vista.caiu || 0) + dt / 0.25); p[1] -= 0.6 * vista.caiu * vista.caiu; p[3] -= vista.caiu * 0.5; } else vista.caiu = 0;
  }
  var ZERO3 = [0, 0, 0], PUNHO_E = [-0.03, -0.06, 0], PUNHO_D = [0.031, 0.083, 0.014], EIXO_Z = new THREE.Vector3(0, 0, 1), UM = new THREE.Vector3(1, 1, 1), _p1 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _w2 = new THREE.Matrix4();
  /** O que está na mão acompanha a mão: zero quando ela chega ao ponto do encaixe. */
  function naMao(R, o) {
    curva(R.mao, 6, vista.rr, _c2); curva(R.mao, 6, R.entra, _c3);
    for (var k = 0; k < 6; k++) o[k] = _c2[k] - _c3[k];
  }

  function calcularBoca() {
    var B = vista.info ? vista.info.boca : null;
    if (!B || !vista.malha) { vista.boca.copy(Jogador.pos); vista.boca.y += 1.4; return; }
    vista.boca.set(B[0], B[1], B[2]).applyMatrix4(vista.malha.matrix);
  }
  /** Matriz da peça móvel no espaço da arma: anda, abre em volta do pivô e gira no próprio eixo. */
  function matrizMovel(saida) {
    var V = vista.info.movel, P = V.pivo, a = V.giro ? V.giro * vista.mg : 0;
    if (V.corda !== undefined) { var s = 1 - vista.mu * 0.965; saida.makeScale(1, 1, s); saida.setPosition(0, vista.mu * 0.004, V.corda * (1 - s)); return saida; }
    saida.identity();
    if (a) { if (V.eixo === 'x') saida.makeRotationX(a); else saida.makeRotationZ(a); _w.makeTranslation(-P[0], -P[1], -P[2]); saida.multiply(_w); saida.elements[12] += P[0]; saida.elements[13] += P[1]; saida.elements[14] += P[2]; }
    if (V.miolo && vista.gira) { _w.makeRotationZ(vista.gira); _w.setPosition(V.miolo[0] - Math.cos(vista.gira) * V.miolo[0] + Math.sin(vista.gira) * V.miolo[1], V.miolo[1] - Math.sin(vista.gira) * V.miolo[0] - Math.cos(vista.gira) * V.miolo[1], 0); saida.multiply(_w); }
    if (V.curso) saida.elements[14] += V.curso * vista.mu;
    return saida;
  }

  /** Do punho da mão `mao` (no espaço da câmera) até o cotovelo, que quase não sai do lugar. Usa `_m`. */
  function antebraco(lado, mao, saida) {
    var x = mao.elements[12], y = mao.elements[13];
    _p1.set(PUNHO_D[0] * lado, PUNHO_D[1], PUNHO_D[2]).applyMatrix4(mao);
    _v.set(lado * 0.4 + (x - lado * 0.27) * 0.45 - _p1.x, -0.5 + (y + 0.25) * 0.3 - _p1.y, 0.06 - _p1.z);
    _q1.setFromUnitVectors(EIXO_Z, _v.normalize()); saida.multiplyMatrices(_m, _w2.compose(_p1, _q1, UM));
  }

  // ── dedos, e o que se come, bebe e usa ───────────────────────────────────────────────────
  // Durante o gesto a arma desce, as quatro malhas viram mãos e item (15-coisas-na-mao.js) e voltam a ser arma: nenhuma chamada a mais.
  var dedos = new Float32Array(10), ATRASO = [0.09, 0.05, 0.02, 0, 0.12], ESTENDE = [0, 0.3, 1, 0.55, 1, 0.9, 0, 1, 0], _cam = new Float32Array(6);
  function todos(de, v) { for (var i = 0; i < 5; i++) dedos[de + i] = v; }
  /** Para onde cada dedo vai, e a arma que abaixa enquanto as mãos fazem outra coisa. Só em 1ª pessoa. */
  function andarMaos(dt) {
    var J = Jogador.cam === 1 ? Jogador.gesto : null, nome = J && J.k > 0 ? J.nome : '', C = vista.C, i, q, w, le = vista.le, p = vista.p, s = vista.entradaT, ja = false;
    vista.coisa = 0; if (Jogador.gesto && Jogador.gesto.k > 0 && Jogador.gesto.item) Coisas.preparar(Jogador.gesto.item);
    if (nome && Coisas.CAMINHO[nome] && !(A.troca > 0)) {
      vista.coisa = J.k; q = suaveS(J.k * 2); p[1] -= 0.36 * q; p[2] += 0.06 * q; p[3] -= 0.55 * q; p[5] -= 0.2 * q; le[1] -= 0.36 * q;
      if (J.k > 0.5) { dedosDaCoisa(J, nome); ja = true; }
    } else if ((nome === 'pegar' || nome === 'porta') && G.fase === 0 && A.recarga <= 0) {            // a esquerda vai lá e volta
      q = suaveS(J.k) * curva1(ESTENDE, J.dura > 0 ? limitar(J.t / J.dura, 0, 1) : 0); w = nome === 'porta';
      if (!C) { vista.solta = Math.max(vista.solta, q); le[3] = misturar(le[3], w ? 0.25 : -0.25, q); le[4] = misturar(le[4], 0.1, q); le[5] = misturar(le[5], 0, q); }
      else vista.solta = Math.max(vista.solta, q);
      le[0] = misturar(le[0], -0.075, q); le[1] = misturar(le[1], w ? -0.075 : -0.15, q); le[2] = misturar(le[2], w ? -0.52 : -0.48, q);
      vista.pega = w ? 1 : 1 - suaveS((J.t / J.dura - 0.45) / 0.15);
    } else vista.pega = -1;
    if (!ja) {
      var foge = Math.max(0, vista.coice), arruma = vista.mania ? Math.sin(vista.mt * vista.mania.dura * 5) : 0;
      if (C && !(C.duas) && vista.id === 'maos') {                                                    // mãos nuas: soltas; o soco fecha, o empurrão abre
        var bate = G.fase > 0, abre = A.empurra > 0; for (i = 0; i < 10; i++) dedos[i] = bate ? -0.03 : abre ? 1.15 : misturar(0.9 + 0.1 * Math.sin(vista.ar * 1.3 + i * 0.8), 0.35, vista.corre || 0);
      } else if (C || vista.familia === 'arremesso') {                                                   // no cabo: firme no golpe, ajeitando à toa; saca fechando do mínimo ao indicador
        for (i = 0; i < 5; i++) { q = s < 0.6 ? 1 - suaveS((s - 0.06 - ATRASO[i]) / 0.16) : 0; dedos[i] = Math.max(q * 0.7, G.fase > 0 ? -0.02 : 0.05 + 0.05 * Math.sin(vista.ar * 0.8 + i * 0.7) + (arruma ? 0.16 * Math.max(0, Math.sin(vista.mt * 14 - i * 0.8)) : 0)); }
        if (T.fase === 2 && T.saiu) todos(0, 0.95);
        for (i = 0; i < 5; i++) dedos[5 + i] = C && C.duas ? dedos[i] : A.empurra > 0 ? 1.1 : 0.7;
      } else {
        var livre = suaveS(A.mira), atira = vista.tiroT < 0.13;
        dedos[0] = atira ? -0.14 : (A.guarda > 0.5 || livre > 0.5) && A.recarga <= 0 ? 0.14 : 1;       // fora do gatilho até precisar dele
        for (i = 1; i < 5; i++) { q = s < 0.6 ? 1 - suaveS((s - 0.08 - ATRASO[i]) / 0.16) : 0; dedos[i] = Math.max(q * 0.8, 0.05 + 0.04 * Math.sin(vista.ar * 0.8 + i * 0.9) + foge * 0.16 + (arruma ? 0.2 * Math.max(0, Math.sin(vista.mt * 12 - i * 0.7)) : 0)); }
        if (A.recarga > 0) dedos[4] = 0.15 + 0.6 * Math.max(0, 1 - Math.abs(vista.rr - 0.12) / 0.09);   // o polegar aperta o retém
        for (i = 0; i < 5; i++) dedos[5 + i] = vista.forma ? 0 : Math.max(s < 0.6 ? 0.9 * (1 - suaveS((s - 0.2 - ATRASO[i]) / 0.16)) : 0, 0.05 + 0.04 * Math.sin(vista.ar * 0.7 + i * 0.8 + 2) + foge * 0.3 + (vista.solta > 0.4 ? 0.55 : 0));
      }
      if (vista.forma) {                                                                             // pinça: aberta de mão vazia, fecha ao chegar na peça
        q = vista.penteFora && vista.penteAqui || A.recarga > 0 && curva1(RECARGAS[vista.id] && RECARGAS[vista.id].movel, vista.rr) > 0.02 || A.recarga <= 0 ? 0 : 0.7; todos(5, q);
      }
      if (vista.puxa > 0.02) todos(0, vista.puxa > 0.6 ? 0 : 0.7);
      if (vista.pega >= 0) todos(5, vista.pega);
    }
    var U = uDedos.value, k = dt > 0 ? suave(vista.tiroT < 0.13 ? 40 : 15, dt) : 1;
    for (i = 0; i < 10; i++) U[i] = misturar(U[i], dedos[i], k);
  }
  /** Fração do gesto já andada; os que não têm fim (água do poço, revirar) dão voltas. */
  function andamento(g) { return g.dura > 0 ? limitar(g.t / g.dura, 0, 1) : (g.t % 1.6) / 1.6; }
  function passoDe(P, u) { for (var n = 0, i = 0; i < P.length; i++) if (u >= P[i]) n = i + 1; return n; }
  /** Quanto a mão direita está do item (0) para a boca (1). */
  function rumoABoca(nome, C, u) {
    if (C.vezes) { var q = 0.5 - 0.5 * Math.cos(u * Math.PI * 2 * C.vezes); return q * q * (3 - 2 * q); }
    return nome === 'engolir' ? suaveS((u - 0.32) / 0.2) : 0;
  }
  function dedosDaCoisa(g, nome) {
    var I = Coisas.item(g.item), C = Coisas.CAMINHO[nome], u = andamento(g), i;
    if (nome === 'beber-agua') { for (i = 0; i < 10; i++) dedos[i] = 0.9; return; }
    if (nome === 'vasculhar') { for (i = 0; i < 10; i++) dedos[i] = 0.35 + 0.45 * Math.sin(g.t * 9 + i * 0.5 + (i > 4 ? 2 : 0)); return; }
    if (nome === 'enfaixar') { todos(5, I && I.passa ? 0.35 : 0); for (i = 0; i < 5; i++) dedos[i] = I && I.passa ? 0.25 : 0.55 + 0.2 * Math.sin(g.t * 3 + i * 0.5); return; }
    todos(5, !I ? 0.2 : I.palma ? (I.forma === 'prato' ? -0.45 : 0.15) : I.raio ? (I.raio - 0.02 + (I.raio > 0.027 ? 0.006 : 0)) / 0.035 : 0);   // com folga: o dedo não entra na lata
    if (nome === 'comer') dedos[5] += 0.12 * Math.max(0, Math.sin(g.t * 5));
    todos(0, nome === 'beber' && u > 0.36 || nome === 'engolir' && u > 0.55 ? 0.7 : 0);
  }
  // a pinça da direita com as costas da mão para quem olha: gira em volta do próprio braço
  var VIRADA_D = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(0.42, -0.5, 0.76).normalize(), 2.6), VIRADA_E = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(-0.42, -0.5, 0.76).normalize(), -2.6);
  var _l = new THREE.Matrix4(), _r = new THREE.Matrix4(), _a = new THREE.Matrix4(), BOCA = [0.004, -0.17, -0.27], bracoD = null, deitado = null;
  function mostra(m, geo, matriz) {
    m.visible = !!geo; if (!geo) return;
    m.geometry = geo; m.matrix.multiplyMatrices(_m, matriz); m.matrixWorldNeedsUpdate = true; m.material = vista.material; m.onBeforeRender = antes; m.onAfterRender = longe;
  }
  /** O antebraço direito inteiro, com a mão, ao longo de +Z a partir do punho: é nele que a faixa enrola. */
  function fazerBraco() {
    deitado = new THREE.Matrix4().makeRotationFromQuaternion(_q1.setFromUnitVectors(_v.set(0.05, 1, 0.12).normalize(), EIXO_Z));
    _w.makeTranslation(-PUNHO_D[0], -PUNHO_D[1], -PUNHO_D[2]); deitado.multiply(_w);
    var mao = vista.maos.direitaCabo.clone().applyMatrix4(deitado), manga = Malhas.maoSolta.semDedos(vista.maos.manga), T1 = new THREE.Matrix3().setFromMatrix4(deitado), a = mao.attributes, i, v = new THREE.Vector3(), L = [[a.mexe1, vista.maos.direitaCabo.attributes.mexe1], [a.mexe2, vista.maos.direitaCabo.attributes.mexe2], [a.normal2, vista.maos.direitaCabo.attributes.normal2]];
    for (var q = 0; q < 3; q++) for (i = 0; i < L[q][0].count; i++) { v.fromBufferAttribute(L[q][1], i).applyMatrix3(T1); L[q][0].setXYZ(i, v.x, v.y, v.z); }
    var nn = vista.maos.direitaCabo.attributes.normal; for (i = 0; i < nn.count; i++) { v.fromBufferAttribute(nn, i); var tam = v.length(); v.applyMatrix3(T1).setLength(tam); a.normal.setXYZ(i, v.x, v.y, v.z); }   // o tamanho da normal diz de que é feito
    bracoD = Malhas.fundir([mao, manga]); mao.dispose(); manga.dispose();
  }
  /** Mãos e item em 1ª pessoa. Usa `_m` (câmera × escala). */
  function porCoisa() {
    var g = Jogador.gesto, nome = g.nome, I = Coisas.item(g.item), id = g.item, C = Coisas.CAMINHO[nome], H = vista.maos, u = andamento(g), some = 1 - suaveS((g.k - 0.5) * 2), n = passoDe(C.passo, u), i;
    var M = vista.malha, L = vista.esquerda, V = vista.movel, X = vista.extra, x = M6.x;
    rastro.malha.visible = false; M.visible = L.visible = V.visible = X.visible = false;
    curva(C.e, 6, u, _cam);
    var bx = x[0] * 0.8 + Math.sin(vista.ar * 1.1) * 0.0025, by = x[1] * 0.8 + Math.sin(vista.ar * 1.6) * 0.003 - some * 0.34;
    if (nome === 'beber-agua' || nome === 'vasculhar') {
      var a = g.t * (nome === 'vasculhar' ? 7.4 : 4.2), sobe = nome === 'vasculhar' ? 0 : suaveS(0.5 + 0.5 * Math.sin(a - 0.9));
      for (i = -1; i <= 1; i += 2) {
        if (nome === 'vasculhar') _r.makeRotationFromEuler(_e.set(-0.25 + 0.14 * Math.sin(a + i), i * 0.28 + 0.14 * Math.sin(g.t * 3.1), i * 0.15, 'YXZ')).setPosition(i * 0.1 + bx + 0.05 * Math.sin(g.t * 3.1 + 1), -0.17 + by + 0.03 * Math.max(0, Math.sin(a * i)), -0.42 + i * 0.05 * Math.sin(a + 0.8));
        else _r.makeRotationFromEuler(_e.set(-0.25 + 0.75 * sobe, i * 0.32, i * 0.32, 'YXZ')).setPosition(i * (0.052 - 0.01 * sobe) + bx, -0.29 + 0.15 * sobe + by, -0.38 + 0.13 * sobe);
        if (nome === 'vasculhar') _r.multiply(i < 0 ? VIRADA_E : VIRADA_D);
        mostra(i < 0 ? L : M, nome === 'vasculhar' ? i < 0 ? H.esquerdaPega : H.direitaPega : i < 0 ? H.esquerdaPalma : H.direitaPalma, _r);
      }
      return;
    }
    if (nome === 'enfaixar') {
      if (!bracoD) fazerBraco();
      var e = suaveS((u - 0.06) / 0.1), f = limitar((u - 0.12) / 0.7, 0, 1), volta = I && I.passa ? Math.sin(f * 22) : f * Math.PI * 9, N = Coisas.VOLTAS, dado = f * N, fim = suaveS((u - 0.86) / 0.12);
      // deitado na frente do peito, do cotovelo (embaixo, à direita) à mão (à esquerda)
      _q1.setFromUnitVectors(EIXO_Z, _v.set(0.86, -0.42, 0.26).normalize()); _a.compose(_p1.set(-0.085 + bx, -0.07 + by - 0.02 * fim, -0.37), _q1, UM); _w.makeRotationZ(0.5 + 0.12 * Math.sin(g.t * 2.2) - 0.5 * fim); _a.multiply(_w);
      mostra(M, bracoD, _a);
      var faixa = I ? Coisas.malha(id, 'voltas', 0) : null, cada = faixa ? (faixa.attributes.position.count - (I.tala ? 72 : 0)) / N : 0;
      if (faixa) { faixa.setDrawRange(0, (I.tala ? 72 : 0) + Math.floor(dado) * cada); if (dado >= 1 || I.tala) mostra(X, faixa, _a); }
      var zz = 0.05 + Math.min(N, dado) * 0.019, rr = 0.07; _v.set(-Math.sin(volta) * rr, Math.cos(volta) * rr, zz);
      if (I && I.passa) _v.set(0.012, 0.05, 0.06 + 0.17 * f + 0.028 * volta);
      _w.makeRotationZ(-0.5); _v.applyMatrix4(_w).applyMatrix4(_a);
      _v.x -= (1 - e) * 0.1 + fim * 0.12; _v.y -= (1 - e) * 0.12 + fim * 0.16;
      _l.makeRotationFromEuler(_e.set(-0.15 + 0.35 * Math.sin(volta) * (I && I.passa ? 0.2 : 1), -0.55, 0.15 - 0.3 * Math.cos(volta) * (I && I.passa ? 0 : 1), 'YXZ')).setPosition(_v.x, _v.y, _v.z);
      _w.multiplyMatrices(_l, VIRADA_E); mostra(L, H.esquerdaPega, _w);
      if (!I) return;
      if (I.passa) { _w.makeRotationX(Math.PI / 2); _w.setPosition(0, 0, -0.02); _w.premultiply(deitado); _w.premultiply(_a); mostra(V, Coisas.malha(id, 'pote', 0), _w); }
      else { _w.makeRotationX(volta); _w.setPosition(0, 0.004, -0.018); _r.makeTranslation(0, 0, 0.018); _w.multiply(_r); _w.premultiply(_l); mostra(V, Coisas.malha(id, 'rolo', 0), _w); }
      return;
    }
    // os que cabem na mão esquerda
    var tremor = nome === 'comer' ? Math.sin(g.t * 19) * 0.0012 : 0, xL = I && I.raio ? I.raio - 0.02 : 0;
    _l.makeRotationFromEuler(_e.set(_cam[3] + x[3] * 0.5, _cam[4], _cam[5], 'YXZ')).setPosition(_cam[0] + bx, _cam[1] + by + tremor, _cam[2]);
    mostra(L, !I ? H.esquerdaPega : I.palma ? H.esquerdaPalma : I.raio ? H.esquerdaCopo : H.esquerdaPega, _l);
    if (!I) return;
    if (I.sobe) { _w.makeTranslation(0, I.sobe, 0); _l.multiply(_w); }
    mostra(V, Coisas.malha(id, I.forma, Math.min(n, 3)), _l);
    if (nome === 'comer' || nome === 'injetar') return;
    // a direita: da peça à boca
    var q = rumoABoca(nome, C, u), larga = 0, col = nome === 'colher', px = xL, py = 0.0465, pz = 0, torce = 0;
    if (col) { px = xL + (I.palma ? 0.008 : 0); py = (I.forma === 'lata' ? 0.036 : I.forma === 'tigela' ? 0.046 : 0.022) - 0.003 * n; pz = I.palma ? -0.012 : 0; }
    else if (nome === 'beliscar') py = 0.062 - 0.01 * n;
    else if (nome === 'engolir') { px = 0.012; pz = 0.004; larga = suaveS((u - 0.6) / 0.25); }
    else { py = I.forma === 'vidro' ? 0.056 : I.forma === 'coco' ? 0.03 : 0.11; larga = I.forma === 'coco' ? 1 : suaveS((u - C.tampa) / 0.16); torce = Math.sin(limitar((u - C.abre[0]) / (C.abre[1] - C.abre[0]), 0, 1) * Math.PI * 3) * 0.5; py += 0.02 * suaveS((u - C.tampa + 0.02) / 0.05); }
    if (larga >= 1) return;
    _v.set(px, py, pz).applyMatrix4(_l); var ax = _v.x, ay = _v.y, az = _v.z;
    var arco = Math.sin(q * Math.PI);
    ax = misturar(ax, BOCA[0] + bx, q); ay = misturar(ay, BOCA[1] + by, q) + arco * 0.022; az = misturar(az, BOCA[2], q) - arco * 0.012;
    if (col) _e.set(-0.1 + 0.2 * q, 0.35 + 0.15 * q, -0.1, 'YXZ'); else _e.set(-0.1 + 0.2 * q, 0.72 - 0.1 * q, -0.1 + torce, 'YXZ');
    _r.makeRotationFromEuler(_e);
    if (col) { _v.set(Coisas.COLHER[0], Coisas.COLHER[1], Coisas.COLHER[2]).applyMatrix4(_r); ax -= _v.x; ay -= _v.y; az -= _v.z; }
    _r.setPosition(ax + larga * 0.12, ay - larga * 0.3, az + larga * 0.03);
    _w.multiplyMatrices(_r, VIRADA_D); mostra(M, H.direitaPega, _w);
    if (col) mostra(X, Coisas.malha(id, 'colher', q < 0.5 && Math.sin(u * Math.PI * 2 * C.vezes) < 0 ? 1 : 0), _r);
    else if (nome === 'beber') { _w.makeRotationX(0.5); _w.setPosition(0, -0.004, -0.004); _w.premultiply(_r); mostra(X, Coisas.malha(id, 'tampinha', 0), _w); }
    else { var tem = nome === 'engolir' ? n > 0 && u < 0.55 : Math.sin(u * Math.PI * 2 * C.vezes) >= 0 || q > 0.6 && Math.sin(u * Math.PI * 2 * C.vezes) >= -0.2; if (tem) mostra(X, Coisas.malha(id, I.pega, 0), _r); }
  }
  /** Em 3ª pessoa: o item na mão esquerda do boneco, inclinado como na 1ª; com colher, ela vai na direita. */
  function coisaNoBoneco(boneco) {
    var g = Jogador.gesto, nome = g.nome, id = g.item, I = Coisas.item(id), C = Coisas.CAMINHO[nome], u = andamento(g), n = passoDe(C.passo, u), X = vista.extra, V = vista.movel, B = boneco.matrizes;
    if (!C || boneco.some.value > 0.55) return;
    _m.identity(); curva(C.e, 6, u, _cam);
    _v.set(0, -Malhas.BONECO.mao, 0.012).applyMatrix4(B[6]);
    _l.makeRotationFromEuler(_e.set(nome === 'enfaixar' ? 0 : _cam[3], Jogador.rumo + Math.PI, 0, 'YXZ')).setPosition(_v.x, _v.y, _v.z);
    mostra3(V, Coisas.malha(id, I.forma, Math.min(n, 3)), _l);
    if (vista.malha.visible) return;                      // colher e faixa só entram quando a arma já saiu: no máximo uma malha a mais
    if (nome === 'enfaixar') {
      var faixa = Coisas.malha(id, 'voltas', 0), t0 = I.tala ? 72 : 0, dado = Math.floor(limitar((u - 0.12) / 0.7, 0, 1) * Coisas.VOLTAS);
      faixa.setDrawRange(0, t0 + dado * (faixa.attributes.position.count - t0) / Coisas.VOLTAS);
      _w.makeRotationX(-Math.PI / 2); _w.setPosition(0, -Malhas.BONECO.mao + 0.02, 0.006); _r.multiplyMatrices(B[7], _w); if (dado > 0 || t0) mostra3(X, faixa, _r);
    } else if (nome === 'colher') {
      var q = rumoABoca(nome, C, u);                      // da lata para o rosto: a ponta vira junto
      _v.set(0, -Malhas.BONECO.mao - 0.03, 0.02).applyMatrix4(B[7]); _r.makeRotationFromEuler(_e.set(0.1 + 0.45 * q, Jogador.rumo + Math.PI + 0.5 + 1.6 * q, 0, 'YXZ')).setPosition(_v.x, _v.y, _v.z); mostra3(X, Coisas.malha(id, 'colher', 0), _r);
    }
  }
  function mostra3(m, geo, matriz) { mostra(m, geo, matriz); m.onBeforeRender = nada; m.onAfterRender = nada; }

  /** Chamado pelo Jogador toda vez que a câmera muda, e daqui depois de animar: põe a arma no lugar. */
  function arrumar(cam, boneco, vitrine) {
    if (!garantirMalha() || !vista.info) { if (vista.malha) animar(0); if (!vista.info) return; }
    var M = vista.malha, L = vista.esquerda, V = vista.movel, X = vista.extra, p = vista.p, c = vista.geo, primeira = Jogador.cam === 1 && !vitrine;
    vista.primeira = primeira;
    if (primeira) {
      var some = vista.luneta || carregando(), direita = vista.puxa > 0.02 && c.so, P = vista.info.movel;
      M.material = vista.material; M.onBeforeRender = antes; M.onAfterRender = longe;
      M.geometry = c.vazia && T.fase === 2 && T.saiu ? c.vazia : direita ? c.so : vista.penteAqui && !vista.penteFora ? c.com : c.sem;
      M.visible = !some; L.visible = !some && !!c.esquerda && (!vista.C || !!vista.C.duas || vista.solta > 0.02); V.visible = !some && (!!c.movel || !!vista.C && L.visible);
      var k = Math.tan(cam.fov * GRAU / 2) / FOV_ARMA * (cam.aspect < 1.25 ? 0.8 : 1);
      _m.makeScale(k, k, 1).premultiply(cam.matrixWorld);
      if (vista.coisa > 0.5 && !some && Jogador.gesto.k > 0.5 && Coisas.CAMINHO[Jogador.gesto.nome]) {   // morrer e carregar zeram o gesto antes de `animar`
         porCoisa(); calcularBoca(); return; }
      _e.set(p[3], p[4], p[5], 'YXZ'); _n.makeRotationFromEuler(_e); _n.setPosition(p[0], p[1], p[2]);
      M.matrix.multiplyMatrices(_m, _n);
      if (L.visible) {
        L.geometry = vista.forma ? vista.maos[vista.forma] : vista.solta > 0.45 && !vista.C ? vista.maos.esquerdaPega : c.esquerda;
        _e.set(vista.e[3], vista.e[4], vista.e[5], 'YXZ'); _w.makeRotationFromEuler(_e); _w.setPosition(vista.e[0], vista.e[1], vista.e[2]);
        _w.premultiply(_n);                                                              // presa na arma, no espaço da câmera
        if (vista.solta > 0) {                                                           // solta: braço que corre, soco, empurrão
          var S3 = vista.le, so = vista.C && !vista.C.duas ? 1 : suaveS(vista.solta);
          _w.decompose(_p1, _q1, _v); _q2.setFromEuler(_e.set(S3[3], S3[4], S3[5], 'YXZ')); _q1.slerp(_q2, so); _p1.lerp(_v.set(S3[0], S3[1], S3[2]), so);
          if (so > 0 && vista.C && !vista.C.duas && vista.C.esquerda === undefined) _p1.y -= (1 - suaveS(vista.solta)) * 0.35;
          _w.compose(_p1, _q1, UM);
        }
        if (vista.pega >= 0 && !vista.C && vista.solta > 0.45) _w.multiply(VIRADA_E);             // estica a mão de costas para cima
        L.matrix.multiplyMatrices(_m, _w); L.matrixWorldNeedsUpdate = true;
        if (vista.C) { V.geometry = vista.maos.manga; antebraco(-1, _w, V.matrix); V.matrixWorldNeedsUpdate = true; }
      }
      if (c.movel) { V.geometry = c.movel; matrizMovel(_n); V.matrix.multiplyMatrices(M.matrix, _n); V.matrixWorldNeedsUpdate = true; }
      if (rastro.malha.visible) { rastro.malha.matrix.copy(_m); rastro.malha.matrixWorldNeedsUpdate = true; }
      X.visible = false;
      if (vista.info.maoD === 'direitaCabo') {                                            // antebraço: do punho até o cotovelo, que quase não sai do lugar
        X.visible = !some; X.geometry = vista.maos.manga; antebraco(1, _n, X.matrix); X.matrixWorldNeedsUpdate = true;
      } else if (direita && !some) {                                                      // a mão direita segue a bola do ferrolho
        var S = vista.info.segura; X.visible = true; X.geometry = vista.maos.direitaPega;
        _v.set(S[0], S[1], S[2]).applyMatrix4(_n);
        var q = vista.puxa; _n.makeRotationFromEuler(_e.set(-0.15 * q, 0, 0.35 * q, 'YXZ')); _n.setPosition(misturar(0.03, _v.x + 0.004, q), misturar(-0.05, _v.y, q), misturar(0.01, _v.z, q));
        X.matrix.multiplyMatrices(M.matrix, _n); X.matrixWorldNeedsUpdate = true;
      } else if (c.pente && !some && vista.penteAqui && (vista.penteFora || !(GESTOS[vista.id] || gesto()).parado)) {
        var O = vista.o, C = vista.info.pente; X.visible = true; X.geometry = c.pente;
        _e.set(O[3], O[4], O[5], 'YXZ'); _w.makeRotationFromEuler(_e);
        _v.set(-C[0], -C[1], -C[2]).applyMatrix4(_w); _w.setPosition(_v.x + C[0] + O[0], _v.y + C[1] + O[1], _v.z + C[2] + O[2]);
        if (P && P.pivo && P.giro && !P.curso) { _n.premultiply(_w); X.matrix.multiplyMatrices(M.matrix, _n); } else X.matrix.multiplyMatrices(M.matrix, _w);   // no tambor e no cano que dobram, vai junto
        X.matrixWorldNeedsUpdate = true;
      }
    } else {
      L.visible = V.visible = X.visible = rastro.malha.visible = false;
      M.geometry = c.mundo || vista.maos.esquerda; M.material = vista.material; M.onBeforeRender = nada; M.onAfterRender = nada;
      M.visible = vista.id !== 'maos' && !!c.mundo && boneco.visivel && !(T.fase === 2 && T.saiu);
      Malhas.armaNaMao(boneco.pose, boneco.matrizes, M.matrix, vista.id);
      if (Jogador.gesto && Jogador.gesto.k > 0.3 && Coisas.item(Jogador.gesto.item) && Jogador.cam === 3 && !vitrine) coisaNoBoneco(boneco);
    }
    M.matrixWorldNeedsUpdate = true;
    calcularBoca();
    if (primeira) { _v.copy(vista.boca).applyMatrix4(cam.matrixWorldInverse); uTiro.value.set(_v.x, _v.y, _v.z, vista.luz); } else uTiro.value.w = 0;
    if (typeof Efeitos !== 'undefined') { cam.getWorldDirection(_v); Efeitos.seguirClarao(vista.boca.x, vista.boca.y, vista.boca.z, _v.x, _v.y, _v.z); }
  }
  /** A câmera já foi posta neste quadro (o Jogador roda antes): a arma acompanha sem atraso. */
  function arrumarJa() { if (Jogador.boneco && Palco.camera) arrumar(Palco.camera, Jogador.boneco); }
  function nada() {}
  function antes(renderer) { _gl = renderer.getContext(); perto(); }

  // ── mira de ferro e luneta ───────────────────────────────────────────────────────────────
  // Em 1ª pessoa quem aponta é a arma: o retículo da tela some. O <body> ganha `mira-ferro` (qualquer arma)
  // ou `mira-luneta` (rifle), e a luneta cobre a tela com uma máscara redonda. Só mexe na página ao mudar.
  function mostrarMira() {
    var pode = Jogador.cam === 1 && fogo() && !morto() && A.troca <= 0;
    var lu = pode && !!(vista.info && vista.info.luneta && vista.id === A.arma.id) && A.mira > 0.8;
    mascarar(pode && A.mira > 0.6 && !lu, lu);
  }
  function mascarar(ferro, luneta) {
    if (ferro === vista.ferro && luneta === vista.luneta) return;
    vista.ferro = ferro; vista.luneta = luneta;
    if (!vista.mascara && (ferro || luneta)) {
      var d = document.createElement('div'), s = document.createElement('style');
      s.textContent = 'body.mira-ferro #mira>.traco,body.mira-ferro #mira>.ponto-mira,body.mira-luneta #mira>.traco,body.mira-luneta #mira>.ponto-mira{visibility:hidden}'
        + '#luneta{position:fixed;left:0;top:0;right:0;bottom:0;pointer-events:none;display:none;--r:45vh;background:radial-gradient(circle at 50% 50%,rgba(0,0,0,0) calc(var(--r)*.80),rgba(4,6,6,.38) calc(var(--r)*.93),rgba(3,4,4,.94) calc(var(--r)*.985),#040505 var(--r))}'
        + 'body.mira-luneta #luneta{display:block}#luneta svg{position:absolute;left:50%;top:50%;width:90vh;height:90vh;margin:-45vh 0 0 -45vh}';
      // retículo próprio: cruz fina com hastes grossas nas pontas e traços de queda
      d.id = 'luneta';
      d.innerHTML = '<svg viewBox="-100 -100 200 200" fill="none" stroke="#07090a"><path stroke-width="2.6" d="M-99 0H-34M34 0H99M0 99V34"/><path stroke-width=".55" d="M-34 0H-2.4M2.4 0H34M0 34V2.4M0 -2.4V-60"/>'
        + '<path stroke-width=".55" d="M-4 9H4M-3 18H3M-4 27H4M-10 -1.6V1.6M-20 -1.6V1.6M10 -1.6V1.6M20 -1.6V1.6"/><circle r=".75" fill="#d8432b" stroke="none"/><circle r="98.6" stroke="#1d2424" stroke-width="2.4"/><path stroke="#9fb4b8" stroke-opacity=".28" stroke-width="1.1" d="M-68 -70A97 97 0 0 1 10 -96.600"/></svg>';
      d.appendChild(s);
      var hud = document.getElementById('hud'); if (hud && hud.parentNode) hud.parentNode.insertBefore(d, hud); else document.body.appendChild(d);   // por baixo do HUD e dos botões
      vista.mascara = d;
    }
    document.body.classList.toggle('mira-ferro', ferro); document.body.classList.toggle('mira-luneta', luneta);
  }

  // Quem é de perna fica com a pose do corpo; o resto vem da pose da arma, com o peso `w`.
  var DE_BAIXO = /^(perna|canela|altura|lado|tombo|chao)/, deCima = null, deBaixo = [];
  function porCima(pose, tipo, fase, mira, w, pernas) {
    Malhas.pose(tipo, fase, P2, mira);
    if (!deCima) { deCima = []; for (var n in P2) if (typeof P2[n] === 'number') { if (!DE_BAIXO.test(n)) deCima.push(n); else if (!/^(tombo|chao)/.test(n)) deBaixo.push(n); } }
    for (var i = 0; i < deCima.length; i++) { var c = deCima[i]; pose[c] = misturar(pose[c] || 0, P2[c], w); }
    if (pernas > 0) for (i = 0; i < deBaixo.length; i++) { c = deBaixo[i]; pose[c] = misturar(pose[c] || 0, P2[c], w * pernas); }
  }
  // Em 3ª pessoa o corpo segue a mesma coreografia da 1ª: a arma vai para onde ela vai (contada a partir de um repouso mais baixo)
  // e os dois braços vão atrás. `conduz` diz ao Jogador que os braços já têm dono.
  var REPOUSO3 = { curta: [0.09, -0.4, -0.35, -0.12, 0.2, 0], longa: [0.09, -0.4, -0.22, -0.42, 0.5, 0.1] }, DESCE3 = { corpo: [0.03, -0.14, 0.08], duas: [0.02, -0.2, 0.1], maos: [0, -0.1, 0.04] }, conduz = 0, _b3 = new Float32Array(6);
  function conduzir(pose, k, kE) {
    var p = vista.p, F = vista.familia, R = REPOUSO3[F], D = DESCE3[F], Q = vista.E.quadril, i;
    if (k <= 0.001 || !R && !D) return;
    for (i = 0; i < 6; i++) _b3[i] = R ? R[i] + (p[i] - Q[i]) * (F === 'longa' && i === 4 ? 0.45 : 1) : p[i] + (i < 3 ? D[i] : 0);
    _e.set(_b3[3], _b3[4], _b3[5], 'YXZ'); _w2.makeRotationFromEuler(_e); _w2.setPosition(_b3[0], _b3[1], _b3[2]);
    Malhas.empunhar(pose, F === 'maos' ? '' : vista.id, _w2, k, kE > 0 ? vista.e : null, kE * k);
    if (F === 'maos') { for (i = 0; i < 3; i++) _b3[i] = vista.le[i] + D[i]; Malhas.levarEsquerda(pose, _b3, k); }
    else if (vista.C && !vista.C.duas && vista.solta > 0.02) { for (i = 0; i < 3; i++) _b3[i] = vista.le[i] + D[i]; Malhas.levarEsquerda(pose, _b3, k * vista.solta); }
    conduz = k;
  }
  /** O gesto à toa, em 3ª pessoa: a arma sobe à vista e volta para o lado do corpo sem pulo (a curva da 1ª já começa do repouso). */
  function mostraMania() { if (!vista.mania || !(vista.mw > 0)) return 0; var d = vista.mania.dura; return suaveS(vista.mw) * suaveS(limitar(Math.min(vista.mt * d, (1 - vista.mt) * d) / 0.4, 0, 1)); }
  /** O braço que saca: sobe com a arma e, se ela é de carregar ao lado do corpo, desce depois de mostrar. */
  function sacando() { return A.troca > SOBE ? suaveS(1 - (A.troca - SOBE) / DESCE) : vista.entradaT < 0.75 ? 1 - suaveS((vista.entradaT - 0.36) / 0.39) : 0; }
  /** Mexe na pose do boneco do jogador (3ª pessoa): mira, golpe, recarga, arma baixa. A mão da troca é do Jogador. Não aloca. */
  function ajustar(pose, pitch) { ajustarArma(pose, pitch); emendar(pose); }
  // Na troca, uma arma está na cintura e a outra nasce no ombro: os braços vão de onde estavam para lá em 0,16 s, sem pulo.
  var BRACOS = ['bracoD', 'bracoDy', 'bracoDz', 'antebracoD', 'bracoE', 'bracoEy', 'bracoEz', 'antebracoE'], bracos = new Float32Array(8), temBracos = false;
  function emendar(pose) {
    var i, k = vista.entradaT / 0.16;
    if (k >= 1 || pose.tombo) { for (i = 0; i < 8; i++) bracos[i] = pose[BRACOS[i]] || 0; temBracos = !pose.tombo; return; }
    if (!temBracos) return;
    k = suaveS(k); for (i = 0; i < 8; i++) pose[BRACOS[i]] = misturar(bracos[i], pose[BRACOS[i]] || 0, k);
  }
  function ajustarArma(pose, pitch) {
    conduz = 0;
    if (vista.E === null || !vista.info || vista.id !== A.arma.id || A.arma === MAOS && G.fase === 0 && !(A.empurra > 0) && !vista.mania || pose.tombo) return;
    var g = suaveS(A.guarda), rc = A.recarga > 0 && A.recargaDe > 0, r = rc ? 1 - A.recarga / A.recargaDe : 0, rec = rc ? (A.arma.recargaPorTiro ? 0.8 : suaveS(r / 0.15) * suaveS((1 - r) / 0.18)) : 0;
    var longaArma = vista.E === ENCAIXES.longa, coice = limitar(vista.coice, -0.3, 1) * Math.min(1, gesto().giro / 12);
    pitch = limitar(pitch, -0.8, 0.8);
    if (vista.E === ENCAIXES.arremesso) {
      if (!T.fase) return;
      var ft = faseArremesso(), anda = Math.sqrt(Jogador.vx * Jogador.vx + Jogador.vz * Jogador.vz);
      porCima(pose, 'arremessando', ft, 0, T.fase === 1 ? suaveS(T.t / 0.12) : suaveS((VOLTA - T.t) / 0.16), 1 - suaveS(anda / 1.2));
      return;
    }
    if (vista.E === ENCAIXES.corpo) {
      var duas = vista.familia === 'duas', posse = Math.max(vista.tira, mostraMania());
      if (duas || posse > 0) { conduzir(pose, duas ? 1 : posse, duas ? suaveS((vista.entradaT - 0.12) / 0.16) : 0); pose.cabeca += 0.25 * mostraMania(); }
      if (duas && A.empurra > 0) { var us = Math.sin(Math.PI * limitar(1 - A.empurra / EMPURRAO, 0, 1)); pose.tronco += 0.28 * us; }
      else if (A.empurra > 0) { var up = Math.sin(Math.PI * Math.pow(limitar(1 - A.empurra / EMPURRAO, 0, 1), 0.6)); pose.bracoD -= 1.45 * up; pose.bracoE -= 1.45 * up; pose.tronco += 0.28 * up; }
      if (G.fase === 0) return;
      // o corpo inteiro bate: parado, as pernas dão o passo; no fim (150 ms) tudo desce para o repouso
      var f = faseGolpe(), resta = G.fase === 2 ? (G.dura - G.t) / 0.15 : 1, w1 = suaveS(resta) * (G.fase === 1 ? suaveS(G.t / 0.07) : 1), v = Math.sqrt(Jogador.vx * Jogador.vx + Jogador.vz * Jogador.vz);
      if (G.rebate && f > 0.5) f = 0.5 - 0.15 * suaveS((f - 0.5) / 0.15);
      porCima(pose, 'golpeando', f, 0, w1, 1 - suaveS(v / 1.2));
      var alto = f < 0.32 ? suaveS(f / 0.32) : f < 0.5 ? 1 - suaveS((f - 0.32) / 0.18) : 0, bate = f < 0.32 ? 0 : f < 0.5 ? suaveS((f - 0.32) / 0.18) : 1 - suaveS((f - 0.5) / 0.4);
      if (G.mistura < 0.5) {
        if (G.lado > 0) { pose.troncoY += w1 * (0.76 * alto - 1.05 * bate); pose.bracoDz += w1 * (0.75 * alto + 0.25 * bate); }                 // da direita para a esquerda
        else { pose.troncoY -= w1 * 1.1 * bate; pose.bracoDz -= w1 * 1.4 * bate; pose.bracoD -= w1 * 0.4 * bate; pose.troncoZ = (pose.troncoZ || 0) + w1 * 0.1 * bate; }   // de volta: arma no ombro esquerdo, termina aberta à direita
        pose.troncoY *= 0.62; pose.cabecaY = -pose.troncoY * 0.8;
      }
      conduzir(pose, duas ? 1 : w1, duas ? 1 : 0);
      return;
    }
    // apontando ou atirando, a pose de mira manda; no resto (à espera, correndo, recarregando, sacando) a arma segue a coreografia
    var alvo = g * (1 - rec), mostra = Math.max(longaArma ? 1 : 0, rec, vista.tira, mostraMania()) * (1 - alvo);
    if (alvo > 0.001) {
      porCima(pose, vista.E.pose, 0.25, pitch * 0.9 * alvo, alvo, 0);
      pose.bracoD -= coice * 0.2 * alvo; pose.bracoE -= coice * 0.16 * alvo; pose.tronco -= coice * 0.075 * alvo; pose.troncoY = (pose.troncoY || 0) + coice * 0.05 * alvo;
      if (longaArma && vista.mu > 0 && A.ciclo < 1.1) { pose.antebracoE -= vista.mu * 0.3 * alvo; pose.bracoE += vista.mu * 0.16 * alvo; }   // a bomba
    }
    if (mostra > 0.001) {
      conduzir(pose, mostra, longaArma ? suaveS((vista.entradaT - 0.12) / 0.16) : Math.max(rec, mostraMania()));
      pose.cabeca += 0.32 * Math.max(rec, mostraMania()); pose.troncoY = (pose.troncoY || 0) - (longaArma ? 0.18 : 0.06) * mostra;
    }
  }

  // ── consulta, save e testes ──────────────────────────────────────────────────────────────
  function estado(s) {
    var D = A.arma, f = D.tipo === 'fogo';
    s.id = D.id; s.nome = D.nome; s.corpo = !f; s.arremesso = deJogar(); s.preparando = T.fase === 1; s.pente = f ? noPente() : s.arremesso ? Inventario.conta(D.id) : 0; s.tamanho = f ? D.pente : 0; s.reserva = f ? naReserva(D) : 0;
    s.recarregando = A.recarga > 0 && A.recargaDe > 0 ? limitar(1 - A.recarga / A.recargaDe, 0.001, 1) : 0;
    s.dispersao = dispersao(); s.mirando = A.mirando; s.sobreAlvo = Jogador.alvo >= 0; s.trocando = A.troca > 0;
    s.carga = G.fase === 1 ? limitar((G.t - PREPARO) / (CARREGA_EM - PREPARO), 0, 1) : 0;
    return s;
  }
  function zerar() {
    A.ciclo = 9; A.semCiclo = false; A.bombear = 0; A.vazia = false; vista.tiroT = 9; vista.k0 = 0; vista.rw = 0; vista.seco = 0; vista.entradaT = 9; G.rebate = false; vista.mania = null; vista.quieto = 0; vista.proxima = 6; Jeito.parar(M6);
    A.troca = 0; A.trocou = true; A.espera = 0; A.fila = 0; A.disparou = 9; A.rajada = 0; A.autoRecarga = 0;
    T.fase = 0; T.acabou = false; T.espera = false; deAntes = -1;
    cancelarRecarga(); A.mirando = false; A.mira = 0; A.guarda = 0; G.fase = 0; G.trava = 0; A.empurra = 0; mostrarMira();
    for (var i = 0; i < MAX_ALVOS; i++) somaDano[i] = 0;
  }
  /** Mãos vazias: na história, as primeiras armas se acham. */
  function desarmar() { zerar(); A.atalhos = [null, null, null, null]; A.pente = {}; A.reserva = {}; porNaMao(0); vista.entradaT = 9; animar(0); }
  function comecar() {
    zerar();
    A.atalhos = COMECO.atalhos.slice(); A.pente = {}; A.reserva = {};
    for (var k in COMECO.pente) A.pente[k] = COMECO.pente[k];
    for (k in COMECO.reserva) A.reserva[k] = COMECO.reserva[k];
    porNaMao(0); vista.entradaT = 9; animar(0);
  }
  function inteiros(o, teto) {
    var r = {}, n = 0;
    if (o && typeof o === 'object') for (var k in o) if (Number.isFinite(o[k]) && /^[a-z0-9-]{2,32}$/.test(k) && n++ < 40) r[k] = limitar(Math.floor(o[k]), 0, teto);
    return r;
  }
  // Os dados completos chegam depois do padrão embutido: um save com arma da tabela grande pode vir antes.
  Eventos.ouvir('dados-prontos', function () { if (A.atalhos[A.vaga]) { A.arma = dados(A.atalhos[A.vaga]) || MAOS; vista.id = ''; } });

  Sistemas.registrar({
    nome: 'armas', ordem: 56,
    iniciar: function () { garantirMalha(); },
    novaPartida: comecar,
    atualizar: atualizar,
    aoPausar: function (p) { if (p) { if (T.fase === 1) { T.fase = 0; T.espera = true; } G.fase = 0; A.fila = 0; } },
    salvar: function () { return { v: A.troca > 0 && !A.trocou ? A.trocaVaga : A.vaga, a: A.atalhos.slice(), p: inteiros(A.pente, 999), r: inteiros(A.reserva, 9999) }; },
    carregar: function (d) {
      if (!d || !Array.isArray(d.a)) return;   // save de antes desta etapa: fica com o começo
      zerar();
      for (var i = 0; i < 4; i++) A.atalhos[i] = typeof d.a[i] === 'string' && /^[a-z0-9-]{2,32}$/.test(d.a[i]) ? d.a[i] : null;
      A.pente = inteiros(d.p, 999); A.reserva = inteiros(d.r, 9999);
      porNaMao(Number.isInteger(d.v) && d.v >= 0 && d.v < 4 ? d.v : 0); vista.entradaT = 9; animar(0);
    },
    descartar: function () {
      mascarar(false, false);
      if (vista.mascara && vista.mascara.parentNode) { vista.mascara.parentNode.removeChild(vista.mascara); vista.mascara = null; }
      if (rastro.malha) { Palco.cena.remove(rastro.malha); rastro.malha.geometry.dispose(); rastro.malha.material.dispose(); rastro.malha = null; }
      if (!vista.malha) return;
      [vista.malha, vista.esquerda, vista.movel, vista.extra].forEach(function (m) { Palco.cena.remove(m); });
      for (var k in vista.cache) { var c = vista.cache[k]; if (c.com && c.com !== c.sem) c.com.dispose(); if (c.sem) c.sem.dispose(); if (c.vazia) c.vazia.dispose(); }
      vista.material.dispose(); vista.material = null; if (bracoD) { bracoD.dispose(); bracoD = null; }
      vista.cache = {}; vista.malha = null; vista.esquerda = null; vista.movel = null; vista.extra = null; vista.id = ''; vista.info = null; vista.maos = null;
    },
  });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.armas = {
    estado: function () { var s = estado({}); s.golpe = G.fase; s.lance = T.fase; s.atalhos = A.atalhos.slice(); s.vaga = A.vaga; s.mira = A.mira; s.mat = vista.malha ? vista.malha.visible : false; s.primeira = vista.primeira; return s; },
    equipar: equipar, trocar: trocar, recarregar: recarregar, dar: dar, darMunicao: darMunicao,
    porAtalho: porAtalho,
    porPente: function (id, n) { A.pente[id] = n; }, semDispersao: function (sim) { precisao = sim ? 0 : 1; },
    boca: function () { return [vista.boca.x, vista.boca.y, vista.boca.z]; },
    ajustarVista: function (familia, qual, v) { for (var i = 0; i < 6; i++) ENCAIXES[familia][qual][i] = v[i]; },
    /** Onde a massa de mira aparece na tela (−1..1), quanto o ferrolho andou, o que se vê e quantas malhas. */
    vista: function () {
      var I = vista.info, q = new THREE.Vector3(0, I ? I.alca : 0, I ? I.boca[2] + 0.02 : 0), n = 0, tri = 0;
      if (vista.malha) q.applyMatrix4(vista.malha.matrix).project(Palco.camera);
      [vista.malha, vista.esquerda, vista.movel, vista.extra].forEach(function (m) { if (m && m.visible) { n++; tri += Malhas.triangulos(m.geometry); } });
      return { massa: [q.x, q.y], movel: vista.mu, abre: vista.mg, coice: vista.coice, penteFora: vista.penteFora, penteVisivel: !!(vista.extra && vista.extra.visible), luneta: vista.luneta, chamadas: n, triangulos: tri, p: Array.prototype.slice.call(vista.p), mao: vista.forma, recarga: vista.rw, bala: A.vazia, classes: document.body.className };
    },
    conferir: function () { vista.quieto = 99; }, zerarVez: function () { G.n = -1; },
    dedos: function () { return Array.prototype.slice.call(uDedos.value); }, maos: function () { return vista.maos; },
    /** O que cada uma das quatro malhas mostra agora: nome, geometria, se cabe na tela e o centro no mundo. */
    malhas: function () {
      return [vista.malha, vista.esquerda, vista.movel, vista.extra].filter(function (m) { return m && m.visible; }).map(function (m) {
        var b = new THREE.Box3().setFromBufferAttribute(m.geometry.attributes.position), c = b.getCenter(new THREE.Vector3()).applyMatrix4(m.matrix), t = c.clone().project(Palco.camera), g = '';
        for (var k in vista.maos) if (vista.maos[k] === m.geometry) g = k; if (m.geometry === bracoD) g = 'bracoD'; if (m.geometry === vista.geo.sem || m.geometry === vista.geo.com || m.geometry === vista.geo.so || m.geometry === vista.geo.mundo) g = 'arma';
        return { nome: m.name, forma: g || Coisas.qual(m.geometry), tela: [t.x, t.y, t.z], centro: [c.x, c.y, c.z], triangulos: Malhas.triangulos(m.geometry) };
      });
    },
    golpe: function () { return { qual: G.qual, fase: faseGolpe(), lado: G.lado, rebate: G.rebate, y: vista.p[1] }; },
    /** Em 3ª pessoa: a que distância (m) a palma esquerda está do ponto da arma que ela devia segurar, e quanto a coreografia conduz os braços. */
    pega: function () {
      var B = Jogador.J ? Jogador.J.boneco : window.__PULSY_TEST__.boneco(), M = [], a = new THREE.Matrix4(), h = new THREE.Vector3(), t = new THREE.Vector3(vista.e[0], vista.e[1], vista.e[2]), g = new THREE.Vector3();
      M[7] = new THREE.Matrix4().fromArray(B.lugares[B.ordem.indexOf('antebracoD')]); Malhas.armaNaMao(B.pose, M, a, vista.id);
      h.set(0, -Malhas.BONECO.mao, 0).applyMatrix4(new THREE.Matrix4().fromArray(B.lugares[B.ordem.indexOf('antebracoE')])); t.applyMatrix4(a); g.setFromMatrixPosition(a);
      var u = new THREE.Vector3(vista.e[0], vista.e[1], vista.e[2] * 0.4).applyMatrix4(a);   // com o braço curto, a palma escorrega pela arma até onde alcança
      u.sub(t); var kp = limitar(g.copy(h).sub(t).dot(u) / (u.lengthSq() || 1), 0, 1); t.addScaledVector(u, kp); g.setFromMatrixPosition(a);
      return { longe: h.distanceTo(t), conduz: conduz, arma: [g.x, g.y, g.z], ponta: a.elements.slice(8, 11), mao: [h.x, h.y, h.z] };
    },
    mania: function () { return vista.mania ? vista.mt : -1; }, rastro: function () { return !!(rastro.malha && rastro.malha.visible); },
    planos: function () { return RECARGAS; }, gestos: function () { return GESTOS; },
  };

  return {
    apontar: apontar, acabou: acabou, cancelarArremesso: cancelarArremesso,
    /** Começa a jogar o que está na mão, como o botão faz. */
    arremessar: function () { if (!deJogar()) return false; T.espera = false; A.fila = 0.3; return true; },
    /** Balas no pente da arma `id` (a que sai do baú traz as dela). */
    porBalas: function (id, n) { A.pente[id] = Math.max(0, Math.floor(n) || 0); },
    estado: estado, equipar: equipar, equiparAtalho: equiparVaga, trocar: trocar, dar: dar, porAtalho: porAtalho, darMunicao: darMunicao, recarregar: recarregar,
    ajustar: ajustar, arrumar: arrumar, desarmar: desarmar,
    atalho: function (i) { return A.atalhos[i] || null; },
    /** Balas no pente + reserva; o que se joga, quantas há; -1 em corpo a corpo. */
    balas: function (id) { var D = Dados.arma(id); return D && D.tipo === 'fogo' ? (A.pente[id] || 0) + naReserva(D) : D && D.tipo === 'arremesso' ? Inventario.conta(id) : -1; },
    nome: function (id) { var D = dados(id); return D ? D.nome : ''; },
    /** Para os dedos do boneco: a arma pede as duas mãos; está no meio de um golpe ou empurrão. */
    get duasMaos() { return vista.familia === 'longa' || vista.familia === 'duas'; }, get batendo() { return G.fase !== 0; },
    get equipada() { return A.arma === MAOS ? null : A.arma.id; },
    get mirando() { return A.mirando; }, get mira() { return A.mira; }, get fovMira() { return A.arma.fovMira || 45; },
    get deFogo() { return fogo(); }, get deMao() { return !fogo() && !deJogar(); }, get empurrando() { return A.empurra > 0; }, get alcance() { return A.arma.alcance || 1; },
    /** 0..1: quanto os braços do boneco já estão por conta da arma (depois de `ajustar`). */
    get conduz() { return conduz; },
    get emGuarda() { return A.mirando || A.empurra > 0 || A.disparou < 0.9 || G.fase !== 0 || T.fase !== 0; }, get disparando() { return A.disparou < 0.3 || G.fase === 1 || T.fase === 1; },
  };
})();
