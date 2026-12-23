// Jogador: o boneco de Malhas, andar, correr, pular, agachar e a câmera em 1ª e 3ª pessoa, com mira,
// tranco do tiro e ajuda de mira. Lê AÇÕES da Entrada, nunca botões. O que está na mão é das Armas.
// Números: plano/30-sistemas.md (velocidades) e plano/40-controles-e-telas.md §6 e §7 (câmera e ajuda).
var Jogador = (function () {
  var INICIO_X = -760, INICIO_Z = 700, RUMO_INICIAL = Math.PI / 2 + 0.2; // de frente para o comboio, com a rodovia seguindo para o leste
  var ANDAR = 3.2, CORRER = 5.6, AGACHADO = 1.5, MIRANDO = 1.6, PULO = 6.6, GRAVIDADE = -20;
  var OLHO = 1.62, OLHO_BAIXO = 1.05;
  var GRAU = Math.PI / 180;
  var CAM = { dist: 3.2, distMira: 1.5, alto: 1.55, lado: 0.75, ladoMira: 0.6, distDentro: 2 };
  var SOME_DE = 1.1, SOME_ATE = 0.6;      // 3ª pessoa: o corpo some por pontilhado entre estas distâncias da câmera
  var MORTE = { queda: 0.9, dist: 4.2, pitch: 0.46, tempo: 1.2 };
  var PITCH1 = [-1.4, 1.4], PITCH3 = [-0.87, 1.13];
  // Ajuda de mira (só controle e toque): freio e cone do freio, arrasto, cone do encaixe ao mirar e ao atirar.
  var AJUDAS = {
    desligado: { freio: 1, cone: 0, arrasto: 0, encaixe: 0, encaixeTiro: 0 },
    leve: { freio: 0.7, cone: 4 * GRAU, arrasto: 0.3, encaixe: 6 * GRAU, encaixeTiro: 0 },
    forte: { freio: 0.5, cone: 6 * GRAU, arrasto: 0.6, encaixe: 12 * GRAU, encaixeTiro: 8 * GRAU },
  };
  var ROTULOS = { 'pt-BR': ['ABRIR', 'FECHAR'], en: ['OPEN', 'CLOSE'], es: ['ABRIR', 'CERRAR'] };
  var J = {
    boneco: null, sombra: null, respiro: 0,
    pos: new THREE.Vector3(INICIO_X, 0, INICIO_Z), vx: 0, vz: 0, vy: 0, noChao: true, rumo: RUMO_INICIAL,
    yaw: RUMO_INICIAL + Math.PI, pitch: 0.12, cam: 3, modo: 'ape', pronto: false,
    agachado: false, correndo: false, abaixo: 0, voo: 0, forca: 0, morteT: 0,
    coice: 0, coiceAlvo: 0, coiceLado: 0, coiceLadoAlvo: 0, coiceEspera: 0, susto: 0, sustoLado: 0,
    dist: CAM.dist, lado: CAM.lado, mira: 0, piso: 0, fovBase: 0, fovPosto: 0, corpoPerto: false, rotulo: '',
    // passada: a fase (0..1) anda com a DISTÂNCIA; dela saem as pernas, o balanço da câmera e o som do passo
    fase: 0, sentido: 1, anda: 0, giro: 0, desloc: 0.25, amplo: 0, parado: 9, tempo: 0,
    // o que o corpo mostra por cima da pose: pouso, golpe levado, troca de arma, olhar
    pouso: 9, dor: 9, dorF: 0, dorL: 0, trocando: 9, olhaY: 0, olhaX: 0, livre: 1, vivo: 0, quedaRumo: 0, ladeira: 0,
    ombro: 1, ombroQuer: 1, ombroEspera: 0, some: 0,
  };
  var passada = { passo: 1.6, corrida: 0, giro: 0 };       // o que Malhas.pose precisa saber desta passada
  var armaAgora = {};
  var ajuda = 'leve';
  var alvoId = -1, alvoYaw = 0, alvoRelogio = 0, freioAgora = 1, ima = { t: 0, yaw: 0, pitch: 0 };
  var corpo = { x: 0, y: 0, z: 0, raio: 0.4, altura: 1.8 }, corpo0 = { x: 0, z: 0 };
  var mov = { x: 0, y: 0 };
  var giro = { yaw: 0, pitch: 0 };
  var alvo = new THREE.Vector3(), _o = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3();
  var batida = { x: 0, y: 0, z: 0, dist: 0, tipo: '', id: 0 }, batida2 = { x: 0, y: 0, z: 0, dist: 0, tipo: '', id: 0 };
  var achado = { id: -1, x: 0, y: 0, z: 0, dist: 0, yaw: 0, pitch: 0 };
  var interacoes = [], contato = null, contatoPorta = null, interacaoRelogio = 0;

  function som(nome, v, x, z) { if (typeof Som !== 'undefined' && typeof Som.tocar === 'function') Som.tocar(nome, v, x, z); }
  function morto() { return typeof Sobrevivencia !== 'undefined' && !!Sobrevivencia.morto; }
  function temArmas() { return typeof Armas !== 'undefined'; }
  function limitarPitch(p) { var L = J.cam === 1 ? PITCH1 : PITCH3; return limitar(p, L[0], L[1]); }

  function iniciar() {
    J.boneco = Bonecos.criar(1, Palco.cena, undefined, { some: true });
    J.boneco.modo = passada;
    J.boneco.tingir(0, 0xffffff);   // com cor de lote ele pode escurecer na sombra
    J.sombra = Mundo.criarSombra(0.6);
    J.pronto = true;
    posicionar(INICIO_X, INICIO_Z, RUMO_INICIAL);
  }

  /** Põe o jogador em (x, z). Com y acima do chão (save no meio do pulo), ele continua caindo dali. */
  function posicionar(x, z, rumo, y) {
    if (dono) largarDono();   // [VEÍCULOS]
    x = limitar(x, -1020, 1020); z = limitar(z, -1020, 1020);
    var alto = Number.isFinite(y) ? y + 0.4 : Mundo.altura(x, z) + 1;
    var chao = Colisao.pisoEm(x, z, alto);
    J.pos.set(x, chao, z);
    J.vx = 0; J.vz = 0; J.vy = 0; J.noChao = true; J.piso = chao; J.morteT = 0; J.anda = 0; J.amplo = 0; J.pouso = J.dor = J.trocando = 9; J.parado = 9; J.ombro = J.ombroQuer = 1; J.some = 0;
    J.coice = J.coiceAlvo = J.coiceLado = J.coiceLadoAlvo = 0; ima.t = 0; alvoId = -1; J.susto = 0;
    J.rumo = Number.isFinite(rumo) ? rumo : RUMO_INICIAL;
    if (Number.isFinite(y) && y > chao + 0.05) { J.pos.y = y; J.piso = y; J.noChao = false; }
    J.yaw = J.rumo + Math.PI;
    if (!J.pronto) return;
    J.boneco.saltar(0);
    aplicarTransformacao();
    apontarCamera(true, 0);
  }

  // ── o corpo ──────────────────────────────────────────────────────────────────────────────
  function sobeDesce(t, sobe, desce) { if (t >= sobe + desce) return 0; t = t < sobe ? t / sobe : 1 - (t - sobe) / desce; return t * t * (3 - 2 * t); }
  /** O que vai por cima da pose, embaixo da arma e depois dela (Armas mexe nos braços e no tronco). */
  function ajustarPose(pose) {
    if (J.morteT > 0) { pose.tombo = J.ladeira * Math.min(1, J.morteT / MORTE.queda); return; }
    var k = sobeDesce(J.pouso, 0.08, 0.16), livre = J.livre, q;
    if (k > 0) { Malhas.abaixar(pose, 0.12 * k); pose.tronco += 0.2 * k; pose.cabeca -= 0.12 * k; pose.bracoEz += 0.22 * k; pose.bracoDz -= 0.22 * k; }
    if (J.vivo > 0.01) { Malhas.viver(pose, J.tempo, 3, J.vivo * J.vivo * (3 - 2 * J.vivo)); if (J.noChao) Malhas.assentar(pose, true); }
    // a cabeça acompanha para onde a câmera olha
    pose.cabecaY += J.olhaY * livre * 0.7; pose.troncoY += J.olhaY * livre * 0.18; pose.cabeca += J.olhaX * livre * 0.45;
    if (temArmas() && Armas.ajustar) Armas.ajustar(pose, J.pitch - J.coice);
    // trocar de arma: a mão direita vai ao quadril, larga uma e volta com a outra
    if (J.trocando < 0.42) {
      q = Math.sin(J.trocando / 0.42 * Math.PI); q = q * q * (3 - 2 * q);
      pose.bracoD = misturar(pose.bracoD, 0.5, q); pose.antebracoD = misturar(pose.antebracoD, -1.25, q); pose.bracoDz = misturar(pose.bracoDz, -0.32, q); pose.bracoDy = misturar(pose.bracoDy, -0.35, q);
      pose.troncoY -= 0.16 * q; pose.troncoZ -= 0.06 * q; pose.cabeca += 0.22 * q; pose.cabecaY -= 0.25 * q;
    }
    // golpe levado: o tronco foge dele e a cabeça vai atrás
    k = sobeDesce(J.dor, 0.1, 0.26);
    if (k > 0) {
      pose.tronco += J.dorF * 0.35 * k; pose.troncoZ -= J.dorL * 0.3 * k; pose.troncoY += J.dorL * 0.28 * k; pose.cabeca += J.dorF * 0.3 * k; pose.cabecaZ -= J.dorL * 0.2 * k;
      pose.bracoE -= 0.3 * k; pose.bracoEz += 0.32 * k; pose.bracoDz -= 0.25 * k; Malhas.abaixar(pose, 0.05 * k);
    }
  }
  function guardaDaArma() { return temArmas() && Armas.emGuarda ? 1 : 0; }

  function aplicarTransformacao() {
    if (dono) { dono.corpo(); return; }   // [VEÍCULOS]
    var tipo = 'parado', fase = J.respiro;
    if (J.morteT > 0) { tipo = 'caindo'; fase = J.morteT / MORTE.queda; }
    else if (!J.noChao && (J.voo > 0.12 || J.vy > 2)) { tipo = 'pulando'; fase = limitar(0.5 - J.vy / PULO * 0.5, 0, 0.999); }
    else {
      if (andando()) { tipo = 'andando'; fase = J.fase; }
      if (J.abaixo > 0.5) tipo = tipo === 'parado' ? 'agachado' : 'agachado-andando';
    }
    J.boneco.por(0, tipo, fase, J.pos.x, J.pos.y, J.pos.z, J.rumo, 1, ajustarPose);
    mostrarCorpo();
    var chao = Colisao.pisoEm(J.pos.x, J.pos.z, J.pos.y + 0.5);
    J.sombra.position.set(J.pos.x, chao + 0.05, J.pos.z);
    var s = limitar(1 - (J.pos.y - chao) * 0.12, 0.45, 1);
    J.sombra.scale.set(s, 1, s);
  }
  function mostrarCorpo() {
    J.boneco.some.value = J.some; J.boneco.mostrar(J.cam === 3 && J.some < 0.98);
    J.boneco.visivel = J.cam === 3 && J.some < 0.55;     // é o que as Armas leem: a arma some com o corpo já meio desfeito
  }

  // Soltou o manche: já se apruma enquanto freia, em vez de escorregar no meio do passo.
  function andando() { return J.anda >= (J.forca > 0.05 ? 0.3 : 0.8); }

  // ── a passada ────────────────────────────────────────────────────────────────────────────
  function cruzou(p, de, d) { var x = d > 0 ? p - de : de - p; x -= Math.floor(x); return x > 0 && x <= Math.abs(d); }
  /** Que chão é este, para o som do passo. */
  function chaoEm(x, y, z) {
    if (typeof Mundo.aguaEm === 'function' && Mundo.aguaEm(x, z) > y + 0.02) return 'agua';
    var e = typeof Estradas !== 'undefined' && typeof Estradas.tipoEm === 'function' ? Estradas.tipoEm(x, z) : '';
    if (e === 'rodovia' || e === 'rua') return 'asfalto';
    if (typeof Construcoes !== 'undefined' && Construcoes.dentro && Construcoes.dentro(x, y + 1, z)) return 'madeira';
    if (e === 'terra') return 'terra';
    var c = typeof Pedacos !== 'undefined' && Pedacos.chaoEm ? Pedacos.chaoEm(x, z, y, 0) : null;
    return c && (c.terra > 0.5 || c.rocha > 0.5) ? 'terra' : 'capim';
  }
  function pisou() {
    if (typeof Som.passo === 'function' && (Som.passo.length || J.abaixo < 0.5)) Som.passo(chaoEm(J.pos.x, J.pos.y, J.pos.z), J.agachado ? 0.4 : J.correndo ? 1.3 : 1, J.pos.x, J.pos.z);
    Eventos.emitir('barulho', J.pos.x, J.pos.z, J.correndo ? 14 : J.agachado || J.forca < 0.5 ? 2 : 6, 'passo');
    passos++; if (aoPisar) aoPisar(J);
  }
  var passos = 0, aoPisar = null;
  /** Vira o corpo para `alvo` sem passar de `teto` radianos no quadro: meia-volta é um giro, não um estalo. */
  function virarPara(alvo, k, teto) { var d = Math.atan2(Math.sin(alvo - J.rumo), Math.cos(alvo - J.rumo)); J.rumo += limitar(d * k, -teto, teto); }
  /** Anda a passada: `dist` = metros que o corpo andou de verdade neste passo. */
  function andarPassada(dt, dist) {
    var vel = Math.sqrt(J.vx * J.vx + J.vz * J.vz), real = Math.min(dt > 0 ? dist / dt : 0, vel * 1.1), dif = 0;
    J.anda = misturar(J.anda, real, suave(22, dt));
    if (!andando()) { J.parado += dt; J.amplo = misturar(J.amplo, 0, suave(10, dt)); passada.giro = J.giro = misturar(J.giro, 0, suave(10, dt)); passada.corrida = misturar(passada.corrida, 0, suave(8, dt)); return; }
    if (J.parado > 0.25) { J.fase = 0; J.sentido = 1; }    // sai com um pé no chão e o outro já indo
    J.parado = 0;
    // para que lado o corpo anda: até de lado o quadril vira; de costas a passada volta
    if (vel > 0.2) {
      dif = Math.atan2(J.vx, J.vz) - J.rumo; dif -= Math.round(dif / (Math.PI * 2)) * Math.PI * 2;
      if (J.cam === 1 || guardaDaArma()) { if (J.sentido > 0 ? Math.abs(dif) > 1.75 : Math.abs(dif) < 1.4) J.sentido = -J.sentido; }
      else { J.sentido = 1; dif = Math.abs(dif) > 1.6 ? 0 : dif * (1 - Math.abs(dif) / 1.6); }   // o corpo já está virando para lá: as pernas só ajudam
      if (J.sentido < 0) dif += dif > 0 ? -Math.PI : Math.PI;
    }
    J.giro = misturar(J.giro, limitar(dif, -1.571, 1.571), suave(16, dt)); if (Math.abs(J.giro) < 0.004) J.giro = 0;
    passada.giro = J.giro;
    passada.corrida = misturar(passada.corrida, J.abaixo > 0.5 ? 0 : limitar((J.anda - 3.5) / 1.7, 0, 1), suave(12, dt));
    var ciclo = J.abaixo > 0.5 ? 0.55 + 0.37 * J.anda : Malhas.ciclo(J.anda, passada.corrida);
    passada.passo = ciclo = ciclo * (J.sentido < 0 ? 0.85 : 1) * (1 - 0.18 * Math.abs(Math.sin(J.giro)));
    J.amplo = misturar(J.amplo, J.noChao ? 1 : 0, suave(12, dt));
    if (!J.noChao) return;
    var d = J.sentido * dist / ciclo, antes = J.fase, p = Malhas.pousos('andando'), i = J.sentido > 0 ? 0 : 2;
    if (Math.abs(d) > 0.45) return;                         // teleporte
    J.desloc = misturar(J.desloc, p[i], suave(12, dt));
    J.fase += d; J.fase -= Math.floor(J.fase);
    if (cruzou(p[i], antes, d) || cruzou(p[i + 1], antes, d)) pisou();
  }

  function definirCamera(cam) {
    if (dono) { dono.definirCamera(cam); return; }   // [VEÍCULOS]
    J.cam = cam === 1 ? 1 : 3;
    J.pitch = limitarPitch(J.pitch);
    J.corpoPerto = false; J.some = 0; J.ombro = J.ombroQuer = 1;
    if (J.cam === 1) J.rumo = J.yaw + Math.PI;
    if (!J.pronto) return;
    aplicarTransformacao();
    apontarCamera(true, 0);
  }

  // ── [VEÍCULOS] outro módulo dirige o corpo e a câmera (64-veiculos.js). Todo o resto deste arquivo só pergunta
  // se há `dono`. dono = { modo, passo(dt), corpo(), camera(imediato, dt), definirCamera(cam), largar() }.
  var dono = null, volta = { k: 1, de: new THREE.Vector3(), olha: new THREE.Quaternion() };
  function entregar(d) {
    dono = d; J.modo = d.modo; J.vx = J.vz = J.vy = 0; J.noChao = true; J.agachado = false; J.abaixo = 0; J.coice = J.coiceAlvo = J.coiceLado = J.coiceLadoAlvo = 0; J.some = 0; alvoId = -1; ima.t = 0;
    rotular(''); Entrada.desligar('mirar'); Entrada.desligar('correr');
    J.boneco.some.value = 0; Eventos.emitir('modo', 0, 0, 0, d.modo);
  }
  function semDono() { dono = null; J.modo = 'ape'; J.sombra.visible = true; Eventos.emitir('modo', 0, 0, 0, 'ape'); }
  function largarDono() { var d = dono; semDono(); d.largar(); }
  /** O corpo volta a andar sozinho em (x, z); a câmera vem de onde está em 0,3 s. */
  function receber(x, z, rumo, y, yaw, cam) {
    volta.de.copy(Palco.camera.position); volta.olha.copy(Palco.camera.quaternion);
    semDono(); if (cam) J.cam = cam === 1 ? 1 : 3;
    posicionar(x, z, rumo, y); J.yaw = yaw; J.pitch = 0.12; if (J.cam === 1) J.rumo = yaw + Math.PI;
    aplicarTransformacao(); volta.k = 0; apontarCamera(false, 0);
  }
  function voltarDaCamera(cam, dt) {
    volta.k = Math.min(1, volta.k + dt / 0.3); var k = volta.k * volta.k * (3 - 2 * volta.k);
    _p.copy(cam.position); cam.position.lerpVectors(volta.de, _p, k); cam.quaternion.slerp(volta.olha, 1 - k);
  }
  /** Sombra de disco do corpo: some no veículo (que tem a dele); com lugar, vai para lá (caiu da moto). */
  function semSombra(x, y, z) { J.sombra.visible = x !== undefined; if (x !== undefined) { J.sombra.position.set(x, y + 0.05, z); J.sombra.scale.set(1, 1, 1); } }

  // ── ajuda de mira ────────────────────────────────────────────────────────────────────────
  function ajudaAgora() {
    if (Entrada.fonteOlhar === 'mouse') return AJUDAS.desligado;
    if (ajuda === 'auto') return Palco.tela === 'full' ? AJUDAS.leve : AJUDAS.forte;
    return AJUDAS[ajuda] || AJUDAS.leve;
  }
  /** O Afogado mais central num cone em volta do retículo, com a linha livre. Preenche `achado`. */
  function procurarAlvo(cone, alcance) {
    if (typeof Afogados === 'undefined' || !Afogados.alvoNaMira || cone <= 0) return false;
    raioDaCamera(_o, _d);
    if (!Afogados.alvoNaMira(_o.x, _o.y, _o.z, _d.x, _d.y, _d.z, cone, alcance, J.pos.x, J.pos.z, achado)) return false;
    // yaw e pitch que põem o alvo no retículo. Em 3ª pessoa a câmera olha paralela, deslocada para o lado.
    var alto = J.pos.y + (J.cam === 1 ? OLHO - J.abaixo * (OLHO - OLHO_BAIXO) : CAM.alto - J.abaixo * (OLHO - OLHO_BAIXO) * 0.8);
    var vx = achado.x - J.pos.x, vz = achado.z - J.pos.z, D = Math.sqrt(vx * vx + vz * vz) || 1;
    var lado = J.cam === 1 ? 0 : (temArmas() && Armas.mirando ? CAM.ladoMira : CAM.lado) * J.ombroQuer;
    achado.yaw = Math.atan2(-vx, -vz) + Math.asin(limitar(lado / D, -0.8, 0.8));
    achado.pitch = -Math.atan2(achado.y - alto, Math.sqrt(Math.max(0.01, D * D - lado * lado)));
    return true;
  }
  /** Gira a mira para o alvo mais central em 0,15 s (ao mirar e, na ajuda forte, ao atirar). */
  function encaixar(aoAtirar) {
    var A = ajudaAgora(), cone = aoAtirar ? A.encaixeTiro : A.encaixe;
    if (!cone || !procurarAlvo(cone, 30)) return false;
    var dy = achado.yaw - J.yaw;
    ima.yaw = dy - Math.round(dy / (Math.PI * 2)) * Math.PI * 2;
    ima.pitch = achado.pitch - J.pitch; ima.t = 0.15;
    return true;
  }
  function ajudarMira(dt, mexendo) {
    var A = ajudaAgora(), armado = temArmas() && Armas.deFogo;
    if (ima.t > 0) {
      var f = Math.min(1, dt / ima.t);
      J.yaw += ima.yaw * f; J.pitch = limitarPitch(J.pitch + ima.pitch * f);
      ima.yaw *= 1 - f; ima.pitch *= 1 - f; ima.t -= dt;
    }
    if (!armado || !A.cone) { alvoId = -1; freioAgora = 1; return; }
    alvoRelogio -= dt;
    if (alvoRelogio <= 0) { // no máximo 10 buscas por segundo
      alvoRelogio = 0.1;
      var antes = alvoId;
      if (procurarAlvo(A.cone, Armas.alcance)) {
        alvoId = achado.id;
        if (antes === alvoId && mexendo && ima.t <= 0) {
          var dy = achado.yaw - alvoYaw; dy -= Math.round(dy / (Math.PI * 2)) * Math.PI * 2;
          J.yaw += limitar(dy, -0.05, 0.05) * A.arrasto;   // o alvo anda de lado, a mira acompanha um pouco
        }
        alvoYaw = achado.yaw;
      } else alvoId = -1;
      freioAgora = alvoId >= 0 ? A.freio : 1;
    }
  }

  // ── interação contextual ─────────────────────────────────────────────────────────────────
  /**
   * Outros módulos oferecem o que fazer ali: fn(x, y, z, dx, dz) → null ou { rotulo, dist, usar() }.
   * Devolva sempre o MESMO objeto (preenchido de novo): roda 8 vezes por segundo. Vence o de menor `dist`.
   */
  function registrarInteracao(fn) { if (typeof fn === 'function') interacoes.push(fn); }
  function rotular(novo) {
    if (novo === J.rotulo) return;
    J.rotulo = novo;
    if (typeof Toque !== 'undefined') Toque.contexto(novo);
  }
  function procurarInteracao(dt) {
    interacaoRelogio -= dt;
    if (interacaoRelogio > 0) return;
    interacaoRelogio = 0.12;
    var melhor = 1e9, fx = -Math.sin(J.yaw), fz = -Math.cos(J.yaw), rotulo = '', i;
    contato = null; contatoPorta = null;
    if (typeof Construcoes !== 'undefined' && typeof Construcoes.portaPerto === 'function') {
      var porta = Construcoes.portaPerto(J.pos.x + fx * 0.6, J.pos.y + 1, J.pos.z + fz * 0.6, 1.5);
      if (porta) { contatoPorta = porta; rotulo = (ROTULOS[IDIOMA] || ROTULOS['pt-BR'])[porta.aberta ? 1 : 0]; melhor = 1.5; }
    }
    for (i = 0; i < interacoes.length; i++) {
      var c = null;
      try { c = interacoes[i](J.pos.x, J.pos.y, J.pos.z, fx, fz); } catch (e) { if (window.console && console.warn) console.warn('[interação]', e && e.message ? e.message : e); }
      if (!c || !c.rotulo) continue;
      var d = Number.isFinite(c.dist) ? c.dist : 1;
      if (d <= melhor) { melhor = d; contato = c; contatoPorta = null; rotulo = c.rotulo; }
    }
    rotular(rotulo);
  }
  function interagir() {
    interacaoRelogio = 0; procurarInteracao(0);
    Entrada.desligar('mirar');
    if (contatoPorta) Construcoes.usarPorta(contatoPorta);   // o barulho e o som são dela
    else if (contato && typeof contato.usar === 'function') contato.usar();
    else return false;
    interacaoRelogio = 0;
    return true;
  }

  // ── um passo da simulação (dt em segundos, no máximo 1/30) ───────────────────────────────
  function atualizar(dt) {
    if (dono) { dono.passo(dt); return; }   // [VEÍCULOS]
    var armas = temArmas(), vivo = !morto(), mirando = armas && Armas.mirando;
    Entrada.mover(mov);
    var fov = J.fovBase > 0 ? Math.tan(Palco.camera.fov * GRAU / 2) / Math.tan(J.fovBase * GRAU / 2) : 1;
    Entrada.ajustarOlhar(mirando, fov, freioAgora);
    Entrada.olhar(dt, giro);
    if (!vivo) {
      if (J.morteT === 0) { J.vx *= 0.3; J.vz *= 0.3; rotular(''); comecarMorte(); }
      J.morteT += dt; J.rumo = anguloMisturar(J.rumo, J.quedaRumo, suave(9, dt)); mov.x = 0; mov.y = 0; giro.yaw = 0; giro.pitch = 0;
    } else J.morteT = 0;
    J.yaw += giro.yaw;
    if (J.yaw > 1000 || J.yaw < -1000) J.yaw = J.yaw % (Math.PI * 2);
    J.pitch = limitarPitch(J.pitch + giro.pitch);
    J.forca = Math.min(1, Math.sqrt(mov.x * mov.x + mov.y * mov.y));
    if (vivo) {
      ajudarMira(dt, J.forca > 0.05 || giro.yaw !== 0 || giro.pitch !== 0);
      if (Entrada.apertou('camera')) { definirCamera(J.cam === 1 ? 3 : 1); Som.menu(); }
      if (Entrada.apertou('pular')) pular();
      if (Entrada.apertou('agachar')) { J.agachado = !J.agachado || J.correndo; if (J.agachado) Entrada.desligar('correr'); }
      if (Entrada.apertou('interagir')) interagir();
      procurarInteracao(dt);
    }
    andarCoice(dt);

    var podeCorrer = typeof Sobrevivencia === 'undefined' || Sobrevivencia.podeCorrer !== false;
    if (vivo && mirando && Entrada.apertou('mirar') && Entrada.acao('correr')) Entrada.desligar('correr'); // mirar sai da corrida
    J.correndo = vivo && podeCorrer && !(armas && Armas.disparando) && Entrada.acao('correr') && J.forca > 0.05;
    if (J.correndo) { J.agachado = false; if (mirando) { Entrada.desligar('mirar'); mirando = false; } } // correr levanta e sai da mira
    J.abaixo = misturar(J.abaixo, J.agachado && vivo ? 1 : 0, suave(12, dt));
    if (J.abaixo < 0.002) J.abaixo = 0;
    corpo.altura = J.agachado ? 1.2 : 1.8;
    var vmax = J.correndo ? CORRER : mirando ? MIRANDO : J.agachado ? AGACHADO : ANDAR;
    if (typeof Sobrevivencia !== 'undefined' && Sobrevivencia.passo < 1) vmax *= Sobrevivencia.passo;   // peso demais ou perna machucada
    // frente de quem olha = (-sen yaw, -cos yaw); direita = (cos yaw, -sen yaw)
    var fx = -Math.sin(J.yaw), fz = -Math.cos(J.yaw);
    var rx = Math.cos(J.yaw), rz = -Math.sin(J.yaw);
    var dx = rx * mov.x - fx * mov.y;
    var dz = rz * mov.x - fz * mov.y;
    var k = suave(J.noChao ? 11 : 3, dt);
    J.vx = misturar(J.vx, dx * vmax, k);
    J.vz = misturar(J.vz, dz * vmax, k);
    if (J.cam === 1 && vivo) J.rumo = J.yaw + Math.PI;               // 1ª pessoa: o corpo acompanha o olhar
    else if (vivo && armas && Armas.emGuarda) virarPara(J.yaw + Math.PI, suave(20, dt), 18 * dt); // vira para a mira
    else if (J.forca > 0.05) virarPara(Math.atan2(dx, dz), suave(12, dt), 11 * dt);

    corpo.x = corpo0.x = J.pos.x; corpo.y = J.pos.y; corpo.z = corpo0.z = J.pos.z;
    Colisao.mover(corpo, J.vx * dt, J.vz * dt);
    if (typeof Afogados !== 'undefined' && Afogados.afastar && vivo && Afogados.afastar(corpo, dt)) Colisao.mover(corpo, 0, 0); // não atravessa quem está na frente
    J.pos.x = corpo.x; J.pos.z = corpo.z;

    var chao = Colisao.pisoEm(J.pos.x, J.pos.z, J.pos.y + 0.5);
    var pousou = false;
    if (J.noChao) {
      if (J.pos.y - chao > 0.6) J.noChao = false; else J.pos.y = chao; // desce rampa sem "voar"; sobe sempre
    }
    J.voo = J.noChao ? 0 : J.voo + dt;
    if (!J.noChao) {
      J.vy += GRAVIDADE * dt;
      J.pos.y += J.vy * dt;
      if (J.pos.y <= chao) { J.pos.y = chao; J.vy = 0; J.noChao = true; pousou = true; }
    }

    J.tempo += dt; J.pouso += dt; J.dor += dt; J.trocando += dt;
    if (pousou) J.pouso = 0;
    if (armas && Armas.estado) { var trocava = armaAgora.trocando; Armas.estado(armaAgora); if (armaAgora.trocando && !trocava) J.trocando = 0; }
    var ex = J.pos.x - corpo0.x, ez = J.pos.z - corpo0.z;
    if (vivo) andarPassada(dt, Math.sqrt(ex * ex + ez * ez)); else { J.anda = 0; J.amplo = misturar(J.amplo, 0, suave(10, dt)); }
    // a cabeça vira para onde a câmera olha, até onde o pescoço deixa
    var olha = J.yaw + Math.PI - J.rumo; olha -= Math.round(olha / (Math.PI * 2)) * Math.PI * 2;
    J.olhaY = misturar(J.olhaY, J.cam === 3 && Math.abs(olha) < 2.3 && !J.correndo ? limitar(olha, -1.1, 1.1) : 0, suave(7, dt)); J.olhaX = misturar(J.olhaX, limitar(J.pitch - 0.12, -0.8, 0.8), suave(9, dt));
    // o que ele faz à toa entra devagar e sai depressa, nunca de um quadro para o outro
    J.livre = limitar(J.livre + (guardaDaArma() ? -dt : dt) / 0.18, 0, 1);
    J.vivo = limitar(J.vivo + (vivo && J.parado > 0.6 && J.noChao && J.abaixo < 0.5 && !guardaDaArma() ? dt / 0.8 : -dt / 0.25), 0, 1);
    J.boneco.andar(dt);
    J.respiro += dt * 0.3;
    if (J.respiro > 1) J.respiro -= 1;
    J.boneco.sombrear(0, J.pos.x, J.pos.z, dt, J.pos.y);
    aplicarTransformacao();
    if (pousou) { Som.pouso(); Eventos.emitir('barulho', J.pos.x, J.pos.z, 10, 'queda'); }
    apontarCamera(false, dt);
  }

  function pular() {
    if (!J.noChao) return false;
    if (typeof Sobrevivencia !== 'undefined' && Sobrevivencia.gastarFolego && !Sobrevivencia.gastarFolego(8)) return false;
    Entrada.desligar('mirar'); J.agachado = false;
    J.vy = PULO; J.noChao = false; J.pos.y += 0.02;
    Som.pulo();
    return true;
  }

  // ── tranco: o tiro sobe a mira, que volta sozinha em ~0,25 s. O golpe levado sacode. ─────
  /** Tranco de `graus` para cima e `lado` graus para o lado (sinal livre). `ja`: a câmera sobe no mesmo quadro do clarão. */
  function tranco(graus, lado, ja) {
    J.coiceAlvo = Math.min(J.coiceAlvo + graus * GRAU, 12 * GRAU);
    J.coiceLadoAlvo = limitar(J.coiceLadoAlvo + (lado || 0) * GRAU, -4 * GRAU, 4 * GRAU);
    J.coiceEspera = 0.05;
    if (ja && J.pronto) { J.coice = misturar(J.coice, J.coiceAlvo, 0.6); J.coiceLado = misturar(J.coiceLado, J.coiceLadoAlvo, 0.6); apontarCamera(false, 0); }
  }
  function andarCoice(dt) {
    J.coiceEspera -= dt;
    if (J.coiceEspera <= 0) { var v = Math.exp(-dt / 0.075); J.coiceAlvo *= v; J.coiceLadoAlvo *= v; if (J.coiceAlvo < 1e-4) J.coiceAlvo = 0; if (Math.abs(J.coiceLadoAlvo) < 1e-4) J.coiceLadoAlvo = 0; }
    var k = suave(45, dt);
    J.coice = misturar(J.coice, J.coiceAlvo, k); J.coiceLado = misturar(J.coiceLado, J.coiceLadoAlvo, k);
    if (J.coice < 1e-4 && !J.coiceAlvo) J.coice = 0;
    if (J.susto > 0) J.susto = Math.max(0, J.susto - dt * 3.6);
  }
  Eventos.ouvir('dano-jogador', function (q, x, z, tipo) {
    if (tipo === 'fome' || tipo === 'sede') return;
    J.susto = 1;
    J.sustoLado = Math.cos(J.yaw) * (x - J.pos.x) - Math.sin(J.yaw) * (z - J.pos.z) > 0 ? 1 : -1; // de que lado veio
    // para onde o corpo foge, visto de quem apanha: frente (+) e lado E (+)
    var dx = J.pos.x - x, dz = J.pos.z - z, m = Math.sqrt(dx * dx + dz * dz), sr = Math.sin(J.rumo), cr = Math.cos(J.rumo);
    J.dor = 0; J.dorF = m > 0.05 ? (dx * sr + dz * cr) / m : -1; J.dorL = m > 0.05 ? (dx * cr - dz * sr) / m : 0;
  });
  // Morreu: os joelhos cedem e o corpo cai de bruços, virando (até 60°) para longe do último golpe.
  function comecarMorte() {
    J.boneco.congelar();
    J.quedaRumo = J.rumo + (J.dor < 1 ? limitar(Math.atan2(J.dorL, J.dorF), -1.05, 1.05) * (J.dorF > -0.3 ? 1 : 0.3) : 0);
    var fx = Math.sin(J.quedaRumo), fz = Math.cos(J.quedaRumo);
    J.ladeira = -limitar(Math.atan2(Colisao.pisoEm(J.pos.x + fx * 1.2, J.pos.z + fz * 1.2, J.pos.y + 0.6) - J.pos.y, 1.2), -0.45, 0.45);
  }

  // Um raio do pescoço até a câmera: se bate, ela para antes. Deixa a direção em `_p` e o tamanho em `comprimento`.
  var comprimento = 1;
  function folgaDaCamera(rx, rz, ox, oy, oz, D, lado) {
    _p.set(rx * lado - ox * D, -oy * D, rz * lado - oz * D);
    comprimento = _p.length() || 1; _p.multiplyScalar(1 / comprimento);
    if (!Colisao.raio(alvo.x, alvo.y, alvo.z, _p.x, _p.y, _p.z, comprimento + 0.2, batida)) return comprimento;
    return Math.min(comprimento, Math.max(0.15, batida.dist - 0.2));
  }
  // A câmera fica no ombro direito; passa para o esquerdo (em 0,2 s) quando no direito não cabe e no outro cabe.
  function escolherOmbro(rx, rz, ox, oy, oz, D, lado, imediato, dt) {
    J.ombroEspera -= dt;
    if (imediato || J.ombroEspera <= 0) {
      J.ombroEspera = 0.1;
      var aqui = folgaDaCamera(rx, rz, ox, oy, oz, D, lado * J.ombroQuer), la = 0;
      if (aqui < 1.3 || J.ombroQuer < 0) {
        la = folgaDaCamera(rx, rz, ox, oy, oz, D, -lado * J.ombroQuer);
        // volta ao direito só com folga de verdade: não fica pulando de um lado para o outro
        if (J.ombroQuer > 0 ? la > aqui + 0.35 : la > Math.max(1.4, aqui - 0.1)) { J.ombroQuer = -J.ombroQuer; J.ombroEspera = 0.5; }
      }
    }
    var passo = imediato ? 2 : dt / 0.1;                    // de +1 a -1 em 0,2 s
    J.ombro = J.ombro < J.ombroQuer ? Math.min(J.ombroQuer, J.ombro + passo) : Math.max(J.ombroQuer, J.ombro - passo);
  }

  // Para onde se olha: (-sen yaw · cos pitch, -sen pitch, -cos yaw · cos pitch). Pitch positivo = para baixo.
  function apontarCamera(imediato, dt) {
    if (dono) { dono.camera(imediato, dt); return; }   // [VEÍCULOS]
    var pitch = J.pitch - J.coice + J.susto * J.susto * 0.035, yaw = J.yaw - J.coiceLado, cp = Math.cos(pitch), sp = Math.sin(pitch);
    var ox = -Math.sin(yaw) * cp, oy = -sp, oz = -Math.cos(yaw) * cp;
    var rx = Math.cos(yaw), rz = -Math.sin(yaw);
    var cam = Palco.camera, armas = temArmas();
    var m = armas ? Armas.mira : 0;                       // 0..1: quanto já fechou na mira
    // o piso é suavizado: degrau e meio-fio não dão soco na câmera
    J.piso = imediato || Math.abs(J.piso - J.pos.y) > 1.2 || !J.noChao ? J.pos.y : misturar(J.piso, J.pos.y, suave(18, dt));
    var baixou = J.abaixo * (OLHO - OLHO_BAIXO), balanco = 0, balancoLado = 0;
    if (J.cam === 1) {
      if (J.amplo > 0.01) { // o ponto mais baixo é o instante em que o pé pousa
        var amp = misturar(0.03, 0.05, passada.corrida) * (1 - m * 0.75) * Math.min(1, J.anda / ANDAR) * J.amplo, f = (J.fase - J.desloc) * Math.PI * 2;
        balanco = (Math.abs(Math.sin(f)) - 0.5) * amp; balancoLado = Math.cos(f) * amp * 0.5;
      }
      if (J.pouso < 0.24) balanco -= sobeDesce(J.pouso, 0.08, 0.16) * 0.07;
      // cai de joelhos, depois de lado, com um quique curto
      var cai = J.morteT > 0 ? limitar(J.morteT / 0.75, 0, 1) : 0; cai = cai < 1 ? cai * cai * (1.35 - 0.35 * cai) : 1 - 0.05 * Math.sin(limitar((J.morteT - 0.75) / 0.18, 0, 1) * Math.PI);
      cam.position.set(J.pos.x + rx * (balancoLado + cai * 0.25), J.piso + (OLHO - baixou) * (1 - cai) + 0.24 * cai + balanco, J.pos.z + rz * (balancoLado + cai * 0.25));
      J.corpoPerto = false;
    } else {
      var dentro = typeof Construcoes !== 'undefined' && Construcoes.dentro && Construcoes.dentro(J.pos.x, J.pos.y + 1, J.pos.z);
      var querD = misturar(dentro ? CAM.distDentro : CAM.dist, CAM.distMira, m), lado = misturar(CAM.lado, CAM.ladoMira, m), mk = 0;
      if (J.morteT > 0) { // afasta e sobe, para se ver a queda inteira
        mk = limitar(J.morteT / MORTE.tempo, 0, 1); mk = 1 - (1 - mk) * (1 - mk) * (1 - mk);
        querD = misturar(querD, dentro ? 2.6 : MORTE.dist, mk); lado *= 1 - mk;
        if (pitch < MORTE.pitch) { pitch = misturar(pitch, MORTE.pitch, mk); cp = Math.cos(pitch); sp = Math.sin(pitch); ox = -Math.sin(yaw) * cp; oy = -sp; oz = -Math.cos(yaw) * cp; }
      }
      alvo.set(J.pos.x, J.piso + CAM.alto - baixou * 0.8, J.pos.z);
      if (mk) alvo.set(alvo.x + Math.sin(J.quedaRumo) * 0.55 * mk, misturar(alvo.y, J.piso + 0.5, mk), alvo.z + Math.cos(J.quedaRumo) * 0.55 * mk);   // no meio da tela, o corpo caído
      escolherOmbro(rx, rz, ox, oy, oz, querD, lado, imediato, dt);
      var livre = folgaDaCamera(rx, rz, ox, oy, oz, querD, lado * J.ombro), L = comprimento, fr = livre / L;
      J.dist = imediato || fr < J.dist ? fr : misturar(J.dist, fr, suave(9, dt));
      cam.position.copy(alvo).addScaledVector(_p, L * J.dist);
      var chao = Mundo.altura(cam.position.x, cam.position.z) + 0.25;
      if (cam.position.y < chao) cam.position.y = chao;
      // perto do corpo ele se desfaz em pontos, sem corte seco; a arma vai junto quando já não se vê
      var perto = L * J.dist, some = limitar((SOME_DE - perto) / (SOME_DE - SOME_ATE), 0, 1);
      J.some = imediato ? some : misturar(J.some, some, suave(some > J.some ? 26 : 10, dt)); if (Math.abs(J.some - some) < 0.01) J.some = some;
      J.corpoPerto = J.some > 0.98;
      mostrarCorpo();
    }
    alvo.set(cam.position.x + ox, cam.position.y + oy, cam.position.z + oz);
    cam.lookAt(alvo);
    if (J.susto > 0) cam.rotateZ(J.susto * J.susto * 0.05 * J.sustoLado);
    if (J.morteT > 0 && J.cam === 1) cam.rotateZ(Math.min(1, J.morteT / 0.8) * 1.1);
    if (volta.k < 1) voltarDaCamera(cam, imediato ? 1 : dt);   // [VEÍCULOS]
    fecharCampo(cam, armas ? misturar(1, Armas.fovMira / 60, m) : 1, dt, imediato);
    cam.updateMatrixWorld();
    if (armas && Armas.arrumar) Armas.arrumar(cam, J.boneco);
  }
  // O Palco decide o campo de visão ao medir a tela; aqui só se multiplica em cima dele (mira e corrida).
  function fecharCampo(cam, vezes, dt, imediato) {
    if (cam.fov !== J.fovPosto) J.fovBase = cam.fov;      // alguém de fora mudou: é a base nova
    var quer = J.fovBase * vezes + (J.correndo && Math.abs(J.vx) + Math.abs(J.vz) > 4 ? 4 : 0);
    var f = imediato || Math.abs(quer - cam.fov) < 0.02 ? quer : misturar(cam.fov, quer, suave(18, dt));
    if (f !== cam.fov) { cam.fov = f; cam.updateProjectionMatrix(); }
    J.fovPosto = f;
  }

  /** Câmera do título: gira devagar em volta do personagem parado, sempre em 3ª pessoa. */
  function cameraVitrine(t) {
    var cam = Palco.camera, yaw = J.rumo + Math.PI + Math.sin(t * 0.15) * 0.9, pitch = 0.2, d = 4.2;
    // no título ele também respira, troca de perna e olha em volta
    J.boneco.andar(0.05); J.respiro = t * 0.3 % 1; J.tempo = t; J.parado = 9; J.livre = J.vivo = 1; J.anda = 0; J.some = 0; J.olhaY = J.olhaX = 0;
    aplicarTransformacao();
    J.boneco.mostrar(true);
    alvo.set(J.pos.x, J.pos.y + 1.2, J.pos.z);
    cam.position.set(alvo.x + Math.sin(yaw) * Math.cos(pitch) * d, alvo.y + Math.sin(pitch) * d, alvo.z + Math.cos(yaw) * Math.cos(pitch) * d);
    var chao = Mundo.altura(cam.position.x, cam.position.z) + 0.4;
    if (cam.position.y < chao) cam.position.y = chao;
    cam.lookAt(alvo);
    fecharCampo(cam, 1, 0, true);
    cam.updateMatrixWorld();
    if (temArmas() && Armas.arrumar) Armas.arrumar(cam, J.boneco, true);
  }

  // ── de onde e para onde sai o tiro ───────────────────────────────────────────────────────
  /** O raio do retículo: da câmera, na direção em que ela olha (já com o tranco). */
  function raioDaCamera(o, d) {
    var cam = Palco.camera;
    o.copy(cam.position);
    d.set(0, 0, -1).applyQuaternion(cam.quaternion);
  }
  /**
   * Origem e direção do tiro. Em 1ª pessoa são os olhos. Em 3ª, o ponto que está SOB O RETÍCULO da câmera
   * e, dele, a linha que sai do ombro: assim a bala vai onde a tela mostra e não sai de trás da parede
   * nem acerta o que está entre a câmera e o corpo.
   */
  function mira(saidaOrigem, saidaDirecao) {
    raioDaCamera(saidaOrigem, saidaDirecao);
    if (J.cam === 1) return;
    var rx = Math.cos(J.yaw), rz = -Math.sin(J.yaw), alto = J.pos.y + CAM.alto - 0.12 - J.abaixo * (OLHO - OLHO_BAIXO) * 0.8;
    // começa a procurar depois do corpo: o que está atrás dele não conta
    var pula = Math.max(0, (J.pos.x - saidaOrigem.x) * saidaDirecao.x + (alto - saidaOrigem.y) * saidaDirecao.y + (J.pos.z - saidaOrigem.z) * saidaDirecao.z) + 0.3;
    var ix = saidaOrigem.x + saidaDirecao.x * pula, iy = saidaOrigem.y + saidaDirecao.y * pula, iz = saidaOrigem.z + saidaDirecao.z * pula, longe = 150;
    if (Colisao.raio(ix, iy, iz, saidaDirecao.x, saidaDirecao.y, saidaDirecao.z, longe, batida)) longe = batida.dist;
    if (typeof Afogados !== 'undefined' && Afogados.raio && Afogados.raio(ix, iy, iz, saidaDirecao.x, saidaDirecao.y, saidaDirecao.z, longe, batida2)) longe = batida2.dist;
    var tx = ix + saidaDirecao.x * longe, ty = iy + saidaDirecao.y * longe, tz = iz + saidaDirecao.z * longe;
    // o ombro fica dentro do cilindro do corpo (raio 0,4): nunca do outro lado de uma parede
    saidaOrigem.set(J.pos.x + rx * 0.22 * J.ombroQuer, alto, J.pos.z + rz * 0.22 * J.ombroQuer);
    _p.set(tx - saidaOrigem.x, ty - saidaOrigem.y, tz - saidaOrigem.z);
    var L = _p.length();
    if (L > 0.6 && _p.dot(saidaDirecao) > 0) saidaDirecao.copy(_p).multiplyScalar(1 / L);
  }

  /** Vira o corpo para a mira e refaz a pose já (o tiro sai da arma levantada). */
  function encarar() {
    if (dono) return;   // [VEÍCULOS]
    if (J.cam === 3) J.rumo = J.yaw + Math.PI;
    if (!J.pronto) return;
    aplicarTransformacao();
    if (temArmas()) Armas.arrumar(Palco.camera, J.boneco);
  }

  function teleportar(x, z) {
    posicionar(x, z, J.rumo);
    Pedacos.preparar(J.pos.x, J.pos.z);
    if (J.boneco) J.boneco.sombrear(0, x, z, -1, J.pos.y);
    posicionar(x, z, J.rumo);
  }

  /** Resumo do corpo para os testes (aloca; não é para rodar por quadro). */
  function diagnostico() {
    var b = J.boneco, caixa = new THREE.Box3(), m = new THREE.Matrix4(), P = Malhas.partes(), inst = b.malha;
    var r = { partes: b.partes, capacidade: b.capacidade, visivel: b.visivel && inst.visible, base: 1e9, topo: -1e9, agachado: J.agachado };
    r.instanciadas = inst.isInstancedMesh && inst.count === b.capacidade && !!inst.parent;
    r.material = inst.material.name === 'bonecos'; r.geometrias = true;
    for (var k = 0, soma = 0; k < b.partes; k++) {
      var g = P.geometrias[k];
      soma += g.attributes.position.count;
      m.fromArray(b.lugares[k]);
      if (!g.boundingBox) g.computeBoundingBox();
      caixa.copy(g.boundingBox).applyMatrix4(m);
      r.base = Math.min(r.base, caixa.min.y - J.pos.y); r.topo = Math.max(r.topo, caixa.max.y - J.pos.y);
    }
    if (soma !== inst.geometry.attributes.position.count) r.geometrias = false;
    r.base = Math.round(r.base * 100) / 100; r.topo = Math.round(r.topo * 100) / 100;
    return r;
  }
  if (window.__PULSY_TEST__) {
    window.__PULSY_TEST__.jogador = diagnostico;
    window.__PULSY_TEST__.mira = function () {
      var o = new THREE.Vector3(), d = new THREE.Vector3(), c = Palco.camera;
      mira(o, d);
      return { o: [o.x, o.y, o.z], d: [d.x, d.y, d.z], camera: [c.position.x, c.position.y, c.position.z], fov: c.fov, coice: J.coice / GRAU, vel: Math.sqrt(J.vx * J.vx + J.vz * J.vz), alvo: alvoId, contexto: J.rotulo };
    };
    /** A passada de agora, para testar-animacao.mjs; `ouvir(fn)` é chamado a cada pé que pousa. */
    window.__PULSY_TEST__.passada = function () { return { fase: J.fase, sentido: J.sentido, giro: J.giro, passo: passada.passo, corrida: passada.corrida, passos: passos, some: J.some, ombro: J.ombro, ombroQuer: J.ombroQuer, morteT: J.morteT }; };
    window.__PULSY_TEST__.aoPisar = function (fn) { aoPisar = fn; };
    window.__PULSY_TEST__.chaoEm = chaoEm;
    window.__PULSY_TEST__.boneco = function () { return J.boneco; };
    window.__PULSY_TEST__.configurar = function (p) { Entrada.configurar(p); };
    window.__PULSY_TEST__.ajuda = function (n) { ajuda = n; };
  }

  function num(v, padrao, min, max) { return Number.isFinite(v) ? limitar(v, min, max) : padrao; }

  Sistemas.registrar({
    nome: 'jogador', ordem: 50,
    iniciar: iniciar,
    novaPartida: function () {
      J.pitch = 0.12; J.agachado = false; J.abaixo = 0;
      posicionar(INICIO_X, INICIO_Z, RUMO_INICIAL);
    },
    atualizar: atualizar,
    aoPausar: function () { J.vx = 0; J.vz = 0; },
    salvar: function () {
      var r = function (v) { return Math.round(v * 100) / 100; };
      return { p: [r(J.pos.x), r(J.pos.y), r(J.pos.z)], r: r(J.rumo), cam: J.cam, yaw: r(J.yaw), pitch: r(J.pitch) };
    },
    carregar: function (d) {
      if (!d || !Array.isArray(d.p) || d.p.length !== 3 || !Number.isFinite(d.p[0]) || !Number.isFinite(d.p[2])) return; // save antigo: fica no começo
      posicionar(num(d.p[0], INICIO_X, -1020, 1020), num(d.p[2], INICIO_Z, -1020, 1020), num(d.r, RUMO_INICIAL, -1e4, 1e4), num(d.p[1], NaN, -500, 500));
      J.yaw = num(d.yaw, J.rumo + Math.PI, -1e4, 1e4);
      J.pitch = num(d.pitch, 0.12, -1.4, 1.4);
      definirCamera(d.cam === 1 ? 1 : 3);
    },
  });

  return {
    // [VEÍCULOS]
    entregar: entregar, receber: receber, semSombra: semSombra, fecharCampo: fecharCampo,
    levar: function (vx, vz) { J.vx = vx; J.vz = vz; }, olhou: function (yaw, pitch) { J.yaw = yaw; J.pitch = pitch; },
    posicionar: posicionar, teleportar: teleportar, mira: mira, cameraVitrine: cameraVitrine, definirCamera: definirCamera,
    redesenhar: function () { if (J.pronto) { aplicarTransformacao(); apontarCamera(true, 0); } },
    olharPara: function (yaw, pitch) { if (dono) return; J.yaw = yaw; J.pitch = limitarPitch(pitch); if (J.cam === 1) J.rumo = J.yaw + Math.PI; if (J.pronto) { aplicarTransformacao(); apontarCamera(true, 0); } },
    tranco: tranco, encaixar: encaixar, encarar: encarar, registrarInteracao: registrarInteracao, raioDaCamera: raioDaCamera,
    /** 'desligado' | 'leve' (padrão) | 'forte' | 'auto' (forte na cabine, leve na tela cheia). */
    ajudaDeMira: function (nome) { ajuda = AJUDAS[nome] || nome === 'auto' ? nome : 'leve'; return ajuda; },
    get boneco() { return J.boneco; }, get sombra() { return J.sombra; },
    get pos() { return J.pos; }, get rumo() { return J.rumo; }, get modo() { return J.modo; },
    /** No veículo é sempre 3: quem desenha arma na mão em 1ª pessoa (56-armas) fica quieto. A de lá é `Veiculos.camera`. */
    get cam() { return dono ? 3 : J.cam; }, get yaw() { return J.yaw; }, get pitch() { return J.pitch; },
    get vx() { return J.vx; }, get vz() { return J.vz; }, get noChao() { return J.noChao; }, 
    /** Fase da passada em radianos: 0 e π são os instantes em que um pé pousa (o ponto mais baixo do balanço). */
    get passada() { return (J.fase - J.desloc) * Math.PI * 2; },
    get agachado() { return J.agachado; }, get correndo() { return J.correndo; },
    get contexto() { return J.rotulo; }, get alvo() { return alvoId; },
  };
})();
