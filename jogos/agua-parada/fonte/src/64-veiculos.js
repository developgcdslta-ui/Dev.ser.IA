// Veículos: achar, entrar, ligar, dirigir, bater, abastecer, consertar e largar bicicleta, moto, sedã e picape.
// Números: plano 30 §8 (a tabela é ativos/dados/veiculos.json); lugares: plano 20 §7.1; câmera: plano 40 §1.3.
//
// Quem dirige o corpo do jogador aqui é este módulo: `Jogador.entregar(dono)` passa a vez e `Jogador.receber()`
// a devolve (veja o bloco [VEÍCULOS] em 50-jogador.js). O desenho é de 61-veiculo-visual.js e o som, de 23-som-motor.js.
//
// Física em passo fixo de 1/60 s, com a posição do quadro misturada entre os dois últimos passos: dirigir a 20 ou a 60
// quadros por segundo dá o mesmo caminho. Rumo 0 olha para +Z; positivo vira para a esquerda (+X).
var Veiculos = (function () {
  var H = 1 / 60, G9 = 9.8, TAU = Math.PI * 2;
  // [id, x, z, rumo, estado ('ok' | 'seco' | 'quebrado' | 'cenario'), peças que faltam, tinta, chave, o que fica no chão por perto]
  var FIXOS = [
    ['bicicleta', -548, 676, 1.9, 'ok', [], 0x3f6f86],
    ['sedan', -736, 702, 0, 'cenario', [], 0xffffff],                                    // o do comboio é cenário: nunca anda
    ['sedan', -470, 626, 0.6, 'quebrado', ['pneu'], 0xb9b196, '', [['pneu', 1], ['chave-inglesa', 1]]],
    ['bicicleta', -154, 58, 0.4, 'ok', [], 0x7d3a2c],
    ['moto', -262, 228, 1.3, 'seco', [], 0xa8321f, '', [['gasolina', 3], ['mangueira', 1]]],
    ['moto', -440, -158, 2.4, 'quebrado', ['kit-de-reparo-de-veiculo'], 0x2f5a3c],
    ['sedan', 149, 176, 1.3, 'seco', [], 0x3e5b73, 'chave-do-sedan', [['chave-do-sedan', 1], ['gasolina', 4]]],
    ['sedan', 557, 123.6, 1.5, 'quebrado', ['bateria'], 0xc9cac4],
    ['moto', 473, -126, 0.2, 'ok', [], 0xc7bda6],
    ['picape', 547, 791.5, 1.3, 'quebrado', ['bateria', 'pneu'], 0x8c8f7c, 'chave-da-picape', [['chave-da-picape', 1]]],
    ['picape', 770, -350, 0.3, 'seco', [], 0x5c6a4a],
    ['sedan', -512, -572, 2.2, 'seco', [], 0x7a3b30],
  ];
  var BOMBAS = [[-560, 684, 20], [544, -18, 40], [499, 716, 80], [760, -360, 40], [-694, 526, 5]];   // x, z, litros
  var CORES_TANQUE = 0.3;
  var T = {
    'pt-BR': { entrar: 'Entrar', montar: 'Montar', levantar: 'Levantar', malas: 'Porta-malas', cacamba: 'Caçamba', abastecer: 'Abastecer', consertar: 'Consertar', pneu: 'Trocar pneu', bateria: 'Pôr bateria', bombear: 'Bombear', parar: 'Parar', defeito: 'Ver defeito', bagageiro: 'Bagageiro', sifao: 'Tirar gasolina', desmonte: 'Desmontar carro', tanqueSeco: 'Tanque vazio', noChao: 'O que não coube ficou no chão',
      semComb: 'Sem gasolina. Encha na bomba de um posto, ou tire de um carro parado com uma mangueira.', morto: 'O motor morreu. Precisa de conserto.', semChave: 'Trancado. A chave deve estar por perto.', faltaPneu: 'Falta um pneu. Precisa de pneu e chave inglesa.', faltaBateria: 'Sem bateria. Precisa de uma bateria.', faltaKit: 'Motor aberto. Precisa de kit de reparo e chave inglesa.',
      furou: 'O pneu furou', semLugar: 'Não dá para sair aqui', bombaVazia: 'A bomba está seca', nadaEncher: 'Nada para encher por aqui', reserva: 'Combustível na reserva', malasVazio: 'Nada aqui', secou: 'O tanque secou', afogou: 'A água apagou o motor', cancelado: 'Interrompido', pular: 'Pular', sair: 'Sair', cheio: 'Tanque cheio', kmh: 'km/h', comb: 'Comb.', dano: 'Estado', forte: 'Forte', maos: 'Freio' },
    en: { entrar: 'Get in', montar: 'Ride', levantar: 'Pick up', malas: 'Trunk', cacamba: 'Bed', abastecer: 'Refuel', consertar: 'Repair', pneu: 'Change tire', bateria: 'Fit battery', bombear: 'Pump', parar: 'Stop', defeito: 'Inspect', bagageiro: 'Rack', sifao: 'Siphon gasoline', desmonte: 'Strip car', tanqueSeco: 'The tank is empty', noChao: 'What did not fit is on the ground',
      semComb: 'Out of fuel. Use a station pump, or siphon a parked car with a hose.', morto: 'The engine is dead. It needs repair.', semChave: 'Locked. The key must be nearby.', faltaPneu: 'Missing a tire. Needs a tire and a wrench.', faltaBateria: 'No battery. Needs a battery.', faltaKit: 'Engine open. Needs a repair kit and a wrench.',
      furou: 'Flat tire', semLugar: 'No room to get out', bombaVazia: 'The pump is dry', nadaEncher: 'Nothing to fill here', reserva: 'Low fuel', malasVazio: 'Nothing here', secou: 'The tank ran dry', afogou: 'Water killed the engine', cancelado: 'Interrupted', pular: 'Jump', sair: 'Get out', cheio: 'Tank full', kmh: 'km/h', comb: 'Fuel', dano: 'State', forte: 'Hard', maos: 'Brake' },
    es: { entrar: 'Entrar', montar: 'Montar', levantar: 'Levantar', malas: 'Maletero', cacamba: 'Caja', abastecer: 'Repostar', consertar: 'Reparar', pneu: 'Cambiar rueda', bateria: 'Poner batería', bombear: 'Bombear', parar: 'Parar', defeito: 'Ver avería', bagageiro: 'Portaequipajes', sifao: 'Sacar gasolina', desmonte: 'Desmontar coche', tanqueSeco: 'Tanque vacío', noChao: 'Lo que no cupo quedó en el suelo',
      semComb: 'Sin gasolina. Llena en un surtidor, o saca de un coche parado con una manguera.', morto: 'El motor murió. Necesita reparación.', semChave: 'Cerrado. La llave debe estar cerca.', faltaPneu: 'Falta una rueda. Necesita rueda y llave inglesa.', faltaBateria: 'Sin batería. Necesita una batería.', faltaKit: 'Motor abierto. Necesita kit de reparación y llave inglesa.',
      furou: 'Rueda pinchada', semLugar: 'No hay sitio para salir', bombaVazia: 'El surtidor está seco', nadaEncher: 'Nada que llenar aquí', reserva: 'Combustible en reserva', malasVazio: 'Nada aquí', secou: 'El tanque se secó', afogou: 'El agua apagó el motor', cancelado: 'Interrumpido', pular: 'Saltar', sair: 'Salir', cheio: 'Tanque lleno', kmh: 'km/h', comb: 'Comb.', dano: 'Estado', forte: 'Fuerte', maos: 'Freno' },
  };
  function t(k) { return (T[IDIOMA] || T['pt-BR'])[k]; }
  function som(n, v, x, z, op) { if (typeof Som !== 'undefined' && Som.tocar) Som.tocar(n, v, x, z, op); }
  function conta(id) { return typeof Inventario !== 'undefined' ? Inventario.conta(id) : 0; }
  function aviso(s, seg) { if (typeof Hud !== 'undefined' && Hud.aviso) Hud.aviso(s, seg || 3); }
  var escuroDeProva = -1;
  function escuro() {
    if (escuroDeProva >= 0) return escuroDeProva; if (typeof Clima === 'undefined') return 0; var e = Number.isFinite(Clima.escuro) ? Clima.escuro : 0; return Math.max(e, Clima.noite ? 0.9 : 0, Clima.chuva > 0.3 ? 0.5 : 0); }

  var frota = [], litros = [], sorteio = Sorte.de(64, 9, 3), relogio = 0;

  // ── um veículo ───────────────────────────────────────────────────────────────────────────
  function novo(i) {
    var F = FIXOS[i], D = Dados.veiculo(F[0]), ok = F[4] === 'ok', V = {
      i: i, id: F[0], D: D, carro: F[0] === 'sedan' || F[0] === 'picape', x: F[1], z: F[2], y: 0, rumo: F[3], ax: F[1], ay: 0, az: F[2], ar: F[3], // a* = o passo anterior
      vx: 0, vz: 0, vy: 0, giro: 0, dir: 0, arfa: 0, rola: 0, inclina: 0, aInclina: 0, noAr: false, voo: 0, vf: 0, vl: 0, acelera: 0,
      comb: F[4] === 'quebrado' ? D.tanque * 0.1 : ok ? D.tanque * CORES_TANQUE : 0, vida: D.vida * (F[4] === 'quebrado' ? 0.4 : 0.7), falta: F[5].slice(), furado: false, tombado: false, aberto: !F[7], chave: F[7] || '',
      motor: false, partida: 0, engasgo: 0, proxEngasgo: 8, rot: 0, marcha: 0, troca: 0, posto: false, mexido: false, achado: false, caixa: 0, itens: null, espera: 1, solo: 'asfalto', fator: 1, gasto: 1, aderencia: 10, soloEm: 0, re: 0, preso: 0, derrapa: 0, bateu: 0, faisca: 0, poeira: 0, fuma: 0,
      my: 0, vmy: 0, ma: 0, vma: 0, mr: 0, vmr: 0, pedal: 0, porta: 0, malas: 0, malasQuer: 0, varre: 0, limpa: 0, baque: 0, travada: 0, agua: 0, longe: 1e9, cenario: F[4] === 'cenario',
    };
    V.G = Malhas.dirigivel(V.id, 2);
    var r = V.carro ? V.G.largura / 2 - 0.03 : 0.27, m = V.G.comprimento / 2 - r, meio = (V.G.capo + V.G.malas) / 2;
    V.raio = r; V.bolas = V.carro ? [meio + m, meio - m, meio] : [meio + m, meio - m, meio];
    // 1,83 = quanto demora o arranco que perde força com a velocidade até passar de 95% da máxima
    V.forca = 1.83 * D.velMax / D.acel;
    V.Q = { id: V.id, x: 0, y: 0, z: 0, rumo: 0, arfaChao: 0, rolaChao: 0, inclina: 0, corpoY: 0, corpoArfa: 0, corpoRola: 0, dir: 0, guidao: 0, roda: [0, 0, 0, 0], gira: [0, 0, 0, 0], some: [0, 0, 0, 0], porta: 0, malas: 0, varre: 0, limpa: 0, pedal: 0, tinta: F[6], ferrugem: 0.3, barro: 0.5, estrago: 0, farol: 0, freio: 0, painel: 0, re: 0, primeira: false, alto: 0 };
    return V;
  }
  function pronto(V) { return !V.falta.length && V.vida > 0 && (!V.D.tanque || V.comb > 0); }
  function capa(x, z) { return typeof Estradas !== 'undefined' && Estradas.capa ? Estradas.capa(x, z) : 0; }
  function vel(V) { return Math.sqrt(V.vx * V.vx + V.vz * V.vz); }

  // ── chão ─────────────────────────────────────────────────────────────────────────────────
  function lerSolo(V) {
    var e = typeof Estradas !== 'undefined' ? Estradas.tipoEm(V.x, V.z) : 'rua', D = V.D;
    V.solo = e === 'rodovia' || e === 'rua' ? 'asfalto' : e === 'terra' ? 'terra' : 'capim';
    if (typeof Construcoes !== 'undefined' && Construcoes.dentro && V.solo === 'capim' && Construcoes.dentro(V.x, V.y + 1, V.z)) V.solo = 'asfalto';
    V.fator = V.solo === 'asfalto' ? 1 : V.solo === 'terra' ? D.terra : D.foraDaEstrada;
    V.gasto = V.solo === 'asfalto' ? 1 : V.solo === 'terra' ? 1.2 : 1.5;
    V.aderencia = V.solo === 'asfalto' ? 10.5 : V.solo === 'terra' ? 7.2 : 5.8;
    if (typeof Clima !== 'undefined') V.aderencia *= Clima.chuva > 0.8 ? 0.6 : 1 - 0.25 * Math.max(Clima.molhado || 0, Clima.chuva > 0.1 ? 1 : 0);   // pista molhada 0,75; tempestade 0,6
    V.agua = typeof Mundo.aguaEm === 'function' ? Math.max(0, Mundo.aguaEm(V.x, V.z) - V.y) : 0;
  }
  var alt = [0, 0, 0, 0];
  /** Altura do chão embaixo de cada roda; inclinações em `pl`. */
  var pl = { y: 0, arfa: 0, rola: 0 };
  function assentar(V, x, z, rumo, y) {
    var R = V.G.rodas, s = Math.sin(rumo), c = Math.cos(rumo), i, r, n = R.length, teto = y + 0.55, soma = 0;
    for (i = 0; i < n; i++) { r = R[i]; alt[i] = Colisao.pisoEm(x + c * r.x + s * r.z, z - s * r.x + c * r.z, teto); soma += alt[i]; }
    if (n === 4) { pl.arfa = Math.atan2((alt[0] + alt[1] - alt[2] - alt[3]) / 2, V.G.eixos); pl.rola = Math.atan2((alt[0] + alt[2] - alt[1] - alt[3]) / 2, V.G.bitola); pl.y = soma / 4 - Math.sin(pl.arfa) * (R[0].z + R[2].z) / 2; }
    else { pl.arfa = Math.atan2(alt[0] - alt[1], V.G.eixos); pl.rola = 0; pl.y = soma / 2 - Math.sin(pl.arfa) * (R[0].z + R[1].z) / 2; }
    return pl;
  }

  // ── batida ───────────────────────────────────────────────────────────────────────────────
  // Três círculos ao longo do veículo, cada um levado por `Colisao.mover` do lugar de antes ao de agora: por isso nunca
  // atravessa. O que cada um foi empurrado vira deslizar e girar; o que não coube volta ao último lugar bom.
  var bola = { x: 0, y: 0, z: 0, raio: 1, altura: 1.3 }, choque = { v: 0, nx: 0, nz: 0, x: 0, z: 0 };
  function colidir(V, x0, z0, r0) {
    var s0 = Math.sin(r0), c0 = Math.cos(r0), volta, i, tocou = false, nx = 0, nz = 0, empurrou = 0, px = V.x, pz = V.z;
    bola.raio = V.raio; choque.v = 0;
    if (V.caixa) Colisao.esconder(V.caixa, true);
    for (volta = 0; volta < 4; volta++) {
      var s = Math.sin(V.rumo), c = Math.cos(V.rumo), pior = 0.0008, dx = 0, dz = 0, o = 0, torce = 0;
      for (i = 0; i < V.bolas.length; i++) {
        var b = V.bolas[i], ax = x0 + s0 * b, az = z0 + c0 * b, tx = V.x + s * b, tz = V.z + c * b;
        bola.x = ax; bola.z = az; bola.y = V.y + Math.sin(V.arfa) * b - 0.12;
        Colisao.mover(bola, tx - ax, tz - az);
        var ex = bola.x - tx, ez = bola.z - tz, e = Math.sqrt(ex * ex + ez * ez);
        torce += (ex * c - ez * s) * b;
        if (e > pior) { pior = e; dx = ex; dz = ez; o = b; }
      }
      if (pior <= 0.001) break;
      tocou = true;
      if (volta === 3) { if (pior > 0.03) { V.x = x0; V.z = z0; V.rumo = r0; V.giro = 0; V.vx *= 0.3; V.vz *= 0.3; } break; }
      var m = V.G.comprimento * V.G.comprimento / 9, gira = limitar(torce / (m + V.bolas[0] * V.bolas[0]), -0.05, 0.05), l = dx * c - dz * s, sobra = 1 - Math.min(0.5, Math.abs(gira * o) / (Math.abs(l) + 1e-4) * 0.5);
      V.rumo += gira; V.x += dx * sobra; V.z += dz * sobra;
      if (pior > empurrou) { empurrou = pior; nx = dx / pior; nz = dz / pior; choque.x = V.x + s * o - nx * V.raio; choque.z = V.z + c * o - nz * V.raio; }
      V.giro *= 0.6;
    }
    if (V.caixa) Colisao.esconder(V.caixa, false);
    if (!tocou || !empurrou) return false;
    var vn = V.vx * nx + V.vz * nz;
    if (vn < 0) {
      choque.v = -vn; choque.nx = nx; choque.nz = nz;
      var quica = -vn > 5 ? 1.18 : 1; V.vx -= nx * vn * quica; V.vz -= nz * vn * quica;     // perde só o que ia de frente: raspando, desliza
      var atrito = Math.max(0.9, 1 - 0.012 * -vn); V.vx *= atrito; V.vz *= atrito;
    }
    return true;
  }

  // ── um passo da física ───────────────────────────────────────────────────────────────────
  // c = { acel, freio, mao, volante (-1..1, + = esquerda), forte }
  function simular(V, c) {
    var D = V.D, g = V.G, h = H, moto = !V.carro, s = Math.sin(V.rumo), co = Math.cos(V.rumo);
    V.ax = V.x; V.ay = V.y; V.az = V.z; V.ar = V.rumo; V.aInclina = V.inclina;
    V.soloEm -= h; if (V.soloEm <= 0) { V.soloEm = 0.08; lerSolo(V); }
    var vf = V.vx * s + V.vz * co, vl = V.vx * co - V.vz * s, av = Math.abs(vf), a = 0;
    // o que o motor (ou a perna) pode agora
    var k = V.vida / D.vida, vmax = (c.forte && D.velForte ? D.velForte : D.velMax) * V.fator;
    if (k < 0.5) vmax *= 0.8; if (V.furado) vmax *= 0.6;
    var graus = V.arfa * (vf < 0 ? -1 : 1) * 57.3; if (graus > 11) vmax *= 1 - (D.id === 'bicicleta' ? 0.6 : 0.4) * limitar((graus - 11) / 9, 0, 1);
    if (V.agua > 0.25) vmax *= Math.max(0.25, 1 - V.agua * 0.9);
    var anda = V.motor && V.engasgo <= 0 && V.troca <= 0, motor = !!D.tanque, acel = c.acel, freio = c.freio;
    if (!motor) anda = true; if (V.falta.length || V.vida <= 0) anda = false;
    if (!anda && V.troca <= 0 && V.engasgo <= 0 && (V.carro || V.falta.length)) acel = 0;   // pisar sem motor não solta o freio de quem está parado
    if (acel > 0 && freio > 0) acel = 0;                                       // os dois juntos: freia
    var parou = av < 0.35;
    if (freio > 0 && (vf < 0.35)) V.re += h; else V.re = 0;
    var emRe = freio > 0 && V.re > 0.18, atrita = V.aderencia / 10.5;
    V.travada = 0;
    if (!V.noAr) {
      if (acel > 0) {
        if (vf < -0.3) a = 9 * atrita;
        else if (anda) { if (vf < vmax) a = V.forca * V.fator * (1 - vf * vf / (vmax * vmax)) * acel; a = Math.min(a, 9.5 * atrita); }
        else if (moto && motor && vf < 1) a = 2.2;                              // sem combustível: empurra a pé
      } else if (emRe) {
        var reMax = D.re > 0 ? (anda ? D.re : 0) : 1;
        if (vf > -reMax) a = -(D.re > 0 ? 4 : 2.4);
      } else if (freio > 0) { a = -(moto ? 9.5 : 10) * atrita * (vf > 0 ? 1 : -1) * freio; V.travada = av > 6 ? 0.35 : 0; }
      else a = vf === 0 ? 0 : -(motor ? 1.1 + av * 0.055 : 0.35 + av * 0.05) * (vf > 0 ? 1 : -1);
      if (av > vmax && !(freio > 0)) a -= (vf > 0 ? 1 : -1) * Math.min(9, (av - vmax) * 1.4);
      if (c.mao) { a += -(vf > 0 ? 1 : -1) * 5.5 * atrita * (av > 0.2 ? 1 : 0); V.travada = av > 2 ? 1 : 0; }
      var antes = vf; vf += a * h;
      if ((freio > 0 && !emRe || (!acel && !emRe) || c.mao) && antes * vf < 0) vf = 0;
      // ladeira puxa; parado e sem pedal, o freio de estacionamento segura
      if (!(parou && !acel && !emRe) || (motor && !V.motor && Math.abs(V.arfa) > 0.2 && !freio)) vf -= G9 * Math.sin(V.arfa) * 0.62 * h; else if (Math.abs(vf) < 0.12) vf = 0;
      if (V.agua > 0.3) { vf *= 1 - Math.min(0.9, V.agua) * 1.6 * h; vl *= 1 - 2 * h; }
    }
    V.acelera = misturar(V.acelera, a, suave(12, h));
    // volante: vai mais devagar do que volta e, quanto mais rápido, menos ângulo
    av = Math.abs(vf);
    var quer = c.volante, passo = (Math.abs(quer) < Math.abs(V.dir) || quer * V.dir < 0 ? 6.5 : 4.2) * h;
    V.dir += limitar(quer - V.dir, -passo, passo);
    var angMax = (moto ? 0.62 : 0.56) / (1 + av * av / (moto ? 190 : 120)), solta = c.mao && av > 3.5, gruda = V.aderencia * (V.furado ? 0.8 : 1) * (freio > 0 && !emRe ? 0.8 : 1);
    if (!V.noAr) {
      var w = vf * Math.tan(V.dir * angMax) / g.eixos, teto = gruda * (solta ? 1.35 : V.carro ? 0.98 : D.tanque ? 0.86 : 0.6) / Math.max(av, 2.5);
      w = limitar(w * (solta ? 1.6 : 1), -teto, teto);
      V.giro = misturar(V.giro, w, suave(moto ? 9 : 7.5, h));
    }
    V.rumo += V.giro * h;
    // o pneu segura de lado até onde a aderência deixa; o que passa disso é derrapagem
    s = Math.sin(V.rumo); co = Math.cos(V.rumo);
    var vX = V.vx, vZ = V.vz;
    if (!V.noAr) {
      var fs = Math.sin(V.ar), fc = Math.cos(V.ar), v1 = vf, l1 = vl; vX = fs * v1 + fc * l1; vZ = fc * v1 - fs * l1;
      vf = vX * s + vZ * co; vl = vX * co - vZ * s;
      var puxa = gruda * (solta ? 0.3 : 1.25) * h, mata = Math.abs(vl) * suave(solta ? 1.2 : 14, h); vl -= limitar(vl, -Math.min(puxa, mata), Math.min(puxa, mata));
      vX = s * vf + co * vl; vZ = co * vf - s * vl;
    }
    V.vx = vX; V.vz = vZ; V.vf = vf; V.vl = vl;
    V.derrapa = V.noAr ? 0 : limitar((Math.abs(vl) - 0.9) / 3.5, 0, 1) + V.travada * limitar(av / 14, 0, 0.8);
    V.x += V.vx * h; V.z += V.vz * h;
    if (V.x > 1010 || V.x < -1010 || V.z > 1010 || V.z < -1010) { V.x = limitar(V.x, -1010, 1010); V.z = limitar(V.z, -1010, 1010); V.vx *= 0.5; V.vz *= 0.5; }
    if (colidir(V, V.ax, V.az, V.ar)) { if (choque.v > 0.6) bater(V, choque.v); V.preso = (acel > 0 || emRe) && vel(V) < 0.25 ? V.preso + h : 0; if (V.preso > 2.2) desatolar(V); } else V.preso = 0;
    // de cima para baixo: segue o chão; se ele foge mais depressa do que se cai, está no ar
    assentar(V, V.x, V.z, V.rumo, V.y);
    if (!V.noAr) {
      if (pl.y < V.y + V.vy * h - 0.055 && av > 5) { V.noAr = true; V.voo = 0; V.y += V.vy * h; }
      else {
        var sub = pl.y - V.y; V.vmy -= limitar(sub / h - V.vy, -3, 3) * 0.055;          // o que o chão empurra, a mola sente
        V.y = pl.y; V.vy = limitar(vf * Math.sin(pl.arfa), -9, 9);
        V.arfa = misturar(V.arfa, pl.arfa, suave(18, h)); V.rola = misturar(V.rola, pl.rola, suave(18, h));
      }
    } else {
      V.voo += h; V.vy -= G9 * 1.35 * h; V.y += V.vy * h; V.arfa = misturar(V.arfa, limitar(V.vy * 0.03, -0.35, 0.3), suave(1.5, h));
      if (V.y <= pl.y) {
        var cai = -(V.vy - vf * Math.sin(pl.arfa)); V.y = pl.y; V.noAr = false; V.vy = 0; V.vmy -= Math.min(cai * 0.32, 2.2);
        if (cai > 2.5) { V.baque = Math.min(1, cai / 9); if (V === C.v) { som('batida-carro', limitar(cai / 12, 0.15, 0.7), V.x, V.z, BAIXO); C.tremor = Math.min(1, C.tremor + cai * 0.05); } }
        if (cai > 8) ferirVeiculo(V, (cai - 8) * 6);
      }
    }
    // molas: mergulha no freio, empina no arranque, deita para fora na curva
    var fora = vf * V.giro, zz = moto ? 0.5 : 1;
    V.vma += (150 * (limitar(V.acelera * 0.0085, -0.085, 0.06) * zz - V.ma) - 13 * V.vma) * h; V.ma += V.vma * h;
    V.vmr += (130 * ((moto ? 0 : limitar(-fora * 0.0095, -0.1, 0.1)) + (V.furado ? -0.035 : 0) - V.mr) - 11 * V.vmr) * h; V.mr += V.vmr * h;
    if (V.solo !== 'asfalto' && av > 1.5) { V.vmy += (sorteio() - 0.5) * 0.16 * Math.min(1, av / 9); V.vmr += (sorteio() - 0.5) * 0.22 * Math.min(1, av / 9) * zz; }
    V.vmy += (210 * -V.my - 15 * V.vmy) * h; V.my = limitar(V.my + V.vmy * h, -0.13, 0.12);
    // duas rodas deitam o que a curva pede
    if (moto) { var deita = V.tombado ? 1.32 : limitar(Math.atan(fora / G9), -0.82, 0.82); if (!V.tombado && av < 0.9) deita += 0.09 * (1 - av / 0.9); V.inclina = misturar(V.inclina, deita, suave(V.tombado ? 6 : 8, h)); }
    var R = V.Q.gira, dr = vf * h / g.raio; R[0] = (R[0] + dr) % TAU; R[1] = (R[1] + dr) % TAU; if (!c.mao || av < 0.5) { R[2] = (R[2] + dr) % TAU; R[3] = (R[3] + dr) % TAU; }
    if (!motor && acel > 0 && !V.tombado) V.pedal = (V.pedal + Math.max(av * 0.9, 1.6) * h) % TAU;
    if (V.bateu > 0) V.bateu -= h;
    gastar(V, acel > 0 && anda ? 1 : 0.35, h);
  }

  function gastar(V, k, h) {
    if (!V.D.tanque || !V.motor) return;
    var v = vel(V), antes = V.comb;
    V.comb = Math.max(0, V.comb - (V.D.consumo * V.gasto * v * (k > 0.5 ? 1 : 0.6) / 1000 + 0.00035) * h);
    if (antes >= V.D.tanque * 0.12 && V.comb < V.D.tanque * 0.12 && V === C.v) aviso(t('reserva'), 3);
    if (V.comb <= 0) { V.motor = false; if (V === C.v) { aviso(t('secou'), 4); som('motor-morre', 1, V.x, V.z); } }
    // o motor muito batido corta por meio segundo a cada 6 a 10 s
    if (V.engasgo > 0) V.engasgo -= h;
    else if (V.vida < V.D.vida * 0.2) { V.proxEngasgo -= h; if (V.proxEngasgo <= 0) { V.proxEngasgo = 6 + sorteio() * 4; V.engasgo = 0.5; som('motor-falha', 0.8, V.x, V.z); } }
    if (V.agua > 0.62) { V.motor = false; if (V === C.v) aviso(t('afogou'), 4); som('motor-morre', 1, V.x, V.z); }
    // cinco marchas: a rotação sobe em cada uma e cai na troca
    var vmax = V.D.velMax, u = Math.abs(V.vf) / vmax, M = V.marcha, sobe = MARCHAS[M + 1], desce = MARCHAS[M];
    if (V.troca > 0) V.troca -= h;
    else if (M < 4 && u > sobe * 0.98) { V.marcha++; V.troca = 0.13; } else if (M > 0 && u < desce * 0.82) V.marcha--;
    var r0 = V.marcha ? 0.42 : 0, faixa = limitar((u - MARCHAS[V.marcha] * 0.8) / (MARCHAS[V.marcha + 1] - MARCHAS[V.marcha] * 0.8), 0, 1.1), alvoR = 0.14 + (r0 + (1 - r0) * faixa) * 0.86;
    if (V.troca > 0) alvoR *= 0.7; if (V.engasgo > 0) alvoR *= 0.35;
    if (k > 0.5 && Math.abs(V.vf) < 2) alvoR = Math.max(alvoR, 0.42);
    V.rot = misturar(V.rot, alvoR, suave(V.troca > 0 ? 14 : 8, h));
  }
  var MARCHAS = [0, 0.2, 0.38, 0.58, 0.8, 1.06], BAIXO = { tom: 0.7 };

  function bater(V, v) {
    if (V.bateu > 0 && v < 6) return;
    V.bateu = 0.25;
    var meu = V === C.v, ch = Colisao.pisoEm(choque.x, choque.z, V.y + 1);
    som('batida-carro', limitar(v / 14, 0.12, 1.3), choque.x, choque.z, V.carro ? undefined : AGUDO);
    if (v > 4) { Efeitos.soltar('faisca', Math.min(14, Math.round(v)), choque.x, ch + 0.5, choque.z, choque.nx, 0.6, choque.nz, 3.4, 0.8); Efeitos.soltar('poeira', 5, choque.x, ch + 0.4, choque.z, choque.nx, 0.7, choque.nz, 1.6, 0.7); }
    if (meu) C.tremor = Math.min(1, C.tremor + v * 0.06);
    V.vma += Math.min(2.4, v * 0.16) * (V.vf >= 0 ? -1 : 1);
    if (v < 5) return;
    Eventos.emitir('barulho', V.x, V.z, 60, 'batida');
    var q = (v - 5) * 4; ferirVeiculo(V, q);
    if (v > 12 && V.D.tanque && !V.furado && sorteio() < 0.1) { V.furado = true; if (meu) aviso(t('furou'), 4); som('pneu-fura', 1, V.x, V.z); }
    if (!meu) return;
    if (C.fase === 'dirige' && typeof Sobrevivencia !== 'undefined') ferirAntes(q * (V.carro ? 0.25 : 0.6), 'batida', choque.x, choque.z);
    if (!V.carro && v > 12) cair(v);
  }
  var AGUDO = { tom: 1.35 };
  function ferirVeiculo(V, q) {
    var antes = V.vida; V.vida = Math.max(0, V.vida - q); V.mexido = true;
    if (antes > 0 && V.vida <= 0) { V.motor = false; som('motor-morre', 1, V.x, V.z); if (V === C.v) aviso(t('morto'), 4); }
  }
  /** Ficou preso empurrando uma parede: procura o vão mais perto. */
  function desatolar(V) { V.preso = 0; var y = V.y; if (acharVaga(V, V.x, V.z, V.rumo, 2.4)) { V.y = y; assentar(V, V.x, V.z, V.rumo, y); V.y = pl.y; V.ax = V.x; V.az = V.z; V.ay = V.y; V.ar = V.rumo; } }

  // ── atropelar ────────────────────────────────────────────────────────────────────────────
  var lugarA = { x: 0, y: 0, z: 0 }, pegou = new Float64Array(64).fill(-9);
  function atropelar(V) {
    if (typeof Afogados === 'undefined' || !Afogados.ativos) return;
    var v = vel(V), s = Math.sin(V.rumo), c = Math.cos(V.rumo), i, larg = V.G.largura / 2 + 0.32, fr = V.G.capo + 0.4, tr = V.G.malas - 0.35;
    if (v < 1.6) return;
    for (i = 0; i < 64; i++) {
      if (!Afogados.lugar(i, lugarA)) continue;
      var dx = lugarA.x - V.x, dz = lugarA.z - V.z, lz = dx * s + dz * c, lx = dx * c - dz * s;
      if (lz > fr || lz < tr || lx > larg || lx < -larg || Math.abs(lugarA.y - V.y) > 1.6 || relogio - pegou[i] < 0.7) continue;
      if (lz * V.vf < 0) continue;                                             // só quem está do lado para onde se vai
      pegou[i] = relogio;
      if (V.id === 'bicicleta') { if (v > 2) { if (typeof Sobrevivencia !== 'undefined') ferirAntes(5, 'queda-de-bicicleta', lugarA.x, lugarA.z); Afogados.ferirEm(i, 0, V.vx, V.vz, 'golpe', true, 1.5); som('golpe-carne', 0.8, lugarA.x, lugarA.z); cair(v); return; } continue; }
      var A = V.D.atropela, tipo = typeof Afogados.tipoDe === 'function' ? Afogados.tipoDe(i) : '', perde = A.perdeVida, freia = A.perdeVel, lado = lx >= 0 ? 1 : -1;
      if (V.carro && tipo === 'inchado') { perde = 15; freia = 0.3; } else if (V.carro && tipo === 'blindado') { perde = 12; freia = 0.2; }
      Afogados.ferirEm(i, v * A.dano, V.vx + c * lado * v * 0.45, V.vz - s * lado * v * 0.45, 'golpe', true, limitar(v / 3.2, 1.2, 5), true);
      ferirVeiculo(V, perde); V.vx *= 1 - freia; V.vz *= 1 - freia; V.vma -= 0.5; V.vmy += 0.35;
      if (V === C.v) C.tremor = Math.min(1, C.tremor + 0.3);
      som('atropelo', limitar(v / 12, 0.4, 1.2), lugarA.x, lugarA.z); Eventos.emitir('barulho', V.x, V.z, 25, 'batida');
      Efeitos.soltar('terra', 6, lugarA.x, lugarA.y + 0.7, lugarA.z, V.vx / v, 0.8, V.vz / v, 2.4, 0.7);
      if (!V.carro && v > 14) { cair(v); return; }
    }
  }

  // ── golpes de Afogado em quem dirige ─────────────────────────────────────────────────────
  var GOLPES = { andarilho: 1, corredor: 1, inchado: 1, blindado: 1, sirene: 1, golpe: 1 };
  var ferirAntes = function () { return 0; };
  function protegerMotorista() {
    if (typeof Sobrevivencia === 'undefined') return;
    ferirAntes = Sobrevivencia.ferir;
    Sobrevivencia.ferir = function (q, tipo, x, z) {
      var V = C.v;
      if (!V || !GOLPES[tipo] || C.fase === 'cai') return ferirAntes(q, tipo, x, z);
      if (V.D.protege && V.vida >= V.D.vida * 0.2) {        // lata e vidro apanham primeiro
        ferirVeiculo(V, q); C.tremor = Math.min(1, C.tremor + 0.25); V.vmr += (x - V.x) * Math.cos(V.rumo) - (z - V.z) * Math.sin(V.rumo) > 0 ? -0.6 : 0.6; som('golpe-metal', 0.9, x, z);
        return 0;
      }
      var r = ferirAntes(q, tipo, x, z);
      if (r > 0 && !V.carro) cair(Math.max(3, vel(V)));      // agarrado na moto: vai ao chão
      return r;
    };
  }

  // ── quem dirige ──────────────────────────────────────────────────────────────────────────
  // fase: '' a pé, 'entra', 'dirige', 'sai', 'cai'. `t` anda em segundos dentro da fase.
  var C = { v: null, fase: '', t: 0, k: 0, sobra: 0, cam: 3, yaw: 0, pitch: 0, camYaw: 0, dist: 1, livre: 1, solto: 9, tremor: 0, campo: 1, alto: 0, mistura: 1, de: new THREE.Vector3(), deOlha: new THREE.Vector3(), porta: [0, 0, 0], ladoPorta: 1, buzina: 0, pulsa: 0, sairT: 0, apoio: 1, corpoMao: 0, qx: 0, qz: 0, qvx: 0, qvz: 0, qrumo: 0, atras: 0, deY: 0 };
  var comando = { acel: 0, freio: 0, mao: false, volante: 0, forte: false }, parado = { acel: 0, freio: 1, mao: true, volante: 0, forte: false }, solto = { acel: 0, freio: 0, mao: false, volante: 0, forte: false };
  var mov = { x: 0, y: 0 }, giroOlhar = { yaw: 0, pitch: 0 };

  function entrar(V) {
    if (C.v || V.cenario) return false;
    if (!V.aberto) {
      if (conta(V.chave) > 0) V.aberto = true; else { aviso(t('semChave'), 3.5); som('macaneta', 0.9, V.x, V.z); return false; }
    }
    if (typeof Inventario !== 'undefined' && Inventario.cancelarUso) Inventario.cancelarUso();
    var s = Math.sin(V.rumo), c = Math.cos(V.rumo), p = Jogador.pos, lx = (p.x - V.x) * c - (p.z - V.z) * s, lz = (p.x - V.x) * s + (p.z - V.z) * c;
    C.ladoPorta = V.carro ? 1 : lx >= 0 ? 1 : -1;
    // de onde o corpo sai: onde ele está, no referencial do veículo
    C.porta[0] = lx; C.porta[1] = p.y - V.y; C.porta[2] = lz;
    C.v = V; C.fase = 'entra'; C.t = 0; C.sobra = 0; C.yaw = 0; C.pitch = 0; C.solto = 9; C.tremor = 0; C.apoio = 1; C.sairT = 0; C.mistura = 0; C.k = 0;
    C.de.copy(Palco.camera.position); C.deOlha.set(0, 0, -1).applyQuaternion(Palco.camera.quaternion); C.camYaw = Jogador.yaw; C.deRumo = Jogador.rumo - V.rumo; C.deRumo = Math.atan2(Math.sin(C.deRumo), Math.cos(C.deRumo));
    V.mexido = true; V.tombado = false; V.partida = 0; V.vx = V.vz = 0; V.vf = V.vl = V.giro = 0;
    C.cam = Jogador.cam;
    Jogador.entregar(dono);
    som(V.carro ? 'porta-carro' : 'montar', 0.9, V.x, V.z); if (V.carro) Eventos.emitir('barulho', V.x, V.z, 5, 'porta');
    pintarPainel(true);
    return true;
  }
  function ligar(V) {
    if (!V.D.tanque || V.motor) return;
    if (V.falta.length || V.vida <= 0 || V.comb <= 0) {
      som(V.falta.indexOf('bateria') >= 0 ? 'macaneta' : 'partida-falha', 1, V.x, V.z);
      aviso(V.falta.length ? t(V.falta[0] === 'pneu' ? 'faltaPneu' : V.falta[0] === 'bateria' ? 'faltaBateria' : 'faltaKit') : V.vida <= 0 ? t('morto') : t('semComb'), 4.5);
      V.partida = -4; return;
    }
    // motor cansado: a primeira vez pode não pegar
    var falha = V.vida < V.D.vida * 0.5 && sorteio() < 0.5;
    som(falha ? 'partida-falha' : 'partida', 1, V.x, V.z); V.partida = falha ? 1.5 : 0.62; V.pega = !falha; Eventos.emitir('barulho', V.x, V.z, V.D.barulhoParado, 'motor');
  }
  function andarPartida(V, dt) {
    if (!V.D.tanque || V.motor) return;
    if (V.partida > 0) { V.partida -= dt; if (V.partida <= 0) { if (V.pega) { V.motor = true; V.rot = 0.5; V.marcha = 0; V.troca = 0; } else { V.partida = 0; ligar(V); } } }
    else if (V.partida < 0) V.partida = Math.min(0, V.partida + dt);
    else if (comando.acel > 0 && C.fase === 'dirige') ligar(V);                 // morreu no caminho: acelerar tenta de novo
  }

  function caberDePe(x, z, y) {
    bola.raio = 0.42; bola.altura = 1.8; bola.x = x; bola.z = z; bola.y = y; Colisao.mover(bola, 0, 0); bola.altura = 1.3;
    var p = Colisao.pisoEm(x, z, y + 0.6);
    return Math.abs(bola.x - x) + Math.abs(bola.z - z) < 0.06 && Math.abs(p - y) < 1.1;
  }
  var tiro = { x: 0, y: 0, z: 0, dist: 0, tipo: '', id: 0, nx: 0, ny: 0, nz: 0 };
  /** Um lugar para ficar de pé ao lado do veículo, sem parede no meio. Preenche C.porta (referencial do veículo). */
  function lugarDeSair(V) {
    var L = V.G.largura / 2 + 0.52, P = V.carro ? V.G.porta.z - 0.55 : -0.1, A = V.carro ? [[L, P], [-L, P], [L, P - 1.1], [-L, P - 1.1], [0, V.G.malas - 0.6], [0, V.G.capo + 0.6]] : [[0.72, P], [-0.72, P], [0, V.G.malas - 0.5], [0, V.G.capo + 0.5]], i, s = Math.sin(V.rumo), c = Math.cos(V.rumo);
    for (i = 0; i < A.length; i++) {
      var x = V.x + c * A[i][0] + s * A[i][1], z = V.z - s * A[i][0] + c * A[i][1], d = Math.sqrt((x - V.x) * (x - V.x) + (z - V.z) * (z - V.z)) || 1;
      if (!caberDePe(x, z, V.y)) continue;
      if (V.caixa) Colisao.esconder(V.caixa, true);
      var tapa = Colisao.raio(V.x, V.y + 1, V.z, (x - V.x) / d, 0, (z - V.z) / d, d, tiro);
      if (V.caixa) Colisao.esconder(V.caixa, false);
      if (tapa) continue;
      C.porta[0] = A[i][0]; C.porta[1] = Colisao.pisoEm(x, z, V.y + 0.6) - V.y; C.porta[2] = A[i][1]; C.ladoPorta = A[i][0] >= 0 ? 1 : -1;
      return true;
    }
    return false;
  }
  function pedirSair() {
    var V = C.v;
    if (!V || C.fase !== 'dirige') return false;
    if (vel(V) > 2) return false;
    if (!lugarDeSair(V)) { aviso(t('semLugar'), 2.5); return false; }
    C.fase = 'sai'; C.t = 0; V.vx = V.vz = 0; V.vf = V.vl = V.giro = 0; C.deRumo = V.carro ? C.ladoPorta * 1.57 : 0;
    if (V.carro) { som('porta-carro', 0.9, V.x, V.z); Eventos.emitir('barulho', V.x, V.z, 5, 'porta'); }
    desligarMotor(V);
    return true;
  }
  function desligarMotor(V) { if (V.motor) som('motor-morre', 0.6, V.x, V.z); V.motor = false; V.partida = 0; }
  function soltar(x, z, rumo, y) {
    var V = C.v, yaw = C.camYaw; C.v = null; C.fase = '';
    if (V) { estacionar(V); V.porta = 0; }
    Jogador.receber(x, z, rumo, y, yaw, C.cam);
    pintarPainel(false); if (typeof SomMotor !== 'undefined') SomMotor.parar();
  }
  /** Pula andando: 10 de dano a cada 5 m/s, rolando no chão. */
  function pular() {
    var V = C.v, v = vel(V); if (!V || C.fase !== 'dirige' || v <= 2) return;
    ferirAntes(10 * v / 5, 'queda-de-veiculo', V.x + V.vx, V.z + V.vz);
    cair(v * 0.8, true);
  }
  /** Vai ao chão: o corpo escorrega para um lado, a moto para o outro. */
  function cair(v, pulou) {
    var V = C.v; if (!V || C.fase === 'cai') return;
    var s = Math.sin(V.rumo), c = Math.cos(V.rumo), l = V.inclina >= 0 ? 1 : -1, d = pulou && V.carro ? V.G.largura / 2 + 0.6 : 0.5;
    if (typeof Sobrevivencia !== 'undefined' && Sobrevivencia.morto) return;
    C.qx = V.x + c * d; C.qz = V.z - s * d;
    if (!caberDePe(C.qx, C.qz, V.y)) { C.qx = V.x - c * d; C.qz = V.z + s * d; l = -1; if (!caberDePe(C.qx, C.qz, V.y)) { C.qx = V.ax; C.qz = V.az; } }
    C.fase = 'cai'; C.t = 0; C.qvx = V.vx * 0.75 + c * l * 1.2; C.qvz = V.vz * 0.75 - s * l * 1.2; C.qy = V.y; C.qrumo = Math.atan2(V.vx, V.vz); if (vel(V) < 0.5) C.qrumo = V.rumo;
    if (!V.carro) V.tombado = true; desligarMotor(V); Entrada.soltarTudo();
    Jogador.boneco.saltar(0); som('pouso', 1.2, C.qx, C.qz); som('golpe-terra', 1, C.qx, C.qz); Eventos.emitir('barulho', V.x, V.z, 25, 'queda');
    C.tremor = 1; C.mistura = 0; C.de.copy(Palco.camera.position); C.deOlha.set(0, 0, -1).applyQuaternion(Palco.camera.quaternion);
    pintarPainel(false);
  }
  function andarQueda(dt) {
    var b = Jogador.boneco, k = Math.exp(-3.2 * dt), corpo = bola, p = Jogador.pos;
    C.t += dt; C.qvx *= k; C.qvz *= k;
    corpo.raio = 0.35; corpo.altura = 0.6; corpo.x = C.qx; corpo.z = C.qz; corpo.y = C.qy; Colisao.mover(corpo, C.qvx * dt, C.qvz * dt); corpo.altura = 1.3; C.qx = corpo.x; C.qz = corpo.z;
    C.qy = Colisao.pisoEm(C.qx, C.qz, C.qy + 0.6); p.set(C.qx, C.qy, C.qz);
    if (C.t < 0.6 && sorteio() < dt * 22) Efeitos.soltar('poeira', 2, C.qx, C.qy + 0.15, C.qz, C.qvx * 0.1, 0.5, C.qvz * 0.1, 1.2, 0.7);
    b.andar(dt);
    if (C.t > 2.05) { soltar(C.qx, C.qz, C.qrumo, C.qy); }
  }

  // ── o passo do jogador dirigindo ─────────────────────────────────────────────────────────
  function lerComando(dt) {
    var c = comando, V = C.v, vol;
    Entrada.mover(mov); Entrada.ajustarOlhar(false, 1, 1); Entrada.olhar(dt, giroOlhar);
    vol = Entrada.volante(mov);
    c.volante = -vol; c.acel = Entrada.acao('acelerar') ? 1 : 0; c.freio = Entrada.acao('frear') ? 1 : 0;
    c.mao = V.carro || V.id === 'moto' ? Entrada.acao('freio-de-mao') : false; c.forte = false;
    if (V.id === 'bicicleta' && (Entrada.acao('forte') || Entrada.acao('freio-de-mao')) && c.acel > 0 && V.vf > 1 && typeof Sobrevivencia !== 'undefined') c.forte = Sobrevivencia.gastarFolego(5 * dt);
    if (giroOlhar.yaw || giroOlhar.pitch) { C.solto = 0; C.yaw = limitar(C.yaw + giroOlhar.yaw, -2.1, 2.1); C.pitch = limitar(C.pitch + giroOlhar.pitch, -0.55, 0.5); }
    else if (!Entrada.olhando) C.solto += dt;
    if (C.solto > 1.5) { var k = suave(C.cam === 1 ? 2.2 : 3, dt); C.yaw = misturar(C.yaw, 0, k); C.pitch = misturar(C.pitch, 0, k); }
    C.atras = Entrada.acao('olhar-tras') ? 1 : 0;
    if (Entrada.apertou('camera')) { C.cam = C.cam === 1 ? 3 : 1; C.yaw = C.pitch = 0; C.livre = 1; som('menu', 1); pintarPainel(true); }
    if (Entrada.apertou('buzina') && V.D.tanque ? !V.falta.length || V.falta.indexOf('bateria') < 0 : false) C.buzina = 0.01;
    var toca = Entrada.acao('buzina') && V.falta.indexOf('bateria') < 0;
    if (V.id === 'bicicleta') { if (toca && !C.tocou) { som('campainha', 1, V.x, V.z); Eventos.emitir('barulho', V.x, V.z, 20, 'buzina'); } C.buzina = 0; } else C.buzina = toca ? C.buzina + dt : 0;
    C.tocou = toca;
    // sair: um toque parado; andando, segurar 0,6 s é pular
    if (Entrada.apertou('sair') && vel(V) <= 2) pedirSair();
    if (C.fase === 'dirige' && Entrada.acao('sair') && vel(V) > 2) { C.sairT += dt; if (C.sairT > 0.6) { C.sairT = 0; pular(); } } else C.sairT = 0;
  }
  function passo(dt) {
    var V = C.v, morto = typeof Sobrevivencia !== 'undefined' && Sobrevivencia.morto;
    if (!V) return;
    if (morto) { ejetar(); return; }
    C.tremor = Math.max(0, C.tremor - dt * 2.4); C.mistura = Math.min(1, C.mistura + dt / 0.45);
    if (C.fase === 'cai') { Entrada.mover(mov); Entrada.olhar(dt, giroOlhar); fisica(V, dt, solto); corpoEm(); andarQueda(dt); if (C.v) camera(false, dt); return; }
    lerComando(dt);
    if (C.v !== V || C.fase === 'cai') { camera(false, dt); return; }
    if (C.fase === 'entra') {
      C.t += dt; C.k = limitar(C.t, 0, 1); if (C.t >= 1) { C.fase = 'dirige'; C.t = 0; if (V.caixa) { Colisao.remover(V.caixa); V.caixa = 0; } ligar(V); }
      fisica(V, dt, parado);
    } else if (C.fase === 'sai') {
      C.t += dt; C.k = 1 - limitar(C.t, 0, 1); fisica(V, dt, parado);
      if (C.t >= 1) { var s = Math.sin(V.rumo), c = Math.cos(V.rumo), x = V.x + c * C.porta[0] + s * C.porta[2], z = V.z - s * C.porta[0] + c * C.porta[2]; soltar(x, z, V.rumo + C.deRumo, V.y + C.porta[1]); return; }
    } else { C.t += dt; C.k = 1; andarPartida(V, dt); fisica(V, dt, comando); if (C.v !== V) return; if (C.fase !== 'cai') { atropelar(V); barulho(V, dt); } if (C.fase === 'cai') { corpoEm(); camera(false, dt); return; } }
    Jogador.pos.set(V.Q.x, V.Q.y, V.Q.z);
    corpoEm(); camera(false, dt); painel(dt);
  }
  function fisica(V, dt, c) {
    C.sobra += Math.min(dt, 0.1);
    while (C.sobra >= H - 1e-9) { C.sobra -= H; simular(V, c); if (V.tombado) { var k = Math.exp(-2.4 * H); V.vx *= k; V.vz *= k; } if (C.v !== V) return; }
    quadro(V, C.sobra / H);
    Jogador.levar(V.vx, V.vz);
    Jogador.pos.set(V.Q.x, V.Q.y, V.Q.z);
    soltarPo(V, dt);
  }
  function barulho(V, dt) {
    C.pulsa -= dt; if (C.pulsa > 0) return;
    C.pulsa = 0.5;
    var v = vel(V), D = V.D, q = V.motor || !D.tanque ? misturar(D.barulhoParado, D.barulhoAndando, limitar(v / 6, 0, 1)) : 0;
    if (C.buzina > 0) q = 90;
    if (q > 0.5) Eventos.emitir('barulho', V.x, V.z, q, C.buzina > 0 ? 'buzina' : 'motor');
  }
  function soltarPo(V, dt) {
    var v = vel(V), s = Math.sin(V.rumo), c = Math.cos(V.rumo), t0 = V.G.rodas[V.G.rodas.length - 1].z, k, lado;
    V.poeira -= dt * (V.solo === 'asfalto' ? (V.derrapa > 0.3 ? 1 : 0) : V.solo === 'terra' ? 1 : 0.45) * limitar(v / 9, 0, 1.6); V.fuma -= dt;
    if (V.poeira <= 0 && !V.noAr && v > 2.5) {
      V.poeira = 0.055; lado = V.carro ? (sorteio() < 0.5 ? 1 : -1) * V.G.bitola / 2 : 0;
      Efeitos.soltar(V.agua > 0.05 ? 'agua' : V.solo === 'asfalto' ? 'fumaca' : 'poeira', V.agua > 0.05 ? 5 : 1, V.x + s * t0 + c * lado, V.y + 0.12, V.z + c * t0 - s * lado, -V.vx / v * 0.4 + (sorteio() - 0.5) * 0.4, 0.55, -V.vz / v * 0.4 + (sorteio() - 0.5) * 0.4, V.solo === 'asfalto' ? 1.1 : 1.7, 0.5);
    }
    k = V.vida / V.D.vida;
    if (V.fuma <= 0 && V.D.tanque && k < 0.5 && (V.motor || k < 0.2)) { V.fuma = k < 0.2 ? 0.09 : 0.2; Efeitos.soltar(k < 0.2 ? 'fumaca' : 'poeira', 1, V.x + s * V.G.capo * 0.6, V.y + (V.carro ? 0.95 : 0.6), V.z + c * V.G.capo * 0.6, V.vx * 0.1, 1, V.vz * 0.1, 1.3, 0.35); }
  }

  /** O quadro que o visual desenha, `a` do caminho entre o passo de antes e o de agora. */
  function quadro(V, a) {
    var Q = V.Q, dr = V.rumo - V.ar, R = V.G.rodas, i, n = R.length, s, c, k = V.vida / V.D.vida;
    dr -= Math.round(dr / TAU) * TAU;
    Q.x = V.ax + (V.x - V.ax) * a; Q.y = V.ay + (V.y - V.ay) * a; Q.z = V.az + (V.z - V.az) * a; Q.rumo = V.ar + dr * a;
    Q.arfaChao = V.arfa; Q.rolaChao = V.rola; Q.inclina = V.aInclina + (V.inclina - V.aInclina) * a; Q.corpoY = V.my; Q.corpoArfa = V.ma; Q.corpoRola = V.mr;
    if (V.tombado) Q.corpoY = Math.sin(V.inclina) * 0.05;
    Q.dir = V.dir / (1 + V.vf * V.vf / (V.carro ? 260 : 110)); Q.guidao = V.carro ? V.dir * 1.9 / (1 + V.vf * V.vf / 700) : V.dir * 0.62 / (1 + V.vf * V.vf / 40);
    Q.porta = V.porta; Q.malas = suave3(V.malas); Q.varre = V.varre > 0 ? 0.86 * (1 - Math.cos(V.varre)) : 0; Q.limpa = V.limpa; Q.pedal = V.pedal; Q.carga = V.itens && V.itens.length ? 1 : 0;
    // a roda acompanha o chão, a carroceria não
    s = Math.sin(Q.rumo); c = Math.cos(Q.rumo); var sa = Math.sin(V.arfa), so = Math.sin(V.rola);
    for (i = 0; i < 4; i++) { var r = n === 4 ? R[i] : R[i < 2 ? 0 : 1], y = V.noAr ? -0.07 : limitar(Colisao.pisoEm(Q.x + c * r.x + s * r.z, Q.z - s * r.x + c * r.z, Q.y + 0.5) - (Q.y + sa * r.z + so * r.x), -0.09, 0.11); Q.roda[i] = misturar(Q.roda[i], y, 0.5); }
    if (V.furado) Q.roda[n === 4 ? 1 : 2] = -0.045;
    Q.some[1] = V.falta.indexOf('pneu') >= 0 ? 1 : 0;
    Q.alto = V.noAr ? Math.max(0, Q.y - Mundo.altura(Q.x, Q.z) - capa(Q.x, Q.z)) : 0;
    Q.estrago = limitar((0.62 - k) * 2.2, 0, 1); Q.ferrugem = 0.2 + 0.55 * (1 - k) + (V.falta.length ? 0.08 : 0); Q.barro = 0.55 + 0.25 * (V.i * 0.37 % 1);
    var e = escuro(), meu = V === C.v && C.fase === 'dirige'; Q.farol = misturar(Q.farol, V.motor && e > 0.35 ? 1 : 0, 0.2); if (V.id === 'bicicleta') Q.farol = meu && e > 0.35 && V.vf > 1.5 ? 0.6 : 0;
    Q.freio = (Q.farol > 0.5 ? 0.28 : 0) + (meu && V.falta.indexOf('bateria') < 0 && (comando.freio > 0 && V.re < 0.18 || comando.mao) ? 1 : 0); Q.re = V.motor && V.vf < -0.2 && V.carro ? 1 : 0; Q.painel = V.motor ? 0.35 + 0.65 * Math.min(1, e * 1.5) : 0;
    Q.primeira = V === C.v && C.cam === 1 && C.fase !== 'cai';
  }

  // ── o corpo sentado ──────────────────────────────────────────────────────────────────────
  function levar3(a, x, y, z) { a[0] = x; a[1] = y; a[2] = z; }
  function mais3(a, b, k) { a[0] += (b[0] - a[0]) * k; a[1] += (b[1] - a[1]) * k; a[2] += (b[2] - a[2]) * k; }
  var g1 = [0, 0, 0], EM_PE = { mao: [[0, 0, 0], [0, 0, 0]], pe: [[0, 0, 0], [0, 0, 0]], quadril: [0, 0, 0] };
  function corpoEm() {
    var V = C.v, b = Jogador.boneco; if (!V || !VeiculoVisual.pronto || !b) return;
    if (C.fase === 'cai') { VeiculoVisual.desenhar(0, V.Q, nivelDe(V, 0)); corpoCaido(b); return; }
    VeiculoVisual.desenhar(0, V.Q, nivelDe(V, 0));
    var A = VeiculoVisual.alvo, g = V.G, i, lado, freia = comando.freio > 0 || comando.mao, av = Math.abs(V.vf), k = C.k, olha = limitar(C.yaw * 0.6 + V.dir * 0.35, -1, 1), balanca = V.mr * 0.8;
    A.vira = 0; A.rola = 0; levar3(A.cabeca, C.pitch * 0.4, C.cam === 3 ? olha : 0, 0); A.cotovelo = 0.45; A.joelho = 0.12;
    if (V.carro) {
      levar3(A.quadril, g.quadril[0], g.quadril[1], g.quadril[2]); A.arfa = -g.reclina + limitar(-V.acelera * 0.006, -0.05, 0.12); A.rola = limitar(V.vf * V.giro * 0.008, -0.12, 0.12);
      // as mãos vão com o volante até meia volta; daí escorregam no aro
      for (i = 0; i < 2; i++) VeiculoVisual.volanteEm(0, (i ? -1.12 : 1.12) + limitar(V.Q.guidao, -0.6, 0.6), A.mao[i]);
      if (V.troca > 0) levar3(A.mao[1], 0.05, g.volante.y - 0.18, g.volante.z - 0.22);
      levar3(A.pe[0], g.pes[0][0], g.pes[0][1] + 0.05, g.pes[0][2] - 0.08); levar3(A.pe[1], g.pes[1][0] + (freia ? 0.1 : 0), g.pes[1][1] + 0.07, g.pes[1][2] - 0.1 + (comando.acel && !freia ? 0.035 : 0));
      A.peArfa[0] = -0.75; A.peArfa[1] = -0.8 + (comando.acel || freia ? 0.22 : 0); A.joelho = 0.3;
    } else {
      var veloz = limitar(av / V.D.velMax, 0, 1), para = V.vf < 0.9 && av < 0.9 ? 1 : 0; C.apoio = misturar(C.apoio, para && !(comando.acel > 0 && V.D.tanque === 0) ? 1 : 0, 0.16);
      var ap = C.apoio, bici = V.id === 'bicicleta', forte = comando.forte && comando.acel > 0 ? 1 : 0;
      C.empe = misturar(C.empe || 0, forte, 0.12);
      levar3(A.quadril, g.quadril[0] + (bici ? 0.035 * ap : 0.0), g.quadril[1] - (bici ? 0.075 * ap : 0) + C.empe * 0.06, g.quadril[2] + (bici ? 0.13 * ap : 0) + C.empe * 0.12);
      if (bici && comando.acel > 0) A.quadril[0] += Math.sin(V.pedal) * (0.012 + 0.03 * C.empe);
      A.arfa = g.tronco + veloz * (bici ? 0.12 : 0.3) - ap * 0.12 + C.empe * 0.2; A.rola = -V.Q.inclina * 0.22 + (bici ? Math.sin(V.pedal) * 0.03 * (comando.acel ? 1 : 0) : 0); A.cabeca[2] = V.Q.inclina * 0.5; A.cabeca[0] = veloz * 0.1 + C.pitch * 0.4;
      for (i = 0; i < 2; i++) VeiculoVisual.noGuidao(0, g.maos[i][0], g.maos[i][1] - 0.005, g.maos[i][2] + 0.035, V.Q.guidao, A.mao[i]);
      if (bici) for (i = 0; i < 2; i++) { lado = i ? -1 : 1; var pc = Math.cos(V.pedal) * lado, ps = Math.sin(V.pedal) * lado; levar3(A.pe[i], lado * 0.125, g.pedivela.y + g.pedivela.r * pc + 0.085, g.pedivela.z + g.pedivela.r * ps - 0.09); A.peArfa[i] = 0.12 + 0.28 * -ps; }
      else for (i = 0; i < 2; i++) { lado = i ? -1 : 1; levar3(A.pe[i], lado * 0.175, g.pes[i][1] + 0.09, g.pes[i][2] - 0.1); A.peArfa[i] = i && freia ? 0.3 : 0.05; }
      // parada: o pé esquerdo no chão, no lado para onde ela descansa
      levar3(g1, bici ? 0.3 : 0.36, 0.07 - Math.sin(V.Q.inclina) * 0.3 * 1, bici ? 0.05 : 0.0); mais3(A.pe[0], g1, ap); A.peArfa[0] *= 1 - ap; A.joelho = bici ? 0.16 : 0.42;
    }
    if (k < 1) embarcar(A, V, k);
    VeiculoVisual.sentar(b, 0, C.cam === 1, C.cam === 1 && !V.carro); // de olho no guidão, o próprio tronco taparia tudo
    b.mostrar(true); b.compor(null); b.visivel = false;      // `visivel` falso é o que as Armas leem: a arma some
    b.sombrear(0, V.x, V.z, 0.033, V.y);
    Jogador.semSombra();
  }
  /** Entre o chão ao lado da porta (k = 0) e o banco (k = 1): agacha, passa a perna, senta. */
  function embarcar(A, V, k) {
    var E = EM_PE, P = C.porta, B = Malhas.BONECO, i, lado, r = C.deRumo, sr = Math.sin(r), cr = Math.cos(r), rumoE = -C.ladoPorta * 1.57 * (V.carro ? 1 : 0), u, m, x0, z0;
    // primeiro anda até a beirada, de frente para o banco; depois entra
    u = suave3(limitar(k / 0.38, 0, 1)); m = suave3(limitar((k - 0.3) / 0.62, 0, 1));
    x0 = misturar(P[0], C.ladoPorta * (V.carro ? V.G.largura / 2 + 0.36 : 0.52), u); z0 = misturar(P[2], A.quadril[2] + (V.carro ? 0.12 : 0), u);
    if (C.fase === 'sai') { x0 = misturar(P[0], C.ladoPorta * (V.carro ? V.G.largura / 2 + 0.36 : 0.52), u); }
    var rr = misturar(r, V.carro ? rumoE : 0, u); sr = Math.sin(rr); cr = Math.cos(rr);
    levar3(E.quadril, x0, P[1] + B.quadril - 0.03, z0);
    var passoP = Math.sin(u * Math.PI * 2) * 0.16 * (1 - m);
    for (i = 0; i < 2; i++) {
      lado = i ? -1 : 1;
      levar3(E.mao[i], x0 + cr * lado * 0.3 + sr * 0.16, P[1] + 0.95, z0 - sr * lado * 0.3 + cr * 0.16);
      levar3(E.pe[i], x0 + cr * lado * 0.11 + sr * passoP * lado, P[1] + 0.07 + Math.max(0, passoP * lado) * 0.4, z0 - sr * lado * 0.11 + cr * passoP * lado);
    }
    // a mão na porta enquanto ela abre
    if (V.carro && C.ladoPorta > 0) { var pega = limitar(Math.sin(limitar(k / 0.5, 0, 1) * Math.PI) * 1.4, 0, 1); levar3(g1, V.G.largura / 2 + 0.12 + V.porta * 0.4, V.G.altura * 0.62, V.G.porta.z - 0.75 + V.porta * 0.25); mais3(E.mao[0], g1, pega * 0.8); }
    var q = A.quadril, ma = A.mao, pe = A.pe, abaixa = Math.sin(m * Math.PI);
    var mE = suave3(limitar((m - 0.45) / 0.55, 0, 1)), mD = suave3(limitar(m / 0.6, 0, 1)), perto = C.ladoPorta > 0 ? 1 : 0, mq = m;
    // a perna de dentro vai primeiro
    var pi0 = perto ? mE : mD, pi1 = perto ? mD : mE;
    troca3(q, E.quadril, mq); q[1] += abaixa * (V.carro ? -0.08 : 0.07);
    troca3(ma[0], E.mao[0], mE); troca3(ma[1], E.mao[1], mD); troca3(pe[0], E.pe[0], pi0); troca3(pe[1], E.pe[1], pi1);
    pe[0][1] += Math.sin(pi0 * Math.PI) * (V.carro ? 0.14 : perto ? 0.05 : 0.6); pe[1][1] += Math.sin(pi1 * Math.PI) * (V.carro ? 0.14 : perto ? 0.6 : 0.05);
    if (!V.carro) { var larga = perto ? pe[1] : pe[0], ik = perto ? pi1 : pi0; larga[2] -= Math.sin(ik * Math.PI) * 0.35; }   // passa a perna por trás do banco
    A.arfa = misturar(0.05, A.arfa, m) + abaixa * (V.carro ? 0.75 : 0.25); A.vira = misturar(rr, 0, m); A.rola *= m; A.peArfa[0] *= m; A.peArfa[1] *= m; A.cabeca[1] *= m; A.cabeca[0] += abaixa * 0.2;
    V.porta = V.carro && C.ladoPorta > 0 ? suave3(limitar(k / 0.28, 0, 1)) * (1 - suave3(limitar((k - 0.78) / 0.22, 0, 1))) : 0;
    if (C.fase === 'entra' && V.carro && k > 0.97 && !C.bateuPorta) { C.bateuPorta = true; som('porta-carro-fecha', 1, V.x, V.z); } else if (k < 0.5) C.bateuPorta = false;
  }
  function troca3(a, de, k) { a[0] = de[0] + (a[0] - de[0]) * k; a[1] = de[1] + (a[1] - de[1]) * k; a[2] = de[2] + (a[2] - de[2]) * k; }
  function suave3(k) { return k * k * (3 - 2 * k); }
  function corpoCaido(b) {
    var f = C.t < 1.15 ? limitar(C.t / 0.3, 0, 1) : limitar((C.t - 1.15) / 0.9, 0, 0.999);
    b.por(0, C.t < 1.15 ? 'caido' : 'levantando', f, C.qx, C.qy, C.qz, C.qrumo + (C.t < 1.15 ? 0 : 0), 1);
    b.mostrar(C.cam === 3 || C.t > 0); b.visivel = false; Jogador.semSombra(C.qx, C.qy, C.qz);
  }

  // ── câmera ───────────────────────────────────────────────────────────────────────────────
  var olho = new THREE.Vector3(), alvo = new THREE.Vector3(), dirC = new THREE.Vector3(), cima = new THREE.Vector3(), qR = new THREE.Quaternion(), qV = new THREE.Quaternion(), eR = new THREE.Euler(0, 0, 0, 'YXZ'), mR = new THREE.Matrix4(), CIMA = new THREE.Vector3(0, 1, 0);
  // poste, tronco e cerca de arame passam na frente sem puxar a câmera (puxavam 4 m num quadro só)
  function bate(x, y, z, dx, dy, dz, d) { return Jogador.livreAte(x, y, z, dx, dy, dz, d); }
  function camera(imediato, dt) {
    var V = C.v, cam = Palco.camera, Q, v, tremeX = 0, tremeY = 0;
    if (!V) return;
    Q = V.Q; v = vel(V);
    if (C.tremor > 0) { var tt = relogio * 47; tremeX = Math.sin(tt) * C.tremor * C.tremor * 0.05; tremeY = Math.sin(tt * 1.31 + 1) * C.tremor * C.tremor * 0.045; }
    cima.copy(CIMA);
    if (C.cam === 1 && C.fase !== 'cai') {
      var o = V.G.olho, A = VeiculoVisual.alvo;
      // o olho vai no banco, mas a cabeça se endireita: metade do balanço da carroceria chega aqui
      if (C.k < 1) levar3(g1, A.quadril[0], A.quadril[1] + 0.74, A.quadril[2] + 0.04); else levar3(g1, o[0], o[1], o[2]);
      if (C.k < 1 && C.k > 0.85) mais3(g1, o, (C.k - 0.85) / 0.15);
      VeiculoVisual.ponto(0, g1[0], g1[1], g1[2], olho, false);
      var fica = V.carro ? 0.55 : 0.42, yaw = C.atras ? Math.PI : C.yaw + V.dir * 0.1;
      eR.set(-(Q.arfaChao * 0.85 + Q.corpoArfa * 0.4), Q.rumo, (Q.rolaChao * 0.8 - Q.corpoRola * 0.5 - Q.inclina * fica)); qV.setFromEuler(eR);
      dirC.set(Math.sin(yaw) * Math.cos(C.pitch + tremeX), -Math.sin(C.pitch + (V.carro ? 0.03 : 0.2) + tremeY), Math.cos(yaw) * Math.cos(C.pitch)).applyQuaternion(qV);
      cima.set(0, 1, 0).applyQuaternion(qV);
      if (C.k < 1 && C.fase === 'sai') olho.y = Math.max(olho.y, V.Q.y + 1.0);
      C.camYaw = Q.rumo + Math.PI;
    } else {
      // atrás do rumo, com atraso; na ré não vira para trás; no ar e derrapando segue para onde se vai
      var querYaw = Q.rumo + Math.PI, D = V.carro ? (V.id === 'picape' ? 6.5 : 6) : 4.5, altoC = V.carro ? 2.35 : 2.15, mira = V.carro ? 1.25 : 1.15, px = Q.x, py = Q.y, pz = Q.z;
      if (C.fase === 'cai') { px = C.qx; py = C.qy; pz = C.qz; D = 4; altoC = 1.9; mira = 0.5; querYaw = C.camYaw; }
      else if (v > 4 && V.vf > 0) querYaw += limitar(Math.atan2(V.vl, V.vf) * 0.45, -0.4, 0.4);
      var df = querYaw - C.camYaw; df -= Math.round(df / TAU) * TAU;
      C.camYaw += df * (imediato ? 1 : suave(1 / 0.15 * (0.35 + 0.35 * limitar(v / 8, 0, 1)), dt)); if (C.camYaw > 50 || C.camYaw < -50) C.camYaw %= TAU;
      D += limitar(v / 26, 0, 1) * 0.9;
      C.altoY = imediato || C.altoY === undefined || Math.abs(C.altoY - py) > 3 ? py : misturar(C.altoY, py, suave(9, dt));
      var y3 = C.camYaw + (C.atras ? Math.PI : C.yaw), pit = Math.atan2(altoC - mira, D) + C.pitch + limitar(-Q.arfaChao * 0.45, -0.2, 0.2), cp = Math.cos(pit), sp = Math.sin(pit);
      alvo.set(px, C.altoY + mira - 0.1, pz);
      dirC.set(Math.sin(y3) * cp, sp, Math.cos(y3) * cp);
      // três raios (meio e lados) seguram a câmera antes da parede; volta devagar para não pulsar
      var sX = Math.cos(y3) * 0.28, sZ = -Math.sin(y3) * 0.28, livre = Math.min(bate(alvo.x, alvo.y, alvo.z, dirC.x, dirC.y, dirC.z, D + 0.3), bate(alvo.x + sX, alvo.y, alvo.z + sZ, dirC.x, dirC.y, dirC.z, D + 0.3), bate(alvo.x - sX, alvo.y, alvo.z - sZ, dirC.x, dirC.y, dirC.z, D + 0.3)) - 0.3;
      // olha também por onde vai estar daqui a 0,2 s: ao passar rente a um caminhão ela já vem chegando, em vez de saltar 4 m
      var logo = v > 4 ? Math.min(livre, bate(alvo.x + V.vx * 0.2 + sX, alvo.y, alvo.z + V.vz * 0.2 + sZ, dirC.x, dirC.y, dirC.z, D + 0.3) - 0.3, bate(alvo.x + V.vx * 0.2 - sX, alvo.y, alvo.z + V.vz * 0.2 - sZ, dirC.x, dirC.y, dirC.z, D + 0.3) - 0.3) : livre;
      livre = limitar(livre / D, 0.22, 1); logo = limitar(logo / D, 0.22, 1);
      C.livre = imediato ? livre : misturar(C.livre, logo, suave(logo < C.livre ? 20 : 3.2, dt));
      if (livre < C.livre - 0.25) C.livre = livre + 0.1;
      olho.copy(alvo).addScaledVector(dirC, D * C.livre);
      var chao = Mundo.altura(olho.x, olho.z) + 0.42; if (olho.y < chao) olho.y = chao;
      // encostado em algo por trás, ela ia parar dentro do carro: sobe para cima do teto e olha adiante
      var perto = V.carro && C.fase !== 'cai' ? suave3(limitar((3.7 - D * C.livre) / 1.2, 0, 1)) : 0;
      if (perto > 0) {
        var acima = C.altoY + V.G.altura + 0.6; acima = Math.min(acima, alvo.y + bate(px, alvo.y, pz, 0, 1, 0, 2) - 0.2);
        if (acima > olho.y) olho.y = misturar(olho.y, acima, perto);
        alvo.x -= Math.sin(y3) * 5 * perto; alvo.z -= Math.cos(y3) * 5 * perto;
      }
      dirC.subVectors(alvo, olho); dirC.y += tremeY * 3; dirC.x += tremeX * 3; dirC.normalize();
    }
    if (C.mistura < 1 && !imediato) { var m = suave3(C.mistura); olho.lerpVectors(C.de, olho, m); dirC.lerpVectors(C.deOlha, dirC, m).normalize(); }
    cam.position.copy(olho); alvo.copy(olho).add(dirC); cam.up.copy(cima); cam.lookAt(alvo); cam.up.copy(CIMA);
    // o campo abre com a velocidade: é o que faz 80 parecer 80
    var campo = 1 + 0.2 * limitar((v - 5) / 21, 0, 1); C.campo = imediato ? campo : misturar(C.campo, campo, suave(2.5, dt));
    Jogador.fecharCampo(cam, C.campo * (C.cam === 1 && V.carro ? 1.06 : 1), dt, imediato);
    cam.updateMatrixWorld();
    Jogador.olhou(Math.atan2(-dirC.x, -dirC.z), -Math.asin(limitar(dirC.y, -1, 1)));
  }

  // ── o dono do corpo, para o Jogador ──────────────────────────────────────────────────────
  var dono = {
    modo: 'veiculo', passo: passo, corpo: corpoEm, camera: camera,
    definirCamera: function (c) { C.cam = c === 1 ? 1 : 3; pintarPainel(C.fase !== 'cai'); C.yaw = C.pitch = 0; camera(true, 0); },
    /** Alguém pôs o jogador em outro lugar (morte, teleporte, novo jogo): o veículo fica onde está. */
    largar: function () { var V = C.v; C.v = null; C.fase = ''; if (V) { desligarMotor(V); V.vx = V.vz = 0; V.vf = V.vl = V.giro = 0; estacionar(V); V.porta = 0; } pintarPainel(false); if (typeof SomMotor !== 'undefined') SomMotor.parar(); },
  };
  function ejetar() {
    var V = C.v; if (!V) return;
    if (C.fase === 'cai') { soltar(C.qx, C.qz, C.qrumo, C.qy); return; }
    V.vx = V.vz = 0; desligarMotor(V);
    if (!lugarDeSair(V)) { C.porta[0] = V.G.largura / 2 + 0.5; C.porta[1] = 0; C.porta[2] = 0; }
    var s = Math.sin(V.rumo), c = Math.cos(V.rumo); soltar(V.x + c * C.porta[0] + s * C.porta[2], V.z - s * C.porta[0] + c * C.porta[2], V.rumo, V.y + C.porta[1]);
  }

  // ── parado no mundo ──────────────────────────────────────────────────────────────────────
  function estacionar(V) {
    if (V.caixa) { Colisao.remover(V.caixa); V.caixa = 0; }
    V.mexido = V.mexido || V === C.v; V.ax = V.x; V.ay = V.y; V.az = V.z; V.ar = V.rumo;
    var g = V.G, meio = (g.capo + g.malas) / 2, s = Math.sin(V.rumo), c = Math.cos(V.rumo);
    V.caixa = Colisao.inserirCaixa({ x: V.x + s * meio, z: V.z + c * meio, lx: V.carro ? g.largura / 2 - 0.02 : 0.16, lz: g.comprimento / 2 - 0.03, y: V.y - 0.3, altura: V.tombado ? 0.6 : V.carro ? 1.35 : 1.15, rumo: V.rumo, tipo: 'veiculo' });
  }
  /** Cabe ali? Os três círculos livres e o chão quase plano. */
  function cabe(V, x, z, rumo) {
    var s = Math.sin(rumo), c = Math.cos(rumo), i, r = V.raio + 0.12;
    for (i = 0; i < V.bolas.length; i++) if (!Colisao.livre(x + s * V.bolas[i], z + c * V.bolas[i], r)) return false;
    if (V.carro && !Colisao.livre(x + s * (V.bolas[0] + V.bolas[2]) / 2, z + c * (V.bolas[0] + V.bolas[2]) / 2, r)) return false;
    assentar(V, x, z, rumo, Mundo.altura(x, z));
    if (typeof Mundo.aguaEm === 'function' && Mundo.aguaEm(x, z) > pl.y + 0.1) return false;
    return Math.abs(pl.arfa) < 0.24 && Math.abs(pl.rola) < 0.24;
  }
  function acharVaga(V, x, z, rumo, max) {
    var r, i, k, n;
    for (r = 0; r <= max; r += 0.6) for (n = r ? 6 + Math.round(r * 2) : 1, i = 0; i < n; i++) for (k = 0; k < 4; k++) {
      var a = i / n * TAU, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, R = rumo + k * Math.PI / 4;
      if (cabe(V, X, Z, R)) { V.x = X; V.z = Z; V.rumo = R; return true; }
    }
    return false;
  }
  /** O pedaço nasceu e o cenário dele também: o veículo acha o lugar exato (sempre o mesmo) e ganha corpo. */
  function por(V) {
    if (V.posto || V.cenario) return;
    if (!V.mexido) { var F = FIXOS[V.i]; if (!acharVaga(V, F[1], F[2], F[3], 14)) { V.x = F[1]; V.z = F[2]; } }
    V.y = Colisao.pisoEm(V.x, V.z, (V.mexido ? V.y : Mundo.altura(V.x, V.z)) + 0.6); assentar(V, V.x, V.z, V.rumo, V.y); V.y = pl.y; V.arfa = pl.arfa; V.rola = pl.rola; if (!V.carro) V.inclina = V.tombado ? 1.32 : 0.12; V.aInclina = V.inclina;
    if (!V.carro && !V.mexido) V.dir = 0.55; V.posto = true; estacionar(V); quadro(V, 1);
    if (!V.achado) {   // o que faz este andar está por perto: na primeira vez que se chega
      V.achado = true; var L = FIXOS[V.i][8]; if (L && (V.chave === 'chave-do-sedan' || V.chave === 'chave-da-picape') && typeof Historia !== 'undefined' && Historia.ligada) L = L.filter(function (q) { return q[0] !== V.chave; });   // na história, a chave do sedã está no guichê e a da picape, na caixa vermelha
      if (L && typeof Saque !== 'undefined' && Saque.soltar) { var a = V.rumo + 1.2, d = V.G.comprimento / 2 + 1.6, j; for (j = 0; j < 8; j++, a += 0.785) if (Colisao.livre(V.x + Math.sin(a) * d, V.z + Math.cos(a) * d, 0.4)) break; var x = V.x + Math.sin(a) * d, z = V.z + Math.cos(a) * d; L.forEach(function (e) { Saque.soltar(x, z, e[0], e[1]); }); }
    }
  }

  // ── o que dá para fazer com um veículo, a pé ─────────────────────────────────────────────
  var oferta = { rotulo: '', dist: 0, usar: usar, que: '', v: null }, obra = { que: '', v: null, t: 0, dura: 0, x: 0, z: 0, barulho: 0, bomba: -1, feito: 0 };
  function pecaPronta(p) { return p === 'pneu' ? conta('pneu') > 0 && conta('chave-inglesa') > 0 : p === 'bateria' ? conta('bateria') > 0 : conta(p) > 0 && conta('chave-inglesa') > 0; }
  /** O serviço que este veículo aceita agora ('' = nenhum). */
  function servico(V) {
    for (var i = 0; i < V.falta.length; i++) if (pecaPronta(V.falta[i])) return 'peca';
    if (V.furado && pecaPronta('pneu')) return 'furo';
    if (V.D.tanque && V.comb < V.D.tanque - 1 && gasolina(V) > 0) return 'abastecer';
    if (V.vida < V.D.vida * 0.86 && pecaPronta('kit-de-reparo-de-veiculo')) return 'consertar';
    return '';
  }
  /** Gasolina que há por perto: na mochila e no porta-malas dele. */
  function gasolina(V) { var n = conta('gasolina'); if (V.itens) V.itens.forEach(function (e) { if (e[0] === 'gasolina') n += e[1]; }); return n; }
  function gastarLitro(V) {
    if (Inventario.remover('gasolina', 1)) return true;
    for (var i = 0; V.itens && i < V.itens.length; i++) if (V.itens[i][0] === 'gasolina' && V.itens[i][1] > 0) { if (--V.itens[i][1] <= 0) V.itens.splice(i, 1); return true; }
    return false;
  }
  function rotuloDo(V, q) { if (q === 'peca') { for (var i = 0; i < V.falta.length; i++) if (pecaPronta(V.falta[i])) return t(V.falta[i] === 'pneu' ? 'pneu' : V.falta[i] === 'bateria' ? 'bateria' : 'consertar'); } return t(q === 'furo' ? 'pneu' : q); }
  function oQueHa(x, y, z, fx, fz) {
    var i, melhor = 1e9, O = oferta; O.rotulo = '';
    if (C.v) return null;
    if (obra.que) { O.rotulo = t('parar'); O.que = 'parar'; O.dist = 0; return O; }
    for (i = 0; i < frota.length; i++) {
      var V = frota[i]; if (!V.posto || V.cenario) continue;
      var dx = x - V.x, dz = z - V.z; if (dx * dx + dz * dz > 25 || Math.abs(y - V.y) > 1.6) continue;
      var s = Math.sin(V.rumo), c = Math.cos(V.rumo), lx = dx * c - dz * s, lz = dx * s + dz * c, g = V.G;
      var qx = limitar(lx, -g.largura / 2, g.largura / 2), qz = limitar(lz, g.malas, g.capo), ex = lx - qx, ez = lz - qz, d = Math.sqrt(ex * ex + ez * ez);
      if (d > 1.5) continue;
      if (d > 0.1) { var ox = -(ex * c + ez * s) / d, oz = -(-ex * s + ez * c) / d; if (ox * fx + oz * fz < -0.1) continue; }     // de costas para ele, não
      if (d >= melhor) continue;
      var q = servico(V), tras = lz < g.malas + (V.carro ? 0.35 : 0.3), frente = lz > g.capo - 0.95, tanque = V.carro && lx < 0 && lz < -0.2;     // a boca do tanque fica atrás, do lado esquerdo
      melhor = d; O.v = V; O.dist = 0.4 + d * 0.5;
      if (tras) { O.que = 'malas'; O.rotulo = t(nomeDasMalas(V)); }
      else if (tanque && !q && V.comb >= 1 && conta('mangueira') > 0) { O.que = 'sifao'; O.rotulo = t('sifao'); O.carro = null; }
      else if (q && (frente || (tanque && q === 'abastecer') || !pronto(V))) { O.que = q; O.rotulo = rotuloDo(V, q); }
      else if (frente && V.carro && V.falta.length) { O.que = 'defeito'; O.rotulo = t('defeito'); }
      else { O.que = 'entrar'; O.rotulo = t(V.carro ? 'entrar' : V.tombado ? 'levantar' : 'montar'); }
    }
    if (!O.rotulo) daRua(x, y, z, fx, fz);
    for (i = 0; i < BOMBAS.length && !O.rotulo; i++) {
      var bx = x - BOMBAS[i][0], bz = z - BOMBAS[i][1], bd = Math.sqrt(bx * bx + bz * bz); if (bd > (i === 4 ? 2.6 : 4.2)) continue;
      if (i < 4 && (typeof Construcoes === 'undefined' || !Colisao.pisoEm || !temBomba(i))) continue;
      O.que = 'bomba'; O.rotulo = t('bombear'); O.dist = 2.2; O.v = null; O.bomba = i;
    }
    return O.rotulo ? O : null;
  }
  // Os carros que ficaram na rua: do lado, atrás da porta, está o tanque (mangueira); na frente, o motor (chave inglesa).
  // O porta-malas deles é do Saque. Cada um só rende uma vez, e o que já foi tirado fica no save junto com os móveis.
  var MEDIDA = { sedan: [0.88, 2.15], sucata: [0.88, 2.15], viatura: [0.88, 2.15], picape: [0.95, 2.45], van: [0.97, 2.65], ambulancia: [0.97, 2.65], caminhao: [1.15, 3.75], onibus: [1.22, 5.2] }, tirado = Object.create(null); // tirado: litros que já saíram de cada tanque começado
  function litrosDo(r) { if ((r.carro.id === 'sucata' && r.carro.v) || Saque.vasculhado(r.id + ':t')) return 0; var k = Saque.resumo(r.id); return Math.max(0, Math.floor(Sorte.de(Mundo.semente, k | 0, 83)() * 7) - (tirado[k] || 0)); }
  function daRua(x, y, z, fx, fz) {
    var sifao = conta('mangueira') > 0, chaveI = conta('chave-inglesa') > 0, L = (sifao || chaveI) && typeof Cenario !== 'undefined' ? Cenario.recipientes : [], O = oferta, melhor = 1.2, i;
    for (i = 0; i < L.length; i++) {
      var r = L[i], o = r.carro, M = o && MEDIDA[o.id]; if (!M || Math.abs(r.y - y) > 1.6) continue;
      var dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz > 49) continue;
      var s = Math.sin(o.rumo), c = Math.cos(o.rumo), lx = (dx * c - dz * s) / o.escala, lz = (dx * s + dz * c) / o.escala, ex = lx - limitar(lx, -M[0], M[0]), ez = lz - limitar(lz, -M[1], M[1]), d = Math.sqrt(ex * ex + ez * ez);
      if (d >= melhor) continue;
      if (d > 0.1 && (-(ex * c + ez * s) * fx - (-ex * s + ez * c) * fz) / d < 0.2) continue;                // é preciso olhar para ele
      var q = lz > M[1] - 1 ? 'desmonte' : ex && lz < 0.1 && lz > 0.7 - M[1] ? 'sifao' : '';
      if (!q || !(q === 'sifao' ? sifao : chaveI) || Saque.vasculhado(r.id + (q === 'sifao' ? ':t' : ':m'))) continue;
      melhor = d; O.que = q; O.v = null; O.carro = r; O.rotulo = t(q); O.dist = 0.7 + d * 0.5;
    }
  }
  function nomeDasMalas(V) { return V.id === 'picape' ? 'cacamba' : V.carro ? 'malas' : 'bagageiro'; }
  // A bomba existe se há alguma coisa sólida no lugar dela (o prédio daquele posto já foi construído).
  function temBomba(i) { return !Colisao.livre(BOMBAS[i][0], BOMBAS[i][1], 3.4); }
  function usar() {
    var V = oferta.v, q = oferta.que;
    if (q === 'parar') { pararObra(true); return; }
    if (q === 'entrar') { entrar(V); return; }
    if (q === 'defeito') { aviso(t(V.falta[0] === 'pneu' ? 'faltaPneu' : V.falta[0] === 'bateria' ? 'faltaBateria' : 'faltaKit'), 4.5); return; }
    if (q === 'malas') { abrirMalas(V); return; }
    comecarObra(q, V, oferta.bomba);
  }
  function abrirMalas(V) {
    if (!V.aberto && conta(V.chave) < 1) { aviso(t('semChave'), 3); som('macaneta', 0.9, V.x, V.z); return; }
    if (!V.itens) V.itens = V.carro && typeof Saque !== 'undefined' && Saque.conteudo ? Saque.conteudo({ id: 'veiculo-' + V.i, tipo: 'porta-malas', x: V.x, y: V.y, z: V.z, predio: null, categoria: 'saque-veiculo' }) : [];
    if (V.malasQuer) return;
    V.mexido = true; som('porta-carro', 0.8, V.x, V.z); Eventos.emitir('barulho', V.x, V.z, 5, 'porta');
    // guarda e tira, como o baú da base; pesa no save do veículo e anda com ele
    if (V.G.tampa) { V.malasQuer = 1; return; }   // a tampa sobe primeiro, à vista: `andarTampa` abre a mochila
    mostrarMalas(V);
  }
  function mostrarMalas(V) {
    Jogo.abrirMochila({ bau: { titulo: t(nomeDasMalas(V)), carga: V.D.carga, itens: V.itens, mudou: function () { for (var i = V.itens.length - 1; i >= 0; i--) if (!(V.itens[i][1] > 0)) V.itens.splice(i, 1); }, fim: function () { som('porta-carro', 0.7, V.x, V.z); V.malasQuer = 0; } } });
  }
  /** A tampa do porta-malas sobe em 0,4 s; aberta, mostra o que há; fechada a lista, desce. */
  function andarTampa(dt) {
    for (var i = 0; i < frota.length; i++) {
      var V = frota[i]; if (V.malas === V.malasQuer || !V.G.tampa) continue;
      V.malas = V.malasQuer ? Math.min(1, V.malas + dt / 0.4) : Math.max(0, V.malas - dt / 0.35); quadro(V, 1);
      if (V.malas === 1) mostrarMalas(V);
    }
  }
  /** As palhetas varrem enquanto chove no carro ligado; ao parar, terminam a volta e deitam. */
  function andarPalhetas(V, dt) {
    var chove = V.motor && V.carro && typeof Clima !== 'undefined' && Clima.chuva > 0.05 && !(typeof Tunel !== 'undefined' && Tunel.coberto(V.x, V.y + 1, V.z));
    V.limpa = limitar(V.limpa + (chove ? dt : -dt) / 1.2, 0, 1);
    if (!chove && !V.varre) return;
    var a = V.varre; V.varre += dt * (Clima.chuva > 0.6 ? 7.2 : 4.6);
    if (a < Math.PI && V.varre >= Math.PI || V.varre >= TAU) som('limpador', C.cam === 1 ? 0.8 : 0.3, undefined, undefined, V.varre >= TAU ? VOLTA : undefined);
    if (V.varre >= TAU) V.varre = chove ? V.varre - TAU : 0;
  }
  var VOLTA = { tom: 0.86 };
  // Serviço leva tempo: um anel fecha; andar, apanhar ou tocar de novo interrompe.
  function comecarObra(q, V, bomba) {
    var O = obra; O.que = q; O.v = V; O.t = 0; O.feito = 0; O.barulho = 0; O.bomba = bomba; O.x = Jogador.pos.x; O.z = Jogador.pos.z; O.carro = q === 'sifao' || q === 'desmonte' ? oferta.carro : null;
    if (q === 'sifao') {
      O.dura = 2 * (V ? Math.min(20, Math.floor(V.comb)) : litrosDo(O.carro));
      if (!O.dura) { Saque.marcar(O.carro.id + ':t'); O.que = ''; aviso(t('tanqueSeco'), 2.5); return; }
    } else if (q === 'desmonte') O.dura = 10; else
    if (q === 'peca') { for (var i = 0; i < V.falta.length; i++) if (pecaPronta(V.falta[i])) O.peca = V.falta[i]; O.dura = O.peca === 'pneu' ? 8 : O.peca === 'bateria' ? 4 : 6; }
    else if (q === 'furo') O.dura = 8; else if (q === 'consertar') O.dura = 6;
    else if (q === 'abastecer') O.dura = Math.min(gasolina(V), Math.floor(V.D.tanque - V.comb));
    else if (q === 'bomba') {
      if (litros[bomba] < 1) { O.que = ''; aviso(t('bombaVazia'), 2.5); return; }
      O.v = perto(BOMBAS[bomba][0], BOMBAS[bomba][1], 8.5); if (O.v && O.v.comb > O.v.D.tanque - 1) O.v = null;
      O.dura = 2 * Math.min(litros[bomba], O.v ? Math.floor(O.v.D.tanque - O.v.comb) : 10);
    }
    Entrada.desligar('correr');
  }
  function perto(x, z, r) { var m = null, d2 = r * r; frota.forEach(function (V) { if (!V.posto || V.cenario || !V.D.tanque) return; var d = (V.x - x) * (V.x - x) + (V.z - z) * (V.z - z); if (d < d2) { d2 = d; m = V; } }); return m; }
  function pararObra(avisa) { if (!obra.que) return; obra.que = ''; if (typeof Hud !== 'undefined' && Hud.progresso) Hud.progresso(-1); if (avisa) som('cancelar', 0.7); }
  function andarObra(dt) {
    var O = obra, V = O.v, p = Jogador.pos, dx = p.x - O.x, dz = p.z - O.z, item = O.que === 'desmonte' ? 'chave-inglesa' : O.que === 'abastecer' || O.que === 'bomba' || O.que === 'sifao' ? 'gasolina' : O.que === 'consertar' ? 'kit-de-reparo-de-veiculo' : O.que === 'furo' ? 'pneu' : O.peca;
    if (C.v || dx * dx + dz * dz > 0.12 || (typeof Sobrevivencia !== 'undefined' && Sobrevivencia.morto)) { pararObra(true); return; }
    O.t += dt; O.barulho -= dt;
    if (O.barulho <= 0) { O.barulho = 0.9; var liquido = item === 'gasolina'; som(liquido ? 'despejar' : 'ferramenta', 0.9, p.x, p.z); Eventos.emitir('barulho', p.x, p.z, O.que === 'bomba' ? 10 : O.que === 'desmonte' ? 20 : liquido ? 4 : 12, 'conserto'); }
    if (typeof Hud !== 'undefined' && Hud.progresso) Hud.progresso(Math.min(1, O.t / O.dura), O.que === 'bomba' || O.carro || O.que === 'sifao' ? t(O.que === 'bomba' ? 'bombear' : O.que) : V ? rotuloDo(V, O.que === 'peca' || O.que === 'furo' ? O.que : O.que) || t('consertar') : '', item);
    if (O.que === 'abastecer') { while (O.feito < Math.floor(O.t + 1e-6) && O.feito < O.dura) { O.feito++; if (!gastarLitro(V)) { O.t = O.dura; break; } V.comb = Math.min(V.D.tanque, V.comb + 1); V.mexido = true; } }
    else if (O.que === 'bomba') { while (O.feito < Math.floor(O.t / 2 + 1e-6) && O.feito < O.dura / 2) { O.feito++; if (V) { V.comb = Math.min(V.D.tanque, V.comb + 1); V.mexido = true; } else if (!Inventario.adicionar('gasolina', 1, 'bomba')) { if (typeof Saque !== 'undefined' && Saque.avisarFalta) Saque.avisarFalta(Inventario.motivo); O.t = O.dura; break; } litros[O.bomba] = Math.max(0, litros[O.bomba] - 1); } }
    else if (O.que === 'sifao') { // um litro a cada 2 s; o que ficou no tanque continua lá
      while (O.feito < Math.floor(O.t / 2 + 1e-6) && O.feito < O.dura / 2) {
        if (!Inventario.adicionar('gasolina', 1, 'sifao')) { if (Saque.avisarFalta) Saque.avisarFalta(Inventario.motivo); O.t = O.dura; break; }
        O.feito++; if (V) { V.comb = Math.max(0, V.comb - 1); V.mexido = true; } else { var kt = Saque.resumo(O.carro.id); tirado[kt] = (tirado[kt] || 0) + 1; if (!litrosDo(O.carro)) { delete tirado[kt]; Saque.marcar(O.carro.id + ':t'); } }
      }
    }
    if (O.t < O.dura) return;
    if (O.que === 'desmonte') desmontar(O.carro);
    if (O.que === 'peca') { if (Inventario.remover(O.peca, 1)) { V.falta.splice(V.falta.indexOf(O.peca), 1); V.mexido = true; if (O.peca === 'kit-de-reparo-de-veiculo') V.vida = Math.min(V.D.vida, V.vida + 40); } }
    else if (O.que === 'furo') { if (Inventario.remover('pneu', 1)) { V.furado = false; V.mexido = true; } }
    else if (O.que === 'consertar') { if (Inventario.remover('kit-de-reparo-de-veiculo', 1)) { V.vida = Math.min(V.D.vida, V.vida + 40); V.mexido = true; } }
    if (V) quadro(V, 1);
    pararObra(false); som('confirmar', 0.8);
  }
  // Sucata sempre; pneu e bateria, às vezes: são eles que põem um veículo quebrado para andar.
  function desmontar(r) {
    var s = Sorte.de(Mundo.semente, Saque.resumo(r.id) | 0, 84), L = [['sucata', 2 + Math.floor(s() * 3)], ['parafuso', 2 + Math.floor(s() * 5)]], p = Jogador.pos, caiu = false;
    if (!(r.carro.id === 'sucata' && r.carro.v)) { if (s() < 0.2) L.push(['pneu', 1]); if (s() < 0.16) L.push(['bateria', 1]); if (s() < 0.3) L.push(['fio-eletrico', 1]); }
    Saque.marcar(r.id + ':m');
    L.forEach(function (e) { var q = Inventario.adicionar(e[0], e[1], 'desmonte'); if (q < e[1]) { caiu = true; Saque.soltar(p.x + 0.4, p.z + 0.4, e[0], e[1] - q, 0); } });
    if (caiu) aviso(t('noChao'), 3);
  }
  Eventos.ouvir('dano-jogador', function (q, x, z, tipo) { if (obra.que && tipo !== 'fome' && tipo !== 'sede') { pararObra(true); aviso(t('cancelado'), 1.4); } });

  // ── painel na tela ───────────────────────────────────────────────────────────────────────
  var P = { el: null, vel: null, comb: null, dano: null, posto: { v: -1, c: -1, d: -1, sair: '' }, t: 0, sair: null, forte: null };
  var CSS = '#painel-veiculo{position:absolute;left:50%;bottom:calc(12px*var(--k) + env(safe-area-inset-bottom));transform:translateX(-50%);display:none;align-items:center;gap:calc(11px*var(--k));height:calc(62px*var(--k));padding:0 calc(13px*var(--k));background:linear-gradient(rgba(10,17,15,.5),rgba(10,17,15,.78));border-bottom:3px solid var(--placa)}'
    + 'body.no-veiculo #painel-veiculo{display:flex}body.no-veiculo #mira,body.veiculo-caindo #mira,body.veiculo-caindo #toque .botao{display:none}body.no-veiculo #barulho{top:auto;bottom:calc(80px*var(--k) + env(safe-area-inset-bottom))}body.veiculo-dentro #barulho{left:calc(208px*var(--k));top:calc(132px*var(--k));bottom:auto}'
    // por dentro o painel do carro é a vista: o da tela vai para baixo das barras
    + 'body.veiculo-dentro #painel-veiculo{left:calc(12px*var(--k) + env(safe-area-inset-left));top:calc(62px*var(--k));bottom:auto;transform:none}'
    + 'body.veiculo-dentro #estados{top:calc(132px*var(--k))}body.veiculo-dentro #estados.com-botao{top:calc(184px*var(--k))}body.veiculo-dentro #toque .t-enfaixar{top:calc(132px*var(--k))}'   // o que se sente vai para baixo do painel
    + '#painel-veiculo .v{display:flex;flex-direction:column;align-items:flex-end;min-width:calc(56px*var(--k));line-height:.9;font-variant-numeric:tabular-nums}#painel-veiculo .v b{font-size:calc(34px*var(--k));font-weight:800}#painel-veiculo .v small{font-size:max(12px,12px*var(--k));opacity:.75}'
    + '#painel-veiculo .m{display:grid;grid-template-columns:auto calc(74px*var(--k));align-items:center;gap:calc(5px*var(--k)) calc(7px*var(--k));font-size:max(12px,12px*var(--k))}#painel-veiculo .m i{position:relative;height:calc(9px*var(--k));background:rgba(6,12,10,.6);border:1px solid rgba(240,233,212,.45);overflow:hidden}'
    + '#painel-veiculo .m i::before{content:"";position:absolute;inset:0;transform-origin:0 50%;transform:scaleX(var(--q,0));background:var(--c)}#painel-veiculo .m i::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(25% - 1px),rgba(6,12,10,.6) calc(25% - 1px) 25%)}'
    + '#painel-veiculo .pouco{color:var(--perigo);animation:piscar 1.2s ease-in-out infinite}#painel-veiculo.bici .comb{display:none}';
  function criarPainel() {
    if (P.el) return;
    var css = document.createElement('style'), hud = document.getElementById('hud'); css.textContent = CSS; document.head.appendChild(css);
    var d = P.el = document.createElement('div'); d.id = 'painel-veiculo';
    d.innerHTML = '<span class="v"><b>0</b><small>' + t('kmh') + '</small></span><span class="m"><span class="comb">' + t('comb') + '</span><i class="comb" style="--c:#dca444"></i><span class="dano">' + t('dano') + '</span><i class="dano" style="--c:#8fc0b6"></i></span>';
    (hud || document.body).appendChild(d);
    P.vel = d.querySelector('b'); P.comb = d.querySelectorAll('.comb'); P.dano = d.querySelectorAll('.dano');
  }
  function pintarPainel(liga) {
    if (!P.el) return;
    document.body.classList.toggle('no-veiculo', !!liga);
    document.body.classList.toggle('veiculo-dentro', !!liga && C.cam === 1);
    document.body.classList.toggle('veiculo-caindo', C.fase === 'cai');
    if (liga) { P.el.classList.toggle('bici', C.v.id === 'bicicleta'); P.posto.v = P.posto.c = P.posto.d = -1; P.posto.sair = ''; P.t = 0; if (typeof Toque !== 'undefined' && Toque.veiculo) Toque.veiculo(C.v.id, t('sair'), t('forte')); painel(0); }
  }
  function painel(dt) {
    P.t -= dt; if (P.t > 0 || !C.v || !P.el) return;
    P.t = 0.1;
    var V = C.v, k = Math.round(vel(V) * 3.6), c = V.D.tanque ? Math.round(V.comb / V.D.tanque * 40) : 0, d = Math.ceil(V.vida / V.D.vida * 40), s = vel(V) > 2 ? t('pular') : t('sair'), W = P.posto;
    if (k !== W.v) { W.v = k; P.vel.textContent = k; }
    if (c !== W.c) { W.c = c; P.comb[1].style.setProperty('--q', c / 40); P.comb[0].classList.toggle('pouco', c < 5); }
    if (d !== W.d) { W.d = d; P.dano[1].style.setProperty('--q', d / 40); P.dano[1].style.setProperty('--c', d < 8 ? '#ff6b4a' : d < 20 ? '#dca444' : '#8fc0b6'); P.dano[0].classList.toggle('pouco', d < 8); }
    if (s !== W.sair) { W.sair = s; if (typeof Toque !== 'undefined' && Toque.rotuloSair) Toque.rotuloSair(s); }
  }

  // ── desenho dos que estão à vista ────────────────────────────────────────────────────────
  function nivelDe(V, d) { return Palco.q.nome === 'baixa' ? (V === C.v || d < 7 ? 1 : 0) : V === C.v || d < (Palco.q.nome === 'alta' ? 26 : 17) ? 2 : d < (Palco.q.nome === 'alta' ? 45 : 30) ? 1 : 0; }
  var ordem = [];
  function aoDesenhar(cam) {
    if (!VeiculoVisual.pronto) return;
    var i, k = 0, V, longe = Math.min(Palco.q.longe, Palco.cena.fog ? Palco.cena.fog.far : 1e9) + 3, aceso = -1, melhor = 1e9;
    VeiculoVisual.comecar();
    if (C.v) { VeiculoVisual.desenhar(0, C.v.Q, nivelDe(C.v, 0)); k = 1; if (C.v.Q.farol > 0.02 || C.v.Q.freio > 0.3) aceso = 0; }
    for (; k < VeiculoVisual.VAGAS; k++) {
      V = null; melhor = 1e9;
      for (i = 0; i < frota.length; i++) {
        var W = frota[i]; if (W === C.v || !W.posto || W.cenario) continue;
        var dx = W.x - cam.position.x, dz = W.z - cam.position.z, d = Math.sqrt(dx * dx + dz * dz);
        if (d > longe || d >= melhor || (k > 0 && ordem[k - 1] >= 0 && jaFoi(k, i))) continue;
        melhor = d; V = W;
      }
      if (!V) { for (; k < 3; k++) ordem[k] = -1; break; }
      ordem[k] = V.i; V.longe = melhor;
      if (V.vistoEm === undefined || relogio - V.vistoEm > 0.5) { V.vistoEm = relogio; quadro(V, 1); }
      VeiculoVisual.desenhar(k, V.Q, nivelDe(V, melhor));
    }
    var e = escuro(); if (aceso === 0 && e > 0.15) VeiculoVisual.acender(0, C.v.Q, C.v.Q.farol * Math.min(1, e * 1.3), C.v.Q.freio > 0.9 ? 1 : C.v.Q.farol * 0.3);
    if (aceso === 0 && C.v.Q.farol > 0.02) iluminar(C.v, Palco.clima, C.v.Q.farol * Math.min(1, e * 1.2));
    VeiculoVisual.terminar();
  }
  // O farol toma o lugar da lanterna de mão nas contas de luz do clima (30-palco: [2] lugar e força, [3] rumo e borda):
  // mato, cerca e Afogado se acendem de verdade à frente do carro, sem luz a mais na cena.
  function iluminar(V, cl, forca) {
    if (!cl || cl.length < 16) return;
    var Q = V.Q, s = Math.sin(Q.rumo), c = Math.cos(Q.rumo), corre = V.carro || V.D.tanque ? limitar(vel(V) / 16, 0, 1) : 0, d = V.G.capo - 0.5 + corre * 10, y = (V.id === 'picape' ? 1.05 : 0.9) + corre * 1.1; // a conta só alcança 27 m: correndo, ela começa mais à frente (o leque cobre o começo)
    cl[8] = Q.x + s * d; cl[9] = Q.y + y; cl[10] = Q.z + c * d; cl[11] = forca * (V.id === 'bicicleta' ? 0.9 : V.carro ? 2.7 : 2);
    cl[12] = s; cl[13] = Math.sin(Q.arfaChao) - 0.03 - corre * 0.07; cl[14] = c; cl[15] = V.carro ? 0.74 : 0.8;
  }
  function jaFoi(k, i) { for (var a = C.v ? 1 : 0; a < k; a++) if (ordem[a] === i) return true; return false; }

  // ── sistema ──────────────────────────────────────────────────────────────────────────────
  function zerar() {
    tirado = Object.create(null);
    var i; if (C.v) { dono.largar(); }
    pararObra(false);
    for (i = 0; i < frota.length; i++) if (frota[i].caixa) Colisao.remover(frota[i].caixa);
    frota.length = 0; for (i = 0; i < FIXOS.length; i++) frota.push(novo(i));
    for (i = 0; i < BOMBAS.length; i++) litros[i] = BOMBAS[i][2];
    sorteio = Sorte.de(64, 9, 3); pegou.fill(-9);
  }
  var olhada = 0;
  function atualizar(dt) {
    relogio += dt; olhada -= dt; andarTampa(dt); if (C.v) andarPalhetas(C.v, dt);
    if (obra.que) andarObra(dt);
    if (olhada <= 0) {
      olhada = 0.25; var p = Jogador.pos, i;
      for (i = 0; i < frota.length; i++) {
        var V = frota[i]; if (V.posto || V.cenario || Math.abs(V.x - p.x) > 105 || Math.abs(V.z - p.z) > 105) continue;
        if (!pedacosProntos(V)) { V.espera = 0.5; continue; }
        V.espera -= 0.25; if (V.espera <= 0) por(V);
      }
    }
    if (typeof SomMotor !== 'undefined') { if (C.v && C.fase !== 'cai') SomMotor.atualizar(C.v, dt, C.buzina > 0, comando); }
  }
  function pedacosProntos(V) { // o pedaço e os vizinhos (o cenário deles pode ocupar a vaga)
    var a, b, T0 = Pedacos.TAM, F = V.mexido ? V : null, x = F ? F.x : FIXOS[V.i][1], z = F ? F.z : FIXOS[V.i][2];
    for (a = -1; a <= 1; a += 2) for (b = -1; b <= 1; b += 2) if (!Pedacos.pronto(Math.floor((x + a * 14) / T0), Math.floor((z + b * 14) / T0))) return false;
    return typeof Cenario === 'undefined' || !Cenario.pendentes;
  }
  function arred(v, k) { return Math.round(v * k) / k; }
  function salvar() {
    var L = [], d = {}, i;
    for (i = 0; i < frota.length; i++) {
      var V = frota[i], f = 0, j; if (V.cenario || (!V.mexido && !V.achado)) continue;
      if (!V.mexido) { L.push([i]); continue; }                                // só visto: o que ficou no chão não nasce de novo
      if (V.furado) f |= 1; if (V.tombado) f |= 2; if (V.aberto) f |= 4;
      FIXOS[i][5].forEach(function (p, n) { if (V.falta.indexOf(p) >= 0) f |= 8 << n; });
      j = [i, arred(V.x, 100), arred(V.y, 100), arred(V.z, 100), arred(((V.rumo % TAU) + TAU) % TAU, 1000), arred(V.comb, 100), arred(V.vida, 10), f]; if (V.itens) j.push(V.itens.map(function (e) { return e.slice(0, 3); }));
      L.push(j);
    }
    if (L.length) d.v = L; d.b = litros.map(function (v) { return arred(v, 10); });
    if (C.v && C.fase !== 'cai') d.d = [C.v.i, C.cam];
    var T1 = Object.keys(tirado).slice(-30).map(function (k) { return [+k, tirado[k]]; }); if (T1.length) d.t = T1;
    return d;
  }
  function n(v, p, a, b) { return Number.isFinite(v) ? limitar(v, a, b) : p; }
  function carregar(d) {
    zerar();
    if (!d || typeof d !== 'object') return;                                   // save de antes dos veículos: todos no lugar
    (Array.isArray(d.v) ? d.v : []).slice(0, FIXOS.length).forEach(function (e) {
      if (!Array.isArray(e) || !frota[e[0]] || frota[e[0]].cenario) return;
      var V = frota[e[0]]; V.achado = true; if (e.length < 8) return;
      if (!Number.isFinite(e[1]) || !Number.isFinite(e[3])) return;
      V.x = V.ax = n(e[1], V.x, -1010, 1010); V.y = V.ay = n(e[2], 0, -200, 500); V.z = V.az = n(e[3], V.z, -1010, 1010); V.rumo = V.ar = n(e[4], V.rumo, -10, 10); V.comb = n(e[5], V.comb, 0, V.D.tanque); V.vida = n(e[6], V.vida, 0, V.D.vida);
      var f = n(e[7], 4, 0, 255) | 0; V.furado = !!(f & 1); V.tombado = !!(f & 2); V.aberto = !!(f & 4); V.falta = FIXOS[V.i][5].filter(function (p, k) { return f & (8 << k); }); V.mexido = true;
      if (Array.isArray(e[8])) V.itens = e[8].filter(function (q) { return Array.isArray(q) && typeof q[0] === 'string' && Number.isFinite(q[1]) && q[1] > 0; }).slice(0, 60);
    });
    if (Array.isArray(d.b)) for (var i = 0; i < BOMBAS.length; i++) litros[i] = n(d.b[i], litros[i], 0, 200);
    if (Array.isArray(d.t)) d.t.slice(0, 30).forEach(function (e) { if (Array.isArray(e) && Number.isFinite(e[0]) && Number.isFinite(e[1])) tirado[e[0] >>> 0] = n(e[1], 0, 0, 6); });
    if (Array.isArray(d.d) && frota[d.d[0]] && frota[d.d[0]].mexido) sentarJa(frota[d.d[0]], d.d[1]);
  }
  /** Volta ao banco sem animação (save feito dirigindo). */
  function sentarJa(V, cam) {
    V.posto = true; assentar(V, V.x, V.z, V.rumo, V.y); V.arfa = pl.arfa; V.rola = pl.rola; V.y = V.ay = pl.y; V.tombado = false; V.vx = V.vz = 0;
    if (V.caixa) { Colisao.remover(V.caixa); V.caixa = 0; }
    C.v = V; C.fase = 'dirige'; C.t = 9; C.k = 1; C.sobra = 0; C.yaw = C.pitch = 0; C.cam = cam === 1 ? 1 : 3; C.mistura = 1; C.tremor = 0; C.camYaw = V.rumo + Math.PI; C.apoio = 1; C.livre = 1; V.aberto = true;
    V.motor = !!V.D.tanque && pronto(V); V.rot = 0.14;
    quadro(V, 1); Jogador.pos.set(V.x, V.y, V.z); Jogador.entregar(dono); pintarPainel(true); camera(true, 0);
  }
  Sistemas.registrar({
    nome: 'veiculos', ordem: 64,
    aquece: function () { var L = []; Malhas.dirigiveis.forEach(function (id) { [0, 1, 2].forEach(function (k) { L.push(function () { Malhas.dirigivel(id, k); }); }); }); return L; },   // era a maior fatia da carga
    iniciar: function () { VeiculoVisual.iniciar(); criarPainel(); protegerMotorista(); zerar(); Palco.aoDesenhar(aoDesenhar); Jogador.registrarInteracao(oQueHa); },
    novaPartida: zerar, atualizar: atualizar, salvar: salvar, carregar: carregar,
    aoPausar: function (p) { if (p) { pararObra(false); C.buzina = 0; comando.acel = comando.freio = comando.volante = 0; comando.mao = false; } if (typeof SomMotor !== 'undefined') SomMotor.pausar(p); },
    descartar: function () { VeiculoVisual.descartar(); },
  });

  var desenharDeVerdade = null;
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.veiculos = {
    cena: function () { return Palco.cena; },
    frota: function () { return frota.map(function (V) { return { i: V.i, id: V.id, x: V.x, y: V.y, z: V.z, rumo: V.rumo, comb: V.comb, vida: V.vida, falta: V.falta.slice(), furado: V.furado, tombado: V.tombado, posto: V.posto, cenario: V.cenario, tampa: V.malas, varre: V.varre, limpa: V.limpa, motor: V.motor, aberto: V.aberto, itens: V.itens ? V.itens.length : -1 }; }); },
    estado: function () { var V = C.v; return V ? { i: V.i, id: V.id, fase: C.fase, x: V.x, y: V.y, z: V.z, rumo: V.rumo, v: vel(V), vf: V.vf, vl: V.vl, dir: V.dir, giro: V.giro, inclina: V.inclina, solo: V.solo, comb: V.comb, vida: V.vida, motor: V.motor, rot: V.rot, marcha: V.marcha, cam: C.cam, noAr: V.noAr, arfa: V.arfa, rola: V.rola, ma: V.ma, mr: V.mr, k: C.k, preso: V.preso, livre: C.livre, sobe: Palco.camera.position.y - V.y - V.G.altura, porta: V.porta } : null; },
    /** Leva o veículo `i` para (x, z) já pronto para usar. */
    levar: function (i, x, z, rumo, op) { var V = frota[i]; if (V.caixa) { Colisao.remover(V.caixa); V.caixa = 0; } V.x = V.ax = x; V.z = V.az = z; V.y = V.ay = Colisao.pisoEm(x, z, Mundo.altura(x, z) + 1); V.rumo = V.ar = rumo || 0; V.vx = V.vz = V.vf = V.vl = V.giro = 0; V.mexido = V.posto = V.achado = true; V.tombado = false; V.falta = []; V.aberto = true; V.comb = V.D.tanque; V.vida = V.D.vida; V.furado = false; if (op) for (var k in op) V[k] = op[k]; assentar(V, V.x, V.z, V.rumo, V.y); V.y = V.ay = pl.y; V.arfa = pl.arfa; V.rola = pl.rola; V.inclina = V.aInclina = V.carro ? 0 : V.tombado ? 1.32 : 0.1; V.dir = 0; if (V !== C.v) estacionar(V); V.vistoEm = undefined; quadro(V, 1); return true; },
    sentar: function (i, cam) { if (C.v) dono.largar(); sentarJa(frota[i], cam || 3); return true; }, definir: function (i, op) { for (var k in op) frota[i][k] = op[k]; quadro(frota[i], 1); },
    entrar: function (i) { return entrar(frota[i]); }, sair: pedirSair, contato: function () { var y = Jogador.yaw, o = oQueHa(Jogador.pos.x, Jogador.pos.y, Jogador.pos.z, -Math.sin(y), -Math.cos(y)); return o ? { rotulo: o.rotulo, que: o.que } : null; }, usar: usar,
    escurecer: function (v) { escuroDeProva = v; },
    /** `n` passos de `dt` segundos só do veículo: confere se 20 e 60 quadros dão no mesmo. */
    passo: function (dt, n) { for (var i = 0; i < n; i++) passo(dt); },
    /** Desliga o desenho para o motorista de prova correr minutos de estrada em segundos. */
    semDesenho: function (sim) { if (!desenharDeVerdade) desenharDeVerdade = Palco.desenhar; Palco.desenhar = sim ? function () {} : desenharDeVerdade; },
    /** Câmera solta [x, y, z, alvoX, alvoY, alvoZ] e desenha: só para fotografar. */
    foto: function (a, corpo) { var c = Palco.camera; if (!corpo) Jogador.boneco.mostrar(false); c.position.set(a[0], a[1], a[2]); c.up.set(0, 1, 0); alvo.set(a[3], a[4], a[5]); c.lookAt(alvo); c.fov = a[6] || 45; c.updateProjectionMatrix(); Palco.desenhar(); },
    olhar: function (yaw, pitch) { C.yaw = yaw; C.pitch = pitch; C.solto = -1e9; }, litros: function () { return litros.slice(); }, obra: function () { return obra.que; },
    /** Os carros parados que há por perto: onde estão, quanto têm no tanque e o que já se tirou deles. */
    parados: function () { return Cenario.recipientes.filter(function (r) { return r.carro && MEDIDA[r.carro.id]; }).map(function (r) { var o = r.carro; return { id: r.id, de: o.id, v: o.v, x: o.x, y: o.y, z: o.z, rumo: o.rumo, escala: o.escala, meia: MEDIDA[o.id], litros: litrosDo(r), t: Saque.vasculhado(r.id + ':t'), m: Saque.vasculhado(r.id + ':m'), vista: [r.troca ? r.troca.aberto : -1, r.desmonte ? r.desmonte.aberto : -1] }; }); }, cargaNaTela: function () { return frota.filter(function (V) { return V.posto && V.G.carga && V.Q.carga; }).length; }, malas: function (i) { return frota[i].itens ? JSON.parse(JSON.stringify(frota[i].itens)) : null; },
    /** Alturas do veículo e do corpo, para conferir mão no volante e pé no pedal. */
    corpo: function () { var m = new THREE.Matrix4(), v = new THREE.Vector3(), r = {}, L = Jogador.boneco.lugares, B = Malhas.BONECO, inv = new THREE.Matrix4(); VeiculoVisual.matriz(0, inv); inv.invert(); [['maoE', 6, B.mao], ['maoD', 7, B.mao], ['peE', 8, 0.37], ['peD', 9, 0.37]].forEach(function (q) { m.fromArray(L[q[1]]); v.set(0, -q[2], 0).applyMatrix4(m).applyMatrix4(inv); r[q[0]] = [v.x, v.y, v.z]; }); r.alvo = JSON.parse(JSON.stringify(VeiculoVisual.alvo)); return r; },
  };

  return {
    /** O veículo em que se está, ou null: { id, x, y, z, rumo, vida, comb }. */
    get atual() { return C.v; }, /** Dentro de um carro de teto e vidro: 0 não, 1 vendo de dentro, 0,4 vendo de fora. */ get abrigo() { return !C.v || !C.v.carro || C.fase === 'cai' ? 0 : C.cam === 1 ? 1 : 0.4; }, get dirigindo() { return !!C.v && C.fase === 'dirige'; }, get camera() { return C.v ? C.cam : 0; },
    entrar: function (i) { return frota[i] ? entrar(frota[i]) : false; }, sair: pedirSair, frota: frota,
    get velocidade() { return C.v ? vel(C.v) : 0; },
  };
})();
