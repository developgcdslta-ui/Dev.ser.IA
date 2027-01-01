// Afogados: os inimigos. Reserva fixa de 40 num lote de `Bonecos`, dados em vetores tipados paralelos e
// nada alocado por quadro. Veem, ouvem, chamam os vizinhos, preparam o golpe à vista, sentem tiro e pancada,
// caem para onde foram empurrados e afundam numa poça de água (nunca há sangue).
// Contra as peças do jogador (66-base): quem é barrado procura uma passagem a poucos metros e, sem ela, bate na peça.
// Tipos em ativos/dados/afogados.json; estados e números: plano/30-sistemas.md §2 e §4. Não entram no save.
var Afogados = (function () {
  var MAX = 40;
  var IDS = ['andarilho', 'corredor', 'inchado', 'sirene', 'blindado'], CHANCES = [10, 3, 2, 1, 1.5];
  // Alvo de ativos em volta do jogador, pelo número da zona (ordem de `Mundo.zona`):
  // 0 ermo, 1 rodovia, 2 vila, 3 cidade, 4 distrito industrial, 5 quarentena, 6 serra.
  var DENSIDADE = [5, 5, 8, 12, 7, 10, 6];
  // de noite e na chuva saem mais (a proporção é a da tabela 4.0 do mapa); chuva de noite: a da chuva ×1,2
  var DENSIDADE_NOITE = [8, 8, 16, 19, 10, 15, 8], DENSIDADE_CHUVA = [9, 9, 23, 25, 12, 17, 10];
  // tons para o boneco sem roupas por parte (o antigo); com `Malhas.aparencias` cada um tem a sua roupa
  var CORES = [0x9fb89a, 0x8fa88f, 0xaab7a0, 0x86a08c, 0xb3b9a4, 0x98ad9e, 0x7f9a86, 0xa5b094];
  var LIVRE = 0, PARADO = 1, VAGANDO = 2, INVESTIGANDO = 3, PERSEGUINDO = 4, ATACANDO = 5, CAIDO = 6;
  var NOMES = ['livre', 'parado', 'vagando', 'investigando', 'perseguindo', 'atacando', 'caido'];
  var COS_VISAO = Math.cos(55 * Math.PI / 180);   // cone de 110 graus
  var PREPARO = 0.4, ARMA_EM = 0.29, GOLPE_VISTO = 0.85;           // ataque: levanta os braços, desce, volta
  var PROCURA = 10, PERDE = 8, SOME = 13, AFUNDA = 9, DEITADO = 2, LEVANTA = 1.4, TOMBA = 0.52;
  var PERTO_MIN = 30, SURGE_DE = 45, SURGE_ATE = 90, LONGE = 130, RAIO = 0.35, DOIS_PI = Math.PI * 2;
  var VISTAS_POR_QUADRO = 6, REAGEM_JUNTOS = 8, CHAMA = 14;
  var GOLPE_SOBE = 0.06, GOLPE_VOLTA = [0.31, 0.35, 0.4], TRONCO = 0, CABECA = 1, PERNAS = 2, MANCA_POR = 1.5;  // a reação de cada parte: sobe e volta (s)
  var GEME_ATE = 16, PASSO_ATE = 12, BATE_EM = 0.34, OPCOES = { atras: false, tom: 1, atraso: 0, corte: undefined };   // BATE_EM: quando o corpo toca o chão dentro do som 'afogado-queda'

  function F() { return new Float32Array(MAX); }
  var X = F(), Z = F(), RUMO = F(), VIDA = F(), FASE = F(), TEMPO = F();
  var EST = new Uint8Array(MAX), TIPO = new Uint8Array(MAX), HORDA = new Uint8Array(MAX), VE = new Uint8Array(MAX), CAPA = new Uint8Array(MAX), MODO = new Uint8Array(MAX);
  var AX = F(), AZ = F();                         // alvo (ponto de vagar, barulho, última posição vista)
  var AUX = F();                                  // espera do parado, hora da chegada, golpe dado
  var EX = F(), EZ = F();                         // empurrão que sobra de um golpe
  var PISO = F(), JEITO = F(), TAM = F();         // y do chão, variação de velocidade e tamanho de cada um
  var VISTO = F();                                // há quanto tempo a linha de visão foi testada
  var ATRASO = F(), PX = F(), PZ = F();           // ouviu agora, reage daqui a pouco
  var DOR = F(), DORF = F(), DORL = F(), DORS = F(), DORP = new Uint8Array(MAX), MANCO = F(), TONTO = F(), IMUNE = F();      // tranco do golpe: tempo, frente/trás, lado, parado, folga
  var CORRIDA = F(), GRITO = F(), PRESO = F(), DESVIO = F(), DESVIOT = F();
  var TOMBO = new Uint8Array(MAX);                // 1 = de bruços
  var VIRA = F(), LADEIRA = F(), QUIETO = F(), DIST = F();   // caindo: para onde o corpo gira e a inclinação do chão; parado há quanto; distância do jogador
  // o peso do corpo: o que chega depois (rumo de antes, velocidade de antes), para onde olha e o que o desequilibra
  var RANTES = F(), ATRASADO = F(), VSOLTA = F(), ACEL = F(), OLHA = F(), HESITA = F(), COMPENSA = F(), TROPECO = F(), ESBARRA = F(), RASPA = F();
  var ALTO = F(), CAINDO = F(), BAQUE = F(), FUNDO = F();   // altura acima do piso (degrau), velocidade da queda, dobra ao pousar, quanto está dentro d'água (0..1)
  var HESITA_DE = 9, TROPECA = 0.7, PULSO = [0.24, 0.1, 0.3, 0, 0.36], PULSO_EM = [0.62, 0.5, 0.58, 0, 0.56];   // passada que anda aos trancos: quanto e em que fase
  var MODOS = [{ jeito: 0, estica: 0, varia: 0 }, { jeito: 1, estica: 0, varia: 0 }, { jeito: 2, estica: 0, varia: 0 }, { jeito: 3, estica: 0, varia: 0 }, { jeito: 4, estica: 0, varia: 0 }];   // o que Malhas.pose lê
  var dtDe = -1, kAtraso = 0, kVel = 0, kOlha = 0;
  var corpo = { x: 0, y: 0, z: 0, raio: RAIO, altura: 1.8 };
  var lote = null, nAtivos = 0, quadro = 0, relogio = 0, ambienteLigado = true, sorte = Sorte.de(62, 0, 0), partidas = 0, TEMPOVIDA = 0, aoPisar = null;
  var cacando = 0;                                // quantos perseguem ou atacam (a música sobe com isso)
  var vistas = 0, gemido = 3, alertaDito = 0, passoDito = 0, roupas = null, vigia = false;
  var TIPOS = {};                                 // id → dados (Dados.afogado), refeito quando a tabela chega
  var POSES = null;
  var POCAS = 6, PCX = new Float32Array(POCAS), PCZ = new Float32Array(POCAS), PCT = new Float32Array(POCAS), PCR = new Float32Array(POCAS), PCD = new Float32Array(POCAS), pocaRelogio = 0, proxPoca = 0;
  var bateu = { x: 0, y: 0, z: 0, dist: 0, tipo: '', id: 0 };
  // contra as peças do jogador: a peça em que bate e onde, o caminho pela passagem achada, há quanto tempo não o vê
  var PECA = new Array(MAX), BX = F(), BZ = F(), GOLPES = new Uint8Array(MAX), MEMO = new Uint8Array(MAX), VX = F(), VZ = F(), VX2 = F(), VZ2 = F(), VT = F(), SEMVAO = F(), SOFRENTE = F(), CEGO = F();
  var PUXX = F(), PUXZ = F(), TREPA = F(), ARAME = F(), LENTO = F(), PISOU = new Int32Array(MAX), CLARO = new Uint8Array(MAX), BANDO = new Uint8Array(MAX), EMBORA = new Uint8Array(MAX), DISTRAI = F();   // DISTRAI: segundos em que só a isca interessa
  for (var ip = 0; ip < MAX; ip++) PECA[ip] = null;

  function som(nome, v, x, z, op) { if (typeof Som !== 'undefined' && typeof Som.tocar === 'function') return Som.tocar(nome, v, x, z, op); return false; }
  // Som de um deles: tom do corpo dele e abafado se há parede no meio. A linha de visão recente serve; sem ela, um
  // raio na hora, dentro do mesmo teto por quadro (nos calmos VE é 0 por falta de teste, não por parede).
  var VOZ_DELE = { inchado: { 'afogado-gemido': 'inchado-gemido' }, corredor: { 'afogado-gemido': 'corredor-arfa' }, sirene: { 'afogado-gemido': 'sirene-canta' } };
  function voz(nome, v, i, atraso) {
    var T = IDS[TIPO[i]];
    var V = VOZ_DELE[T]; if (V && V[nome]) { nome = V[nome]; T = ''; }
    OPCOES.tom = T === 'inchado' ? 0.8 : T === 'corredor' ? 1.15 : 1; OPCOES.atraso = atraso || 0; OPCOES.corte = T === 'blindado' && nome !== 'afogado-passo' ? 1500 : undefined;   // capacete fechado
    OPCOES.atras = (nome !== 'afogado-passo' || VISTO[i] < 0.6) && tapado(i);
    return som(nome, v, X[i], Z[i], OPCOES);
  }
  function tapado(i) {
    if (VISTO[i] >= 0.6 && typeof Jogador !== 'undefined') {
      if (vistas >= VISTAS_POR_QUADRO) return false;
      var dx = Jogador.pos.x - X[i], dz = Jogador.pos.z - Z[i];
      VISTO[i] = 9; enxerga(i, dx, dz, Math.sqrt(dx * dx + dz * dz));
    }
    return VE[i] === 0;
  }
  function lerTipos() { for (var t = 0; t < IDS.length; t++) { var d = Dados.afogado(IDS[t]); if (d) TIPOS[IDS[t]] = d; } }
  lerTipos();
  Eventos.ouvir('dados-prontos', lerTipos);
  function dados(i) { return TIPOS[IDS[TIPO[i]]] || TIPOS.andarilho; }
  function dificuldade(nome) { var d = typeof Sobrevivencia !== 'undefined' ? Sobrevivencia.dificuldade : null; return d && Number.isFinite(d[nome]) ? d[nome] : 1; }
  // O tempo lá fora, lido uma vez por passo (plano 30, §4.4). `chove` sobe junto com a chuva: ninguém fica surdo de um quadro para o outro.
  var tempo = { noite: false, chove: 0, visao: 1, ouve: 1, corre: 1 }, climaFalso = null;
  function lerClima() {
    var C = climaFalso || (typeof Clima !== 'undefined' ? Clima : null), k = C && Number.isFinite(C.chuva) ? limitar(C.chuva / 0.6, 0, 1) : 0, tempestade = !!C && C.estado === 'tempestade';
    tempo.noite = !!C && C.noite === true; tempo.chove = k;
    tempo.visao = (1 - (tempestade ? 0.5 : 0.4) * k) * (tempo.noite && C.lanterna > 0.5 ? 1.5 : 1);   // lanterna acesa no escuro se vê de longe
    tempo.ouve = 1 - (tempestade ? 0.5 : 0.3) * k;
    tempo.corre = tempo.noite ? 1.15 + 0.1 * k : 1 + 0.1 * k;
  }
  function densidadeEm(x, z) {
    var n = Mundo.zona(x, z), d = (tempo.noite ? DENSIDADE_NOITE : DENSIDADE)[n] || 0, c = (DENSIDADE_CHUVA[n] || 0) * (tempo.noite ? 1.2 : 1);
    return Math.min(MAX, Math.round(misturar(d, Math.max(d, c), tempo.chove) * dificuldade('densidade') * (typeof Historia !== 'undefined' ? Historia.densidade(x, z) : 1)));
  }
  function morto() { return typeof Sobrevivencia !== 'undefined' && !!Sobrevivencia.morto; }

  function garantir() {
    if (lote) return true;
    if (typeof Palco === 'undefined' || !Palco.cena) return false;
    lote = Bonecos.criar(MAX, Palco.cena, 'afogado');
    roupas = typeof Malhas.aparencias === 'function' ? IDS.map(function (id) { return Malhas.aparencias('afogado', id); }) : null;
    // a pose própria de cada momento, ou a mais parecida que Malhas souber
    var p = Bonecos.temPose;
    POSES = {
      parados: p('parado-afogado-2') ? ['parado-afogado', 'parado-afogado-2', 'parado-afogado-3'] : ['parado-afogado'], andar: 'arrastando', cacar: 'perseguindo', mancar: 'mancando', correr: 'correndo',
      golpe: 'atacando', agarrar: 'agarrando', costas: 'caido', brucos: 'caindo', sobeCostas: 'levantando', sobeBrucos: 'levantando-brucos', proprias: true,
    };
    lote.mostrar(false);
    // Quem aparece é decidido na hora de desenhar, com a câmera daquele quadro (pausa, vitrine e fotos inclusive).
    if (vigia) return true;
    vigia = true;
    var antes = Palco.cena.onBeforeRender;
    Palco.cena.onBeforeRender = function (r, cena, camera, alvo) {
      if (typeof antes === 'function') antes.call(cena, r, cena, camera, alvo);
      if (lote && lote.visivel && camera && camera.isPerspectiveCamera) lote.compor(camera);
    };
    return true;
  }

  function liberar(i) {
    if (EST[i] === LIVRE) return;
    EST[i] = LIVRE; HORDA[i] = 0; BANDO[i] = 0; DISTRAI[i] = 0; PECA[i] = null; nAtivos--;
    if (lote) lote.esconder(i);
  }
  function limpar() {
    for (var i = 0; i < MAX; i++) { if (EST[i] !== LIVRE && lote) lote.esconder(i); EST[i] = LIVRE; HORDA[i] = 0; BANDO[i] = 0; PECA[i] = null; ATRASO[i] = 0; }
    for (i = 0; i < POCAS; i++) PCT[i] = 0;
    nAtivos = 0; cacando = 0; ambienteAte = MAX;
    if (lote) lote.mostrar(false);
  }

  function mudar(i, estado) { EST[i] = estado; TEMPO[i] = 0; AUX[i] = 0; }
  function calmo(e) { return e === PARADO || e === VAGANDO || e === INVESTIGANDO; }

  /** Cor de cada um: a roupa sorteada (ou o tom antigo), vezes a cor do tipo, vezes `luz`. */
  var _cor = new THREE.Color(), _tom = new THREE.Color();
  function pintar(i, luz) {
    var T = dados(i);
    if (roupas) { if (TIPO[i] === 0) _cor.setScalar(1); else _cor.set(T.cor || '#ffffff').lerp(_tom.setScalar(1), 0.7); }   // a roupa já é a do tipo: a cor dele só tinge
    else if (TIPO[i] === 0) _cor.set(CORES[MODO[i] % CORES.length]); else _cor.set(T.cor || '#9fb09a');
    _cor.multiplyScalar(luz * (0.86 + (MODO[i] % 7) * 0.035));
    lote.tingir(i, _cor, roupas ? roupas[TIPO[i]][MODO[i] % roupas[TIPO[i]].length] : null);
    if (lote.vestir && Malhas.pecasDoAfogado) lote.vestir(i, Malhas.pecasDoAfogado(IDS[TIPO[i]], MODO[i]));
  }

  /** Põe um Afogado em (x, z). Devolve o id (0..39) ou -1 se o teto de 40 está cheio de gente de pé. */
  function criar(tipo, x, z, estado) {
    var t = IDS.indexOf(tipo), i, velho = -1;
    if (t < 0 || !TIPOS[tipo] || !garantir()) return -1;
    for (i = 0; i < MAX; i++) {
      if (EST[i] === LIVRE) break;
      if (EST[i] === CAIDO && VIDA[i] <= 0 && TEMPO[i] > 2 && (velho < 0 || TEMPO[i] > TEMPO[velho])) velho = i;
    }
    if (i >= MAX) { if (velho < 0) return -1; liberar(velho); i = velho; } // o caído mais antigo dá o lugar
    var T = TIPOS[tipo], E = T.escala || UM, V = Malhas.formaDoAfogado ? Malhas.formaDoAfogado(tipo) : UM;
    TIPO[i] = t; X[i] = x; Z[i] = z; RUMO[i] = sorte() * DOIS_PI; VIDA[i] = T.vida * dificuldade('vidaAfogado'); FASE[i] = sorte();
    AX[i] = x; AZ[i] = z; EX[i] = 0; EZ[i] = 0; HORDA[i] = 0; VE[i] = 0; VISTO[i] = 9; ATRASO[i] = 0;
    DOR[i] = DORS[i] = MANCO[i] = QUIETO[i] = LADEIRA[i] = TONTO[i] = IMUNE[i] = CORRIDA[i] = GRITO[i] = PRESO[i] = DESVIO[i] = DESVIOT[i] = 0; TOMBO[i] = 0;
    ATRASADO[i] = VSOLTA[i] = ACEL[i] = OLHA[i] = HESITA[i] = COMPENSA[i] = TROPECO[i] = ESBARRA[i] = RASPA[i] = ALTO[i] = CAINDO[i] = BAQUE[i] = FUNDO[i] = 0; RANTES[i] = RUMO[i];
    PECA[i] = null; GOLPES[i] = VT[i] = SEMVAO[i] = SOFRENTE[i] = PUXX[i] = PUXZ[i] = TREPA[i] = ROTA[i] = CEGO[i] = ARAME[i] = LENTO[i] = PISOU[i] = CLARO[i] = BANDO[i] = EMBORA[i] = 0;
    CAPA[i] = T.especial && T.especial.capacete ? T.especial.capacete : 0;
    MODO[i] = Math.floor(sorte() * 210);
    JEITO[i] = 0.88 + sorte() * 0.24; TAM[i] = 0.93 + sorte() * 0.13;
    PISO[i] = Colisao.pisoEm(x, z, Mundo.altura(x, z) + 0.6);
    lote.formar(i, E[0] * V[0] * (0.95 + sorte() * 0.12), E[1] * V[1], E[2] * V[2]); lote.saltar(i); lote.sombrear(i, x, z, -1, PISO[i]); pintar(i, 1);
    mudar(i, estado || (sorte() < (tempo.noite ? 0.3 : 0.6) ? PARADO : VAGANDO));
    if (EST[i] === PARADO) AUX[i] = 20 + sorte() * 20;
    else if (EST[i] === VAGANDO) { AX[i] = x + (sorte() - 0.5) * 30; AZ[i] = z + (sorte() - 0.5) * 30; }
    nAtivos++;
    jeitoDe(i); lote.por(i, POSES.parados[MODO[i] % POSES.parados.length], FASE[i], X[i], PISO[i], Z[i], RUMO[i], TAM[i]);   // já no lugar: o 1º tiro acerta
    return i;
  }

  /** Surge `n` Afogados do `tipo` espalhados em volta de (x, z). Devolve quantos couberam no teto. */
  function surgir(tipo, n, x, z) {
    var feitos = 0, q = Math.max(0, Math.floor(Number.isFinite(n) ? n : 1)), espalha = 0.8 + Math.sqrt(q) * 0.9;
    for (var k = 0; k < q; k++) {
      var a = sorte() * DOIS_PI, r = Math.sqrt(sorte()) * espalha;
      if (criar(tipo || 'andarilho', x + Math.sin(a) * r, z + Math.cos(a) * r, 0) < 0) break;
      feitos++;
    }
    return feitos;
  }

  /** Um tipo que já pode aparecer no capítulo atual, com o andarilho sempre na frente. */
  function sortearTipo(capitulo) {
    var cap = Number.isFinite(capitulo) ? capitulo : typeof Historia !== 'undefined' && Number.isFinite(Historia.capitulo) ? Historia.capitulo : 1, soma = 0, t, T;
    for (t = 0; t < IDS.length; t++) { T = TIPOS[IDS[t]]; if (T && (T.cap || 1) <= cap) soma += CHANCES[t]; }
    var s = sorte() * soma;
    for (t = 0; t < IDS.length; t++) { T = TIPOS[IDS[t]]; if (T && (T.cap || 1) <= cap && (s -= CHANCES[t]) <= 0) return IDS[t]; }
    return 'andarilho';
  }

  /** Horda: `n` Afogados a 80 m de (x, z), vindos de `direcao` (radianos), em marcha para o ponto. */
  function surgirHorda(x, z, n, direcao) {
    var feitos = levar(x, z, Number.isFinite(n) ? n : 12, direcao, 80, undefined, 1);
    if (feitos) Eventos.emitir('horda', x, z, feitos, 'ativa');
    return feitos;
  }
  /** Um grupo de horda, sem avisar ninguém: `bando` 1 = horda, 2 = ataque à base (sabe onde o jogador está e não desiste).
   *  `capitulo` decide os tipos; `dist` é de onde vêm. Devolve quantos couberam. */
  function levar(x, z, n, direcao, dist, capitulo, bando) {
    var d = Number.isFinite(direcao) ? direcao : sorte() * DOIS_PI, feitos = 0, q = Math.max(0, Math.floor(n)), r = Number.isFinite(dist) ? dist : 80, k, j, i, a, b;
    var ox = x + Math.sin(d) * r, oz = z + Math.cos(d) * r;
    for (k = 0; k < q; k++) {
      for (j = 0; j < 8; j++) { a = ox + (sorte() - 0.5) * (14 + j * 3); b = oz + (sorte() - 0.5) * (14 + j * 3); if (podeSurgir(a, b)) break; }
      if (j === 8) continue;                                             // no meio do rio ou de um prédio: menos um
      i = criar(sortearTipo(capitulo), a, b, INVESTIGANDO);
      if (i < 0) break;
      AX[i] = x; AZ[i] = z; AUX[i] = -1; HORDA[i] = 1; BANDO[i] = bando || 0; RUMO[i] = RANTES[i] = d + Math.PI; feitos++;
    }
    return feitos;
  }
  /** Lugar de surgir: no seco, livre, longe do jogador, fora do terreno e da casa dele. */
  function podeSurgir(x, z) {
    var dx = x - Jogador.pos.x, dz = z - Jogador.pos.z;
    if (Math.abs(x) > 1000 || Math.abs(z) > 1000 || dx * dx + dz * dz < PERTO_MIN * PERTO_MIN) return false;
    if (noTerreno(x, z, 3) || Mundo.aguaEm(x, z) > Mundo.altura(x, z) + 0.3) return false;
    return Colisao.livre(x, z, RAIO + 0.2);
  }

  // ── bandos (71-ataque manda neles) ───────────────────────────────────────────────────────
  var semSinal = [0, 0, 0], ambienteAte = MAX;                            // há quanto tempo o bando não vê o jogador; teto do surgimento de ambiente
  function contarBando(b) { var n = 0; for (var i = 0; i < MAX; i++) if (EST[i] !== LIVRE && VIDA[i] > 0 && BANDO[i] === b) n++; return n; }
  function bandoLonge(b, x, z) { // distância do mais próximo do bando até o ponto
    var m = 1e9; for (var i = 0; i < MAX; i++) if (EST[i] !== LIVRE && VIDA[i] > 0 && BANDO[i] === b) m = Math.min(m, (X[i] - x) * (X[i] - x) + (Z[i] - z) * (Z[i] - z));
    return Math.sqrt(m);
  }
  /** O bando que ainda não viu o jogador segue para (x, z). */
  function rumarBando(b, x, z) { for (var i = 0; i < MAX; i++) if (BANDO[i] === b && EST[i] === INVESTIGANDO && !(DISTRAI[i] > 0)) { AX[i] = x; AZ[i] = z; AUX[i] = -1; HORDA[i] = 1; } }
  /** O bando acaba. `x, z` dados: vão embora dali, sem ligar para o jogador. Sem eles, viram gente do lugar. */
  function dispersar(b, x, z) {
    for (var i = 0; i < MAX; i++) {
      if (EST[i] === LIVRE || BANDO[i] !== b) continue;
      BANDO[i] = 0; HORDA[i] = 0; soltarPeca(i);
      if (VIDA[i] <= 0 || EST[i] === CAIDO) continue;
      if (Number.isFinite(x)) { var a = Math.atan2(X[i] - x, Z[i] - z) + (sorte() - 0.5) * 0.9; mudar(i, VAGANDO); EMBORA[i] = 1; AX[i] = X[i] + Math.sin(a) * 90; AZ[i] = Z[i] + Math.cos(a) * 90; }
      else if (EST[i] === INVESTIGANDO) mudar(i, VAGANDO);
    }
  }
  /** Tira do mundo os do ambiente mais distantes e os caídos até sobrarem `n` vagas. Ninguém some à vista de perto. */
  function abrirVagas(n) {
    for (var v = 0; v < MAX && MAX - nAtivos < n; v++) {
      var pior = -1, nota = 0, q;
      for (var i = 0; i < MAX; i++) {
        if (EST[i] === LIVRE || BANDO[i]) continue;
        q = Math.sqrt((X[i] - Jogador.pos.x) * (X[i] - Jogador.pos.x) + (Z[i] - Jogador.pos.z) * (Z[i] - Jogador.pos.z));
        if (VIDA[i] <= 0) q += 40; else if (EST[i] === PERSEGUINDO || EST[i] === ATACANDO) q -= 30;
        if (q > 40 && q > nota) { nota = q; pior = i; }
      }
      if (pior < 0) break;
      liberar(pior);
    }
    return MAX - nAtivos;
  }

  /** Quantos Afogados vivos há a até `raio` metros de (x, z). */
  function perto(x, z, raio) {
    var n = 0, r2 = raio * raio;
    for (var i = 0; i < MAX; i++) {
      if (EST[i] === LIVRE || VIDA[i] <= 0) continue;
      var dx = X[i] - x, dz = Z[i] - z;
      if (dx * dx + dz * dz <= r2) n++;
    }
    return n;
  }

  // ── levar golpe ──────────────────────────────────────────────────────────────────────────
  function derrubar(i, ux, uz) {
    mudar(i, CAIDO);
    // cai para onde foi empurrado; de costas ou de bruços conforme de que lado veio
    if (ux === 0 && uz === 0) { ux = -Math.sin(RUMO[i]); uz = -Math.cos(RUMO[i]); }
    TOMBO[i] = ux * Math.sin(RUMO[i]) + uz * Math.cos(RUMO[i]) > 0 ? 1 : 0;
    VIRA[i] = Math.atan2(ux, uz) + (TOMBO[i] ? 0 : Math.PI);   // golpe de lado: o corpo gira enquanto cai e termina de costas ou de bruços
    if (VIDA[i] > 0) voz('afogado-queda', 0.7, i, TOMBA - BATE_EM / (IDS[TIPO[i]] === 'inchado' ? 0.8 : IDS[TIPO[i]] === 'corredor' ? 1.15 : 1));   // a queda de quem morreu toca pelo evento afogado-morto
  }
  /**
   * Fere o Afogado `id` e o empurra para (dx, dz). Tudo depois de dz é opcional: `parte` ('cabeca', 'tronco',
   * 'pernas', 'golpe', 'explosao'), `derruba` (vai ao chão mesmo vivo), `forca` do empurrão (1 = pistola),
   * `fura` (ignora capacete). Ao zerar a vida cai, emite `afogado-morto` e afunda. Devolve se acertou.
   */
  function ferirEm(id, dano, dx, dz, parte, derruba, forca, fura) {
    var i = id | 0;
    if (i < 0 || i >= MAX || EST[i] === LIVRE || VIDA[i] <= 0) return false;
    if (parte === 'fogo' && VIDA[i] > dano) { VIDA[i] -= dano; if (sorte() < 0.1) voz('afogado-ferido', 0.7, i); return true; }   // arder não diz a ninguém onde está o jogador
    EMBORA[i] = 0; DISTRAI[i] = 0;
    var T = dados(i), q = Number.isFinite(dano) ? dano : 0, ex = Number.isFinite(dx) ? dx : 0, ez = Number.isFinite(dz) ? dz : 0;
    var m = Math.sqrt(ex * ex + ez * ez), f = Number.isFinite(forca) ? forca : 1, S = T.especial;
    if (m > 0.001) { ex /= m; ez /= m; } else { ex = 0; ez = 0; }
    if (S && S.colete && (parte === 'tronco' || parte === 'golpe')) q *= S.colete;
    if (parte === 'cabeca' && CAPA[i] > 0) {
      CAPA[i]--;
      if (!fura) { q = 0; Efeitos.soltar('faisca', 12, X[i] - ex * 0.15, PISO[i] + 1.72, Z[i] - ez * 0.15, -ex, 0.5, -ez, 4, 0.8); som('golpe-metal', 0.8, X[i], Z[i]); }
    }
    var massa = T.escala ? T.escala[0] * T.escala[0] : 1;
    EX[i] += ex * 2.3 * f / massa; EZ[i] += ez * 2.3 * f / massa;
    // tranco do corpo: de que lado e de que direção veio, em relação a para onde ele olha
    var sr = Math.sin(RUMO[i]), cr = Math.cos(RUMO[i]);
    DORS[i] = GOLPE_SOBE; DORP[i] = parte === 'cabeca' ? CABECA : parte === 'pernas' ? PERNAS : TRONCO; DORF[i] = -(ex * sr + ez * cr); DORL[i] = ex * cr - ez * sr;
    VIDA[i] -= q;
    if (DORP[i] === PERNAS) MANCO[i] = MANCA_POR;
    if (VIDA[i] > 0) voz('afogado-ferido', 0.8, i);
    if (VIDA[i] <= 0) {
      VIDA[i] = 0; derrubar(i, ex, ez);
      EX[i] *= 1.35; EZ[i] *= 1.35;
      Eventos.emitir('afogado-morto', X[i], Z[i], IDS[TIPO[i]], i);
      if (S && S.poca) abrirPoca(X[i], Z[i], S.poca);
      return true;
    }
    if (derruba && EST[i] !== CAIDO) { derrubar(i, ex, ez); return true; }
    if (EST[i] === CAIDO) return true;
    // empurrão: abre espaço; pego no meio do bote, o leve vai ao chão
    if (parte === 'empurrao') {
      if (EST[i] === ATACANDO && AUX[i] === 0 && TEMPO[i] > 0.12 && massa < 1.25 && f >= 3) { derrubar(i, ex, ez); return true; }
      TONTO[i] = massa > 1.25 ? 0.45 : 0.95; IMUNE[i] = 0.5; if (EST[i] === ATACANDO) mudar(i, PERSEGUINDO);
    }
    // golpe e tiro só interrompem de tempos em tempos: martelar parado não congela ninguém para sempre
    else if (parte === undefined || (IMUNE[i] <= 0 && (parte === 'golpe' || q >= 18))) {
      TONTO[i] = parte === 'golpe' ? 0.45 : 0.32; IMUNE[i] = 1.25; GRITO[i] = Math.min(GRITO[i], 0);
      if (EST[i] === ATACANDO && AUX[i] === 0) mudar(i, PERSEGUINDO);
    }
    if (EST[i] !== PERSEGUINDO && EST[i] !== ATACANDO) {
      mudar(i, PERSEGUINDO); chamarVizinhos(i, 8);
    }
    AX[i] = Jogador.pos.x; AZ[i] = Jogador.pos.z;   // apanhou: sabe de onde veio
    return true;
  }

  // ── barulho e alerta em cadeia ───────────────────────────────────────────────────────────
  function investigar(i, x, z) { mudar(i, INVESTIGANDO); AX[i] = x; AZ[i] = z; AUX[i] = -1; ATRASO[i] = 0; }
  var ouviram = F();
  // Quem está parado ou vagando vai ver o que foi; quem já investiga troca por um mais perto. Os 8 mais
  // próximos reagem na hora; os outros, com atraso de 0,5 a 2 s (a onda de cabeças virando se espalha).
  function aoBarulho(x, z, raio) {
    var r = Number.isFinite(raio) ? raio * tempo.ouve * dificuldade('sentidos') : 0, i, k, n = 0;
    for (i = 0; i < MAX; i++) {
      ouviram[i] = 0;
      if (!calmo(EST[i])) continue;
      var T = dados(i), alcance = Math.min(r * T.ouvido, T.tetoOuvido), dx = x - X[i], dz = z - Z[i], d2 = dx * dx + dz * dz;
      if (d2 > alcance * alcance) continue;
      if (EST[i] === INVESTIGANDO) {
        var ox = AX[i] - X[i], oz = AZ[i] - Z[i];
        if (d2 >= ox * ox + oz * oz) { if (AUX[i] >= 0 || d2 > 9) continue; }
      }
      ouviram[i] = d2 + 0.001; n++;
    }
    for (k = 0; k < n; k++) {
      var melhor = -1;
      for (i = 0; i < MAX; i++) if (ouviram[i] > 0 && (melhor < 0 || ouviram[i] < ouviram[melhor])) melhor = i;
      if (melhor < 0) break;
      ouviram[melhor] = 0;
      if (k < REAGEM_JUNTOS) investigar(melhor, x, z);
      else if (ATRASO[melhor] <= 0) { ATRASO[melhor] = 0.5 + sorte() * 1.5; PX[melhor] = x; PZ[melhor] = z; }
    }
  }
  Eventos.ouvir('barulho', aoBarulho);
  /**
   * A isca toca em (x, z): chame a cada pulso, depois do 'barulho'. Quem já ia para lá não repara em mais nada (só vê o jogador a
   * 3,5 m); quem persegue de longe larga o jogador, se a isca está mais perto dele. Quem está em cima do jogador não cai nessa.
   */
  function distrair(x, z, raio) {
    var r = raio * tempo.ouve * dificuldade('sentidos');
    for (var i = 0; i < MAX; i++) {
      var e = EST[i]; if (e === LIVRE || e === CAIDO || e === ATACANDO || VIDA[i] <= 0 || EMBORA[i]) continue;
      var T = dados(i), alcance = Math.min(r * T.ouvido, T.tetoOuvido), dx = x - X[i], dz = z - Z[i], d2 = dx * dx + dz * dz; if (d2 > alcance * alcance) continue;
      if (e === PERSEGUINDO) { if (DIST[i] < 5 || d2 > DIST[i] * DIST[i] * 1.6) continue; investigar(i, x, z); }
      else if (HORDA[i] && !(DISTRAI[i] > 0) && DIST[i] >= 5) investigar(i, x, z);   // horda e ataque à base também
      if (EST[i] !== INVESTIGANDO) continue;
      var ox = AX[i] - x, oz = AZ[i] - z; if (ox * ox + oz * oz < 16 || d2 < 16) DISTRAI[i] = 1.3;
    }
  }
  /** Quem viu o jogador geme e puxa os vizinhos: eles vêm olhar, não sabem ainda onde ele está. */
  function chamarVizinhos(i, raio) {
    if (IDS[TIPO[i]] === 'corredor' && DIST[i] > 8) voz('afogado-ataque', 1, i);   // o que corre se anuncia de longe: dá tempo de virar
    if (alertaDito <= 0) { alertaDito = 0.7; voz('afogado-alerta', 0.8, i); }
    for (var j = 0; j < MAX; j++) {
      if (j === i || !calmo(EST[j]) || ATRASO[j] > 0) continue;
      var dx = X[j] - X[i], dz = Z[j] - Z[i];
      if (dx * dx + dz * dz > raio * raio) continue;
      ATRASO[j] = 0.3 + sorte() * 0.9; PX[j] = Jogador.pos.x; PZ[j] = Jogador.pos.z;
    }
  }
  // Quem vê de longe para um instante, vira a cabeça e só então vem. O tempo parado é devolvido em velocidade
  // logo depois (`COMPENSA`): ele chega na mesma hora em que chegaria sem hesitar.
  function avistar(i, px, pz) {
    var dx = px - X[i], dz = pz - Z[i];
    HORDA[i] = 0; ATRASO[i] = 0; CEGO[i] = 0; mudar(i, PERSEGUINDO);
    HESITA[i] = dx * dx + dz * dz > HESITA_DE * HESITA_DE ? 0.22 + sorte() * 0.33 : 0; COMPENSA[i] = HESITA[i] > 0 ? (HESITA[i] + 0.08) * 4 : 0;
    AX[i] = px; AZ[i] = pz; chamarVizinhos(i, CHAMA);
  }

  // Poça do inchado: água contaminada que fere quem pisa.
  function abrirPoca(x, z, P) {
    var k = proxPoca; proxPoca = (proxPoca + 1) % POCAS;
    PCX[k] = x; PCZ[k] = z; PCT[k] = P.duracao || 10; PCR[k] = P.raio || 3; PCD[k] = P.dano || 6;
    Efeitos.poca(x, z, PCR[k], PCT[k]); Efeitos.soltar('nevoa', 12, x, Mundo.altura(x, z) + 0.6, z, 0, 0.6, 0, 3, 1);
  }
  function andarPocas(dt, p) {
    pocaRelogio -= dt;
    var pisa = 0;
    for (var k = 0; k < POCAS; k++) {
      if (PCT[k] <= 0) continue;
      PCT[k] -= dt;
      var dx = p.x - PCX[k], dz = p.z - PCZ[k];
      if (dx * dx + dz * dz < PCR[k] * PCR[k] && p.y - Mundo.altura(p.x, p.z) < 0.4) pisa = Math.max(pisa, PCD[k]);
    }
    if (pisa && pocaRelogio <= 0 && typeof Sobrevivencia !== 'undefined' && typeof Sobrevivencia.ferir === 'function') { pocaRelogio = 0.5; Sobrevivencia.ferir(pisa * 0.5, 'chuva', p.x, p.z); }
  }

  function golpe(i, d) {
    var T = dados(i);
    if (d > T.alcance * 1.15 || morto()) return;   // recuou a tempo
    if (Math.abs(Jogador.pos.y - PISO[i]) > 1.4) return;
    // Sobrevivencia.ferir já emite 'dano-jogador' (com a dificuldade e a folga entre golpes); sem ela, emite aqui
    if (typeof Sobrevivencia !== 'undefined' && typeof Sobrevivencia.ferir === 'function') Sobrevivencia.ferir(T.dano, IDS[TIPO[i]], X[i], Z[i]);
    else Eventos.emitir('dano-jogador', T.dano, X[i], Z[i], IDS[TIPO[i]]);
  }

  /** Há parede entre o Afogado e o jogador? Testa no máximo 6 por quadro; entre um teste e outro vale o último. */
  function enxerga(i, dx, dz, d) {
    if (VISTO[i] > 0.25 && vistas < VISTAS_POR_QUADRO) {
      vistas++; VISTO[i] = 0;
      var oy = PISO[i] + 1.55, dy = Jogador.pos.y + (Jogador.agachado ? 0.9 : 1.45) - oy, L = Math.sqrt(d * d + dy * dy) || 1;
      VE[i] = Colisao.raio(X[i], oy, Z[i], dx / L, dy / L, dz / L, Math.max(0.1, L - 0.4), bateu) ? 0 : 1;   // arame e janela do jogador não param o raio
    }
    return VE[i] === 1;
  }

  // Percepção e troca de estado. (dx, dz, d) = do Afogado até o jogador.
  // De costas só sente quem encosta: dá para chegar por trás (os passos fazem barulho à parte).
  function pensar(i, px, pz, dx, dz, d) {
    var T = dados(i), e = EST[i], ve = false, ax, az, visao = (tempo.noite && T.visaoNoite > 0 ? T.visaoNoite : T.visaoDia) * tempo.visao * dificuldade('sentidos') * (Jogador.agachado ? 0.6 : 1);
    if (CLARO[i] && T.visaoDia > T.visaoNoite && tempo.noite) visao *= T.visaoDia / T.visaoNoite;   // debaixo do holofote é dia, para os dois lados
    if (EMBORA[i]) visao = 3; if (DISTRAI[i] > 0) visao = Math.min(visao, 3.5);
    if (e === PERSEGUINDO || e === ATACANDO) visao *= 1.25;          // já viu: não perde na beira do alcance
    if (!morto() && d <= visao && (d < (e === PERSEGUINDO || e === ATACANDO ? 2 : Jogador.agachado ? 0.6 : 1.1) || (Math.sin(RUMO[i]) * dx + Math.cos(RUMO[i]) * dz) / d >= COS_VISAO)) ve = enxerga(i, dx, dz, d);
    if (ve && BANDO[i]) semSinal[BANDO[i]] = 0;
    if (e === PARADO) {
      if (ve) avistar(i, px, pz);
      else if (TEMPO[i] > AUX[i]) {
        ax = sorte() * DOIS_PI; az = 4 + sorte() * 11;
        mudar(i, VAGANDO); AX[i] = X[i] + Math.sin(ax) * az; AZ[i] = Z[i] + Math.cos(ax) * az;
      }
    } else if (e === VAGANDO) {
      ax = AX[i] - X[i]; az = AZ[i] - Z[i];
      if (ve) avistar(i, px, pz);
      else if (EMBORA[i]) { if (ax * ax + az * az < 4 || (d > 75 && VISTO[i] > 1) || TEMPO[i] > 90) { liberar(i); return; } }
      else if (ax * ax + az * az < 0.5 || TEMPO[i] > 30 || PRESO[i] > 1.5) { mudar(i, PARADO); PRESO[i] = 0; AUX[i] = 20 + sorte() * 20; }
    } else if (e === INVESTIGANDO) {
      ax = AX[i] - X[i]; az = AZ[i] - Z[i];
      if (ve) avistar(i, px, pz);
      else if (AUX[i] < 0) { if (ax * ax + az * az < 1 || TEMPO[i] > 90) AUX[i] = TEMPO[i]; }
      else if (TEMPO[i] - AUX[i] > PROCURA) {
        HORDA[i] = 0; ax = sorte() * DOIS_PI;
        mudar(i, VAGANDO); AX[i] = X[i] + Math.sin(ax) * 8; AZ[i] = Z[i] + Math.cos(ax) * 8;
      }
    } else if (e === PERSEGUINDO) {
      if (morto()) { mudar(i, VAGANDO); ax = sorte() * DOIS_PI; AX[i] = X[i] + Math.sin(ax) * 10; AZ[i] = Z[i] + Math.cos(ax) * 10; return; }
      if (ve || d < 3) { AX[i] = px; AZ[i] = pz; AUX[i] = TEMPO[i]; CEGO[i] = 0; }
      if (d <= T.alcance && TONTO[i] <= 0 && Math.abs(Jogador.pos.y - PISO[i]) < 1.4 && (d < 0.8 || enxerga(i, dx, dz, d)) && !(temBase && noTerreno(X[i], Z[i], 2) && pecaEm(i, X[i], Z[i], dx / d, dz / d, d - 0.4))) { soltarPeca(i); mudar(i, ATACANDO); voz('afogado-ataque', 0.8, i); }
      else if (TEMPO[i] - AUX[i] > PERDE || (CEGO[i] > TEIMA && BANDO[i] !== 2)) {
        ax = AX[i]; az = AZ[i]; soltarPeca(i); mudar(i, INVESTIGANDO); AUX[i] = -1; HORDA[i] = BANDO[i] ? 1 : 0;
        AX[i] = BANDO[i] === 2 ? px : ax; AZ[i] = BANDO[i] === 2 ? pz : az;   // quem veio para o ataque sabe onde ele está
      }
    }
  }

  // Mantém a população em volta do jogador: nasce longe e fora da vista, no máximo 2 por segundo.
  var rastro = { x: 0, z: 0 };                            // onde ele estava meio segundo atrás
  function povoar(dt, px, pz) {
    relogio += dt;
    if (relogio < 0.5) return;
    relogio = 0;
    var alvo = densidadeEm(px, pz);
    if (nAtivos >= alvo || nAtivos >= ambienteAte) { rastro.x = px; rastro.z = pz; return; }
    var rumo = Jogador.yaw + Math.PI, a = rumo + Math.PI + (sorte() - 0.5) * 3.6, r = SURGE_DE + sorte() * (SURGE_ATE - SURGE_DE);
    // Quem anda (a pé ou ao volante) deixava todos para trás: agora 6 em 10 surgem no rumo da marcha, além do alcance da vista.
    var mx = (px - rastro.x) / 0.5, mz = (pz - rastro.z) / 0.5, vel = Math.sqrt(mx * mx + mz * mz); rastro.x = px; rastro.z = pz;
    if (vel > 2 && vel < 45 && sorte() < 0.6) { a = Math.atan2(mx, mz) + (sorte() - 0.5) * 2; r = 64 + sorte() * 26 + Math.min(20, vel); }
    var x = px + Math.sin(a) * r, z = pz + Math.cos(a) * r;
    // nunca perto nem no cone de visão próximo do jogador
    var dx = x - px, dz = z - pz, d = Math.sqrt(dx * dx + dz * dz);
    if (d < PERTO_MIN) return;
    if (d < 60 && (Math.sin(rumo) * dx + Math.cos(rumo) * dz) / d > 0.5) return;
    if (!podeSurgir(x, z)) return;
    criar(sortearTipo(), x, z, 0);
  }

  function jeitoDe(i) { var M = MODOS[TIPO[i]]; M.varia = (MODO[i] * 0.37) % 1; M.estica = EST[i] === ATACANDO ? 1 : EST[i] === PERSEGUINDO ? 1 - limitar((DIST[i] - 2.2) / 5, 0, 1) : 0; lote.modo = M; }
  /** O que o corpo sente neste passo: curva, arranco e freada, para onde olha, degrau, tropeço. Antes de desenhar. */
  function sentir(i, e, passo, dt) {
    if (dt !== dtDe) { dtDe = dt; kAtraso = Math.exp(-dt / 0.2); kVel = 1 - Math.exp(-dt / 0.22); kOlha = 1 - Math.exp(-dt / 0.11); }
    var g = RUMO[i] - RANTES[i], v = dt > 0 ? passo / dt : 0, q = 0;
    RANTES[i] = RUMO[i]; if (g > Math.PI) g -= DOIS_PI; else if (g < -Math.PI) g += DOIS_PI;
    ATRASADO[i] = limitar((ATRASADO[i] - g) * kAtraso, -0.8, 0.8);
    ACEL[i] = limitar(v - VSOLTA[i], -3, 3); VSOLTA[i] += (v - VSOLTA[i]) * kVel;
    if (e === PERSEGUINDO || e === ATACANDO || (e === INVESTIGANDO && AUX[i] < 0)) { // os olhos chegam antes do corpo
      q = Math.atan2(e === INVESTIGANDO ? AX[i] - X[i] : Jogador.pos.x - X[i], e === INVESTIGANDO ? AZ[i] - Z[i] : Jogador.pos.z - Z[i]) - RUMO[i];
      q = limitar(q - Math.round(q / DOIS_PI) * DOIS_PI, -1.2, 1.2); if (e === INVESTIGANDO) q *= 0.7;
    }
    OLHA[i] += (q - OLHA[i]) * kOlha;
    if (TROPECO[i] > 0) TROPECO[i] = Math.max(0, TROPECO[i] - dt);
    if (ESBARRA[i] !== 0) { ESBARRA[i] *= Math.exp(-dt / 0.17); if (Math.abs(ESBARRA[i]) < 0.02) ESBARRA[i] = 0; }
    if (RASPA[i] !== 0) { RASPA[i] *= Math.exp(-dt / 0.2); if (Math.abs(RASPA[i]) < 0.02) RASPA[i] = 0; }
    if (BAQUE[i] > 0) BAQUE[i] = Math.max(0, BAQUE[i] - dt / 0.35);
    if (ALTO[i] > 0) {                                     // desceu um degrau: cai de verdade, e cambaleia se foi alto
      CAINDO[i] += 20 * dt; ALTO[i] -= CAINDO[i] * dt;
      if (ALTO[i] <= 0) { ALTO[i] = 0; if (CAINDO[i] > 1.8) { BAQUE[i] = 1; if (CAINDO[i] > 3.4) TROPECO[i] = TROPECA; } CAINDO[i] = 0; }
    } else if (ALTO[i] < 0) ALTO[i] = ALTO[i] > -0.01 ? 0 : ALTO[i] * Math.exp(-dt / 0.07);
  }
  function peso(s, i) {
    var y = ATRASADO[i] * (EST[i] === PERSEGUINDO ? 0.6 : 1), a = ACEL[i], o = OLHA[i], b, u;
    // os quadris viram primeiro, o tronco atrás, a cabeça e os braços por último; os olhos vão ao alvo antes de todos
    if (y > 0.01 || y < -0.01) { s.troncoY += y * 0.42; s.cabecaY += y * 0.45; s.troncoZ += y * 0.12; u = y < 0 ? -y : y; s.bracoEz += u * 0.3; s.bracoDz -= u * 0.3; s.bracoEy += y * 0.3; s.bracoDy += y * 0.3; }
    if (o > 0.01 || o < -0.01) { s.troncoY += o * 0.14; s.cabecaY += o * 0.72; }
    // arrancou: o tronco fica; freou: o tronco e os braços continuam
    if (a > 0.05 || a < -0.05) { s.tronco -= a * (a > 0 ? 0.055 : 0.11); s.cabeca += a * 0.05; s.bracoE += a * 0.11; s.bracoD += a * 0.13; }
    if (HESITA[i] > 0) { u = Math.min(1, HESITA[i] / 0.15); s.tronco -= 0.16 * u; s.cabeca -= 0.12 * u; s.bracoE += 0.2 * u; s.bracoD += 0.1 * u; }
    if (TROPECO[i] > 0) {                                  // o pé prende: o joelho falha, o corpo vai e os braços procuram apoio
      u = 1 - TROPECO[i] / TROPECA; b = Math.sin(Math.PI * Math.sqrt(u));
      Malhas.abaixar(s, 0.13 * b); s.tronco += 0.5 * b; s.cabeca -= 0.34 * b; s.troncoZ += ((MODO[i] & 2) ? 0.2 : -0.2) * b; s.bracoE -= 0.75 * b; s.bracoD -= 0.45 * b; s.bracoEz += 0.5 * b; s.bracoDz -= 0.55 * b;
    }
    if (ESBARRA[i] !== 0) { b = ESBARRA[i]; u = b < 0 ? -b : b; s.troncoZ -= b * 0.34; s.cabecaZ += b * 0.4; s.troncoY += b * 0.3; s.bracoEz += u * 0.4; s.bracoDz -= u * 0.4; }
    if (RASPA[i] !== 0) { b = RASPA[i]; s.troncoY -= b * 0.55; s.cabecaY += b * 0.4; if (b > 0) { s.bracoE -= 0.5 * b; s.bracoEz += 0.25 * b; } else { s.bracoD += 0.5 * b; s.bracoDz += 0.25 * b; } }   // batente e parede: passa de ombro, com a mão no caminho
    if (BAQUE[i] > 0) { b = BAQUE[i]; b = b > 0.75 ? (1 - b) * 4 : b / 0.75; Malhas.abaixar(s, 0.16 * b); s.tronco += 0.3 * b; s.cabeca += 0.14 * b; s.bracoEz += 0.3 * b; s.bracoDz -= 0.3 * b; }
    if (ALTO[i] > 0.05) { b = Math.min(1, ALTO[i] * 2); s.bracoEz += 0.6 * b; s.bracoDz -= 0.5 * b; s.bracoE -= 0.4 * b; s.canelaE += 0.4 * b; s.pernaE -= 0.35 * b; }
    if (FUNDO[i] > 0.02) { b = FUNDO[i]; s.bracoEz += 0.42 * b; s.bracoDz -= 0.42 * b; s.bracoE -= 0.45 * b; s.bracoD -= 0.45 * b; s.tronco += 0.1 * b; s.troncoY *= 1 + 0.7 * b; s.troncoZ *= 1 + 0.5 * b; }   // dentro d'água abre caminho com os braços
    if (CORRIDA[i] < 0) { b = Math.min(1, -CORRIDA[i] * 3); s.tronco += b * (0.26 + 0.07 * Math.sin(TEMPOVIDA * 11 + i)); s.cabeca -= b * (0.16 + 0.08 * Math.sin(TEMPOVIDA * 11 + i + 0.8)); s.bracoE += 0.3 * b; s.bracoD += 0.3 * b; }   // o corredor parou para tomar ar
  }
  // Tranco e jeito de cada um por cima da pose. Roda por instância: só contas.
  function ajuste(s, i) {
    var k = DOR[i], torto = ((MODO[i] % 11) - 5) * 0.02, f = DORF[i], l = DORL[i];
    if (EST[i] === CAIDO) { // o corpo acompanha a ladeira
      s.tombo = LADEIRA[i] * Math.min(1, TEMPO[i] / TOMBA) * (VIDA[i] > 0 && TEMPO[i] > DEITADO ? 1 - (TEMPO[i] - DEITADO) / LEVANTA : 1);
      s.cabecaZ += torto;
      if (k > 0 && DORP[i] === CABECA) { k = k * k * (3 - 2 * k); s.cabeca -= f * 0.7 * k; s.cabecaZ -= l * 0.5 * k; }
      return;
    }
    peso(s, i);
    if (EST[i] !== ATACANDO) Malhas.viver(s, TEMPOVIDA + i * 7.3, MODO[i], 0.3 + 0.7 * QUIETO[i], true);
    if (k > 0) {
      k = k * k * (3 - 2 * k);
      if (DORP[i] === CABECA) {          // a cabeça vai para trás primeiro e leva um pouco do peito
        s.cabeca -= f * 0.87 * k; s.cabecaZ -= l * 0.6 * k; s.cabecaY += l * 0.35 * k; s.tronco -= f * 0.24 * k; s.troncoZ -= l * 0.14 * k;
        s.bracoEz += 0.25 * k; s.bracoDz -= 0.25 * k; s.bracoE += f * 0.25 * k; s.bracoD += f * 0.25 * k;
      } else if (DORP[i] === PERNAS) {   // o joelho falha e o corpo desaba para aquele lado
        Malhas.abaixar(s, 0.15 * k); s.tronco += 0.34 * k; s.troncoZ += ((MODO[i] & 1) ? 0.26 : -0.26) * k; s.cabeca -= 0.2 * k; s.bracoE += 0.45 * k; s.bracoD += 0.35 * k; s.bracoEz += 0.3 * k; s.bracoDz -= 0.3 * k;
      } else {
        s.tronco -= f * 0.62 * k; s.cabeca += f * 0.2 * k;                 // o peito vai, a cabeça fica: chicote
        s.bracoE += f * 0.5 * k; s.bracoD += f * 0.5 * k; s.bracoEz += 0.45 * k; s.bracoDz -= 0.45 * k; s.troncoY += l * 0.55 * k; s.troncoZ -= l * 0.3 * k;
        Malhas.abaixar(s, 0.05 * k);
      }
    }
    if (EST[i] === INVESTIGANDO && AUX[i] >= 0) s.cabecaY += Math.sin(TEMPO[i] * 0.9 + i) * 0.6;
    s.cabecaZ += torto;
    if (EST[i] === ATACANDO && POSES.proprias && TEMPO[i] < PREPARO) { // exagera o preparo: em 1ª pessoa os braços têm de subir à vista
      var w = TEMPO[i] < ARMA_EM ? suaveU(TEMPO[i] / 0.2) : 1 - (TEMPO[i] - ARMA_EM) / (PREPARO - ARMA_EM), junto = MODO[i] & 1;
      s.bracoD -= (junto ? 1.25 : 0.6) * w; s.tronco -= 0.22 * w; s.cabeca += 0.12 * w;
      if (junto) { s.bracoE -= 1.15 * w; s.bracoEz -= 0.22 * w; s.bracoDz += 0.22 * w; }
    }
    if (GRITO[i] > 0) { var g = Math.min(1, GRITO[i] / 0.5); s.tronco -= 0.35 * g; s.cabeca -= 0.6 * g; s.bracoEz += 0.6 * g; s.bracoDz -= 0.6 * g; g *= Math.sin(GRITO[i] * 47) * Math.min(1, GRITO[i]); s.cabecaY += 0.05 * g; s.tronco += 0.018 * g; s.bracoE += 0.05 * g; s.bracoD -= 0.05 * g; }   // treme cada vez mais até soltar o grito
  }

  function andarCaido(i, dt) {
    var vivo = VIDA[i] > 0, t = TEMPO[i];
    if (vivo && t > DEITADO + LEVANTA) { mudar(i, PERSEGUINDO); AX[i] = Jogador.pos.x; AZ[i] = Jogador.pos.z; IMUNE[i] = 1; RANTES[i] = RUMO[i]; VSOLTA[i] = ALTO[i] = 0; return false; }
    if (!vivo && t > SOME) { liberar(i); return true; }
    if (t < TOMBA + 0.3) { // gira para cair reto e mede a ladeira onde o tronco vai ficar
      var g = VIRA[i] - RUMO[i], frente = TOMBO[i] ? 1 : -1;
      g -= Math.round(g / DOIS_PI) * DOIS_PI; RUMO[i] += g * suave(9, dt);
      LADEIRA[i] = -frente * limitar(Math.atan2(Colisao.pisoEm(X[i] + Math.sin(RUMO[i]) * 1.1 * frente, Z[i] + Math.cos(RUMO[i]) * 1.1 * frente, PISO[i] + 0.5) - PISO[i], 1.1), -0.4, 0.4);
    }
    jeitoDe(i);
    var fundo = !vivo && t > AFUNDA ? (t - AFUNDA) * 0.12 : 0;
    if (vivo && t > DEITADO) lote.por(i, TOMBO[i] ? POSES.sobeBrucos : POSES.sobeCostas, (t - DEITADO) / LEVANTA, X[i], PISO[i], Z[i], RUMO[i], TAM[i], ajuste);
    else lote.por(i, TOMBO[i] ? POSES.brucos : POSES.costas, Math.min(2, t / TOMBA), X[i], PISO[i] - fundo, Z[i], RUMO[i], TAM[i], ajuste);
    if (t >= TOMBA && t - dt < TOMBA) { // o tronco bateu: som, respingo e poça onde ELE está, não nos pés
      var M = lote.lugares[1], o = i * 16, cx = M[o + 12] + M[o + 4] * 0.15, cz = M[o + 14] + M[o + 6] * 0.15, cy = Math.max(PISO[i], M[o + 13] - 0.12);
      Agua.onda(cx, cz, 2); Efeitos.soltar('agua', 9, cx, cy + 0.08, cz, 0, 0.7, 0, 2.2, 1); Efeitos.soltar('poeira', 5, cx, cy + 0.06, cz, 0, 0.45, 0, 1.7, 1);
      if (!vivo) { pintar(i, 0.72); if (!(dados(i).especial && dados(i).especial.poca)) Efeitos.poca(cx, cz, 0.95, SOME + 5); }
    }
    return true;
  }
  function suaveU(u) { u = limitar(u, 0, 1); return u * u * (3 - 2 * u); }

  function andarEspecial(i, dt, T, d) {
    var S = T.especial;
    if (!S) return 1;
    if (S.folegoCorre) { // corredor: corre 8 s, para 2 s para tomar ar
      if (CORRIDA[i] < 0) { CORRIDA[i] += dt; if (CORRIDA[i] >= 0) CORRIDA[i] = 0; return 0; }
      if (EST[i] === PERSEGUINDO) { CORRIDA[i] += dt; if (CORRIDA[i] > S.folegoCorre) CORRIDA[i] = -(S.folegoPara || 2); }
    } else if (S.grito) { // sirene: prepara 1,5 s à vista e chama todo mundo; não chega perto
      if (GRITO[i] < 0) GRITO[i] = Math.min(0, GRITO[i] + dt);
      else if (GRITO[i] > 0) {
        GRITO[i] += dt;
        if (GRITO[i] >= S.grito.preparo) { GRITO[i] = -S.grito.intervalo; voz('sirene-grito', 1, i); Eventos.emitir('barulho', X[i], Z[i], S.grito.raio, 'sirene'); }
        return 0;
      } else if (EST[i] === PERSEGUINDO && VE[i]) GRITO[i] = 0.001;
      if (d < S.grito.distancia && d > T.alcance) return 0;
    }
    return 1;
  }

  function atualizar(dt) {
    if (!garantir()) return;
    quadro++; vistas = 0; alertaDito -= dt; passoDito -= dt; TEMPOVIDA = (TEMPOVIDA + dt) % 3600; lote.andar(dt);
    var p = Jogador.pos, px = p.x, pz = p.z, i, j, cacam = 0;
    lerClima(); ligarBase(dt);
    if (ambienteLigado) povoar(dt, px, pz);
    andarPocas(dt, p); semSinal[1] += dt; semSinal[2] += dt;
    if (!nAtivos) { cacando = 0; if (lote.visivel) lote.mostrar(false); return; }
    if (!lote.visivel) lote.mostrar(true);
    for (i = 0; i < MAX; i++) {
      var e = EST[i];
      if (e === LIVRE) continue;
      var T = dados(i), dx = px - X[i], dz = pz - Z[i], d = Math.sqrt(dx * dx + dz * dz) + 1e-6;
      if (d > LONGE) { liberar(i); continue; }
      TEMPO[i] += dt; VISTO[i] += dt;
      DIST[i] = d;
      if (DORS[i] > 0) { DORS[i] -= dt; DOR[i] = Math.min(1, DOR[i] + dt / GOLPE_SOBE); } else if (DOR[i] > 0) DOR[i] = Math.max(0, DOR[i] - dt / GOLPE_VOLTA[DORP[i]]);
      if (MANCO[i] > 0) MANCO[i] -= dt; if (DISTRAI[i] > 0) DISTRAI[i] -= dt;
      if (TONTO[i] > 0) TONTO[i] -= dt; else if (IMUNE[i] > 0) IMUNE[i] -= dt;
      if (ATRASO[i] > 0) { ATRASO[i] -= dt; if (ATRASO[i] <= 0 && calmo(e)) { investigar(i, PX[i], PZ[i]); e = INVESTIGANDO; } }

      if (e === CAIDO) {
        escorregar(i, dt);
        if (andarCaido(i, dt)) continue;
        e = EST[i];
      }
      if (e === ATACANDO && PECA[i]) { baterNaPeca(i, T, dt); e = EST[i]; }
      else if (e === ATACANDO) {
        if (TEMPO[i] < ARMA_EM) girar(i, dx, dz, 9 * dt);                 // depois que arma o bote não acompanha mais: dá para sair do lado
        if (AUX[i] === 0 && TEMPO[i] >= PREPARO) { AUX[i] = 1; golpe(i, d); }
        else if (AUX[i] === 0 && TEMPO[i] >= ARMA_EM && TEMPO[i] - dt < ARMA_EM && d > 0.7) { EX[i] += dx / d * 2.4; EZ[i] += dz / d * 2.4; }
        if (TEMPO[i] >= T.intervalo) { mudar(i, PERSEGUINDO); AX[i] = px; AZ[i] = pz; }
      } else if (d < 30 || (d < 60 ? ((quadro + i) & 3) === 0 : (quadro + i) % 15 === 0)) {
        pensar(i, px, pz, dx, dz, d);
        if (EST[i] === LIVRE) continue;                                  // foi embora
      }
      if (temBase) { if (perigos) pisar(i, T, dt); if (EST[i] === CAIDO) continue; if (EST[i] === PERSEGUINDO || (EST[i] === INVESTIGANDO && HORDA[i] && AUX[i] < 0)) barrado(i, T, dt); }
      e = EST[i];

      var vel = e === VAGANDO ? T.velVagar * (EMBORA[i] ? 1.6 : 1) : e === INVESTIGANDO ? (HORDA[i] ? T.velPerseguir * 0.8 * tempo.corre : T.velVagar * 1.5) : e === PERSEGUINDO ? T.velPerseguir * tempo.corre : 0;
      vel *= JEITO[i] * andarEspecial(i, dt, T, d);
      if (TONTO[i] > 0) vel *= 0.1;
      if (ARAME[i] > 0 || LENTO[i] > 0) vel *= 0.5;
      if (CLARO[i]) vel *= 0.8;
      if (((quadro + i) & 7) === 0) FUNDO[i] = d < 60 ? limitar((Mundo.aguaEm(X[i], Z[i]) - PISO[i] - 0.25) / 0.55, 0, 1) : 0;
      if (FUNDO[i] > 0) vel *= 1 - 0.4 * FUNDO[i];
      if (vel > 0) vel *= tranco(i, e, dt);
      if (e === INVESTIGANDO && AUX[i] >= 0) vel = 0;                     // chegou: procura no lugar, olhando em volta
      var via = VT[i] > 0 && e !== ATACANDO, peca = !via && PECA[i] !== null;       // pela passagem achada, ou até a peça escolhida
      var tx = (via ? VX[i] : peca ? BX[i] : AX[i]) - X[i], tz = (via ? VZ[i] : peca ? BZ[i] : AZ[i]) - Z[i], dd = Math.sqrt(tx * tx + tz * tz) + 1e-6, passo = 0, mx = 0, mz = 0;
      if (vel > 0 && dd > (via ? 0.05 : e === PERSEGUINDO || peca ? T.alcance * 0.7 : 0.5)) {
        if (DESVIOT[i] > 0 && !via && !peca) { // parede na frente: contorna por um lado durante um tempo
          DESVIOT[i] -= dt;
          var c = Math.cos(DESVIO[i]), s1 = Math.sin(DESVIO[i]), nx = tx * c - tz * s1; tz = tz * c + tx * s1; tx = nx;
        }
        passo = Math.min(vel * dt, dd); if (TROPECO[i] <= 0 && HESITA[i] <= 0 && passo > 0) tropecar(i, d, passo);
        girar(i, tx, tz, (e === PERSEGUINDO ? 7 : 4) * dt);
        // anda para onde olha (faz curva, não desliza de lado)
        var frente = Math.max(0.25, (Math.sin(RUMO[i]) * tx + Math.cos(RUMO[i]) * tz) / dd);
        passo *= frente;
        mx = Math.sin(RUMO[i]) * passo; mz = Math.cos(RUMO[i]) * passo;
      } else if (e === INVESTIGANDO && AUX[i] >= 0) RUMO[i] += Math.sin(TEMPO[i] * 0.9 + i) * 0.9 * dt;
      else if (e === PERSEGUINDO && TONTO[i] <= 0) girar(i, dx, dz, 8 * dt);
      var ux = mx, uz = mz;
      if (PUXX[i] !== 0 || PUXZ[i] !== 0) { mx += PUXX[i]; mz += PUXZ[i]; PUXX[i] = PUXZ[i] = 0; }
      if (EX[i] !== 0 || EZ[i] !== 0) { mx += EX[i] * dt; mz += EZ[i] * dt; frear(i, dt); }
      // separação: não empilham, e abrem um pouco em volta do jogador
      if (d < 60) for (j = i + 1; j < MAX; j++) {
        if (EST[j] === LIVRE || EST[j] === CAIDO) continue;
        var sx = X[i] - X[j], sz = Z[i] - Z[j], s2 = sx * sx + sz * sz;
        if (s2 >= 0.72) continue;
        if (s2 < 1e-6) { sx = 0.01 * ((i & 1) ? 1 : -1); sz = 0.01; s2 = sx * sx + sz * sz; }
        var s = Math.sqrt(s2), f = (0.85 - s) * 0.5 / s * Math.min(1, 24 * dt);
        mx += sx * f; mz += sz * f;
        if (temBase && noTerreno(X[j], Z[j], 1)) { PUXX[j] -= sx * f; PUXZ[j] -= sz * f; } else { X[j] -= sx * f; Z[j] -= sz * f; }   // na base o outro anda no passo dele, com colisão: ninguém é empurrado para dentro da parede
        if (s < 0.72 && passo > 0 && d < 30) ombrada(i, j, sx / s, sz / s);
      }
      if (d < 0.62) { mx -= dx / d * (0.62 - d) * 0.5; mz -= dz / d * (0.62 - d) * 0.5; } // não entra no jogador
      if (mx !== 0 || mz !== 0) mover(i, mx, mz, ux, uz, passo, dt);

      if (e === PERSEGUINDO || e === ATACANDO) cacam++;
      desenhar(i, e, T, passo, dt);
    }
    cacando = cacam;
    lote.compor(Palco.camera);
    // gemidos: com três ou mais por perto, um dos quatro mais próximos a cada 1,2 a 3 s; sozinho, de vez em quando
    gemido -= dt;
    if (gemido <= 0) {
      var n = 0;
      for (i = 0; i < MAX; i++) if (EST[i] !== LIVRE && EST[i] !== CAIDO && DIST[i] < GEME_ATE) n++;
      gemido = n >= 3 ? 1.2 + sorte() * 1.8 : 2.5 + sorte() * 5;
      if (n) { i = oMaisPerto(Math.floor(sorte() * Math.min(4, n))); if (i >= 0) voz('afogado-gemido', EST[i] === PERSEGUINDO ? 0.8 : 0.5, i); }
    }
  }
  /** Quantos de pé estão mais perto do jogador do que `i`. */
  function posto(i) { var n = 0; for (var j = 0; j < MAX; j++) if (j !== i && EST[j] !== LIVRE && EST[j] !== CAIDO && (DIST[j] < DIST[i] || (DIST[j] === DIST[i] && j < i))) n++; return n; }
  function oMaisPerto(k) { for (var j = 0; j < MAX; j++) if (EST[j] !== LIVRE && EST[j] !== CAIDO && posto(j) === k) return j; return -1; }
  /** Quanto a velocidade varia neste instante, com média 1: a passada aos trancos, o tropeço e a hesitação já devolvida. */
  function tranco(i, e, dt) {
    var a = PULSO[TIPO[i]], v = 1;
    if (HESITA[i] > 0) { HESITA[i] -= dt; if (EST[i] === PERSEGUINDO && DIST[i] > 5) return 0; HESITA[i] = 0; }
    if (COMPENSA[i] > 0 && e === PERSEGUINDO) { COMPENSA[i] -= dt; v = 1.25; }
    if (HESITA[i] < 0 && HESITA[i] > -0.25) { v *= 0.35 - HESITA[i] * 2.6; HESITA[i] -= dt; }   // arranca aos poucos: de parado a correndo num quadro só, a canela estala
    if (TROPECO[i] > 0) v *= TROPECO[i] > TROPECA / 2 ? 0.55 : 1.45;
    if (a > 0 && MANCO[i] <= 0) v *= (1 + a * Math.cos(2 * DOIS_PI * (FASE[i] - PULSO_EM[TIPO[i]]))) / Math.sqrt(1 - a * a);
    return v;
  }
  // De vez em quando um pé prende. Nunca perto do jogador: ali o passo tem de ser previsível.
  function tropecar(i, d, passo) { if (d > 4.5 && d < 40 && passo > 0.005 && TIPO[i] !== 3 && sorte() < passo * (EST[i] === PERSEGUINDO ? 0.045 : 0.02)) TROPECO[i] = TROPECA; }
  /** Dois que se encostam: cada um é jogado para o seu lado e o mais leve cambaleia. (nx, nz) = de j para i. */
  function ombrada(i, j, nx, nz) {
    if (Math.abs(ESBARRA[i]) < 0.15) ESBARRA[i] = (nx * Math.cos(RUMO[i]) - nz * Math.sin(RUMO[i])) * 0.9;
    if (Math.abs(ESBARRA[j]) < 0.15) ESBARRA[j] = -(nx * Math.cos(RUMO[j]) - nz * Math.sin(RUMO[j])) * 0.9;
  }
  function girar(i, tx, tz, k) {
    var g = Math.atan2(tx, tz) - RUMO[i];
    g -= Math.round(g / DOIS_PI) * DOIS_PI;
    RUMO[i] += g * Math.min(1, k);
  }
  function frear(i, dt) {
    var fr = Math.max(0, 1 - (EST[i] === CAIDO ? 4.5 : 6) * dt);
    EX[i] *= fr; EZ[i] *= fr;
    if (Math.abs(EX[i]) + Math.abs(EZ[i]) < 0.02) { EX[i] = 0; EZ[i] = 0; }
  }
  function mover(i, mx, mz, ux, uz, passo, dt) {
    var ax = X[i], az = Z[i];
    if (PRESO[i] > 0.15 && EST[i] !== VAGANDO) TREPA[i] = 0.7; else if (TREPA[i] > 0) TREPA[i] -= dt;
    var trepa = TREPA[i] > 0 ? 0.36 : 0;        // barrado: levanta a perna e sobe o que tiver até uns 0,75 m (fundação, mureta)
    corpo.x = ax; corpo.y = PISO[i] + trepa; corpo.z = az; corpo.altura = 1.8 - trepa;
    Colisao.mover(corpo, mx, mz);
    corpo.altura = 1.8;
    X[i] = corpo.x; Z[i] = corpo.z;
    var piso = Colisao.pisoEm(X[i], Z[i], PISO[i] + 0.5 + trepa), degrau = PISO[i] - piso;
    if (degrau > 0.14 ? degrau < 6 : degrau < -0.14) ALTO[i] = Math.max(-0.45, ALTO[i] + degrau);
    PISO[i] = piso;
    if (passo <= 0.0001) return;
    // quis andar e quase não andou: está preso. Depois de meio segundo, tenta dar a volta.
    var andou = ((X[i] - ax) * ux + (Z[i] - az) * uz) / passo;
    if (andou < passo * 0.9 && DIST[i] < 30) { // a parede o desviou: de que lado ela está
      var lado = ((X[i] - ax - ux) * Math.cos(RUMO[i]) - (Z[i] - az - uz) * Math.sin(RUMO[i])) / passo;
      if (Math.abs(lado) > 0.12) RASPA[i] = misturar(RASPA[i], lado > 0 ? -1 : 1, 0.25);
    }
    if (andou < passo * 0.35) { PRESO[i] += dt; if (PRESO[i] > 0.5 && DESVIOT[i] <= 0 && !PECA[i] && VT[i] <= 0) { DESVIO[i] = (sorte() < 0.5 ? -1 : 1) * (1.1 + sorte() * 0.6); DESVIOT[i] = 0.8 + sorte() * 1.2; } }
    else PRESO[i] = Math.max(0, PRESO[i] - dt * 2);
  }
  // ── as peças do jogador (66-base) ────────────────────────────────────────────────────────
  // Barrado, o Afogado olha uma vez: anda de lado junto da parede (na conta, não no mundo) até 4 m para cada lado e
  // tenta passar a cada metro. Achou passagem: vai por ela. Não achou: escolhe a peça mais fraca que alcança e bate
  // até cair. São no máximo 2 escolhas por quadro; quem está atrás da fila copia a do vizinho.
  var TEIMA = 45, ESCOLHAS_POR_QUADRO = 2, LADO_MAX = 4, temBase = false, baseLigada = null, perigos = false, baseMudou = false, escolhas = 0, batidas = 0;
  var LOTES = [], armadilhas = [], farpados = 0, escadas = [], MATERIAL = Object.create(null);
  var relogioBarulho = 0, relogioFere = 0, jogadorLento = 1, jogadorPisou = 0;
  function noTerreno(x, z, m) {
    if (!temBase) return false;
    for (var k = 0, L = LOTES; k < L.length; k++) if (x > L[k].x0 - m && x < L[k].x1 + m && z > L[k].z0 - m && z < L[k].z1 + m) return true;
    return false;
  }
  function ligarBase(dt) {
    temBase = typeof Base !== 'undefined' && !!Base && !!Base.lotes && typeof Base.barrando === 'function'; escolhas = 0;
    if (!temBase) { perigos = false; return; }
    LOTES = Base.lotes;
    if (baseLigada !== Base) {
      baseLigada = Base; baseMudou = true;
      if (typeof Base.aoMudar === 'function') Base.aoMudar(function (l, p, que) { if (que !== 'ferir') baseMudou = true; if (que === 'tirar') esquecerPeca(p); });
    }
    if (baseMudou) { // só quando se constrói ou se perde peça: aqui pode alocar
      baseMudou = false; armadilhas.length = 0; escadas.length = 0; farpados = 0;
      for (var k = 0; k < LOTES.length; k++) { var P = Base.pecas(k) || []; for (var j = 0; j < P.length; j++) { var id = P[j].id; if (id === 'armadilha-de-espinhos') armadilhas.push(P[j]); else if (id === 'cerca-farpada') farpados++; else if (id === 'escada-de-madeira') escadas.push({ p: P[j], ok: 0, x0: 0, z0: 0, x1: 0, z1: 0, y: 0 }); } }
    }
    relogioBarulho -= dt;
    perigos = armadilhas.length > 0 || farpados > 0 || (typeof Estruturas !== 'undefined' && !!Estruturas.fachos && Estruturas.fachos.length > 0);
    jogadorLento = 1;
    if (perigos) ferirJogador(dt);
  }
  function soltarPeca(i) { PECA[i] = null; VT[i] = 0; GOLPES[i] = 0; }
  function esquecerPeca(p) { for (var j = 0; j < MAX; j++) if (PECA[j] === p) { PECA[j] = null; GOLPES[j] = 0; PRESO[j] = 0; } }
  function materialDe(p) { var m = MATERIAL[p.id], D; if (!m) { D = Dados.peca(p.id); m = MATERIAL[p.id] = (D && D.material) || 'madeira'; } return m; }
  /** A peça que barra a passagem dali para (ux, uz), na altura do corpo. */
  function pecaEm(i, x, z, ux, uz, dist) { var p = Base.barrando(x, z, ux, uz, dist); return p && p.vida > 0 && !(p.y > PISO[i] + 1.9 || p.y < PISO[i] - 2.6) ? p : null; }

  /** Perseguindo (ou em marcha na horda): o que fazer com o que está no caminho. */
  function barrado(i, T, dt) {
    CEGO[i] += dt; if (SEMVAO[i] > 0) SEMVAO[i] -= dt; if (SOFRENTE[i] > 0) SOFRENTE[i] -= dt;
    var p = PECA[i], tx, tz, d, q;
    if (p) {
      tx = BX[i] - X[i]; tz = BZ[i] - Z[i]; q = Math.sqrt(tx * tx + tz * tz);
      if (!(p.vida > 0) || q > 7) { soltarPeca(i); return; }
      if (q > T.alcance + 0.45) { if (PRESO[i] > 1.6) { soltarPeca(i); SOFRENTE[i] = 6; PRESO[i] = 0.2; } return; }   // a fila está cheia: bate no que tiver à frente
      if (TONTO[i] > 0) return;
      tx = AX[i] - X[i]; tz = AZ[i] - Z[i]; d = Math.sqrt(tx * tx + tz * tz) || 1;
      if (p.porta) { if (p.aberta) { soltarPeca(i); PRESO[i] = 0; return; } MEMO[i] = EST[i]; mudar(i, ATACANDO); if (sorte() < 0.25) voz('afogado-ataque', 0.5, i); return; }   // porta de prédio: bate até cair
      if (GOLPES[i] >= 3 || !pecaEm(i, X[i], Z[i], tx / d, tz / d, q + 0.7)) { soltarPeca(i); PRESO[i] = 0.2; if (GOLPES[i] < 3) return; }   // abriram a porta, ou é hora de olhar de novo
      else { MEMO[i] = EST[i]; mudar(i, ATACANDO); if (sorte() < 0.3) voz('afogado-ataque', 0.5, i); return; }
    }
    if (VT[i] > 0) {
      VT[i] -= dt; tx = VX[i] - X[i]; tz = VZ[i] - Z[i];
      if (tx * tx + tz * tz < 0.1) { if (VX2[i] === VX2[i]) { VX[i] = VX2[i]; VZ[i] = VZ2[i]; VX2[i] = NaN; } else { VT[i] = 0; PRESO[i] = 0; if (ROTA[i] > 0) pelaPorta(i); } }
      if (PRESO[i] > 0.45) { VT[i] = 0; SEMVAO[i] = 5; }
      return;
    }
    if (escadas.length && Jogador.pos.y - PISO[i] > 1.6 && SEMVAO[i] <= 0 && EST[i] === PERSEGUINDO && noTerreno(X[i], Z[i], 12) && noTerreno(Jogador.pos.x, Jogador.pos.z, 1) && acharEscada(i)) return;
    if (PRESO[i] > 0.12 && escolhas < ESCOLHAS_POR_QUADRO && noTerreno(X[i], Z[i], 2)) { escolhas++; escolher(i); return; }
    if (ROTA[i] > 0) ROTA[i] -= dt;
    if (PRESO[i] > 0.3 && escolhas < ESCOLHAS_POR_QUADRO && ROTA[i] < 9) { escolhas++; pelaPorta(i); }
  }
  // Barrado pela parede de um prédio com o jogador lá dentro: dá a volta até a porta. Fechada, arromba; aberta, entra.
  var ROTA = F(), caminho = { x: 0, z: 0, x2: NaN, z2: NaN, porta: null, junto: false };
  function pelaPorta(i) {
    var px = AX[i], pz = AZ[i], J = Jogador.pos;
    if (typeof Construcoes === 'undefined' || (px - J.x) * (px - J.x) + (pz - J.z) * (pz - J.z) > 9 || !Construcoes.caminhoAte(X[i], PISO[i] + 0.4, Z[i], J.x, J.y + 0.4, J.z, caminho)) { ROTA[i] = 0; return; }
    ROTA[i] = 10; PRESO[i] = 0; DESVIOT[i] = 0; SEMVAO[i] = 0; AUX[i] = EST[i] === PERSEGUINDO ? TEMPO[i] : AUX[i]; // sabe que ele está ali dentro
    if (caminho.porta) { PECA[i] = caminho.porta; GOLPES[i] = 0; VT[i] = 0; BX[i] = caminho.porta.x; BZ[i] = caminho.porta.z; return; }
    VT[i] = 8; VX[i] = caminho.x; VZ[i] = caminho.z; VX2[i] = caminho.x2; VZ2[i] = caminho.z2;
  }
  function pecaRumoA(i, x, z) { var dx = AX[i] - x, dz = AZ[i] - z, d = Math.sqrt(dx * dx + dz * dz) || 1; return pecaEm(i, x, z, dx / d, dz / d, Math.min(d, 9)); }
  /** O corpo cabe ali, da face para o outro lado? Vale se dali o caminho está livre, ou se a parede continua depois do vão (senão é só a quina da casa). */
  function passa(i, x, z, nx, nz, w, s) {
    corpo.x = x; corpo.y = PISO[i] + 0.36; corpo.z = z; corpo.altura = 1.44; Colisao.mover(corpo, -nx * (w + 1), -nz * (w + 1)); corpo.altura = 1.8;
    if ((x - corpo.x) * nx + (z - corpo.z) * nz <= w + 0.6 || (pecaRumoA(i, corpo.x, corpo.z) && !pecaEm(i, x - nz * s * 1.3, z + nx * s * 1.3, -nx, -nz, w + 0.5))) return false;
    VX[i] = nx ? x : corpo.x; VZ[i] = nz ? z : corpo.z; VX2[i] = corpo.x; VZ2[i] = corpo.z;
    return true;
  }
  function escolher(i) {
    var tx = AX[i] - X[i], tz = AZ[i] - Z[i], d = Math.sqrt(tx * tx + tz * tz), x = X[i], z = Z[i], y = PISO[i], nx, nz, w = 0.6, k, s, qx, qz, a, c, p, j;
    if (d < 0.05) return;
    tx /= d; tz /= d;
    var frente = pecaEm(i, x, z, tx, tz, Math.min(d, 1.5));
    if (!frente) { // barrado por gente, não por peça: entra na fila do vizinho
      for (j = 0; j < MAX; j++) if (j !== i && PECA[j] && EST[j] !== LIVRE && (X[j] - x) * (X[j] - x) + (Z[j] - z) * (Z[j] - z) < 2.6 && (BX[j] - x) * (BX[j] - x) + (BZ[j] - z) * (BZ[j] - z) < 9) { PECA[i] = PECA[j]; BX[i] = BX[j]; BZ[i] = BZ[j]; GOLPES[i] = 0; PRESO[i] = 0; return; }
      return;
    }
    // a face da peça: a do lado dele, no eixo da parede (a grade é alinhada ao mapa); estrutura solta, o eixo em que ele mais anda
    var D = Dados.peca(frente.id), parede = !!D && (D.encaixe === 'aresta' || D.encaixe === 'vao' || D.encaixe === '2-arestas');
    if (parede ? (frente.giro & 1) === 0 : Math.abs(tz) > Math.abs(tx)) { nx = 0; nz = (parede ? z > frente.z : tz < 0) ? 1 : -1; w = Math.abs(frente.z - z); } else { nz = 0; nx = (parede ? x > frente.x : tx < 0) ? 1 : -1; w = Math.abs(frente.x - x); }
    w = limitar(w, 0.36, 1.6);
    var px = -nz, pz = nx, nota = frente.vida - 8, melhor = frente, vao = 0, anda, raio = SEMVAO[i] > 0 || SOFRENTE[i] > 0 ? 0 : LADO_MAX;
    for (s = -1; s <= 1 && raio; s += 2) {
      corpo.x = x; corpo.y = y; corpo.z = z; Colisao.mover(corpo, px * s * raio, pz * s * raio);
      anda = ((corpo.x - x) * px + (corpo.z - z) * pz) * s;
      for (k = 0.5; k <= raio && k <= anda + 0.3; k += 0.5) {               // de meio em meio metro (a porta é estreita)
        a = Math.min(k, anda) * s; qx = x + px * a; qz = z + pz * a;
        p = pecaEm(i, qx, qz, -nx, -nz, w + 0.5);
        if (p && p.id.indexOf('vao') === 0) { c = (p.x - x) * px + (p.z - z) * pz; if (Math.abs(c) > anda + 0.3 || c * s < -0.6) c = NaN; } else c = p && k % 1 ? NaN : a;   // onde nada barra, pode ser o vão: testa; onde barra, só de metro em metro
        if (c === c && (!vao || k < vao) && passa(i, x + px * c, z + pz * c, nx, nz, w, s)) { vao = k; continue; }
        if (p && p !== frente && p.vida + k * 12 < nota) { nota = p.vida + k * 12; melhor = p; }
      }
    }
    GOLPES[i] = 0; PRESO[i] = 0;
    if (vao) { VT[i] = 5; PECA[i] = null; return; }
    // o ponto que ele golpeia: o mais perto da peça, e o meio dela se for porta, para caber gente em volta
    PECA[i] = melhor; d = Dados.peca(melhor.id); a = d && d.encaixe === 'vao' ? 0 : 0.75;
    BX[i] = nx ? x - nx * w : limitar(x, melhor.x - a, melhor.x + a); BZ[i] = nz ? z - nz * w : limitar(z, melhor.z - a, melhor.z + a);
  }
  /** Pé e topo da escada mais perto, para quem persegue alguém no andar de cima. A de mão eles não sobem. */
  function acharEscada(i) {
    var melhor = null, menor = 26 * 26, k, E, L, dx, dz, q, a, b, cx, cz;
    for (k = 0; k < escadas.length; k++) {
      E = escadas[k];
      if (!E.ok) { // medida uma vez, pelo próprio chão: vale para qualquer giro
        E.ok = 2; L = LOTES[E.p.lote]; if (!L) continue;
        cx = L.x0 + E.p.cx * 2 + 1; cz = L.z0 + E.p.cz * 2 + 1;
        for (q = 0; q < 4; q++) {
          dx = q === 0 ? 1 : q === 1 ? -1 : 0; dz = q === 2 ? 1 : q === 3 ? -1 : 0;
          a = Colisao.pisoEm(cx, cz, E.p.y + 2.85); b = Colisao.pisoEm(cx + dx * 2, cz + dz * 2, E.p.y + 2.85);
          if (Math.abs(a + b - 2 * E.p.y - 3) > 0.7 || Math.abs(Math.abs(b - a) - 1.5) > 0.4) continue;
          if (b > a) { E.x0 = cx - dx * 1.5; E.z0 = cz - dz * 1.5; E.x1 = cx + dx * 3.5; E.z1 = cz + dz * 3.5; } else { E.x0 = cx + dx * 3.5; E.z0 = cz + dz * 3.5; E.x1 = cx - dx * 1.5; E.z1 = cz - dz * 1.5; }
          E.y = E.p.y; E.ok = 1; break;
        }
      }
      if (E.ok !== 1 || Math.abs(E.y - PISO[i]) > 0.9) continue;
      dx = E.x0 - X[i]; dz = E.z0 - Z[i]; q = dx * dx + dz * dz; if (q < menor) { menor = q; melhor = E; }
    }
    if (!melhor) return false;
    VX[i] = melhor.x0; VZ[i] = melhor.z0; VX2[i] = melhor.x1; VZ2[i] = melhor.z1; VT[i] = 14; PRESO[i] = 0;
    return true;
  }

  /** O golpe na peça: o mesmo gesto e a mesma cadência do golpe no jogador. */
  function baterNaPeca(i, T, dt) {
    var tx = BX[i] - X[i], tz = BZ[i] - Z[i], p = PECA[i];
    if (TEMPO[i] < PREPARO) girar(i, tx, tz, 9 * dt);
    if (AUX[i] === 0 && TEMPO[i] >= PREPARO) {
      AUX[i] = 1; GOLPES[i]++;
      if (p.vida > 0 && tx * tx + tz * tz < (T.alcance + 0.9) * (T.alcance + 0.9)) ferirPeca(i, p, T, tx, tz);
    }
    if (TEMPO[i] >= T.intervalo * (0.92 + JEITO[i] * 0.08)) { mudar(i, MEMO[i] || PERSEGUINDO); if (EST[i] === INVESTIGANDO) AUX[i] = -1; }
  }
  function ferirPeca(i, p, T, tx, tz) {
    var m = materialDe(p), q = Math.sqrt(tx * tx + tz * tz) || 1, resta = p.porta ? Construcoes.ferirPorta(p, T.dano * (T.danoPecas || 1)) : Base.ferir(p, T.dano * (T.danoPecas || 1), BX[i], BZ[i], IDS[TIPO[i]]);
    batidas++; tx /= q; tz /= q;
    var y = PISO[i] + 1.0 + ((GOLPES[i] * 7 + i) % 5) * 0.12, x = BX[i] - tx * 0.12, z = BZ[i] - tz * 0.12, lado = ((i * 5 + GOLPES[i] * 3) % 7 - 3) * 0.1, caiu = !(resta > 0);
    x += tz * lado; z -= tx * lado;
    OPCOES.tom = IDS[TIPO[i]] === 'inchado' ? 0.82 : 1; OPCOES.atraso = 0; OPCOES.atras = false;
    if (DIST[i] < 60) som('bate-' + m, T.danoPecas > 1 ? 1.2 : 0.9, BX[i], BZ[i], OPCOES);
    if (DIST[i] < 32) lascar(m, x, y, z, -tx, -tz, caiu ? 3 : T.danoPecas > 1 ? 1.5 : 1);
    if (caiu) { som(m === 'madeira' ? 'quebra-madeira' : m === 'tijolo' ? 'obra-cai' : 'quebra-metal', 1, BX[i], BZ[i]); esquecerPeca(p); PECA[i] = null; Eventos.emitir('barulho', BX[i], BZ[i], 25, 'batida-na-base'); }
    else if (relogioBarulho <= 0 && DIST[i] > 4.2) { relogioBarulho = 0.7; Eventos.emitir('barulho', BX[i], BZ[i], 14, 'batida-na-base'); }   // chama os da vizinhança (colado no jogador, não: a mira mostraria como barulho dele)
  }
  /** O que voa do golpe, por cima do pó e das faíscas que a própria Base já solta em `ferir`. */
  function lascar(m, x, y, z, nx, nz, q) {
    var k, n = Math.round(2 * q);
    if (m === 'madeira') { Efeitos.soltar('lasca', n * 2, x, y, z, nx, 0.7, nz, 2.1, 0.6); if (q > 2) for (k = 0; k < 7; k++) Efeitos.capsula(x, y, z, nx * 1.5 + (sorte() - 0.5) * 3, 0.8 + sorte() * 2, nz * 1.5 + (sorte() - 0.5) * 3, 'lasca'); }
    else if (m === 'tijolo') for (k = 0; k < n; k++) Efeitos.capsula(x, y, z, nx * 1.2 + (sorte() - 0.5), 0.5 + sorte(), nz * 1.2 + (sorte() - 0.5), 'caco');
    else if (q > 2) { Efeitos.riscar(9, x, y, z, nx, 0.4, nz, 4); Efeitos.soltar('poeira', 6, x, y, z, nx, 0.4, nz, 1.6, 0.8); }
  }

  // ── arame, espinho e holofote ────────────────────────────────────────────────────────────
  /** Gasta um acionamento da armadilha; false se já não fura. `dados.usos` = quantos ainda restam. */
  function acionar(p) {
    var D = Dados.peca(p.id), f = (D && D.funcao) || UM; if (!p.dados) p.dados = {};
    if (!Number.isFinite(p.dados.usos)) p.dados.usos = f.usos || 12;
    if (p.dados.usos <= 0) return false;
    p.dados.usos--;
    if (typeof Estruturas !== 'undefined' && typeof Estruturas.mudou === 'function') Estruturas.mudou(p);
    return true;
  }
  /** A armadilha debaixo de (x, y, z), ou null. */
  function armadilhaEm(x, y, z) {
    for (var k = 0; k < armadilhas.length; k++) {
      var p = armadilhas[k], L = LOTES[p.lote]; if (!L) continue;
      var dx = x - (L.x0 + p.cx * 2 + 1), dz = z - (L.z0 + p.cz * 2 + 1);
      if (dx < 0.9 && dx > -0.9 && dz < 0.9 && dz > -0.9 && y - p.y < 0.6 && y - p.y > -0.6) return p;
    }
    return null;
  }
  function noFacho(x, y, z) {
    var F = typeof Estruturas !== 'undefined' ? Estruturas.fachos : null; if (!F) return false;
    for (var k = 0; k < F.length; k++) {
      var f = F[k], dx = x - f.x, dz = z - f.z, d2 = dx * dx + dz * dz, a = f.alcance || 30;
      if (d2 > a * a) continue;
      if (d2 < 1 || (dx * Math.sin(f.rumo) + dz * Math.cos(f.rumo)) > Math.sqrt(d2) * COS_FACHO) return true;
    }
    return false;
  }
  var COS_FACHO = Math.cos(24 * Math.PI / 180), FERE = 5;
  /** O que o Afogado `i` pisa e encosta dentro do terreno, e se está debaixo de um holofote. */
  function pisar(i, T, dt) {
    if (LENTO[i] > 0) LENTO[i] -= dt;
    if (EST[i] === CAIDO || VIDA[i] <= 0) return;
    if (((quadro + i) & 3) === 0) {
      var claro = noFacho(X[i], PISO[i], Z[i]) ? 1 : 0, p;
      if (claro !== CLARO[i]) { CLARO[i] = claro; pintar(i, claro && tempo.noite ? 1.4 : 1); }
      if (noTerreno(X[i], Z[i], 1.2)) {
        p = armadilhas.length ? armadilhaEm(X[i], PISO[i], Z[i]) : null;
        if (!p) PISOU[i] = 0;
        else if (PISOU[i] !== p.n) { // uma vez por entrada
          PISOU[i] = p.n;
          if (acionar(p)) {
            LENTO[i] = 3; som('golpe-carne', 0.8, X[i], Z[i]); Efeitos.respingo(X[i], PISO[i] + 0.35, Z[i], 0, 0, 0.5); Efeitos.soltar('lasca', 3, X[i], PISO[i] + 0.15, Z[i], 0, 1, 0, 1.6, 0.6);
            ferirEm(i, 40, 0, 0, 'pernas'); if (VIDA[i] <= 0) return;
          }
        }
        if (farpados) { p = PECA[i] && PECA[i].id === 'cerca-farpada' && Math.abs(BX[i] - X[i]) + Math.abs(BZ[i] - Z[i]) < 1.1 ? PECA[i] : pecaEm(i, X[i], Z[i], Math.sin(RUMO[i]), Math.cos(RUMO[i]), 0.62); if (p && p.id === 'cerca-farpada') { if (ARAME[i] <= 0) som('bate-arame', 0.35, X[i], Z[i]); ARAME[i] = 0.3; } }
      }
    }
    if (ARAME[i] > 0) {
      ARAME[i] -= dt; VIDA[i] -= FERE * dt;
      if (((quadro + i) & 31) === 0 && DIST[i] < 25) Efeitos.soltar('agua', 3, X[i], PISO[i] + 1, Z[i], 0, 0.4, 0, 1.2, 0.8);
      if (VIDA[i] <= 0) { VIDA[i] = 0.01; ferirEm(i, 1, 0, 0, 'arame'); }
    }
  }
  /** O jogador também: 5 por segundo no arame (e metade do passo, por `Afogados.lentoJogador`), 10 no espinho. */
  function ferirJogador(dt) {
    var c = Jogador.pos, p; relogioFere -= dt;
    if (Jogador.modo === 'veiculo' || morto() || !noTerreno(c.x, c.z, 1.2)) { jogadorPisou = 0; return; }
    if (armadilhas.length) {
      p = armadilhaEm(c.x, c.y, c.z);
      if (!p) jogadorPisou = 0; else if (jogadorPisou !== p.n) { jogadorPisou = p.n; if (acionar(p)) { som('golpe-carne', 0.8, c.x, c.z); if (typeof Sobrevivencia !== 'undefined') Sobrevivencia.ferir(10, 'espinhos', c.x, c.z); } }
    }
    if (!farpados || !(farpaEm(c, 1, 0) || farpaEm(c, -1, 0) || farpaEm(c, 0, 1) || farpaEm(c, 0, -1))) return;
    jogadorLento = 0.5;
    if (relogioFere <= 0) { relogioFere = 0.5; som('bate-arame', 0.4, c.x, c.z); if (typeof Sobrevivencia !== 'undefined') Sobrevivencia.ferir(FERE * 0.5, 'arame', c.x, c.z); }
  }
  function farpaEm(c, ux, uz) { var p = Base.barrando(c.x, c.z, ux, uz, 0.5); return !!p && p.id === 'cerca-farpada' && c.y - p.y < 1.8 && p.y - c.y < 1.6; }
  function escorregar(i, dt) {
    if (EX[i] === 0 && EZ[i] === 0) return;
    corpo.x = X[i]; corpo.y = PISO[i]; corpo.z = Z[i];
    Colisao.mover(corpo, EX[i] * dt, EZ[i] * dt);
    X[i] = corpo.x; Z[i] = corpo.z; PISO[i] = Colisao.pisoEm(X[i], Z[i], PISO[i] + 0.5);
    frear(i, dt);
  }
  function desenhar(i, e, T, passo, dt) {
    lote.sombrear(i, X[i], Z[i], dt, PISO[i]);
    sentir(i, e, passo, dt); jeitoDe(i);
    var tipo, fase, jeito = TIPO[i];
    if (e === ATACANDO) {
      // fase do golpe: braços no alto até 0,29 s, descida até bater em 0,4 s, volta
      var t = TEMPO[i];
      fase = t < ARMA_EM ? 0.32 * suaveU(t / ARMA_EM) : t < PREPARO ? 0.32 + 0.18 * (t - ARMA_EM) / (PREPARO - ARMA_EM) : 0.5 + 0.5 * Math.min(1, (t - PREPARO) / (GOLPE_VISTO - PREPARO));
      tipo = (MODO[i] & 1) ? POSES.agarrar : POSES.golpe;
      QUIETO[i] = 0;
    } else if (passo > 0.0005) {
      // a fase anda com a distância, e o corpo mais fundo (inchado) dá o passo maior: o pé não escorrega
      tipo = T.velPerseguir > 4 && e === PERSEGUINDO && VSOLTA[i] > 2.4 ? POSES.correr : MANCO[i] > 0 ? POSES.mancar : e === PERSEGUINDO || HORDA[i] ? POSES.cacar : POSES.andar;
      if (QUIETO[i] > 0.9) FASE[i] = 0;
      var p = Malhas.pousos(tipo, jeito), antes = FASE[i], d = passo / (Malhas.cicloDe(tipo, jeito) * TAM[i] * (T.escala ? T.escala[2] : 1)), x = p[0] - antes, y = p[1] - antes;
      QUIETO[i] = Math.max(0, QUIETO[i] - dt * 4);
      FASE[i] += d; FASE[i] -= Math.floor(FASE[i]); fase = FASE[i];
      x -= Math.floor(x); y -= Math.floor(y);
      if (((x > 0 && x <= d) || (y > 0 && y <= d))) {
        if (aoPisar) aoPisar(i, fase);
        if (DIST[i] < PASSO_ATE && posto(i) < 3 && (posto(i) === 0 || passoDito <= 0)) { passoDito = 0.55; voz('afogado-passo', 0.6, i); } // o mais perto sempre se ouve; os outros não viram marcha
        if (FUNDO[i] > 0.15 && DIST[i] < 22) Agua.onda(X[i], Z[i], 0.8), Efeitos.soltar('agua', 4, X[i], Mundo.aguaEm(X[i], Z[i]) + 0.03, Z[i], Math.sin(RUMO[i]) * 0.5, 0.8, Math.cos(RUMO[i]) * 0.5, 1.5, 0.8);
      }
    } else { tipo = POSES.parados[MODO[i] % POSES.parados.length]; QUIETO[i] = Math.min(1, QUIETO[i] + dt * 1.5); FASE[i] += dt * 0.3 * JEITO[i]; FASE[i] -= Math.floor(FASE[i]); fase = FASE[i]; }
    // a boca: escancara no bote, abre no berro de quem caça, e de resto geme devagar
    var quer = e === ATACANDO ? (TEMPO[i] < PREPARO + 0.12 ? 1 : 0.35) : e === PERSEGUINDO ? 0.42 + 0.2 * Math.sin(TEMPO[i] * 5 + i) : 0.12 + 0.12 * Math.sin(TEMPO[i] * 1.1 + i * 2.1);
    lote.boca[i] += (quer - lote.boca[i]) * Math.min(1, dt * (e === ATACANDO ? 16 : 6));
    lote.por(i, tipo, fase, X[i], PISO[i] + ALTO[i], Z[i], RUMO[i], TAM[i], ajuste);
  }

  // ── consultas: tiro, golpe, mira ─────────────────────────────────────────────────────────
  // As partes saem das MATRIZES desenhadas (cabeça e tronco): agachado, inclinado ou caído, a bala acerta
  // o que se vê. Cabeça = esfera; tronco e pernas = cápsulas.
  /** Raio contra a cápsula (a → b, raio r). Devolve a distância de entrada, ou -1. */
  function capsula(ox, oy, oz, dx, dy, dz, ax, ay, az, bx, by, bz, r) {
    var ux = bx - ax, uy = by - ay, uz = bz - az, wx = ox - ax, wy = oy - ay, wz = oz - az;
    var b = dx * ux + dy * uy + dz * uz, c = ux * ux + uy * uy + uz * uz, d = dx * wx + dy * wy + dz * wz, e = ux * wx + uy * wy + uz * wz;
    var D = c - b * b, s = c > 1e-9 ? limitar(D > 1e-9 ? (e - b * d) / D : 0, 0, 1) : 0, t = b * s - d;
    if (t < 0) { t = 0; s = c > 1e-9 ? limitar(e / c, 0, 1) : 0; }
    var qx = wx + dx * t - ux * s, qy = wy + dy * t - uy * s, qz = wz + dz * t - uz * s, q2 = qx * qx + qy * qy + qz * qz;
    if (q2 > r * r) return -1;
    return Math.max(0, t - Math.sqrt(r * r - q2));
  }
  /** Primeiro Afogado no raio (direção unitária) até `alcance`. saida = { id, dist, parte, x, y, z } ou null. */
  function raio(ox, oy, oz, dx, dy, dz, alcance, saida) {
    if (!lote || !nAtivos) return null;
    var C = lote.lugares[0], T = lote.lugares[1], melhor = alcance, quem = -1, parte = '';
    for (var i = 0; i < MAX; i++) {
      if (EST[i] === LIVRE || VIDA[i] <= 0) continue;
      var rx = X[i] - ox, ry = PISO[i] + 0.9 - oy, rz = Z[i] - oz, t = rx * dx + ry * dy + rz * dz;
      if (t < -1.6 || t - 1.6 > melhor) continue;
      if (rx * rx + ry * ry + rz * rz - t * t > 3.6) continue;
      var o = i * 16, e = TAM[i], larg = (dados(i).escala || UM)[0];
      // coluna 1 da matriz = para onde é "cima" naquela parte (já com o tamanho)
      var hx = C[o + 12] + C[o + 4] * 0.17, hy = C[o + 13] + C[o + 5] * 0.17, hz = C[o + 14] + C[o + 6] * 0.17;
      t = capsula(ox, oy, oz, dx, dy, dz, hx, hy, hz, hx + C[o + 4] * 0.05, hy + C[o + 5] * 0.05, hz + C[o + 6] * 0.05, 0.155 * e);
      if (t >= 0 && t < melhor) { melhor = t; quem = i; parte = 'cabeca'; }
      var bx = T[o + 12], by = T[o + 13], bz = T[o + 14];
      t = capsula(ox, oy, oz, dx, dy, dz, bx, by, bz, bx + T[o + 4] * 0.46, by + T[o + 5] * 0.46, bz + T[o + 6] * 0.46, 0.215 * e * larg);
      if (t >= 0 && t < melhor) { melhor = t; quem = i; parte = 'tronco'; }
      t = capsula(ox, oy, oz, dx, dy, dz, X[i], PISO[i] + ALTO[i] + 0.12, Z[i], bx, by - 0.12, bz, 0.17 * e * larg);
      if (t >= 0 && t < melhor) { melhor = t; quem = i; parte = 'pernas'; }
    }
    if (quem < 0) return null;
    saida.id = quem; saida.dist = melhor; saida.parte = parte;
    saida.x = ox + dx * melhor; saida.y = oy + dy * melhor; saida.z = oz + dz * melhor;
    return saida;
  }
  var UM = [1, 1, 1];

  /** O vivo mais central num cone de `cone` radianos em volta do raio, com a linha livre até o jogador. */
  function alvoNaMira(ox, oy, oz, dx, dy, dz, cone, alcance, px, pz, saida) {
    if (!lote || !nAtivos) return false;
    var T = lote.lugares[1], melhor = Math.cos(cone), quem = -1, mx = 0, my = 0, mz = 0;
    for (var i = 0; i < MAX; i++) {
      if (EST[i] === LIVRE || EST[i] === CAIDO) continue;
      var o = i * 16, ax = T[o + 12] + T[o + 4] * 0.36, ay = T[o + 13] + T[o + 5] * 0.36, az = T[o + 14] + T[o + 6] * 0.36;
      var qx = ax - px, qz = az - pz;
      if (qx * qx + qz * qz > alcance * alcance) continue;
      var vx = ax - ox, vy = ay - oy, vz = az - oz, L = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1, c = (vx * dx + vy * dy + vz * dz) / L;
      if (c > melhor && (ax - px) * dx + (az - pz) * dz > 0) { melhor = c; quem = i; mx = ax; my = ay; mz = az; }
    }
    if (quem < 0) return false;
    var ey = Jogador.pos.y + 1.45, wx = mx - px, wy = my - ey, wz = mz - pz, W = Math.sqrt(wx * wx + wy * wy + wz * wz) || 1;
    if (W > 1 && Colisao.raio(px, ey, pz, wx / W, wy / W, wz / W, W - 0.3, bateu)) return false;
    saida.id = quem; saida.x = mx; saida.y = my; saida.z = mz; saida.dist = W;
    return true;
  }

  /** Ids (até 3, do mais perto ao mais longe) dentro do arco de um golpe. (fx, fz) unitário. */
  function noArco(px, py, pz, fx, fz, alcance, cos, ids) {
    var n = 0, r = alcance + 0.2, ultimo = -1;
    for (var k = 0; k < ids.length; k++) {
      var melhor = -1, menor = 1e9;
      for (var i = 0; i < MAX; i++) {
        if (EST[i] === LIVRE || VIDA[i] <= 0 || Math.abs(PISO[i] - py) > 1.3) continue;
        var dx = X[i] - px, dz = Z[i] - pz, d = Math.sqrt(dx * dx + dz * dz);
        if (d > r || (d > 0.35 && (dx * fx + dz * fz) / d < cos)) continue;
        if (d < menor && (d > ultimo || k === 0)) { menor = d; melhor = i; }
      }
      if (melhor < 0) break;
      ids[n++] = melhor; ultimo = menor;
    }
    return n;
  }
  /** Posição dos pés do vivo `i`. false se não há ninguém. */
  function lugar(i, saida) {
    if (i < 0 || i >= MAX || EST[i] === LIVRE || VIDA[i] <= 0) return false;
    saida.x = X[i]; saida.y = PISO[i]; saida.z = Z[i];
    return true;
  }
  /** Está de costas para quem vem de (px, pz) e não sabe dele? (golpe furtivo) */
  function desprevenido(i, px, pz) {
    if (!calmo(EST[i])) return false;
    var dx = X[i] - px, dz = Z[i] - pz, d = Math.sqrt(dx * dx + dz * dz) || 1;
    return (Math.sin(RUMO[i]) * dx + Math.cos(RUMO[i]) * dz) / d > 0.3;
  }
  /** Empurra o corpo do jogador para fora de quem está de pé. Devolve se empurrou. */
  function afastar(c, dt) {
    var tocou = false;
    if (!nAtivos) return false;
    for (var i = 0; i < MAX; i++) {
      if (EST[i] === LIVRE || EST[i] === CAIDO || Math.abs(PISO[i] - c.y) > 1.5) continue;
      var dx = c.x - X[i], dz = c.z - Z[i], d2 = dx * dx + dz * dz;
      if (d2 >= 0.36 || d2 < 1e-6) continue;
      var d = Math.sqrt(d2), f = (0.6 - d) / d * Math.min(1, 12 * dt);
      c.x += dx * f; c.z += dz * f; tocou = true;
    }
    return tocou;
  }

  function novaPartida() {
    garantir(); limpar();
    semSinal[1] = semSinal[2] = 0; jogadorLento = 1; jogadorPisou = 0; batidas = 0; baseMudou = true;
    partidas++; quadro = 0; relogio = 0; gemido = 3;
    sorte = Sorte.de(Mundo.semente, 62, partidas);
  }

  function descartar() {
    limpar();
    if (lote) { lote.descartar(); lote = null; }
  }

  Sistemas.registrar({
    nome: 'afogados', ordem: 62,
    iniciar: function () { garantir(); },
    novaPartida: novaPartida,
    atualizar: atualizar,
    salvar: function () {},        // Afogados não são salvos: renascem pela densidade da zona
    carregar: function () { novaPartida(); },
    descartar: descartar,
  });

  if (window.__PULSY_TEST__) {
    var contaDanos = 0, contaMortos = 0, maxVistas = 0;
    Eventos.ouvir('dano-jogador', function (q, x, z, tipo) { if (IDS.indexOf(tipo) >= 0) contaDanos++; });
    Eventos.ouvir('afogado-morto', function () { contaMortos++; });
    window.__PULSY_TEST__.afogados = {
      danos: function () { return contaDanos; },
      mortos: function () { return contaMortos; },
      surgir: function (tipo, n, x, z) { return surgir(tipo, n, x, z); },
      /** Um só, no ponto exato, olhando para `rumo`, no estado pedido (nome). */
      plantar: plantar, por: function (tipo, x, z, rumo, estado, modo) { var i = criar(tipo, x, z, NOMES.indexOf(estado || 'parado')); if (i >= 0) { MODO[i] = modo || 0; RUMO[i] = rumo || 0; JEITO[i] = 1; TAM[i] = 1; pintar(i, 1); if (EST[i] === PARADO) AUX[i] = 1e6; AX[i] = Jogador.pos.x; AZ[i] = Jogador.pos.z; RANTES[i] = RUMO[i]; lote.saltar(i); jeitoDe(i); lote.por(i, POSES.parados[MODO[i] % POSES.parados.length], 0, X[i], PISO[i], Z[i], RUMO[i], 1); } return i; },
      horda: function (x, z, n, direcao) { return surgirHorda(x, z, n, direcao); },
      lista: function () {
        var l = [];
        for (var i = 0; i < MAX; i++) if (EST[i] !== LIVRE) l.push({ id: i, tipo: IDS[TIPO[i]], x: X[i], y: PISO[i], z: Z[i], rumo: RUMO[i], estado: NOMES[EST[i]], vida: VIDA[i], tonto: TONTO[i] > 0, tempo: TEMPO[i], brucos: !!TOMBO[i] });
        return l;
      },
      cabeca: function (i) { var C = lote.lugares[0], o = i * 16; return [C[o + 12] + C[o + 4] * 0.19, C[o + 13] + C[o + 5] * 0.19, C[o + 14] + C[o + 6] * 0.19]; },
      tronco: function (i) { var C = lote.lugares[1], o = i * 16; return [C[o + 12] + C[o + 4] * 0.3, C[o + 13] + C[o + 5] * 0.3, C[o + 14] + C[o + 6] * 0.3]; },
      vistasPorQuadro: function () { maxVistas = Math.max(maxVistas, vistas); return vistas; },
      ferir: function (id, dano, dx, dz, parte, derruba, forca) { return ferirEm(id, dano, dx, dz, parte, derruba, forca); },
      limpar: limpar,
      aoPisar: function (fn) { aoPisar = fn; },
      loteTodo: function () { return lote; },
      /** O que o corpo sente (testar-animacao.mjs) e como provocar cada coisa. */
      corpo: function (i) { return { olha: OLHA[i], hesita: HESITA[i], tropeco: TROPECO[i], esbarra: ESBARRA[i], raspa: RASPA[i], distrai: DISTRAI[i], alto: ALTO[i], fundo: FUNDO[i], v: VSOLTA[i], fase: FASE[i] }; },
      tropecar: function (i) { TROPECO[i] = TROPECA; }, andar: function (i, x, z) { mudar(i, VAGANDO); AX[i] = x; AZ[i] = z; },
      barulho: function (x, z, raio) { Eventos.emitir('barulho', x, z, raio, 'teste'); },
      ambiente: function (liga) { ambienteLigado = !!liga; },
      /** Um clima de mentira ({ noite, chuva, estado, lanterna }) no lugar do de verdade; null desfaz. */
      clima: function (c) { climaFalso = c; lerClima(); return { visao: tempo.visao, ouve: tempo.ouve, corre: tempo.corre, alvos: DENSIDADE.map(function (q, n) { var z = Mundo.zona; Mundo.zona = function () { return n; }; q = densidadeEm(0, 0); Mundo.zona = z; return q; }) }; },
      perto: perto, bando: contarBando, levar: levar, dispersar: dispersar, abrirVagas: abrirVagas, limitarAmbiente: function (n) { ambienteAte = n; }, semSinal: function (b) { return semSinal[b]; },
      peca: function (i) { return { n: PECA[i] ? PECA[i].n : 0, bx: BX[i], bz: BZ[i], via: VT[i] > 0 ? [VX[i], VZ[i], VX2[i], VZ2[i]] : null, cego: CEGO[i], arame: ARAME[i], lento: LENTO[i], claro: CLARO[i], bando: BANDO[i], preso: PRESO[i], vida: VIDA[i], embora: EMBORA[i] }; },
      passo: atualizar, podeSurgir: podeSurgir, mirar: function (i, x, z) { AX[i] = x; AZ[i] = z; },
      batidas: function () { return batidas; }, lentoJogador: function () { return jogadorLento; },
      lote: function () { return { partes: lote ? lote.partes : 0, capacidade: lote ? lote.capacidade : 0, visivel: !!(lote && lote.visivel), ativos: nAtivos, desenhados: lote && lote.visivel ? lote.desenhados : 0 }; },
    };
  }

  /** Onde cada um encosta no chão, para o 65-sombras: em pé, sob os pés; caído, sob o tronco. */
  function assentar(fn) {
    if (!lote || !nAtivos) return;
    var M = lote.lugares[1];
    for (var i = 0; i < MAX; i++) {
      if (EST[i] === LIVRE) continue;
      var o = i * 16, deitado = limitar(1 - (M[o + 13] - PISO[i] - 0.25) / 0.6, 0, 1), some = VIDA[i] <= 0 ? limitar((SOME - TEMPO[i]) / 2, 0, 1) : 1;
      fn(X[i] + (M[o + 12] - X[i]) * deitado, PISO[i], Z[i] + (M[o + 14] - Z[i]) * deitado, (0.56 + 0.3 * deitado) * TAM[i], some);
    }
  }

  /** Um Afogado de cena: parado no ponto exato, olhando para `rumo`, até ouvir ou ver alguém. Devolve a vaga ou -1. */
  function plantar(tipo, x, z, rumo, y) {
    var i = criar(tipo, x, z, PARADO); if (i < 0) return -1;
    RUMO[i] = RANTES[i] = rumo || 0; AUX[i] = 1e6; if (Number.isFinite(y)) PISO[i] = y; JEITO[i] = 1; lote.saltar(i);
    lote.por(i, POSES.parados[MODO[i] % POSES.parados.length], FASE[i], X[i], PISO[i], Z[i], RUMO[i], TAM[i]); return i;
  }
  return {
    plantar: plantar, /** Está vivo e na vaga i? */ vivo: function (i) { return i >= 0 && EST[i] !== LIVRE && VIDA[i] > 0; }, assentar: assentar, /** 'andarilho' | 'corredor' | … de quem está na vaga i. */ tipoDe: function (i) { return IDS[TIPO[i]]; },
    /** Já vem vendo o jogador, esteja onde estiver (a crista da represa, na sirene). */
    acordar: function (i) { if (i >= 0 && EST[i] !== LIVRE && VIDA[i] > 0) avistar(i, Jogador.pos.x, Jogador.pos.z); },
    /** Some com quem está nesta caixa do mapa (a galeria que desaba). */
    varrerCaixa: function (x0, x1, z0, z1) { for (var i = 0; i < MAX; i++) if (EST[i] !== LIVRE && X[i] > x0 && X[i] < x1 && Z[i] > z0 && Z[i] < z1) liberar(i); },
    distrair: distrair, perto: perto, ferirEm: ferirEm, surgir: surgir, surgirHorda: surgirHorda, limpar: limpar, tipos: TIPOS,
    raio: raio, alvoNaMira: alvoNaMira, noArco: noArco, lugar: lugar, desprevenido: desprevenido, afastar: afastar,
    levar: levar, contarBando: contarBando, bandoLonge: bandoLonge, rumarBando: rumarBando, dispersar: dispersar, abrirVagas: abrirVagas,
    /** Há quantos segundos ninguém do bando vê o jogador. Zere com `ouviuBando(b)`. */
    semSinal: function (b) { return semSinal[b] || 0; }, ouviuBando: function (b) { semSinal[b] = 0; },
    /** O surgimento de ambiente para em `n` (o resto das vagas é da horda); sem número, volta ao teto. */
    limitarAmbiente: function (n) { ambienteAte = Number.isFinite(n) ? limitar(n, 0, MAX) : MAX; },
    /** 0,5 com o jogador agarrado no arame farpado, senão 1: o Jogador multiplica a velocidade. */
    get lentoJogador() { return jogadorLento; }, /** golpes em peças nesta partida */ get batidas() { return batidas; },
    porPerto: function (r) { for (var i = 0, p = Jogador.pos; i < MAX; i++) if (EST[i] !== LIVRE && VIDA[i] > 0 && (X[i] - p.x) * (X[i] - p.x) + (Z[i] - p.z) * (Z[i] - p.z) < r * r) return true; return false; },
    get ativos() { return nAtivos; }, get perseguindo() { return cacando; },
  };
})();
