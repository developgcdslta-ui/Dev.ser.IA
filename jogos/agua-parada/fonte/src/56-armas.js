// Armas: o que está na mão. Equipar pelos 4 atalhos, atirar, recarregar, bater, e a arma desenhada em
// 1ª pessoa (presa à câmera) e em 3ª (na mão do boneco). Números em ativos/dados/armas.json; regras em
// plano/30-sistemas.md §2 e §3. O tiro sai do raio de `Jogador.mira`: acerta o que está sob o retículo.
//
// Um caminho só para trocar: toque no atalho, teclas, roda do mouse e controle chamam `equipar`.
var Armas = (function () {
  var GRAU = Math.PI / 180, MAX_ALVOS = 40;
  var MAOS = { id: 'maos', nome: 'Mãos', tipo: 'corpo', dano: 5, golpe: 0.4, alcance: 1.2, arco: 60, folego: 5, barulho: 5 };
  var COMECO = { atalhos: ['pistola', 'pe-de-cabra', null, null], pente: { pistola: 12 }, reserva: { 'municao-9mm': 24 } };
  var DECK = { pistol: 'tiro-pistola', smg: 'tiro-pistola', shotgun: 'tiro-escopeta', rifle: 'tiro-fuzil', launcher: 'tiro-escopeta', flamer: '' };
  var TROCA = 0.42;
  var CARREGA_EM = 0.6, PREPARO = 0.13, CONTATO = 0.11;   // golpe: segurar carrega; preparo mínimo; do alto até bater

  var A = {
    atalhos: [null, null, null, null], vaga: 0, arma: MAOS, pente: {}, reserva: {},
    troca: 0, trocaVaga: -1, trocou: true, espera: 0, fila: 0, disparou: 9, rajada: 0,
    recarga: 0, recargaDe: 0, mirando: false, mira: 0, guarda: 0, vazioDito: 0,
  };
  var G = { fase: 0, t: 0, dura: 0.4, carregado: false, bateu: false, trava: 0, lento: 1, lado: 1 };  // golpe: 0 nada, 1 preparo, 2 descida e volta
  var sorte = Sorte.de(56, 3, 9), precisao = 1;
  var _o = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Vector3(), _u = new THREE.Vector3(), _v = new THREE.Vector3();
  var parede = { x: 0, y: 0, z: 0, dist: 0, tipo: '', id: 0 }, alvo = { id: -1, dist: 0, parte: '', x: 0, y: 0, z: 0 };
  // soma do tiro por alvo: 8 chumbos no mesmo Afogado são UM golpe de 8 vezes o dano
  var somaDano = new Float32Array(MAX_ALVOS), somaParte = new Uint8Array(MAX_ALVOS), somaX = new Float32Array(MAX_ALVOS), somaY = new Float32Array(MAX_ALVOS), somaZ = new Float32Array(MAX_ALVOS);
  var PARTES = ['pernas', 'tronco', 'cabeca'], noArco = new Int16Array(3);

  function som(nome, v, x, z) { if (nome && typeof Som !== 'undefined' && typeof Som.tocar === 'function') Som.tocar(nome, v, x, z); }
  function morto() { return typeof Sobrevivencia !== 'undefined' && !!Sobrevivencia.morto; }
  function dados(id) { return id === 'maos' || !id ? MAOS : Dados.arma(id); }
  function fogo() { return A.arma.tipo === 'fogo'; }
  function noPente() { var n = A.pente[A.arma.id]; return Number.isFinite(n) ? n : 0; }
  function naReserva(arma) { var n = A.reserva[arma.municao]; return Number.isFinite(n) ? n : 0; }

  // ── equipar e carregar ───────────────────────────────────────────────────────────────────
  function equiparVaga(i) {
    if (i < 0 || i > 3 || !A.atalhos[i] || !dados(A.atalhos[i])) return false;
    var destino = A.troca > 0 && !A.trocou ? A.trocaVaga : A.vaga;
    if (i === destino) return true;
    if (morto() || (G.fase === 2 && G.t < CONTATO)) return false;   // no meio da descida do golpe, não
    if (A.troca > 0 && A.trocou) return false;                      // acabou de trocar: a arma ainda está subindo
    cancelarRecarga(); G.fase = 0; A.fila = 0;
    if (A.troca <= 0) { A.troca = TROCA; A.trocou = false; }
    A.trocaVaga = i;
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
    A.vaga = i; A.arma = dados(A.atalhos[i]) || MAOS;
    A.espera = 0; A.rajada = 0; vista.id = '';
  }
  /** Ganha a arma `id` num atalho livre (ou no da mão). Vem com `balas` no pente (padrão: cheio). */
  function dar(id, balas) {
    var D = Dados.arma(id);
    if (!D || D.tipo === 'arremesso') return false;
    if (A.atalhos.indexOf(id) < 0) { var i = A.atalhos.indexOf(null); if (i < 0) i = A.vaga; A.atalhos[i] = id; if (i === A.vaga) porNaMao(i); }
    if (D.tipo === 'fogo') A.pente[id] = Math.max(A.pente[id] || 0, limitar(Number.isFinite(balas) ? Math.floor(balas) : D.pente, 0, D.pente));
    return true;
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
    Entrada.desligar('correr');            // quem recarrega para de correr; correr de novo cancela
    A.recarga = A.recargaDe = A.arma.recarga;
    som('recarregar', 0.7, Jogador.pos.x, Jogador.pos.z);
    return true;
  }
  function cancelarRecarga() { A.recarga = 0; A.recargaDe = 0; }
  function andarRecarga(dt) {
    if (A.recarga <= 0) return;
    if (Jogador.correndo) { cancelarRecarga(); return; }
    A.recarga -= dt;
    if (A.recarga > 0) return;
    var D = A.arma, falta = D.pente - noPente(), n = Math.min(falta, naReserva(D));
    if (D.recargaPorTiro) n = Math.min(n, 1);
    A.pente[D.id] = noPente() + n; A.reserva[D.municao] = naReserva(D) - n;
    A.recarga = 0;
    if (D.recargaPorTiro && noPente() < D.pente && naReserva(D) > 0) { A.recarga = A.recargaDe = D.recarga; som('recarregar', 0.6, Jogador.pos.x, Jogador.pos.z); }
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
      if (traco) som(m === 'terra' ? 'impacto-terra' : m === 'madeira' ? 'impacto-madeira' : m === 'metal' ? 'impacto-metal' : 'impacto-terra', 0.5, parede.x, parede.z);
    }
  }
  function explodir(x, y, z, D) {
    Efeitos.soltar('fogo', 26, x, y + 0.3, z, 0, 0.7, 0, 5, 1); Efeitos.soltar('poeira', 18, x, y + 0.2, z, 0, 0.8, 0, 6, 1);
    Efeitos.marca(x, Mundo.altura(x, z), z, 0, 1, 0, D.raio * 0.3, 0x14110d, 0.8, 30);
    som('tiro-escopeta', 1, x, z);
    for (var i = 0; i < MAX_ALVOS; i++) if (Afogados.lugar(i, _q)) {
      var dx = _q.x - x, dz = _q.z - z, d = Math.sqrt(dx * dx + dz * dz);
      if (d > D.raio) continue;
      var dano = D.dano * (1 - 0.7 * d / D.raio);
      Afogados.ferirEm(i, dano, dx, dz, 'explosao', true, 6); Eventos.emitir('acerto', _q.x, _q.z, dano, 'explosao');
    }
    Eventos.emitir('barulho', x, z, 120, 'explosao');
  }

  function disparar() {
    var D = A.arma, n = D.chumbos || 1, p = Jogador.pos, k;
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
      som('golpe-carne', 0.35, somaX[k], somaZ[k]);
      Eventos.emitir('acerto', somaX[k], somaZ[k], dano, parte);
    }
    if (D.deck === 'flamer') Efeitos.soltar('fogo', 7, vista.boca.x, vista.boca.y, vista.boca.z, _d.x, _d.y + 0.05, _d.z, 13, 0.12);
    else if (D.barulho > 10) {
      Efeitos.clarao(vista.boca.x, vista.boca.y, vista.boca.z, _d.x, _d.y, _d.z, (Jogador.cam === 1 ? 0.1 - 0.045 * A.mira : 0.17) * (n > 1 ? 1.6 : D.dano > 34 ? 1.3 : 1));
      if (D.deck !== 'launcher') Efeitos.capsula(vista.boca.x - _d.x * 0.18, vista.boca.y, vista.boca.z - _d.z * 0.18, Math.cos(Jogador.yaw), -Math.sin(Jogador.yaw));
    }
    A.rajada = Math.min(3, A.rajada + 0.3);
    Jogador.tranco(D.recuo, (sorte() - 0.5) * D.recuo * 0.5);
    vista.recuo = Math.min(1.4, vista.recuo + 0.55 + Math.min(0.6, D.recuo * 0.12));
    som(DECK[D.deck], 1, p.x, p.z);
    Eventos.emitir('tiro', p.x, p.z, 0, D.id);
    Eventos.emitir('barulho', p.x, p.z, D.barulho, D.id);
    if (noPente() <= 0 && naReserva(D) > 0) A.autoRecarga = 0.35;   // pente no fim: recarrega sozinho depois do tranco
  }

  // ── golpe ────────────────────────────────────────────────────────────────────────────────
  function comecarGolpe() {
    G.fase = 1; G.t = 0; G.bateu = false; G.carregado = false; G.lado = -G.lado; G.trava = 0;
    Entrada.desligar('mirar');
  }
  function soltarGolpe() {
    G.carregado = G.t >= CARREGA_EM;
    var custo = (A.arma.folego || 5) * (G.carregado ? 2 : 1), temFolego = true;
    if (typeof Sobrevivencia !== 'undefined' && typeof Sobrevivencia.gastarFolego === 'function') temFolego = Sobrevivencia.gastarFolego(custo) !== false;
    G.lento = temFolego ? 1 : 1.5;                                // sem fôlego: 50% mais lento (30 §1.1)
    G.fase = 2; G.t = 0; G.dura = Math.max(CONTATO + 0.12, A.arma.golpe - PREPARO);
    som('golpe-ar', G.carregado ? 0.8 : 0.5, Jogador.pos.x, Jogador.pos.z);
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
    for (k = 0; k < n; k++) {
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
      som('golpe-carne', G.carregado ? 1 : 0.8, p.x, p.z);
      G.trava = G.carregado ? 0.09 : 0.055;                       // a arma "agarra" um instante: o peso do golpe
      Jogador.tranco(G.carregado ? -2.2 : -1.2, G.lado * 0.8);
    } else {
      _o.set(p.x, p.y + 1.45 - (Jogador.agachado ? 0.45 : 0), p.z); _d.set(fx * Math.cos(Jogador.pitch), -Math.sin(Jogador.pitch), fz * Math.cos(Jogador.pitch));
      if (Colisao.raio(_o.x, _o.y, _o.z, _d.x, _d.y, _d.z, D.alcance + 0.1, parede)) {
        var mat = Efeitos.impacto(parede, _d.x, _d.y, _d.z, false);
        som(mat === 'metal' ? 'golpe-metal' : mat === 'madeira' ? 'impacto-madeira' : 'impacto-terra', 0.7, parede.x, parede.z);
        G.trava = 0.05; Jogador.tranco(1, G.lado * 0.6);
      }
    }
    Eventos.emitir('barulho', p.x, p.z, D.barulho, D.id);
  }
  function andarGolpe(dt, segurando, apertou) {
    if (apertou) A.fila = 0.25; else if (A.fila > 0) A.fila -= dt;
    if (G.fase === 0) { if (A.fila > 0 && A.troca <= 0) { A.fila = 0; comecarGolpe(); } else return; }
    if (G.trava > 0) { G.trava -= dt; return; }
    G.t += dt / (G.fase === 2 ? G.lento : 1);
    if (G.fase === 1) { if (!segurando && G.t >= PREPARO) soltarGolpe(); return; }
    if (!G.bateu && G.t >= CONTATO) { G.bateu = true; bater(); }
    if (G.t >= G.dura) G.fase = 0;
  }

  // ── um passo ─────────────────────────────────────────────────────────────────────────────
  function atualizar(dt) {
    A.disparou += dt;
    if (A.disparou > 0.4) A.rajada = 0;
    if (A.espera > 0) A.espera -= dt;
    if (A.troca > 0) {
      A.troca -= dt;
      if (!A.trocou && A.troca <= TROCA * 0.5) { porNaMao(A.trocaVaga); A.trocou = true; }
      if (A.troca <= 0) A.troca = 0;
    }
    if (morto()) { cancelarRecarga(); G.fase = 0; A.mirando = false; Entrada.desligar('mirar'); A.mira = misturar(A.mira, 0, suave(12, dt)); A.guarda = 0; animar(dt); return; }
    if (Entrada.apertou('trocar-arma')) trocar(1);
    if (Entrada.apertou('arma-anterior')) trocar(-1);
    if (Entrada.apertou('atalho-1')) equiparVaga(0);
    if (Entrada.apertou('atalho-2')) equiparVaga(1);
    if (Entrada.apertou('atalho-3')) equiparVaga(2);
    if (Entrada.apertou('atalho-4')) equiparVaga(3);
    if (Entrada.apertou('recarregar')) { A.autoRecarga = 0; recarregar(); }
    var apertou = Entrada.apertou('atirar'), segurando = Entrada.acao('atirar');

    var queria = A.mirando;
    if (!fogo() && A.troca <= 0 && Entrada.acao('mirar')) Entrada.desligar('mirar'); // corpo a corpo não mira
    A.mirando = Entrada.acao('mirar') && fogo() && Jogador.noChao;
    if (A.mirando && !queria) Jogador.encaixar(false);
    A.mira = A.mirando && A.troca <= 0 ? Math.min(1, A.mira + dt / 0.15) : Math.max(0, A.mira - dt / 0.15);

    if (fogo()) {
      G.fase = 0;
      if (apertou) { A.fila = 0.2; if (!A.mirando) Jogador.encaixar(true); } else if (A.fila > 0) A.fila -= dt;
      var quer = A.fila > 0 || (segurando && A.arma.auto);
      if (quer && A.recarga > 0 && A.arma.recargaPorTiro && noPente() > 0) cancelarRecarga();
      if (quer && A.espera <= 0 && A.troca <= 0 && A.recarga <= 0) {
        if (noPente() > 0) disparar();
        else if (A.fila > 0) {
          A.fila = 0; A.espera = 0.2; vista.recuo = Math.max(vista.recuo, 0.12);
          som('vazio', 0.8, Jogador.pos.x, Jogador.pos.z);
          Eventos.emitir('pente-vazio', 0, 0, naReserva(A.arma), A.arma.id);
          if (naReserva(A.arma) > 0) A.autoRecarga = 0.12;
        }
      }
      if (A.autoRecarga > 0) { A.autoRecarga -= dt; if (A.autoRecarga <= 0) recarregar(); }
      andarRecarga(dt);
    } else { A.autoRecarga = 0; andarGolpe(dt, segurando, apertou); }
    var emUso = A.mirando || A.disparou < 0.9 || G.fase !== 0;
    A.guarda = emUso ? Math.min(1, A.guarda + dt / 0.1) : Math.max(0, A.guarda - dt / 0.3);
    animar(dt);
  }

  // ── a arma desenhada ─────────────────────────────────────────────────────────────────────
  // 1ª pessoa: a arma com a mão direita (1 chamada) e a esquerda (1). 3ª: a mesma malha, na mão do boneco.
  // A arma de 1ª é desenhada numa faixa fina do buffer de profundidade, na frente de tudo: nunca entra na
  // parede e não pede outra passada. O tamanho não muda com o zoom (a conta do campo de visão é desfeita).
  var FOV_ARMA = Math.tan(28 * GRAU);
  // Encaixe por família: [x, y, z, rx, ry, rz] no quadril e na mira; mão esquerda no espaço da arma.
  var ENCAIXES = {
    curta: { quadril: [0.15, -0.155, -0.42, 0.02, 0.05, 0], mira: [0, -0.07, -0.36, 0, 0, 0], esq: [-0.012, -0.065, 0.012], pose: 'mirando-curta' },
    longa: { quadril: [0.15, -0.16, -0.34, 0.03, 0.06, 0.02], mira: [0, -0.07, -0.43, 0, 0, 0], esq: [0, -0.035, -0.4], pose: 'mirando' },
    corpo: { quadril: [0.27, -0.27, -0.5, 0.95, 0.25, -0.18], mira: [0.27, -0.27, -0.5, 0.95, 0.25, -0.18], esq: null, pose: 'golpeando' },
  };
  var PARECE = { revolver: 'pistola', submetralhadora: 'pistola', 'arma-de-cano': 'escopeta', 'rifle-de-caca': 'fuzil', besta: 'fuzil', 'lanca-chamas': 'fuzil', 'lanca-granadas': 'escopeta', bastao: 'pe-de-cabra', machado: 'pe-de-cabra' };
  var CURTAS = { pistola: 1, revolver: 1, submetralhadora: 1 };
  var vista = {
    id: '', malha: null, esquerda: null, cache: {}, E: ENCAIXES.curta, info: null, recuo: 0,
    p: new Float32Array(6), e: new Float32Array(6), arX: 0, arY: 0, yaw: 0, pitch: 0, boca: new THREE.Vector3(), primeira: false,
  };
  var _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _e = new THREE.Euler(), P2 = {};
  var _gl = null;
  function perto() { if (_gl) _gl.depthRange(0, 0.05); }
  function longe() { if (_gl) _gl.depthRange(0, 1); }

  /** Boca do cano, altura da linha de mira, apoio da mão esquerda e lugar em 1ª pessoa: de Malhas.armaInfo, ou medidos. */
  function informar(id, geo) {
    var i = typeof Malhas.armaInfo === 'function' ? Malhas.armaInfo(id) : null, b;
    if (!geo.boundingBox) geo.computeBoundingBox();
    b = geo.boundingBox;
    return {
      boca: i && i.cano ? [i.cano.x, i.cano.y, i.cano.z] : [0, Math.max(0, b.max.y - 0.03), b.min.z],
      alca: i && Number.isFinite(i.mira) ? i.mira : b.max.y,
      tipo: i && i.tipo, esq: i && i.apoio ? [i.apoio.x, i.apoio.y, i.apoio.z] : null, maoD: i && i.maoD, maoE: i ? i.maoE : undefined,
    };
  }
  // Mão e antebraço simples, para quando Malhas ainda não tem `maos()`: punho fechado na origem, braço para +Z e para fora.
  function maoSimples(lado) {
    var C = Malhas.CORES, L = [], g;
    function bloco(lx, ly, lz, cor, x, y, z, rx, ry) { g = Malhas.caixa(lx, ly, lz, cor); g.translate(0, -ly / 2, 0); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); L.push(g); }
    bloco(0.052, 0.075, 0.07, C.pele, 0, 0, 0.004);
    bloco(0.05, 0.06, 0.05, C.pele, lado * 0.012, -0.014, 0.05, 0.35, lado * 0.3);
    bloco(0.066, 0.07, 0.4, 0x46606b, lado * 0.075, -0.105, 0.255, 0.42, lado * 0.3);
    g = Malhas.fundir(L); L.forEach(function (x) { x.dispose(); });
    return g;
  }
  function garantirMalha() {
    if (vista.malha) return true;
    if (typeof Palco === 'undefined' || !Palco.cena) return false;
    var M = typeof Malhas.maos === 'function' ? Malhas.maos() : null;
    vista.maos = M || { direita: maoSimples(1), esquerda: maoSimples(-1), minhas: true };
    var mat = Malhas.material('personagem');
    vista.malha = new THREE.Mesh(vista.maos.esquerda, mat); vista.malha.name = 'arma-na-mao';
    vista.esquerda = new THREE.Mesh(vista.maos.esquerda, mat); vista.esquerda.name = 'mao-esquerda';
    [vista.malha, vista.esquerda].forEach(function (m) { m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; Palco.cena.add(m); });
    return true;
  }
  function geometrias(id) {
    var c = vista.cache[id];
    if (c) return c;
    var de = id === 'maos' ? '' : Malhas.arma(id) ? id : Malhas.arma(PARECE[id]) ? PARECE[id] : 'pistola', g = de ? Malhas.arma(de) : null, H = vista.maos;
    c = { mundo: g, info: g ? informar(de, g) : { boca: [0, 0, -0.1], alca: 0.04, esq: null, maoE: 'esquerda' } };
    var mao = H[c.info.maoD] || H.direita;
    if (H.minhas) { mao = mao.clone(); mao.translate(0, g && dados(id).tipo === 'fogo' ? -0.05 : 0, 0.025); } // as de Malhas já vêm na empunhadura
    c.primeira = g ? Malhas.fundir([g, mao]) : mao.clone();
    c.esquerda = c.info.maoE === null ? null : H[c.info.maoE] || H.esquerda;
    if (H.minhas) mao.dispose();
    vista.cache[id] = c;
    return c;
  }
  function vestir() {
    if (vista.id === A.arma.id) return;
    vista.id = A.arma.id;
    var c = geometrias(vista.id);
    vista.info = c.info; vista.geo = c;
    if (c.esquerda) vista.esquerda.geometry = c.esquerda;
    vista.E = A.arma.tipo === 'corpo' ? ENCAIXES.corpo : ENCAIXES[c.info.tipo] || (CURTAS[vista.id] ? ENCAIXES.curta : ENCAIXES.longa);
  }

  function suaveS(u) { u = limitar(u, 0, 1); return u * u * (3 - 2 * u); }
  // Curva por pontos [t, v0..v5, t, ...] para o golpe em 1ª pessoa: x, y, z, rx, ry, rz somados ao repouso.
  var GOLPE1 = [
    0, 0, 0, 0, 0, 0, 0,
    0.32, 0.06, 0.2, 0.1, 0.75, -0.35, -0.35,        // no alto, para trás do ombro
    0.5, -0.2, 0.1, -0.1, -1.0, 0.5, 0.3,            // desce atravessando a tela
    0.68, -0.3, -0.14, 0, -1.4, 0.7, 0.42,
    1, 0, 0, 0, 0, 0, 0,
  ];
  function curva(L, n, t, saida) {
    var i = n + 1, k;
    while (i < L.length - n - 1 && t > L[i]) i += n + 1;
    var u = suaveS((t - L[i - n - 1]) / (L[i] - L[i - n - 1]));
    for (k = 0; k < n; k++) saida[k] = misturar(L[i - n + k], L[i + 1 + k], u);
    return saida;
  }
  /** Fase 0..1 do golpe: 0,32 = arma no alto (fica ali enquanto carrega), 0,5 = bateu. */
  function faseGolpe() {
    if (G.fase === 0) return 0;
    if (G.fase === 1) return 0.32 * suaveS(G.t / PREPARO);
    return G.t < CONTATO ? 0.32 + 0.18 * (G.t / CONTATO) * (G.t / CONTATO) : 0.5 + 0.5 * (G.t - CONTATO) / Math.max(0.05, G.dura - CONTATO);
  }
  var _c = new Float32Array(6);
  function animar(dt) {
    if (!garantirMalha()) return;
    vestir();
    var E = vista.E, p = vista.p, k, m = suaveS(A.mira), t = A.arma;
    vista.recuo = Math.max(0, vista.recuo - dt * (4 + vista.recuo * 6));
    for (k = 0; k < 6; k++) p[k] = misturar(E.quadril[k], E.mira[k], m);
    if (fogo()) p[1] = misturar(E.quadril[1], -vista.info.alca - (E === ENCAIXES.longa ? 0.016 : 0.006), m); // a alça de mira para logo abaixo do retículo
    // a arma fica um pouco para trás do olhar
    var dy = Jogador.yaw - vista.yaw, dp = Jogador.pitch - vista.pitch; vista.yaw = Jogador.yaw; vista.pitch = Jogador.pitch;
    if (Math.abs(dy) > 1 || Math.abs(dp) > 1) dy = dp = 0;
    vista.arX = limitar(misturar(vista.arX, 0, suave(10, dt)) + dy * 0.06, -0.035, 0.035);
    vista.arY = limitar(misturar(vista.arY, 0, suave(10, dt)) + dp * 0.06, -0.03, 0.03);
    var solto = 1 - m * 0.8;
    p[0] += vista.arX * solto; p[1] += vista.arY * solto; p[4] += vista.arX * 1.6 * solto; p[5] += vista.arX * 2 * solto;
    // balanço do passo, corrida (arma baixa e atravessada) e respiração
    var v = Math.sqrt(Jogador.vx * Jogador.vx + Jogador.vz * Jogador.vz), f = Jogador.passada, amp = Jogador.noChao ? Math.min(1, v / 3.2) * solto : 0;
    vista.corre = misturar(vista.corre || 0, Jogador.correndo ? 1 : 0, suave(9, dt));
    p[0] += Math.cos(f) * 0.008 * amp * (1 + vista.corre * 1.6); p[1] -= Math.abs(Math.sin(f)) * 0.011 * amp * (1 + vista.corre * 1.4);
    vista.ar = ((vista.ar || 0) + dt) % 62.832;
    p[1] += Math.sin(vista.ar * 1.7) * 0.0022 * solto; p[0] += Math.sin(vista.ar * 0.9) * 0.0016 * solto;
    if (E !== ENCAIXES.corpo) { p[3] -= vista.corre * 0.35; p[4] += vista.corre * 0.55; p[1] -= vista.corre * 0.03; } else { p[1] -= vista.corre * 0.04; p[3] += vista.corre * 0.2; }
    if (!Jogador.noChao) p[1] += 0.015;
    // tranco do tiro
    p[2] += vista.recuo * 0.055; p[3] += vista.recuo * (0.16 - m * 0.09); p[1] += vista.recuo * 0.008 * (1 - m);
    // trocar: desce até sumir e volta com a outra
    if (A.troca > 0) { var q = Math.sin(limitar(A.troca / TROCA, 0, 1) * Math.PI); p[1] -= q * 0.32; p[3] -= q * 0.7; p[0] += q * 0.05; }
    // recarregar: a arma vem para o meio e inclina; a mão esquerda desce, traz o pente e bate
    var e = vista.e; for (k = 0; k < 6; k++) e[k] = 0;
    var es = vista.info.esq || E.esq || ENCAIXES.curta.esq; e[0] = es[0]; e[1] = es[1]; e[2] = es[2];
    if (A.recarga > 0 && A.recargaDe > 0) {
      var r = 1 - A.recarga / A.recargaDe, w = suaveS(r / 0.18) * suaveS((1 - r) / 0.16);
      p[0] = misturar(p[0], 0.07, w * 0.8); p[1] = misturar(p[1], -0.13, w * 0.7); p[3] += w * 0.38; p[4] += w * 0.2; p[5] += w * 0.5;
      var ida = r < 0.45 ? suaveS((r - 0.12) / 0.25) : 1 - suaveS((r - 0.5) / 0.22), bate = Math.exp(-Math.pow((r - 0.74) / 0.045, 2));
      e[1] -= ida * 0.3 + (1 - ida) * w * 0.035; e[0] -= ida * 0.06; e[2] += ida * 0.12; p[1] += bate * 0.02; p[3] += bate * 0.08;
    }
    if (E === ENCAIXES.corpo) {
      curva(GOLPE1, 6, faseGolpe(), _c);
      var forca = G.carregado ? 1.12 : 1, l = G.fase === 1 && G.t > PREPARO ? Math.min(1, (G.t - PREPARO) / (CARREGA_EM - PREPARO)) : 0;
      for (k = 0; k < 6; k++) p[k] += _c[k] * forca;
      p[3] += l * 0.25; p[1] += l * 0.03;                                            // carregando: arma mais para trás
      if (l >= 1) { p[0] += Math.sin(vista.ar * 38) * 0.0025; p[1] += Math.cos(vista.ar * 31) * 0.0025; } // tremor: está no ponto
    }
    if (morto()) p[1] -= 0.6;
  }

  function calcularBoca() {
    var B = vista.info ? vista.info.boca : null;
    if (!B || !vista.malha) { vista.boca.copy(Jogador.pos); vista.boca.y += 1.4; return; }
    vista.boca.set(B[0], B[1], B[2]).applyMatrix4(vista.malha.matrix);
  }

  /** Chamado pelo Jogador toda vez que a câmera muda: põe a arma no lugar (câmera ou mão do boneco). */
  function arrumar(cam, boneco, vitrine) {
    if (!garantirMalha() || !vista.info) { if (vista.malha) animar(0); if (!vista.info) return; }
    var M = vista.malha, L = vista.esquerda, p = vista.p, primeira = Jogador.cam === 1 && !vitrine;
    if (primeira !== vista.primeira || M.geometry !== (primeira ? vista.geo.primeira : vista.geo.mundo)) {
      vista.primeira = primeira;
      M.geometry = primeira ? vista.geo.primeira : vista.geo.mundo || vista.maos.esquerda;
    }
    M.onBeforeRender = primeira ? antes : nada; M.onAfterRender = primeira ? longe : nada;
    L.onBeforeRender = M.onBeforeRender; L.onAfterRender = M.onAfterRender;
    L.visible = primeira && !!vista.geo.esquerda && (vista.E.esq !== null || vista.id === 'maos');
    if (primeira) {
      M.visible = true;
      var k = Math.tan(cam.fov * GRAU / 2) / FOV_ARMA * (cam.aspect < 1.25 ? 0.8 : 1);
      _m.makeScale(k, k, 1).premultiply(cam.matrixWorld);
      _e.set(p[3], p[4], p[5], 'YXZ'); _n.makeRotationFromEuler(_e); _n.setPosition(p[0], p[1], p[2]);
      M.matrix.multiplyMatrices(_m, _n);
      _n.makeTranslation(vista.e[0], vista.e[1], vista.e[2]);
      L.matrix.multiplyMatrices(M.matrix, _n);
      L.matrixWorldNeedsUpdate = true;
    } else {
      M.visible = vista.id !== 'maos' && boneco.visivel;
      if (typeof Malhas.armaNaMao === 'function') Malhas.armaNaMao(boneco.pose, boneco.matrizes, M.matrix, vista.id);
      else {
        // boneco de 6 partes: a mão é a ponta do braço direito; cano no rumo do braço, ferramenta atravessada
        var a = vista.E === ENCAIXES.corpo ? 0.5 : 1.5708;
        _n.makeRotationX(-a); _m.makeRotationY(Math.PI); _n.multiply(_m); _n.setPosition(0, -0.6, 0.02);
        M.matrix.multiplyMatrices(boneco.matrizes[boneco.ordem.indexOf('bracoD')], _n);
      }
    }
    M.matrixWorldNeedsUpdate = true;
    calcularBoca();
    if (typeof Efeitos !== 'undefined') { cam.getWorldDirection(_v); Efeitos.seguirClarao(vista.boca.x, vista.boca.y, vista.boca.z, _v.x, _v.y, _v.z); }
  }
  function nada() {}
  function antes(renderer) { _gl = renderer.getContext(); perto(); }

  // Quem é de perna fica com a pose do corpo; o resto vem da pose da arma, com o peso `w`.
  var DE_BAIXO = /^(perna|canela|altura|lado|tombo|chao)/, deCima = null;
  function porCima(pose, tipo, fase, mira, w) {
    Malhas.pose(tipo, fase, P2, mira);
    if (!deCima) { deCima = []; for (var n in P2) if (typeof P2[n] === 'number' && !DE_BAIXO.test(n)) deCima.push(n); }
    for (var i = 0; i < deCima.length; i++) { var c = deCima[i]; pose[c] = misturar(pose[c] || 0, P2[c], w); }
  }
  /** Mexe na pose do boneco do jogador (3ª pessoa): mira, golpe, recarga, arma baixa. Não aloca. */
  function ajustar(pose, pitch) {
    if (vista.E === null || !vista.info || A.arma === MAOS && G.fase === 0 || pose.tombo) return;
    var g = suaveS(A.guarda), rec = A.recarga > 0 && A.recargaDe > 0 ? Math.sin((1 - A.recarga / A.recargaDe) * Math.PI) : 0, q = A.troca > 0 ? Math.sin(limitar(A.troca / TROCA, 0, 1) * Math.PI) : 0;
    var longaArma = vista.E === ENCAIXES.longa, tem = Bonecos.temPose(vista.E.pose);
    pitch = limitar(pitch, -0.8, 0.8);
    if (vista.E === ENCAIXES.corpo) {
      if (G.fase === 0) return;
      if (tem) porCima(pose, 'golpeando', faseGolpe(), 0, 1);
      else { // de baixo para o alto e de volta, com o tronco junto
        var f = faseGolpe(), s = f < 0.32 ? f / 0.32 : f < 0.5 ? 1 - (f - 0.32) / 0.18 * 1.35 : -0.35 * (1 - (f - 0.5) * 2);
        pose.bracoD = -0.6 - 2.1 * Math.max(0, s); pose.bracoE = -0.5; pose.tronco += -0.15 * s + (s < 0 ? 0.35 : 0);
      }
      return;
    }
    // arma longa anda atravessada no peito; curta, baixa ao lado do corpo. Correndo, só o peso menor.
    var w = Math.max(g, rec * 0.9, longaArma ? 0.8 : 0);
    if (w <= 0.001) return;
    var baixa = (1 - g) * (longaArma ? 0.55 : 0.25);
    if (tem) porCima(pose, vista.E.pose, 0.25, pitch * 0.9 * g, w);
    else {
      pose.bracoD = misturar(pose.bracoD, -1.5 + pitch * 0.85, w); pose.bracoE = misturar(pose.bracoE, -1.38 + pitch * 0.85, w);
      pose.tronco = misturar(pose.tronco, pitch * 0.2, w); pose.cabeca = misturar(pose.cabeca, pitch * 0.6, w);
    }
    pose.bracoD += baixa * w + rec * 0.35 + q * 0.7 - vista.recuo * 0.16 * g;
    pose.bracoE += baixa * w + rec * 0.55 + q * 0.4 - vista.recuo * 0.12 * g;
    pose.tronco -= vista.recuo * 0.05 * g;
    if (pose.antebracoE !== undefined) { pose.antebracoE -= rec * 0.7; pose.antebracoD -= rec * 0.25 + (longaArma ? (1 - g) * 0.2 : 0); }
    pose.cabeca += rec * 0.3;
  }

  // ── consulta, save e testes ──────────────────────────────────────────────────────────────
  function estado(s) {
    var D = A.arma, f = D.tipo === 'fogo';
    s.id = D.id; s.nome = D.nome; s.corpo = !f; s.pente = f ? noPente() : 0; s.tamanho = f ? D.pente : 0; s.reserva = f ? naReserva(D) : 0;
    s.recarregando = A.recarga > 0 && A.recargaDe > 0 ? limitar(1 - A.recarga / A.recargaDe, 0.001, 1) : 0;
    s.dispersao = dispersao(); s.mirando = A.mirando; s.sobreAlvo = Jogador.alvo >= 0; s.trocando = A.troca > 0;
    s.carga = G.fase === 1 ? limitar((G.t - PREPARO) / (CARREGA_EM - PREPARO), 0, 1) : 0;
    return s;
  }
  function zerar() {
    A.troca = 0; A.trocou = true; A.espera = 0; A.fila = 0; A.disparou = 9; A.rajada = 0; A.autoRecarga = 0;
    cancelarRecarga(); A.mirando = false; A.mira = 0; A.guarda = 0; G.fase = 0; G.trava = 0; vista.recuo = 0;
    for (var i = 0; i < MAX_ALVOS; i++) somaDano[i] = 0;
  }
  function comecar() {
    zerar();
    A.atalhos = COMECO.atalhos.slice(); A.pente = {}; A.reserva = {};
    for (var k in COMECO.pente) A.pente[k] = COMECO.pente[k];
    for (k in COMECO.reserva) A.reserva[k] = COMECO.reserva[k];
    porNaMao(0); animar(0);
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
    aoPausar: function (p) { if (p) { G.fase = 0; A.fila = 0; } },
    salvar: function () { return { v: A.troca > 0 && !A.trocou ? A.trocaVaga : A.vaga, a: A.atalhos.slice(), p: inteiros(A.pente, 999), r: inteiros(A.reserva, 9999) }; },
    carregar: function (d) {
      if (!d || !Array.isArray(d.a)) return;   // save de antes desta etapa: fica com o começo
      zerar();
      for (var i = 0; i < 4; i++) A.atalhos[i] = typeof d.a[i] === 'string' && /^[a-z0-9-]{2,32}$/.test(d.a[i]) ? d.a[i] : null;
      A.pente = inteiros(d.p, 999); A.reserva = inteiros(d.r, 9999);
      porNaMao(Number.isInteger(d.v) && d.v >= 0 && d.v < 4 ? d.v : 0); animar(0);
    },
    descartar: function () {
      if (!vista.malha) return;
      Palco.cena.remove(vista.malha); Palco.cena.remove(vista.esquerda);
      for (var k in vista.cache) vista.cache[k].primeira.dispose();
      if (vista.maos.minhas) { vista.maos.direita.dispose(); vista.maos.esquerda.dispose(); }
      vista.cache = {}; vista.malha = null; vista.esquerda = null; vista.id = ''; vista.info = null; vista.maos = null;
    },
  });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.armas = {
    estado: function () { var s = estado({}); s.golpe = G.fase; s.atalhos = A.atalhos.slice(); s.vaga = A.vaga; s.mira = A.mira; s.mat = vista.malha ? vista.malha.visible : false; s.primeira = vista.primeira; return s; },
    equipar: equipar, trocar: trocar, recarregar: recarregar, dar: dar, darMunicao: darMunicao,
    porPente: function (id, n) { A.pente[id] = n; }, semDispersao: function (sim) { precisao = sim ? 0 : 1; },
    boca: function () { return [vista.boca.x, vista.boca.y, vista.boca.z]; },
    ajustarVista: function (familia, qual, v) { for (var i = 0; i < 6; i++) ENCAIXES[familia][qual][i] = v[i]; },
  };

  return {
    estado: estado, equipar: equipar, equiparAtalho: equiparVaga, trocar: trocar, dar: dar, darMunicao: darMunicao, recarregar: recarregar,
    ajustar: ajustar, arrumar: arrumar,
    atalho: function (i) { return A.atalhos[i] || null; },
    /** Balas no pente + reserva; -1 em corpo a corpo. */
    balas: function (id) { var D = Dados.arma(id); return D && D.tipo === 'fogo' ? (A.pente[id] || 0) + naReserva(D) : -1; },
    nome: function (id) { var D = dados(id); return D ? D.nome : ''; },
    get equipada() { return A.arma === MAOS ? null : A.arma.id; },
    get mirando() { return A.mirando; }, get mira() { return A.mira; }, get fovMira() { return A.arma.fovMira || 45; },
    get deFogo() { return fogo(); }, get alcance() { return A.arma.alcance || 1; },
    get emGuarda() { return A.mirando || A.disparou < 0.9 || G.fase !== 0; }, get disparando() { return A.disparou < 0.3 || G.fase === 1; },
  };
})();
