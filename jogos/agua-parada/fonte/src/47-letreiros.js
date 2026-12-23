// Letreiros: todo texto escrito no mundo (fachadas, placas de estrada, avisos colados, o X nas portas
// marcadas e a placa da Vila) numa textura só e numa malha só: uma chamada de desenho e perto de cem
// triângulos para o mapa inteiro. A tábua, o poste e o papel de fundo são de Malhas; aqui é só a tinta.
var Letreiros = (function () {
  var L = { malha: null, semente: null, lista: [] };
  // Onde cada desenho mora na textura de 1024 × 512: [x, y, largura, altura].
  var ONDE = {
    mercado: [0, 0, 512, 64], farmacia: [512, 0, 512, 64], policia: [0, 64, 512, 64], escola: [512, 64, 512, 64],
    padaria: [0, 128, 512, 64], borracharia: [512, 128, 512, 64], oficina: [0, 192, 512, 64], posto: [512, 192, 512, 64],
    'placa-0': [0, 256, 256, 128], 'placa-1': [256, 256, 256, 128], 'placa-2': [512, 256, 256, 128], 'placa-3': [768, 256, 256, 128],
    vila: [0, 384, 304, 128], 'aviso-0': [304, 384, 92, 128], 'aviso-1': [396, 384, 92, 128], 'aviso-2': [488, 384, 92, 128], 'aviso-3': [580, 384, 92, 128],
    'xis-0': [672, 384, 128, 128], 'xis-1': [800, 384, 128, 128],
  };
  var FONTE = 'Arial, Helvetica, sans-serif';
  // fundo, tinta, texto, sombra da letra
  var NOMES = {
    mercado: ['#7a4038', '#ecdcae', 'MERCADO DA ZILDA', '#3d1f1b'], farmacia: ['#e2e0d0', '#2f6b45', 'FARMÁCIA', '#b9bfae'], policia: ['#33475a', '#e6e6da', 'POLÍCIA', '#1b2731'],
    escola: ['#4f6a72', '#ece6cf', 'ESCOLA DO ENTRONCAMENTO', '#2a3a40'], padaria: ['#d9c394', '#6b3a24', 'PADARIA', '#b79d6b'], borracharia: ['#2b2f31', '#e0b53a', 'BORRACHARIA', '#121415'],
    oficina: ['#4b5557', '#e4ddc6', 'OFICINA', '#262d2f'], posto: ['#7a4038', '#ecdcae', 'POSTO DO TREVO', '#3d1f1b'],
  };
  // Placas de estrada: [texto, para onde]. As mãos e as distâncias são as do mapa.
  var PLACAS = [
    [['POSTO DO TREVO', '↑'], ['VILA DO ENTRONC.', '↖'], ['SÍTIO', '←']],
    [['DIVISA OESTE', '↑'], ['SÍTIO', '→']],
    [['TREVO 270 m', '↑'], ['VILA', '↖'], ['PONTE CAÍDA', '✕']],
    [['VILA DO ENTRONC.', '↑'], ['BORRACHARIA', '→']],
  ];
  // Avisos: [cor do papel, tarja, linhas]. O tom é o da história: a mineradora garante, o Exército manda sair.
  var AVISOS = [
    ['#e9e4d2', '#2f5f78', 'CMC', ['A ÁGUA', 'É SEGURA', '', 'Água é vida']],
    ['#e6dcb8', '#7a3b2c', 'AVISO', ['COMBOIO', '14', '1 MALA', 'por pessoa']],
    ['#ece9df', '#a03a2c', 'NÃO BEBA', ['da', 'TORNEIRA', 'poço', 'nem rio']],
    ['#ddd6bf', '#3a4a3a', 'EXÉRCITO', ['TODOS', 'EM CASA', 'depois', 'das 18h']],
  ];
  function pintar() {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    var g = c.getContext('2d'), k, q, i, j, s = Sorte.de(47, 3);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    function texto(t, x, y, larg, alt, cor, estica) { // cabe na largura; `estica` desfaz a proporção da tábua
      g.save(); g.translate(x, y); g.font = '900 ' + alt + 'px ' + FONTE; var w = g.measureText(t).width * (estica || 1); g.scale((estica || 1) * Math.min(1, larg / w), 1); g.fillStyle = cor; g.fillText(t, 0, 0); g.restore();
    }
    function gastar(x, y, w, h, cor, n) { g.fillStyle = cor; for (var a = 0; a < n; a++) { g.globalAlpha = 0.05 + s() * 0.16; var l = 6 + s() * 60; g.fillRect(x + s() * w, y + s() * h, Math.min(l, 40), 1 + s() * 3); } g.globalAlpha = 1; for (a = 0; a < n / 3; a++) { g.globalAlpha = 0.1; var X = x + s() * w; g.fillRect(X, y, 2 + s() * 4, h * (0.3 + s() * 0.7)); } g.globalAlpha = 1; }
    for (k in NOMES) {
      q = ONDE[k]; var N = NOMES[k], larga = k === 'oficina' || k === 'borracharia'; g.fillStyle = N[0]; g.fillRect(q[0], q[1], q[2], q[3]);
      g.strokeStyle = N[1]; g.lineWidth = 3; g.globalAlpha = 0.75; g.strokeRect(q[0] + 5, q[1] + 5, q[2] - 10, q[3] - 10); g.globalAlpha = 1;
      texto(N[2], q[0] + q[2] / 2 + 3, q[1] + 36, q[2] - 44, 46, N[3], larga ? 1.35 : 1); texto(N[2], q[0] + q[2] / 2, q[1] + 34, q[2] - 44, 46, N[1], larga ? 1.35 : 1);
      if (k === 'farmacia' || k === 'policia') for (i = 0; i < 2; i++) { var cx = q[0] + (i ? q[2] - 56 : 56), cy = q[1] + 32; g.fillStyle = N[1]; if (k === 'farmacia') { g.fillRect(cx - 6, cy - 18, 12, 36); g.fillRect(cx - 18, cy - 6, 36, 12); } else { g.beginPath(); for (j = 0; j < 10; j++) { var ra = j % 2 ? 8 : 19, an = -Math.PI / 2 + j * Math.PI / 5; g.lineTo(cx + Math.cos(an) * ra, cy + Math.sin(an) * ra); } g.fill(); } }
      gastar(q[0], q[1], q[2], q[3], '#5b4a38', 26); gastar(q[0], q[1], q[2], q[3], '#d8d0bb', 12);
    }
    for (i = 0; i < 4; i++) {
      q = ONDE['placa-' + i]; g.fillStyle = '#3f6148'; g.fillRect(q[0], q[1], q[2], q[3]); g.strokeStyle = '#dcd9c8'; g.lineWidth = 4; g.strokeRect(q[0] + 5, q[1] + 5, q[2] - 10, q[3] - 10);
      var P = PLACAS[i], n = P.length, al = n > 2 ? 27 : 32;
      for (j = 0; j < n; j++) { var y = q[1] + 128 * (j + 0.5 + (n > 2 ? 0.05 - j * 0.05 : 0.06 - j * 0.12)) / n; texto(P[j][0], q[0] + 108, y, 186, al, '#ecead9'); seta(q[0] + 228, y, P[j][1], al * 0.46); }
      if (i === 2) { g.strokeStyle = '#8e2f22'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(q[0] + 14, q[1] + 104); g.lineTo(q[0] + 204, q[1] + 99); g.stroke(); }
      gastar(q[0], q[1], q[2], q[3], '#6b4a30', 22);
    }
    function seta(x, y, qual, r) {
      g.save(); g.translate(x, y); g.strokeStyle = qual === '✕' ? '#d8553f' : '#ecead9'; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.beginPath();
      if (qual === '✕') { g.moveTo(-r * 0.8, -r * 0.8); g.lineTo(r * 0.8, r * 0.8); g.moveTo(r * 0.8, -r * 0.8); g.lineTo(-r * 0.8, r * 0.8); }
      else { g.rotate({ '↑': 0, '↖': -Math.PI / 4, '←': -Math.PI / 2, '→': Math.PI / 2 }[qual]); g.moveTo(0, r); g.lineTo(0, -r); g.moveTo(-r * 0.65, -r * 0.3); g.lineTo(0, -r); g.lineTo(r * 0.65, -r * 0.3); }
      g.stroke(); g.restore();
    }
    q = ONDE.vila; g.fillStyle = '#4f6b50'; g.fillRect(q[0], q[1], q[2], q[3]); texto('VILA DO', q[0] + 152, q[1] + 24, 270, 24, '#ecead9'); texto('ENTRONCAMENTO', q[0] + 152, q[1] + 58, 278, 40, '#f0e6bd');
    g.fillStyle = '#ecead9'; g.fillRect(q[0] + 26, q[1] + 81, 252, 2); texto('BEM-VINDO · 312 MORADORES', q[0] + 152, q[1] + 100, 256, 19, '#ecead9'); // alguém corrigiu a conta
    g.strokeStyle = '#a5321f'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(q[0] + 134, q[1] + 106); g.lineTo(q[0] + 172, q[1] + 93); g.stroke(); texto('0', q[0] + 153, q[1] + 116, 30, 22, '#c23c26');
    gastar(q[0], q[1], q[2], q[3], '#4a3b2a', 26);
    for (i = 0; i < 4; i++) {
      q = ONDE['aviso-' + i]; var A = AVISOS[i]; g.fillStyle = A[0]; g.beginPath(); g.moveTo(q[0] + 4, q[1] + 3); g.lineTo(q[0] + 88, q[1] + 5); g.lineTo(q[0] + 89, q[1] + 112); g.lineTo(q[0] + 74, q[1] + 125); g.lineTo(q[0] + 3, q[1] + 124); g.fill();
      g.fillStyle = A[1]; g.fillRect(q[0] + 9, q[1] + 10, 73, 24); texto(A[2], q[0] + 46, q[1] + 23, 66, 18, '#f3eedd');
      for (j = 0; j < 4; j++) if (A[3][j]) texto(A[3][j], q[0] + 46, q[1] + 47 + j * 21, 74, /[a-zé]/.test(A[3][j]) ? 14 : 20, '#2c2a26');
      gastar(q[0] + 6, q[1] + 6, 78, 112, '#7a6242', 10);
    }
    for (i = 0; i < 2; i++) { // spray: o X e o que quem passou achou lá dentro
      q = ONDE['xis-' + i]; g.strokeStyle = g.fillStyle = i ? '#a83424' : '#b8401f'; g.lineCap = 'round'; g.lineWidth = 12; g.beginPath(); g.moveTo(q[0] + 24, q[1] + 14); g.lineTo(q[0] + 100, q[1] + 84); g.moveTo(q[0] + 102, q[1] + 16); g.lineTo(q[0] + 27, q[1] + 82); g.stroke();
      if (i) { g.lineWidth = 7; g.beginPath(); g.arc(q[0] + 64, q[1] + 49, 45, 0.3, Math.PI * 2); g.stroke(); }
      for (j = 0; j < 3; j++) g.fillRect(q[0] + [30, 66, 96][j], q[1] + [80, 52, 82][j], 3, 12 + j * 5); // escorrido
      texto(i ? 'SEM ÁGUA' : 'VAZIA', q[0] + 64, q[1] + 112, 116, 26, i ? '#a83424' : '#b8401f');
    }
    return c;
  }

  function montar() {
    var P = [], N = [], U = [], K = [], i, S = L.lista; S.length = 0;
    // um retângulo de tinta virado para o lado −Z local de quem tem rumo `r`; (x, y, z) é o centro
    function por(qual, x, y, z, r, w, h, tom, giro) {
      var q = ONDE[qual], c = Math.cos(r), s = Math.sin(r), gc = Math.cos(giro || 0), gs = Math.sin(giro || 0), u0 = (q[0] + 1) / 1024, u1 = (q[0] + q[2] - 1) / 1024, v1 = 1 - (q[1] + 1) / 512, v0 = 1 - (q[1] + q[3] - 1) / 512;
      // visto de fora (olhando para +Z), a esquerda de quem lê é o lado +X
      var C = [[w / 2, -h / 2, u0, v0], [-w / 2, -h / 2, u1, v0], [-w / 2, h / 2, u1, v1], [w / 2, h / 2, u0, v1]], o = [0, 1, 2, 0, 2, 3];
      for (var j = 0; j < 6; j++) { var a = C[o[j]], lx = a[0] * gc - a[1] * gs, ly = a[0] * gs + a[1] * gc; P.push(x + lx * c, y + ly, z - lx * s); N.push(-s, 0, -c); U.push(a[2], a[3]); K.push(tom, tom, tom); }
      S.push({ qual: qual, x: x, y: y, z: z, nx: -s, nz: -c, w: w, h: h });
    }
    Construcoes.predios().forEach(function (p) {
      var A = p.A, F = p.F || {}, ox = (A.ox || 0) - p.hx, oz = (A.oz || 0) - p.hz, y0 = Construcoes.piso(p), s = Sorte.de(Mundo.semente, 47, p.i);
      function em(qual, lx, y, lz, w, h, tom, giro) { por(qual, p.x + (ox + lx) * p.c + (oz + lz) * p.s, y0 + y, p.z - (ox + lx) * p.s + (oz + lz) * p.c, p.rumo, w, h, tom, giro); }
      if (A.letreiro && F.nome) { var t = Construcoes.letreiroDe(p); em(F.nome, t.x, t.y, -0.262, t.w - 0.06, t.h - 0.05, 0.9); }
      if (A.cobertura) em('posto', 8 - A.ox, 4.97, -0.09 - A.oz, 5.6, 0.62, 0.9);
      if (!/^(casa|farm|posto-p|igreja)/.test(p.id) || p.id === 'casa-do-sitio' || A.igreja) return;
      // o X e o aviso vão no pano cego mais perto da porta; onde não há, no batente
      var f = A.plantas[0][0], porta = -1, melhor = -1, k; for (k = 0; k < A.nx; k++) if (f[k * 2 + 1] === 'P' && porta < 0) porta = k;
      for (k = 0; k < A.nx; k++) if (f[k * 2 + 1] === '#' && (melhor < 0 || Math.abs(k - porta) < Math.abs(melhor - porta))) melhor = k;
      var dx = porta * 2 + 0.24, r1 = s(), r2 = Math.floor(s() * 4), r3 = s(); // o canto livre ao lado do batente
      if (p.vila && r1 < 0.62 && melhor >= 0 && p.arq !== 'loja') em('xis-' + (r1 < 0.3 ? 0 : 1), melhor * 2 + 1 + (r3 - 0.5) * 0.3, 1.62, -0.108, 1.0, 1.0, 0.85, (r3 - 0.5) * 0.16);
      if (r3 < 0.8) em('aviso-' + r2, dx, 1.62, -0.108, 0.34, 0.47, 0.95, (r1 - 0.5) * 0.18);
      if (p.arq === 'loja') { em('aviso-' + (r2 + 1) % 4, porta * 2 + 2.14, 1.55, -0.108, 0.34, 0.47, 0.95, 0.05); }
    });
    var O = Estradas.mapa().objetos, np = 0;
    for (i = 0; i < O.length; i++) {
      var o = O[i], r = o[3] * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), y = Mundo.altura(o[1], o[2]) - 0.06, e = o[4] || 1;
      // objetos olham para +Z: a tinta gira meia volta
      if (o[0] === 'placa' && o[5] === 0) por('placa-' + np++ % 4, o[1] + 0.082 * s, y + 2.05 * e, o[2] + 0.082 * c, r + Math.PI, 1.74 * e, 0.84 * e, 0.95);
      if (o[0] === 'placa-vila') por('vila', o[1] + 0.09 * s, y + 1.625, o[2] + 0.09 * c, r + Math.PI, 3.14, 1.29, 0.95);
      if (o[0] === 'ponto-onibus') for (var j = 0; j < 2; j++) por('aviso-' + (j ? 1 : 0), o[1] + (j ? 0.75 : 0.25) * c - 0.5 * s, y + 1.62, o[2] - (j ? 0.75 : 0.25) * s - 0.5 * c, r + Math.PI, 0.4, 0.55, 0.8, j ? 0.06 : -0.04);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
    g.computeBoundingSphere();
    return g;
  }

  function preparar() {
    if (L.malha && L.semente === Mundo.semente) return;
    desfazer();
    var tex = new THREE.CanvasTexture(pintar()); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    var mat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); mat.name = 'letreiros';
    L.malha = new THREE.Mesh(montar(), mat); L.malha.name = 'letreiros'; L.malha.matrixAutoUpdate = false; L.malha.castShadow = false; L.malha.receiveShadow = false;
    Palco.cena.add(L.malha); L.semente = Mundo.semente;
  }
  function desfazer() {
    if (!L.malha) return;
    Palco.cena.remove(L.malha); L.malha.geometry.dispose(); L.malha.material.map.dispose(); L.malha.material.dispose(); L.malha = null;
  }
  Sistemas.registrar({ nome: 'letreiros', ordem: 47, atualizar: function () { if (!L.malha || L.semente !== Mundo.semente) preparar(); }, descartar: desfazer });

  if (window.__PULSY_TEST__) window.__PULSY_TEST__.letreiros = {
    lista: function () { return L.lista.slice(); },
    textura: function () { return L.malha ? L.malha.material.map.image.toDataURL() : null; },
    onde: ONDE,
  };
  return { preparar: preparar };
})();
