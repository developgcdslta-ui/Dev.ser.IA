// Construções: casas montadas com o kit de `Malhas` (peca + colocada + fundir). Cada construção é
// UMA malha fundida, criada quando o pedaço dela é gerado e descartada junto com ele. Por enquanto
// há só a casa de demonstração do sítio do início; a colisão das paredes ainda não existe.
var Construcoes = (function () {
  // x, z = centro da casa; a frente (porta) olha para +Z, o sul
  var CASAS = [{ id: 'casa-sitio', x: -700, z: 560, celulasX: 4, celulasZ: 3 }];
  var ativas = []; // { casa, malha, cx, cz }

  // A casa da galeria de malhas: 4 × 3 células, porta aberta na frente, 2 janelas, telhado de duas águas.
  // A origem da geometria é o canto de menor X e Z, no nível do piso.
  function geometriaDaCasa(c) {
    var L = [], i, k, nx = c.celulasX, nz = c.celulasZ, lz = nz * 2, lx = nx * 2, mad = 'madeira', alv = 'alvenaria';
    function por(id, x, y, z, quartos, paleta, opcoes) { L.push(Malhas.colocada(Malhas.peca(id, paleta || alv, opcoes), x, y, z, quartos)); }
    for (i = 0; i < nx; i++) {
      for (k = 0; k < nz; k++) { por('piso', i * 2, 0, k * 2, 0, mad); por('fundacao', i * 2, 0, k * 2, 0, 'concreto'); por('teto', i * 2, 0, k * 2, 0, mad); }
      por('parede', i * 2, 0, 0, 0);                                                    // fundos
      por(i === 1 ? 'parede-porta' : (i === nx - 1 ? 'parede-janela' : 'parede'), i * 2, 0, lz, 0); // frente
      por('telhado', i * 2, 3, 0, 0, alv, { vao: nz });
    }
    for (k = 0; k < nz; k++) { por('parede', 0, 0, k * 2, 1); por(k === 1 ? 'parede-janela' : 'parede', lx, 0, k * 2, 1); }
    por('empena', 0, 3, 0, 0, alv, { vao: nz }); por('empena', lx, 3, 0, 0, alv, { vao: nz });
    por('pilar', 0, 0, 0, 0, 'concreto'); por('pilar', lx, 0, 0, 0, 'concreto'); por('pilar', 0, 0, lz, 0, 'concreto'); por('pilar', lx, 0, lz, 0, 'concreto');
    por('porta', 2 + Malhas.GRADE.portaX, 0, lz, 1, mad);                               // a folha aberta para fora
    var g = Malhas.fundir(L);
    for (i = 0; i < L.length; i++) L[i].dispose(); // as cópias de `colocada` são nossas; as peças do cache não
    return g;
  }

  function aoGerar(cx, cz, grupo) {
    for (var i = 0; i < CASAS.length; i++) {
      var c = CASAS[i];
      if (Math.floor(c.x / Pedacos.TAM) !== cx || Math.floor(c.z / Pedacos.TAM) !== cz) continue;
      var malha = new THREE.Mesh(geometriaDaCasa(c), Malhas.material('cenario'));
      malha.name = c.id;
      // assenta no chão do centro; o piso fica 10 cm acima e a fundação cobre o desnível em volta
      malha.position.set(c.x - c.celulasX, Mundo.altura(c.x, c.z) + 0.1, c.z - c.celulasZ);
      malha.updateMatrix();
      malha.matrixAutoUpdate = false;
      grupo.add(malha);
      ativas.push({ casa: c, malha: malha, cx: cx, cz: cz });
    }
  }

  function aoDescartar(cx, cz, grupo) {
    for (var i = ativas.length - 1; i >= 0; i--) {
      var a = ativas[i];
      if (a.cx !== cx || a.cz !== cz) continue;
      grupo.remove(a.malha);
      a.malha.geometry.dispose(); // a geometria fundida é nossa
      ativas.splice(i, 1);
    }
  }

  Pedacos.aoGerar(aoGerar);
  Pedacos.aoDescartar(aoDescartar);

  /** Resumo para os testes. */
  function diagnostico() {
    var r = { ativas: ativas.length, triangulos: 0, y: null, chao: null, noPedaco: true };
    for (var i = 0; i < ativas.length; i++) {
      var a = ativas[i];
      r.triangulos += Malhas.triangulos(a.malha.geometry);
      r.y = a.malha.position.y; r.chao = Mundo.altura(a.casa.x, a.casa.z);
      if (!a.malha.parent || !Pedacos.pronto(a.cx, a.cz)) r.noPedaco = false;
    }
    return r;
  }
  if (window.__PULSY_TEST__) window.__PULSY_TEST__.construcoes = diagnostico;

  return { casas: CASAS, get ativas() { return ativas.length; }, diagnostico: diagnostico };
})();
