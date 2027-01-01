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
  var ROTULOS = { 'pt-BR': ['Abrir porta', 'Fechar porta'], en: ['Open door', 'Close door'], es: ['Abrir puerta', 'Cerrar puerta'] };
  var J = {
    boneco: null, sombra: null, respiro: 0,
    pos: new THREE.Vector3(INICIO_X, 0, INICIO_Z), vx: 0, vz: 0, vy: 0, noChao: true, rumo: RUMO_INICIAL,
    yaw: RUMO_INICIAL + Math.PI, pitch: 0.12, cam: 3, modo: 'ape', pronto: false,
    agachado: false, correndo: false, abaixo: 0, voo: 0, forca: 0, morteT: 0,
    coice: 0, coiceAlvo: 0, coiceLado: 0, coiceLadoAlvo: 0, coiceEspera: 0, susto: 0, sustoLado: 0,
    dist: 1, quer: CAM.dist, fino: 0, vaiYaw: 0, piso: 0, fovBase: 0, fovPosto: 0, campo: 1, corpoPerto: false, rotulo: '',
    // passada: a fase (0..1) anda com a DISTÂNCIA; dela saem as pernas, o balanço da câmera e o som do passo
    fase: 0, sentido: 1, anda: 0, giro: 0, desloc: 0.25, amplo: 0, parado: 9, tempo: 0,
    // o que o corpo mostra por cima da pose: pouso, golpe levado, troca de arma, olhar
    pouso: 9, dor: 9, dorF: 0, dorL: 0, trocando: 9, olhaY: 0, olhaX: 0, livre: 1, vivo: 0, quedaRumo: 0, ladeira: 0,
    ombro: 1, ombroQuer: 1, ombroEspera: 0, some: 0,
    // o peso: inclinação na curva, arranco e freada, tamanho do tombo, falta de ar, perna ruim, água funda
    baque: 0, curva: 0, rumoAntes: RUMO_INICIAL, yawAntes: 0, xAntes: INICIO_X, zAntes: INICIO_Z, velSolta: 0, acel: 0, ofego: 0, arT: 0, manca: 0, fundo: 0, nivel: 0, frio: 0, segura: 0,
  };
  // As mãos fora da arma: vasculhar, usar item, pegar do chão, porta. `k` entra e sai sozinho; `vez` é o que toca uma vez só.
  var gesto = { nome: '', t: 0, k: 0, alto: 1, dura: 0, vez: '', vezDura: 0, vezAlto: 1, vezItem: '', item: '', deUso: false, x: 0, z: 0, vira: false };
  var CURTAS = { pistola: 1, revolver: 1, maos: 1 };
  var naChuva = false;   // só o teste liga; no jogo quem diz é Clima.exposto
  var ALTURA_DO_MOVEL = { armario: 2, estante: 2, geladeira: 2, mala: 0, caixote: 0, corpo: 0, saco: 0 };   // os outros ficam na cintura
  var GUARDA_A_ARMA = { vasculhar: 1, enfaixar: 1, 'beber-agua': 1, carregar: 1, cortar: 1, colher: 1, beliscar: 1, engolir: 1 }, DE_USAR = { comer: 1, colher: 1, beliscar: 1, beber: 1, engolir: 1, enfaixar: 1, injetar: 1 };   // o que tem coisa na mão: 15-coisas-na-mao.js
  var passada = { passo: 1.6, corrida: 0, giro: 0, manca: 0, agua: 0 };       // o que Malhas.pose precisa saber desta passada
  var armaAgora = {};
  var ajuda = 'leve';
  var alvoId = -1, alvoYaw = 0, alvoRelogio = 0, freioAgora = 1, ima = { t: 0, yaw: 0, pitch: 0 };
  var corpo = { x: 0, y: 0, z: 0, raio: 0.4, altura: 1.8, gente: true }, corpo0 = { x: 0, z: 0 };
  var mov = { x: 0, y: 0 };
  var giro = { yaw: 0, pitch: 0 };
  var alvo = new THREE.Vector3(), _o = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3();
  var batida = { x: 0, y: 0, z: 0, dist: 0, tipo: '', id: 0 }, batida2 = { x: 0, y: 0, z: 0, dist: 0, tipo: '', id: 0 };
  var achado = { id: -1, x: 0, y: 0, z: 0, dist: 0, yaw: 0, pitch: 0 };
  var interacoes = [], contato = null, contatoPorta = null, interacaoRelogio = 0;

  function som(nome, v, x, z) { if (typeof Som !== 'undefined' && typeof Som.tocar === 'function') Som.tocar(nome, v, x, z); }
  function morto() { return typeof Sobrevivencia !== 'undefined' && !!Sobrevivencia.morto; }
  function temArmas() { return typeof Armas !== 'undefined'; }
  function limitarPitch(p) { var L = J.cam === 1 ? PITCH1 : PITCH3; return limitar(p, L[0], construindo() ? Math.max(L[1], 1.31) : L[1]); }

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
    if (construindo()) obra(false);   // [BASE] mudou de lugar, saiu da obra
    escada.t = 0;
    x = limitar(x, -1020, 1020); z = limitar(z, -1020, 1020);
    var alto = Number.isFinite(y) ? y + 0.4 : Mundo.altura(x, z) + 1;
    var chao = Colisao.pisoEm(x, z, alto);
    J.pos.set(x, chao, z);
    J.vx = 0; J.vz = 0; J.vy = 0; J.noChao = true; J.piso = chao; J.morteT = 0; J.anda = 0; J.amplo = 0; J.pouso = J.dor = J.trocando = 9; J.velSolta = J.acel = J.curva = J.fundo = 0; gesto.k = 0; gesto.nome = gesto.vez = ''; J.parado = 9; J.ombro = J.ombroQuer = 1; J.some = 0;
    J.coice = J.coiceAlvo = J.coiceLado = J.coiceLadoAlvo = 0; ima.t = 0; alvoId = -1; J.susto = 0;
    J.rumo = Number.isFinite(rumo) ? rumo : RUMO_INICIAL;
    if (Number.isFinite(y) && y > chao + 0.05) { J.pos.y = y; J.piso = y; J.noChao = false; }
    J.yaw = J.rumo + Math.PI; J.rumoAntes = J.rumo;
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
    if (escada.t > 0) { bracosNaEscada(pose); return; }   // [BASE]
    var b = J.baque, k = sobeDesce(J.pouso, 0.08 + 0.04 * b, 0.16 + 0.42 * b), livre = J.livre, q;
    if (k > 0) { // quanto mais alto o tombo, mais fundo dobra; de muito alto, a mão esquerda vai quase ao chão e os braços buscam o equilíbrio
      Malhas.abaixar(pose, (0.12 + 0.27 * b) * k); pose.tronco += (0.2 + 0.5 * b) * k; pose.cabeca -= (0.12 + 0.25 * b) * k; pose.bracoEz += (0.22 + 0.3 * b) * k; pose.bracoDz -= (0.22 + 0.5 * b) * k; pose.bracoE -= 0.5 * b * k; pose.bracoD += 0.5 * b * k;
      if (b > 0.3) { q = Math.sin(J.pouso * 13) * b * sobeDesce(J.pouso, 0.3, 0.5); pose.troncoZ += 0.2 * q; pose.lado -= 0.03 * q; pose.pernaEz += 0.035 * q; pose.pernaDz += 0.035 * q; }
    }
    // na curva o quadril entra e o corpo se deita para dentro; na freada o tronco segura, no arranco ele puxa
    q = J.curva * livre;
    if (q > 0.003 || q < -0.003) { pose.troncoZ -= q; pose.cabecaZ += q * 0.55; pose.lado += q * 0.16; pose.pernaEz -= q * 0.2; pose.pernaDz -= q * 0.2; pose.troncoY += q * 0.35; }
    q = J.acel * (J.noChao ? 1 : 0.3);
    if (q > 0.03 || q < -0.03) { pose.tronco += q * (q > 0 ? 0.04 : 0.055) * livre; pose.cabeca -= q * 0.03; pose.bracoE += q * 0.05 * livre; pose.bracoD += q * 0.04 * livre; }
    // falta de ar: ombros e peito sobem e descem depressa
    if (J.ofego > 0.02) { q = Math.sin(J.arT) * J.ofego; pose.tronco += (0.1 + 0.055 * Math.sin(J.arT)) * J.ofego * livre; pose.cabeca -= 0.05 * J.ofego + 0.05 * Math.sin(J.arT - 0.7) * J.ofego; pose.bracoEz += (0.06 + 0.07 * q) * livre; pose.bracoDz -= (0.06 + 0.07 * q) * livre; }
    // chuva em cima: ombros encolhidos, queixo no peito, braços junto do corpo
    if (J.frio > 0.02) { q = J.frio * livre * (1 - 0.7 * Math.min(1, Math.abs(J.velSolta))) * (1 - gesto.k); pose.tronco += 0.1 * q; pose.cabeca += 0.2 * q; pose.bracoDz += 0.09 * q; Malhas.alcancar(pose, 'E', -0.07, 0.25, 0.2, 0.2, q); pose.troncoZ += 0.012 * Math.sin(J.arT * 4.5) * q; }
    if (J.fundo > 0.02) { q = J.fundo; pose.bracoEz += 0.4 * q * livre; pose.bracoDz -= 0.35 * q * livre; pose.bracoE -= 0.5 * q * livre; pose.antebracoE -= 0.35 * q * livre; pose.bracoD -= 0.45 * q * livre; pose.antebracoD -= 0.5 * q * livre; pose.troncoY *= 1 + 0.8 * q; pose.tronco += 0.08 * q; }   // braços acima da água
    if (J.vivo > 0.01) { Malhas.viver(pose, J.tempo, 3, J.vivo * J.vivo * (3 - 2 * J.vivo)); if (J.noChao) Malhas.assentar(pose, true); }
    // a cabeça acompanha para onde a câmera olha
    pose.cabecaY += J.olhaY * livre * 0.7; pose.troncoY += J.olhaY * livre * 0.18; pose.cabeca += J.olhaX * livre * 0.45;
    if (temArmas() && Armas.ajustar) Armas.ajustar(pose, J.pitch - J.coice);
    if (J.segura > 0.01 && !(temArmas() && Armas.conduz > 0.6)) Malhas.segurar(pose, armaAgora.id, J.segura);
    // trocar de arma: a mão direita vai ao quadril, larga uma e volta com a outra
    if (J.trocando < 0.42 && !(temArmas() && Armas.conduz > 0.05)) {
      q = Math.sin(J.trocando / 0.42 * Math.PI); q = q * q * (3 - 2 * q);
      pose.bracoD = misturar(pose.bracoD, 0.5, q); pose.antebracoD = misturar(pose.antebracoD, -1.25, q); pose.bracoDz = misturar(pose.bracoDz, -0.32, q); pose.bracoDy = misturar(pose.bracoDy, -0.35, q);
      pose.troncoY -= 0.16 * q; pose.troncoZ -= 0.06 * q; pose.cabeca += 0.22 * q; pose.cabecaY -= 0.25 * q;
    }
    if (gesto.k > 0.001) { k = gesto.k; Malhas.gesto(pose, gesto.nome, gesto.t, gesto.dura, k * k * (3 - 2 * k), gesto.alto); }
    // golpe levado: o tronco foge dele e a cabeça vai atrás
    k = sobeDesce(J.dor, 0.1, 0.26);
    if (k > 0) {
      pose.tronco += J.dorF * 0.35 * k; pose.troncoZ -= J.dorL * 0.3 * k; pose.troncoY += J.dorL * 0.28 * k; pose.cabeca += J.dorF * 0.3 * k; pose.cabecaZ -= J.dorL * 0.2 * k;
      pose.bracoE -= 0.3 * k; pose.bracoEz += 0.32 * k; pose.bracoDz -= 0.25 * k; Malhas.abaixar(pose, 0.05 * k);
    }
  }
  function guardaDaArma() { return temArmas() && Armas.emGuarda ? 1 : 0; }

  function aplicarTransformacao() {
    if (dono) { J.boneco.mao[0] = J.boneco.mao[1] = 0; dono.corpo(); return; }   // [VEÍCULOS] no volante, fechadas
    var tipo = 'parado', fase = J.respiro;
    if (J.morteT > 0) { tipo = 'caindo'; fase = J.morteT / MORTE.queda; }
    else if (!J.noChao && (J.voo > 0.12 || J.vy > 2)) { tipo = 'pulando'; fase = limitar(0.5 - J.vy / PULO * 0.5, 0, 0.999); }
    else {
      if (andando()) { tipo = 'andando'; fase = J.fase; }
      if (J.abaixo > 0.5) tipo = tipo === 'parado' ? 'agachado' : 'agachado-andando';
      else if (tipo === 'parado' && gesto.vira && gesto.alto === 0 && gesto.nome !== 'porta') tipo = 'agachado';   // o que está no chão se mexe de joelhos dobrados
    }
    var pp = J.tempo % 3.7; Malhas.pisca.value = pp < 0.16 ? Math.sin(pp / 0.16 * 3.1416) : pp > 2.1 && pp < 2.24 ? Math.sin((pp - 2.1) / 0.14 * 3.1416) : 0;   // pálpebras
    J.boneco.por(0, tipo, fase, J.pos.x, J.pos.y, J.pos.z, J.rumo, 1, ajustarPose);
    mostrarCorpo();
    var chao = Colisao.pisoEm(J.pos.x, J.pos.z, J.pos.y + 0.5);
    J.sombra.position.set(J.pos.x, chao + 0.05, J.pos.z);
    var s = limitar(1 - (J.pos.y - chao) * 0.12, 0.45, 1);
    J.sombra.scale.set(s, 1, s);
  }
  function mostrarCorpo() {
    J.boneco.some.value = J.some; J.boneco.mostrar(J.cam === 3 && J.some < 0.98);
    J.boneco.visivel = J.cam === 3 && !construindo() && !carregando() && J.some < 0.55 && !(gesto.k > 0.5 && GUARDA_A_ARMA[gesto.nome]);     // é o que as Armas leem: a arma some com o corpo já meio desfeito
  }

  // Soltou o manche: já se apruma enquanto freia, em vez de escorregar no meio do passo.
  function andando() { return J.anda >= (J.forca > 0.05 ? 0.3 : 0.8); }

  // ── as mãos fora da arma ─────────────────────────────────────────────────────────────────
  /** Gesto que toca uma vez, por `dura` segundos. `alto`: 0 no chão, 1 na cintura (na porta: 1 empurra, 0 puxa). */
  function gesticular(nome, dura, alto, item) { gesto.vez = nome; gesto.vezDura = dura; gesto.vezAlto = alto; gesto.vezItem = item || ''; }
  /** Escolhe o gesto pelo que está acontecendo (Saque, Inventario) e faz `k` entrar e sair. Só aparência: não trava nem solta nada. */
  function andarGesto(dt, vivo) {
    var quer = '', alto = gesto.alto, dura = 0, coisa = '', fazendo = typeof Saque !== 'undefined' ? Saque.fazendo : '', usando = typeof Inventario !== 'undefined' ? Inventario.usando : '';
    if (vivo && typeof Historia !== 'undefined' && Historia.cortando) { quer = 'cortar'; alto = limitar(Historia.corteEm ? Historia.corteEm.y - J.pos.y : 1.2, 0.5, 2); gesto.alto = alto; }
    else if (vivo && carregando()) { quer = 'carregar'; gesto.vez = ''; }   // [CARGA] o cilindro de gás
    else if (vivo && J.noChao && !guardaDaArma() && !(armaAgora.recarregando > 0)) {
      if (fazendo === 'movel') quer = 'vasculhar';
      else if (construindo() && Base.fazendo) { quer = 'vasculhar'; alto = 1; }   // [BASE] mãos na peça
      else if (fazendo === 'poco') { quer = 'beber-agua'; alto = 1; }
      else if (usando) { coisa = usando; quer = Coisas.gesto(usando, 'curar').nome; dura = Inventario.usandoDura; alto = 1; }
      else if (gesto.vez) { quer = gesto.vez; dura = gesto.vezDura; alto = gesto.vezAlto; coisa = gesto.vezItem; }
      else if (J.ofego > 0.75 && J.parado > 0.5 && J.abaixo < 0.3) quer = 'arfar';
    } else gesto.vez = '';
    if (quer !== 'vasculhar' && quer !== 'cortar' && gesto.nome !== 'vasculhar' && (quer !== 'pegar') && gesto.nome !== 'porta') gesto.vira = false;
    if (quer === gesto.nome && quer && coisa === gesto.item) {
      if (dura > 0 && DE_USAR[quer]) soarGesto(gesto.t / dura, (gesto.t + dt) / dura);
      gesto.t += dt; gesto.dura = dura; if (quer !== 'vasculhar') gesto.alto = alto;
      if (gesto.vez === quer && gesto.t > dura - 0.15) { gesto.vez = ''; }
      gesto.k = Math.min(1, gesto.k + dt / (quer === 'arfar' ? 0.45 : quer === 'vasculhar' || quer === 'porta' || quer === 'pegar' ? 0.2 : 0.3));
    } else if (gesto.k > 0) { gesto.t += dt; gesto.k = Math.max(0, gesto.k - dt / (vivo && DE_USAR[gesto.nome] && !guardaDaArma() ? 0.28 : 0.18)); if (gesto.vira && quer !== 'vasculhar' && gesto.k < 0.5) gesto.vira = false; }
    if (gesto.k <= 0 && (quer !== gesto.nome || coisa !== gesto.item)) { gesto.nome = quer; gesto.item = coisa; gesto.deUso = !!usando && coisa === usando; gesto.t = 0; gesto.dura = dura; if (quer !== 'vasculhar') gesto.alto = alto; }
    abrirMaos(dt);
    // de frente para o que está mexendo
    if (gesto.vira && J.cam === 3 && J.forca < 0.05 && vivo) virarPara(Math.atan2(gesto.x - J.pos.x, gesto.z - J.pos.z), suave(11, dt), 8 * dt);
  }
  // O que se come, bebe e usa tem a sua pauta (17-sons-de-uso.js): cada som na fração do gesto em que a mão faz aquilo.
  var AO_USAR = { tom: 1 };
  function soarGesto(antes, agora) {
    var L = SonsDeUso.tempo(gesto.item, gesto.nome), i;
    for (i = 0; i < L.length; i++) if (L[i][0] >= antes && L[i][0] < agora) { AO_USAR.tom = L[i][3]; Som.tocar(L[i][1], L[i][2], undefined, undefined, AO_USAR); }
  }
  /** O gesto de usar vai aparecer agora mesmo? Então é ele quem soa, e não o inventário. */
  function vaiMostrar() { return !!J.pronto && Jogo.estado === 'jogando' && J.noChao && !dono && !carregando() && !guardaDaArma() && !(armaAgora.recarregando > 0); }
  /** Os dedos do boneco, em 3ª pessoa: soltos sem nada na mão, em volta do que segura, abertos para pegar. */
  function abrirMaos(dt) {
    var M = J.boneco.mao, g = gesto.k > 0.4 ? gesto.nome : '', I = g ? Coisas.item(gesto.item) : null, a = temArmas(), nua = !a || armaAgora.id === 'maos', bate = a && Armas.batendo, e = a && Armas.duasMaos ? 0.12 : bate && nua ? 0 : 0.8, d = nua && !bate ? 0.8 : 0;
    if (g === 'pegar' || g === 'porta' || g === 'vasculhar' || g === 'carregar' || g === 'beber-agua') { e = 1.1; if (GUARDA_A_ARMA[g]) d = 1.1; }
    else if (g === 'cortar') e = 0.8;
    else if (I) { e = I.palma ? 1.1 : I.raio ? limitar((I.raio - 0.014) * 40, 0.1, 1) : 0.25; if (g === 'enfaixar') d = 0.7; else if (GUARDA_A_ARMA[g]) d = 0.1; }
    var k = suave(13, dt); M[0] = misturar(M[0], e, k); M[1] = misturar(M[1], d, k);
  }
  // Comeu ou bebeu com a mochila aberta (o mundo parado): o gesto vem quando ela fecha. O que levou tempo já teve o seu.
  Eventos.ouvir('item-usado', function (id, n, z, tipo) {
    if (gesto.deUso && gesto.k > 0 || gesto.nome === 'beber-agua' || tipo !== 'comer' && tipo !== 'beber' && tipo !== 'curar') return;
    var g = Coisas.gesto(id, tipo); gesticular(g.nome, g.dura, 1, id);
  });

  // ── a passada ────────────────────────────────────────────────────────────────────────────
  function cruzou(p, de, d) { var x = d > 0 ? p - de : de - p; x -= Math.floor(x); return x > 0 && x <= Math.abs(d); }
  /** Que chão é este, para o som do passo. */
  function chaoEm(x, y, z) {
    if (typeof Mundo.aguaEm === 'function' && Mundo.aguaEm(x, z) > y + 0.02) return 'agua';
    var e = typeof Estradas !== 'undefined' && typeof Estradas.tipoEm === 'function' && !(typeof Tunel !== 'undefined' && Tunel.encoberto(x, y, z)) ? Estradas.tipoEm(x, z) : '';
    if (e === 'rodovia' || e === 'rua') return 'asfalto';
    if (typeof Tunel !== 'undefined' && Tunel.coberto(x, y + 1, z)) return 'piso';
    if (typeof Construcoes !== 'undefined' && Construcoes.dentro && Construcoes.dentro(x, y + 1, z)) { var A = Construcoes.casaEm(x, y + 1, z); return A && A.piso === 'concreto' ? 'piso' : A && A.piso === 'terra' ? 'terra' : 'madeira'; }
    if (e === 'terra') return 'terra';
    var c = typeof Pedacos !== 'undefined' && Pedacos.chaoEm ? Pedacos.chaoEm(x, z, y, 0) : null;
    return c && (c.terra > 0.5 || c.rocha > 0.5) ? 'terra' : 'capim';
  }
  function pisou() {
    J.pisaEm = chaoEm(J.pos.x, J.pos.y, J.pos.z);
    if (typeof Som.passo === 'function' && (Som.passo.length || J.abaixo < 0.5)) Som.passo(J.pisaEm, J.agachado ? 0.4 : J.correndo ? 1.3 : 1, J.pos.x, J.pos.z);
    Eventos.emitir('barulho', J.pos.x, J.pos.z, J.correndo ? 14 : J.agachado || J.forca < 0.5 ? 2 : 6, 'passo');
    if (J.fundo > 0.05 || J.nivel > J.pos.y + 0.12) Agua.onda(J.pos.x, J.pos.z, J.correndo ? 1.5 : 1), Efeitos.soltar('agua', J.correndo ? 9 : 5, J.pos.x, J.nivel + 0.03, J.pos.z, J.vx * 0.25, 0.9, J.vz * 0.25, J.correndo ? 2.4 : 1.6, 0.9);
    passos++; if (aoPisar) aoPisar(J);
  }
  var passos = 0, aoPisar = null;
  /** Vira o corpo para `alvo` sem passar de `teto` radianos no quadro: meia-volta é um giro, não um estalo. */
  function virarPara(alvo, k, teto) { var d = Math.atan2(Math.sin(alvo - J.rumo), Math.cos(alvo - J.rumo)); J.rumo += limitar(d * k, -teto, teto); }
  /** Anda a passada: `dist` = metros que o corpo andou de verdade neste passo. */
  function andarPassada(dt, dist) {
    passada.manca = J.manca; passada.agua = J.fundo;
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
    passada.passo = ciclo = ciclo * (J.sentido < 0 ? 0.85 : 1) * (1 - 0.24 * Math.abs(Math.sin(J.giro))) * (1 - 0.2 * J.fundo) * (1 - 0.16 * J.manca);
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

  /** O botão Câmera: a mesma troca, mas a câmera vai de um lugar ao outro em 0,2 s, sem corte. O olhar não muda no caminho. */
  function trocarPessoa() {
    volta.de.copy(Palco.camera.position);
    definirCamera(J.cam === 1 ? 3 : 1);
    volta.k = 0; volta.dura = 0.2; volta.gira = false;
    if (J.cam === 3) J.some = 1;                            // sai de dentro da cabeça: o corpo se refaz no caminho
  }

  // ── [VEÍCULOS] outro módulo dirige o corpo e a câmera (64-veiculos.js). Todo o resto deste arquivo só pergunta
  // se há `dono`. dono = { modo, passo(dt), corpo(), camera(imediato, dt), definirCamera(cam), largar() }.
  var dono = null, volta = { k: 1, dura: 0.3, gira: true, de: new THREE.Vector3(), olha: new THREE.Quaternion() };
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
    aplicarTransformacao(); volta.k = 0; volta.dura = 0.3; volta.gira = true; apontarCamera(false, 0);
  }
  function voltarDaCamera(cam, dt) {
    volta.k = Math.min(1, volta.k + dt / volta.dura); var k = volta.k * volta.k * (3 - 2 * volta.k);
    _p.copy(cam.position); cam.position.lerpVectors(volta.de, _p, k); if (volta.gira) cam.quaternion.slerp(volta.olha, 1 - k);
  }
  /** Sombra de disco do corpo: some no veículo (que tem a dele); com lugar, vai para lá (caiu da moto). */
  function semSombra(x, y, z) { J.sombra.visible = x !== undefined; if (x !== undefined) { J.sombra.position.set(x, y + 0.05, z); J.sombra.scale.set(1, 1, 1); } }

  // ── [BASE] construir e subir na escada de mão (66-base.js) ────────────────────────────────
  // Construindo o corpo continua a pé, dono de si: só não atira, não pula, não agacha e não corre; a câmera se afasta.
  var CAM_OBRA = 4.5;
  function construindo() { return J.modo === 'construcao'; }
  function carregando() { return typeof Carga !== 'undefined' && Carga.nosBracos; }
  function obra(sim) {
    if (dono || construindo() === !!sim) return;
    J.modo = sim ? 'construcao' : 'ape'; J.agachado = false; rotular(''); interacaoRelogio = 0; alvoId = -1; ima.t = 0;
    Entrada.desligar('mirar'); Entrada.desligar('correr');
    Eventos.emitir('modo', 0, 0, 0, J.modo); J.pitch = limitarPitch(J.pitch);
  }
  // Uma subida é um caminho pronto: encosta na escada (ex, ez), sobe até `y` e pisa em (x, z).
  var escada = { t: 0, fase: 0, x: 0, y: 0, z: 0, ex: 0, ez: 0, passo: 0, som: 0 };
  function subir(ex, ez, x, y, z, rumo) {
    if (dono || escada.t > 0) return;
    escada.t = 0.001; escada.fase = 0; escada.ex = ex; escada.ez = ez; escada.x = x; escada.y = y; escada.z = z; escada.passo = 0; escada.som = 0; J.vx = J.vz = J.vy = 0; J.noChao = true; J.agachado = false;
    if (J.cam === 3) J.rumo = rumo;
  }
  function andarNaEscada(dt) {
    var e = escada, dx = (e.fase < 2 ? e.ex : e.x) - J.pos.x, dz = (e.fase < 2 ? e.ez : e.z) - J.pos.z, d = Math.sqrt(dx * dx + dz * dz), falta = e.y - J.pos.y, passo = 1.9 * dt;
    e.t += dt; mov.x = mov.y = 0; J.vx = J.vz = J.vy = 0; J.forca = 0;
    if (e.fase === 1) {                       // sobe (ou desce) pelos degraus
      J.pos.y += limitar(falta, -passo, passo); e.passo += passo; J.fase += passo / 0.7; J.fase -= Math.floor(J.fase);
      if (e.passo - e.som > 0.35) { e.som = e.passo; if (typeof Som.passo === 'function') Som.passo('madeira', 0.8, J.pos.x, J.pos.z); }
      if (Math.abs(falta) < 0.01) e.fase = 2;
    } else if (d > 0.03) { passo = Math.min(1, 2.6 * dt / d); J.pos.x += dx * passo; J.pos.z += dz * passo; }   // encosta na escada; no fim, pisa no andar
    else if (e.fase === 0) e.fase = 1; else e.t = 0;
    if (e.t > 6) { J.pos.set(e.x, e.y, e.z); e.t = 0; }
  }
  function bracosNaEscada(pose) {
    var s = Math.sin(J.fase * Math.PI * 2);
    pose.bracoE = -2.2 - 0.5 * s; pose.bracoD = -2.2 + 0.5 * s; pose.antebracoE = -0.5 + 0.3 * s; pose.antebracoD = -0.5 - 0.3 * s; pose.cabeca -= 0.25;
  }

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
    if (!construindo() && typeof Construcoes !== 'undefined' && typeof Construcoes.portaPerto === 'function') {
      var pressa = typeof Afogados !== 'undefined' && Afogados.perseguindo > 0 && Afogados.perto(J.pos.x, J.pos.z, 16) > 0; // com alguém no encalço, a porta vem antes de qualquer gaveta
      var porta = Construcoes.portaPerto(J.pos.x + fx * 0.6, J.pos.y + 1, J.pos.z + fz * 0.6, pressa ? 2 : 1.5);
      if (porta) { contatoPorta = porta; rotulo = (ROTULOS[IDIOMA] || ROTULOS['pt-BR'])[porta.aberta ? 1 : 0]; melhor = pressa ? 0.3 : 1.5; }
    }
    for (i = 0; i < interacoes.length; i++) {
      var c = null;
      try { c = interacoes[i](J.pos.x, J.pos.y, J.pos.z, fx, fz); } catch (e) { if (window.console && console.warn) console.warn('[interação]', e && e.message ? e.message : e); }
      if (!c || !c.rotulo || (construindo() && !c.obra) || (carregando() && !c.carga)) continue;   // [BASE] na obra só vale o que é dela (porta, escada)
      var d = Number.isFinite(c.dist) ? c.dist : 1;
      if (d <= melhor) { melhor = d; contato = c; contatoPorta = null; rotulo = c.rotulo; }
    }
    rotular(rotulo);
  }
  function interagir() {
    interacaoRelogio = 0; procurarInteracao(0);
    Entrada.desligar('mirar');
    if (contatoPorta) { // o barulho e o som são dela
      var abria = !contatoPorta.aberta; gesto.x = contatoPorta.x; gesto.z = contatoPorta.z;
      if (Construcoes.usarPorta(contatoPorta) !== false) { gesticular('porta', 0.6, abria ? 1 : 0); gesto.vira = true; }
    } else if (contato && typeof contato.usar === 'function') {
      var o = contato.alvo, q = contato.que;             // o Saque diz o quê e onde
      if (o && Number.isFinite(o.x)) {
        gesto.x = o.x; gesto.z = o.z;
        if (q === 'movel') { gesto.vira = true; gesto.alto = ALTURA_DO_MOVEL[o.tipo] === undefined ? 1 : ALTURA_DO_MOVEL[o.tipo]; }
        else if (q === 'poco') gesto.vira = true;
        else if (q === 'saco' || q === 'ponto' || q === 'caida') { gesticular('pegar', 0.75, 0); gesto.vira = true; }
      }
      contato.usar();
    }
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
      if (Entrada.apertou('camera')) { trocarPessoa(); Som.menu(); }
      if (Entrada.apertou('pular') && !carregando()) pular();
      if (Entrada.apertou('agachar') && !carregando()) { J.agachado = !J.agachado || J.correndo; if (J.agachado) Entrada.desligar('correr'); }
      if (Entrada.apertou('interagir')) interagir();
      procurarInteracao(dt);
    }
    andarCoice(dt);

    var podeCorrer = typeof Sobrevivencia === 'undefined' || Sobrevivencia.podeCorrer !== false;
    if (vivo && mirando && Entrada.apertou('mirar') && Entrada.acao('correr')) Entrada.desligar('correr'); // mirar sai da corrida
    J.correndo = vivo && podeCorrer && !construindo() && !carregando() && !(armas && Armas.disparando) && Entrada.acao('correr') && J.forca > 0.05;
    if (carregando()) J.agachado = false;
    if (J.correndo) { J.agachado = false; if (mirando) { Entrada.desligar('mirar'); mirando = false; } } // correr levanta e sai da mira
    J.abaixo = misturar(J.abaixo, J.agachado && vivo ? 1 : 0, suave(12, dt));
    if (J.abaixo < 0.002) J.abaixo = 0;
    corpo.altura = J.agachado ? 1.2 : 1.8;
    // água funda: até 40% mais lento, e o passo fica pesado
    J.nivel = typeof Mundo.aguaEm === 'function' ? Mundo.aguaEm(J.pos.x, J.pos.z) : -1e9;
    J.fundo = misturar(J.fundo, J.noChao ? limitar((J.nivel - J.pos.y - 0.25) / 0.55, 0, 1) : 0, suave(8, dt)); if (J.fundo < 0.002) J.fundo = 0;
    var vmax = J.correndo ? CORRER : mirando ? MIRANDO : J.agachado ? AGACHADO : ANDAR;
    if (!J.correndo && mov.y > 0) vmax *= 1 - 0.3 * mov.y;             // de costas ninguém anda depressa
    else if (!J.correndo) vmax *= 1 - 0.12 * Math.abs(mov.x);
    if (typeof Sobrevivencia !== 'undefined' && Sobrevivencia.passo < 1) vmax *= Sobrevivencia.passo;   // peso demais ou perna machucada
    if (typeof Afogados !== 'undefined' && Afogados.lentoJogador < 1) vmax *= Afogados.lentoJogador;   // enroscado no arame farpado
    if (carregando()) vmax = Math.min(vmax, 1.5);                      // 70 kg nos braços
    if (J.fundo > 0) vmax *= 1 - 0.4 * J.fundo;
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
    if (escada.t > 0 && vivo) andarNaEscada(dt); else {   // [BASE]
    Colisao.mover(corpo, J.vx * dt, J.vz * dt);
    if (typeof Afogados !== 'undefined' && Afogados.afastar && vivo && Afogados.afastar(corpo, dt)) Colisao.mover(corpo, 0, 0); // não atravessa quem está na frente
    J.pos.x = corpo.x; J.pos.z = corpo.z;
    if (Colisao.noFim() && vivo && !(agora() < J.avisouFim)) { J.avisouFim = agora() + 12000; if (Math.abs(J.pos.x) > 1006 || Math.abs(J.pos.z) > 1006) Hud.aviso(t('fimDoVale'), 4); }
    if (Colisao.bateuNoRio() && vivo && J.forca > 0.3 && !(agora() < J.avisouRio)) { J.avisouRio = agora() + 8000; Hud.aviso(t('correnteza'), 4); }
    }

    var chao = Colisao.pisoEm(J.pos.x, J.pos.z, J.pos.y + 0.5);
    var pousou = false, queda = 0;
    if (escada.t > 0) J.piso = J.pos.y; else if (J.noChao) {
      if (J.pos.y - chao > 0.6) J.noChao = false; else J.pos.y = Math.max(chao, J.pos.y - 6 * dt); // desce rampa sem "voar"; sobe sempre. [BASE] O degrau de 50 cm da fundação se desce em 80 ms: num quadro só, a Sobrevivencia lia uma queda de 5 m e quebrava a perna
    }
    J.voo = J.noChao ? 0 : J.voo + dt;
    if (!J.noChao) {
      J.vy += GRAVIDADE * dt;
      J.pos.y += J.vy * dt;
      if (J.pos.y <= chao) { queda = -J.vy; J.pos.y = chao; J.vy = 0; J.noChao = true; pousou = true; }
    }

    J.tempo += dt; J.pouso += dt; J.dor += dt; J.trocando += dt;
    if (pousou) { J.pouso = 0; J.baque = limitar((queda - 7) / 6, 0, 1); }   // 7 m/s é o pulo comum
    if (armas && Armas.estado) { var trocava = armaAgora.trocando; Armas.estado(armaAgora); if (armaAgora.trocando && !trocava) J.trocando = 0; }
    var ex = J.pos.x - corpo0.x, ez = J.pos.z - corpo0.z;
    if (vivo) andarPassada(dt, Math.sqrt(ex * ex + ez * ez)); else { J.anda = 0; J.amplo = misturar(J.amplo, 0, suave(10, dt)); }
    sentirCorpo(dt, vivo); andarGesto(dt, vivo);
    // a cabeça vira para onde a câmera olha, até onde o pescoço deixa
    var olha = J.yaw + Math.PI - J.rumo; olha -= Math.round(olha / (Math.PI * 2)) * Math.PI * 2;
    J.olhaY = misturar(J.olhaY, J.cam === 3 && Math.abs(olha) < 2.3 && gesto.k < 0.5 ? limitar(olha, -1.1, 1.1) * (J.correndo ? 0.6 : 1) : 0, suave(7, dt)); J.olhaX = misturar(J.olhaX, limitar(J.pitch - 0.12, -0.8, 0.8), suave(9, dt));
    // o que ele faz à toa entra devagar e sai depressa, nunca de um quadro para o outro
    J.livre = limitar(J.livre + (guardaDaArma() ? -dt : dt) / 0.18, 0, 1);
    J.vivo = limitar(J.vivo + (vivo && J.parado > 0.6 && J.noChao && J.abaixo < 0.5 && gesto.k === 0 && !guardaDaArma() ? dt / 0.8 : -dt / 0.25), 0, 1);
    J.boneco.andar(dt);
    J.respiro += dt * 0.3;
    if (J.respiro > 1) J.respiro -= 1;
    J.boneco.sombrear(0, J.pos.x, J.pos.z, dt, J.pos.y);
    aplicarTransformacao();
    if (pousou) { Som.pouso(); Eventos.emitir('barulho', J.pos.x, J.pos.z, 10, 'queda'); }
    apontarCamera(false, dt);
  }

  /** O peso do corpo em 3ª pessoa: curva, arranco, falta de ar e perna ruim, cada um chegando no seu tempo. */
  function sentirCorpo(dt, vivo) {
    var g = J.rumo - J.rumoAntes, vel = Math.sqrt(J.vx * J.vx + J.vz * J.vz), frente = J.vx * Math.sin(J.rumo) + J.vz * Math.cos(J.rumo), S = typeof Sobrevivencia !== 'undefined' ? Sobrevivencia : null, ar = S ? limitar((42 - S.folego) / 34, 0, 1) : 0;
    g -= Math.round(g / (Math.PI * 2)) * Math.PI * 2; J.rumoAntes = J.rumo;
    J.curva = misturar(J.curva, dt > 0 && J.noChao && J.cam === 3 ? limitar(g / dt * Math.min(vel, 6) * 0.02, -0.3, 0.3) : 0, suave(9, dt));
    J.acel = limitar(frente - J.velSolta, -4, 4); J.velSolta = misturar(J.velSolta, frente, suave(5.5, dt));
    J.ofego = misturar(J.ofego, vivo ? ar : 0, suave(ar > J.ofego ? 3 : 0.9, dt)); if (J.ofego < 0.01) J.ofego = 0;
    J.arT += dt * (4 + 4.5 * J.ofego); if (J.arT > 628) J.arT -= Math.PI * 200;
    J.frio = misturar(J.frio, vivo && (naChuva || (typeof Clima !== 'undefined' && Clima.exposto)) ? 1 : 0, suave(1.6, dt)); if (J.frio < 0.01) J.frio = 0;
    // arma longa: a esquerda no guarda-mão, menos quando recarrega ou troca
    J.segura = misturar(J.segura, vivo && !armaAgora.corpo && !CURTAS[armaAgora.id] && !(armaAgora.recarregando > 0) && J.trocando > 0.42 ? 1 : 0, suave(12, dt));
    J.manca = misturar(J.manca, vivo && S && S.manco ? 1 : 0, suave(4, dt)); if (J.manca < 0.01) J.manca = 0;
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
  /** Sobe a mira de vez (graus), sem voltar sozinha: o que a rajada faz com a mão. */
  function erguerMira(graus, lado) { J.pitch = Math.max((J.cam === 1 ? PITCH1 : PITCH3)[0], J.pitch - graus * GRAU); J.yaw -= lado * GRAU; }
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

  // ── o que há entre o pescoço e a câmera ──
  // Parede segura a câmera; coisa fina (tronco, poste, cerca de arame) só passa na frente: puxar por causa dela dá um
  // tranco de 3 m a cada árvore. `finoEm` = a que distância a fina ficou (0 = nenhuma).
  var finoEm = 0, folgaEm = { x: 0, y: 0, z: 0, dist: 0, tipo: '', id: 0 }, folgaLado = { x: 0, y: 0, z: 0, dist: 0, tipo: '', id: 0 };
  function estreita(x, y, z, dx, dy, dz) { // a mesma forma não está 45 cm para nenhum dos lados
    if (folgaEm.tipo === 'circulo' || folgaEm.tipo === 'arame') return true;
    if (folgaEm.tipo !== 'madeira' && folgaEm.tipo !== 'metal') return false;
    var id = folgaEm.id, t = folgaEm.dist, h = Math.sqrt(dx * dx + dz * dz) || 1, lx = -dz / h * 0.45, lz = dx / h * 0.45, i, vx, vy, vz, L;
    for (i = -1; i < 2; i += 2) {
      vx = dx * t + lx * i; vy = dy * t; vz = dz * t + lz * i; L = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1;
      if (Colisao.raio(x, y, z, vx / L, vy / L, vz / L, L + 0.35, folgaLado) && folgaLado.id === id) return false;
    }
    return true;
  }
  /** Metros livres até `D` na direção (dx, dy, dz), sem contar o que é fino. */
  function livreAte(x, y, z, dx, dy, dz, D) {
    var ja = 0, i; finoEm = 0;
    for (i = 0; i < 4; i++) {
      if (!Colisao.raio(x + dx * ja, y + dy * ja, z + dz * ja, dx, dy, dz, D - ja, folgaEm)) return D;
      if (!estreita(x + dx * ja, y + dy * ja, z + dz * ja, dx, dy, dz)) return ja + folgaEm.dist;
      if (!finoEm) finoEm = ja + folgaEm.dist;
      ja += folgaEm.dist + 0.02;
      if (ja >= D) return D;
    }
    return D;
  }
  // Deixa em `_p` a direção do pescoço à câmera e em `comprimento` o tamanho; devolve quanto dele está livre.
  var comprimento = 1, RECUO = 0.16;
  function folgaDaCamera(rx, rz, ox, oy, oz, D, lado) {
    _p.set(rx * lado - ox * D, -oy * D, rz * lado - oz * D);
    comprimento = _p.length() || 1; _p.multiplyScalar(1 / comprimento);
    return limitar(livreAte(alvo.x, alvo.y, alvo.z, _p.x, _p.y, _p.z, comprimento + RECUO) - RECUO, 0.15, comprimento);
  }
  /** O mesmo com os quatro cantos do que a lente enxerga de perto: parede de raspão não aparece por dentro. */
  function folgaDosCantos(rx, rz, livre) {
    var i, h, v, fino = finoEm;
    for (i = 0; i < 4 && livre > 0.16; i++) {
      h = i & 1 ? 0.17 : -0.17; v = i & 2 ? 0.1 : -0.1;
      livre = Math.min(livre, Math.max(0.15, livreAte(alvo.x + rx * h, alvo.y + v, alvo.z + rz * h, _p.x, _p.y, _p.z, livre + RECUO) - RECUO));
    }
    finoEm = fino;
    return livre;
  }
  /** A que velocidade a câmera gira e o corpo anda de verdade (encostado na parede não anda). */
  function medirPasso(yaw, imediato, dt) {
    if (dt > 0) {
      var g = yaw - J.yawAntes; J.vaiYaw = misturar(J.vaiYaw, Math.abs(g) > 1 ? 0 : g / dt, 0.5);
      passoX = (J.pos.x - J.xAntes) / dt; passoZ = (J.pos.z - J.zAntes) / dt;
    }
    if (imediato || passoX * passoX + passoZ * passoZ > 100) { J.vaiYaw = 0; passoX = passoZ = 0; }   // apareceu em outro lugar
    J.yawAntes = yaw; J.xAntes = J.pos.x; J.zAntes = J.pos.z;
  }
  /** Quanto fica livre daqui a 0,14 s, com o giro e o passo de agora: a câmera chega encolhida à quina, em vez de saltar nela. */
  var ANTES = 0.14, passoX = 0, passoZ = 0;
  function folgaAdiante(rx, rz) {
    var g = limitar(J.vaiYaw * ANTES, -0.7, 0.7), mx = passoX * ANTES, mz = passoZ * ANTES;
    if (Math.abs(g) < 0.03 && mx * mx + mz * mz < 0.01) return 1;
    var c = Math.cos(g), s = Math.sin(g), dx = _p.x * c + _p.z * s, dz = _p.z * c - _p.x * s, fino = finoEm;
    var livre = Math.min(livreAte(alvo.x + mx + rx * 0.17, alvo.y, alvo.z + mz + rz * 0.17, dx, _p.y, dz, comprimento + RECUO), livreAte(alvo.x + mx - rx * 0.17, alvo.y, alvo.z + mz - rz * 0.17, dx, _p.y, dz, comprimento + RECUO)) - RECUO;
    finoEm = fino;
    return limitar(livre / comprimento, 0.15 / comprimento, 1);
  }
  // A câmera fica no ombro direito. Onde não cabe, passa para o esquerdo ou chega para perto da nuca (porta, corredor),
  // o que der mais folga agora E onde o corpo vai estar daqui a 0,45 s: ela já entra na porta encolhida de lado.
  var NUCA = 0.42, LUGARES = [1, NUCA, -1], NOTA = [0.15, 0, 0.05];
  /** O menor espaço no lugar `lado` do ombro, agora e no caminho dos próximos 0,45 s. */
  function folgaNoLugar(rx, rz, ox, oy, oz, D, lado) {
    var x = alvo.x, z = alvo.z, f, i; lado += lado < 0 ? -0.17 : 0.17;
    f = folgaDaCamera(rx, rz, ox, oy, oz, D, lado);
    if (passoX * passoX + passoZ * passoZ > 0.2) for (i = 1; i < 4; i++) {
      alvo.x = x + passoX * 0.15 * i; alvo.z = z + passoZ * 0.15 * i; f = Math.min(f, folgaDaCamera(rx, rz, ox, oy, oz, D, lado));
    }
    alvo.x = x; alvo.z = z;
    return f;
  }
  function escolherOmbro(rx, rz, ox, oy, oz, D, lado, mirando, imediato, dt) {
    J.ombroEspera -= dt;
    if (imediato || J.ombroEspera <= 0 || (mirando && J.ombroQuer === NUCA)) {
      var aqui = folgaNoLugar(rx, rz, ox, oy, oz, D, lado * J.ombroQuer), bom = comprimento * 0.95, i, f, melhor = -1, qual = J.ombroQuer;
      J.ombroEspera = 0.1;
      if (J.ombroQuer !== 1 || aqui < bom) {
        for (i = 0; i < 3; i++) {
          if (mirando && LUGARES[i] === NUCA) continue;     // de mira aberta a nuca taparia o alvo
          f = LUGARES[i] === J.ombroQuer ? aqui : folgaNoLugar(rx, rz, ox, oy, oz, D, lado * LUGARES[i]);
          if (i === 0 && !mirando && J.ombroQuer !== 1 && f < bom && f < aqui - 0.05) continue;   // ao direito só volta quando couber de verdade
          f = Math.min(bom, f) + NOTA[i] + (LUGARES[i] === J.ombroQuer ? 0.15 : 0);
          if (f > melhor) { melhor = f; qual = LUGARES[i]; }
        }
        if (qual !== J.ombroQuer) { J.ombroQuer = qual; J.ombroEspera = qual === 1 ? 0.25 : 0.4; }   // não fica pulando
      }
    }
    var passo = imediato ? 2 : dt / 0.13;                   // de +1 a -1 em 0,26 s
    J.ombro = J.ombro < J.ombroQuer ? Math.min(J.ombroQuer, J.ombro + passo) : Math.max(J.ombroQuer, J.ombro - passo);
  }

  // Para onde se olha: (-sen yaw · cos pitch, -sen pitch, -cos yaw · cos pitch). Pitch positivo = para baixo.
  function apontarCamera(imediato, dt) {
    if (dono) { dono.camera(imediato, dt); return; }   // [VEÍCULOS]
    var pitch = J.pitch - J.coice + J.susto * J.susto * 0.035, yaw = J.yaw - J.coiceLado, cp = Math.cos(pitch), sp = Math.sin(pitch);
    var ox = -Math.sin(yaw) * cp, oy = -sp, oz = -Math.cos(yaw) * cp;
    var rx = Math.cos(yaw), rz = -Math.sin(yaw);
    var cam = Palco.camera, armas = temArmas();
    var m = armas ? Armas.mira : 0; m = m * m * (3 - 2 * m);  // 0..1: quanto já fechou na mira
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
      // a porta não dá um salto de 1,2 m: a distância de dentro e a de fora se trocam andando
      var longe = construindo() ? CAM_OBRA : dentro ? CAM.distDentro : CAM.dist;
      J.quer = imediato ? longe : misturar(J.quer, longe, suave(5, dt));
      var querD = misturar(J.quer, CAM.distMira, m), lado = misturar(CAM.lado, CAM.ladoMira, m), mk = 0;
      // de perto, com arma de mão: a câmera chega, sai mais para o lado e sobe, para se ver quem apanha
      var briga = !dentro && temArmas() && Armas.deMao && typeof Afogados !== 'undefined' && Afogados.perseguindo > 0 && Afogados.perto(J.pos.x, J.pos.z, 3.4) > 0 ? 1 : 0;
      J.briga = imediato ? 0 : misturar(J.briga || 0, briga, suave(4, dt)); if (J.briga < 0.002) J.briga = 0;
      querD = misturar(querD, Math.min(querD, 2.7), J.briga); lado = misturar(lado, 1.15, J.briga);
      if (J.morteT > 0) { // afasta e sobe, para se ver a queda inteira
        mk = limitar(J.morteT / MORTE.tempo, 0, 1); mk = 1 - (1 - mk) * (1 - mk) * (1 - mk);
        querD = misturar(querD, dentro ? 2.6 : MORTE.dist, mk); lado *= 1 - mk;
        if (pitch < MORTE.pitch) { pitch = misturar(pitch, MORTE.pitch, mk); cp = Math.cos(pitch); sp = Math.sin(pitch); ox = -Math.sin(yaw) * cp; oy = -sp; oz = -Math.cos(yaw) * cp; }
      }
      alvo.set(J.pos.x, J.piso + CAM.alto + 0.22 * J.briga - baixou * 0.8, J.pos.z);
      if (mk) alvo.set(alvo.x + Math.sin(J.quedaRumo) * 0.55 * mk, misturar(alvo.y, J.piso + 0.5, mk), alvo.z + Math.cos(J.quedaRumo) * 0.55 * mk);   // no meio da tela, o corpo caído
      medirPasso(yaw, imediato, dt);
      escolherOmbro(rx, rz, ox, oy, oz, querD, lado, m > 0.05, imediato, dt);
      var livre = folgaDosCantos(rx, rz, folgaDaCamera(rx, rz, ox, oy, oz, querD, lado * J.ombro)), L = comprimento, fr = livre / L, mole = fr;
      if (dt > 0) mole = Math.min(fr, folgaAdiante(rx, rz));
      if (mole < fr && J.ombroQuer === 1 && J.ombroEspera <= 0.1) J.ombroEspera = 0;   // vem parede: escolhe o ombro já
      // a coisa fina que ficou na frente (0,35 s parado, o dobro andando) também puxa, mas devagar; colada na câmera, já
      J.fino = finoEm > 0 && finoEm < livre ? J.fino + (passoX * passoX + passoZ * passoZ > 1 ? dt * 0.5 : dt) : 0;
      if (J.fino > 0.35 || (J.fino > 0 && finoEm + 0.9 > L)) mole = Math.min(mole, Math.max(0.15, finoEm - 0.2) / L);
      if (imediato) J.dist = fr;
      else { J.dist = misturar(J.dist, mole, suave(mole < J.dist ? 14 : 9, dt)); if (J.dist > fr) J.dist = fr; }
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
    fecharCampo(cam, 1, dt, imediato, armas ? misturar(1, Armas.fovMira / 60, m) : 1);
    cam.updateMatrixWorld();
    if (armas && Armas.arrumar) Armas.arrumar(cam, J.boneco);
  }
  // O Palco decide o campo de visão ao medir a tela; aqui só se multiplica em cima dele. `vezes` (veículo) e a corrida
  // chegam aos poucos; `fecha` é a mira, que já vem no tempo dela (0,15 s) e não pode atrasar de novo.
  function fecharCampo(cam, vezes, dt, imediato, fecha) {
    if (cam.fov !== J.fovPosto) J.fovBase = cam.fov;      // alguém de fora mudou: é a base nova
    var quer = vezes + (J.correndo && Math.abs(J.vx) + Math.abs(J.vz) > 4 ? 4 / J.fovBase : 0);
    J.campo = imediato || Math.abs(quer - J.campo) < 0.0004 ? quer : misturar(J.campo, quer, suave(18, dt));
    var f = J.fovBase * J.campo * (fecha === undefined ? 1 : fecha);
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
    window.__PULSY_TEST__.jogador = diagnostico; diagnostico.interagir = interagir;
    /** De pé em (x, y, z), se couber: põe, dá um passo e diz se nada o empurrou. */
    diagnostico.porEm = function (x, y, z, rumo) { posicionar(x, z, rumo, y); if (Math.abs(J.pos.y - y) > 0.45 || !Colisao.livre(x, z, 0.3, J.pos.y)) return false; J.yaw = rumo; interacaoRelogio = 0; return true; };
    window.__PULSY_TEST__.mira = function () {
      var o = new THREE.Vector3(), d = new THREE.Vector3(), c = Palco.camera;
      mira(o, d);
      return { o: [o.x, o.y, o.z], d: [d.x, d.y, d.z], camera: [c.position.x, c.position.y, c.position.z], fov: c.fov, coice: J.coice / GRAU, vel: Math.sqrt(J.vx * J.vx + J.vz * J.vz), alvo: alvoId, contexto: J.rotulo };
    };
    /** A passada de agora, para testar-animacao.mjs; `ouvir(fn)` é chamado a cada pé que pousa. */
    window.__PULSY_TEST__.passada = function () { return { fase: J.fase, sentido: J.sentido, giro: J.giro, passo: passada.passo, corrida: passada.corrida, passos: passos, some: J.some, ombro: J.ombro, ombroQuer: J.ombroQuer, morteT: J.morteT, curva: J.curva, ofego: J.ofego, manca: J.manca, fundo: J.fundo, baque: J.baque, gesto: gesto.nome, gestoK: gesto.k, gestoAlto: gesto.alto }; };
    window.__PULSY_TEST__.gesticular = gesticular;
    /** Onde está a mão esquerda no espaço da arma: x e y perto de zero = segurando o cano; z = a que distância do cabo. */
    window.__PULSY_TEST__.maoNaArma = function () {
      var M = [], g = new THREE.Matrix4(), v = new THREE.Vector3(0, -0.33, 0), i; for (i = 0; i < 10; i++) M.push(new THREE.Matrix4());
      Malhas.boneco(J.boneco.pose, 0, 0, 0, 0, 1, M); Malhas.armaNaMao(J.boneco.pose, M, g, armaAgora.id); v.applyMatrix4(M[6]).applyMatrix4(g.invert()); return [v.x, v.y, v.z];
    };
    /** A câmera e o corpo deste quadro, para testar-jogabilidade.mjs: lugar, para onde olha, campo, quanto o raio encurtou. */
    window.__PULSY_TEST__.camera = function () {
      var c = Palco.camera, d = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion);
      return { p: [c.position.x, c.position.y, c.position.z], d: [d.x, d.y, d.z], q: [c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w], fov: c.fov, aspecto: c.aspect, perto: c.near, corpo: [J.pos.x, J.pos.y, J.pos.z], piso: J.piso, yaw: J.yaw, pitch: J.pitch,
        rumo: J.rumo, vx: J.vx, vz: J.vz, cam: J.cam, dist: J.dist, some: J.some, noChao: J.noChao, correndo: J.correndo, agachado: J.agachado, forca: J.forca, ombro: J.ombro, coice: J.coice };
    };
    window.__PULSY_TEST__.naChuva = function (v) { naChuva = !!v; };
    window.__PULSY_TEST__.cairDe = function (h) { posicionar(J.pos.x, J.pos.z, J.rumo, J.pos.y + h); };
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
    // [BASE]
    obra: obra, subir: subir, get subindo() { return escada.t > 0; },
    // [VEÍCULOS]
    entregar: entregar, receber: receber, semSombra: semSombra, fecharCampo: fecharCampo,
    livreAte: livreAte, levar: function (vx, vz) { J.vx = vx; J.vz = vz; }, olhou: function (yaw, pitch) { J.yaw = yaw; J.pitch = pitch; },
    posicionar: posicionar, teleportar: teleportar, mira: mira, cameraVitrine: cameraVitrine, definirCamera: definirCamera,
    redesenhar: function () { if (J.pronto) { aplicarTransformacao(); apontarCamera(true, 0); } },
    olharPara: function (yaw, pitch) { if (dono) return; J.yaw = yaw; J.pitch = limitarPitch(pitch); if (J.cam === 1) J.rumo = J.yaw + Math.PI; if (J.pronto) { aplicarTransformacao(); apontarCamera(true, 0); } },
    tranco: tranco, erguerMira: erguerMira, encaixar: encaixar, encarar: encarar, registrarInteracao: registrarInteracao, raioDaCamera: raioDaCamera,
    /** 'desligado' | 'leve' (padrão) | 'forte' | 'auto' (forte na cabine, leve na tela cheia). */
    ajudaDeMira: function (nome) { ajuda = AJUDAS[nome] || nome === 'auto' ? nome : 'leve'; return ajuda; },
    get boneco() { return J.boneco; }, get sombra() { return J.sombra; },
    get pos() { return J.pos; }, get rumo() { return J.rumo; }, get modo() { return J.modo; },
    /** Quanto o corpo já se desfez por a câmera estar colada nele (0..1). */
    get sumido() { return J.some; }, get forca() { return J.forca; },
    /** No veículo é sempre 3: quem desenha arma na mão em 1ª pessoa (56-armas) fica quieto. A de lá é `Veiculos.camera`. */
    /** O que as mãos estão fazendo fora da arma: { nome, k (0..1, entra e sai), t, dura, alto, item }. */
    get gesto() { return gesto; }, get pisaEm() { return J.pisaEm || ''; }, vaiMostrar: vaiMostrar,
    get cam() { return dono || construindo() ? 3 : J.cam; }, get yaw() { return J.yaw; }, get pitch() { return J.pitch; },
    get vx() { return J.vx; }, get vz() { return J.vz; }, get noChao() { return J.noChao; }, 
    /** Fase da passada em radianos: 0 e π são os instantes em que um pé pousa (o ponto mais baixo do balanço). */
    get passada() { return (J.fase - J.desloc) * Math.PI * 2; },
    get agachado() { return J.agachado; }, get correndo() { return J.correndo; },
    get contexto() { return J.rotulo; }, get alvo() { return alvoId; },
  };
})();
