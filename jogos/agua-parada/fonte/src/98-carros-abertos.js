// O porta-malas dos carros parados abrindo à vista. Enquanto se vasculha, a tampa (ou as duas folhas de trás) sai da malha
// do cenário e gira aqui, em malhas próprias; no fim ela volta para lá já aberta, ou fechada, se a busca parou no meio.
// Não custa nada fora desse segundo: são no máximo três desenhos a mais, e só um carro por vez.
//
//   CarrosAbertos.abrir(r) / .fechar(r)     r = recipiente de 45-cenario com `partes` (Malhas.partesDoCarro)
var CarrosAbertos = (function () {
  var A = { r: null, k: 0, quer: 0, fim: 0, malhas: [] }, _m = new THREE.Matrix4(), _g = new THREE.Matrix4();
  function som(tom) { if (typeof Som !== 'undefined') Som.tocar('porta-carro', 0.75, A.r.x, A.r.z, { tom: tom }); }
  /** A forma com a tinta deste carro e o pé escurecido, como em 45-cenario `copiar`. */
  function pintada(g, r) {
    var n = g.clone(), p = n.attributes.position.array, q = n.attributes.normal.array, c = n.attributes.color.array, T = r.tinta, i;
    for (i = 0; i < p.length; i += 3) {
      var s = (p[i + 1] + 0.1) * 1.6, tom = s < 1 ? 0.72 + 0.28 * Math.max(0, s) : 1, l = q[i] * q[i] + q[i + 1] * q[i + 1] + q[i + 2] * q[i + 2], t = T && l > 42 && l < 56;
      c[i] *= tom * (t ? T[0] : 1); c[i + 1] *= tom * (t ? T[1] : 1); c[i + 2] *= tom * (t ? T[2] : 1);
    }
    return n;
  }
  function limpar() { A.malhas.forEach(function (m) { Palco.cena.remove(m); m.geometry.dispose(); }); A.malhas.length = 0; A.r = null; A.k = A.quer = A.fim = 0; }
  function montar(r) {
    var P = r.partes; A.r = r; A.k = 0; A.fim = 0;
    [{ g: P.vao }].concat(P.tampas).forEach(function (t) {
      var m = new THREE.Mesh(pintada(t.g, r), Malhas.material('cenario')); m.name = 'carro-abrindo'; m.matrixAutoUpdate = false; m.receiveShadow = true; m.userData.semSombra = true; m.userData.t = t.eixo ? t : null;
      Palco.cena.add(m); A.malhas.push(m);
    });
    por(); Cenario.segurar(r, true);
  }
  function por() {
    var k = A.k * A.k * (3 - 2 * A.k), i;
    for (i = 0; i < A.malhas.length; i++) {
      var m = A.malhas[i], t = m.userData.t; m.matrix.copy(A.r.m);
      if (t) { // a segunda folha sai um pouco depois da primeira
        var a = t.ang * (t.lado < 0 ? Math.max(0, k * 1.25 - 0.25) : t.lado ? Math.min(1, k * 1.25) : k); _m.makeTranslation(t.x, t.y, t.z); if (t.eixo === 'x') _g.makeRotationX(a); else _g.makeRotationY(a); _m.multiply(_g); _g.makeTranslation(-t.x, -t.y, -t.z); _m.multiply(_g); m.matrix.multiply(_m);
      }
      m.matrixWorldNeedsUpdate = true;
    }
  }
  function abrir(r) {
    if (!r || !r.partes || !r.partes.tampas.length || r.aberto || !r.obra) return;
    if (A.r && A.r !== r) { if (A.r.obra) Cenario.segurar(A.r, false); limpar(); }
    if (!A.r) montar(r);
    A.quer = 1; A.fim = 0; som(1);
  }
  /** No fim da busca o carro já consta como aberto, e a tampa não desce. */
  function fechar(r) { if (A.r && A.r === r && !r.aberto) A.quer = 0; }
  Sistemas.registrar({
    nome: 'carros-abertos', ordem: 98, novaPartida: function () { if (A.r) { if (A.r.obra) Cenario.segurar(A.r, false); limpar(); } },
    atualizar: function (dt) {
      var r = A.r; if (!r) return;
      if (!r.obra) { limpar(); return; }                                      // o pedaço foi embora
      if (r.aberto && A.k === 1 || A.fim) { // a malha do cenário já tem a forma certa? Só então esta some
        if (r.meio) { Cenario.segurar(r, false); A.fim = 1; } else if (!Cenario.assentando(r.obra) && ++A.fim > 2) limpar();
        return;
      }
      if (r.aberto) A.quer = 1;
      if (A.k !== A.quer) { A.k = A.quer ? Math.min(1, A.k + dt / 0.75) : Math.max(0, A.k - dt / 0.5); por(); if (!A.k) { som(0.86); A.fim = 1; } }
    },
  });
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.carrosAbertos = function () { return [A.r ? A.r.id : '', A.k, A.malhas.length]; };
  return { abrir: abrir, fechar: fechar, get aberto() { return A.r ? A.k : -1; }, get malhas() { return A.malhas; } };
})();
