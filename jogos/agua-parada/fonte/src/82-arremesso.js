// Arremesso: o que acontece com a granada, a garrafa incendiária e a isca sonora depois que saem da mão, e o arco que
// aparece enquanto se segura o botão. Números em ativos/dados/armas.json; regras em plano/30-sistemas.md §3.4.
// Quem cuida da mão (preparar, soltar, cancelar, sacar a próxima) é o 56-armas; aqui é o que voa, quebra, queima e toca.
//
//   Arremesso.mostrar(id)          desenha o arco deste quadro (chamar a cada passo com o botão preso)
//   Arremesso.lancar(id)           solta de verdade, pelo mesmo caminho do arco
//   Arremesso.explodir(x, y, z, D) a explosão, também a do lança-granadas
//
// O arco e o voo usam a MESMA conta (`andar`): onde o anel está é onde cai. Desenho: uma malha para o arco, os anéis e as
// labaredas (1 chamada), mais uma por objeto no ar.
var Arremesso = (function () {
  var TEXTOS = {
    'pt-BR': { ensina: 'Segure o botão de ataque para ver o arco. Solte para arremessar', molhou: 'Água demais: não pegou fogo' },
    en: { ensina: 'Hold the attack button to see the arc. Release to throw', molhou: 'Too much water: it did not catch fire' },
    es: { ensina: 'Mantén el botón de ataque para ver el arco. Suelta para lanzar', molhou: 'Demasiada agua: no prendió' },
  };
  var T = TEXTOS[IDIOMA] || TEXTOS['pt-BR'], PI = Math.PI;
  var GRAV = 13, ERGUE = 0.25, PASSO = 1 / 30;              // gravidade do voo; quanto o arco sobe acima do olhar (rad)
  var MAX_V = 8, MAX_F = 3, LINGUAS = 34, MAX_Z = 40, MAX_Q = 340, LADOS = 40;
  // raio de colisão, quanto quica, quanto freia no chão, giro (rad/s)
  var FEITIO = { granada: [0.04, 0.36, 0.62, 11], 'garrafa-incendiaria': [0.05, 0, 0, 8], 'isca-sonora': [0.06, 0.24, 0.5, 7] };
  var voos = [], fogos = [], i0;
  for (i0 = 0; i0 < MAX_V; i0++) voos.push({ id: '', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, giro: 0, eixo: 0, parado: 0, quicou: 0, pulso: 0, toca: 0, rastro: 0, malha: null });
  for (i0 = 0; i0 < MAX_F; i0++) fogos.push({ vivo: false, x: 0, y: 0, z: 0, r: 0, t: 0, dura: 0, relogio: 0, som: 0, fumo: 0, luz: null });
  var queima = new Float32Array(MAX_Z), faisca = new Float32Array(MAX_Z), relogioQueima = 0, relogioJogador = 0;
  var clarao = { luz: null, t: 0 }, arco = { id: '', n: 0, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, bateu: false, px: new Float32Array(180) };
  var ensinou = false, sorte = Sorte.de(82, 5, 7);
  var bate = { x: 0, y: 0, z: 0, dist: 0, tipo: '', id: 0, nx: 0, ny: 1, nz: 0 }, corpo = { id: -1, dist: 0, parte: '', x: 0, y: 0, z: 0 }, B0 = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  var _o = new THREE.Vector3(), _d = new THREE.Vector3(), _a = new THREE.Vector3(), _q = new THREE.Vector3(), _m = new THREE.Matrix4(), _e = new THREE.Euler();

  function som(nome, v, x, z, op) { return typeof Som !== 'undefined' && Som.tocar(nome, v, x, z, op) === true; }
  function chove() { return typeof Clima !== 'undefined' && Clima.chuva > 0.05; }

  // ── o voo ────────────────────────────────────────────────────────────────────────────────
  /** De onde e com que velocidade sai da mão agora. O arco parte do ombro e segue o olhar, um pouco acima dele. */
  function daMao(B, D) {
    Jogador.mira(_o, _d); Jogador.raioDaCamera(_a, _d);
    var plano = Math.sqrt(_d.x * _d.x + _d.z * _d.z), ux = plano > 1e-4 ? _d.x / plano : -Math.sin(Jogador.yaw), uz = plano > 1e-4 ? _d.z / plano : -Math.cos(Jogador.yaw);
    var olha = Math.asin(limitar(_d.y, -1, 1)), e = Math.min(1.25, olha + ERGUE * Math.cos(olha)), v = Math.sqrt(D.arremesso * GRAV);
    B.x = _o.x; B.y = _o.y; B.z = _o.z;
    if (Jogador.cam === 1) {                                // um palmo à direita e à frente do olho, se não houver parede ali
      var dx = -uz * 0.2 + ux * 0.3, dz = ux * 0.2 + uz * 0.3, d = Math.sqrt(dx * dx + dz * dz);
      if (!Colisao.raio(_o.x, _o.y - 0.06, _o.z, dx / d, 0, dz / d, d + 0.08, bate)) { B.x += dx; B.z += dz; B.y -= 0.06; }
    }
    B.vx = ux * Math.cos(e) * v; B.vy = Math.sin(e) * v; B.vz = uz * Math.cos(e) * v;
  }
  /** Um passo do voo. Devolve 0 (no ar), 1 (bateu no mundo, veja `bate`) ou 2 (bateu num Afogado, veja `corpo`). */
  function andar(B, dt, raio, corpos) {
    B.vy -= GRAV * dt;
    var v = Math.sqrt(B.vx * B.vx + B.vy * B.vy + B.vz * B.vz), L = v * dt; if (L < 1e-5) return 0;
    var dx = B.vx / v, dy = B.vy / v, dz = B.vz / v, achou = Colisao.raio(B.x, B.y, B.z, dx, dy, dz, L + raio, bate), fim = achou ? bate.dist : L + raio;
    if (corpos && Afogados.raio(B.x, B.y, B.z, dx, dy, dz, fim, corpo)) { fim = Math.max(0, corpo.dist - raio); B.x += dx * fim; B.y += dy * fim; B.z += dz * fim; return 2; }
    if (!achou) { B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt; return 0; }
    fim = Math.max(0, fim - raio); B.x += dx * fim; B.y += dy * fim; B.z += dz * fim;
    if (!Number.isFinite(bate.nx) || !(bate.nx || bate.ny || bate.nz)) { bate.nx = -dx; bate.ny = 0; bate.nz = -dz; }
    return 1;
  }
  function lancar(id) {
    var D = Dados.arma(id), F = FEITIO[id], B = null, i; if (!D || !F || !garantir()) return false;
    for (i = 0; i < MAX_V; i++) if (!voos[i].id) { B = voos[i]; break; }
    if (!B) { B = voos[0]; for (i = 1; i < MAX_V; i++) if (voos[i].t > B.t) B = voos[i]; tirar(B); }   // cheio: o mais velho sai
    daMao(B, D);
    B.id = id; B.t = 0; B.giro = 0; B.eixo = Jogador.yaw; B.parado = 0; B.quicou = 0; B.pulso = 0; B.toca = 0; B.rastro = 0; B.dona = true;
    B.malha.geometry = Malhas.arma(id); B.malha.visible = true; vestir(B);
    som('golpe-ar', 0.7, Jogador.pos.x, Jogador.pos.z);
    return true;
  }
  function tirar(B) { B.id = ''; if (B.malha) B.malha.visible = false; }
  function vestir(B) {
    var treme = B.toca > 0 ? Math.sin(B.t * 74) * 0.09 : 0, deita = B.parado ? (B.id === 'granada' ? 1.45 : 0) : 0;
    _e.set(B.parado ? deita : -B.giro, B.eixo, treme, 'YXZ'); B.malha.matrix.makeRotationFromEuler(_e);
    B.malha.matrix.setPosition(B.x, B.y + (B.parado && B.id === 'isca-sonora' ? 0.02 : 0), B.z); B.malha.matrixWorldNeedsUpdate = true;
  }
  function voar(B, dt) {
    var D = Dados.arma(B.id), F = FEITIO[B.id], r, v; if (!D) { tirar(B); return; }
    B.t += dt;
    if (!B.parado) {
      B.giro += F[3] * dt * (B.quicou ? 0.7 : 1);
      r = andar(B, dt, F[0], true);
      if (B.id === 'garrafa-incendiaria') {
        if ((B.rastro -= dt) <= 0) { B.rastro = 0.035; Efeitos.soltar('fogo', 1, B.x, B.y + 0.1, B.z, 0, 0.4, 0, 0.5, 0.4); }
        if (r) { quebrar(B, D, r); return; }
      } else if (r === 2) {                                 // no peito: cai aos pés
        som('golpe-carne', 0.5, B.x, B.z); if (Afogados.ferirEm(corpo.id, 1, B.vx, B.vz, 'golpe', false, 0.4)) { /* só o susto */ }
        B.vx *= -0.12; B.vz *= -0.12; B.vy = 0;
      } else if (r === 1) quicar(B, F);
      if (B.y < Mundo.altura(B.x, B.z) - 6 || B.t > 12) { tirar(B); return; }
    }
    if (B.id === 'granada') { if (B.t >= D.espoleta) { tirar(B); explodir(B.x, B.y, B.z, D); return; } } else if (B.id === 'isca-sonora') { if (tocarIsca(B, D, dt)) return; }
    vestir(B);
  }
  function quicar(B, F) {
    var n = bate, vn = B.vx * n.nx + B.vy * n.ny + B.vz * n.nz, forca = -vn, k = 1 + F[1];
    if (vn > 0) return;
    B.vx -= n.nx * vn * k; B.vy -= n.ny * vn * k; B.vz -= n.nz * vn * k;
    B.vx *= F[2] + 0.2 * (1 - Math.abs(n.ny)); B.vz *= F[2] + 0.2 * (1 - Math.abs(n.ny)); B.quicou++;
    if (forca > 0.8) { som('quica', limitar(forca / 9, 0.2, 1), B.x, B.z); if (forca > 3) Efeitos.soltar('poeira', 3, B.x, B.y, B.z, n.nx, n.ny, n.nz, 1, 0.6); }
    if (n.ny > 0.6 && Math.abs(B.vy) < 1.1 && B.vx * B.vx + B.vz * B.vz < 1.4) { B.parado = B.t || 0.01; B.vx = B.vy = B.vz = 0; }
  }

  // ── a isca ───────────────────────────────────────────────────────────────────────────────
  /** Assentou, o despertador dispara: `duracao` segundos chamando quem ouve. Devolve true quando sumiu. */
  function tocarIsca(B, D, dt) {
    if (!B.parado) return false;
    var t = B.t - B.parado - 0.35; if (t < 0) return false;
    if (t > D.duracao) { B.toca = 0; if (t > D.duracao + 8) { tirar(B); return true; } return false; }   // acabou a corda
    B.toca = t; B.pulso -= dt;
    if (B.pulso <= 0) {
      B.pulso += 0.5; som('isca-toca', 1, B.x, B.z);
      Eventos.emitir('barulho', B.x, B.z, D.barulho, 'isca'); Afogados.distrair(B.x, B.z, D.barulho);
    }
    return false;
  }

  // ── o fogo da garrafa ────────────────────────────────────────────────────────────────────
  function quebrar(B, D, r) {
    var x = B.x, y = B.y, z = B.z, k; tirar(B);
    if (r === 1 && bate.ny < 0.6) { x += bate.nx * 0.35; z += bate.nz * 0.35; }          // na parede: escorre para o pé dela
    som('garrafa-quebra', 1, x, z); Eventos.emitir('barulho', x, z, D.barulho, 'garrafa');
    for (k = 0; k < 6; k++) Efeitos.capsula(x, y + 0.05, z, (sorte() - 0.5) * 3.4, 0.8 + sorte() * 2, (sorte() - 0.5) * 3.4, 'vidro');
    y = Colisao.pisoEm(x, z, y + 0.2);
    if (Mundo.aguaEm(x, z) > y + 0.06) { Efeitos.soltar('nevoa', 14, x, Mundo.aguaEm(x, z), z, 0, 1, 0, 1.6, 0.8); som('fogo-apaga', 0.9, x, z); Hud.aviso(T.molhou, 2.5); return; }
    acender(x, y, z, D);
  }
  function coberto(x, y, z) { return Colisao.raio(x, y + 0.3, z, 0, 1, 0, 14, bate); }
  function acender(x, y, z, D) {
    var F = null, i; for (i = 0; i < MAX_F; i++) if (!fogos[i].vivo) { F = fogos[i]; break; }
    if (!F) { F = fogos[0]; for (i = 1; i < MAX_F; i++) if (fogos[i].t > F.t) F = fogos[i]; apagar(F); }
    F.vivo = true; F.x = x; F.y = y; F.z = z; F.r = D.raio; F.t = 0; F.dura = D.duracao * (chove() && !coberto(x, y, z) ? 0.5 : 1); F.relogio = 0; F.som = 0; F.fumo = 0;
    F.luz = typeof Clima !== 'undefined' ? Clima.luzJa(Clima.porLuz(x, y + 0.75, z, 'fogo', 9, 13)) : null;
    labaredas(fogos.indexOf(F), F);
    Efeitos.soltar('fogo', 20, x, y + 0.2, z, 0, 0.5, 0, 4.5, 1); Efeitos.riscar(10, x, y + 0.2, z, 0, 0.8, 0, 6);
    Efeitos.marca(x, y, z, 0, 1, 0, D.raio * 0.92, 0x120e0a, 0.82, 50, 1.6);
    som('fogo-acende', 1, x, z);
  }
  function apagar(F) { F.vivo = false; if (F.luz) { Clima.tirarLuz(F.luz); F.luz = null; } forcas[fogos.indexOf(F)] = 0; }
  function forcaDe(F) { return Math.min(1, F.t / 0.35) * limitar((F.dura - F.t) / 1.4, 0, 1); }
  function andarFogos(dt) {
    var i, k, F, f, p = Jogador.pos, pisa = false, alguma = false, arde = false;
    relogioQueima -= dt; relogioJogador -= dt; var bateu = relogioQueima <= 0; if (bateu) relogioQueima = 0.25;
    for (k = 0; k < MAX_F; k++) {
      F = fogos[k]; if (!F.vivo) continue;
      F.t += dt; if (F.t >= F.dura) { apagar(F); som('fogo-apaga', 0.6, F.x, F.z); continue; }
      alguma = true; f = forcas[k] = forcaDe(F); if (F.luz) F.luz.forca = 9 * f;
      if ((F.som -= dt) <= 0) { F.som = 1.1; som('fogueira', 1.5 * f, F.x, F.z); }
      if ((F.relogio -= dt) <= 0) { F.relogio = 0.5; Eventos.emitir('barulho', F.x, F.z, Dados.arma('garrafa-incendiaria').barulho, 'fogo'); }
      if ((F.fumo -= dt) <= 0) { F.fumo = 0.13; var a = sorte() * 6.283, r = F.r * Math.sqrt(sorte()) * 0.8; Efeitos.soltar('fumo', 1, F.x + Math.cos(a) * r, F.y + 0.9, F.z + Math.sin(a) * r, 0, 1, 0, 1.1, 0.3); if (sorte() < 0.5) Efeitos.soltar('faisca', 1, F.x + Math.cos(a) * r, F.y + 0.4, F.z + Math.sin(a) * r, 0, 1, 0, 3.4, 0.3); }
      if (f < 0.25) continue;
      var dx = p.x - F.x, dz = p.z - F.z; if (dx * dx + dz * dz < F.r * F.r && Math.abs(p.y - F.y) < 1.2) pisa = true;
      if (bateu) for (i = 0; i < MAX_Z; i++) if (Afogados.vivo(i) && Afogados.lugar(i, _q)) { dx = _q.x - F.x; dz = _q.z - F.z; if (dx * dx + dz * dz < F.r * F.r && Math.abs(_q.y - F.y) < 1.4) queima[i] = 2.2; }   // sai do fogo ainda ardendo
    }
    if (pisa && relogioJogador <= 0 && Jogador.modo === 'ape') { relogioJogador = 0.5; Sobrevivencia.ferir(Dados.arma('garrafa-incendiaria').dano * 0.25, 'fogo', p.x, p.z); }
    for (i = 0; i < MAX_Z; i++) {
      if (queima[i] <= 0) continue;
      if (!Afogados.vivo(i) || !Afogados.lugar(i, _q)) { queima[i] = 0; continue; }
      arde = true; queima[i] -= dt;
      // eles são quase só água: ardem e fumegam vapor ao mesmo tempo
      if ((faisca[i] -= dt) <= 0) { faisca[i] = 0.09; Efeitos.soltar(sorte() < 0.6 ? 'fogo' : 'nevoa', 1, _q.x + (sorte() - 0.5) * 0.4, _q.y + 0.4 + sorte() * 1.2, _q.z + (sorte() - 0.5) * 0.4, 0, 1, 0, 0.8, 0.3); }
      if (bateu) { Afogados.ferirEm(i, Dados.arma('garrafa-incendiaria').dano * 0.25, 0, 0, 'fogo'); if (!Afogados.vivo(i)) { Efeitos.soltar('nevoa', 8, _q.x, _q.y + 1, _q.z, 0, 1, 0, 1.6, 0.7); queima[i] = 0; } }
    }
    return alguma || arde;
  }

  // ── a explosão ───────────────────────────────────────────────────────────────────────────
  /** Há parede entre a explosão e o ponto? Terra, tronco e cerca não protegem. */
  function protegido2(x, y, z, tx, ty, tz) {
    var dx = tx - x, dy = ty - y, dz = tz - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < 0.6) return false;
    return !!Colisao.raio(x, y, z, dx / d, dy / d, dz / d, d - 0.35, bate) && !/^(terreno|circulo|tronco|arvore|cerca)$/.test(bate.tipo);
  }
  function explodir(x, y, z, D) {
    var R = D.raio, chao = Colisao.pisoEm(x, z, y + 0.3), i, k, p = Jogador.pos, dx, dz, d, dano, n = Math.max(0, Mundo.aguaEm(x, z) - chao);
    garantir(); y = Math.max(y, chao + 0.15);
    var q = nuvens[0].t > nuvens[1].t ? nuvens[0] : nuvens[1]; q.x = x; q.y = y + 0.35; q.z = z; q.t = 0; q.s = sorte() * 6.28;
    Efeitos.soltar('fogo', 18, x, y + 0.4, z, 0, 0.7, 0, 9, 1);
    Efeitos.soltar(n > 0.1 ? 'agua' : 'terra', 26, x, y + 0.1, z, 0, 1.1, 0, 9, 0.7);
    for (k = 0; k < 14; k++) { var a = k / 14 * 2 * PI; Efeitos.soltar(n > 0.1 ? 'nevoa' : 'poeira', 1, x + Math.cos(a) * 0.5, y + 0.1, z + Math.sin(a) * 0.5, Math.cos(a), 0.12, Math.sin(a), 9, 0.1); }   // a onda que corre no chão
    Efeitos.riscar(22, x, y + 0.3, z, 0, 0.6, 0, 13);
    if (n <= 0.1) { Efeitos.marca(x, chao, z, 0, 1, 0, R * 0.3, 0x14110d, 0.85, 60); Efeitos.marca(x, chao, z, 0, 1, 0, R * 0.14, 0x050403, 0.9, 60); }
    som('explosao', 1, x, z);
    if (clarao.luz) Clima.tirarLuz(clarao.luz);
    clarao.luz = typeof Clima !== 'undefined' ? Clima.luzJa(Clima.porLuz(x, y + 1.6, z, 'vela', 16, 24)) : null; clarao.t = 0.4;
    for (i = 0; i < MAX_Z; i++) {
      if (!Afogados.lugar(i, _q)) continue;
      dx = _q.x - x; dz = _q.z - z; d = Math.sqrt(dx * dx + dz * dz + Math.pow(Math.max(0, Math.abs(_q.y - y) - 1.5), 2));
      if (d > R || protegido2(x, y + 0.4, z, _q.x, _q.y + 1.1, _q.z)) continue;
      dano = D.dano * (1 - 0.7 * d / R);
      Efeitos.respingo(_q.x, _q.y + 1.1, _q.z, dx / (d || 1), dz / (d || 1), 1);
      Afogados.ferirEm(i, dano, dx, dz, 'explosao', true, 6); Eventos.emitir('acerto', _q.x, _q.z, dano, 'explosao');
    }
    dx = p.x - x; dz = p.z - z; d = Math.sqrt(dx * dx + dz * dz + Math.pow(p.y - chao, 2));
    if (d < R * 3) Jogador.tranco(limitar((R * 3 - d) / R * 2.6, 0, 6), (sorte() - 0.5) * limitar((R * 3 - d) / R * 5, 0, 8));
    if (d < R && Jogador.modo === 'ape' && !protegido2(x, y + 0.4, z, p.x, p.y + 1, p.z)) Sobrevivencia.ferir(D.dano * 0.5 * (1 - 0.7 * d / R), 'explosao', x, z);
    Eventos.emitir('barulho', x, z, 120, 'explosao');
  }

  // ── desenho: arco, anéis e labaredas numa malha só ───────────────────────────────────────
  var malha = null, forcas = new Float32Array(MAX_F + 1), pos, cor, luz, nq = 0, VQ = MAX_Q * 6, VL = MAX_F * LINGUAS * 6, CORPOS = 6, POR_CORPO = 5, VC = CORPOS * POR_CORPO * 6;   // e as chamas em quem queima
  function v3(x, y, z, r, g, b, a, u, w) { var i = nq * 3, j = nq * 4; pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; cor[j] = r; cor[j + 1] = g; cor[j + 2] = b; cor[j + 3] = a; luz[j] = u; luz[j + 1] = w; luz[j + 2] = 0; luz[j + 3] = 0; nq++; }
  function garantir() {
    if (malha) return true;
    if (typeof Palco === 'undefined' || !Palco.cena) return false;
    var g = new THREE.BufferGeometry(), N = VQ + VL + VC, i, m; pos = new Float32Array(N * 3); cor = new Float32Array(N * 4); luz = new Float32Array(N * 4);
    [['position', pos, 3], ['aCor', cor, 4], ['aLuz', luz, 4]].forEach(function (q) { var a = new THREE.BufferAttribute(q[1], q[2]); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(q[0], a); });
    // aLuz: no guia (lado, comprimento, 0, 0); na labareda (meia largura, altura, 1 + semente, qual fogo)
    m = new THREE.ShaderMaterial({
      name: 'arremesso', transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, fog: true, toneMapped: false,
      uniforms: Palco.uniformes({ forcas: { value: forcas } }),
      vertexShader: [
        'attribute vec4 aCor; attribute vec4 aLuz; uniform float tempo; uniform float forcas[ 4 ]; varying vec4 vC; varying vec4 vP;', '#include <fog_pars_vertex>',
        'void main() {',
        '  vec3 m = position; vC = aCor; vP = aLuz;',
        '  if ( aLuz.z > 0.5 ) {', // labareda: cartão em pé, virado para quem olha, que cresce e encolhe
        '    float f = forcas[ int( aLuz.w + 0.5 ) ], t = tempo * 6.5 + aLuz.z * 41.0, h = 0.82 + 0.16 * sin( t ) + 0.12 * sin( t * 1.71 );',
        '    vec3 dir = normalize( vec3( viewMatrix[ 0 ][ 0 ], 0.0, viewMatrix[ 2 ][ 0 ] ) );',
        '    m += dir * aLuz.x * ( 0.45 + 0.55 * f ) + vec3( sin( t * 0.4 ) * 0.05, aLuz.y * h * f, cos( t * 0.37 ) * 0.05 ); vP = vec4( sign( aLuz.x ), step( 0.01, aLuz.y ), aLuz.z, f );',
        '  }',
        '  vec4 mvPosition = viewMatrix * vec4( m, 1.0 ); gl_Position = projectionMatrix * mvPosition;',
        '#include <fog_vertex>', '}'].join('\n'),
      fragmentShader: [
        'varying vec4 vC; varying vec4 vP; uniform float tempo;', '#include <fog_pars_fragment>',
        'void main() {',
        '  if ( vP.z < -0.01 ) {',
        '    float an = atan( vP.y, vP.x ) + vP.w, r = length( vP.xy ) * ( 1.0 + 0.13 * sin( an * 3.0 ) + 0.09 * sin( an * 7.0 + vP.w * 3.0 ) );',
        '    float a = vC.a * ( 1.0 - smoothstep( 1.0 + vP.z, 0.92, r ) ); vec3 c = vC.rgb * ( 0.72 + 0.4 * vP.y + 0.35 * ( 1.0 - r ) );',
        '    float fd = clamp( ( length( vNevoa ) - fogNear ) / ( fogFar - fogNear ), 0.0, 1.0 ); a *= 1.0 - fd * 0.75; gl_FragColor = vec4( c * a, a ); return; }',
        '  if ( vP.z < 0.5 ) { float r = length( vP.xy ), a = vC.a * ( 1.0 - smoothstep( 0.62, 1.0, r ) ); gl_FragColor = vec4( vC.rgb * a, a ); return; }',
        '  float nd = length( vNevoa ), nf = clamp( ( nd - fogNear ) / ( fogFar - fogNear ), 0.0, 1.0 );',
        '  float y = vP.y, q = vP.z * 24.0, x = vP.x + ( sin( y * 5.0 - tempo * 9.0 + q ) * 0.3 + sin( y * 12.0 - tempo * 16.0 + q * 1.7 ) * 0.14 ) * y, w = ( 1.0 - y ) * ( 0.62 + 1.3 * y );',
        '  float k = smoothstep( w, w * 0.25, abs( x ) ) * smoothstep( 0.0, 0.08, y ), n = k * ( 1.0 - y * 0.8 );',
        '  vec3 c = mix( vec3( 0.82, 0.13, 0.02 ), vec3( 1.0, 0.72, 0.28 ), n * n ) * k * vP.w * ( 1.0 - nf * 0.6 );',
        '  gl_FragColor = vec4( c, k * 0.55 * ( 1.0 - y * 0.7 ) * vP.w );', '}'].join('\n'),
    });
    malha = new THREE.Mesh(g, m); malha.name = 'arremesso'; malha.frustumCulled = false; malha.matrixAutoUpdate = false; malha.visible = false; malha.renderOrder = 5; Palco.cena.add(malha);
    for (i = 0; i < MAX_V; i++) { var q = voos[i].malha = new THREE.Mesh(Malhas.arma('granada'), Malhas.material('personagem')); q.name = 'arremessado'; q.frustumCulled = false; q.matrixAutoUpdate = false; q.visible = false; Palco.cena.add(q); }
    return true;
  }
  /** Espalha as línguas do fogo `k` no chão em volta do ponto, mais altas no meio. As que cairiam atrás da parede não nascem. */
  function labaredas(k, F) {
    garantir(); var o = VQ + k * LINGUAS * 6, i, j, V = [-1, 0, 1, 0, 1, 1, -1, 0, 1, 1, -1, 1], poucas = Palco.info().qualidade === 'baixa' ? 20 : LINGUAS;
    for (i = 0; i < LINGUAS; i++) {
      var r = F.r * 0.93 * Math.sqrt((i + 0.3) / LINGUAS), a = i * 2.39996 + sorte() * 0.5, x = F.x + Math.cos(a) * r, z = F.z + Math.sin(a) * r, y = Colisao.pisoEm(x, z, F.y + 0.6), tem = i % 5 < (poucas < LINGUAS ? 3 : 5) && Math.abs(y - F.y) < 0.9;
      if (tem && r > 0.4 && Colisao.raio(F.x, F.y + 0.35, F.z, Math.cos(a), 0, Math.sin(a), r, bate) && bate.tipo !== 'terreno') tem = false;
      var alto = tem ? (1.5 - 0.95 * r / F.r) * (0.7 + sorte() * 0.55) : 0, larg = tem ? 0.26 + sorte() * 0.2 : 0, s = sorte();
      for (j = 0; j < 6; j++) { var n = o + i * 6 + j; pos[n * 3] = x; pos[n * 3 + 1] = y - 0.03; pos[n * 3 + 2] = z; luz[n * 4] = V[j * 2] * larg; luz[n * 4 + 1] = V[j * 2 + 1] * alto; luz[n * 4 + 2] = 1 + s; luz[n * 4 + 3] = k; }
    }
    subir();
  }
  var CANTOS = [-1, 0, 1, 0, 1, 1, -1, 0, 1, 1, -1, 1], ONDE = [0, 0.75, 0, 0.62, 0.3, -0.16, 1.05, 0.06, 0.55, 0.24, 0.16, 0.3, 0.1, 0.6, 0.26, 0.05, 1.35, -0.03, 0.5, 0.2, -0.05, 0.1, -0.13, 0.7, 0.28];   // x, y, z, alto, meia largura
  /** Chamas nos corpos que ardem (os 6 primeiros): acompanham cada um a cada passo. */
  function vestirCorpos() {
    var c = 0, i, l, j, n, A = malha.geometry.attributes, o = VQ + VL; forcas[MAX_F] = 1;
    for (i = 0; i < MAX_Z && c < CORPOS; i++) {
      if (!(queima[i] > 0) || !Afogados.lugar(i, _q)) continue;
      var f = Math.min(1, queima[i] / 0.5);
      for (l = 0; l < POR_CORPO; l++) for (j = 0; j < 6; j++) {
        n = o + (c * POR_CORPO + l) * 6 + j; pos[n * 3] = _q.x + ONDE[l * 5]; pos[n * 3 + 1] = _q.y + ONDE[l * 5 + 1]; pos[n * 3 + 2] = _q.z + ONDE[l * 5 + 2];
        luz[n * 4] = CANTOS[j * 2] * ONDE[l * 5 + 4] * f; luz[n * 4 + 1] = CANTOS[j * 2 + 1] * ONDE[l * 5 + 3] * f; luz[n * 4 + 2] = 1 + ((i * 0.37 + l * 0.21) % 0.95); luz[n * 4 + 3] = MAX_F;
      }
      c++;
    }
    if (!c && !corpos) return;
    for (n = o + c * POR_CORPO * 6; n < o + VC; n++) { luz[n * 4] = 0; luz[n * 4 + 1] = 0; luz[n * 4 + 2] = 1; luz[n * 4 + 3] = MAX_F; }
    corpos = c; A.position.needsUpdate = A.aLuz.needsUpdate = true;
  }
  var corpos = 0;
  function subir() { var A = malha.geometry.attributes; A.position.needsUpdate = A.aCor.needsUpdate = A.aLuz.needsUpdate = true; }
  function ponto(x, y, z, r, c, a, macio, gira) {                          // bolinha de frente para a câmera
    if (nq + 6 > VQ) return; var M = Palco.camera.matrixWorld.elements, X = [-1, 1, 1, -1, 1, -1], Y = [-1, -1, 1, -1, 1, 1], i;
    for (i = 0; i < 6; i++) v3(x + (M[0] * X[i] + M[4] * Y[i]) * r, y + (M[1] * X[i] + M[5] * Y[i]) * r, z + (M[2] * X[i] + M[6] * Y[i]) * r, c[0], c[1], c[2], a, X[i], Y[i]);
    if (macio) for (i = nq - 6; i < nq; i++) { luz[i * 4 + 2] = -macio; luz[i * 4 + 3] = gira; }   // novelo: borda macia e irregular
  }
  /** Anel deitado que acompanha o chão. `fatias` pares ficam vazias quando `traco`. */
  function anel(x, y, z, r, larg, c, a, traco) {
    var i, L = r < 1 ? 24 : LADOS, a0, a1, y0, y1, c0, s0, c1, s1, p = 0, r0 = r - larg, r1 = r + larg;
    for (i = 0; i <= L; i++) {
      a1 = i / L * 2 * PI; c1 = Math.cos(a1); s1 = Math.sin(a1); y1 = Colisao.pisoEm(x + c1 * r, z + s1 * r, y + 0.7); if (Math.abs(y1 - y) > 1.2) y1 = y; y1 += 0.05;
      if (i && !(traco && i % 2) && nq + 6 <= VQ) {
        v3(x + c0 * r0, y0, z + s0 * r0, c[0], c[1], c[2], a, 0, -1); v3(x + c0 * r1, y0, z + s0 * r1, c[0], c[1], c[2], a, 0, 1); v3(x + c1 * r1, y1, z + s1 * r1, c[0], c[1], c[2], a, 0, 1);
        v3(x + c0 * r0, y0, z + s0 * r0, c[0], c[1], c[2], a, 0, -1); v3(x + c1 * r1, y1, z + s1 * r1, c[0], c[1], c[2], a, 0, 1); v3(x + c1 * r0, y1, z + s1 * r0, c[0], c[1], c[2], a, 0, -1);
      }
      a0 = a1; c0 = c1; s0 = s1; y0 = y1; p = a0;
    }
    return p;
  }
  // A bola de fogo: novelos que incham, passam do amarelo ao laranja, ao escuro, e sobem. 0,9 s, duas ao mesmo tempo.
  var nuvens = [{ x: 0, y: 0, z: 0, t: 9, s: 0 }, { x: 0, y: 0, z: 0, t: 9, s: 0 }], NOVELOS = 24, CALOR = [[0.075, 0.068, 0.062], [0.2, 0.115, 0.07], [1.05, 0.4, 0.07], [1.25, 0.95, 0.42]], corN = [0, 0, 0], CLARO = [1.3, 1.02, 0.62];
  function rolar(q) {
    if (q.t < 0.075) ponto(q.x, q.y + 0.6, q.z, 4.6, CLARO, 0.85, 0.98, q.s);   // o clarão dos primeiros dois quadros
    for (var i = NOVELOS - 1; i >= 0; i--) {                 // os de fora primeiro, o miolo aceso por cima
      var k = i / (NOVELOS - 1), a = i * 2.39996 + q.s, alto = (i * 0.618) % 1, chao = Math.sqrt(1 - alto * alto * 0.85), t = q.t / (0.5 + 0.4 * ((i * 0.377) % 1)), u = Math.min(1, t), abre = 1 - Math.pow(1 - u, 3); if (t >= 1) continue;
      var d = (0.2 + 2.0 * Math.sqrt(k)) * abre, h = limitar(1.25 - u * 1.9 - k * 0.2 + ((i * 7) % 5 - 2) * 0.09, 0, 1) * 3, e = Math.min(2, Math.floor(h)), m = h - e, al = u < 0.5 ? 0.9 : 0.9 * (1 - (u - 0.5) / 0.5);
      for (var c = 0; c < 3; c++) corN[c] = misturar(CALOR[e][c], CALOR[e + 1][c], m);
      ponto(q.x + Math.cos(a) * d * chao, q.y + alto * d * 1.15 + u * u * 1.1, q.z + Math.sin(a) * d * chao, 0.28 + (0.95 - 0.25 * k) * abre, corN, al, 0.8, a);
    }
  }
  var CREME = [1, 0.94, 0.76], AMARELO = [1, 0.74, 0.2], PERIGO = [1, 0.3, 0.14];
  /** O arco deste quadro: refaz o voo até a primeira batida. */
  function mostrar(id) {
    var D = Dados.arma(id), F = FEITIO[id], n = 0, k, r = 0; if (!D || !F) return;
    daMao(B0, D); arco.id = id; arco.bateu = false;
    for (k = 0; k < 90 && n < 60; k++) { r = andar(B0, PASSO, F[0], id === 'garrafa-incendiaria'); if (r) break; if (k < 40 || k % 2) { arco.px[n * 3] = B0.x; arco.px[n * 3 + 1] = B0.y; arco.px[n * 3 + 2] = B0.z; n++; } }
    arco.n = n; arco.x = B0.x; arco.y = B0.y; arco.z = B0.z; arco.bateu = r > 0; arco.ny = r === 1 ? bate.ny : 1; arco.quadro = 2;
  }
  function desenhar(arde) {
    if (!malha) return;
    var k, i, B, cam = Palco.camera.position, algo = false, p = Jogador.pos, antes = nq, D, d; nq = 0;
    if (arco.quadro > 0) {                                    // o arco some sozinho no quadro em que ninguém o pediu
      arco.quadro--; D = Dados.arma(arco.id);
      for (k = 0; k < arco.n; k++) { i = k * 3; d = Math.sqrt(Math.pow(arco.px[i] - cam.x, 2) + Math.pow(arco.px[i + 1] - cam.y, 2) + Math.pow(arco.px[i + 2] - cam.z, 2)); if (d > 0.7) ponto(arco.px[i], arco.px[i + 1], arco.px[i + 2], 0.014 + d * 0.0042, CREME, 0.25 + 0.65 * k / Math.max(1, arco.n)); }
      if (arco.bateu) {
        var piso = Colisao.pisoEm(arco.x, arco.z, arco.y + 0.3), R = D.raio || 0.55; d = Math.sqrt(Math.pow(p.x - arco.x, 2) + Math.pow(p.z - arco.z, 2));
        var c = D.raio && d < D.raio + 0.3 ? PERIGO : AMARELO;
        anel(arco.x, piso, arco.z, R, D.raio ? 0.07 : 0.05, c, 0.85, !!D.raio); ponto(arco.x, arco.y, arco.z, 0.05 + d * 0.006, c, 1);
      }
    }
    if (nuvens[0].t < 0.9) rolar(nuvens[0]); if (nuvens[1].t < 0.9) rolar(nuvens[1]);
    for (k = 0; k < MAX_V; k++) {
      B = voos[k]; if (!B.id) continue;
      if (B.id === 'granada' && B.quicou && Math.pow(p.x - B.x, 2) + Math.pow(p.z - B.z, 2) < 110) anel(B.x, Colisao.pisoEm(B.x, B.z, B.y + 0.3), B.z, Dados.arma('granada').raio, 0.08, PERIGO, 0.35 + 0.35 * Math.sin(B.t * (6 + B.t * 5)), true);
      if (B.toca > 0) for (i = 0; i < 2; i++) { var f = (B.toca * 1.0 + i * 0.5) % 1; anel(B.x, B.y - 0.06, B.z, 0.25 + f * 2.6, 0.045, AMARELO, 0.5 * (1 - f), false); }
    }
    for (k = nq; k < antes; k++) { cor[k * 4 + 3] = 0; luz[k * 4] = 9; }
    if (nq || antes) subir();
    vestirCorpos();
    algo = nq > 0 || antes > 0 || arde; malha.visible = algo;
  }

  // ── sistema ──────────────────────────────────────────────────────────────────────────────
  function limpar() {
    voos.forEach(tirar); fogos.forEach(function (F) { if (F.vivo) apagar(F); }); queima.fill(0); arco.quadro = 0; nuvens[0].t = nuvens[1].t = 9;
    if (clarao.luz) { Clima.tirarLuz(clarao.luz); clarao.luz = null; }
    if (malha) desenhar(false);
  }
  Sistemas.registrar({
    nome: 'arremesso', ordem: 62.5,                            // depois dos Afogados (62): acerta quem já andou neste passo
    aquece: function () { return Object.keys(FEITIO).map(function (id) { return function () { Malhas.arma(id); }; }); },
    iniciar: garantir,
    novaPartida: function () { limpar(); ensinou = false; },
    atualizar: function (dt) {
      for (var k = 0; k < MAX_V; k++) if (voos[k].id) voar(voos[k], dt);
      for (k = 0; k < 2; k++) { var q = nuvens[k], ta = q.t; q.t += dt; if (ta < 0.32 && q.t >= 0.32) for (var f = 0; f < 9; f++) Efeitos.soltar('fumo', 1, q.x + (sorte() - 0.5) * 3, q.y + 0.5 + sorte() * 2.2, q.z + (sorte() - 0.5) * 3, 0, 0.5, 0, 1.2, 1); }   // o rolo que fica no ar
      var arde = andarFogos(dt);
      if (clarao.luz) { clarao.t -= dt; if (clarao.t <= 0) { Clima.tirarLuz(clarao.luz); clarao.luz = null; } else clarao.luz.forca = 16 * clarao.t / 0.4 * (clarao.t / 0.4); }
      desenhar(arde);
    },
    salvar: function () { return { e: ensinou ? 1 : 0 }; },
    carregar: function (d) { limpar(); ensinou = !!(d && d.e); },
    descartar: function () {
      if (!malha) return; limpar(); Palco.cena.remove(malha); malha.geometry.dispose(); malha.material.dispose(); malha = null;
      voos.forEach(function (B) { Palco.cena.remove(B.malha); B.malha = null; });
    },
  });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.arremesso = {
    estado: function () {
      return { voos: voos.filter(function (B) { return B.id; }).map(function (B) { return { id: B.id, x: B.x, y: B.y, z: B.z, t: B.t, parado: !!B.parado, toca: B.toca, quicou: B.quicou }; }),
        fogos: fogos.filter(function (F) { return F.vivo; }).map(function (F) { return { x: F.x, y: F.y, z: F.z, t: F.t, dura: F.dura, forca: forcaDe(F) }; }),
        arco: { mostra: arco.quadro > 0, bateu: arco.bateu, x: arco.x, y: arco.y, z: arco.z, n: arco.n }, quadros: nq / 6, visivel: !!malha && malha.visible, corpos: corpos, ardendo: Array.prototype.filter.call(queima, function (q) { return q > 0; }).length };
    },
    explodir: function (x, y, z, id) { explodir(x, y, z, Dados.arma(id || 'granada')); }, acender: function (x, y, z) { acender(x, y, z, Dados.arma('garrafa-incendiaria')); }, limpar: limpar,
  };

  return {
    mostrar: mostrar, lancar: lancar, explodir: explodir, limpar: limpar,
    /** Na primeira vez que uma dessas vai para a mão, diz como se joga. */
    ensinar: function () { if (!ensinou) { ensinou = true; Hud.aviso(T.ensina, 5); } },
  };
})();
