// Afogados: os inimigos. Por enquanto só o `andarilho`. Reserva fixa de 40 num lote de `Bonecos`
// (6 chamadas de desenho para todos), dados em vetores tipados paralelos e nada alocado por quadro.
// Estados e números: plano/30-sistemas.md, seção 4. Afogados não entram no save.
var Afogados = (function () {
  var MAX = 40;
  // Tabela 4.1 do plano (depois vem de `Dados.afogado(id)`).
  var TIPOS = {
    andarilho: { vida: 60, vagar: 0.8, perseguir: 2.6, dano: 10, intervalo: 1.4, alcance: 1.3, visao: 24, audicao: 1.0, tetoAudicao: 100 },
  };
  // Alvo de ativos em volta do jogador, pelo número da zona (ordem de `Mundo.zona`):
  // 0 ermo, 1 rodovia, 2 vila, 3 cidade, 4 distrito industrial, 5 quarentena, 6 serra.
  var DENSIDADE = [2, 2, 8, 12, 6, 10, 4];
  var CORES = [0x9fb89a, 0x8fa88f, 0xaab7a0, 0x86a08c, 0xb3b9a4, 0x98ad9e, 0x7f9a86, 0xa5b094];
  var LIVRE = 0, PARADO = 1, VAGANDO = 2, INVESTIGANDO = 3, PERSEGUINDO = 4, ATACANDO = 5, CAIDO = 6;
  var NOMES = ['livre', 'parado', 'vagando', 'investigando', 'perseguindo', 'atacando', 'caido'];
  var COS_VISAO = Math.cos(55 * Math.PI / 180);   // cone de 110 graus
  var PREPARO = 0.4, PROCURA = 10, PERDE = 8, SOME = 6, AFUNDA = 3;
  var PERTO_MIN = 30, SURGE_DE = 45, SURGE_ATE = 90, LONGE = 150, RAIO = 0.35, DOIS_PI = Math.PI * 2;

  var X = new Float32Array(MAX), Z = new Float32Array(MAX), RUMO = new Float32Array(MAX);
  var EST = new Uint8Array(MAX), VIDA = new Float32Array(MAX), FASE = new Float32Array(MAX), TEMPO = new Float32Array(MAX);
  var AX = new Float32Array(MAX), AZ = new Float32Array(MAX);   // alvo (ponto de vagar, barulho, última posição vista)
  var AUX = new Float32Array(MAX);                              // espera do parado, hora da chegada, golpe dado
  var EX = new Float32Array(MAX), EZ = new Float32Array(MAX);   // empurrão que sobra de um golpe
  var HORDA = new Uint8Array(MAX);
  var corpo = { x: 0, y: 0, z: 0, raio: RAIO, altura: 1.8 };
  var lote = null, nAtivos = 0, quadro = 0, relogio = 0, ambienteLigado = true, sorte = Sorte.de(62, 0, 0), partidas = 0;

  function garantir() {
    if (lote) return true;
    if (typeof Palco === 'undefined' || !Palco.cena) return false;
    lote = Bonecos.criar(MAX, Palco.cena);
    for (var i = 0; i < MAX; i++) lote.tingir(i, CORES[i % CORES.length]);
    lote.mostrar(false);
    return true;
  }

  function liberar(i) {
    if (EST[i] === LIVRE) return;
    EST[i] = LIVRE; HORDA[i] = 0; nAtivos--;
    if (lote) lote.esconder(i);
  }
  function limpar() {
    for (var i = 0; i < MAX; i++) { if (EST[i] !== LIVRE && lote) lote.esconder(i); EST[i] = LIVRE; HORDA[i] = 0; }
    nAtivos = 0;
    if (lote) lote.mostrar(false);
  }

  function mudar(i, estado) { EST[i] = estado; TEMPO[i] = 0; AUX[i] = 0; }

  /** Põe um Afogado em (x, z). Devolve o id (0..39) ou -1 se o teto de 40 está cheio. */
  function criar(tipo, x, z, estado) {
    if (!TIPOS[tipo] || !garantir() || nAtivos >= MAX) return -1;
    for (var i = 0; i < MAX; i++) if (EST[i] === LIVRE) break;
    if (i >= MAX) return -1;
    X[i] = x; Z[i] = z; RUMO[i] = sorte() * DOIS_PI; VIDA[i] = TIPOS[tipo].vida; FASE[i] = sorte();
    AX[i] = x; AZ[i] = z; EX[i] = 0; EZ[i] = 0; HORDA[i] = 0;
    mudar(i, estado || (sorte() < 0.6 ? PARADO : VAGANDO));
    if (EST[i] === PARADO) AUX[i] = 20 + sorte() * 20;
    else { AX[i] = x + (sorte() - 0.5) * 30; AZ[i] = z + (sorte() - 0.5) * 30; }
    nAtivos++;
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

  /** Horda: `n` Afogados a 80 m de (x, z), vindos de `direcao` (radianos), em marcha para o ponto. */
  function surgirHorda(x, z, n, direcao) {
    var d = Number.isFinite(direcao) ? direcao : sorte() * DOIS_PI, feitos = 0, q = Math.max(0, Math.floor(Number.isFinite(n) ? n : 12));
    var ox = x + Math.sin(d) * 80, oz = z + Math.cos(d) * 80;
    for (var k = 0; k < q; k++) {
      var i = criar('andarilho', ox + (sorte() - 0.5) * 14, oz + (sorte() - 0.5) * 14, INVESTIGANDO);
      if (i < 0) break;
      AX[i] = x; AZ[i] = z; AUX[i] = -1; HORDA[i] = 1; RUMO[i] = d + Math.PI; feitos++;
    }
    if (feitos) Eventos.emitir('horda', x, z, feitos, 'ativa');
    return feitos;
  }

  /** Quantos Afogados de pé há a até `raio` metros de (x, z). */
  function perto(x, z, raio) {
    var n = 0, r2 = raio * raio;
    for (var i = 0; i < MAX; i++) {
      if (EST[i] === LIVRE || (EST[i] === CAIDO && VIDA[i] <= 0)) continue;
      var dx = X[i] - x, dz = Z[i] - z;
      if (dx * dx + dz * dz <= r2) n++;
    }
    return n;
  }

  /** Tira vida do Afogado `id` e o empurra para (dx, dz). Ao zerar, cai, emite `afogado-morto` e some. */
  function ferirEm(id, dano, dx, dz) {
    var i = id | 0;
    if (i < 0 || i >= MAX || EST[i] === LIVRE || VIDA[i] <= 0) return false;
    var q = Number.isFinite(dano) ? dano : 0, ex = Number.isFinite(dx) ? dx : 0, ez = Number.isFinite(dz) ? dz : 0;
    var m = Math.sqrt(ex * ex + ez * ez);
    if (m > 0.001) { EX[i] += ex / m * 2.5; EZ[i] += ez / m * 2.5; }
    VIDA[i] -= q;
    if (VIDA[i] <= 0) {
      VIDA[i] = 0; mudar(i, CAIDO);
      Eventos.emitir('afogado-morto', X[i], Z[i], 'andarilho', i);
    } else if (EST[i] !== PERSEGUINDO && EST[i] !== ATACANDO) {
      mudar(i, PERSEGUINDO); AX[i] = Jogador.pos.x; AZ[i] = Jogador.pos.z;   // apanhou: sabe de onde veio
    }
    return true;
  }

  // Barulho: quem está parado ou vagando vai ver o que foi; quem já investiga troca por um mais perto.
  function aoBarulho(x, z, raio) {
    var T = TIPOS.andarilho, alcance = Math.min((Number.isFinite(raio) ? raio : 0) * T.audicao, T.tetoAudicao);
    for (var i = 0; i < MAX; i++) {
      var e = EST[i];
      if (e !== PARADO && e !== VAGANDO && e !== INVESTIGANDO) continue;
      var dx = x - X[i], dz = z - Z[i], d2 = dx * dx + dz * dz;
      if (d2 > alcance * alcance) continue;
      if (e === INVESTIGANDO) {
        var ox = AX[i] - X[i], oz = AZ[i] - Z[i];
        if (d2 >= ox * ox + oz * oz) continue;
      }
      mudar(i, INVESTIGANDO); AX[i] = x; AZ[i] = z; AUX[i] = -1;
    }
  }
  Eventos.ouvir('barulho', aoBarulho);

  function golpe(i, d) {
    var T = TIPOS.andarilho;
    if (d > T.alcance * 1.15) return;   // recuou a tempo
    Eventos.emitir('dano-jogador', T.dano, X[i], Z[i], 'andarilho');
    if (typeof Sobrevivencia !== 'undefined' && Sobrevivencia && typeof Sobrevivencia.ferir === 'function') Sobrevivencia.ferir(T.dano, 'andarilho');
  }

  // Percepção e troca de estado. (dx, dz, d) = do Afogado até o jogador.
  function pensar(i, px, pz, dx, dz, d) {
    var T = TIPOS.andarilho, e = EST[i], ve = false, ax, az;
    if (d <= T.visao) ve = d < 2 || (Math.sin(RUMO[i]) * dx + Math.cos(RUMO[i]) * dz) / d >= COS_VISAO;
    if (e === PARADO) {
      if (ve) { mudar(i, PERSEGUINDO); AX[i] = px; AZ[i] = pz; }
      else if (TEMPO[i] > AUX[i]) {
        ax = sorte() * DOIS_PI; az = 4 + sorte() * 11;
        mudar(i, VAGANDO); AX[i] = X[i] + Math.sin(ax) * az; AZ[i] = Z[i] + Math.cos(ax) * az;
      }
    } else if (e === VAGANDO) {
      ax = AX[i] - X[i]; az = AZ[i] - Z[i];
      if (ve) { mudar(i, PERSEGUINDO); AX[i] = px; AZ[i] = pz; }
      else if (ax * ax + az * az < 0.5 || TEMPO[i] > 30) { mudar(i, PARADO); AUX[i] = 20 + sorte() * 20; }
    } else if (e === INVESTIGANDO) {
      ax = AX[i] - X[i]; az = AZ[i] - Z[i];
      if (ve) { HORDA[i] = 0; mudar(i, PERSEGUINDO); AX[i] = px; AZ[i] = pz; }
      else if (AUX[i] < 0) { if (ax * ax + az * az < 1 || TEMPO[i] > 90) AUX[i] = TEMPO[i]; }
      else if (TEMPO[i] - AUX[i] > PROCURA) {
        HORDA[i] = 0; ax = sorte() * DOIS_PI;
        mudar(i, VAGANDO); AX[i] = X[i] + Math.sin(ax) * 8; AZ[i] = Z[i] + Math.cos(ax) * 8;
      }
    } else if (e === PERSEGUINDO) {
      if (ve || d < 6) { AX[i] = px; AZ[i] = pz; AUX[i] = TEMPO[i]; }
      if (d <= T.alcance) mudar(i, ATACANDO);
      else if (TEMPO[i] - AUX[i] > PERDE) { ax = AX[i]; az = AZ[i]; mudar(i, INVESTIGANDO); AX[i] = ax; AZ[i] = az; AUX[i] = -1; }
    }
  }

  // Mantém a população em volta do jogador: nasce longe e fora da vista, no máximo 2 por segundo.
  function povoar(dt, px, pz) {
    relogio += dt;
    if (relogio < 0.5) return;
    relogio = 0;
    var alvo = DENSIDADE[Mundo.zona(px, pz)] || 0;
    if (nAtivos >= alvo || nAtivos >= MAX) return;
    var rumo = Jogador.rumo, a = rumo + Math.PI + (sorte() - 0.5) * 3.6, r = SURGE_DE + sorte() * (SURGE_ATE - SURGE_DE);
    var x = px + Math.sin(a) * r, z = pz + Math.cos(a) * r;
    // nunca perto nem no cone de visão próximo do jogador
    var dx = x - px, dz = z - pz, d = Math.sqrt(dx * dx + dz * dz);
    if (d < PERTO_MIN) return;
    if (d < 60 && (Math.sin(rumo) * dx + Math.cos(rumo) * dz) / d > 0.5) return;
    if (Math.abs(x) > 1000 || Math.abs(z) > 1000 || !Colisao.livre(x, z, RAIO + 0.2)) return;
    criar('andarilho', x, z, 0);
  }

  function atualizar(dt) {
    if (!garantir()) return;
    quadro++;
    var T = TIPOS.andarilho, p = Jogador.pos, px = p.x, pz = p.z, i, j;
    if (ambienteLigado) povoar(dt, px, pz);
    if (!nAtivos) { if (lote.visivel) lote.mostrar(false); return; }
    if (!lote.visivel) lote.mostrar(true);
    for (i = 0; i < MAX; i++) {
      var e = EST[i];
      if (e === LIVRE) continue;
      var dx = px - X[i], dz = pz - Z[i], d = Math.sqrt(dx * dx + dz * dz) + 1e-6;
      if (d > LONGE) { liberar(i); continue; }
      TEMPO[i] += dt;
      var chao = Mundo.altura(X[i], Z[i]);

      if (e === CAIDO) {
        if (TEMPO[i] > SOME) { liberar(i); continue; }
        var fundo = TEMPO[i] > AFUNDA ? (TEMPO[i] - AFUNDA) * 0.25 : 0;
        lote.por(i, 'caido', Math.min(1, TEMPO[i] / 0.7), X[i], chao - fundo, Z[i], RUMO[i], 1);
        continue;
      }

      if (e === ATACANDO) {
        RUMO[i] = Math.atan2(dx, dz);
        if (AUX[i] === 0 && TEMPO[i] >= PREPARO) { AUX[i] = 1; golpe(i, d); }
        if (TEMPO[i] >= T.intervalo) { mudar(i, PERSEGUINDO); AX[i] = px; AZ[i] = pz; }
      } else if (d < 30 || ((quadro + i) & 1) === 0) {
        pensar(i, px, pz, dx, dz, d);
      }
      e = EST[i];

      // movimento: todos, a cada quadro
      var vel = e === VAGANDO ? T.vagar : e === INVESTIGANDO ? (HORDA[i] ? T.perseguir * 0.8 : T.vagar * 1.5) : e === PERSEGUINDO ? T.perseguir : 0;
      var tx = AX[i] - X[i], tz = AZ[i] - Z[i], dd = Math.sqrt(tx * tx + tz * tz), passo = 0, mx = EX[i] * dt, mz = EZ[i] * dt;
      if (vel > 0 && dd > (e === PERSEGUINDO ? T.alcance * 0.7 : 0.5)) {
        passo = Math.min(vel * dt, dd);
        mx += tx / dd * passo; mz += tz / dd * passo;
        var giro = Math.atan2(tx, tz) - RUMO[i];
        giro -= Math.round(giro / DOIS_PI) * DOIS_PI;
        RUMO[i] += giro * Math.min(1, 8 * dt);
      }
      if (EX[i] !== 0 || EZ[i] !== 0) {
        var freio = Math.max(0, 1 - 6 * dt);
        EX[i] *= freio; EZ[i] *= freio;
        if (Math.abs(EX[i]) + Math.abs(EZ[i]) < 0.02) { EX[i] = 0; EZ[i] = 0; }
      }
      // separação simples: não empilham
      for (j = i + 1; j < MAX; j++) {
        if (EST[j] === LIVRE || EST[j] === CAIDO) continue;
        var sx = X[i] - X[j], sz = Z[i] - Z[j], s2 = sx * sx + sz * sz;
        if (s2 >= 0.64) continue;
        if (s2 < 1e-6) { sx = 0.01 * ((i & 1) ? 1 : -1); sz = 0.01; s2 = sx * sx + sz * sz; }
        var s = Math.sqrt(s2), f = (0.8 - s) * 0.5 / s * Math.min(1, 10 * dt);
        mx += sx * f; mz += sz * f; X[j] -= sx * f; Z[j] -= sz * f;
      }
      if (mx !== 0 || mz !== 0) {
        corpo.x = X[i]; corpo.y = chao; corpo.z = Z[i];
        Colisao.mover(corpo, mx, mz);
        X[i] = corpo.x; Z[i] = corpo.z;
        chao = Mundo.altura(X[i], Z[i]);
      }

      if (e === ATACANDO) lote.por(i, 'atacando', Math.min(1, TEMPO[i] / 0.8), X[i], chao, Z[i], RUMO[i], 1);
      else if (passo > 0) { FASE[i] += passo / 1.3; FASE[i] -= Math.floor(FASE[i]); lote.por(i, 'andando', FASE[i], X[i], chao, Z[i], RUMO[i], 1); }
      else { FASE[i] += dt * 0.35; FASE[i] -= Math.floor(FASE[i]); lote.por(i, 'parado', FASE[i], X[i], chao, Z[i], RUMO[i], 1); }
    }
  }

  function novaPartida() {
    garantir(); limpar();
    partidas++; quadro = 0; relogio = 0;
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
    var contaDanos = 0, contaMortos = 0;
    Eventos.ouvir('dano-jogador', function (q, x, z, tipo) { if (tipo === 'andarilho') contaDanos++; });
    Eventos.ouvir('afogado-morto', function () { contaMortos++; });
    window.__PULSY_TEST__.afogados = {
      danos: function () { return contaDanos; },
      mortos: function () { return contaMortos; },
      surgir: function (tipo, n, x, z) { return surgir(tipo, n, x, z); },
      horda: function (x, z, n, direcao) { return surgirHorda(x, z, n, direcao); },
      lista: function () {
        var l = [];
        for (var i = 0; i < MAX; i++) if (EST[i] !== LIVRE) l.push({ id: i, x: X[i], y: Mundo.altura(X[i], Z[i]), z: Z[i], rumo: RUMO[i], estado: NOMES[EST[i]], vida: VIDA[i] });
        return l;
      },
      ferir: function (id, dano, dx, dz) { return ferirEm(id, dano, dx, dz); },
      limpar: limpar,
      barulho: function (x, z, raio) { Eventos.emitir('barulho', x, z, raio, 'teste'); },
      ambiente: function (liga) { ambienteLigado = !!liga; },
      perto: perto,
      lote: function () { return { partes: lote ? lote.malhas.length : 0, capacidade: lote ? lote.capacidade : 0, visivel: !!(lote && lote.visivel), ativos: nAtivos }; },
    };
  }

  return {
    perto: perto, ferirEm: ferirEm, surgir: surgir, surgirHorda: surgirHorda, limpar: limpar, tipos: TIPOS,
    get ativos() { return nAtivos; },
  };
})();
