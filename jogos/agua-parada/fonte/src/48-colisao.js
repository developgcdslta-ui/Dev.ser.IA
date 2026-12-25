// Colisão: grade espacial de formas simples em cima do chão de `Mundo.altura`.
//   círculo = tronco, pedra, poste;   caixa = parede, piso, móvel, carro (pode ser girada);
//   caixa com `sobe` = rampa: o topo cresce ao longo do +Z local (escada, tabuleiro inclinado).
// Todo topo serve de piso: o que está até DEGRAU acima dos pés se sobe andando, o resto barra.
// Marcas de uma forma: `degrau` = degrau próprio dela (a fundação de meio metro se sobe andando); `fura` = barra o corpo,
// mas não o raio (cerca de arame, vão de janela); `base` = é peça da base do jogador (66), que faz as contas dela.
// Nada aqui aloca depois de inserir: `mover`, `raio` e `pisoEm` podem rodar por quadro e por tiro.
var Colisao = (function () {
  var naBeira = false;
  var CEL = 4, LIMITE = 1020, DEGRAU = 0.42;
  var LADO = 520, MEIO = 260;        // células por lado da grade (o mapa e uma folga)
  var grade = new Map();             // índice da célula → lista de formas
  var formas = new Map();            // id → forma
  var proximo = 1, total = 0, marca = 0;

  function celula(v) { var c = Math.floor(v / CEL) + MEIO; return c < 0 ? 0 : (c >= LADO ? LADO - 1 : c); }

  function inserir(f) {
    f.id = proximo++; f.visto = 0;
    var x0 = celula(f.x - f.lx), x1 = celula(f.x + f.lx), z0 = celula(f.z - f.lz), z1 = celula(f.z + f.lz);
    for (var cz = z0; cz <= z1; cz++) for (var cx = x0; cx <= x1; cx++) {
      var k = cz * LADO + cx, lista = grade.get(k);
      if (lista) lista.push(f); else grade.set(k, [f]);
    }
    formas.set(f.id, f); total++;
    return f.id;
  }
  /** Círculo em pé (tronco, pedra, poste): base em y, topo em y + altura. `tipo` volta no raio. */
  function inserirCirculo(x, z, raio, y, altura, tipo) {
    var tem = Number.isFinite(y);
    return inserir({ id: 0, visto: 0, r: raio, x: x, z: z, lx: raio, lz: raio, hx: raio, hz: raio, c: 1, s: 0, sobe: 0, deg: DEGRAU, fura: false, base: null,
      y: tem ? y : -1e9, topo: tem && Number.isFinite(altura) ? y + altura : 1e9, tipo: tipo || 'circulo' });
  }
  /**
   * Caixa { x, z, lx, lz (meias-larguras), y (base), altura, rumo (radianos, como rotation.y), sobe, tipo }.
   * `sobe` (m): rampa. O topo vai de y + altura − sobe, em −Z local, até y + altura, em +Z local.
   */
  function inserirCaixa(c) {
    var y = Number.isFinite(c.y) ? c.y : -1e9, rumo = Number.isFinite(c.rumo) ? c.rumo : 0;
    var co = Math.cos(rumo), se = Math.sin(rumo), hx = c.lx, hz = c.lz;
    if (Math.abs(se) < 1e-6) { se = 0; co = co < 0 ? -1 : 1; }
    else if (Math.abs(co) < 1e-6) { co = 0; se = se < 0 ? -1 : 1; }
    return inserir({ id: 0, visto: 0, r: 0, x: c.x, z: c.z, hx: hx, hz: hz, c: co, s: se, sobe: Number.isFinite(c.sobe) ? c.sobe : 0, deg: c.degrau || DEGRAU, fura: !!c.fura, base: c.base || null,
      lx: Math.abs(co) * hx + Math.abs(se) * hz, lz: Math.abs(se) * hx + Math.abs(co) * hz,
      y: y, topo: Number.isFinite(c.altura) ? y + c.altura : 1e9, tipo: c.tipo || 'caixa' });
  }
  function remover(id) {
    var f = formas.get(id);
    if (!f) return;
    formas.delete(id); total--;
    var x0 = celula(f.x - f.lx), x1 = celula(f.x + f.lx), z0 = celula(f.z - f.lz), z1 = celula(f.z + f.lz);
    for (var cz = z0; cz <= z1; cz++) for (var cx = x0; cx <= x1; cx++) {
      var k = cz * LADO + cx, lista = grade.get(k);
      if (!lista) continue;
      var i = lista.indexOf(f);
      if (i >= 0) { lista[i] = lista[lista.length - 1]; lista.pop(); }
      if (!lista.length) grade.delete(k);
    }
  }

  /** Tira a forma de todas as contas sem mexer na grade (o veículo não bate em si mesmo); false a devolve. */
  function esconder(id, sim) {
    var f = formas.get(id);
    if (!f || !!f.fora === !!sim) return;
    if (sim) { f.fora = true; f.y0 = f.y; f.topo0 = f.topo; f.y = 1e8; f.topo = 1e8 + 1; } else { f.fora = false; f.y = f.y0; f.topo = f.topo0; }
  }

  // Espaço local da caixa (inverso de rotation.y): lx = dx·c − dz·s, lz = dx·s + dz·c.
  function topoEm(f, x, z) {
    if (!f.sobe) return f.topo;
    var lz = limitar((x - f.x) * f.s + (z - f.z) * f.c, -f.hz, f.hz);
    return f.topo - f.sobe * (0.5 - lz / (2 * f.hz));
  }

  // Quanto o círculo (x, z, raio) entra na forma; > 0 encosta. A saída fica em (tx, tz).
  var tx = 0, tz = 0;
  function separar(f, x, z, raio) {
    var ex = x - f.x, ez = z - f.z, d2, d, min;
    if (f.r > 0) {
      min = raio + f.r; d2 = ex * ex + ez * ez;
      if (d2 >= min * min) return 0;
      if (d2 < 1e-8) { ex = 1; ez = 0; d2 = 1; tx = f.x + min; tz = f.z; return min; }
      d = Math.sqrt(d2);
      tx = f.x + ex / d * min; tz = f.z + ez / d * min;
      return min - d;
    }
    var lx = ex * f.c - ez * f.s, lz = ex * f.s + ez * f.c;
    var px = limitar(lx, -f.hx, f.hx), pz = limitar(lz, -f.hz, f.hz), fundo;
    ex = lx - px; ez = lz - pz; d2 = ex * ex + ez * ez;
    if (d2 >= raio * raio) return 0;
    if (d2 > 1e-10) { d = Math.sqrt(d2); px += ex / d * raio; pz += ez / d * raio; fundo = raio - d; }
    else { // centro dentro da caixa: sai pela face mais próxima
      var sx = f.hx - Math.abs(lx), sz = f.hz - Math.abs(lz);
      px = lx; pz = lz;
      if (sx < sz) { px = (lx >= 0 ? 1 : -1) * (f.hx + raio); fundo = sx + raio; } else { pz = (lz >= 0 ? 1 : -1) * (f.hz + raio); fundo = sz + raio; }
    }
    tx = f.x + px * f.c + pz * f.s; tz = f.z - px * f.s + pz * f.c;
    return fundo;
  }

  // Resolve SEMPRE a forma em que o corpo mais entrou, e repete. Assim a emenda entre duas caixas da
  // mesma parede nunca vira quina: a que está de frente é resolvida antes e a vizinha já não encosta.
  function resolver(corpo) {
    var r = corpo.raio, alto = corpo.altura || 1.8;
    for (var passada = 0; passada < 6; passada++) {
      var x0 = celula(corpo.x - r), x1 = celula(corpo.x + r), z0 = celula(corpo.z - r), z1 = celula(corpo.z + r);
      var pior = 1e-5, sx = 0, sz = 0, achou = false;
      for (var cz = z0; cz <= z1; cz++) for (var cx = x0; cx <= x1; cx++) {
        var lista = grade.get(cz * LADO + cx);
        if (!lista) continue;
        for (var i = 0; i < lista.length; i++) {
          var f = lista[i];
          if (corpo.y + alto <= f.y) continue;                                   // passa por baixo
          if (f.topo - corpo.y <= f.deg) continue;                               // é piso ou degrau
          if (f.sobe && topoEm(f, corpo.x, corpo.z) - corpo.y <= DEGRAU) continue; // rampa vencível aqui
          var e = separar(f, corpo.x, corpo.z, r);
          if (e > pior) { pior = e; sx = tx; sz = tz; achou = true; }
        }
      }
      if (!achou) return true;
      corpo.x = sx; corpo.z = sz;
    }
    return false;
  }

  // Encosta que se sobe a pé, mas não sobre rodas: fn(x, z) → quanto ali é ladeira demais (0 = passa). Quem anda sobre rodas
  // se reconhece pela altura do corpo (64-veiculos usa 1,3 m para todos, e mais ninguém usa).
  var RODAS = 1.3, ingreme = null, corrente = null, naCorrente = false;
  function semRodas(fn) { ingreme = fn; }
  /** O meio do rio, que ninguém atravessa a pé nem de carro: fn(x, z, y) → quanto já entrou na correnteza (0 = passa). */
  function semVau(fn) { corrente = fn; }
  /** Onde `fn` só cresce não se entra: desliza pela beira. De dentro, só se sai. Devolve true se barrou. */
  function barrar(fn, corpo, ax, az) {
    var q = fn(corpo.x, corpo.z, corpo.y), q0 = q > 0 ? fn(ax, az, corpo.y) + 1e-4 : 0;
    if (q <= q0) return false;
    if (fn(corpo.x, az, corpo.y) <= q0) corpo.z = az; else if (fn(ax, corpo.z, corpo.y) <= q0) corpo.x = ax; else { corpo.x = ax; corpo.z = az; }
    return true;
  }
  /** Anda (dx, dz) deslizando nas formas e sem sair do mapa. corpo = { x, y, z, raio, altura }. */
  function mover(corpo, dx, dz) {
    // em passos menores que meio raio: por mais rápido que vá, não pula para o outro lado da parede
    var d = Math.sqrt(dx * dx + dz * dz), n = Math.min(64, Math.max(1, Math.ceil(d / (corpo.raio * 0.5))));
    dx /= n; dz /= n;
    for (var i = 0; i < n; i++) {
      var ax = corpo.x, az = corpo.z;
      corpo.x += dx; corpo.z += dz;
      if (corpo.altura === RODAS && ingreme !== null) barrar(ingreme, corpo, ax, az); // desliza ao pé da ladeira
      if (corrente !== null && (corpo.gente || corpo.altura === RODAS) && barrar(corrente, corpo, ax, az) && corpo.gente) naCorrente = true;
      if (!resolver(corpo)) {      // vão mais estreito que o corpo: fica onde estava
        corpo.x = ax; corpo.z = az;
        if (!resolver(corpo)) break;
      }
    }
    if (corpo.x > LIMITE - 6 || corpo.x < 6 - LIMITE || corpo.z > LIMITE - 6 || corpo.z < 6 - LIMITE) naBeira = true;
    corpo.x = limitar(corpo.x, -LIMITE, LIMITE);
    corpo.z = limitar(corpo.z, -LIMITE, LIMITE);
    return corpo;
  }

  /** Cabe um corpo de pé, no chão, em (x, z)? Piso de prédio conta como ocupado; marquise alta, não. */
  function livre(x, z, raio, pes) {      // com `pes` (altura de quem está num piso), o piso e o que dá para pisar não contam
    var x0 = celula(x - raio), x1 = celula(x + raio), z0 = celula(z - raio), z1 = celula(z + raio), y = null, comPiso = pes !== undefined;
    for (var cz = z0; cz <= z1; cz++) for (var cx = x0; cx <= x1; cx++) {
      var lista = grade.get(cz * LADO + cx);
      if (!lista) continue;
      for (var i = 0; i < lista.length; i++) {
        var f = lista[i];
        if (separar(f, x, z, raio) <= 0) continue;
        if (comPiso) { if (f.y > pes + 1.7 || f.topo < pes + 0.35) continue; return false; }
        if (y === null) y = Mundo.altura(x, z);
        if (f.y > y + 2.2 || f.topo < y - 0.2) continue;
        return false;
      }
    }
    return true;
  }

  /**
   * A primeira forma que NÃO é peça de base e encosta na caixa (x0..x1, y0..y1, z0..z1), ou null: pedra, carro,
   * monte de material. Caixa girada conta pelo quadrado em volta dela.
   */
  function ocupante(x0, x1, z0, z1, y0, y1) {
    for (var cz = celula(z0), c1 = celula(z1), a1 = celula(x1); cz <= c1; cz++) for (var cx = celula(x0); cx <= a1; cx++) {
      var lista = grade.get(cz * LADO + cx);
      for (var i = 0; lista && i < lista.length; i++) {
        var f = lista[i];
        if (!f.base && f.y < y1 && f.topo > y0 && f.x + f.lx > x0 && f.x - f.lx < x1 && f.z + f.lz > z0 && f.z - f.lz < z1) return f;
      }
    }
    return null;
  }

  /** Y do piso mais alto que não passa de y, em (x, z): o chão do mundo ou o topo de uma forma. */
  function pisoEm(x, z, y) {
    var alto = Mundo.altura(x, z), lista = grade.get(celula(z) * LADO + celula(x));
    if (typeof Estradas !== 'undefined') alto += Estradas.capa(x, z);
    if (!lista) return alto;
    for (var i = 0; i < lista.length; i++) {
      var f = lista[i];
      if (f.y > y || f.topo <= alto) continue;
      var ex = x - f.x, ez = z - f.z;
      if (f.r > 0) { if (ex * ex + ez * ez > f.r * f.r) continue; }
      else if (Math.abs(ex * f.c - ez * f.s) > f.hx || Math.abs(ex * f.s + ez * f.c) > f.hz) continue;
      var topo = f.sobe ? topoEm(f, x, z) : f.topo;
      if (topo <= y && topo > alto) alto = topo;
    }
    return alto;
  }

  // Raio contra uma forma: interseção de intervalos [t0, t1]. Devolve a distância da entrada, ou −1.
  // A normal da face atingida fica em (nx, ny, nz). Quem já nasce dentro da forma não a acerta.
  var nx = 0, ny = 0, nz = 0;
  function contra(f, ox, oy, oz, dx, dy, dz, max) {
    var t0 = -1e9, t1 = max, a, b, k, eixo = 0, ex = ox - f.x, ez = oz - f.z;
    if (dy > 1e-9 || dy < -1e-9) {
      a = (f.y - oy) / dy; b = (f.topo - oy) / dy;
      if (a > b) { k = a; a = b; b = k; }
      t0 = a; if (b < t1) t1 = b; eixo = 2;
    } else if (oy < f.y || oy > f.topo) return -1;
    var lx, lz, vx, vz;
    if (f.r > 0) {
      var qa = dx * dx + dz * dz, qb = ex * dx + ez * dz, qc = ex * ex + ez * ez - f.r * f.r;
      if (qa < 1e-12) { if (qc > 0) return -1; }
      else {
        k = qb * qb - qa * qc;
        if (k < 0) return -1;
        k = Math.sqrt(k);
        a = (-qb - k) / qa; b = (-qb + k) / qa;
        if (a > t0) { t0 = a; eixo = 1; } if (b < t1) t1 = b;
      }
      if (t0 > t1 || t0 < 0) return -1;
      if (eixo === 1) { nx = (ex + dx * t0) / f.r; ny = 0; nz = (ez + dz * t0) / f.r; } else { nx = 0; ny = dy > 0 ? -1 : 1; nz = 0; }
      return t0;
    }
    lx = ex * f.c - ez * f.s; lz = ex * f.s + ez * f.c;
    vx = dx * f.c - dz * f.s; vz = dx * f.s + dz * f.c;
    if (vx > 1e-9 || vx < -1e-9) {
      a = (-f.hx - lx) / vx; b = (f.hx - lx) / vx;
      if (a > b) { k = a; a = b; b = k; }
      if (a > t0) { t0 = a; eixo = 1; } if (b < t1) t1 = b;
    } else if (lx < -f.hx || lx > f.hx) return -1;
    if (vz > 1e-9 || vz < -1e-9) {
      a = (-f.hz - lz) / vz; b = (f.hz - lz) / vz;
      if (a > b) { k = a; a = b; b = k; }
      if (a > t0) { t0 = a; eixo = 3; } if (b < t1) t1 = b;
    } else if (lz < -f.hz || lz > f.hz) return -1;
    if (f.sobe) { // meio-espaço abaixo do plano inclinado
      var m = f.sobe / (2 * f.hz), acima = oy - (f.topo - f.sobe * 0.5 + lz * m), sai = dy - vz * m;
      if (sai < -1e-9) { a = -acima / sai; if (a > t0) { t0 = a; eixo = 2; } }
      else if (sai > 1e-9) { b = -acima / sai; if (b < t1) t1 = b; }
      else if (acima > 0) return -1;
    }
    if (t0 > t1 || t0 < 0) return -1;
    if (eixo === 1) { k = vx > 0 ? -1 : 1; nx = k * f.c; ny = 0; nz = -k * f.s; }
    else if (eixo === 3) { k = vz > 0 ? -1 : 1; nx = k * f.s; ny = 0; nz = k * f.c; }
    else { nx = 0; ny = dy > 0 ? -1 : 1; nz = 0; }
    return t0;
  }

  /**
   * Primeiro obstáculo do raio (direção unitária) até `alcance` metros, ou null.
   * saida = { x, y, z, dist, tipo, id, nx, ny, nz }. tipo: 'terreno', 'circulo', 'caixa' ou o que quem
   * inseriu a forma disse ('parede', 'porta', 'veiculo', 'tronco'...). id 0 = terreno.
   */
  function raio(ox, oy, oz, dx, dy, dz, alcance, saida) {
    var melhor = alcance, quem = null, bx = 0, by = 0, bz = 0, t;
    marca++;
    // percorre as células da grade em ordem; para quando a próxima célula já fica além do melhor
    var cx = Math.floor(ox / CEL) + MEIO, cz = Math.floor(oz / CEL) + MEIO;
    var px = dx > 0 ? 1 : -1, pz = dz > 0 ? 1 : -1;
    var ax = dx > 1e-9 || dx < -1e-9 ? CEL / Math.abs(dx) : 1e9, az = dz > 1e-9 || dz < -1e-9 ? CEL / Math.abs(dz) : 1e9;
    var mx = ax < 1e9 ? ((cx - MEIO + (dx > 0 ? 1 : 0)) * CEL - ox) / dx : 1e9;
    var mz = az < 1e9 ? ((cz - MEIO + (dz > 0 ? 1 : 0)) * CEL - oz) / dz : 1e9;
    var entrada = 0;
    while (entrada <= melhor) {
      if (cx >= 0 && cz >= 0 && cx < LADO && cz < LADO) {
        var lista = grade.get(cz * LADO + cx);
        if (lista) for (var i = 0; i < lista.length; i++) {
          var f = lista[i];
          if (f.visto === marca || f.fura) continue;
          f.visto = marca;
          t = contra(f, ox, oy, oz, dx, dy, dz, melhor);
          if (t >= 0 && t < melhor) { melhor = t; quem = f; bx = nx; by = ny; bz = nz; }
        }
      }
      if (mx < mz) { entrada = mx; mx += ax; cx += px; } else { entrada = mz; mz += az; cz += pz; }
      if (entrada >= 1e9) break;
    }
    // terreno: o passo cresce com a folga até o chão; quando fura, refina ao milímetro
    var antes = 0, d = 0, folga = oy - Mundo.altura(ox, oz);
    while (d < melhor && folga >= 0) {
      antes = d;
      d = Math.min(melhor, d + limitar(folga * 0.7, 0.35, 5));
      folga = oy + dy * d - Mundo.altura(ox + dx * d, oz + dz * d);
      if (folga < 0) {
        for (var n = 0; n < 11; n++) {
          t = (antes + d) * 0.5;
          if (oy + dy * t < Mundo.altura(ox + dx * t, oz + dz * t)) d = t; else antes = t;
        }
        saida.x = ox + dx * d; saida.z = oz + dz * d; saida.y = Mundo.altura(saida.x, saida.z); saida.dist = d; saida.tipo = 'terreno'; saida.id = 0;
        saida.nx = 0; saida.ny = 1; saida.nz = 0;
        return saida;
      }
    }
    if (!quem) return null;
    saida.x = ox + dx * melhor; saida.y = oy + dy * melhor; saida.z = oz + dz * melhor; saida.dist = melhor;
    saida.tipo = quem.tipo; saida.id = quem.id; saida.nx = bx; saida.ny = by; saida.nz = bz;
    return saida;
  }

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.colisao = {
    mover: mover, raio: raio, pisoEm: pisoEm, livre: livre, inserirCaixa: inserirCaixa, inserirCirculo: inserirCirculo, remover: remover,
    total: function () { return total; }, celulas: function () { return grade.size; },
  };

  return {
    semRodas: semRodas, semVau: semVau, /** O jogador tentou entrar na correnteza desde a última pergunta? */ /** Encostou no fim do mapa desde a última pergunta? */ noFim: function () { var v = naBeira; naBeira = false; return v; }, bateuNoRio: function () { var v = naCorrente; naCorrente = false; return v; }, mover: mover, raio: raio, pisoEm: pisoEm, inserirCaixa: inserirCaixa, inserirCirculo: inserirCirculo,
    remover: remover, esconder: esconder, livre: livre, ocupante: ocupante, DEGRAU: DEGRAU, get total() { return total; },
  };
})();
