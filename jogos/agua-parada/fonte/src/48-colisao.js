// Colisão: grade espacial de formas simples (círculos = troncos e pedras; caixas = peças e prédios)
// mais o chão pela altura do terreno. Mínimo da etapa 1: mover deslizando, piso e raio no terreno.
var Colisao = (function () {
  var CEL = 8, LIMITE = 1020;
  var grade = Object.create(null);   // chave numérica da célula → lista de formas
  var formas = Object.create(null);  // id → forma
  var proximo = 1, total = 0;

  function chave(cx, cz) { return (cx + 2048) * 4096 + (cz + 2048); }

  function inserir(f) {
    f.id = proximo++;
    var x0 = Math.floor((f.x - f.lx) / CEL), x1 = Math.floor((f.x + f.lx) / CEL);
    var z0 = Math.floor((f.z - f.lz) / CEL), z1 = Math.floor((f.z + f.lz) / CEL);
    for (var cx = x0; cx <= x1; cx++) for (var cz = z0; cz <= z1; cz++) {
      var k = chave(cx, cz);
      (grade[k] || (grade[k] = [])).push(f);
    }
    formas[f.id] = f; total++;
    return f.id;
  }
  /** Círculo em pé (tronco, pedra, poste): base em y, topo em y + altura. */
  function inserirCirculo(x, z, raio, y, altura) {
    return inserir({ id: 0, r: raio, x: x, z: z, lx: raio, lz: raio, y: Number.isFinite(y) ? y : -1e9, topo: Number.isFinite(y) && Number.isFinite(altura) ? y + altura : 1e9 });
  }
  /** Caixa alinhada aos eixos: { x, z, lx, lz (meias-larguras), y, altura }. */
  function inserirCaixa(c) {
    var y = Number.isFinite(c.y) ? c.y : -1e9;
    return inserir({ id: 0, r: 0, x: c.x, z: c.z, lx: c.lx, lz: c.lz, y: y, topo: Number.isFinite(c.altura) ? y + c.altura : 1e9 });
  }
  function remover(id) {
    var f = formas[id];
    if (!f) return;
    delete formas[id]; total--;
    var x0 = Math.floor((f.x - f.lx) / CEL), x1 = Math.floor((f.x + f.lx) / CEL);
    var z0 = Math.floor((f.z - f.lz) / CEL), z1 = Math.floor((f.z + f.lz) / CEL);
    for (var cx = x0; cx <= x1; cx++) for (var cz = z0; cz <= z1; cz++) {
      var k = chave(cx, cz);
      var lista = grade[k];
      if (!lista) continue;
      var i = lista.indexOf(f);
      if (i >= 0) { lista[i] = lista[lista.length - 1]; lista.pop(); }
      if (!lista.length) delete grade[k];
    }
  }

  // Empurra (x, z, raio) para fora de uma forma. Devolve true se encostava.
  var tx = 0, tz = 0;
  function separar(f, x, z, raio) {
    var ex, ez, d2, d, min;
    if (f.r > 0) {
      ex = x - f.x; ez = z - f.z; min = raio + f.r; d2 = ex * ex + ez * ez;
      if (d2 >= min * min) return false;
      if (d2 < 1e-8) { ex = 1; ez = 0; d2 = 1; }
      d = Math.sqrt(d2);
      tx = f.x + ex / d * min; tz = f.z + ez / d * min;
      return true;
    }
    var px = limitar(x, f.x - f.lx, f.x + f.lx), pz = limitar(z, f.z - f.lz, f.z + f.lz);
    ex = x - px; ez = z - pz; d2 = ex * ex + ez * ez;
    if (d2 >= raio * raio) return false;
    if (d2 > 1e-8) { d = Math.sqrt(d2); tx = px + ex / d * raio; tz = pz + ez / d * raio; return true; }
    // centro dentro da caixa: sai pela face mais próxima
    var sx = f.lx - Math.abs(x - f.x), sz = f.lz - Math.abs(z - f.z);
    tx = x; tz = z;
    if (sx < sz) tx = f.x + (x >= f.x ? 1 : -1) * (f.lx + raio); else tz = f.z + (z >= f.z ? 1 : -1) * (f.lz + raio);
    return true;
  }

  function resolver(corpo) {
    var r = corpo.raio;
    var x0 = Math.floor((corpo.x - r) / CEL), x1 = Math.floor((corpo.x + r) / CEL);
    var z0 = Math.floor((corpo.z - r) / CEL), z1 = Math.floor((corpo.z + r) / CEL);
    var topoCorpo = corpo.y + (corpo.altura || 1.8);
    for (var cx = x0; cx <= x1; cx++) for (var cz = z0; cz <= z1; cz++) {
      var lista = grade[chave(cx, cz)];
      if (!lista) continue;
      for (var i = 0; i < lista.length; i++) {
        var f = lista[i];
        if (corpo.y >= f.topo - 0.05 || topoCorpo <= f.y) continue; // passa por cima ou por baixo
        if (separar(f, corpo.x, corpo.z, r)) { corpo.x = tx; corpo.z = tz; }
      }
    }
  }

  /** Anda (dx, dz) deslizando nas formas e sem sair do mapa. corpo = { x, y, z, raio, altura }. */
  function mover(corpo, dx, dz) {
    corpo.x += dx; corpo.z += dz;
    resolver(corpo); resolver(corpo); // duas passadas: canto entre duas formas
    corpo.x = limitar(corpo.x, -LIMITE, LIMITE);
    corpo.z = limitar(corpo.z, -LIMITE, LIMITE);
    return corpo;
  }

  function livre(x, z, raio) {
    var x0 = Math.floor((x - raio) / CEL), x1 = Math.floor((x + raio) / CEL);
    var z0 = Math.floor((z - raio) / CEL), z1 = Math.floor((z + raio) / CEL);
    for (var cx = x0; cx <= x1; cx++) for (var cz = z0; cz <= z1; cz++) {
      var lista = grade[chave(cx, cz)];
      if (!lista) continue;
      for (var i = 0; i < lista.length; i++) if (separar(lista[i], x, z, raio)) return false;
    }
    return true;
  }

  /** Y do piso mais alto abaixo de y. Etapa 1: só o terreno (as peças entram com a Base). */
  function pisoEm(x, z, y) { return Mundo.altura(x, z); }

  /** Raio contra o terreno, de metro em metro (as formas entram com as Armas). */
  function raio(ox, oy, oz, dx, dy, dz, alcance, saida) {
    for (var d = 1; d <= alcance; d += 1) {
      var x = ox + dx * d, y = oy + dy * d, z = oz + dz * d;
      if (y <= Mundo.altura(x, z)) { saida.x = x; saida.y = y; saida.z = z; saida.dist = d; saida.tipo = 'terreno'; saida.id = 0; return saida; }
    }
    return null;
  }

  return {
    mover: mover, raio: raio, pisoEm: pisoEm, inserirCaixa: inserirCaixa, inserirCirculo: inserirCirculo,
    remover: remover, livre: livre, get total() { return total; },
  };
})();
